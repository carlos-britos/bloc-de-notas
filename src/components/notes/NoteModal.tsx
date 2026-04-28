import { useEffect } from 'react'
import type { Note, NoteUpdate } from '@/types'
import NoteEditor from './NoteEditor'
import '@/styles/notes.css'

interface NoteModalProps {
  note: Note
  onSave: (id: string, updates: NoteUpdate) => Promise<Note | null>
  onDelete: (id: string) => Promise<void>
  onClose: () => void
}

export default function NoteModal({ note, onSave, onDelete, onClose }: NoteModalProps) {
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [onClose])

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) onClose()
  }

  return (
    <div className="note-modal-backdrop" onClick={handleBackdropClick}>
      <div className="note-modal">
        <NoteEditor note={note} onSave={onSave} onDelete={onDelete} onClose={onClose} />
      </div>
    </div>
  )
}
