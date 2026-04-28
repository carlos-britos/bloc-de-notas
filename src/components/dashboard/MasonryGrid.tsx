import { useState, useEffect, useCallback } from 'react'
import {
  DndContext,
  DragOverlay,
  closestCenter,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { SortableContext, rectSortingStrategy } from '@dnd-kit/sortable'
import type { Note } from '@/types'
import SortableNoteCard from '@/components/notes/SortableNoteCard'
import DragOverlayCard from '@/components/notes/DragOverlayCard'

interface MasonryGridProps {
  notes: Note[]
  noteIds: string[]
  activeNote: Note | null
  onDragStart: (event: import('@dnd-kit/core').DragStartEvent) => void
  onDragEnd: (event: import('@dnd-kit/core').DragEndEvent) => void
  onDragCancel: () => void
  onNoteClick: (note: Note) => void
  onNoteDelete: (id: string) => Promise<void>
}

function getColumnCount(): number {
  if (typeof window === 'undefined') return 3
  const width = window.innerWidth
  if (width < 600) return 1
  if (width < 900) return 2
  if (width < 1200) return 3
  return 4
}

export default function MasonryGrid({
  notes,
  noteIds,
  activeNote,
  onDragStart,
  onDragEnd,
  onDragCancel,
  onNoteClick,
  onNoteDelete,
}: MasonryGridProps) {
  const [columns, setColumns] = useState(getColumnCount)

  const handleResize = useCallback(() => {
    setColumns(getColumnCount())
  }, [])

  useEffect(() => {
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [handleResize])

  // Activar drag solo después de mover 8px para no interferir con clicks
  const pointerSensor = useSensor(PointerSensor, {
    activationConstraint: { distance: 8 },
  })
  const keyboardSensor = useSensor(KeyboardSensor)
  const sensors = useSensors(pointerSensor, keyboardSensor)

  // Distribuir notas en columnas (shortest-column-first para efecto masonry)
  const columnArrays: Note[][] = Array.from({ length: columns }, () => [])
  notes.forEach((note) => {
    let shortestIdx = 0
    let shortestLen = columnArrays[0]?.length ?? 0
    for (let i = 1; i < columns; i++) {
      const len = columnArrays[i]?.length ?? 0
      if (len < shortestLen) {
        shortestLen = len
        shortestIdx = i
      }
    }
    columnArrays[shortestIdx]!.push(note)
  })

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragCancel={onDragCancel}
    >
      <SortableContext items={noteIds} strategy={rectSortingStrategy}>
        <div
          className="masonry-grid"
          style={{ '--masonry-columns': columns } as React.CSSProperties}
        >
          {columnArrays.map((colNotes, colIdx) => (
            <div className="masonry-column" key={colIdx}>
              {colNotes.map((note) => (
                <SortableNoteCard
                  key={note.id}
                  note={note}
                  onClick={onNoteClick}
                  onDelete={onNoteDelete}
                />
              ))}
            </div>
          ))}
        </div>
      </SortableContext>

      <DragOverlay dropAnimation={null}>
        {activeNote ? <DragOverlayCard note={activeNote} /> : null}
      </DragOverlay>
    </DndContext>
  )
}
