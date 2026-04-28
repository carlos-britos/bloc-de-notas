import type { Note } from '@/types'
import { extractPlainText } from '@/lib/supabase/notes'

interface DragOverlayCardProps {
  note: Note
}

export default function DragOverlayCard({ note }: DragOverlayCardProps) {
  const preview = extractPlainText(note.content).slice(0, 120)

  return (
    <div className="note-card drag-overlay-card">
      <h3 className="note-card-title">{note.title || 'Sin titulo'}</h3>
      {preview && <p className="note-card-preview">{preview}</p>}
    </div>
  )
}
