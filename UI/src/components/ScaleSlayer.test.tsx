// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ScaleSlayer } from '../index';
import { Note } from '../engine/notes';
import { Scale } from '../engine/scales';

afterEach(() => {
    cleanup();
    window.localStorage.clear();
});

const noteDots = (container: HTMLElement) => container.querySelectorAll('.ss-note');

describe('<ScaleSlayer>', () => {
    it('renders a heading at the requested level and no main landmark', () => {
        const { container } = render(<ScaleSlayer headingLevel={3} />);
        expect(screen.getByRole('heading', { level: 3, name: 'Scale Slayer' })).toBeTruthy();
        expect(container.querySelector('main')).toBeNull();
        expect(container.querySelector('h1')).toBeNull();
    });

    it('labels every form control', () => {
        render(<ScaleSlayer />);
        expect(screen.getByLabelText('Scale')).toBeTruthy();
        expect(screen.getByLabelText('Tempo (BPM)')).toBeTruthy();
        document.querySelectorAll('input, select').forEach((el) => {
            expect((el as HTMLInputElement).labels?.length).toBeGreaterThan(0);
        });
    });

    it('can hide the title and still name the region', () => {
        render(<ScaleSlayer showTitle={false} />);
        expect(screen.queryByRole('heading')).toBeNull();
        expect(screen.getByRole('region', { name: 'Scale Slayer' })).toBeTruthy();
    });

    it('shows the default C sharp minor pentatonic in positions 2 and 4', () => {
        render(<ScaleSlayer />);
        expect(screen.getByRole('img').getAttribute('aria-label')).toContain('C# minor pentatonic, positions 2 and 4');
    });

    it('responds to key, scale and position changes', () => {
        const { container } = render(<ScaleSlayer defaultRoot={Note.A} defaultScale={Scale.PentatonicMinor} defaultPositions={[1]} />);
        const before = noteDots(container).length;

        fireEvent.change(screen.getByLabelText('Scale'), { target: { value: Scale.Major } });
        expect(screen.getByRole('img').getAttribute('aria-label')).toContain('A major (ionian), position 1');
        expect(noteDots(container).length).toBeGreaterThan(before);

        fireEvent.click(screen.getByRole('button', { name: 'G sharp' }));
        expect(screen.getByRole('img').getAttribute('aria-label')).toContain('G# major');

        fireEvent.click(screen.getByRole('button', { name: 'All' }));
        expect(screen.getByRole('img').getAttribute('aria-label')).toContain('all positions');
    });

    it('shows degree labels with the root as 1', () => {
        const { container } = render(<ScaleSlayer defaultRoot={Note.A} defaultScale={Scale.PentatonicMinor} defaultPositions={[1]} />);
        fireEvent.click(screen.getByRole('button', { name: 'Degrees' }));
        const texts = [...container.querySelectorAll('.ss-note__text')].map((t) => t.textContent);
        expect(new Set(texts)).toEqual(new Set(['1', 'b3', '4', '5', 'b7']));
        const rootTexts = [...container.querySelectorAll('.ss-note.is-root .ss-note__text')].map((t) => t.textContent);
        expect(rootTexts.every((t) => t === '1')).toBe(true);
    });

    it('shows every note in "All notes" view and disables the position picker', () => {
        const { container } = render(<ScaleSlayer />);
        fireEvent.click(screen.getByRole('button', { name: 'All notes' }));
        expect(noteDots(container)).toHaveLength(6 * 23);
        expect((screen.getByRole('button', { name: 'Position 1' }) as HTMLButtonElement).disabled).toBe(true);
    });

    it('runs a note quiz from start to the first correct answer', () => {
        const { container } = render(<ScaleSlayer orientation="horizontal" />);
        fireEvent.click(screen.getByRole('button', { name: 'Find the note' }));
        const prompt = container.querySelector('.ss-quiz__prompt strong')!;
        expect(prompt).toBeTruthy();
        expect(noteDots(container)).toHaveLength(0);

        const targets = container.querySelectorAll('.ss-board__target');
        expect(targets).toHaveLength(6 * 23);

        // Low E string, frets 0 to 11, covers all twelve notes; the 6th string's targets come first.
        const target = prompt.textContent!;
        const lowE = ['E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B', 'C', 'C#', 'D', 'D#'];
        act(() => { fireEvent.click(targets[lowE.indexOf(target)]); });
        expect(within(container).getByText('Correct')).toBeTruthy();
    });

    it('keeps two instances independent', () => {
        render(<><ScaleSlayer showTitle={false} /><ScaleSlayer showTitle={false} /></>);
        const [first, second] = screen.getAllByRole('region');
        fireEvent.click(within(first).getByRole('button', { name: 'E' }));
        expect(within(first).getByRole('img').getAttribute('aria-label')).toContain('E minor');
        expect(within(second).getByRole('img').getAttribute('aria-label')).toContain('C# minor');
    });

    it('reads and writes the URL only when standalone', () => {
        window.history.replaceState(null, '', '/?root=G&scale=Dorian&pos=3');
        render(<ScaleSlayer standalone />);
        expect(screen.getByRole('img').getAttribute('aria-label')).toContain('G dorian, position 3');
        fireEvent.click(screen.getByRole('button', { name: 'A' }));
        expect(window.location.search).toContain('root=A');
        cleanup();

        window.history.replaceState(null, '', '/?root=G');
        render(<ScaleSlayer />);
        expect(screen.getByRole('img').getAttribute('aria-label')).toContain('C# minor');
        fireEvent.click(screen.getByRole('button', { name: 'A' }));
        expect(window.location.search).toBe('?root=G');
    });

    it('remembers settings and tempo between visits when standalone, but a link wins', () => {
        window.history.replaceState(null, '', '/');
        render(<ScaleSlayer standalone />);
        fireEvent.click(screen.getByRole('button', { name: 'A' }));
        fireEvent.click(screen.getByRole('button', { name: 'Faster' }));
        cleanup();

        window.history.replaceState(null, '', '/');
        render(<ScaleSlayer standalone />);
        expect(screen.getByRole('img').getAttribute('aria-label')).toContain('A minor pentatonic');
        expect((screen.getByLabelText('Tempo (BPM)') as HTMLInputElement).value).toBe('95');
        cleanup();

        window.history.replaceState(null, '', '/?scale=Dorian');
        render(<ScaleSlayer standalone />);
        expect(screen.getByRole('img').getAttribute('aria-label')).toContain('C# dorian');
    });

    it('shows the answer on the neck when asked', () => {
        const { container } = render(<ScaleSlayer orientation="horizontal" />);
        fireEvent.click(screen.getByRole('button', { name: 'Find the note' }));
        const target = container.querySelector('.ss-quiz__prompt strong')!.textContent;
        fireEvent.click(screen.getByRole('button', { name: 'Show answer' }));
        const shown = [...container.querySelectorAll('.ss-feedback text')].map((t) => t.textContent);
        expect(shown.length).toBeGreaterThan(5);
        expect(new Set(shown)).toEqual(new Set([target]));
        fireEvent.click(screen.getByRole('button', { name: 'Next' }));
        expect(screen.getByText('Question 2 of 10')).toBeTruthy();
    });
});
