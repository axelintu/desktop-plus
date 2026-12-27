/**
 * Palette tokens, in the same vocabulary as Omarchy's colors.toml, so an
 * Omarchy theme (or any file written in that format) can drive the app.
 * See https://github.com/omacom/omarchy/blob/main/docs/theming.md
 */

export type PaletteMode = 'dark' | 'light'

export interface IPaletteTokens {
  readonly mode: PaletteMode
  readonly accent: string
  readonly selection: string
  readonly muted: string
  readonly background: string
  readonly dark_background: string
  readonly darker_background: string
  readonly lighter_background: string
  readonly foreground: string
  readonly dark_foreground: string
  readonly light_foreground: string
  readonly bright_foreground: string
  readonly red: string
  readonly yellow: string
  readonly orange: string
  readonly green: string
  readonly cyan: string
  readonly blue: string
  readonly magenta: string
  readonly bright_red: string
  readonly bright_yellow: string
  readonly bright_green: string
  readonly bright_cyan: string
  readonly bright_blue: string
  readonly bright_magenta: string
}

/** The keys a palette file can set, as written (all optional). */
export type RawPalette = { [key: string]: string }

const HexColor = /^#[0-9a-fA-F]{6}$/

/**
 * Parse the subset of TOML that colors.toml uses: `key = "value"` lines,
 * comments and blank lines. Sections and anything else are ignored.
 */
export function parseColorsToml(text: string): RawPalette {
  const result: RawPalette = {}
  for (const line of text.split(/\r?\n/)) {
    const m = /^\s*([A-Za-z0-9_]+)\s*=\s*["']([^"']*)["']/.exec(line)
    if (m !== null) {
      result[m[1]] = m[2].trim()
    }
  }
  return result
}

function hexToRgb(hex: string): [number, number, number] {
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ]
}

function toHex(n: number) {
  const v = Math.max(0, Math.min(255, Math.round(n)))
  return v.toString(16).padStart(2, '0')
}

/** Mix `b` into `a`: amount 0 gives a, 1 gives b. */
export function mix(a: string, b: string, amount: number): string {
  const [ar, ag, ab] = hexToRgb(a)
  const [br, bg, bb] = hexToRgb(b)
  const t = Math.max(0, Math.min(1, amount))
  return `#${toHex(ar + (br - ar) * t)}${toHex(ag + (bg - ag) * t)}${toHex(
    ab + (bb - ab) * t
  )}`
}

export function rgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

function luminance(hex: string) {
  const channel = (c: number) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
  }
  const [r, g, b] = hexToRgb(hex)
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

export function contrast(a: string, b: string) {
  const la = luminance(a)
  const lb = luminance(b)
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

/** Whichever of the candidates reads best on `bg`. */
export function readableOn(bg: string, ...candidates: string[]) {
  let best = candidates[0]
  for (const c of candidates) {
    if (contrast(bg, c) > contrast(bg, best)) {
      best = c
    }
  }
  return best
}

/**
 * Move `color` toward `towards` in small steps until it reaches `min`
 * contrast against `against` (or can't get closer).
 */
export function ensureContrast(
  color: string,
  against: string,
  min: number,
  towards: string
) {
  let c = color
  for (let i = 0; i < 20 && contrast(c, against) < min; i++) {
    c = mix(c, towards, 0.12)
  }
  return c
}

/**
 * Fill in every token from whatever a file defines, following the same
 * fallbacks Omarchy uses (legacy bg/fg names, ANSI color0..color15, derived
 * shades). Returns null when the file has no usable background/foreground.
 */
export function resolvePalette(raw: RawPalette): IPaletteTokens | null {
  const c: { [key: string]: string | undefined } = {}
  for (const [k, v] of Object.entries(raw)) {
    if (HexColor.test(v)) {
      c[k] = v.toLowerCase()
    }
  }

  const legacy: { [key: string]: string } = {
    background: 'bg',
    dark_background: 'dark_bg',
    darker_background: 'darker_bg',
    lighter_background: 'lighter_bg',
    foreground: 'fg',
    dark_foreground: 'dark_fg',
    light_foreground: 'light_fg',
    bright_foreground: 'bright_fg',
  }
  for (const [canonical, short] of Object.entries(legacy)) {
    c[canonical] = c[canonical] ?? c[short]
  }

  c.background = c.background ?? c.color0
  c.foreground = c.foreground ?? c.color7
  if (c.background === undefined || c.foreground === undefined) {
    return null
  }

  const ansi: { [key: string]: string } = {
    red: 'color1',
    green: 'color2',
    yellow: 'color3',
    blue: 'color4',
    magenta: 'color5',
    cyan: 'color6',
    bright_red: 'color9',
    bright_green: 'color10',
    bright_yellow: 'color11',
    bright_blue: 'color12',
    bright_magenta: 'color13',
    bright_cyan: 'color14',
  }
  for (const [name, n] of Object.entries(ansi)) {
    c[name] = c[name] ?? c[n]
  }

  const bg = c.background
  const fg = c.foreground
  const mode: PaletteMode =
    raw.mode === 'light' || raw.mode === 'dark'
      ? raw.mode
      : luminance(bg) > luminance(fg)
      ? 'light'
      : 'dark'
  const shade = mode === 'dark' ? '#000000' : '#ffffff'
  const tint = mode === 'dark' ? '#ffffff' : '#000000'

  const red = c.red ?? '#e06c75'
  const green = c.green ?? '#98c379'
  const yellow = c.yellow ?? '#e5c07b'
  const blue = c.blue ?? '#61afef'
  const magenta = c.magenta ?? '#c678dd'
  const cyan = c.cyan ?? '#56b6c2'
  const orange = c.orange ?? mix(red, yellow, 0.5)
  const dark_foreground = c.dark_foreground ?? c.color8 ?? mix(fg, bg, 0.45)
  const muted = c.muted ?? c.color8 ?? dark_foreground

  return {
    mode,
    accent: c.accent ?? blue,
    selection: c.selection ?? c.selection_background ?? mix(bg, fg, 0.18),
    muted,
    background: bg,
    dark_background: c.dark_background ?? mix(bg, shade, 0.25),
    darker_background: c.darker_background ?? mix(bg, shade, 0.5),
    lighter_background: c.lighter_background ?? mix(bg, tint, 0.06),
    foreground: fg,
    dark_foreground,
    light_foreground: c.light_foreground ?? fg,
    bright_foreground: c.bright_foreground ?? c.color15 ?? fg,
    red,
    yellow,
    orange,
    green,
    cyan,
    blue,
    magenta,
    bright_red: c.bright_red ?? mix(red, '#ffffff', 0.2),
    bright_yellow: c.bright_yellow ?? mix(yellow, '#ffffff', 0.2),
    bright_green: c.bright_green ?? mix(green, '#ffffff', 0.2),
    bright_cyan: c.bright_cyan ?? mix(cyan, '#ffffff', 0.2),
    bright_blue: c.bright_blue ?? mix(blue, '#ffffff', 0.2),
    bright_magenta: c.bright_magenta ?? mix(magenta, '#ffffff', 0.2),
  }
}
