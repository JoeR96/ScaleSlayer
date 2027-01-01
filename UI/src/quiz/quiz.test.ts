import { describe, expect, it } from 'vitest';
import { Note } from '../engine/notes';
import { Scale, scaleNotes } from '../engine/scales';
import { answerQuiz, createQuiz, currentQuestion, elapsedSeconds, missedQuestions, nextQuestion, QuizState, revealAnswer } from './quiz';

const seeded = (seed = 1) => () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
};

const at = (note: Note, stringNumber = 6, fretNumber = 0) => ({ note, position: { stringNumber, fretNumber } });

describe('quiz', () => {
    it('builds ten note questions with no back-to-back repeats', () => {
        const quiz = createQuiz({ mode: 'note', root: Note.A, scale: Scale.Major, random: seeded() });
        expect(quiz.questions).toHaveLength(10);
        quiz.questions.slice(1).forEach((q, i) => expect(q.target).not.toBe(quiz.questions[i].target));
    });

    it('builds degree questions from the current scale', () => {
        const quiz = createQuiz({ mode: 'degree', root: Note.A, scale: Scale.PentatonicMinor, random: seeded(7) });
        const names = scaleNotes(Note.A, Scale.PentatonicMinor);
        quiz.questions.forEach((q) => {
            expect(names).toContain(q.target);
            expect(q.degree).toBeDefined();
        });
        const b3 = quiz.questions.find((q) => q.degree === 'b3');
        if (b3) expect(b3.target).toBe(Note.C);
    });

    it('scores only first-try answers and lets the player keep trying', () => {
        let quiz: QuizState = createQuiz({ mode: 'note', root: Note.A, scale: Scale.Major, random: seeded(3), now: 0 });
        const first = currentQuestion(quiz)!.target;
        const wrong = first === Note.C ? Note.D : Note.C;

        quiz = answerQuiz(quiz, at(wrong));
        expect(quiz.status).toBe('asking');
        expect(quiz.feedback?.correct).toBe(false);

        quiz = answerQuiz(quiz, at(first));
        expect(quiz.status).toBe('correct');
        expect(quiz.score).toBe(0);

        quiz = nextQuestion(quiz);
        expect(quiz.index).toBe(1);
        expect(quiz.missed).toBe(false);

        quiz = answerQuiz(quiz, at(currentQuestion(quiz)!.target));
        expect(quiz.score).toBe(1);
    });

    it('ignores taps while showing a correct answer', () => {
        let quiz = createQuiz({ mode: 'note', root: Note.A, scale: Scale.Major, random: seeded(5) });
        quiz = answerQuiz(quiz, at(currentQuestion(quiz)!.target));
        expect(answerQuiz(quiz, at(Note.C))).toBe(quiz);
    });

    it('counts a revealed answer as missed and lists it for review once', () => {
        const questions = [{ target: Note.C }, { target: Note.D }, { target: Note.C }];
        let quiz = createQuiz({ mode: 'note', root: Note.A, scale: Scale.Major, questions });
        quiz = revealAnswer(quiz);
        expect(quiz.status).toBe('revealed');
        expect(answerQuiz(quiz, at(Note.C))).toBe(quiz);
        quiz = nextQuestion(quiz);
        quiz = nextQuestion(answerQuiz(quiz, at(Note.D)));
        quiz = nextQuestion(revealAnswer(quiz));
        expect(quiz.status).toBe('finished');
        expect(quiz.results).toEqual([false, true, false]);
        expect(quiz.score).toBe(1);
        expect(missedQuestions(quiz)).toEqual([{ target: Note.C }]);
    });

    it('finishes after the last question and reports elapsed time', () => {
        let quiz = createQuiz({ mode: 'note', root: Note.A, scale: Scale.Major, random: seeded(9), now: 1000, length: 2 });
        quiz = nextQuestion(answerQuiz(quiz, at(currentQuestion(quiz)!.target)), 2000);
        quiz = nextQuestion(answerQuiz(quiz, at(currentQuestion(quiz)!.target)), 13_000);
        expect(quiz.status).toBe('finished');
        expect(quiz.score).toBe(2);
        expect(elapsedSeconds(quiz)).toBe(12);
    });
});
