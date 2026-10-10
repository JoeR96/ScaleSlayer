import { useEffect, useId, useState } from 'react';
import { AudioEngine } from '../audio/audioEngine';
import { MAX_BPM, MIN_BPM } from '../audio/transport';
import { useScaleSlayer } from '../state/store';

interface PracticeBarProps {
    engine: AudioEngine;
    standalone: boolean;
}

/** Tempo, metronome, position playback, quizzes and (standalone) sharing. */
export const PracticeBar = ({ engine, standalone }: PracticeBarProps) => {
    const bpmId = useId();
    const bpm = useScaleSlayer((s) => s.bpm);
    const playing = useScaleSlayer((s) => s.playing);
    const metronome = useScaleSlayer((s) => s.metronome);
    const setBpm = useScaleSlayer((s) => s.setBpm);
    const setPlaying = useScaleSlayer((s) => s.setPlaying);
    const setMetronome = useScaleSlayer((s) => s.setMetronome);
    const startQuiz = useScaleSlayer((s) => s.startQuiz);
    const [draft, setDraft] = useState(String(bpm));
    const [copied, setCopied] = useState(false);

    useEffect(() => setDraft(String(bpm)), [bpm]);

    const withSound = (fn: () => void) => () => {
        void engine.resume();
        fn();
    };

    const commitDraft = () => {
        const value = Number(draft);
        if (Number.isFinite(value) && draft.trim() !== '') setBpm(value);
        else setDraft(String(bpm));
    };

    const share = async () => {
        try {
            await navigator.clipboard.writeText(window.location.href);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2000);
        } catch {
            setCopied(false);
        }
    };

    return (
        <div className="ss-panel ss-practice">
            <div className="ss-field">
                <span className="ss-label">Practice</span>
                <div className="ss-practice__row">
                    <button type="button" className="ss-button ss-button--primary" aria-pressed={playing}
                        onClick={withSound(() => setPlaying(!playing))}>
                        <span aria-hidden="true" className={`ss-icon ${playing ? 'ss-icon--stop' : 'ss-icon--play'}`} />
                        {playing ? 'Stop' : 'Play positions'}
                    </button>
                    <button type="button" className="ss-button" aria-pressed={metronome}
                        onClick={withSound(() => setMetronome(!metronome))}>
                        <span aria-hidden="true" className="ss-icon ss-icon--tick" />
                        Metronome
                    </button>
                </div>
            </div>

            <div className="ss-field">
                <label className="ss-label" htmlFor={bpmId}>Tempo (BPM)</label>
                <div className="ss-stepper">
                    <button type="button" className="ss-chip" aria-label="Slower" onClick={() => setBpm(bpm - 5)}
                        disabled={bpm <= MIN_BPM}>−</button>
                    <input id={bpmId} type="number" inputMode="numeric" min={MIN_BPM} max={MAX_BPM} value={draft}
                        onChange={(e) => setDraft(e.target.value)} onBlur={commitDraft}
                        onKeyDown={(e) => e.key === 'Enter' && commitDraft()} />
                    <button type="button" className="ss-chip" aria-label="Faster" onClick={() => setBpm(bpm + 5)}
                        disabled={bpm >= MAX_BPM}>+</button>
                </div>
            </div>

            <div className="ss-field">
                <span className="ss-label">Quiz</span>
                <div className="ss-practice__row">
                    <button type="button" className="ss-button" onClick={withSound(() => startQuiz('note'))}>
                        Find the note
                    </button>
                    <button type="button" className="ss-button" onClick={withSound(() => startQuiz('degree'))}>
                        Find the degree
                    </button>
                </div>
            </div>

            {standalone && (
                <div className="ss-field">
                    <button type="button" className="ss-button ss-button--quiet" onClick={share}>
                        {copied ? 'Link copied' : 'Copy link to this view'}
                    </button>
                </div>
            )}
        </div>
    );
};
