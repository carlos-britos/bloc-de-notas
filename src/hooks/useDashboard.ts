import { useState, useCallback, useMemo, useEffect, useRef } from 'react'
import { arrayMove } from '@dnd-kit/sortable'
import type { DragStartEvent, DragEndEvent } from '@dnd-kit/core'
import type { Note } from '@/types'
import * as notesApi from '@/lib/supabase/notes'

export function useDashboard(notes: Note[], userId: string) {
  const [orderedNotes, setOrderedNotes] = useState<Note[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const prevNotesRef = useRef<Note[]>([])

  // Sincronizar con las notas del hook padre cuando cambian por CRUD
  useEffect(() => {
    const prev = prevNotesRef.current
    const prevIds = new Set(prev.map((n) => n.id))
    const nextIds = new Set(notes.map((n) => n.id))

    const added = notes.filter((n) => !prevIds.has(n.id))
    const removed = [...prevIds].filter((id) => !nextIds.has(id))
    const contentChanged = notes.some((n) => {
      const existing = prev.find((p) => p.id === n.id)
      return existing && (existing.title !== n.title || existing.updated_at !== n.updated_at)
    })

    if (added.length > 0 || removed.length > 0 || contentChanged || prev.length === 0) {
      if (prev.length === 0 || (removed.length === 0 && added.length === 0)) {
        // Carga inicial o solo cambios de contenido: respetar el orden por position
        setOrderedNotes(sortByPosition(notes))
      } else if (added.length > 0 && removed.length === 0) {
        // Se agregaron notas: mantener orden existente y agregar las nuevas al inicio
        setOrderedNotes((current) => {
          const currentIds = new Set(current.map((n) => n.id))
          const newNotes = notes.filter((n) => !currentIds.has(n.id))
          const updatedExisting = current
            .filter((n) => nextIds.has(n.id))
            .map((n) => notes.find((nn) => nn.id === n.id) ?? n)
          return [...newNotes, ...updatedExisting]
        })
      } else {
        // Se eliminaron notas: mantener orden existente, filtrar eliminadas
        setOrderedNotes((current) => {
          const updated = current
            .filter((n) => nextIds.has(n.id))
            .map((n) => notes.find((nn) => nn.id === n.id) ?? n)
          return updated
        })
      }
    }

    prevNotesRef.current = notes
  }, [notes])

  const noteIds = useMemo(() => orderedNotes.map((n) => n.id), [orderedNotes])

  const activeNote = useMemo(
    () => (activeId ? (orderedNotes.find((n) => n.id === activeId) ?? null) : null),
    [activeId, orderedNotes]
  )

  const handleDragStart = useCallback((event: DragStartEvent) => {
    setActiveId(String(event.active.id))
  }, [])

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      setActiveId(null)

      const { active, over } = event
      if (!over || active.id === over.id) return

      setOrderedNotes((prev) => {
        const oldIndex = prev.findIndex((n) => n.id === active.id)
        const newIndex = prev.findIndex((n) => n.id === over.id)
        if (oldIndex === -1 || newIndex === -1) return prev

        const reordered = arrayMove(prev, oldIndex, newIndex)

        // Persistir en background
        const positionUpdates = reordered.map((note, index) => ({
          id: note.id,
          position: index,
        }))
        notesApi.updateNotePositions(userId, positionUpdates).catch(console.error)

        return reordered
      })
    },
    [userId]
  )

  const handleDragCancel = useCallback(() => {
    setActiveId(null)
  }, [])

  return {
    orderedNotes,
    noteIds,
    activeId,
    activeNote,
    handleDragStart,
    handleDragEnd,
    handleDragCancel,
  }
}

function sortByPosition(notes: Note[]): Note[] {
  return [...notes].sort((a, b) => a.position - b.position)
}
