import { describe, expect, it } from 'vitest'
import { diasDoMes, mesclar, normalizar } from './eventos'

const base = { id: '1', titulo: 'Gira', data: '2027-01-09' }

describe('eventos', () => {
  it('descarta registros inválidos', () => {
    expect(normalizar([null, {}, { ...base, data: 'x' }, base])).toHaveLength(1)
    expect(normalizar('lixo')).toEqual([])
  })
  it('na importação vale a edição mais recente, sem duplicar', () => {
    const [velho] = normalizar([{ ...base, atualizadoEm: 1 }])
    const novo = { ...velho, titulo: 'Festa', atualizadoEm: 2 }
    expect(mesclar([velho], [novo])).toEqual([novo])
    expect(mesclar([novo], [velho])).toEqual([novo])
  })
  it('monta o mês a partir do domingo', () => {
    const d = diasDoMes(2027, 0) // 1/1/2027 é sexta
    expect(d.indexOf('2027-01-01')).toBe(5)
    expect(d.at(-1)).toBe('2027-01-31')
  })
})
