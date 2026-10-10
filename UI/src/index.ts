import './styles/scale-slayer.css';

export { ScaleSlayer, ScaleSlayer as default } from './components/ScaleSlayer';
export type { ScaleSlayerProps } from './components/ScaleSlayer';
/** Version 1 name, kept so existing imports keep working. */
export { ScaleSlayer as GuitarFretboard } from './components/ScaleSlayer';
export type { Orientation } from './components/neckGeometry';

export { Note, formatNote, transpose } from './engine/notes';
export { Scale, SCALES, SCALE_LIST, scaleNotes, degreeOf } from './engine/scales';
export type { ScaleDefinition, ScaleFamily, ScaleGroup } from './engine/scales';
export { scalePositions, positionWindows, notesInPositions, playableNotes, POSITION_COUNT } from './engine/positions';
export type { FretWindow } from './engine/positions';
export { ALL_FRET_NOTES, MAX_FRET, midiAt, noteAt } from './engine/fretboard';
export type { FretNote, FretPosition } from './engine/fretboard';
