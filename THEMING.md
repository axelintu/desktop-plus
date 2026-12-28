# Themed builds (fork notes)

This fork builds each upstream [Desktop Plus](https://github.com/desktop-plus/desktop-plus)
release with two additions:

1. **Tokyo Night Storm** is compiled in as the Dark theme, so it works with no setup.
2. **Settings > Appearance > Color palette** lets you pick another palette, load your
   own file, or follow your Omarchy theme live.

A GitHub Actions workflow checks for new upstream releases every day. When it finds
one, it builds it and publishes it under [Releases](../../releases).

## Color palette options

| Option | What it does |
| --- | --- |
| Default for this build | The compiled-in palette (Tokyo Night Storm). It shows when Theme is Dark. |
| Follow Omarchy theme | Uses the active Omarchy theme's `colors.toml` and recolors the app within a second of `omarchy theme set` or the theme picker. |
| Custom file… | Any `colors.toml`-style file (the Omarchy format, see below) or a `.css` file. The app picks up edits to the file automatically. |
| Palettes | Tokyo Night Storm, Tokyo Night, One Dark, GitHub Dark Dimmed, Catppuccin Macchiato and Mocha, Dracula, Gruvbox Dark and Material, Nord, Rosé Pine Moon, Kanagawa, Everforest, Solarized Dark. |

Every option except the default applies in both Light and Dark mode. On
Omarchy, set **Theme** to **System** so light Omarchy themes keep the app light.
The choice is saved per machine and takes effect right away, with no Save button.

### Palette file format

This is the same file Omarchy themes use (`themes/<name>/colors.toml`). Only
`background` and `foreground` are required. Anything left out is derived from
them, and old `bg`/`fg` and `color0`–`color15` names also work.

```toml
mode = "dark"            # or "light"
accent = "#7aa2f7"
background = "#24283b"
dark_background = "#1f2335"
foreground = "#a9b1d6"
dark_foreground = "#737aa2"   # muted text
bright_foreground = "#c0caf5"
red = "#f7768e"
yellow = "#e0af68"
green = "#9ece6a"
cyan = "#7dcfff"
blue = "#7aa2f7"
magenta = "#bb9af7"
```

For full control, a `.css` file can set the app's CSS variables directly (see
`app/styles/themes/_dark.scss` for the names). An Omarchy theme can also ship
its own `desktop-plus.css`. Follow mode prefers that file over `colors.toml`.

## Installing

Releases include a `.deb` and an AppImage.

**Ubuntu / Debian**

The workflow publishes a signed APT repo (amd64), so the app updates with the
rest of the system:

```sh
# Remove the official repo if you have it; its newer versions would replace this build
sudo rm -f /etc/apt/sources.list.d/desktop-plus.list

sudo install -d -m 755 /etc/apt/keyrings
sudo wget -qO /etc/apt/keyrings/desktop-plus-themed.asc https://raw.githubusercontent.com/axelintu/desktop-plus/main/theming/arch/desktop-plus-themed.asc
sudo chmod 644 /etc/apt/keyrings/desktop-plus-themed.asc
echo "deb [arch=amd64 signed-by=/etc/apt/keyrings/desktop-plus-themed.asc] https://github.com/axelintu/desktop-plus/releases/download/apt ./" | sudo tee /etc/apt/sources.list.d/desktop-plus-themed.list

sudo apt update
sudo apt install desktop-plus
```

To install once without updates, download the `.deb` from a release and run
`sudo apt install ./DesktopPlus-*-linux-x86_64.deb`.

**Omarchy / Arch**

The workflow also publishes a signed pacman repo, so the app updates with the
rest of the system. Trust its key once:

```sh
curl -fsSLO https://raw.githubusercontent.com/axelintu/desktop-plus/main/theming/arch/desktop-plus-themed.asc
sudo pacman-key --add desktop-plus-themed.asc
sudo pacman-key --lsign-key 0DB156455FF5029F1556B1C01B00A58DC2595DC0
```

Add this at the end of `/etc/pacman.conf`:

```ini
[desktop-plus-themed]
SigLevel = Required
Server = https://github.com/axelintu/desktop-plus/releases/download/pacman
```

Then run `sudo pacman -Syu desktop-plus-themed-bin`. It replaces
`desktop-plus-bin` if you have it.

`omarchy refresh pacman` rewrites `/etc/pacman.conf`. To keep the repo, see
`~/.config/omarchy/hooks/pre-refresh-pacman.d/add-custom-repo.sample`.

## What's in this fork

| Path | Purpose |
| --- | --- |
| `theming/overlay/app/src/ui/lib/custom-palette/` | Palette engine: presets, colors.toml parser, CSS generator, file and Omarchy watching. |
| `theming/overlay/app/src/ui/preferences/palette-settings.tsx` | The Color palette setting. |
| `theming/patches/*.patch` | Three lines added to upstream files to hook the above in. |
| `app/styles/themes/palettes/_*.scss` | Compiled-in palettes (plain CSS overrides of the dark theme). |
| `script/desktop-theme.sh` | Chooses the compiled-in palette, or re-themes an installed copy without rebuilding. |
| `theming/arch/` | PKGBUILD and script for the pacman repo, and the public signing key for both repos. |
| `theming/apt/` | Script for the APT repo. |
| `.github/workflows/themed-build.yml` | Daily build of new upstream releases. |

The workflow checks out the untouched upstream release tag and lays these files
on top, so this fork never has to merge upstream. If an upstream change ever
stops the patch from applying, the build fails with a clear error instead of
publishing something broken.

## Workflow options

Run **Themed Linux build** from the Actions tab by hand to rebuild. It accepts:

- `palette`: the compiled-in default (a name from `app/styles/themes/palettes`, or `stock`)
- `tag`: an upstream tag to build instead of the latest one
- `force`: rebuild even if that release already exists

To change the default palette for scheduled builds, set the repository variable
`THEME_PALETTE` under Settings > Secrets and variables > Actions > Variables.

## desktop-theme.sh

```sh
tar xzf desktop-theme.tar.gz      # from the release assets
desktop-theme/desktop-theme.sh list
desktop-theme/desktop-theme.sh installed stock        # restart the app after
```

This also works on the official package, but package updates undo it. The
Color palette setting is the easier route on this fork's builds.

## Building locally

```sh
script/desktop-theme.sh source tokyo-night-storm
npm ci && npm run build:prod && npm run package   # output in dist/ (pre-v4 releases: yarn)
```

To build from an upstream tag, check it out, then copy `theming/overlay/` over it
and `git apply theming/patches/*.patch`, as the workflow does.
