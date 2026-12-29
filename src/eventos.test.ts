import { describe, expect, it } from 'vitest'
import { criarCargo, excluirCargo, listaCargos, renomearCargo, alternarNome, backupAtrasado, comCargo, haQuanto, habituais, juntarCargos, rodizio, diasDoMes, equipe, escalasDe, lerDados, mesclar, normalizar, repetir, seguintes, ultimaEscala } from './eventos'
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
  it('mostra quem tem o cargo e lê os cargos do armazenamento', () => {
    const d = lerDados({ pessoas: ['Ana', 'Bia'], cargos: { ana: ['Cambono', 7], bia: ['Ogã'], x: 'errado' } })
    expect(comCargo('cambono ', d)).toEqual(['Ana'])
    expect(d.cargos).toEqual({ ana: ['Cambono'], bia: ['Ogã'] })
    expect(juntarCargos(d.cargos, { ana: ['cambono', 'Ogã'] }).ana).toEqual(['Cambono', 'Ogã'])
    expect(alternarNome('Ana e Bia', 'ana')).toBe('Bia')
    expect(alternarNome('Bia', 'Ana')).toBe('Bia, Ana')
  })
  it('põe na frente quem está há mais tempo sem fazer', () => {
    const de = (id: string, data: string, funcao: string, pessoa: string, tipo = gira.tipo) => ({ ...gira, id, data, tipo, escala: [{ funcao, pessoa }] })
    const l = [de('a', '2026-12-05', 'Cambono', 'Ana'), de('b', '2026-12-26', 'Cambono', 'Bia'), de('c', '2027-02-01', 'Cambono', 'Ana'), de('d', '2027-01-02', 'Cozinha', 'Caio', 'faxina')]
    expect(rodizio(['Bia', 'Ana', 'Caio'], l, gira, 'Cambono').map((x) => x.nome)).toEqual(['Caio', 'Ana', 'Bia'])
    expect(rodizio(['Caio', 'Ana'], l, { ...gira, tipo: 'faxina' }, 'Banheiros')).toEqual([{ nome: 'Ana', ultima: '' }, { nome: 'Caio', ultima: '2027-01-02' }])
    expect([haQuanto('', '2027-01-09'), haQuanto('2027-01-02', '2027-01-09'), haQuanto('2026-12-05', '2027-01-09')]).toEqual(['nunca fez', 'há 7 dias', 'há 5 semanas'])
  })
  it('repete horário e local e cobra o backup depois de um mês', () => {
    const l = [{ ...gira, inicio: '19:00', fim: '22:00', local: 'Salão' }]
    expect(habituais('gira', l)).toEqual({ inicio: '19:00', fim: '22:00', local: 'Salão' })
    expect(habituais('festa', l)).toEqual({ inicio: '', fim: '', local: '' })
    const agora = Date.parse('2027-03-01')
    expect(backupAtrasado(null, [], agora)).toBe(false)
    expect(backupAtrasado(null, [{ ...gira, atualizadoEm: Date.parse('2027-01-01') }], agora)).toBe(true)
    expect(backupAtrasado('2027-02-20T00:00:00Z', [gira], agora)).toBe(false)
  })
  it('cria, renomeia e exclui cargos, levando pessoas e escalas junto', () => {
    const d = lerDados({ pessoas: ['Ana'], cargos: { ana: ['Cambono'] }, eventos: [{ ...base, escala: [{ funcao: 'Cambono', pessoa: 'Ana' }] }] })
    expect(listaCargos(d)).toContain('Ogã')
    const r = renomearCargo(criarCargo(d, 'Ekedi'), 'cambono', 'Cambone', 5)
    expect(r.cargos?.ana).toEqual(['Cambone'])
    expect(r.eventos[0]).toMatchObject({ atualizadoEm: 5, escala: [{ funcao: 'Cambone', pessoa: 'Ana' }] })
    const x = excluirCargo(r, 'Cambone')
    expect(listaCargos(x)).toContain('Ekedi')
    expect(listaCargos(x)).not.toContain('Cambone')
    expect(x.cargos?.ana).toEqual([])
    expect(x.eventos[0].escala[0].funcao).toBe('Cambone')
    expect(lerDados(JSON.parse(JSON.stringify(x))).cargosDaCasa).toEqual(x.cargosDaCasa)
  })
  it('gera calendário que passa da meia-noite', () => {
    const s = ics({ ...gira, inicio: '23:00', fim: '01:00' })
    expect(s).toContain('DTSTART:20270109T230000')
    expect(s).toContain('DTEND:20270110T010000')
  })
})
