import { isNote, Note } from '../engine/notes';
import { POSITION_COUNT } from '../engine/positions';
import { isScale, Scale } from '../engine/scales';

/** The part of the state worth sharing as a link. */
export interface ShareableState {
    root: Note;
    scale: Scale;
    view: 'scale' | 'all';
    labels: 'names' | 'degrees';
    positions: number[];
}

/** Reads whatever valid settings the query string holds. Unknown or invalid values are ignored. */
export const parseShareable = (search: string): Partial<ShareableState> => {
    const params = new URLSearchParams(search);
    const out: Partial<ShareableState> = {};
    const root = params.get('root');
    if (isNote(root)) out.root = root;
    const scale = params.get('scale');
    if (isScale(scale)) out.scale = scale;
    const view = params.get('view');
    if (view === 'scale' || view === 'all') out.view = view;
    const labels = params.get('labels');
    if (labels === 'names' || labels === 'degrees') out.labels = labels;
    const pos = params.get('pos');
    if (pos) {
        const positions = [...new Set(pos.split(',').map((p) => Number(p) - 1))]
            .filter((p) => Number.isInteger(p) && p >= 0 && p < POSITION_COUNT)
            .sort((a, b) => a - b);
        if (positions.length) out.positions = positions;
    }
    return out;
};

/** Writes the settings into a query string, keeping any unrelated parameters. */
export const serializeShareable = (state: ShareableState, existingSearch = ''): string => {
    const params = new URLSearchParams(existingSearch);
    params.set('root', state.root);
    params.set('scale', state.scale);
    params.set('view', state.view);
    params.set('labels', state.labels);
    params.set('pos', [...state.positions].sort((a, b) => a - b).map((p) => p + 1).join(','));
    return `?${params.toString()}`;
};
