import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import JobsListPage from '../pages/JobsListPage';
import { ThemeProvider } from '../context/ThemeContext';
import * as AuthHook from '../hooks/useAuth';
import { jobService } from '../services/jobService';

describe('JobsListPage', () => {
  it('renders job listings fetched from jobService', async () => {
    vi.spyOn(AuthHook, 'useAuth').mockReturnValue({ user: null, loading: false });
    vi.spyOn(jobService, 'list').mockResolvedValue({
      items: [
        {
          id: 1,
          title: 'Senior React Developer',
          location: 'Remote',
          work_mode: 'remote',
          job_type: 'full-time',
          experience_min: 2,
          experience_max: 5,
          description: 'Build scalable React interfaces.',
          company: { name: 'AetherTech' },
          skills: [{ id: 1, name: 'React' }],
        },
      ],
      pagination: { page: 1, totalPages: 1, totalItems: 1 },
    });

    render(
      <ThemeProvider>
        <MemoryRouter>
          <JobsListPage />
        </MemoryRouter>
      </ThemeProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Senior React Developer')).toBeInTheDocument();
      expect(screen.getByText('AetherTech')).toBeInTheDocument();
    });
  });
});
