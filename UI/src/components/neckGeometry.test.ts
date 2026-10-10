import { describe, expect, it } from 'vitest';
import { createNeckGeometry, resolveOrientation, VERTICAL_BELOW } from './neckGeometry';

describe('neck geometry', () => {
    const h = createNeckGeometry('horizontal');
    const v = createNeckGeometry('vertical');

    it('is the same drawing with the axes swapped', () => {
        expect(h.width).toBe(v.height);
        expect(h.height).toBe(v.width);
    });

    it('horizontal: high E on top, frets increase to the right', () => {
        const highE = h.noteCenter({ stringNumber: 1, fretNumber: 0 });
        const lowE = h.noteCenter({ stringNumber: 6, fretNumber: 0 });
        expect(highE.y).toBeLessThan(lowE.y);
        expect(highE.x).toBe(lowE.x);
        expect(h.noteCenter({ stringNumber: 1, fretNumber: 5 }).x).toBeGreaterThan(highE.x);
    });

    it('vertical: low E on the left, frets increase downwards', () => {
        const lowE = v.noteCenter({ stringNumber: 6, fretNumber: 0 });
        const highE = v.noteCenter({ stringNumber: 1, fretNumber: 0 });
        expect(lowE.x).toBeLessThan(highE.x);
        expect(v.noteCenter({ stringNumber: 6, fretNumber: 5 }).y).toBeGreaterThan(lowE.y);
    });

    it('draws notes on the strings, not between them', () => {
        [h, v].forEach((g) => {
            for (let s = 1; s <= 6; s++) {
                const line = g.stringLine(s);
                const c = g.noteCenter({ stringNumber: s, fretNumber: 7 });
                if (g.orientation === 'horizontal') expect(c.y).toBe(line.y1);
                else expect(c.x).toBe(line.x1);
            }
        });
    });

    it('places each note between its two fret wires', () => {
        const c = h.noteCenter({ stringNumber: 3, fretNumber: 5 });
        expect(c.x).toBeGreaterThan(h.fretWire(5).x1);
        expect(c.x).toBeLessThan(h.fretWire(6).x1);
    });

    it('keeps everything inside the view box', () => {
        [h, v].forEach((g) => {
            const far = g.noteCenter({ stringNumber: 6, fretNumber: 22 });
            expect(far.x).toBeLessThanOrEqual(g.width);
            expect(far.y).toBeLessThanOrEqual(g.height);
        });
    });

    it('picks vertical for narrow containers in auto mode only', () => {
        expect(resolveOrientation('auto', VERTICAL_BELOW - 1)).toBe('vertical');
        expect(resolveOrientation('auto', VERTICAL_BELOW)).toBe('horizontal');
        expect(resolveOrientation('auto', null)).toBe('horizontal');
        expect(resolveOrientation('horizontal', 300)).toBe('horizontal');
        expect(resolveOrientation('vertical', 2000)).toBe('vertical');
    });
});
