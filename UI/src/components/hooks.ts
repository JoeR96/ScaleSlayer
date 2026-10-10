import { RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AudioEngine, createAudioEngine } from '../audio/audioEngine';
import { playbackSequence } from '../audio/sequence';
import { Transport } from '../audio/transport';
import { midiAt, positionKey } from '../engine/fretboard';
import { playableNotes } from '../engine/positions';
import { ScaleSlayerStore, useScaleSlayer } from '../state/store';
import { serializeShareable, ShareableState } from '../state/urlState';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/** Width of an element, kept current with a ResizeObserver. Null until measured. */
export const useElementWidth = (ref: RefObject<HTMLElement>): number | null => {
    const [width, setWidth] = useState<number | null>(null);
    useIsomorphicLayoutEffect(() => {
        const el = ref.current;
        if (!el) return;
        setWidth(el.getBoundingClientRect().width);
        if (typeof ResizeObserver === 'undefined') return;
        const observer = new ResizeObserver((entries) => {
            const entry = entries[0];
            if (entry) setWidth(entry.contentRect.width);
        });
        observer.observe(el);
        return () => observer.disconnect();
    }, [ref]);
    return width;
};

/**
 * Drives the metronome and position playback from the store. One audio engine per instance;
 * the context is only created when the user first asks for sound.
 */
export const useAudio = (store: ScaleSlayerStore): AudioEngine => {
    const engineRef = useRef<AudioEngine | null>(null);
    if (!engineRef.current) engineRef.current = createAudioEngine();
    const engine = engineRef.current;

    const playing = useScaleSlayer((s) => s.playing);
    const metronome = useScaleSlayer((s) => s.metronome);
    const bpm = useScaleSlayer((s) => s.bpm);
    const transportRef = useRef<Transport | null>(null);

    useEffect(() => {
        if (!playing && !metronome) return;
        const transport = new Transport({
            now: () => engine.now(),
            setInterval: (fn, ms) => window.setInterval(fn, ms),
            clearInterval: (h) => window.clearInterval(h as number),
        });
        transportRef.current = transport;
        const timers = new Set<number>();
        let step = 0;

        transport.start(store.getState().bpm, (beat, time) => {
            const s = store.getState();
            if (s.metronome) engine.click(beat % 4 === 0, time);
            if (s.playing) {
                const sequence = playbackSequence(playableNotes(s.root, s.scale, s.positions));
                if (sequence.length === 0) return;
                const note = sequence[step % sequence.length];
                step += 1;
                engine.playNote(midiAt(note.position), time, Math.min(0.9, 60 / s.bpm));
                const delay = Math.max(0, (time - engine.now()) * 1000);
                const timer = window.setTimeout(() => {
                    timers.delete(timer);
                    if (store.getState().playing) store.getState().setActiveKey(positionKey(note.position));
                }, delay);
                timers.add(timer);
            }
        });

        return () => {
            transport.stop();
            timers.forEach((t) => window.clearTimeout(t));
            transportRef.current = null;
            store.getState().setActiveKey(null);
        };
    }, [playing, metronome, engine, store]);

    useEffect(() => {
        transportRef.current?.setBpm(bpm);
    }, [bpm]);

    return engine;
};

/** Keeps the page URL in step with the shareable settings. Only used standalone. */
export const useUrlSync = (store: ScaleSlayerStore, enabled: boolean): void => {
    useEffect(() => {
        if (!enabled || typeof window === 'undefined') return;
        const pick = (s: ShareableState): ShareableState => ({
            root: s.root, scale: s.scale, view: s.view, labels: s.labels, positions: s.positions,
        });
        let last = '';
        const write = (s: ShareableState) => {
            const search = serializeShareable(pick(s), window.location.search);
            if (search === last) return;
            last = search;
            window.history.replaceState(window.history.state, '', `${window.location.pathname}${search}${window.location.hash}`);
        };
        write(store.getState());
        return store.subscribe(write);
    }, [store, enabled]);
};
