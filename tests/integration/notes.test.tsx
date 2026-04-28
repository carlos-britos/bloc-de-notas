import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Dashboard from '@/pages/Dashboard'
import { createAuthWrapper } from '../helpers/authWrapper'
import type { User } from '@supabase/supabase-js'

const mockUser = { id: 'user-123', email: 'test@test.com' } as User

vi.mock('@/lib/supabase/notes', () => ({
  fetchNotes: vi.fn().mockResolvedValue([]),
  createNote: vi.fn().mockResolvedValue({
    id: 'note-new',
    user_id: 'user-123',
    title: '',
    content: { type: 'doc', content: [] },
    position: 0,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  }),
  updateNote: vi.fn().mockResolvedValue({
    id: 'note-new',
    user_id: 'user-123',
    title: 'Editada',
    content: { type: 'doc', content: [] },
    position: 0,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  }),
  deleteNote: vi.fn().mockResolvedValue(undefined),
  extractPlainText: vi.fn().mockReturnValue(''),
}))

describe('Dashboard - notas', () => {
  it('muestra estado vacio cuando no hay notas', async () => {
    const wrapper = createAuthWrapper({ user: mockUser })
    render(<Dashboard />, { wrapper })

    expect(await screen.findByText(/no tenes notas/i)).toBeInTheDocument()
  })

  it('muestra el boton de nueva nota', async () => {
    const wrapper = createAuthWrapper({ user: mockUser })
    render(<Dashboard />, { wrapper })

    expect(await screen.findByText(/nueva nota/i)).toBeInTheDocument()
  })

  it('abre el editor al crear una nota nueva', async () => {
    const wrapper = createAuthWrapper({ user: mockUser })
    render(<Dashboard />, { wrapper })

    const btn = await screen.findByText(/nueva nota/i)
    await userEvent.click(btn)

    // El modal debería abrirse con el campo de título
    expect(await screen.findByPlaceholderText(/titulo/i)).toBeInTheDocument()
  })
})
