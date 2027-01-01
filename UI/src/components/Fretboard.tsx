import { memo, useMemo } from 'react';
import { ALL_FRET_NOTES, FretNote, MAX_FRET, positionKey, STRING_COUNT, STRING_NAMES } from '../engine/fretboard';
import { formatNote, Note } from '../engine/notes';
import { notesInPositions } from '../engine/positions';
import { degreeOf, Scale, scaleNotes } from '../engine/scales';
import { currentQuestion, QuizState } from '../quiz/quiz';
import { createNeckGeometry, NOTE_RADIUS, Orientation } from './neckGeometry';
import { inkFor, NOTE_COLORS } from './noteColors';

export interface FretboardProps {
    orientation: Orientation;
    root: Note;
    scale: Scale;
    view: 'scale' | 'all';
    labels: 'names' | 'degrees';
    positions: readonly number[];
    activeKey: string | null;
    quiz: QuizState | null;
    label: string;
    onNoteTap(note: FretNote): void;
}

interface Dot {
    note: FretNote;
    key: string;
    fill: string;
    ink: string;
    text: string;
    isRoot: boolean;
    dim: boolean;
}

const NEUTRAL = '#8a8a8a';

/** Which dots to draw, and how, for the current mode. */
const useDots = ({ root, scale, view, labels, positions, quiz }: FretboardProps): { dots: Dot[]; tapAll: boolean } =>
    useMemo(() => {
        const inScale = new Set(scaleNotes(root, scale));
        const label = (n: FretNote) =>
            labels === 'degrees' ? degreeOf(n.note, root, scale) ?? formatNote(n.note) : formatNote(n.note);
        const toDot = (n: FretNote, overrides: Partial<Dot> = {}): Dot => {
            const fill = NOTE_COLORS[n.note];
            return {
                note: n,
                key: positionKey(n.position),
                fill,
                ink: inkFor(fill),
                text: label(n),
                isRoot: n.note === root,
                dim: false,
                ...overrides,
            };
        };

        if (quiz) {
            if (quiz.mode === 'note') return { dots: [], tapAll: true };
            // Degree drill: the scale shape as plain dots, no names, no colours, no root ring.
            const shape = notesInPositions(quiz.root, quiz.scale, positions);
            return {
                dots: shape.map((n) => toDot(n, { fill: NEUTRAL, ink: '#141414', text: '', isRoot: false })),
                tapAll: false,
            };
        }

        if (view === 'all') {
            return { dots: ALL_FRET_NOTES.map((n) => toDot(n, { dim: !inScale.has(n.note) })), tapAll: false };
        }
        return { dots: notesInPositions(root, scale, positions).map((n) => toDot(n)), tapAll: false };
    }, [root, scale, view, labels, positions, quiz]);

export const Fretboard = memo(function Fretboard(props: FretboardProps) {
    const { orientation, activeKey, quiz, label, onNoteTap } = props;
    const g = useMemo(() => createNeckGeometry(orientation), [orientation]);
    const { dots, tapAll } = useDots(props);
    const feedback = quiz?.feedback ?? null;
    const revealed = quiz?.status === 'revealed' ? currentQuestion(quiz) : undefined;
    const answers = revealed
        ? (tapAll ? ALL_FRET_NOTES : dots.map((d) => d.note)).filter((n) => n.note === revealed.target)
        : [];
    const strings = Array.from({ length: STRING_COUNT }, (_, i) => i + 1);
    const frets = Array.from({ length: MAX_FRET + 1 }, (_, i) => i);
    const fontSize = 13;

    return (
        <div className="ss-board" data-orientation={orientation}>
            <svg
                className="ss-board__svg"
                viewBox={`0 0 ${g.width} ${g.height}`}
                role="img"
                aria-label={label}
                preserveAspectRatio="xMidYMin meet"
            >
                <g className="ss-board__inlays" aria-hidden="true">
                    {g.inlays.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={6} />)}
                </g>

                <g className="ss-board__wires" aria-hidden="true">
                    {frets.slice(1).map((f) => {
                        const w = g.fretWire(f);
                        return <line key={f} {...w} className={f === 1 ? 'ss-board__nut' : undefined} />;
                    })}
                    {(() => {
                        const w = g.fretWire(MAX_FRET + 1);
                        return <line {...w} />;
                    })()}
                </g>

                <g className="ss-board__strings" aria-hidden="true">
                    {strings.map((s) => (
                        <line key={s} {...g.stringLine(s)} strokeWidth={1 + (s - 1) * 0.35} />
                    ))}
                </g>

                <g className="ss-board__labels" aria-hidden="true" fontSize={fontSize}>
                    {frets.map((f) => {
                        const p = g.fretNumberAt(f);
                        return (
                            <text key={f} x={p.x} y={p.y} dominantBaseline="central" textAnchor="middle"
                                className={[3, 5, 7, 9, 12, 15, 17, 19, 21].includes(f) ? 'is-marked' : undefined}>
                                {f}
                            </text>
                        );
                    })}
                    {strings.map((s) => {
                        const p = g.stringNameAt(s);
                        return (
                            <text key={s} x={p.x} y={p.y} dominantBaseline="central" textAnchor="middle" className="is-string">
                                {STRING_NAMES[s]}
                            </text>
                        );
                    })}
                </g>

                {tapAll && (
                    <g className="ss-board__targets">
                        {ALL_FRET_NOTES.map((n) => {
                            const c = g.noteCenter(n.position);
                            return (
                                <circle key={positionKey(n.position)} cx={c.x} cy={c.y} r={NOTE_RADIUS + 4}
                                    className="ss-board__target" onClick={() => onNoteTap(n)} />
                            );
                        })}
                    </g>
                )}

                <g className="ss-board__notes">
                    {dots.map((d) => {
                        const c = g.noteCenter(d.note.position);
                        const active = d.key === activeKey;
                        return (
                            <g key={d.key}
                                className={['ss-note', d.dim && 'is-dim', active && 'is-active', d.isRoot && 'is-root']
                                    .filter(Boolean).join(' ')}
                                onClick={() => onNoteTap(d.note)}>
                                {/* Larger invisible hit area for fingers. */}
                                <circle cx={c.x} cy={c.y} r={NOTE_RADIUS + 4} className="ss-note__hit" />
                                {d.isRoot && <circle cx={c.x} cy={c.y} r={NOTE_RADIUS + 3.5} className="ss-note__ring" />}
                                <circle cx={c.x} cy={c.y} r={NOTE_RADIUS} fill={d.fill} className="ss-note__dot" />
                                {d.text && (
                                    <text x={c.x} y={c.y} dominantBaseline="central" textAnchor="middle"
                                        fill={d.ink} fontSize={d.text.length > 2 ? 11 : 13} className="ss-note__text">
                                        {d.text}
                                    </text>
                                )}
                            </g>
                        );
                    })}
                </g>

                {answers.length > 0 && (
                    <g className="ss-feedback is-correct" pointerEvents="none">
                        {answers.map((n) => {
                            const c = g.noteCenter(n.position);
                            return (
                                <g key={positionKey(n.position)}>
                                    <circle cx={c.x} cy={c.y} r={NOTE_RADIUS + 2} />
                                    <text x={c.x} y={c.y} dominantBaseline="central" textAnchor="middle" fontSize={13}>
                                        {formatNote(n.note)}
                                    </text>
                                </g>
                            );
                        })}
                    </g>
                )}

                {feedback && (() => {
                    const n = ALL_FRET_NOTES.find((x) => positionKey(x.position) === feedback.key);
                    if (!n) return null;
                    const c = g.noteCenter(n.position);
                    return (
                        <g className={`ss-feedback ${feedback.correct ? 'is-correct' : 'is-wrong'}`} pointerEvents="none">
                            <circle cx={c.x} cy={c.y} r={NOTE_RADIUS + 2} />
                            <text x={c.x} y={c.y} dominantBaseline="central" textAnchor="middle" fontSize={13}>
                                {formatNote(feedback.note)}
                            </text>
                        </g>
                    );
                })()}
            </svg>
        </div>
    );
});
