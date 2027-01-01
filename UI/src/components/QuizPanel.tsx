import { useEffect, useRef, useState } from 'react';
import { formatNote, spokenNote } from '../engine/notes';
import { degreeOf, SCALES } from '../engine/scales';
import { currentQuestion, elapsedSeconds, missedQuestions, QuizQuestion, QuizState } from '../quiz/quiz';
import { useScaleSlayer } from '../state/store';

const ADVANCE_DELAY_MS = 700;

const useTicker = (running: boolean) => {
    const [, setTick] = useState(0);
    useEffect(() => {
        if (!running) return;
        const id = window.setInterval(() => setTick((t) => t + 1), 1000);
        return () => window.clearInterval(id);
    }, [running]);
};

const Prompt = ({ quiz }: { quiz: QuizState }) => {
    const q = currentQuestion(quiz);
    if (!q) return null;
    if (quiz.mode === 'note') {
        return (
            <p className="ss-quiz__prompt">
                Find <strong aria-label={spokenNote(q.target)}>{formatNote(q.target)}</strong>
                <span className="ss-quiz__sub">anywhere on the neck</span>
            </p>
        );
    }
    return (
        <p className="ss-quiz__prompt">
            Find the <strong>{q.degree}</strong>
            <span className="ss-quiz__sub">
                of {formatNote(quiz.root)} {SCALES[quiz.scale].label.toLowerCase()}, in the dots shown
            </span>
        </p>
    );
};

const nameOf = (q: QuizQuestion) => q.degree ?? formatNote(q.target);

/** One segment per question: right first time, missed, current or still to come. */
const Progress = ({ quiz }: { quiz: QuizState }) => (
    <div className="ss-quiz__progress" aria-hidden="true">
        {quiz.questions.map((_, i) => {
            const result = quiz.results[i];
            const state = result === undefined ? (i === quiz.index ? 'is-current' : '') : result ? 'is-right' : 'is-missed';
            return <span key={i} className={state} />;
        })}
    </div>
);

const feedbackText = (quiz: QuizState): string => {
    if (quiz.status === 'revealed') return 'Here it is, in green.';
    const fb = quiz.feedback;
    if (!fb) return 'Tap the neck to answer.';
    if (fb.correct) return 'Correct';
    const degree = quiz.mode === 'degree' ? degreeOf(fb.note, quiz.root, quiz.scale) : undefined;
    return `That's ${formatNote(fb.note)}${degree ? `, the ${degree}` : ''}. Try again.`;
};

export const QuizPanel = () => {
    const quiz = useScaleSlayer((s) => s.quiz);
    const advanceQuiz = useScaleSlayer((s) => s.advanceQuiz);
    const endQuiz = useScaleSlayer((s) => s.endQuiz);
    const startQuiz = useScaleSlayer((s) => s.startQuiz);
    const reviewMissed = useScaleSlayer((s) => s.reviewMissed);
    const revealAnswer = useScaleSlayer((s) => s.revealAnswer);
    const best = useScaleSlayer((s) => (s.quiz ? s.bests[s.quiz.mode] : undefined));
    const newBest = useScaleSlayer((s) => s.newBest);
    const panelRef = useRef<HTMLDivElement>(null);
    useTicker(quiz?.status !== 'finished');

    // The button that started the quiz is gone, and on a phone it sat below the neck.
    // Move focus to the question and go back to the top of the neck.
    useEffect(() => {
        const panel = panelRef.current;
        if (!panel) return;
        panel.focus({ preventScroll: true });
        const main = panel.closest('.ss-main');
        if (main && main.getBoundingClientRect().top < 0) main.scrollIntoView?.({ block: 'start' });
    }, [quiz?.startedAt]);

    useEffect(() => {
        if (quiz?.status !== 'correct') return;
        const id = window.setTimeout(advanceQuiz, ADVANCE_DELAY_MS);
        return () => window.clearTimeout(id);
    }, [quiz?.status, quiz?.index, advanceQuiz]);

    if (!quiz) return null;
    const total = quiz.questions.length;
    const seconds = elapsedSeconds(quiz);

    if (quiz.status === 'finished') {
        const missed = missedQuestions(quiz);
        return (
            <div ref={panelRef} tabIndex={-1} className="ss-panel ss-quiz" aria-live="polite">
                <p className="ss-label">{quiz.review ? 'Review complete' : 'Quiz complete'}</p>
                <Progress quiz={quiz} />
                <p className="ss-quiz__result">
                    <strong>{quiz.score} of {total}</strong> right first time, in {seconds} {seconds === 1 ? 'second' : 'seconds'}.
                </p>
                {!quiz.review && (newBest || best !== undefined) && (
                    <p className="ss-hint">{newBest ? 'New best score.' : `Your best is ${best} of ${total}.`}</p>
                )}
                {missed.length > 0 && (
                    <p>To work on: <strong>{missed.map(nameOf).join(', ')}</strong></p>
                )}
                <div className="ss-practice__row">
                    {missed.length > 0 && (
                        <button type="button" className="ss-button ss-button--primary" onClick={reviewMissed}>
                            Practise missed
                        </button>
                    )}
                    <button type="button" className={`ss-button ${missed.length ? '' : 'ss-button--primary'}`} onClick={() => startQuiz(quiz.mode)}>
                        Go again
                    </button>
                    <button type="button" className="ss-button" onClick={endQuiz}>Done</button>
                </div>
            </div>
        );
    }

    const fb = quiz.feedback;
    return (
        <div ref={panelRef} tabIndex={-1} role="group" aria-label="Quiz" className="ss-panel ss-quiz">
            <div className="ss-quiz__meta">
                <span>Question {quiz.index + 1} of {total}</span>
                <span>Score {quiz.score}</span>
                <span>{seconds}s</span>
            </div>
            <Progress quiz={quiz} />
            <Prompt quiz={quiz} />
            <p className={`ss-quiz__feedback ${fb ? (fb.correct ? 'is-correct' : 'is-wrong') : ''}`} aria-live="polite">
                {feedbackText(quiz)}
            </p>
            <div className="ss-quiz__actions">
                {quiz.status === 'revealed' ? (
                    <button type="button" className="ss-button ss-button--primary" onClick={advanceQuiz}>Next</button>
                ) : (
                    <button type="button" className="ss-button" onClick={revealAnswer} disabled={quiz.status !== 'asking'}>
                        Show answer
                    </button>
                )}
                <button type="button" className="ss-button ss-button--quiet" onClick={endQuiz}>End quiz</button>
            </div>
        </div>
    );
};
