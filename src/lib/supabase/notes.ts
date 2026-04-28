import { supabase } from './client'
import type { Note, NoteInsert, NoteUpdate } from '@/types'
import type { JSONContent } from '@tiptap/react'
import type { Json } from './json'

export async function fetchNotes(): Promise<Note[]> {
  const { data, error } = await supabase
    .from('notes')
    .select('*')
    .order('position', { ascending: true })

  if (error) throw error
  return (data as Note[]) ?? []
}

export async function createNote(userId: string, input: NoteInsert): Promise<Note> {
  // Calcular posición: max(position) + 1
  const { data: maxRow } = await supabase
    .from('notes')
    .select('position')
    .eq('user_id', userId)
    .order('position', { ascending: false })
    .limit(1)
    .single()

  const nextPosition = maxRow ? maxRow.position + 1 : 0

  const { data, error } = await supabase
    .from('notes')
    .insert({
      user_id: userId,
      title: input.title,
      content: input.content as unknown as Json,
      position: nextPosition,
    })
    .select()
    .single()

  if (error) throw error
  return data as Note
}

export async function updateNote(id: string, updates: NoteUpdate): Promise<Note> {
  const payload: { updated_at: string; title?: string; content?: Json } = {
    updated_at: new Date().toISOString(),
  }
  if (updates.title !== undefined) payload.title = updates.title
  if (updates.content !== undefined) payload.content = updates.content as unknown as Json

  const { data, error } = await supabase
    .from('notes')
    .update(payload)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data as Note
}

export async function updateNotePositions(
  updates: Array<{ id: string; position: number }>
): Promise<void> {
  const promises = updates.map(({ id, position }) =>
    supabase.from('notes').update({ position }).eq('id', id)
  )
  const results = await Promise.all(promises)
  const firstError = results.find((r) => r.error)
  if (firstError?.error) throw firstError.error
}

export async function deleteNote(id: string): Promise<void> {
  const { error } = await supabase.from('notes').delete().eq('id', id)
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
