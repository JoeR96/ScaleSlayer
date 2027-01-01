import { describe, expect, it } from 'vitest';
import { Note } from '../engine/notes';
import { Scale } from '../engine/scales';
import { currentQuestion } from '../quiz/quiz';
import { createScaleSlayerStore, DEFAULT_STATE } from './store';
import { parseShareable, serializeShareable } from './urlState';

describe('url state', () => {
    it('round-trips every shareable setting', () => {
        const state = { root: Note.FSharp, scale: Scale.Dorian, view: 'all' as const, labels: 'degrees' as const, positions: [0, 2, 4] };
        expect(parseShareable(serializeShareable(state))).toEqual(state);
    });

    it('ignores invalid values and keeps unrelated parameters', () => {
        expect(parseShareable('?root=H&scale=Nope&view=x&labels=y&pos=0,9,abc')).toEqual({});
        expect(serializeShareable(DEFAULT_STATE, '?utm=abc')).toContain('utm=abc');
    });

    it('uses 1-based position numbers in the link', () => {
        expect(serializeShareable({ ...DEFAULT_STATE, positions: [3, 1] })).toContain('pos=2%2C4');
        expect(parseShareable('?pos=2,4,2').positions).toEqual([1, 3]);
    });
});

describe('store', () => {
    it('starts from the defaults and accepts overrides', () => {
        const store = createScaleSlayerStore({ root: Note.E });
        expect(store.getState().root).toBe(Note.E);
        expect(store.getState().scale).toBe(DEFAULT_STATE.scale);
    });

    it('keeps instances independent', () => {
        const a = createScaleSlayerStore();
        const b = createScaleSlayerStore();
        a.getState().setRoot(Note.G);
        expect(b.getState().root).toBe(DEFAULT_STATE.root);
    });

    it('never deselects the last position', () => {
        const store = createScaleSlayerStore({ positions: [2] });
        store.getState().togglePosition(2);
        expect(store.getState().positions).toEqual([2]);
        store.getState().togglePosition(0);
        expect(store.getState().positions).toEqual([0, 2]);
        store.getState().setAllPositions();
        expect(store.getState().positions).toEqual([0, 1, 2, 3, 4]);
    });

    it('stops playback when a quiz starts and ends the quiz when the key changes', () => {
        const store = createScaleSlayerStore();
        store.getState().setPlaying(true);
        store.getState().startQuiz('note');
        expect(store.getState().playing).toBe(false);
        expect(store.getState().quiz?.questions).toHaveLength(10);
        store.getState().setRoot(Note.A);
        expect(store.getState().quiz).toBeNull();
    });

    it('stops the metronome when a quiz starts, since its button is hidden', () => {
        const store = createScaleSlayerStore();
        store.getState().setMetronome(true);
        store.getState().startQuiz('note');
        expect(store.getState().metronome).toBe(false);
    });

    it('keeps the best full-round score and ignores review rounds', () => {
        const store = createScaleSlayerStore();
        const s = () => store.getState();
        const finish = (misses: number) => {
            while (s().quiz!.status !== 'finished') {
                if (s().quiz!.index < misses) s().revealAnswer();
                else s().answer({ note: currentQuestion(s().quiz!)!.target, position: { stringNumber: 6, fretNumber: 0 } });
                s().advanceQuiz();
            }
        };
        s().startQuiz('note');
        finish(2);
        expect(s().bests).toEqual({ note: 8 });
        expect(s().newBest).toBe(true);

        s().reviewMissed();
        expect(s().quiz!.questions.length).toBeLessThanOrEqual(2);
        finish(0);
        expect(s().bests).toEqual({ note: 8 });

        s().startQuiz('note');
        finish(5);
        expect(s().bests).toEqual({ note: 8 });
        expect(s().newBest).toBe(false);
    });
});
