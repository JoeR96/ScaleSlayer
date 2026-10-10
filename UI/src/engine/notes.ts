/** The twelve pitch classes. Values are stable identifiers used in URLs and props. */
export enum Note {
    A = 'A',
    ASharp = 'ASharp',
    B = 'B',
    C = 'C',
    CSharp = 'CSharp',
    D = 'D',
    DSharp = 'DSharp',
    E = 'E',
    F = 'F',
    FSharp = 'FSharp',
    G = 'G',
    GSharp = 'GSharp',
}

/** Chromatic order starting from C, so the index is the pitch class number. */
export const CHROMATIC: readonly Note[] = [
    Note.C, Note.CSharp, Note.D, Note.DSharp, Note.E, Note.F,
    Note.FSharp, Note.G, Note.GSharp, Note.A, Note.ASharp, Note.B,
];

export const mod12 = (n: number): number => ((n % 12) + 12) % 12;

export const pitchClass = (note: Note): number => CHROMATIC.indexOf(note);

export const noteFromPitchClass = (pc: number): Note => CHROMATIC[mod12(pc)];

export const transpose = (note: Note, semitones: number): Note =>
    noteFromPitchClass(pitchClass(note) + semitones);

/** Display name, for example "C#". */
export const formatNote = (note: Note | string): string =>
    note.endsWith('Sharp') ? `${note[0]}#` : note;

/** Spoken name for screen readers, for example "C sharp". */
export const spokenNote = (note: Note | string): string =>
    note.endsWith('Sharp') ? `${note[0]} sharp` : note;

export const isNote = (value: unknown): value is Note =>
    typeof value === 'string' && (CHROMATIC as readonly string[]).includes(value);
