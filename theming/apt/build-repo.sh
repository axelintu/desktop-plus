#!/bin/bash
# Make a signed APT repo from a released .deb. Needs dpkg-dev and apt-utils.
#
# Usage: build-repo.sh <version> <revision> <path/to/deb> <output dir>
# GPG_PRIVATE_KEY must hold the armored signing key (no passphrase).
set -euo pipefail

ver=$1 rev=$2 deb=$(realpath "$3") out=$4

[[ $ver =~ ^[0-9.]+$ && $rev =~ ^[0-9]+$ ]] ||
  { echo "Bad version or revision: '$ver' '$rev'" >&2; exit 1; }
[[ -n ${GPG_PRIVATE_KEY:-} ]] || { echo "GPG_PRIVATE_KEY is not set" >&2; exit 1; }

mkdir -p "$out"
out=$(realpath "$out")
work=$(mktemp -d)
export GNUPGHOME=$work/gnupg
trap 'gpgconf --kill gpg-agent 2>/dev/null || true; rm -rf "$work"' EXIT
install -d -m 700 "$GNUPGHOME"

# "+themedN" sorts after the stock package of the same version, and lets APT
# see rebuilds. Only the control archive changes; the app data is untouched.
full=$ver+themed$rev
name=desktop-plus_$ver-themed${rev}_amd64.deb   # no "+" in release asset names
cp "$deb" "$out/$name"
cd "$work"
control=$(ar t "$deb" | grep '^control\.tar')
ar x "$deb" "$control"
mkdir control
tar -xpf "$control" -C control
sed -i "s/^Version: .*/Version: $full/" control/control
rm "$control"
tar --owner=0 --group=0 --numeric-owner -caf "$control" -C control .
ar r "$out/$name" "$control"

cd "$out"
[[ $(dpkg-deb -f "$name" Version) == "$full" ]] || { echo "Version not set" >&2; exit 1; }
dpkg --compare-versions "$full" gt "$ver"

dpkg-scanpackages --multiversion . /dev/null > Packages
gzip -9nk Packages
apt-ftparchive \
  -o APT::FTPArchive::Release::Origin=desktop-plus-themed \
  -o APT::FTPArchive::Release::Label=desktop-plus-themed \
  -o APT::FTPArchive::Release::Architectures=amd64 \
  release . > "$work/Release"
mv "$work/Release" Release

gpg --batch --quiet --import <<<"$GPG_PRIVATE_KEY"
key=$(gpg --batch --list-secret-keys --with-colons | awk -F: '$1 == "fpr" { print $10; exit }')
gpg --batch --yes --local-user "$key" --clearsign -o InRelease Release
gpg --batch --yes --local-user "$key" --armor --detach-sign -o Release.gpg Release
cat Packages Release
ls -l
