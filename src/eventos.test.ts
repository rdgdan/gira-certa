import { describe, expect, it } from 'vitest'
import { diasDoMes, equipe, escalasDe, lerDados, mesclar, normalizar, repetir, seguintes, ultimaEscala } from './eventos'
import { ics, nomePdf } from './exportar'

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
  it('reaproveita a escala anterior mais recente do mesmo tipo', () => {
    const de = (id: string, data: string, pessoa: string, tipo = gira.tipo) =>
      ({ ...gira, id, data, tipo, escala: [{ funcao: 'Curimba', pessoa }] })
    const l = [de('a', '2026-12-01', 'Ana'), de('b', '2026-12-20', 'Bia'), de('c', '2027-02-01', 'Caio'), de('d', '2027-01-02', 'Duda', 'faxina')]
    expect(ultimaEscala(gira, l)).toEqual([{ funcao: 'Curimba', pessoa: 'Bia' }])
    expect(ultimaEscala(gira, [])).toEqual([])
  })
  it('nomeia o PDF com o evento e a data, sem caracteres proibidos', () => {
    expect(nomePdf('Festa de Iemanjá', '31-12-2026')).toBe('Festa de Iemanjá - 31-12-2026.pdf')
    expect(nomePdf(' Gira: Exu/Pombagira? ', '09-01-2027')).toBe('Gira Exu Pombagira - 09-01-2027.pdf')
  })
  it('lista só o que vem depois, em ordem, e guarda o recado', () => {
    const de = (id: string, data: string) => ({ ...gira, id, data })
    const l = [de('c', '2027-02-01'), de('a', '2026-12-01'), gira, de('b', '2027-01-20')]
    expect(seguintes(gira, l).map((e) => e.id)).toEqual(['b', 'c'])
    expect(lerDados({ recado: 'Chegar cedo', eventos: [] }).recado).toBe('Chegar cedo')
  })
  it('gera calendário que passa da meia-noite', () => {
    const s = ics({ ...gira, inicio: '23:00', fim: '01:00' })
    expect(s).toContain('DTSTART:20270109T230000')
    expect(s).toContain('DTEND:20270110T010000')
  })
})
