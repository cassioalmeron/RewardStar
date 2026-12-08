import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Login from './index';
import { useAuth } from '../../contexts/AuthContext';
import authService from '../../services/authService';

jest.mock('../../contexts/AuthContext', () => ({
  useAuth: jest.fn(),
}));

jest.mock('../../services/authService', () => ({
  __esModule: true,
  default: { getToken: jest.fn() },
}));

jest.mock('../../Components/GoogleSignInButton', () => ({
  __esModule: true,
  default: () => null,
}));

const mockedUseAuth = useAuth as jest.Mock;
const mockedGetToken = authService.getToken as jest.Mock;

const SIGNED_IN_USER = { id: 2, name: 'Test Kid', email: 'kid@test.dev', isAdmin: false };

function renderLoginRoute() {
  render(
    <MemoryRouter initialEntries={['/login']}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<div>Home page</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

function mockAuthState({ user = null as typeof SIGNED_IN_USER | null, loading = false, token = null as string | null }) {
  mockedUseAuth.mockReturnValue({
    user,
    loading,
    isAuthenticated: !!user,
    login: jest.fn(),
    loginWithGoogle: jest.fn(),
  });
  mockedGetToken.mockReturnValue(token);
}

describe('Login page', () => {
  it('redirects a signed-in user to home', () => {
    mockAuthState({ user: SIGNED_IN_USER, token: 'valid-token' });

    renderLoginRoute();

    expect(screen.getByText('Home page')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Sign In' })).not.toBeInTheDocument();
  });

  it('shows the form to a signed-out user', () => {
    mockAuthState({});

    renderLoginRoute();

    expect(screen.getByRole('button', { name: 'Sign In' })).toBeInTheDocument();
    expect(screen.queryByText('Home page')).not.toBeInTheDocument();
  });

  it('shows the form when the session expired and the token is gone', () => {
    mockAuthState({ user: SIGNED_IN_USER, token: null });

    renderLoginRoute();

    expect(screen.getByRole('button', { name: 'Sign In' })).toBeInTheDocument();
    expect(screen.queryByText('Home page')).not.toBeInTheDocument();
  });

  it('shows a loading message while the session is being checked', () => {
    mockAuthState({ loading: true, token: 'valid-token' });

    renderLoginRoute();

    expect(screen.getByText('Loading...')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Sign In' })).not.toBeInTheDocument();
    expect(screen.queryByText('Home page')).not.toBeInTheDocument();
  });
});
