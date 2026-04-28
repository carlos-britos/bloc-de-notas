import { useState, useEffect, useCallback } from 'react'
import type { Note, NoteInsert, NoteUpdate } from '@/types'
import type { JSONContent } from '@tiptap/react'
import { useAuth } from './useAuth'
import * as notesApi from '@/lib/supabase/notes'

export function useNotes() {
  const { user } = useAuth()
  const [notes, setNotes] = useState<Note[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  /* eslint-disable react-hooks/set-state-in-effect -- fetch inicial: sincronización con Supabase */
  useEffect(() => {
    if (!user) {
      setLoading(false)
      return
    }

    let cancelled = false

    notesApi
      .fetchNotes(user.id)
      .then((data) => {
        if (!cancelled) {
          setNotes(data)
          setLoading(false)
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Error al cargar notas')
          setLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [user])
  /* eslint-enable react-hooks/set-state-in-effect */

  const refetch = useCallback(async () => {
    if (!user) return
    setLoading(true)
    setError(null)
    try {
      const data = await notesApi.fetchNotes(user.id)
      setNotes(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar notas')
    } finally {
      setLoading(false)
    }
  }, [user])

  const createNote = useCallback(
    async (title: string, content: JSONContent) => {
      if (!user) return null
      setError(null)
      try {
        const input: NoteInsert = { title, content }
        const newNote = await notesApi.createNote(user.id, input)
        setNotes((prev) => [...prev, newNote])
        return newNote
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error al crear nota')
        return null
      }
    },
    [user]
  )

  const updateNote = useCallback(
    async (id: string, updates: NoteUpdate) => {
      if (!user) return null
      setError(null)
      try {
        const updated = await notesApi.updateNote(id, user.id, updates)
        setNotes((prev) => prev.map((n) => (n.id === id ? updated : n)))
        return updated
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error al actualizar nota')
        return null
      }
    },
    [user]
  )

  const deleteNote = useCallback(
    async (id: string) => {
      if (!user) return
      setError(null)
      try {
        await notesApi.deleteNote(id, user.id)
        setNotes((prev) => prev.filter((n) => n.id !== id))
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error al eliminar nota')
      }
    },
    [user]
  )

  return { notes, loading, error, createNote, updateNote, deleteNote, refetch }
}
