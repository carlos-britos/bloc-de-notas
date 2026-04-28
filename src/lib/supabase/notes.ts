import { supabase } from './client'
import type { Note, NoteInsert, NoteUpdate } from '@/types'
import type { JSONContent } from '@tiptap/react'
import type { Json } from './json'

export async function fetchNotes(userId: string): Promise<Note[]> {
  const { data, error } = await supabase
    .from('notes')
    .select('*')
    .eq('user_id', userId)
    .order('position', { ascending: true })

  if (error) throw error
  return (data as Note[]) ?? []
}

export async function createNote(userId: string, input: NoteInsert): Promise<Note> {
  const { data, error } = await supabase.rpc('create_note_with_position', {
    p_user_id: userId,
    p_title: input.title,
    p_content: input.content as unknown as Json,
  })

  if (error) throw error
  return data as Note
}

export async function updateNote(id: string, userId: string, updates: NoteUpdate): Promise<Note> {
  const payload: { updated_at: string; title?: string; content?: Json } = {
    updated_at: new Date().toISOString(),
  }
  if (updates.title !== undefined) payload.title = updates.title
  if (updates.content !== undefined) payload.content = updates.content as unknown as Json

  const { data, error } = await supabase
    .from('notes')
    .update(payload)
    .eq('id', id)
    .eq('user_id', userId)
    .select()
    .single()

  if (error) throw error
  return data as Note
}

export async function updateNotePositions(
  userId: string,
  updates: Array<{ id: string; position: number }>
): Promise<void> {
  const promises = updates.map(({ id, position }) =>
    supabase.from('notes').update({ position }).eq('id', id).eq('user_id', userId)
  )
  const results = await Promise.all(promises)
  const firstError = results.find((r) => r.error)
  if (firstError?.error) throw firstError.error
}

export async function deleteNote(id: string, userId: string): Promise<void> {
  const { error } = await supabase.from('notes').delete().eq('id', id).eq('user_id', userId)
  if (error) throw error
}

/**
 * Extrae texto plano de un JSONContent de Tiptap.
 * Recorre recursivamente los nodos de tipo "text".
 */
export function extractPlainText(content: JSONContent): string {
  if (!content) return ''

  let text = ''
  if (content.type === 'text' && content.text) {
    text += content.text
  }
  if (content.content) {
    for (const child of content.content) {
      text += extractPlainText(child)
      // Separar bloques con espacio
      if (child.type && child.type !== 'text') {
        text += ' '
      }
    }
  }
  return text
}
