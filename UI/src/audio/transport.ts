/**
 * A lookahead beat scheduler, the standard Web Audio pattern: a coarse timer wakes up often
 * and schedules every beat that falls inside the next short window at its exact audio time.
 * Time and timers are injected so tests can drive it with a fake clock.
 */
export interface TransportClock {
    /** Current time in seconds on the audio clock. */
    now: () => number;
    setInterval: (fn: () => void, ms: number) => unknown;
    clearInterval: (handle: unknown) => void;
}

export type BeatHandler = (beat: number, time: number) => void;

export interface TransportOptions {
    /** How far ahead to schedule, in seconds. */
    lookahead?: number;
    /** How often to wake up, in milliseconds. */
    interval?: number;
    /** Delay before the first beat, in seconds. */
    startDelay?: number;
}

export const MIN_BPM = 30;
export const MAX_BPM = 300;

export const clampBpm = (bpm: number): number =>
    Number.isFinite(bpm) ? Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(bpm))) : 120;

export class Transport {
    private handle: unknown = null;
    private nextBeatTime = 0;
    private beat = 0;
    private bpm = 120;
    private onBeat: BeatHandler = () => {};
    private readonly lookahead: number;
    private readonly interval: number;
    private readonly startDelay: number;

    constructor(private readonly clock: TransportClock, options: TransportOptions = {}) {
        this.lookahead = options.lookahead ?? 0.1;
        this.interval = options.interval ?? 25;
        this.startDelay = options.startDelay ?? 0.05;
    }

    get running(): boolean {
        return this.handle !== null;
    }

    start(bpm: number, onBeat: BeatHandler): void {
        this.stop();
        this.bpm = clampBpm(bpm);
        this.onBeat = onBeat;
        this.beat = 0;
        this.nextBeatTime = this.clock.now() + this.startDelay;
        this.handle = this.clock.setInterval(() => this.tick(), this.interval);
        this.tick();
    }

    setBpm(bpm: number): void {
        this.bpm = clampBpm(bpm);
    }

    stop(): void {
        if (this.handle !== null) {
            this.clock.clearInterval(this.handle);
            this.handle = null;
        }
    }

    private tick(): void {
        const horizon = this.clock.now() + this.lookahead;
        while (this.nextBeatTime < horizon) {
            this.onBeat(this.beat, this.nextBeatTime);
            this.beat += 1;
            this.nextBeatTime += 60 / this.bpm;
        }
    }
}
