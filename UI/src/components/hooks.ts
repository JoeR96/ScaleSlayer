import { RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AudioEngine, createAudioEngine } from '../audio/audioEngine';
import { playbackSequence } from '../audio/sequence';
import { Transport } from '../audio/transport';
import { midiAt, positionKey } from '../engine/fretboard';
import { playableNotes } from '../engine/positions';
import { save } from '../state/savedState';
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

    // One transport for both, so switching the metronome on or off doesn't restart the scale.
    const running = playing || metronome;

    useEffect(() => {
        if (!running) return;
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
            } else {
                step = 0;
            }
        });

        return () => {
            transport.stop();
            timers.forEach((t) => window.clearTimeout(t));
            transportRef.current = null;
            store.getState().setActiveKey(null);
        };
    }, [running, engine, store]);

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

/** Remembers the settings, tempo and best scores between visits. Only used standalone. */
export const useSavedSettings = (store: ScaleSlayerStore, enabled: boolean): void => {
    useEffect(() => {
        if (!enabled) return;
        return store.subscribe((s, prev) => {
            if (s.root !== prev.root || s.scale !== prev.scale || s.view !== prev.view || s.labels !== prev.labels
                || s.positions !== prev.positions || s.bpm !== prev.bpm || s.bests !== prev.bests) save(s);
        });
    }, [store, enabled]);
};

const scrollBehavior = (): ScrollBehavior =>
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';

/**
 * Keeps the sounding note on screen during playback. The vertical neck is taller than a phone,
 * so without this the notes light up out of sight. Scrolling by hand takes over until the next play.
 */
export const useFollowPlayback = (ref: RefObject<HTMLElement>, enabled: boolean): void => {
    const playing = useScaleSlayer((s) => s.playing);
    const activeKey = useScaleSlayer((s) => s.activeKey);
    const following = useRef(false);

    useEffect(() => {
        if (!playing) return;
        following.current = true;
        const letGo = () => { following.current = false; };
        window.addEventListener('wheel', letGo, { passive: true });
        window.addEventListener('touchmove', letGo, { passive: true });
        return () => {
            window.removeEventListener('wheel', letGo);
            window.removeEventListener('touchmove', letGo);
        };
    }, [playing]);

    useEffect(() => {
        if (!enabled || !playing || !activeKey || !following.current) return;
        const note = ref.current?.querySelector('.ss-note.is-active');
        const dock = ref.current?.querySelector('.ss-transport');
        if (!note?.scrollIntoView) return;
        const { top, bottom } = note.getBoundingClientRect();
        const docked = dock && window.getComputedStyle(dock).position === 'sticky';
        const limit = docked ? Math.min(window.innerHeight, dock.getBoundingClientRect().top) : window.innerHeight;
        if (top < 0 || bottom > limit) note.scrollIntoView({ block: 'center', behavior: scrollBehavior() });
    }, [ref, enabled, playing, activeKey]);
};
