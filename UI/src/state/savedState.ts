import { clampBpm } from '../audio/transport';
import { QUIZ_LENGTH, QuizMode } from '../quiz/quiz';
import type { InitialState, QuizBests } from './store';
import { parseShareable, serializeShareable } from './urlState';

const STORAGE_KEY = 'scale-slayer:v1';
const MODES: readonly QuizMode[] = ['note', 'degree'];

/** What the standalone site remembers between visits. Anything missing or invalid is ignored. */
export const loadSaved = (): Partial<InitialState> => {
    try {
        const raw: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null');
        if (typeof raw !== 'object' || raw === null) return {};
        const { view, bpm, bests } = raw as { view?: unknown; bpm?: unknown; bests?: unknown };
        const out: Partial<InitialState> = typeof view === 'string' ? parseShareable(view) : {};
        if (typeof bpm === 'number' && Number.isFinite(bpm)) out.bpm = clampBpm(bpm);
        if (typeof bests === 'object' && bests !== null) {
            const valid: QuizBests = {};
            MODES.forEach((mode) => {
                const score = (bests as Record<string, unknown>)[mode];
                if (typeof score === 'number' && score > 0 && score <= QUIZ_LENGTH) valid[mode] = score;
            });
            out.bests = valid;
        }
        return out;
    } catch {
        // Storage can be blocked or hold something unreadable. Start fresh.
        return {};
    }
};

export const save = (state: InitialState): void => {
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
            view: serializeShareable(state), bpm: state.bpm, bests: state.bests,
        }));
    } catch {
        // Nothing to do: the app works the same, it just won't remember.
    }
};
