import * as Fs from 'fs'
import * as Os from 'os'
import * as Path from 'path'
import * as ipcRenderer from '../../../lib/ipc-renderer'
import { paletteToCss } from './css'
import { PalettePresets } from './presets'
import { parseColorsToml, resolvePalette, IPaletteTokens } from './tokens'

export { PalettePresets } from './presets'

/**
 * Where the app's colors come from:
 * - compiled: whatever was compiled in (the fork's default palette)
 * - preset:   one of the built-in palettes
 * - omarchy:  the active Omarchy theme, followed live
 * - file:     a colors.toml-style file or a .css file, reloaded when it changes
 */
export type PaletteSourceKind = 'compiled' | 'preset' | 'omarchy' | 'file'

export interface IPaletteSettings {
  readonly kind: PaletteSourceKind
  readonly presetId?: string
  readonly filePath?: string
}

export interface IPaletteStatus {
  readonly settings: IPaletteSettings
  /** What is applied right now, e.g. "Omarchy theme: nord". */
  readonly description: string
  /** Set when the chosen source could not be loaded. */
  readonly error?: string
}

const SettingsKey = 'desktop-plus-custom-palette'
const StyleId = 'desktop-plus-custom-palette'
const PollInterval = 1000

let settings: IPaletteSettings = readSettings()
let status: IPaletteStatus = { settings, description: '' }
let watched: string[] = []
const listeners = new Set<(s: IPaletteStatus) => void>()

function readSettings(): IPaletteSettings {
  try {
    const raw = localStorage.getItem(SettingsKey)
    if (raw !== null) {
      const parsed = JSON.parse(raw)
      if (
        parsed &&
        ['compiled', 'preset', 'omarchy', 'file'].includes(parsed.kind)
      ) {
        return parsed
      }
    }
  } catch {}
  return { kind: 'compiled' }
}

export function getPaletteSettings() {
  return settings
}

export function getPaletteStatus() {
  return status
}

export function onPaletteStatusChanged(fn: (s: IPaletteStatus) => void) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function setPaletteSettings(next: IPaletteSettings) {
  settings = next
  try {
    localStorage.setItem(SettingsKey, JSON.stringify(next))
  } catch {}
  apply()
}

/** Paths that make up the active Omarchy theme, newest layout first. */
export function omarchyThemeDirs() {
  const home = Os.homedir()
  const state = process.env.XDG_STATE_HOME || Path.join(home, '.local', 'state')
  return [
    Path.join(state, 'omarchy', 'current', 'theme'), // Omarchy 4.x
    Path.join(home, '.config', 'omarchy', 'current', 'theme'), // Omarchy 3.x
  ]
}

function readIfExists(path: string): string | null {
  try {
    return Fs.readFileSync(path, 'utf8')
  } catch {
    return null
  }
}

function omarchyThemeName(themeDir: string) {
  const name = readIfExists(Path.join(themeDir, '..', 'theme.name'))
  return name?.trim() || Path.basename(Fs.realpathSync.native(themeDir))
}

interface ILoaded {
  readonly css: string
  readonly description: string
  readonly dark: boolean
  readonly background?: string
}

function fromTokens(tokens: IPaletteTokens, description: string): ILoaded {
  return {
    css: paletteToCss(tokens),
    description,
    dark: tokens.mode === 'dark',
    background: tokens.background,
  }
}

/** Load a .css file as-is, anything else as colors.toml. */
function loadFile(path: string, description: string): ILoaded {
  const text = readIfExists(path)
  if (text === null) {
    throw new Error(`Can't read ${path}`)
  }
  if (path.toLowerCase().endsWith('.css')) {
    return { css: text, description, dark: true }
  }
  const tokens = resolvePalette(parseColorsToml(text))
  if (tokens === null) {
    throw new Error(
      `${path} doesn't define background and foreground colors (expected colors.toml format)`
    )
  }
  return fromTokens(tokens, description)
}

function load(): ILoaded | null {
  switch (settings.kind) {
    case 'compiled':
      watch([])
      return null

    case 'preset': {
      watch([])
      const preset =
        PalettePresets.find(p => p.id === settings.presetId) ??
        PalettePresets[0]
      const tokens = resolvePalette(preset.colors)
      return tokens === null ? null : fromTokens(tokens, preset.name)
    }

    case 'omarchy': {
      const dirs = omarchyThemeDirs()
      // A theme (or a user template, ~/.config/omarchy/themed/desktop-plus.css.tpl)
      // can ship a hand-tuned desktop-plus.css; otherwise use its colors.toml.
      const candidates = dirs.flatMap(d => [
        Path.join(d, 'desktop-plus.css'),
        Path.join(d, 'colors.toml'),
      ])
      watch(candidates)
      for (const file of candidates) {
        if (Fs.existsSync(file)) {
          const dir = Path.dirname(file)
          return loadFile(file, `Omarchy theme: ${omarchyThemeName(dir)}`)
        }
      }
      throw new Error(
        'No Omarchy theme found (looked in ~/.local/state/omarchy/current/theme)'
      )
    }

    case 'file': {
      const path = settings.filePath
      if (!path) {
        watch([])
        throw new Error('No file chosen')
      }
      watch([path])
      return loadFile(path, Path.basename(path))
    }
  }
}

function apply() {
  let loaded: ILoaded | null = null
  let error: string | undefined
  try {
    loaded = load()
  } catch (e) {
    error = e instanceof Error ? e.message : String(e)
  }

  let style = document.getElementById(StyleId)
  if (loaded === null) {
    style?.remove()
  } else {
    if (style === null) {
      style = document.createElement('style')
      style.id = StyleId
    }
    style.textContent = loaded.css
    // Last in <head>, after the app's own stylesheet, so it wins.
    document.head.appendChild(style)
    document.documentElement.style.colorScheme = loaded.dark ? 'dark' : 'light'
  }

  const background =
    loaded?.background ??
    getComputedStyle(document.body).getPropertyValue('--background-color')
  if (background) {
    ipcRenderer.send('update-window-background-color', background.trim())
  }

  status = {
    settings,
    description:
      loaded?.description ??
      (error ? 'Using the built-in palette' : 'Built-in'),
    error,
  }
  listeners.forEach(fn => fn(status))
}

function onWatchedFileChanged() {
  apply()
}

function watch(paths: string[]) {
  if (paths.join('\0') === watched.join('\0')) {
    return
  }
  watched.forEach(p => Fs.unwatchFile(p, onWatchedFileChanged))
  watched = paths
  // watchFile polls by path, so it also notices a file that is replaced or
  // appears later (Omarchy swaps the whole theme directory on a switch).
  watched.forEach(p =>
    Fs.watchFile(p, { interval: PollInterval }, onWatchedFileChanged)
  )
}

let started = false

/** Apply the saved palette. Call once when the window starts. */
export function startCustomPalette() {
  if (started) {
    return
  }
  started = true
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', apply, { once: true })
  } else {
    apply()
  }
}
