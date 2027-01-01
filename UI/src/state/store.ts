import { createContext, useContext } from 'react';
import { useStore } from 'zustand';
import { createStore, StoreApi } from 'zustand/vanilla';
import { Note } from '../engine/notes';
import { POSITION_COUNT } from '../engine/positions';
import { Scale } from '../engine/scales';
import { clampBpm } from '../audio/transport';
import { answerQuiz, createQuiz, missedQuestions, nextQuestion, QuizMode, QuizState, revealAnswer } from '../quiz/quiz';
import { FretNote } from '../engine/fretboard';
import { ShareableState } from './urlState';

export const ALL_POSITIONS: readonly number[] = Array.from({ length: POSITION_COUNT }, (_, i) => i);

/** Best full-round score for each quiz. */
export type QuizBests = Partial<Record<QuizMode, number>>;

/** Everything that can be set when a store is created. */
export interface InitialState extends ShareableState {
    bpm: number;
    bests: QuizBests;
}

export interface ScaleSlayerState extends ShareableState {
    bpm: number;
    metronome: boolean;
    playing: boolean;
    /** Position key of the note currently sounding during playback. */
    activeKey: string | null;
    quiz: QuizState | null;
    bests: QuizBests;
    /** The round that just finished beat the previous best. */
    newBest: boolean;

    setRoot(root: Note): void;
    setScale(scale: Scale): void;
    setView(view: ShareableState['view']): void;
    setLabels(labels: ShareableState['labels']): void;
    togglePosition(position: number): void;
    setAllPositions(): void;
    setBpm(bpm: number): void;
    setMetronome(on: boolean): void;
    setPlaying(on: boolean): void;
    setActiveKey(key: string | null): void;
    startQuiz(mode: QuizMode): void;
    answer(note: FretNote): void;
    /** Starts a round made of the questions missed in the one that just finished. */
    reviewMissed(): void;
    revealAnswer(): void;
    advanceQuiz(): void;
    endQuiz(): void;
}

export const DEFAULT_STATE: ShareableState = {
    root: Note.CSharp,
    scale: Scale.PentatonicMinor,
    view: 'scale',
    labels: 'names',
    positions: [1, 3],
};

export type ScaleSlayerStore = StoreApi<ScaleSlayerState>;

export const createScaleSlayerStore = (initial: Partial<InitialState> = {}): ScaleSlayerStore =>
    createStore<ScaleSlayerState>()((set, get) => ({
        ...DEFAULT_STATE,
        bpm: 90,
        bests: {},
        ...initial,
        metronome: false,
        playing: false,
        activeKey: null,
        quiz: null,
        newBest: false,

        setRoot: (root) => set({ root, quiz: null }),
        setScale: (scale) => set({ scale, quiz: null }),
        setView: (view) => set({ view }),
        setLabels: (labels) => set({ labels }),
        togglePosition: (position) => {
            const { positions } = get();
            if (positions.includes(position)) {
                // Keep at least one position selected so the board never goes blank.
                if (positions.length > 1) set({ positions: positions.filter((p) => p !== position) });
            } else {
                set({ positions: [...positions, position].sort((a, b) => a - b) });
            }
        },
        setAllPositions: () => set({ positions: [...ALL_POSITIONS] }),
        setBpm: (bpm) => set({ bpm: clampBpm(bpm) }),
        setMetronome: (metronome) => set({ metronome }),
        setPlaying: (playing) => set(playing ? { playing } : { playing, activeKey: null }),
        setActiveKey: (activeKey) => set({ activeKey }),

        startQuiz: (mode) => {
            const { root, scale } = get();
            // The metronome's button is hidden during a quiz, so it has to stop here too.
            set({ quiz: createQuiz({ mode, root, scale }), playing: false, metronome: false, activeKey: null, newBest: false });
        },
        reviewMissed: () => {
            const { quiz } = get();
            if (!quiz) return;
            const questions = missedQuestions(quiz);
            if (questions.length === 0) return;
            set({ quiz: createQuiz({ mode: quiz.mode, root: quiz.root, scale: quiz.scale, questions }), newBest: false });
        },
        revealAnswer: () => {
            const { quiz } = get();
            if (quiz) set({ quiz: revealAnswer(quiz) });
        },
        answer: (note) => {
            const { quiz } = get();
            if (quiz) set({ quiz: answerQuiz(quiz, note) });
        },
        advanceQuiz: () => {
            const { quiz, bests } = get();
            if (!quiz) return;
            const next = nextQuestion(quiz);
            const finishedRound = next.status === 'finished' && quiz.status !== 'finished' && !next.review;
            if (finishedRound && next.score > (bests[next.mode] ?? 0)) {
                set({ quiz: next, bests: { ...bests, [next.mode]: next.score }, newBest: true });
            } else {
                set({ quiz: next });
            }
        },
        endQuiz: () => set({ quiz: null }),
    }));

export const StoreContext = createContext<ScaleSlayerStore | null>(null);

export function useScaleSlayer<T>(selector: (state: ScaleSlayerState) => T): T {
    const store = useContext(StoreContext);
    if (!store) throw new Error('Scale Slayer components must be rendered inside <ScaleSlayer>.');
    return useStore(store, selector);
}

export const useScaleSlayerStore = (): ScaleSlayerStore => {
    const store = useContext(StoreContext);
    if (!store) throw new Error('Scale Slayer components must be rendered inside <ScaleSlayer>.');
    return store;
};
