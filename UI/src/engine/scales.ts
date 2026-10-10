import { Note, transpose } from './notes';

export enum Scale {
    Major = 'Major',
    Minor = 'Minor',
    HarmonicMinor = 'HarmonicMinor',
    MelodicMinor = 'MelodicMinor',
    PentatonicMajor = 'PentatonicMajor',
    PentatonicMinor = 'PentatonicMinor',
    Blues = 'Blues',
    Dorian = 'Dorian',
    Phrygian = 'Phrygian',
    Lydian = 'Lydian',
    Mixolydian = 'Mixolydian',
    Locrian = 'Locrian',
}

/**
 * Scales in one family share the same five hand positions.
 * Pentatonic shapes are anchored on the minor pentatonic root.
 * Diatonic shapes are the CAGED shapes, anchored on the parent major root.
 */
export type ScaleFamily = 'pentatonic' | 'diatonic';

export type ScaleGroup = 'Pentatonic and blues' | 'Major and minor' | 'Modes';

export interface ScaleDefinition {
    scale: Scale;
    label: string;
    group: ScaleGroup;
    /** Semitones above the root. */
    intervals: readonly number[];
    /** Degree names, parallel to intervals. */
    degrees: readonly string[];
    family: ScaleFamily;
    /** Semitones from this scale's root up to the note its family's shapes are anchored on. */
    anchorOffset: number;
}

const define = (d: ScaleDefinition) => d;

export const SCALES: Readonly<Record<Scale, ScaleDefinition>> = {
    [Scale.PentatonicMinor]: define({
        scale: Scale.PentatonicMinor, label: 'Minor pentatonic', group: 'Pentatonic and blues',
        intervals: [0, 3, 5, 7, 10], degrees: ['1', 'b3', '4', '5', 'b7'],
        family: 'pentatonic', anchorOffset: 0,
    }),
    [Scale.PentatonicMajor]: define({
        scale: Scale.PentatonicMajor, label: 'Major pentatonic', group: 'Pentatonic and blues',
        intervals: [0, 2, 4, 7, 9], degrees: ['1', '2', '3', '5', '6'],
        family: 'pentatonic', anchorOffset: 9, // relative minor
    }),
    [Scale.Blues]: define({
        scale: Scale.Blues, label: 'Blues', group: 'Pentatonic and blues',
        intervals: [0, 3, 5, 6, 7, 10], degrees: ['1', 'b3', '4', 'b5', '5', 'b7'],
        family: 'pentatonic', anchorOffset: 0,
    }),
    [Scale.Major]: define({
        scale: Scale.Major, label: 'Major (Ionian)', group: 'Major and minor',
        intervals: [0, 2, 4, 5, 7, 9, 11], degrees: ['1', '2', '3', '4', '5', '6', '7'],
        family: 'diatonic', anchorOffset: 0,
    }),
    [Scale.Minor]: define({
        scale: Scale.Minor, label: 'Natural minor (Aeolian)', group: 'Major and minor',
        intervals: [0, 2, 3, 5, 7, 8, 10], degrees: ['1', '2', 'b3', '4', '5', 'b6', 'b7'],
        family: 'diatonic', anchorOffset: 3, // relative major
    }),
    [Scale.HarmonicMinor]: define({
        scale: Scale.HarmonicMinor, label: 'Harmonic minor', group: 'Major and minor',
        intervals: [0, 2, 3, 5, 7, 8, 11], degrees: ['1', '2', 'b3', '4', '5', 'b6', '7'],
        family: 'diatonic', anchorOffset: 3,
    }),
    [Scale.MelodicMinor]: define({
        scale: Scale.MelodicMinor, label: 'Melodic minor', group: 'Major and minor',
        intervals: [0, 2, 3, 5, 7, 9, 11], degrees: ['1', '2', 'b3', '4', '5', '6', '7'],
        family: 'diatonic', anchorOffset: 3,
    }),
    [Scale.Dorian]: define({
        scale: Scale.Dorian, label: 'Dorian', group: 'Modes',
        intervals: [0, 2, 3, 5, 7, 9, 10], degrees: ['1', '2', 'b3', '4', '5', '6', 'b7'],
        family: 'diatonic', anchorOffset: 10, // parent major is a tone below
    }),
    [Scale.Phrygian]: define({
        scale: Scale.Phrygian, label: 'Phrygian', group: 'Modes',
        intervals: [0, 1, 3, 5, 7, 8, 10], degrees: ['1', 'b2', 'b3', '4', '5', 'b6', 'b7'],
        family: 'diatonic', anchorOffset: 8,
    }),
    [Scale.Lydian]: define({
        scale: Scale.Lydian, label: 'Lydian', group: 'Modes',
        intervals: [0, 2, 4, 6, 7, 9, 11], degrees: ['1', '2', '3', '#4', '5', '6', '7'],
        family: 'diatonic', anchorOffset: 7,
    }),
    [Scale.Mixolydian]: define({
        scale: Scale.Mixolydian, label: 'Mixolydian', group: 'Modes',
        intervals: [0, 2, 4, 5, 7, 9, 10], degrees: ['1', '2', '3', '4', '5', '6', 'b7'],
        family: 'diatonic', anchorOffset: 5,
    }),
    [Scale.Locrian]: define({
        scale: Scale.Locrian, label: 'Locrian', group: 'Modes',
        intervals: [0, 1, 3, 5, 6, 8, 10], degrees: ['1', 'b2', 'b3', '4', 'b5', 'b6', 'b7'],
        family: 'diatonic', anchorOffset: 1,
    }),
};

/** Scales in display order. */
export const SCALE_LIST: readonly ScaleDefinition[] = [
    Scale.PentatonicMinor, Scale.PentatonicMajor, Scale.Blues,
    Scale.Major, Scale.Minor, Scale.HarmonicMinor, Scale.MelodicMinor,
    Scale.Dorian, Scale.Phrygian, Scale.Lydian, Scale.Mixolydian, Scale.Locrian,
].map((s) => SCALES[s]);

export const isScale = (value: unknown): value is Scale =>
    typeof value === 'string' && Object.prototype.hasOwnProperty.call(SCALES, value);

/** Note names of the scale, root first. */
export const scaleNotes = (root: Note, scale: Scale): Note[] =>
    SCALES[scale].intervals.map((i) => transpose(root, i));

/** Degree name of a note in the scale, or undefined when the note is not in it. */
export const degreeOf = (note: Note, root: Note, scale: Scale): string | undefined => {
    const index = scaleNotes(root, scale).indexOf(note);
    return index === -1 ? undefined : SCALES[scale].degrees[index];
};
