import {
  IPaletteTokens,
  mix,
  rgba,
  readableOn,
  ensureContrast,
  contrast,
} from './tokens'

/**
 * Variables the dark theme defines as references to others. They are repeated
 * so the palette also holds when the app is in Light mode.
 */
const References: { [name: string]: string } = {
  'secondary-button-border-color': 'var(--box-border-contrast-color)',
  'secondary-button-hover-background': 'var(--secondary-button-background)',
  'secondary-button-text-color': 'var(--text-color)',
  'button-destructive-text-color': 'var(--text-color)',
  'segmented-control-track-background': 'var(--box-background-color)',
  'segmented-control-text-color': 'var(--text-secondary-color)',
  'segmented-control-selected-text-color': 'var(--text-color)',
  'commit-message-icon-warning-color': 'var(--input-icon-warning-color)',
  'commit-message-icon-error-color': 'var(--input-icon-error-color)',
  'commit-message-action-button-separator-color':
    'var(--box-border-contrast-color)',
  'box-hover-text-color': 'var(--text-color)',
  'box-selected-text-color': 'var(--text-color)',
  'toolbar-border-color': 'var(--box-border-color)',
  'toolbar-text-color': 'var(--text-color)',
  'toolbar-text-secondary-color': 'var(--text-secondary-color)',
  'toolbar-button-color': 'var(--toolbar-text-color)',
  'toolbar-button-border-color': 'var(--box-border-color)',
  'toolbar-button-secondary-color': 'var(--toolbar-text-secondary-color)',
  'toolbar-button-hover-border-color': 'var(--toolbar-button-border-color)',
  'toolbar-button-active-color': 'var(--text-color)',
  'toolbar-button-active-background-color': 'var(--background-color)',
  'toolbar-button-active-border-color': 'var(--background-color)',
  'app-menu-button-color': 'var(--toolbar-text-color)',
  'app-menu-button-hover-color': 'var(--toolbar-button-hover-color)',
  'app-menu-button-hover-background-color':
    'var(--toolbar-button-hover-background-color)',
  'app-menu-button-active-color': 'var(--text-color)',
  'app-menu-pane-color': 'var(--text-color)',
  'app-menu-pane-secondary-color': 'var(--text-secondary-color)',
  'tab-bar-background-color': 'var(--box-background-color)',
  'tab-bar-count-color': 'var(--text-color)',
  'list-item-badge-color': 'var(--text-color)',
  'toast-notification-color': 'var(--text-color)',
  'diff-text-color': 'var(--text-color)',
  'diff-selected-text-color': 'var(--text-color)',
  'diff-add-text-color': 'var(--diff-text-color)',
  'diff-hover-text-color': 'var(--diff-text-color)',
  'diff-add-hover-text-color': 'var(--text-color)',
  'diff-delete-hover-text-color': 'var(--text-color)',
  'diff-empty-row-gutter-background-color':
    'var(--diff-gutter-background-color)',
  'form-error-text-color': 'var(--text-color)',
  'dialog-banner-success-text-color': 'var(--text-color)',
  'input-warning-text-color': 'var(--dialog-warning-color)',
  'banner-warning-text-color': 'var(--text-color)',
}

/**
 * Turn palette tokens into the CSS variables that app/styles/themes/_dark.scss
 * defines. Variables that only point at other variables are left alone, so
 * they follow automatically.
 */
export function paletteToCss(p: IPaletteTokens): string {
  const dark = p.mode === 'dark'
  const bg = p.background
  const fg = p.foreground
  const text = dark ? mix(fg, p.bright_foreground, 0.5) : fg
  const secondary = mix(text, bg, 0.25)
  const faint = ensureContrast(p.dark_foreground, bg, 3, text)

  const panel = p.dark_background
  const deep = p.darker_background
  const hover = mix(bg, text, 0.07)
  const selected = mix(bg, text, 0.13)
  const raised = mix(bg, text, 0.18)
  const border = dark ? deep : mix(bg, text, 0.14)
  const contrastBorder = mix(bg, text, 0.32)

  let primary = mix(p.accent, bg, dark ? 0.42 : 0.1)
  let onPrimary = readableOn(primary, '#ffffff', p.bright_foreground, bg)
  // Keep button text readable: push the button away from its text color.
  primary = ensureContrast(
    primary,
    onPrimary,
    4.5,
    contrast(onPrimary, '#000000') > contrast(onPrimary, '#ffffff')
      ? '#000000'
      : '#ffffff'
  )
  onPrimary = readableOn(primary, '#ffffff', p.bright_foreground, bg)
  const primaryHover = mix(primary, p.accent, 0.25)
  const accentSoft = mix(bg, p.accent, 0.22)
  const accentMid = mix(bg, p.accent, 0.4)

  const destructive = mix(bg, p.red, 0.55)
  const shadow = dark ? 'rgba(0, 0, 0, 0.45)' : 'rgba(0, 0, 0, 0.15)'

  const v: { [name: string]: string } = {
    'color-new': p.green,
    'color-deleted': p.red,
    'color-modified': p.yellow,
    'color-renamed': p.blue,
    'color-conflicted': p.orange,

    'text-color': text,
    'text-secondary-color': secondary,
    'text-secondary-color-muted': faint,
    'background-color': bg,

    'button-background': primary,
    'button-hover-background': primaryHover,
    'button-text-color': onPrimary,
    'button-focus-border-color': p.accent,

    'link-button-color': p.accent,
    'link-button-hover-color': mix(p.accent, text, 0.2),
    'link-button-selected-hover-color': p.accent,

    'secondary-button-background': hover,
    'secondary-button-hover-border-color': mix(bg, text, 0.5),
    'secondary-button-focus-shadow-color': rgba(p.accent, 0.5),
    'secondary-button-focus-border-color': p.accent,

    'button-destructive-background': rgba(p.red, 0.25),
    'button-destructive-border-color': destructive,
    'button-destructive-hover-background': mix(bg, p.red, 0.7),
    'button-destructive-hover-border-color': destructive,
    'button-destructive-focus-background': destructive,
    'button-destructive-focus-border-color': destructive,

    'segmented-control-track-border-color': hover,
    'segmented-control-hover-background': rgba(hover, 0.6),
    'segmented-control-selected-background': selected,
    'segmented-control-selected-border-color': contrastBorder,

    'badge-icon-color': secondary,
    'input-icon-warning-color': p.yellow,
    'input-icon-error-color': p.red,
    'input-icon-hover-background-color': hover,

    'copilot-commit-glow-color': rgba(p.accent, 0.16),
    'copilot-commit-accent-color': p.accent,

    'scroll-bar-thumb-background-color': rgba(text, 0.18),
    'scroll-bar-thumb-background-color-active': rgba(text, 0.4),

    'box-background-color': panel,
    'box-alt-background-color': hover,
    'box-skeleton-background-color': raised,
    'skeleton-background-gradient': `-webkit-linear-gradient(left, ${rgba(
      bg,
      0
    )} 0%, ${rgba(bg, 0.5)} 50%, ${rgba(bg, 0)} 100%)`,
    'box-border-color': border,
    'box-border-contrast-color': contrastBorder,
    'box-border-accent-color': p.accent,
    'box-selected-background-color': selected,
    'box-hover-background-color': hover,
    'box-selected-border-color': contrastBorder,
    'box-selected-active-background-color': primary,
    'box-selected-active-text-color': onPrimary,
    'box-selected-active-border-color': p.accent,
    'box-overflow-shadow-background': `linear-gradient(180deg, ${rgba(
      bg,
      0
    )} 0%, ${rgba(bg, 1)} 90%, ${rgba(bg, 1)} 100%)`,
    'no-shadow-top': `linear-gradient(${bg}, rgba(255, 255, 255, 0))`,
    'no-shadow-bottom': `linear-gradient(rgba(255, 255, 255, 0), ${bg})`,
    'top-shadow': `linear-gradient(0deg, ${rgba(
      bg,
      0
    )} 0%, ${shadow} 90%, ${shadow} 100%)`,
    'bottom-shadow': `linear-gradient(180deg, ${rgba(
      bg,
      0
    )} 0%, ${shadow} 90%, ${shadow} 100%) 0 100%`,
    'box-placeholder-color': faint,

    'co-author-tag-background-color': accentSoft,
    'co-author-tag-border-color': primary,
    'commit-warning-badge-background-color': bg,
    'commit-warning-badge-border-color': raised,
    'shadow-color': shadow,

    'toolbar-background-color': panel,
    'toolbar-button-hover-color': p.bright_foreground,
    'toolbar-button-hover-background-color': hover,
    'toolbar-button-focus-background-color': hover,
    'toolbar-button-progress-color': hover,
    'toolbar-button-focus-progress-color': selected,
    'toolbar-button-hover-progress-color': selected,
    'toolbar-dropdown-open-progress-color': secondary,
    'toolbar-dropdown-text-warning-color': p.orange,
    'toolbar-dropdown-text-hover-color': p.bright_foreground,
    'toolbar-tooltip-background-color': raised,
    'toolbar-tooltip-shadow-color': deep,

    'app-menu-button-active-background-color': hover,
    'app-menu-pane-background-color': panel,
    'app-menu-divider-color': raised,

    'toolbar-badge-background-color': raised,
    'toolbar-badge-active-background-color': raised,

    'tab-bar-active-color': p.accent,
    'tab-bar-hover-background-color': hover,
    'tab-bar-count-background-color': raised,

    'list-item-badge-background-color': raised,
    'branch-pill-background-color': hover,
    'list-item-selected-badge-color': p.bright_foreground,
    'list-item-selected-badge-background-color': contrastBorder,
    'list-item-selected-active-badge-color': primary,
    'list-item-selected-active-badge-background-color': onPrimary,
    'list-item-hover-background-color': hover,

    'toast-notification-background-color': rgba(deep, 0.9),

    'focus-color': p.accent,
    'accent-color': p.cyan,
    'diff-linenumber-focus-color': p.cyan,
    'text-field-focus-shadow-color': rgba(p.accent, 0.25),

    'primary-suggested-action-background': accentSoft,
    'primary-suggested-action-border-color': primary,
    'suggested-action-icon-color': p.accent,

    'diff-alt-text-color': secondary,
    'diff-border-color': hover,
    'diff-gutter-color': hover,
    'diff-gutter-background-color': panel,
    'diff-line-number-color': faint,

    'diff-selected-background-color': accentSoft,
    'diff-selected-border-color': primary,
    'diff-selected-gutter-color': primary,

    'diff-add-background-color': mix(bg, p.green, 0.14),
    'diff-add-border-color': mix(bg, p.green, 0.2),
    'diff-add-gutter-color': mix(bg, p.green, 0.2),
    'diff-add-gutter-background-color': mix(bg, p.green, 0.1),
    'diff-add-inner-background-color': mix(bg, p.green, 0.34),

    'diff-delete-background-color': mix(bg, p.red, 0.14),
    'diff-delete-border-color': mix(bg, p.red, 0.2),
    'diff-delete-gutter-color': mix(bg, p.red, 0.2),
    'diff-delete-gutter-background-color': mix(bg, p.red, 0.1),
    'diff-delete-inner-background-color': mix(bg, p.red, 0.34),
    'diff-delete-text-color': text,

    'diff-hunk-background-color': panel,
    'diff-hunk-border-color': hover,
    'diff-hunk-gutter-color': hover,
    'diff-hunk-gutter-background-color': deep,
    'diff-hunk-text-color': faint,

    'diff-hover-background-color': accentMid,
    'diff-hover-border-color': p.accent,
    'diff-hover-gutter-color': p.accent,

    'diff-add-hover-background-color': mix(bg, p.green, 0.26),
    'diff-add-hover-border-color': mix(bg, p.green, 0.5),
    'diff-add-hover-gutter-color': mix(bg, p.green, 0.5),

    'diff-delete-hover-background-color': mix(bg, p.red, 0.26),
    'diff-delete-hover-border-color': mix(bg, p.red, 0.5),
    'diff-delete-hover-gutter-color': mix(bg, p.red, 0.5),

    'diff-empty-row-background-color': mix(bg, panel, 0.5),
    'diff-empty-hunk-handle': raised,

    'syntax-variable-color': text,
    'syntax-alt-variable-color': p.cyan,
    'syntax-keyword-color': p.magenta,
    'syntax-atom-color': p.orange,
    'syntax-string-color': p.green,
    'syntax-qualifier-color': p.blue,
    'syntax-type-color': p.bright_cyan,
    'syntax-comment-color': faint,
    'syntax-tag-color': p.red,
    'syntax-attribute-color': p.cyan,
    'syntax-link-color': p.blue,
    'syntax-header-color': p.blue,
    'syntax-quote-color': p.green,

    'error-color': p.red,
    'form-error-background': mix(bg, p.red, 0.14),
    'form-error-border-color': destructive,
    'dialog-banner-success-background': rgba(p.green, 0.2),
    'dialog-banner-success-border-color': mix(bg, p.green, 0.5),
    'input-error-text-color': p.red,
    'overlay-background-color': dark
      ? 'rgba(0, 0, 0, 0.5)'
      : 'rgba(0, 0, 0, 0.25)',
    'dialog-warning-color': p.yellow,
    'dialog-information-color': p.blue,
    'dialog-error-color': p.red,

    'banner-warning-background': mix(bg, p.yellow, 0.12),
    'banner-warning-link-color': p.accent,
    'banner-warning-icon-color': p.yellow,

    'file-warning-background-color': rgba(p.yellow, 0.12),
    'file-warning-color': p.yellow,
    'file-warning-border-color': rgba(p.yellow, 0.3),

    'tooltip-background-color': raised,
    'tooltip-color': text,
    'tooltip-shadow-color': deep,

    'path-segment-background': raised,
    'path-segment-background-focus': mix(bg, text, 0.24),

    'status-pending-color': p.yellow,
    'status-error-color': p.red,
    'status-success-color': p.green,

    'pr-open-icon-color': p.green,
    'pr-draft-icon-color': faint,
    'pr-timeline-line-color': contrastBorder,
    'pr-changes-requested-icon-background-color': mix(bg, p.red, 0.75),
    'pr-approved-icon-background-color': mix(bg, p.green, 0.75),
    'pr-commented-icon-color': secondary,
    'pr-commented-icon-background-color': raised,

    'unpushed-branch-color': p.yellow,

    'call-to-action-bubble-background-color': primary,
    'call-to-action-bubble-color': onPrimary,

    'title-tool-tip-background-color': raised,

    'md-border-default-color': raised,
    'md-border-muted-color': hover,
    'md-canvas-default-color': panel,
    'md-canvas-subtle-color': hover,
    'md-fg-default-color': text,
    'md-fg-muted-color': faint,
    'md-danger-fg-color': p.red,
    'md-neutral-muted-color': rgba(p.muted, 0.4),
    'md-accent-emphasis-color': primary,
    'md-accent-fg-color': p.accent,
  }

  const body = Object.entries({ ...References, ...v })
    .map(([name, value]) => `  --${name}: ${value};`)
    .join('\n')

  // Applied whether the app is in Light or Dark mode, so the palette wins
  // either way. The illustration filter is the one thing that differs.
  const illustrations = dark
    ? 'filter: invert() grayscale(1) brightness(8) contrast(0.6);'
    : 'filter: none;'

  return (
    `body.theme-dark, body.theme-light {\n${body}\n}\n` +
    `body.theme-dark .blankslate-image, body.theme-light .blankslate-image { ${illustrations} }\n`
  )
}
