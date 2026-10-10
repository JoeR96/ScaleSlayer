import { FretPosition, MAX_FRET, STRING_COUNT } from '../engine/fretboard';

export type Orientation = 'horizontal' | 'vertical';

export interface Point { x: number; y: number }
export interface Line { x1: number; y1: number; x2: number; y2: number }

/**
 * Drawing units. The neck is laid out along one axis (frets) and across the other (strings);
 * the orientation only decides which screen axis is which.
 */
export const FRET_SIZE = 46;
export const STRING_GAP = 40;
export const NOTE_RADIUS = 15;
/** Room for string names (before fret 0) and fret numbers (beside the strings). */
const NAME_GUTTER = 30;
const NUMBER_GUTTER = 28;

const CELLS = MAX_FRET + 1; // fret 0 (open) to MAX_FRET
const ALONG = CELLS * FRET_SIZE;
const ACROSS = STRING_COUNT * STRING_GAP;

export const INLAY_FRETS = [3, 5, 7, 9, 15, 17, 19, 21];
export const DOUBLE_INLAY_FRETS = [12];

export interface NeckGeometry {
    orientation: Orientation;
    width: number;
    height: number;
    /** Centre of the note circle for a string and fret. */
    noteCenter(position: FretPosition): Point;
    /** Fret wire i sits after fret i - 1; wire 1 is the nut. */
    fretWire(i: number): Line;
    stringLine(stringNumber: number): Line;
    fretNumberAt(fret: number): Point;
    stringNameAt(stringNumber: number): Point;
    /** Inlay dots between the strings. */
    inlays: Point[];
}

/**
 * Horizontal: high E on top, nut on the left, as in tab.
 * Vertical: low E on the left, nut at the top, as in a chord chart.
 */
export const createNeckGeometry = (orientation: Orientation): NeckGeometry => {
    const vertical = orientation === 'vertical';
    // "across" slot for a string, 0 at the top (horizontal) or left (vertical).
    const slot = (stringNumber: number) => (vertical ? STRING_COUNT - stringNumber : stringNumber - 1);
    const acrossOf = (stringNumber: number) => (slot(stringNumber) + 0.5) * STRING_GAP;
    const alongCenter = (fret: number) => (fret + 0.5) * FRET_SIZE;

    const point = (along: number, across: number): Point =>
        vertical
            ? { x: NUMBER_GUTTER + across, y: NAME_GUTTER + along }
            : { x: NAME_GUTTER + along, y: NUMBER_GUTTER + across };

    const line = (a1: number, c1: number, a2: number, c2: number): Line => {
        const p1 = point(a1, c1);
        const p2 = point(a2, c2);
        return { x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y };
    };

    const inlays: Point[] = [];
    INLAY_FRETS.filter((f) => f <= MAX_FRET).forEach((f) => inlays.push(point(alongCenter(f), ACROSS / 2)));
    DOUBLE_INLAY_FRETS.filter((f) => f <= MAX_FRET).forEach((f) => {
        inlays.push(point(alongCenter(f), STRING_GAP * 2));
        inlays.push(point(alongCenter(f), STRING_GAP * 4));
    });

    return {
        orientation,
        width: vertical ? NUMBER_GUTTER + ACROSS + 8 : NAME_GUTTER + ALONG + 4,
        height: vertical ? NAME_GUTTER + ALONG + 4 : NUMBER_GUTTER + ACROSS + 8,
        noteCenter: ({ stringNumber, fretNumber }) => point(alongCenter(fretNumber), acrossOf(stringNumber)),
        fretWire: (i) => line(i * FRET_SIZE, STRING_GAP * 0.5, i * FRET_SIZE, ACROSS - STRING_GAP * 0.5),
        stringLine: (s) => line(FRET_SIZE * 0.5, acrossOf(s), ALONG, acrossOf(s)),
        fretNumberAt: (fret) => (vertical
            ? { x: NUMBER_GUTTER / 2, y: NAME_GUTTER + alongCenter(fret) }
            : { x: NAME_GUTTER + alongCenter(fret), y: NUMBER_GUTTER / 2 }),
        stringNameAt: (s) => (vertical
            ? { x: NUMBER_GUTTER + acrossOf(s), y: NAME_GUTTER / 2 }
            : { x: NAME_GUTTER / 2, y: NUMBER_GUTTER + acrossOf(s) }),
        inlays,
    };
};

/** Container widths below this get the vertical neck in auto mode. */
export const VERTICAL_BELOW = 820;

export const resolveOrientation = (
    requested: Orientation | 'auto',
    containerWidth: number | null,
): Orientation => {
    if (requested !== 'auto') return requested;
    if (containerWidth === null) return 'horizontal';
    return containerWidth < VERTICAL_BELOW ? 'vertical' : 'horizontal';
};
