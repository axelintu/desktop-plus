#!/bin/bash
# Build the Arch package from a released .deb and make a signed pacman repo.
# Run as root in an archlinux:base-devel container.
#
# Usage: build-repo.sh <version> <pkgrel> <palette> <path/to/deb> <output dir>
# GPG_PRIVATE_KEY must hold the armored signing key (no passphrase).
set -euo pipefail

ver=$1 rel=$2 palette=$3 deb=$(realpath "$4") out=$5
here=$(dirname "$(readlink -f "$0")")
repo=desktop-plus-themed

[[ $ver =~ ^[0-9.]+$ && $rel =~ ^[0-9]+$ && $palette =~ ^[a-z0-9-]+$ ]] ||
  { echo "Bad version, pkgrel or palette: '$ver' '$rel' '$palette'" >&2; exit 1; }
[[ -n ${GPG_PRIVATE_KEY:-} ]] || { echo "GPG_PRIVATE_KEY is not set" >&2; exit 1; }

mkdir -p "$out"
out=$(realpath "$out")
work=$(mktemp -d)
export GNUPGHOME=$work/gnupg
trap 'gpgconf --kill gpg-agent 2>/dev/null || true; rm -rf "$work"' EXIT
install -d -m 700 "$GNUPGHOME"

# makepkg refuses to run as root.
id builder &>/dev/null || useradd -m builder
chmod 711 "$work"
install -d -o builder "$work/pkg"
install -o builder -m 644 "$here"/{PKGBUILD,desktop-plus.desktop} "$work/pkg/"
install -o builder -m 755 "$here/launch-app.sh" "$work/pkg/"
install -o builder -m 644 "$deb" "$work/pkg/desktop-plus-$ver-$rel.deb"
sha=$(sha256sum "$deb" | cut -d' ' -f1)
sed -i -e "s/^_palette=.*/_palette='$palette'/" \
  -e "s/^pkgver=.*/pkgver=$ver/" -e "s/^pkgrel=.*/pkgrel=$rel/" \
  -e "s/^sha256sums_x86_64=.*/sha256sums_x86_64=('$sha')/" "$work/pkg/PKGBUILD"

# The package only repacks the .deb, so its dependencies aren't needed here.
runuser -u builder -- env -u GPG_PRIVATE_KEY -u GNUPGHOME \
  bash -c 'cd "$1" && PKGEXT=.pkg.tar.zst makepkg --nodeps' _ "$work/pkg"

pkg=desktop-plus-themed-bin-$ver-$rel-x86_64.pkg.tar.zst
cp "$work/pkg/$pkg" "$out/"

gpg --batch --quiet --import <<<"$GPG_PRIVATE_KEY"
key=$(gpg --batch --list-secret-keys --with-colons | awk -F: '$1 == "fpr" { print $10; exit }')
cd "$out"
gpg --batch --yes --local-user "$key" --detach-sign "$pkg"
repo-add --sign --key "$key" "$repo.db.tar.gz" "$pkg"

# Release assets can't be symlinks: publish plain files under the short names.
for db in db files; do
  rm -f "$repo.$db" "$repo.$db.sig"
  mv "$repo.$db.tar.gz" "$repo.$db"
  mv "$repo.$db.tar.gz.sig" "$repo.$db.sig"
done
rm -f ./*.old ./*.old.sig
ls -l
