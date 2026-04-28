import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import NoteCard from './NoteCard'
import type { Note } from '@/types'

interface SortableNoteCardProps {
  note: Note
  onClick: (note: Note) => void
  onDelete: (id: string) => Promise<void>
}

export default function SortableNoteCard({ note, onClick, onDelete }: SortableNoteCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: note.id,
  })

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
    position: 'relative' as const,
    zIndex: isDragging ? 10 : 'auto',
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`sortable-note-wrapper${isDragging ? ' is-dragging' : ''}`}
      {...attributes}
      {...listeners}
    >
      <NoteCard note={note} onClick={onClick} onDelete={onDelete} />
    </div>
  )
}
