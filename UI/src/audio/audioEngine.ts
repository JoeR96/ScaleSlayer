/**
 * Minimal Web Audio voice: a plucked-sounding note and a metronome click.
 * The AudioContext is created on first use, which must happen inside a user gesture
 * for browsers to allow sound.
 */
export interface AudioEngine {
    /** Current audio time in seconds, or 0 before the context exists. */
    now(): number;
    /** Create or resume the context. Call from a click or tap handler. */
    resume(): Promise<void>;
    playNote(midi: number, when?: number, duration?: number): void;
    click(accent: boolean, when?: number): void;
}

type AudioContextCtor = new () => AudioContext;

const getAudioContextCtor = (): AudioContextCtor | undefined => {
    if (typeof window === 'undefined') return undefined;
    const w = window as unknown as { AudioContext?: AudioContextCtor; webkitAudioContext?: AudioContextCtor };
    return w.AudioContext ?? w.webkitAudioContext;
};

export const midiToFrequency = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

export const createAudioEngine = (): AudioEngine => {
    let ctx: AudioContext | null = null;
    let master: GainNode | null = null;

    const ensure = (): AudioContext | null => {
        if (ctx) return ctx;
        const Ctor = getAudioContextCtor();
        if (!Ctor) return null;
        ctx = new Ctor();
        master = ctx.createGain();
        master.gain.value = 0.6;
        master.connect(ctx.destination);
        return ctx;
    };

    return {
        now: () => ctx?.currentTime ?? 0,

        resume: async () => {
            const c = ensure();
            if (c && c.state === 'suspended') await c.resume();
        },

        playNote: (midi, when, duration = 0.9) => {
            const c = ensure();
            if (!c || !master) return;
            const start = Math.max(when ?? c.currentTime, c.currentTime);
            const freq = midiToFrequency(midi);

            // Two slightly detuned triangles through a closing low-pass reads as a soft pluck.
            const filter = c.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(Math.min(8000, freq * 8), start);
            filter.frequency.exponentialRampToValueAtTime(Math.max(200, freq * 1.5), start + duration);

            const amp = c.createGain();
            amp.gain.setValueAtTime(0.0001, start);
            amp.gain.exponentialRampToValueAtTime(0.35, start + 0.008);
            amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);

            filter.connect(amp);
            amp.connect(master);

            [-4, 4].forEach((cents) => {
                const osc = c.createOscillator();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(freq, start);
                osc.detune.setValueAtTime(cents, start);
                osc.connect(filter);
                osc.start(start);
                osc.stop(start + duration + 0.05);
            });
        },

        click: (accent, when) => {
            const c = ensure();
            if (!c || !master) return;
            const start = Math.max(when ?? c.currentTime, c.currentTime);
            const osc = c.createOscillator();
            const amp = c.createGain();
            osc.type = 'square';
            osc.frequency.setValueAtTime(accent ? 1760 : 1100, start);
            amp.gain.setValueAtTime(0.0001, start);
            amp.gain.exponentialRampToValueAtTime(accent ? 0.3 : 0.18, start + 0.002);
            amp.gain.exponentialRampToValueAtTime(0.0001, start + 0.05);
            osc.connect(amp);
            amp.connect(master);
            osc.start(start);
            osc.stop(start + 0.06);
        },
    };
};
