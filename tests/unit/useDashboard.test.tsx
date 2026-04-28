import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useDashboard } from '@/hooks/useDashboard'
import type { Note } from '@/types'

vi.mock('@/lib/supabase/notes', () => ({
  updateNotePositions: vi.fn().mockResolvedValue(undefined),
  fetchNotes: vi.fn().mockResolvedValue([]),
  createNote: vi.fn(),
  updateNote: vi.fn(),
  deleteNote: vi.fn(),
  extractPlainText: vi.fn().mockReturnValue(''),
}))

function makeNote(overrides: Partial<Note> = {}): Note {
  return {
    id: 'note-1',
    user_id: 'user-1',
    title: 'Test',
    content: { type: 'doc', content: [] },
    position: 0,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
    ...overrides,
  }
}

describe('useDashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('ordena las notas por position', () => {
    const notes = [
      makeNote({ id: 'b', position: 2, title: 'Segunda' }),
      makeNote({ id: 'a', position: 0, title: 'Primera' }),
      makeNote({ id: 'c', position: 1, title: 'Tercera' }),
    ]

    const { result } = renderHook(() => useDashboard(notes, 'test-user-id'))

    expect(result.current.orderedNotes.map((n) => n.id)).toEqual(['a', 'c', 'b'])
  })

  it('genera noteIds a partir de las notas ordenadas', () => {
    const notes = [makeNote({ id: 'x', position: 1 }), makeNote({ id: 'y', position: 0 })]

    const { result } = renderHook(() => useDashboard(notes, 'test-user-id'))

    expect(result.current.noteIds).toEqual(['y', 'x'])
  })

  it('activeNote es null cuando no hay drag activo', () => {
    const notes = [makeNote()]
    const { result } = renderHook(() => useDashboard(notes, 'test-user-id'))

    expect(result.current.activeNote).toBeNull()
    expect(result.current.activeId).toBeNull()
  })

  it('handleDragStart establece activeId', () => {
    const notes = [makeNote({ id: 'note-1' })]
    const { result } = renderHook(() => useDashboard(notes, 'test-user-id'))

    act(() => {
      result.current.handleDragStart({
        active: { id: 'note-1' },
      } as import('@dnd-kit/core').DragStartEvent)
    })

    expect(result.current.activeId).toBe('note-1')
    expect(result.current.activeNote?.id).toBe('note-1')
  })

  it('handleDragCancel resetea activeId', () => {
    const notes = [makeNote({ id: 'note-1' })]
    const { result } = renderHook(() => useDashboard(notes, 'test-user-id'))

    act(() => {
      result.current.handleDragStart({
        active: { id: 'note-1' },
      } as import('@dnd-kit/core').DragStartEvent)
    })

    expect(result.current.activeId).toBe('note-1')

    act(() => {
      result.current.handleDragCancel()
    })

    expect(result.current.activeId).toBeNull()
  })

  it('handleDragEnd reordena las notas y persiste', async () => {
    const { updateNotePositions } = await import('@/lib/supabase/notes')
    const notes = [
      makeNote({ id: 'a', position: 0 }),
      makeNote({ id: 'b', position: 1 }),
      makeNote({ id: 'c', position: 2 }),
    ]

    const { result } = renderHook(() => useDashboard(notes, 'test-user-id'))

    act(() => {
      result.current.handleDragEnd({
        active: { id: 'a' },
        over: { id: 'c' },
      } as import('@dnd-kit/core').DragEndEvent)
    })

    // a se movió después de c: [b, c, a]
    expect(result.current.orderedNotes.map((n) => n.id)).toEqual(['b', 'c', 'a'])
    expect(updateNotePositions).toHaveBeenCalledWith('test-user-id', [
      { id: 'b', position: 0 },
      { id: 'c', position: 1 },
      { id: 'a', position: 2 },
    ])
  })

  it('handleDragEnd no hace nada si over es null', () => {
    const notes = [makeNote({ id: 'a', position: 0 })]
    const { result } = renderHook(() => useDashboard(notes, 'test-user-id'))

    const orderBefore = result.current.orderedNotes.map((n) => n.id)

    act(() => {
      result.current.handleDragEnd({
        active: { id: 'a' },
        over: null,
      } as import('@dnd-kit/core').DragEndEvent)
    })

    expect(result.current.orderedNotes.map((n) => n.id)).toEqual(orderBefore)
  })

  it('handleDragEnd no hace nada si se suelta sobre si mismo', () => {
    const notes = [makeNote({ id: 'a', position: 0 }), makeNote({ id: 'b', position: 1 })]
    const { result } = renderHook(() => useDashboard(notes, 'test-user-id'))

    act(() => {
      result.current.handleDragEnd({
        active: { id: 'a' },
        over: { id: 'a' },
      } as import('@dnd-kit/core').DragEndEvent)
    })

    expect(result.current.orderedNotes.map((n) => n.id)).toEqual(['a', 'b'])
  })

  it('refleja notas eliminadas del hook padre', () => {
    const initialNotes = [makeNote({ id: 'a', position: 0 }), makeNote({ id: 'b', position: 1 })]

    const { result, rerender } = renderHook(({ notes }) => useDashboard(notes, 'test-user-id'), {
      initialProps: { notes: initialNotes },
    })

    expect(result.current.orderedNotes).toHaveLength(2)

    const withoutB = [makeNote({ id: 'a', position: 0 })]
    rerender({ notes: withoutB })

    expect(result.current.orderedNotes).toHaveLength(1)
    expect(result.current.orderedNotes[0]?.id).toBe('a')
  })

  it('agrega notas nuevas del hook padre', () => {
    const initialNotes = [makeNote({ id: 'a', position: 0 })]

    const { result, rerender } = renderHook(({ notes }) => useDashboard(notes, 'test-user-id'), {
      initialProps: { notes: initialNotes },
    })

    expect(result.current.orderedNotes).toHaveLength(1)

    const withNew = [
      makeNote({ id: 'a', position: 0 }),
      makeNote({ id: 'b', position: 1, title: 'Nueva' }),
    ]
    rerender({ notes: withNew })

    expect(result.current.orderedNotes).toHaveLength(2)
  })
})
