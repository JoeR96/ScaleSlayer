import { FretNote, midiAt } from '../engine/fretboard';

/**
 * The order to play a set of fretboard notes: lowest to highest and back down,
 * ready to loop. Each pitch is played once, on the thickest string that has it,
 * the way you would run a scale inside a position.
 */
export const playbackSequence = (notes: readonly FretNote[]): FretNote[] => {
    const byPitch = new Map<number, FretNote>();
    notes.forEach((n) => {
        const midi = midiAt(n.position);
        const existing = byPitch.get(midi);
        if (!existing || n.position.stringNumber > existing.position.stringNumber) {
            byPitch.set(midi, n);
        }
    });
    const ascending = [...byPitch.entries()].sort(([a], [b]) => a - b).map(([, n]) => n);
    if (ascending.length <= 2) return ascending;
    return [...ascending, ...ascending.slice(1, -1).reverse()];
};
