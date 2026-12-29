import { describe, expect, it } from 'vitest'
import { diasDoMes, equipe, escalasDe, lerDados, mesclar, normalizar, repetir } from './eventos'
import { ics } from './exportar'

const base = { id: '1', titulo: 'Gira', data: '2027-01-09' }
const [gira] = normalizar([base])

describe('eventos', () => {
  it('descarta registros inválidos e converte o tipo antigo', () => {
    expect(normalizar([null, {}, { ...base, data: 'x' }, base])).toHaveLength(1)
    expect(normalizar([{ ...base, tipo: 'evento' }])[0].tipo).toBe('gira')
    expect(lerDados([base]).eventos).toHaveLength(1)
  })
  it('na importação vale a edição mais recente, sem duplicar', () => {
    const velho = { ...gira, atualizadoEm: 1 }
    const novo = { ...gira, titulo: 'Festa', atualizadoEm: 2 }
    expect(mesclar([velho], [novo])).toEqual([novo])
    expect(mesclar([novo], [velho])).toEqual([novo])
  })
  it('monta o mês a partir do domingo', () => {
    const d = diasDoMes(2027, 0) // 1/1/2027 é sexta
    expect(d.indexOf('2027-01-01')).toBe(5)
    expect(d.at(-1)).toBe('2027-01-31')
  })
  it('repete virando o mês, com ids diferentes', () => {
    let n = 1
    const l = repetir({ ...gira, data: '2027-01-30' }, 7, 3, () => String(++n))
    expect(l.map((e) => e.data)).toEqual(['2027-01-30', '2027-02-06', '2027-02-13'])
    expect(new Set(l.map((e) => e.id)).size).toBe(3)
  })
  it('separa nomes e conta as escalas de cada um', () => {
    const e = { ...gira, escala: [{ funcao: 'Curimba', pessoa: 'Ana, Bia e Caio' }] }
    expect(equipe({ casa: '', pessoas: ['ana'], eventos: [e] })).toEqual(['ana', 'Bia', 'Caio'])
    expect(escalasDe('Bia', [e])[0].funcoes).toEqual(['Curimba'])
  })
  it('gera calendário que passa da meia-noite', () => {
    const s = ics({ ...gira, inicio: '23:00', fim: '01:00' })
    expect(s).toContain('DTSTART:20270109T230000')
    expect(s).toContain('DTEND:20270110T010000')
  })
})
