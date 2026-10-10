import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { contrastRatio, inkFor, NOTE_COLORS } from './noteColors';

const css = readFileSync(resolve(__dirname, '../styles/scale-slayer.css'), 'utf8');
const token = (name: string) => {
    const match = css.match(new RegExp(`--ss-${name}:\\s*(#[0-9a-fA-F]{6})`));
    if (!match) throw new Error(`token ${name} not found`);
    return match[1];
};

describe('colour contrast (WCAG AA, 4.5:1 for text)', () => {
    it('note labels are readable on every note colour', () => {
        Object.entries(NOTE_COLORS).forEach(([note, fill]) => {
            expect(contrastRatio(fill, inkFor(fill)), note).toBeGreaterThanOrEqual(4.5);
        });
    });

    it.each([
        ['text', 'bg'],
        ['muted', 'bg'],
        ['muted', 'surface'],
        ['accent-ink', 'accent'],
        ['accent-text', 'accent-soft'],
        ['good-ink', 'good'],
        ['bad-ink', 'bad'],
        ['good', 'surface'],
        ['bad', 'surface'],
    ])('--ss-%s on --ss-%s', (fg, bg) => {
        expect(contrastRatio(token(fg), token(bg))).toBeGreaterThanOrEqual(4.5);
    });
});
