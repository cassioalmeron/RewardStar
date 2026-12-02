import '@testing-library/jest-dom';
import { render, screen, within } from '@testing-library/react';
import Game from './index';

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
            : { completions: {}, totalPoints: 0, balance: 0 },
      }),
    ),
    post: jest.fn(),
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
});
