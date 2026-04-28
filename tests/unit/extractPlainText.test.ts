import { describe, it, expect } from 'vitest'
import { extractPlainText } from '@/lib/supabase/notes'

describe('extractPlainText', () => {
  it('retorna string vacio para contenido vacio', () => {
    expect(extractPlainText({ type: 'doc', content: [] })).toBe('')
  })

  it('extrae texto de un parrafo simple', () => {
    const content = {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [{ type: 'text', text: 'Hola mundo' }],
        },
      ],
    }
    expect(extractPlainText(content).trim()).toBe('Hola mundo')
  })

  it('extrae texto de multiples parrafos', () => {
    const content = {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [{ type: 'text', text: 'Primer parrafo' }],
        },
        {
          type: 'paragraph',
          content: [{ type: 'text', text: 'Segundo parrafo' }],
        },
      ],
    }
    const result = extractPlainText(content)
    expect(result).toContain('Primer parrafo')
    expect(result).toContain('Segundo parrafo')
  })

  it('extrae texto de nodos anidados (listas)', () => {
    const content = {
      type: 'doc',
      content: [
        {
          type: 'bulletList',
          content: [
            {
              type: 'listItem',
              content: [
                {
                  type: 'paragraph',
                  content: [{ type: 'text', text: 'Item uno' }],
                },
              ],
            },
            {
              type: 'listItem',
              content: [
                {
                  type: 'paragraph',
                  content: [{ type: 'text', text: 'Item dos' }],
                },
              ],
            },
          ],
        },
      ],
    }
    const result = extractPlainText(content)
    expect(result).toContain('Item uno')
    expect(result).toContain('Item dos')
  })

  it('maneja contenido null/undefined gracefully', () => {
    // @ts-expect-error testing null input
    expect(extractPlainText(null)).toBe('')
    // @ts-expect-error testing undefined input
    expect(extractPlainText(undefined)).toBe('')
  })
})
