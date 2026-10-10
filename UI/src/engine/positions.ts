import { ALL_FRET_NOTES, FretNote, lowEFret, MAX_FRET } from './fretboard';
import { mod12, Note, transpose } from './notes';
import { Scale, SCALES, ScaleFamily, scaleNotes } from './scales';

export const POSITION_COUNT = 5;

/** A hand position: an inclusive span of frets. */
export interface FretWindow {
    from: number;
    to: number;
}

export interface FretRange {
    minFret: number;
    maxFret: number;
}

/**
 * Hand positions in frets, relative to the family's anchor note on the low E string.
 *
 * Pentatonic: the five standard minor pentatonic boxes, box 1 starting on the anchor.
 * Diatonic: the CAGED shapes of the parent major scale, in the order E, D, C, A, G.
 * Each window holds two or three scale notes on every string.
 */
const FAMILY_WINDOWS: Record<ScaleFamily, readonly FretWindow[]> = {
    pentatonic: [
        { from: 0, to: 3 },
        { from: 2, to: 5 },
        { from: 4, to: 8 },
        { from: 7, to: 10 },
        { from: 9, to: 12 },
    ],
    diatonic: [
        { from: -1, to: 2 },
        { from: 1, to: 5 },
        { from: 4, to: 7 },
        { from: 6, to: 9 },
        { from: 8, to: 12 },
    ],
};

/**
 * The five hand positions for a scale, in absolute frets on the low E string, ascending the neck.
 * They are rotated so position 1 is the shape whose low edge is at, or just below, the root.
 */
export const positionWindows = (root: Note, scale: Scale): FretWindow[] => {
    const def = SCALES[scale];
    const anchorFret = lowEFret(transpose(root, def.anchorOffset));
    const rootFret = lowEFret(root);
    const windows = FAMILY_WINDOWS[def.family].map((w) => ({
        from: anchorFret + w.from,
        to: anchorFret + w.to,
    }));

    let first = 0;
    let best = Infinity;
    windows.forEach((w, i) => {
        const rootAboveLowEdge = mod12(rootFret - w.from);
        if (rootAboveLowEdge <= w.to - w.from && rootAboveLowEdge < best) {
            best = rootAboveLowEdge;
            first = i;
        }
    });

    const rotated = [...windows.slice(first), ...windows.slice(0, first)];
    // Bring position 1 into the first octave (its low edge between fret -1 and 10),
    // then keep the rest ascending from it.
    const octaveShift = Math.floor((rotated[0].from + 1) / 12) * 12;
    const start = rotated[0].from - octaveShift;
    return rotated.map((w) => {
        const from = w.from - octaveShift;
        const to = w.to - octaveShift;
        return from < start ? { from: from + 12, to: to + 12 } : { from, to };
    });
};

/** One window repeated every octave along the neck, clipped at the nut and the last fret. */
export const fretRangesForWindow = (window: FretWindow): FretRange[] => {
    const ranges: FretRange[] = [];
    for (let octave = -3; octave <= 3; octave++) {
        const min = window.from + octave * 12;
        const max = window.to + octave * 12;
        if (max < 0 || min > MAX_FRET) continue;
        ranges.push({ minFret: Math.max(0, min), maxFret: Math.min(MAX_FRET, max) });
    }
    return ranges;
};

/** Every occurrence of the scale's notes on the neck. */
export const scaleFretNotes = (root: Note, scale: Scale): FretNote[] => {
    const names = new Set(scaleNotes(root, scale));
    return ALL_FRET_NOTES.filter((n) => names.has(n.note));
};

/** Scale notes grouped into the five positions. Index 0 is position 1. */
export const scalePositions = (root: Note, scale: Scale): FretNote[][] => {
    const notes = scaleFretNotes(root, scale);
    return positionWindows(root, scale).map((window) => {
        const ranges = fretRangesForWindow(window);
        return notes.filter(({ position: { fretNumber } }) =>
            ranges.some((r) => fretNumber >= r.minFret && fretNumber <= r.maxFret),
        );
    });
};

/**
 * One playable copy of each chosen position: the window in its first octave, or an octave
 * lower when that copy would run off the end of the neck. Used for playback, where jumping
 * between octave copies mid-run would be wrong.
 */
export const playableNotes = (root: Note, scale: Scale, positions: readonly number[]): FretNote[] => {
    const notes = scaleFretNotes(root, scale);
    const windows = positionWindows(root, scale);
    const chosen = new Set<FretNote>();
    positions.forEach((p) => {
        const w = windows[p];
        if (!w) return;
        const shift = w.to > MAX_FRET && w.from - 12 >= -1 ? -12 : 0;
        const min = Math.max(0, w.from + shift);
        const max = Math.min(MAX_FRET, w.to + shift);
        notes.forEach((n) => {
            if (n.position.fretNumber >= min && n.position.fretNumber <= max) chosen.add(n);
        });
    });
    return ALL_FRET_NOTES.filter((n) => chosen.has(n));
};

/** Notes in any of the chosen positions, without duplicates, low E first. */
export const notesInPositions = (root: Note, scale: Scale, positions: readonly number[]): FretNote[] => {
    const all = scalePositions(root, scale);
    const seen = new Set<FretNote>();
    positions.forEach((p) => all[p]?.forEach((n) => seen.add(n)));
    return ALL_FRET_NOTES.filter((n) => seen.has(n));
};
