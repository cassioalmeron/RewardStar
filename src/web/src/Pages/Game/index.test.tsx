import '@testing-library/jest-dom';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Game from './index';
import api from '../../services/api';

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
});
