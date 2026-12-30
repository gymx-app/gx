import { StrictMode } from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, it, expect, vi } from 'vitest'
import Program from './Program'
import { ToastProvider } from '../hooks/useToast'

const testUser = { id: 'test-user' }
vi.mock('../auth/AuthContext', () => ({
  useAuth: () => ({ user: testUser }),
}))

vi.mock('../lib/supabase', () => ({
  supabase: {
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: () => Promise.resolve({ data: null, error: null }),
          limit: () => Promise.resolve({ data: [], error: null }),
        }),
      }),
    }),
  },
}))

vi.mock('../services/programmeService', () => ({
  getActiveProgramme: () =>
    Promise.resolve({ data: { id: 'programme-1', name: 'My Programme' }, error: null }),
  getProgrammePhases: () => Promise.resolve({ data: [], error: null }),
  getProgrammeDays: () => Promise.resolve({ data: [], error: null }),
  getProgrammeConfig: () => Promise.resolve({ data: null, error: null }),
  upsertProgrammeConfig: () => Promise.resolve({ data: null, error: null }),
  updateProgrammeExerciseId: () => Promise.resolve({ data: null, error: null }),
}))

vi.mock('../services/programmeManager', () => ({
  rehydrateProgramme: () => Promise.resolve({ success: true }),
  deleteAllUserData: () => Promise.resolve({ success: true }),
}))

vi.mock('../features/programme/ProgrammeUpload', () => ({
  default: () => <div>UPLOAD_STUB</div>,
}))

describe('Program', () => {
  it('shows the active programme, not the upload form, under StrictMode', async () => {
    render(
      <StrictMode>
        <ToastProvider>
          <MemoryRouter initialEntries={['/program']}>
            <Program />
          </MemoryRouter>
        </ToastProvider>
      </StrictMode>
    )

    await waitFor(() => {
      expect(screen.getByText('My Programme')).toBeInTheDocument()
    })
    expect(screen.queryByText('UPLOAD_STUB')).not.toBeInTheDocument()
  })
})
