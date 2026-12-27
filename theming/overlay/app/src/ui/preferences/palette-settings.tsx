import * as React from 'react'
import { Select } from '../lib/select'
import { Button } from '../lib/button'
import { Row } from '../lib/row'
import { showOpenDialog } from '../main-process-proxy'
import {
  PalettePresets,
  getPaletteStatus,
  onPaletteStatusChanged,
  setPaletteSettings,
  IPaletteStatus,
} from '../lib/custom-palette'

/**
 * Settings > Appearance > Color palette. Changes apply right away (no Save
 * needed) and are remembered per machine.
 */
export class PaletteSettings extends React.Component<{}, IPaletteStatus> {
  private unsubscribe: (() => void) | null = null

  public constructor(props: {}) {
    super(props)
    this.state = getPaletteStatus()
  }

  public componentDidMount() {
    this.unsubscribe = onPaletteStatusChanged(s => this.setState(s))
  }

  public componentWillUnmount() {
    this.unsubscribe?.()
  }

  private get selectValue() {
    const { settings } = this.state
    return settings.kind === 'preset'
      ? `preset:${settings.presetId}`
      : settings.kind
  }

  private onChange = (event: React.FormEvent<HTMLSelectElement>) => {
    const value = event.currentTarget.value
    const { settings } = this.state
    if (value.startsWith('preset:')) {
      setPaletteSettings({
        ...settings,
        kind: 'preset',
        presetId: value.slice(7),
      })
    } else if (value === 'file' && !settings.filePath) {
      this.onChooseFile()
    } else {
      setPaletteSettings({
        ...settings,
        kind: value as 'compiled' | 'omarchy' | 'file',
      })
    }
  }

  private onChooseFile = async () => {
    const path = await showOpenDialog({
      properties: ['openFile'],
      filters: [
        { name: 'Palette files', extensions: ['toml', 'css'] },
        { name: 'All files', extensions: ['*'] },
      ],
    })
    if (path !== null) {
      setPaletteSettings({
        ...this.state.settings,
        kind: 'file',
        filePath: path,
      })
    }
  }

  public render() {
    const { settings, description, error } = this.state

    return (
      <div className="advanced-section">
        <h2 id="palette-heading">Color palette</h2>

        <Select
          label="Colors"
          value={this.selectValue}
          onChange={this.onChange}
        >
          <option value="compiled">Default for this build</option>
          <option value="omarchy">Follow Omarchy theme</option>
          <option value="file">Custom file…</option>
          <optgroup label="Palettes">
            {PalettePresets.map(p => (
              <option key={p.id} value={`preset:${p.id}`}>
                {p.name}
              </option>
            ))}
          </optgroup>
        </Select>

        {settings.kind === 'file' && (
          <Row>
            <span className="palette-file-path">
              {settings.filePath ?? 'No file chosen'}
            </span>
            <Button onClick={this.onChooseFile} size="small">
              Choose…
            </Button>
          </Row>
        )}

        <div className="git-settings-description">
          {error ? (
            <>
              {error}. {description}.
            </>
          ) : settings.kind === 'file' ? (
            <>
              A colors.toml-style file (the Omarchy format) or a .css file.
              Edits are picked up automatically.
            </>
          ) : settings.kind === 'omarchy' ? (
            <>
              {description}. Switching themes in Omarchy recolors the app. Set
              Theme to System so light themes stay light.
            </>
          ) : settings.kind === 'preset' ? (
            <>Applies in both Light and Dark mode.</>
          ) : (
            <>The palette compiled into this build (shown in Dark mode).</>
          )}
        </div>
      </div>
    )
  }
}
