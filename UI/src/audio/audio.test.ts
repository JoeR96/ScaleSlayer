import { describe, expect, it } from 'vitest';
import { Note } from '../engine/notes';
import { playableNotes } from '../engine/positions';
import { Scale } from '../engine/scales';
import { midiAt } from '../engine/fretboard';
import { midiToFrequency } from './audioEngine';
import { playbackSequence } from './sequence';
import { clampBpm, Transport, TransportClock } from './transport';

const fakeClock = () => {
    let time = 0;
    let fn: (() => void) | null = null;
    const clock: TransportClock = {
        now: () => time,
        setInterval: (f) => { fn = f; return 1; },
        clearInterval: () => { fn = null; },
    };
    return {
        clock,
        advance(seconds: number, step = 0.025) {
            const end = time + seconds;
            while (time < end - 1e-9) {
                time = Math.min(end, time + step);
                fn?.();
            }
        },
        get active() { return fn !== null; },
    };
};

describe('transport', () => {
    it('schedules beats at exact times for the tempo', () => {
        const fake = fakeClock();
        const beats: Array<[number, number]> = [];
        const t = new Transport(fake.clock, { startDelay: 0.05 });
        t.start(120, (beat, time) => beats.push([beat, time]));
        fake.advance(2);
        expect(beats.slice(0, 4).map(([b]) => b)).toEqual([0, 1, 2, 3]);
        beats.slice(0, 4).forEach(([, time], i) => expect(time).toBeCloseTo(0.05 + i * 0.5));
    });

    it('never schedules further ahead than the lookahead', () => {
        const fake = fakeClock();
        const times: number[] = [];
        const t = new Transport(fake.clock, { lookahead: 0.1 });
        t.start(300, (_, time) => times.push(time));
        fake.advance(1);
        expect(Math.max(...times)).toBeLessThan(1 + 0.1);
    });

    it('stops cleanly and picks up tempo changes', () => {
        const fake = fakeClock();
        const times: number[] = [];
        const t = new Transport(fake.clock);
        t.start(60, (_, time) => times.push(time));
        fake.advance(1.2);
        t.setBpm(120);
        fake.advance(2);
        const gaps = times.slice(1).map((v, i) => v - times[i]);
        expect(gaps[0]).toBeCloseTo(1);
        expect(gaps[gaps.length - 1]).toBeCloseTo(0.5);
        t.stop();
        expect(t.running).toBe(false);
        expect(fake.active).toBe(false);
    });

    it('clamps tempo to a playable range', () => {
        expect(clampBpm(5)).toBe(30);
        expect(clampBpm(999)).toBe(300);
        expect(clampBpm(Number.NaN)).toBe(120);
    });
});

describe('audio maths', () => {
    it('tunes A4 to 440 Hz', () => {
        expect(midiToFrequency(69)).toBeCloseTo(440);
        expect(midiToFrequency(57)).toBeCloseTo(220);
    });
});

describe('playback sequence', () => {
    it('runs a position up and back down, each pitch once', () => {
        const notes = playableNotes(Note.A, Scale.PentatonicMinor, [0]);
        const seq = playbackSequence(notes);
        const midis = seq.map((n) => midiAt(n.position));
        const peak = midis.indexOf(Math.max(...midis));
        const up = midis.slice(0, peak + 1);
        const down = midis.slice(peak);
        expect(up).toEqual([...up].sort((a, b) => a - b));
        expect(down).toEqual([...down].sort((a, b) => b - a));
        expect(new Set(up).size).toBe(up.length);
        // Box 1 of A minor pentatonic spans A2 to C5: twelve pitches.
        expect(up).toHaveLength(12);
        expect(midis[0]).toBe(45);
    });

    it('prefers the thicker string when two strings share a pitch', () => {
        const seq = playbackSequence([
            { note: Note.E, position: { stringNumber: 2, fretNumber: 5 } },
            { note: Note.E, position: { stringNumber: 1, fretNumber: 0 } },
        ]);
        expect(seq).toHaveLength(1);
        expect(seq[0].position.stringNumber).toBe(2);
    });
});
