import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import LoginPage from '../pages/LoginPage';
import { ThemeProvider } from '../context/ThemeContext';
import * as AuthHook from '../hooks/useAuth';

describe('LoginPage', () => {
  it('renders email/password inputs and validates empty submit', async () => {
    vi.spyOn(AuthHook, 'useAuth').mockReturnValue({
      user: null,
      loading: false,
      login: vi.fn(),
    });

    render(
      <ThemeProvider>
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      </ThemeProvider>
    );

    expect(screen.getByRole('heading', { name: /Sign in to OIRMS/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Sign In/i }));

    await waitFor(() => {
      expect(screen.getByText(/Enter a valid email address/i)).toBeInTheDocument();
    });
  });

  it('fills demo recruiter credentials when demo button clicked', () => {
    vi.spyOn(AuthHook, 'useAuth').mockReturnValue({
      user: null,
      loading: false,
      login: vi.fn(),
    });

    render(
      <ThemeProvider>
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      </ThemeProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: /Fill Recruiter/i }));
    expect(screen.getByLabelText(/Email Address/i)).toHaveValue('recruiter1@oirms.dev');
  });
});
