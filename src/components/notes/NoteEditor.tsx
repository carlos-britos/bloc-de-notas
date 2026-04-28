import { useState, useEffect, useRef, useCallback } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import type { Editor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import type { Note, NoteUpdate } from '@/types'
import '@/styles/notes.css'

interface NoteEditorProps {
  note: Note
  onSave: (id: string, updates: NoteUpdate) => Promise<Note | null>
  onDelete: (id: string) => Promise<void>
  onClose: () => void
}

export default function NoteEditor({ note, onSave, onDelete, onClose }: NoteEditorProps) {
  const [title, setTitle] = useState(note.title)
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const scheduleAutoSave = useCallback(
    (updates: NoteUpdate) => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
      debounceRef.current = setTimeout(async () => {
        setSaving(true)
        await onSave(note.id, updates)
        setSaving(false)
      }, 1500)
    },
    [note.id, onSave]
  )

  const editor = useEditor({
    extensions: [StarterKit],
    content: note.content,
    onUpdate: ({ editor: ed }) => {
      const json = ed.getJSON()
      scheduleAutoSave({ title, content: json })
    },
  })

  // Limpiar timeout al desmontar
  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [])

  const handleTitleChange = (newTitle: string) => {
    setTitle(newTitle)
    const content = editor?.getJSON()
    scheduleAutoSave({ title: newTitle, content })
  }

  const handleDelete = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true)
      return
    }
    await onDelete(note.id)
    onClose()
  }

  if (!editor) return null

  return (
    <div className="note-editor">
      <div className="note-editor-header">
        <input
          type="text"
          className="note-editor-title"
          value={title}
          onChange={(e) => handleTitleChange(e.target.value)}
          placeholder="Titulo de la nota..."
        />
        <div className="note-editor-actions">
          {saving && <span className="note-editor-saving">Guardando...</span>}
          {confirmDelete ? (
            <>
              <span className="note-editor-confirm-text">Eliminar?</span>
              <button className="note-editor-btn danger" onClick={handleDelete}>
                Si
              </button>
              <button className="note-editor-btn" onClick={() => setConfirmDelete(false)}>
                No
              </button>
            </>
          ) : (
            <button className="note-editor-btn danger" onClick={handleDelete}>
              Eliminar
            </button>
          )}
          <button className="note-editor-btn" onClick={onClose}>
            Cerrar
          </button>
        </div>
      </div>

      <Toolbar editor={editor} />
      <EditorContent editor={editor} className="note-editor-content" />
    </div>
  )
}

function Toolbar({ editor }: { editor: Editor }) {
  const btn = (label: string, action: () => void, isActive: boolean) => (
    <button
      type="button"
      className={`toolbar-btn${isActive ? ' active' : ''}`}
      onClick={action}
      onMouseDown={(e) => e.preventDefault()}
    >
      {label}
    </button>
  )

  return (
    <div className="note-toolbar">
      {btn('B', () => editor.chain().focus().toggleBold().run(), editor.isActive('bold'))}
      {btn('I', () => editor.chain().focus().toggleItalic().run(), editor.isActive('italic'))}
      {btn('S', () => editor.chain().focus().toggleStrike().run(), editor.isActive('strike'))}
      <span className="toolbar-separator" />
      {btn(
        'H1',
        () => editor.chain().focus().toggleHeading({ level: 1 }).run(),
        editor.isActive('heading', { level: 1 })
      )}
      {btn(
        'H2',
        () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
        editor.isActive('heading', { level: 2 })
      )}
      {btn(
        'H3',
        () => editor.chain().focus().toggleHeading({ level: 3 }).run(),
        editor.isActive('heading', { level: 3 })
      )}
      <span className="toolbar-separator" />
      {btn(
        'Lista',
        () => editor.chain().focus().toggleBulletList().run(),
        editor.isActive('bulletList')
      )}
      {btn(
        '1. Lista',
        () => editor.chain().focus().toggleOrderedList().run(),
        editor.isActive('orderedList')
      )}
      <span className="toolbar-separator" />
      {btn(
        'Cita',
        () => editor.chain().focus().toggleBlockquote().run(),
        editor.isActive('blockquote')
      )}
      {btn(
        'Codigo',
        () => editor.chain().focus().toggleCodeBlock().run(),
        editor.isActive('codeBlock')
      )}
      {btn('Linea', () => editor.chain().focus().setHorizontalRule().run(), false)}
    </div>
  )
}
