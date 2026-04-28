import { useState } from 'react'
import type { Note } from '@/types'
import { extractPlainText } from '@/lib/supabase/notes'
import '@/styles/notes.css'

interface NoteCardProps {
  note: Note
  onClick: (note: Note) => void
  onDelete: (id: string) => Promise<void>
}

export default function NoteCard({ note, onClick, onDelete }: NoteCardProps) {
  const [confirmDelete, setConfirmDelete] = useState(false)

  const preview = extractPlainText(note.content).slice(0, 120)
  const updatedAt = new Date(note.updated_at).toLocaleDateString('es-AR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

  const handleDeleteClick = async (e: React.MouseEvent) => {
    e.stopPropagation()
    if (!confirmDelete) {
      setConfirmDelete(true)
      return
    }
    await onDelete(note.id)
  }

  const handleCancelDelete = (e: React.MouseEvent) => {
    e.stopPropagation()
    setConfirmDelete(false)
  }

  return (
    <div className="note-card" onClick={() => onClick(note)}>
      <h3 className="note-card-title">{note.title || 'Sin titulo'}</h3>
      {preview && <p className="note-card-preview">{preview}</p>}
      <div className="note-card-footer">
        <span className="note-card-date">{updatedAt}</span>
        <div className="note-card-actions">
          {confirmDelete ? (
            <>
              <span className="note-card-confirm">Eliminar?</span>
              <button className="note-card-btn danger" onClick={handleDeleteClick}>
                Si
              </button>
              <button className="note-card-btn" onClick={handleCancelDelete}>
                No
              </button>
            </>
          ) : (
            <button className="note-card-btn danger" onClick={handleDeleteClick}>
              Eliminar
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
