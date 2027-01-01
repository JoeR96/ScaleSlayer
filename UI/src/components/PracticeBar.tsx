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
    const [shareStatus, setShareStatus] = useState<'idle' | 'copied' | 'failed'>('idle');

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
            setShareStatus('copied');
            window.setTimeout(() => setShareStatus('idle'), 2000);
        } catch {
            setShareStatus('failed');
        }
    };

    return (
        <div className="ss-panel ss-practice">
            {/* On phones this part docks to the bottom of the screen, so it stays in reach of the neck. */}
            <div className="ss-transport">
                <div className="ss-field ss-field--play">
                    <span className="ss-label">Practice</span>
                    <div className="ss-practice__row">
                        <button type="button" className="ss-button ss-button--primary" aria-pressed={playing}
                            onClick={withSound(() => setPlaying(!playing))}>
                            <span aria-hidden="true" className={`ss-icon ${playing ? 'ss-icon--stop' : 'ss-icon--play'}`} />
                            {playing ? 'Stop' : <span>Play<span className="ss-dock-hide"> positions</span></span>}
                        </button>
                        <button type="button" className="ss-button ss-button--metronome" aria-pressed={metronome}
                            onClick={withSound(() => setMetronome(!metronome))}>
                            <svg aria-hidden="true" className="ss-icon" width="18" height="18" viewBox="0 0 18 18" fill="none"
                                stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
                                <path d="M6.5 2h5l3 14h-11zM4.5 11.5h9M9 11.5l5.5-7" />
                            </svg>
                            <span className="ss-dock-hide">Metronome</span>
                        </button>
                    </div>
                </div>

                <div className="ss-field ss-field--tempo">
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
            </div>

            <div className="ss-more">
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
                            {shareStatus === 'copied' ? 'Link copied' : 'Copy link to this view'}
                        </button>
                        {shareStatus === 'failed' && (
                            <p className="ss-hint" role="status">Couldn't copy the link. Copy it from the address bar instead.</p>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};
