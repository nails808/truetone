import { PRESETS, getPreset } from "../audio/presets";
import type { Settings } from "../types";

interface Props {
  settings: Settings;
  disabled: boolean;
  onChange: <K extends keyof Settings>(key: K, value: Settings[K]) => void;
  onPreset: (id: string) => void;
}

export function SettingsPanel({ settings, disabled, onChange, onPreset }: Props) {
  const preset = getPreset(settings.genre);

  return (
    <fieldset className="settings" disabled={disabled}>
      <div className="field">
        <md-outlined-select
          class="material-select"
          label="Genre preset"
          value={settings.genre}
          onInput={(event) =>
            onPreset((event.currentTarget as HTMLElement & { value: string }).value)
          }
        >
          {PRESETS.map((p) => (
            <md-select-option key={p.id} value={p.id} headline={p.label} />
          ))}
        </md-outlined-select>
        <p className="field__note">{preset.notes}</p>
      </div>

      <div className="field">
        <div className="field__head">
          <span className="field__label">Texture variation</span>
          <Toggle
            checked={settings.humanise}
            onChange={(value) => onChange("humanise", value)}
            label="Texture variation"
          />
        </div>
        <Slider
          label="Amount"
          value={settings.strength}
          min={0}
          max={1}
          step={0.01}
          format={(v) => `${Math.round(v * 100)}%`}
          disabled={!settings.humanise}
          onChange={(v) => onChange("strength", v)}
        />
        <Slider
          label="Pitch variation"
          value={settings.cents}
          min={0}
          max={20}
          step={0.5}
          format={(v) => `${v.toFixed(1)} ct`}
          disabled={!settings.humanise}
          onChange={(v) => onChange("cents", v)}
        />
        <Slider
          label="Timing variation"
          value={settings.jitterMs}
          min={0}
          max={10}
          step={0.1}
          format={(v) => `${v.toFixed(1)} ms`}
          disabled={!settings.humanise}
          onChange={(v) => onChange("jitterMs", v)}
        />
      </div>

      <div className="field">
        <span className="field__label">Watermark frequency range</span>
        <div className="band">
          <NumberField
            label="Low"
            value={settings.watermarkLow}
            min={2000}
            max={20000}
            step={100}
            suffix="Hz"
            onChange={(v) =>
              onChange("watermarkLow", Math.min(v, settings.watermarkHigh - 100))
            }
          />
          <NumberField
            label="High"
            value={settings.watermarkHigh}
            min={2000}
            max={22000}
            step={100}
            suffix="Hz"
            onChange={(v) =>
              onChange("watermarkHigh", Math.max(v, settings.watermarkLow + 100))
            }
          />
        </div>
        <Slider
          label="Watermark reduction"
          value={settings.reductionDb}
          min={0}
          max={40}
          step={1}
          format={(v) => `${v.toFixed(0)} dB`}
          onChange={(v) => onChange("reductionDb", v)}
        />
        <Slider
          label="Artifact and noise reduction"
          value={settings.propDecrease}
          min={0}
          max={1}
          step={0.01}
          format={(v) => `${Math.round(v * 100)}%`}
          onChange={(v) => onChange("propDecrease", v)}
        />
      </div>

      <div className="field">
        <span className="field__label">Output format</span>
        <p className="field__note">16-bit PCM WAV at the original sample rate.</p>
      </div>
    </fieldset>
  );
}

function Slider(props: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  format: (v: number) => string;
  onChange: (v: number) => void;
  disabled?: boolean;
}) {
  return (
    <label className={`ctl${props.disabled ? " is-disabled" : ""}`}>
      <span className="ctl__label">
        {props.label}
        <span className="ctl__value">{props.format(props.value)}</span>
      </span>
        <md-slider
          class="material-slider"
          min={props.min}
          max={props.max}
          step={props.step}
          value={props.value}
          disabled={props.disabled}
          labeled
          aria-label={props.label}
          valueLabel={props.format(props.value)}
          onInput={(event) =>
            props.onChange(Number((event.currentTarget as HTMLElement & { value: number }).value))
          }
        />
    </label>
  );
}

function NumberField(props: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  suffix: string;
  onChange: (v: number) => void;
}) {
  return (
    <label className="numfield">
      <span className="numfield__label">{props.label}</span>
      <span className="numfield__input">
        <input
          type="number"
          value={props.value}
          min={props.min}
          max={props.max}
          step={props.step}
          onChange={(event) => {
            const value = Number(event.target.value);
            if (Number.isFinite(value)) props.onChange(value);
          }}
        />
        <span className="numfield__suffix">{props.suffix}</span>
      </span>
    </label>
  );
}

function Toggle(props: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <md-switch
      class="material-switch"
      selected={props.checked}
      aria-label={props.label}
      onChange={(event) =>
        props.onChange((event.currentTarget as HTMLElement & { selected: boolean }).selected)
      }
    />
  );
}

