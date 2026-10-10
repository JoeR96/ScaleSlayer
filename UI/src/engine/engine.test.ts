import { describe, expect, it } from 'vitest';
import { ALL_FRET_NOTES, midiAt, noteAt } from './fretboard';
import { CHROMATIC, formatNote, Note } from './notes';
import { notesInPositions, positionWindows, scalePositions } from './positions';
import { degreeOf, Scale, SCALE_LIST, scaleNotes } from './scales';

/** Shape of one position as "fret:note" per string, low E first, limited to the window's main octave. */
const shape = (root: Note, scale: Scale, position: number): string[] => {
    const window = positionWindows(root, scale)[position];
    const notes = scalePositions(root, scale)[position];
    const rows: string[] = [];
    for (let s = 6; s >= 1; s--) {
        rows.push(
            notes
                .filter((n) => n.position.stringNumber === s)
                .filter((n) => n.position.fretNumber >= window.from && n.position.fretNumber <= window.to)
                .sort((a, b) => a.position.fretNumber - b.position.fretNumber)
                .map((n) => `${n.position.fretNumber}:${formatNote(n.note)}`)
                .join(' '),
        );
    }
    return rows;
};

describe('fretboard', () => {
    it('tunes the open strings to E A D G B E', () => {
        const open = [6, 5, 4, 3, 2, 1].map((s) => noteAt({ stringNumber: s, fretNumber: 0 }));
        expect(open).toEqual([Note.E, Note.A, Note.D, Note.G, Note.B, Note.E]);
    });

    it('gives concert pitch: A on the low E at fret 5 is A2', () => {
        expect(midiAt({ stringNumber: 6, fretNumber: 5 })).toBe(45);
        expect(midiAt({ stringNumber: 1, fretNumber: 5 })).toBe(69); // A4 = 440 Hz
    });

    it('covers six strings and frets 0 to 22', () => {
        expect(ALL_FRET_NOTES).toHaveLength(6 * 23);
    });
});

describe('scale note sets', () => {
    const expected: Record<Scale, string> = {
        [Scale.PentatonicMinor]: 'A C D E G',
        [Scale.PentatonicMajor]: 'A B C# E F#',
        [Scale.Blues]: 'A C D D# E G',
        [Scale.Major]: 'A B C# D E F# G#',
        [Scale.Minor]: 'A B C D E F G',
        [Scale.HarmonicMinor]: 'A B C D E F G#',
        [Scale.MelodicMinor]: 'A B C D E F# G#',
        [Scale.Dorian]: 'A B C D E F# G',
        [Scale.Phrygian]: 'A A# C D E F G',
        [Scale.Lydian]: 'A B C# D# E F# G#',
        [Scale.Mixolydian]: 'A B C# D E F# G',
        [Scale.Locrian]: 'A A# C D D# F G',
    };

    SCALE_LIST.forEach(({ scale }) => {
        it(`builds A ${scale}`, () => {
            expect(scaleNotes(Note.A, scale).map(formatNote).join(' ')).toBe(expected[scale]);
        });
    });

    it('defines intervals and degree names of matching length for every scale', () => {
        SCALE_LIST.forEach((def) => {
            expect(def.degrees).toHaveLength(def.intervals.length);
            expect(def.intervals[0]).toBe(0);
        });
    });

    it('names degrees', () => {
        expect(degreeOf(Note.C, Note.A, Scale.PentatonicMinor)).toBe('b3');
        expect(degreeOf(Note.DSharp, Note.A, Scale.Lydian)).toBe('#4');
        expect(degreeOf(Note.CSharp, Note.A, Scale.Minor)).toBeUndefined();
    });
});

describe('diatonic positions follow the CAGED shapes', () => {
    it('G major, all five positions', () => {
        expect(shape(Note.G, Scale.Major, 0)).toEqual([
            '2:F# 3:G 5:A', '2:B 3:C 5:D', '2:E 4:F# 5:G', '2:A 4:B 5:C', '3:D 5:E', '2:F# 3:G 5:A',
        ]);
        expect(shape(Note.G, Scale.Major, 1)).toEqual([
            '5:A 7:B 8:C', '5:D 7:E', '4:F# 5:G 7:A', '4:B 5:C 7:D', '5:E 7:F# 8:G', '5:A 7:B 8:C',
        ]);
        expect(shape(Note.G, Scale.Major, 2)).toEqual([
            '7:B 8:C 10:D', '7:E 9:F# 10:G', '7:A 9:B 10:C', '7:D 9:E', '7:F# 8:G 10:A', '7:B 8:C 10:D',
        ]);
        expect(shape(Note.G, Scale.Major, 3)).toEqual([
            '10:D 12:E', '9:F# 10:G 12:A', '9:B 10:C 12:D', '9:E 11:F# 12:G', '10:A 12:B', '10:D 12:E',
        ]);
        expect(shape(Note.G, Scale.Major, 4)).toEqual([
            '12:E 14:F# 15:G', '12:A 14:B 15:C', '12:D 14:E', '11:F# 12:G 14:A', '12:B 13:C 15:D', '12:E 14:F# 15:G',
        ]);
    });

    it('A natural minor position 1 starts on the root at fret 5', () => {
        expect(shape(Note.A, Scale.Minor, 0)).toEqual([
            '5:A 7:B 8:C', '5:D 7:E 8:F', '5:G 7:A', '4:B 5:C 7:D', '5:E 6:F 8:G', '5:A 7:B 8:C',
        ]);
    });

    it('C major pentatonic position 1 is the minor pentatonic box 2 shape', () => {
        expect(shape(Note.C, Scale.PentatonicMajor, 0)).toEqual([
            '8:C 10:D', '7:E 10:G', '7:A 10:C', '7:D 9:E', '8:G 10:A', '8:C 10:D',
        ]);
    });

    it('E minor pentatonic position 1 is the open box', () => {
        expect(shape(Note.E, Scale.PentatonicMinor, 0)).toEqual([
            '0:E 3:G', '0:A 2:B', '0:D 2:E', '0:G 2:A', '0:B 3:D', '0:E 3:G',
        ]);
    });
});

describe('positions in every key and scale', () => {
    SCALE_LIST.forEach(({ scale, intervals }) => {
        it(`${scale}: five ascending positions that together hold every scale note`, () => {
            CHROMATIC.forEach((root) => {
                const windows = positionWindows(root, scale);
                expect(windows).toHaveLength(5);
                windows.slice(1).forEach((w, i) => expect(w.from).toBeGreaterThan(windows[i].from));

                // Position 1 contains the root on the low E string.
                const first = scalePositions(root, scale)[0];
                expect(first.some((n) => n.position.stringNumber === 6 && n.note === root)).toBe(true);

                // Every scale note on the neck belongs to at least one position.
                const all = notesInPositions(root, scale, [0, 1, 2, 3, 4]);
                const onNeck = ALL_FRET_NOTES.filter((n) => scaleNotes(root, scale).includes(n.note));
                expect(all).toHaveLength(onNeck.length);
                expect(new Set(all.map((n) => n.note)).size).toBe(intervals.length);
            });
        });
    });
});
