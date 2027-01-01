import { createElement, useCallback, useId, useRef, useState } from 'react';
import { FretNote, midiAt } from '../engine/fretboard';
import { formatNote, Note } from '../engine/notes';
import { POSITION_COUNT } from '../engine/positions';
import { Scale, SCALES } from '../engine/scales';
import { loadSaved } from '../state/savedState';
import { createScaleSlayerStore, InitialState, StoreContext, useScaleSlayer, useScaleSlayerStore } from '../state/store';
import { parseShareable } from '../state/urlState';
import { Controls } from './Controls';
import { Fretboard } from './Fretboard';
import { useAudio, useElementWidth, useFollowPlayback, useSavedSettings, useUrlSync } from './hooks';
import { Orientation, resolveOrientation } from './neckGeometry';
import { PracticeBar } from './PracticeBar';
import { QuizPanel } from './QuizPanel';

export interface ScaleSlayerProps {
    /** Level of the title heading, 1 to 6. Defaults to 1. */
    headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
    /** Show the "Scale Slayer" title. Defaults to true. */
    showTitle?: boolean;
    /**
     * Running as its own page: keeps the settings in the URL so a view can be shared.
     * Leave off when embedding. Defaults to false.
     */
    standalone?: boolean;
    /** "auto" turns the neck vertical when the component is narrower than 820px. Defaults to "auto". */
    orientation?: Orientation | 'auto';
    defaultRoot?: Note;
    defaultScale?: Scale;
    /** Positions shown at start, numbered 1 to 5. */
    defaultPositions?: number[];
    className?: string;
}

const describePositions = (positions: readonly number[]) => {
    if (positions.length === POSITION_COUNT) return 'all positions';
    const names = positions.map((p) => String(p + 1));
    if (names.length === 1) return `position ${names[0]}`;
    return `positions ${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
};

const Body = ({ headingLevel, showTitle, standalone, orientation }: Required<Pick<ScaleSlayerProps,
    'headingLevel' | 'showTitle' | 'standalone' | 'orientation'>>) => {
    const store = useScaleSlayerStore();
    const titleId = useId();
    const rootRef = useRef<HTMLElement>(null);
    const width = useElementWidth(rootRef);
    const resolved = resolveOrientation(orientation, width);
    const engine = useAudio(store);
    useUrlSync(store, standalone);
    useSavedSettings(store, standalone);
    useFollowPlayback(rootRef, resolved === 'vertical');

    const root = useScaleSlayer((s) => s.root);
    const scale = useScaleSlayer((s) => s.scale);
    const view = useScaleSlayer((s) => s.view);
    const labels = useScaleSlayer((s) => s.labels);
    const positions = useScaleSlayer((s) => s.positions);
    const activeKey = useScaleSlayer((s) => s.activeKey);
    const quiz = useScaleSlayer((s) => s.quiz);
    const answer = useScaleSlayer((s) => s.answer);

    const onNoteTap = useCallback((note: FretNote) => {
        void engine.resume().then(() => engine.playNote(midiAt(note.position)));
        if (store.getState().quiz) answer(note);
    }, [engine, store, answer]);

    const scaleName = `${formatNote(root)} ${SCALES[scale].label.toLowerCase()}`;
    const summary = quiz
        ? (quiz.status === 'finished' ? 'Quiz complete' : 'Quiz in progress')
        : view === 'all' ? `All notes, ${scaleName} highlighted` : `${scaleName}, ${describePositions(positions)}`;
    const boardLabel = `Guitar neck, frets 0 to 22. ${summary}.`;

    const board = (
        <Fretboard orientation={resolved} root={root} scale={scale} view={view} labels={labels}
            positions={positions} activeKey={activeKey} quiz={quiz} label={boardLabel} onNoteTap={onNoteTap} />
    );

    return (
        <section ref={rootRef} className="ss-layout" data-orientation={resolved}
            aria-labelledby={showTitle ? titleId : undefined} aria-label={showTitle ? undefined : 'Scale Slayer'}>
            <header className="ss-header">
                {showTitle && createElement(`h${headingLevel}`, { id: titleId, className: 'ss-title' }, 'Scale Slayer')}
                <p className="ss-summary">{summary}</p>
            </header>
            <div className="ss-main">
                <div className="ss-side">
                    {quiz ? <QuizPanel /> : <Controls />}
                    {!quiz && <PracticeBar engine={engine} standalone={standalone} />}
                </div>
                {board}
            </div>
        </section>
    );
};

/** Interactive guitar fretboard for learning scales, positions and the notes on the neck. */
export const ScaleSlayer = ({
    headingLevel = 1,
    showTitle = true,
    standalone = false,
    orientation = 'auto',
    defaultRoot,
    defaultScale,
    defaultPositions,
    className,
}: ScaleSlayerProps) => {
    const [store] = useState(() => {
        const initial: Partial<InitialState> = {};
        if (defaultRoot) initial.root = defaultRoot;
        if (defaultScale) initial.scale = defaultScale;
        if (defaultPositions?.length) {
            const valid = defaultPositions.map((p) => p - 1).filter((p) => p >= 0 && p < POSITION_COUNT);
            if (valid.length) initial.positions = [...new Set(valid)].sort((a, b) => a - b);
        }
        if (!standalone || typeof window === 'undefined') return createScaleSlayerStore(initial);
        const saved = loadSaved();
        const fromUrl = parseShareable(window.location.search);
        // A link shows exactly what it says, so the remembered view only applies without one.
        const remembered = Object.keys(fromUrl).length ? { bpm: saved.bpm ?? 90, bests: saved.bests ?? {} } : saved;
        return createScaleSlayerStore({ ...initial, ...remembered, ...fromUrl });
    });
    const level = Math.min(6, Math.max(1, Math.round(headingLevel))) as ScaleSlayerProps['headingLevel'] & number;

    return (
        <StoreContext.Provider value={store}>
            <div className={['ss-root', className].filter(Boolean).join(' ')}>
                <Body headingLevel={level} showTitle={showTitle} standalone={standalone} orientation={orientation} />
            </div>
        </StoreContext.Provider>
    );
};

export default ScaleSlayer;
