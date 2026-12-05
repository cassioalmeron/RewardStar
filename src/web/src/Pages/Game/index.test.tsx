import '@testing-library/jest-dom';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Game from './index';
import api from '../../services/api';
import { Level } from '../../Types/Level';
import { GameItem, TaskCompletion } from '../../Types/Game';

jest.mock('../../services/api', () => ({
  __esModule: true,
  default: {
    get: jest.fn((url: string) =>
      Promise.resolve({
        data:
          url === 'Game'
            ? [
                {
                  id: 1,
                  description: 'Read 20 pages',
                  level: 1,
                  monday: true,
                  tuesday: true,
                  wednesday: false,
                  thursday: true,
                  friday: true,
                },
              ]
            : { completions: {}, totalPoints: 0, balance: 5 },
      }),
    ),
    post: jest.fn(() => Promise.resolve({ data: { balance: 0 } })),
  },
}));

describe('Game page', () => {
  it('renders a star button per open day and an X for the day that is off', async () => {
    render(<Game />);

    const buttons = await screen.findAllByRole('button', { name: /^Mark .+ done on .+$/ });
    expect(buttons).toHaveLength(4);
    expect(screen.getByRole('button', { name: 'Mark Read 20 pages done on Monday' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /done on Wednesday/ })).not.toBeInTheDocument();
    expect(screen.getByText('X')).toBeInTheDocument();
  });

  it('renders the Monday to Friday headers', async () => {
    render(<Game />);

    const headers = await screen.findAllByRole('columnheader');
    const dayHeaders = headers.slice(1);
    expect(dayHeaders).toHaveLength(5);
    ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].forEach((short, position) => {
      expect(within(dayHeaders[position]).getByText(short)).toBeInTheDocument();
    });
  });

  it('marking two days of the same task before either save returns keeps both stars', async () => {
    const resolvers: Array<(value: unknown) => void> = [];
    jest.mocked(api.post)
      .mockImplementationOnce(() => new Promise(resolve => resolvers.push(resolve)))
      .mockImplementationOnce(() => new Promise(resolve => resolvers.push(resolve)));
    render(<Game />);

    await userEvent.click(await screen.findByRole('button', { name: 'Mark Read 20 pages done on Monday' }));
    await userEvent.click(screen.getByRole('button', { name: 'Mark Read 20 pages done on Tuesday' }));
    await waitFor(() => expect(resolvers).toHaveLength(2));

    await act(async () => resolvers[0]({ data: { completed: true, totalPoints: 1, balance: 6 } }));
    await act(async () => resolvers[1]({ data: { completed: true, totalPoints: 2, balance: 7 } }));

    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Mark Read 20 pages done on Tuesday' })).not.toBeInTheDocument(),
    );
    expect(screen.queryByRole('button', { name: 'Mark Read 20 pages done on Monday' })).not.toBeInTheDocument();
  });

  describe('Reset Balance', () => {
    const balanceValue = () => document.querySelector('.balance-value');

    beforeEach(() => {
      jest.mocked(api.post).mockClear();
    });

    it('sends nothing and keeps the balance when the confirmation is cancelled', async () => {
      render(<Game />);

      await userEvent.click(await screen.findByRole('button', { name: 'Reset Balance' }));
      await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

      expect(api.post).not.toHaveBeenCalledWith('Game/reset-balance');
      expect(balanceValue()).toHaveTextContent('5');
    });

    it('posts to Game/reset-balance and shows 0 when the confirmation is accepted', async () => {
      render(<Game />);

      await userEvent.click(await screen.findByRole('button', { name: 'Reset Balance' }));
      await userEvent.click(screen.getByRole('button', { name: 'Reset' }));

      await waitFor(() => expect(balanceValue()).toHaveTextContent('0'));
      expect(api.post).toHaveBeenCalledTimes(1);
      expect(api.post).toHaveBeenCalledWith('Game/reset-balance');
    });
  });

  describe('Celebrations', () => {
    const defaultGet = jest.mocked(api.get).getMockImplementation();
    const defaultPost = jest.mocked(api.post).getMockImplementation();
    const WIN_TEXT = 'You won the game!';
    const PERFECT_TEXT = 'Perfect score! You completed every task!';
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
    const markedDays = (count: number) => ({
      monday: count > 0,
      tuesday: count > 1,
      wednesday: count > 2,
      thursday: count > 3,
      friday: count > 4,
    });

    const hardTask = (daysOn = 5): GameItem => ({
      id: 1,
      description: 'Practice piano',
      level: Level.Hard,
      monday: true,
      tuesday: daysOn > 1,
      wednesday: daysOn > 2,
      thursday: daysOn > 3,
      friday: daysOn > 4,
    });

    const useBoard = (items: GameItem[], completions: TaskCompletion = {}) => {
      jest.mocked(api.get).mockImplementation(((url: string) =>
        Promise.resolve({
          data: url === 'Game' ? items : { completions, totalPoints: 0, balance: 0 },
        })) as typeof api.get);
      jest.mocked(api.post).mockImplementation(((url: string) =>
        Promise.resolve({
          data: url === 'Game/toggle' ? { completed: true, totalPoints: 1, balance: 1 } : {},
        })) as typeof api.post);
    };

    const mark = async (task: string, day: string) => {
      await userEvent.click(await screen.findByRole('button', { name: `Mark ${task} done on ${day}` }));
      await waitFor(() =>
        expect(screen.queryByRole('button', { name: `Mark ${task} done on ${day}` })).not.toBeInTheDocument(),
      );
    };

    const markDays = async (count: number, firstDay = 0, task = 'Practice piano') => {
      for (const day of days.slice(firstDay, firstDay + count)) await mark(task, day);
    };

    afterEach(() => {
      jest.mocked(api.get).mockImplementation(defaultGet!);
      jest.mocked(api.post).mockImplementation(defaultPost!);
    });

    it('shows the win toast and the star at the mark that leaves 6 points or less', async () => {
      useBoard([hardTask()]);
      render(<Game />);

      await markDays(2);
      expect(screen.queryByText(WIN_TEXT)).not.toBeInTheDocument();
      expect(document.querySelector('.celebration')).not.toBeInTheDocument();

      await markDays(1, 2);
      expect(await screen.findByText(WIN_TEXT)).toBeInTheDocument();
      expect(document.querySelector('.celebration-win')).toBeInTheDocument();
    });

    it('shows no second win toast at the next mark', async () => {
      useBoard([hardTask()]);
      render(<Game />);

      await markDays(4);

      expect(await screen.findAllByText(WIN_TEXT)).toHaveLength(1);
      expect(screen.queryByText(PERFECT_TEXT)).not.toBeInTheDocument();
    });

    it('shows nothing when the board loads already won', async () => {
      useBoard([hardTask()], { 1: markedDays(3) });
      render(<Game />);

      await screen.findByRole('button', { name: 'Mark Practice piano done on Thursday' });
      expect(screen.queryByText(WIN_TEXT)).not.toBeInTheDocument();
      expect(document.querySelector('.celebration')).not.toBeInTheDocument();
    });

    it('shows nothing when the board loads already perfect', async () => {
      useBoard([hardTask()], { 1: markedDays(5) });
      render(<Game />);

      await screen.findByText('Practice piano');
      expect(screen.queryByText(WIN_TEXT)).not.toBeInTheDocument();
      expect(screen.queryByText(PERFECT_TEXT)).not.toBeInTheDocument();
      expect(document.querySelector('.celebration')).not.toBeInTheDocument();
    });

    it('shows the perfect toast and the fireworks at the last mark', async () => {
      useBoard([hardTask()], { 1: markedDays(4) });
      render(<Game />);

      await mark('Practice piano', 'Friday');

      expect(await screen.findByText(PERFECT_TEXT)).toBeInTheDocument();
      expect(document.querySelector('.celebration-fireworks')).toBeInTheDocument();
      expect(screen.queryByText(WIN_TEXT)).not.toBeInTheDocument();
    });

    it('celebrates only the perfect score on a board worth 6 points', async () => {
      const mediumTask: GameItem = { ...hardTask(3), id: 2, description: 'Make the bed', level: Level.Medium };
      useBoard([mediumTask]);
      render(<Game />);

      await mark('Make the bed', 'Monday');
      expect(screen.queryByText(WIN_TEXT)).not.toBeInTheDocument();
      expect(document.querySelector('.celebration')).not.toBeInTheDocument();

      await mark('Make the bed', 'Tuesday');
      await mark('Make the bed', 'Wednesday');
      expect(await screen.findByText(PERFECT_TEXT)).toBeInTheDocument();
      expect(screen.queryByText(WIN_TEXT)).not.toBeInTheDocument();
    });

    it('shows neither message when the save that would cross 6 fails', async () => {
      useBoard([hardTask()], { 1: markedDays(2) });
      jest.mocked(api.post).mockImplementation(() => Promise.reject(new Error('save failed')));
      render(<Game />);

      await userEvent.click(await screen.findByRole('button', { name: 'Mark Practice piano done on Wednesday' }));

      expect(await screen.findByText('Failed to save completion. Please try again.')).toBeInTheDocument();
      expect(screen.queryByText(WIN_TEXT)).not.toBeInTheDocument();
      expect(document.querySelector('.celebration')).not.toBeInTheDocument();
    });

    it('celebrates the win again after Reset Game reloads the board', async () => {
      useBoard([hardTask()]);
      render(<Game />);

      await markDays(3);
      expect(await screen.findAllByText(WIN_TEXT)).toHaveLength(1);

      await userEvent.click(screen.getByRole('button', { name: 'Reset Game' }));
      await userEvent.click(screen.getByRole('button', { name: 'Reset' }));
      await screen.findByRole('button', { name: 'Mark Practice piano done on Monday' });
      expect(screen.getAllByText(WIN_TEXT)).toHaveLength(1);

      await markDays(3);
      await waitFor(() => expect(screen.getAllByText(WIN_TEXT)).toHaveLength(2));
    });

    it('removes the overlay when its animation ends', async () => {
      useBoard([hardTask()], { 1: markedDays(2) });
      render(<Game />);

      await mark('Practice piano', 'Wednesday');
      const overlay = await waitFor(() => {
        const element = document.querySelector('.celebration');
        expect(element).toBeInTheDocument();
        return element!;
      });

      fireEvent.animationEnd(overlay);

      expect(document.querySelector('.celebration')).not.toBeInTheDocument();
    });
  });
});
