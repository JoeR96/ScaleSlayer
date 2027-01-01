import { FretNote, positionKey } from '../engine/fretboard';
import { CHROMATIC, Note } from '../engine/notes';
import { Scale, SCALES, scaleNotes } from '../engine/scales';

/**
 * Two drills:
 * - "note": find a named note anywhere on the neck.
 * - "degree": find a degree of the current scale inside the chosen positions.
 */
export type QuizMode = 'note' | 'degree';

export const QUIZ_LENGTH = 10;

export interface QuizQuestion {
    target: Note;
    /** Set in degree mode, for example "b3". */
    degree?: string;
}

export interface QuizFeedback {
    key: string;
    note: Note;
    correct: boolean;
}

export interface QuizState {
    mode: QuizMode;
    root: Note;
    scale: Scale;
    questions: QuizQuestion[];
    index: number;
    /** Questions answered right on the first tap. */
    score: number;
    /** Whether the current question has had a wrong tap. */
    missed: boolean;
    /** "revealed" means the player gave up and is being shown the answer. */
    status: 'asking' | 'correct' | 'revealed' | 'finished';
    /** One entry per finished question: true when it was right first time. */
    results: boolean[];
    /** A short round built from the questions missed last time. Never counts towards the best score. */
    review: boolean;
    feedback: QuizFeedback | null;
    startedAt: number;
    finishedAt: number | null;
}

export interface QuizSetup {
    mode: QuizMode;
    root: Note;
    scale: Scale;
    random?: () => number;
    now?: number;
    length?: number;
    /** Ask exactly these instead of picking at random. Makes this a review round. */
    questions?: QuizQuestion[];
}

/** Picks length items, never the same one twice in a row. */
const pickSequence = <T>(items: readonly T[], length: number, random: () => number): T[] => {
    const out: T[] = [];
    while (out.length < length) {
        const candidate = items[Math.floor(random() * items.length) % items.length];
        if (items.length > 1 && candidate === out[out.length - 1]) continue;
        out.push(candidate);
    }
    return out;
};

export const createQuiz = ({ mode, root, scale, random = Math.random, now = Date.now(), length = QUIZ_LENGTH, questions: given }: QuizSetup): QuizState => {
    let questions: QuizQuestion[];
    if (given) {
        questions = given;
    } else if (mode === 'note') {
        questions = pickSequence(CHROMATIC, length, random).map((target) => ({ target }));
    } else {
        const names = scaleNotes(root, scale);
        const degrees = SCALES[scale].degrees;
        questions = pickSequence(names.map((_, i) => i), length, random)
            .map((i) => ({ target: names[i], degree: degrees[i] }));
    }
    return {
        mode, root, scale, questions,
        index: 0, score: 0, missed: false,
        status: 'asking', results: [], review: given !== undefined, feedback: null,
        startedAt: now, finishedAt: null,
    };
};

export const currentQuestion = (state: QuizState): QuizQuestion | undefined => state.questions[state.index];

/** Records a tap. A wrong tap marks the question as missed; the player keeps trying until right. */
export const answerQuiz = (state: QuizState, tapped: FretNote): QuizState => {
    if (state.status !== 'asking') return state;
    const question = currentQuestion(state);
    if (!question) return state;
    const correct = tapped.note === question.target;
    const feedback = { key: positionKey(tapped.position), note: tapped.note, correct };
    if (!correct) return { ...state, missed: true, feedback };
    return {
        ...state,
        score: state.missed ? state.score : state.score + 1,
        status: 'correct',
        feedback,
    };
};

/** Gives up on the current question. It counts as missed. */
export const revealAnswer = (state: QuizState): QuizState =>
    state.status === 'asking' ? { ...state, missed: true, status: 'revealed', feedback: null } : state;

/** The questions that were not right first time, each listed once. */
export const missedQuestions = (state: QuizState): QuizQuestion[] => {
    const seen = new Set<Note>();
    return state.questions.filter((q, i) => {
        if (state.results[i] !== false || seen.has(q.target)) return false;
        seen.add(q.target);
        return true;
    });
};

/** Moves on after a correct or revealed answer, or finishes the round. */
export const nextQuestion = (state: QuizState, now = Date.now()): QuizState => {
    if (state.status !== 'correct' && state.status !== 'revealed') return state;
    const results = [...state.results, !state.missed];
    const index = state.index + 1;
    if (index >= state.questions.length) {
        return { ...state, results, status: 'finished', feedback: null, finishedAt: now };
    }
    return { ...state, results, index, missed: false, status: 'asking', feedback: null };
};

export const elapsedSeconds = (state: QuizState, now = Date.now()): number =>
    Math.max(0, Math.round(((state.finishedAt ?? now) - state.startedAt) / 1000));
