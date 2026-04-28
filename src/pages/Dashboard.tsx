import { useState } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { useNotes } from '@/hooks/useNotes'
import { useDashboard } from '@/hooks/useDashboard'
import MasonryGrid from '@/components/dashboard/MasonryGrid'
import NoteModal from '@/components/notes/NoteModal'
import type { Note } from '@/types'
import '@/styles/auth.css'
import '@/styles/notes.css'

const EMPTY_CONTENT = { type: 'doc' as const, content: [] }

export default function Dashboard() {
  const { user, signOut } = useAuth()
  const { notes, loading, error, createNote, updateNote, deleteNote } = useNotes()
  const { orderedNotes, noteIds, activeNote, handleDragStart, handleDragEnd, handleDragCancel } =
    useDashboard(notes, user?.id ?? '')
  const [editingNote, setEditingNote] = useState<Note | null>(null)

  const handleNewNote = async () => {
    const note = await createNote('', EMPTY_CONTENT)
    if (note) setEditingNote(note)
  }

  const handleCardClick = (note: Note) => {
    setEditingNote(note)
  }

  const handleCloseEditor = () => {
    setEditingNote(null)
  }

  return (
    <div className="dashboard-page">
      <header className="dashboard-header">
        <h1>Gestor de Notas</h1>
        <div className="dashboard-user-info">
          <span>{user?.email}</span>
          <button className="dashboard-logout" onClick={signOut}>
            Cerrar sesion
          </button>
        </div>
      </header>

      <div className="dashboard-content">
        <div className="notes-toolbar">
          <button className="notes-new-btn" onClick={handleNewNote}>
            + Nueva nota
          </button>
        </div>

        {error && <p className="notes-error">{error}</p>}

        {loading ? (
          <p className="notes-loading">Cargando notas...</p>
        ) : orderedNotes.length === 0 ? (
          <div className="notes-empty">
            <p>No tenes notas todavia.</p>
            <p>Crea tu primera nota con el boton de arriba.</p>
          </div>
        ) : (
          <MasonryGrid
            notes={orderedNotes}
            noteIds={noteIds}
            activeNote={activeNote}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            onDragCancel={handleDragCancel}
            onNoteClick={handleCardClick}
            onNoteDelete={deleteNote}
          />
        )}
      </div>

      {editingNote && (
        <NoteModal
          note={editingNote}
          onSave={updateNote}
          onDelete={deleteNote}
          onClose={handleCloseEditor}
        />
      )}
    </div>
  )
}
