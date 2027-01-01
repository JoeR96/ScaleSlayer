import { useId } from 'react';
import { CHROMATIC, formatNote, spokenNote } from '../engine/notes';
import { POSITION_COUNT } from '../engine/positions';
import { isScale, SCALE_LIST, ScaleGroup } from '../engine/scales';
import { ALL_POSITIONS, useScaleSlayer } from '../state/store';

interface SegmentedProps<T extends string> {
    label: string;
    value: T;
    options: ReadonlyArray<{ value: T; label: string }>;
    onChange(value: T): void;
}

function Segmented<T extends string>({ label, value, options, onChange }: SegmentedProps<T>) {
    const id = useId();
    return (
        <div className="ss-field ss-field--inline">
            <span className="ss-label" id={id}>{label}</span>
            <div className="ss-segmented" role="group" aria-labelledby={id}>
                {options.map((o) => (
                    <button key={o.value} type="button" className="ss-chip" aria-pressed={o.value === value}
                        onClick={() => onChange(o.value)}>
                        {o.label}
                    </button>
                ))}
            </div>
        </div>
    );
}

const KeyPicker = () => {
    const id = useId();
    const root = useScaleSlayer((s) => s.root);
    const setRoot = useScaleSlayer((s) => s.setRoot);
    return (
        <div className="ss-field ss-field--key">
            <span className="ss-label" id={id}>Key</span>
            <div className="ss-keys" role="group" aria-labelledby={id}>
                {CHROMATIC.map((note) => (
                    <button key={note} type="button" className="ss-chip" aria-pressed={note === root}
                        aria-label={spokenNote(note)} onClick={() => setRoot(note)}>
                        {formatNote(note)}
                    </button>
                ))}
            </div>
        </div>
    );
};

const GROUPS: ScaleGroup[] = ['Pentatonic and blues', 'Major and minor', 'Modes'];

const ScalePicker = () => {
    const id = useId();
    const scale = useScaleSlayer((s) => s.scale);
    const setScale = useScaleSlayer((s) => s.setScale);
    return (
        <div className="ss-field">
            <label className="ss-label" htmlFor={id}>Scale</label>
            <div className="ss-select">
                <select id={id} value={scale} onChange={(e) => isScale(e.target.value) && setScale(e.target.value)}>
                    {GROUPS.map((group) => (
                        <optgroup key={group} label={group}>
                            {SCALE_LIST.filter((d) => d.group === group).map((d) => (
                                <option key={d.scale} value={d.scale}>{d.label}</option>
                            ))}
                        </optgroup>
                    ))}
                </select>
            </div>
        </div>
    );
};

const PositionPicker = () => {
    const id = useId();
    const positions = useScaleSlayer((s) => s.positions);
    const view = useScaleSlayer((s) => s.view);
    const togglePosition = useScaleSlayer((s) => s.togglePosition);
    const setAllPositions = useScaleSlayer((s) => s.setAllPositions);
    const all = positions.length === POSITION_COUNT;
    const disabled = view === 'all';
    return (
        <div className="ss-field ss-field--positions">
            <span className="ss-label" id={id}>Positions</span>
            <div className="ss-positions" role="group" aria-labelledby={id}>
                {ALL_POSITIONS.map((p) => (
                    <button key={p} type="button" className="ss-chip" disabled={disabled}
                        aria-pressed={positions.includes(p)} aria-label={`Position ${p + 1}`}
                        onClick={() => togglePosition(p)}>
                        {p + 1}
                    </button>
                ))}
                <button type="button" className="ss-chip ss-chip--wide" disabled={disabled}
                    aria-pressed={all} onClick={setAllPositions}>
                    All
                </button>
            </div>
            {disabled && <p className="ss-hint">Positions apply when showing the scale.</p>}
        </div>
    );
};

export const Controls = () => {
    const view = useScaleSlayer((s) => s.view);
    const labels = useScaleSlayer((s) => s.labels);
    const setView = useScaleSlayer((s) => s.setView);
    const setLabels = useScaleSlayer((s) => s.setLabels);
    return (
        <div className="ss-panel ss-controls">
            <KeyPicker />
            <div className="ss-row">
                <ScalePicker />
                <Segmented label="Show" value={view} onChange={setView}
                    options={[{ value: 'scale', label: 'Scale' }, { value: 'all', label: 'All notes' }]} />
                <Segmented label="Labels" value={labels} onChange={setLabels}
                    options={[{ value: 'names', label: 'Names' }, { value: 'degrees', label: 'Degrees' }]} />
            </div>
            <PositionPicker />
        </div>
    );
};
