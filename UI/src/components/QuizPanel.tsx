import { useEffect, useState } from 'react';
import { formatNote, spokenNote } from '../engine/notes';
import { SCALES } from '../engine/scales';
import { currentQuestion, elapsedSeconds, QuizState } from '../quiz/quiz';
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

export const QuizPanel = () => {
    const quiz = useScaleSlayer((s) => s.quiz);
    const advanceQuiz = useScaleSlayer((s) => s.advanceQuiz);
    const endQuiz = useScaleSlayer((s) => s.endQuiz);
    const startQuiz = useScaleSlayer((s) => s.startQuiz);
    useTicker(quiz?.status !== 'finished');

    useEffect(() => {
        if (quiz?.status !== 'correct') return;
        const id = window.setTimeout(advanceQuiz, ADVANCE_DELAY_MS);
        return () => window.clearTimeout(id);
    }, [quiz?.status, quiz?.index, advanceQuiz]);

    if (!quiz) return null;
    const total = quiz.questions.length;
    const seconds = elapsedSeconds(quiz);

    if (quiz.status === 'finished') {
        return (
            <div className="ss-panel ss-quiz" aria-live="polite">
                <p className="ss-label">Quiz complete</p>
                <p className="ss-quiz__result">
                    <strong>{quiz.score} of {total}</strong> right first time, in {seconds} seconds.
                </p>
                <div className="ss-practice__row">
                    <button type="button" className="ss-button ss-button--primary" onClick={() => startQuiz(quiz.mode)}>
                        Go again
                    </button>
                    <button type="button" className="ss-button" onClick={endQuiz}>Done</button>
                </div>
            </div>
        );
    }

    const fb = quiz.feedback;
    return (
        <div className="ss-panel ss-quiz">
            <div className="ss-quiz__meta">
                <span>Question {quiz.index + 1} of {total}</span>
                <span>Score {quiz.score}</span>
                <span>{seconds}s</span>
            </div>
            <Prompt quiz={quiz} />
            <p className={`ss-quiz__feedback ${fb ? (fb.correct ? 'is-correct' : 'is-wrong') : ''}`} aria-live="polite">
                {fb ? (fb.correct ? 'Correct' : `That's ${formatNote(fb.note)}. Try again.`) : 'Tap the neck to answer.'}
            </p>
            <button type="button" className="ss-button ss-button--quiet" onClick={endQuiz}>End quiz</button>
        </div>
    );
};
