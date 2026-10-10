import { Note } from '../engine/notes';

/** One colour per pitch class, kept from version 1 so the board looks familiar. */
export const NOTE_COLORS: Readonly<Record<Note, string>> = {
    [Note.C]: '#f94144',
    [Note.CSharp]: '#f3722c',
    [Note.D]: '#f8961e',
    [Note.DSharp]: '#f9844a',
    [Note.E]: '#f9c74f',
    [Note.F]: '#90be6d',
    [Note.FSharp]: '#43aa8b',
    [Note.G]: '#4d908e',
    [Note.GSharp]: '#577590',
    [Note.A]: '#277da1',
    [Note.ASharp]: '#2a9d8f',
    [Note.B]: '#3d6b7d',
};

const channel = (hex: string, i: number) => {
    const c = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

export const luminance = (hex: string): number =>
    0.2126 * channel(hex, 0) + 0.7152 * channel(hex, 1) + 0.0722 * channel(hex, 2);

export const contrastRatio = (a: string, b: string): number => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
};

const DARK_INK = '#141414';
const LIGHT_INK = '#ffffff';

/** Label colour with the better contrast on the given fill. */
export const inkFor = (fill: string): string =>
    contrastRatio(fill, DARK_INK) >= contrastRatio(fill, LIGHT_INK) ? DARK_INK : LIGHT_INK;
