import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, waitFor, act } from '@testing-library/react'
import { useNotes } from '@/hooks/useNotes'
import { createAuthWrapper } from '../helpers/authWrapper'
import type { User } from '@supabase/supabase-js'

const mockUser = { id: 'user-123', email: 'test@test.com' } as User

vi.mock('@/lib/supabase/notes', () => ({
  fetchNotes: vi.fn().mockResolvedValue([
    {
      id: 'note-1',
      user_id: 'user-123',
      title: 'Nota 1',
      content: { type: 'doc', content: [] },
      position: 0,
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    },
  ]),
  createNote: vi.fn().mockResolvedValue({
    id: 'note-2',
    user_id: 'user-123',
    title: 'Nueva',
    content: { type: 'doc', content: [] },
    position: 1,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  }),
  updateNote: vi.fn().mockResolvedValue({
    id: 'note-1',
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

describe('useNotes', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('carga las notas al montar', async () => {
    const wrapper = createAuthWrapper({ user: mockUser })
    const { result } = renderHook(() => useNotes(), { wrapper })

    expect(result.current.loading).toBe(true)

    await waitFor(() => {
      expect(result.current.loading).toBe(false)
    })

    expect(result.current.notes).toHaveLength(1)
    expect(result.current.notes[0]?.title).toBe('Nota 1')
  })

  it('no carga notas si no hay usuario', async () => {
    const wrapper = createAuthWrapper({ user: null })
    const { result } = renderHook(() => useNotes(), { wrapper })

    await waitFor(() => {
      expect(result.current.notes).toHaveLength(0)
    })
  })

  it('crea una nota y la agrega al estado', async () => {
    const wrapper = createAuthWrapper({ user: mockUser })
    const { result } = renderHook(() => useNotes(), { wrapper })

    await waitFor(() => {
      expect(result.current.loading).toBe(false)
    })

    await act(async () => {
      await result.current.createNote('Nueva', { type: 'doc', content: [] })
    })

    await waitFor(() => {
      expect(result.current.notes).toHaveLength(2)
    })

    expect(result.current.notes[1]?.title).toBe('Nueva')
  })

  it('actualiza una nota en el estado', async () => {
    const wrapper = createAuthWrapper({ user: mockUser })
    const { result } = renderHook(() => useNotes(), { wrapper })

    await waitFor(() => {
      expect(result.current.loading).toBe(false)
    })

    await act(async () => {
      await result.current.updateNote('note-1', { title: 'Editada' })
    })

    await waitFor(() => {
      expect(result.current.notes[0]?.title).toBe('Editada')
    })
  })

  it('elimina una nota del estado', async () => {
    const wrapper = createAuthWrapper({ user: mockUser })
    const { result } = renderHook(() => useNotes(), { wrapper })

    await waitFor(() => {
      expect(result.current.loading).toBe(false)
    })

    await act(async () => {
      await result.current.deleteNote('note-1')
    })

    await waitFor(() => {
      expect(result.current.notes).toHaveLength(0)
    })
  })
})
