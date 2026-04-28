import type { JSONContent } from '@tiptap/react'

export interface Note {
  id: string
  user_id: string
  title: string
  content: JSONContent
  position: number
  created_at: string
  updated_at: string
}

export type NoteInsert = Pick<Note, 'title' | 'content'>
export type NoteUpdate = Partial<Pick<Note, 'title' | 'content'>>
