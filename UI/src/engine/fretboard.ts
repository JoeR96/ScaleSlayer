import { Note, noteFromPitchClass } from './notes';

/** Strings are numbered the way guitarists count them: 1 is high E, 6 is low E. */
export interface FretPosition {
    stringNumber: number;
    fretNumber: number;
}

export interface FretNote {
    note: Note;
    position: FretPosition;
}

/** Highest fret drawn. Frets run from 0 (open string) to 22. */
export const MAX_FRET = 22;
export const STRING_COUNT = 6;

/** MIDI numbers of the open strings in standard tuning, by string number. */
export const OPEN_STRING_MIDI: Readonly<Record<number, number>> = {
    1: 64, // E4
    2: 59, // B3
    3: 55, // G3
    4: 50, // D3
    5: 45, // A2
    6: 40, // E2
};

export const STRING_NAMES: Readonly<Record<number, string>> = {
    1: 'E', 2: 'B', 3: 'G', 4: 'D', 5: 'A', 6: 'E',
};

export const midiAt = ({ stringNumber, fretNumber }: FretPosition): number =>
    OPEN_STRING_MIDI[stringNumber] + fretNumber;

export const noteAt = (position: FretPosition): Note => noteFromPitchClass(midiAt(position));

export const positionKey = ({ stringNumber, fretNumber }: FretPosition): string =>
    `${stringNumber}-${fretNumber}`;

/** Every note on the neck: low E first, open string to the last fret. */
export const ALL_FRET_NOTES: readonly FretNote[] = (() => {
    const notes: FretNote[] = [];
    for (let stringNumber = STRING_COUNT; stringNumber >= 1; stringNumber--) {
        for (let fretNumber = 0; fretNumber <= MAX_FRET; fretNumber++) {
            const position = { stringNumber, fretNumber };
            notes.push({ note: noteAt(position), position });
        }
    }
    return notes;
})();

/** Fret where the note sits on the low E string, from 0 to 11. */
export const lowEFret = (note: Note): number => {
    for (let fret = 0; fret < 12; fret++) {
        if (noteAt({ stringNumber: 6, fretNumber: fret }) === note) return fret;
    }
    throw new Error(`Unknown note ${note}`);
};
