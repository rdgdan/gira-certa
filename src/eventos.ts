export type Tipo = 'gira' | 'festa' | 'estudo' | 'faxina'
export interface Escalado { funcao: string; pessoa: string }
export interface Evento {
  id: string
  tipo: Tipo
  titulo: string
  data: string // AAAA-MM-DD (data local, sem fuso)
  inicio: string // HH:MM ou ''
  fim: string
  local: string
  obs: string
  escala: Escalado[]
  atualizadoEm: number
}
export interface Dados {
  casa: string
  recado?: string
  cargos?: Record<string, string[]> // nome da pessoa em minúsculas -> cargos dados na casa
  cargosDaCasa?: string[] // lista editada na aba Cargos; sem ela valem os iniciais
  pessoas: string[]
  eventos: Evento[]
}

export const TIPOS: Record<Tipo, { nome: string; cor: string; rgb: [number, number, number]; titulo: string; funcoes: string[] }> = {
  gira: { nome: 'Gira', cor: '#b7832f', rgb: [183, 131, 47], titulo: 'Gira de Caboclo', funcoes: ['Abertura', 'Curimba', 'Cambono', 'Porteira', 'Defumação', 'Recepção'] },
  festa: { nome: 'Festa', cor: '#a63d63', rgb: [166, 61, 99], titulo: 'Festa de Iemanjá', funcoes: ['Decoração', 'Comidas', 'Bebidas', 'Curimba', 'Recepção', 'Limpeza'] },
  estudo: { nome: 'Estudo', cor: '#4a5fb5', rgb: [74, 95, 181], titulo: 'Desenvolvimento', funcoes: ['Condução', 'Material', 'Café'] },
  faxina: { nome: 'Faxina', cor: '#2f7d5b', rgb: [47, 125, 91], titulo: 'Faxina do salão', funcoes: ['Salão', 'Banheiros', 'Cozinha', 'Área externa', 'Congá', 'Roupas e toalhas'] },
}
export const LISTA_TIPOS = Object.keys(TIPOS) as Tipo[]
export const CARGOS_INICIAIS = [...TIPOS.gira.funcoes, 'Pai Pequeno', 'Mãe Pequena', 'Ogã']

const CHAVE = 'agenda-terreiro:v1'
const texto = (v: unknown) => (typeof v === 'string' ? v : '')
const lerTipo = (v: unknown): Tipo => (LISTA_TIPOS.includes(v as Tipo) ? (v as Tipo) : 'gira')

/** Aceita só o que tem formato de evento; usado no armazenamento e na importação. */
export function normalizar(lista: unknown): Evento[] {
  if (!Array.isArray(lista)) return []
  return lista.flatMap((e) => {
    if (!e || !texto(e.id) || !texto(e.titulo) || !/^\d{4}-\d{2}-\d{2}$/.test(texto(e.data))) return []
    return [{
      id: e.id, titulo: e.titulo, data: e.data, tipo: lerTipo(e.tipo),
      inicio: texto(e.inicio), fim: texto(e.fim), local: texto(e.local), obs: texto(e.obs),
      escala: Array.isArray(e.escala)
        ? e.escala.map((x: Partial<Escalado> | null) => ({ funcao: texto(x?.funcao), pessoa: texto(x?.pessoa) }))
        : [],
      atualizadoEm: Number(e.atualizadoEm) || 0,
    }]
  })
}

const lerCargos = (v: unknown): Record<string, string[]> =>
  Object.fromEntries(Object.entries(v && typeof v === 'object' && !Array.isArray(v) ? v : {})
    .flatMap(([nome, l]) => (Array.isArray(l) ? [[nome, l.filter((c): c is string => typeof c === 'string')]] : [])))

/** Aceita o formato atual e o backup antigo (só a lista de eventos). */
export function lerDados(bruto: unknown): Dados {
  const d = (Array.isArray(bruto) ? { eventos: bruto } : bruto ?? {}) as Record<string, unknown>
  return {
    casa: texto(d.casa),
    recado: texto(d.recado),
    cargos: lerCargos(d.cargos),
    cargosDaCasa: Array.isArray(d.cargosDaCasa) ? unicos(d.cargosDaCasa.filter((c): c is string => typeof c === 'string')) : undefined,
    pessoas: Array.isArray(d.pessoas) ? d.pessoas.filter((p): p is string => typeof p === 'string') : [],
    eventos: ordenar(normalizar(d.eventos)),
  }
}

export const ordenar = (l: Evento[]) =>
  [...l].sort((a, b) => (a.data + a.inicio).localeCompare(b.data + b.inicio))

/** Junta duas listas; no mesmo id vale a versão editada por último. */
export function mesclar(atual: Evento[], novos: Evento[]): Evento[] {
  const mapa = new Map(atual.map((e) => [e.id, e]))
  for (const n of novos) {
    const a = mapa.get(n.id)
    if (!a || n.atualizadoEm > a.atualizadoEm) mapa.set(n.id, n)
  }
  return ordenar([...mapa.values()])
}

export function carregar(): Dados {
  try {
    return lerDados(JSON.parse(localStorage.getItem(CHAVE) ?? '{}'))
  } catch {
    return lerDados({})
  }
}
export const salvar = (d: Dados) => localStorage.setItem(CHAVE, JSON.stringify(d))

const dois = (n: number) => String(n).padStart(2, '0')
export const iso = (d: Date) => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`
export const deIso = (s: string) => new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10))
export const somarDias = (s: string, n: number) => {
  const d = deIso(s)
  d.setDate(d.getDate() + n)
  return iso(d)
}

/** Cria as ocorrências de um evento repetido; cada uma é editável separadamente. */
export function repetir(e: Evento, intervaloDias: number, vezes: number, novoId: () => string): Evento[] {
  if (!intervaloDias) return [e]
  return Array.from({ length: vezes }, (_, i) =>
    i === 0 ? e : { ...e, id: novoId(), data: somarDias(e.data, i * intervaloDias), escala: e.escala.map((x) => ({ ...x })) })
}

export const nomesDe = (campo: string) => campo.split(/,| e /).map((n) => n.trim()).filter(Boolean)

/** Todas as pessoas (cadastradas ou citadas em escalas), em ordem alfabética. */
export function equipe(d: Dados): string[] {
  const mapa = new Map<string, string>()
  for (const n of [...d.pessoas, ...d.eventos.flatMap((e) => e.escala.flatMap((x) => nomesDe(x.pessoa)))])
    if (!mapa.has(n.toLowerCase())) mapa.set(n.toLowerCase(), n)
  return [...mapa.values()].sort((a, b) => a.localeCompare(b, 'pt-BR'))
}

const igual = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

/** Junta listas de cargos sem repetir, ignorando maiúsculas. */
export function unicos(lista: string[]): string[] {
  const mapa = new Map<string, string>()
  for (const c of lista) if (c.trim() && !mapa.has(c.trim().toLowerCase())) mapa.set(c.trim().toLowerCase(), c.trim())
  return [...mapa.values()]
}
export const cargosDe = (nome: string, d: Dados) => d.cargos?.[nome.toLowerCase()] ?? []
export const listaCargos = (d: Dados) =>
  unicos([...(d.cargosDaCasa ?? CARGOS_INICIAIS), ...Object.values(d.cargos ?? {}).flat()]).sort((a, b) => a.localeCompare(b, 'pt-BR'))
export const comCargo = (cargo: string, d: Dados) => equipe(d).filter((p) => cargosDe(p, d).some((c) => igual(c, cargo)))

/** Junta os cargos de dois cadastros, pessoa por pessoa (usado na importação). */
export const juntarCargos = (a: Record<string, string[]> = {}, b: Record<string, string[]> = {}) =>
  Object.fromEntries(Object.keys({ ...a, ...b }).map((n) => [n, unicos([...(a[n] ?? []), ...(b[n] ?? [])])]))

export const criarCargo = (d: Dados, nome: string): Dados => ({ ...d, cargosDaCasa: unicos([...listaCargos(d), nome]) })

export function definirCargos(d: Dados, pessoa: string, lista: string[]): Dados {
  const meus = unicos(lista)
  return { ...d, cargosDaCasa: unicos([...listaCargos(d), ...meus]), cargos: { ...d.cargos, [pessoa.toLowerCase()]: meus } }
}

const mudarCargos = (d: Dados, mudar: (lista: string[]) => string[]): Dados => ({
  ...d,
  cargosDaCasa: unicos(mudar(listaCargos(d))),
  cargos: Object.fromEntries(Object.entries(d.cargos ?? {}).map(([pessoa, l]) => [pessoa, unicos(mudar(l))])),
})

/** Troca o nome na lista, nas pessoas e nas escalas, para o rodízio não perder o histórico. */
export function renomearCargo(d: Dados, de: string, para: string, agora: number): Dados {
  if (!para.trim()) return d
  const troca = (c: string) => (igual(c, de) ? para.trim() : c)
  return {
    ...mudarCargos(d, (l) => l.map(troca)),
    eventos: d.eventos.map((e) => (e.escala.some((x) => igual(x.funcao, de))
      ? { ...e, atualizadoEm: agora, escala: e.escala.map((x) => ({ ...x, funcao: troca(x.funcao) })) }
      : e)),
  }
}

/** Sai da lista e das pessoas; as escalas já feitas continuam como estão. */
export const excluirCargo = (d: Dados, nome: string) => mudarCargos(d, (l) => l.filter((c) => !igual(c, nome)))

/** Põe ou tira um nome do campo "Quem". */
export function alternarNome(campo: string, nome: string) {
  const nomes = nomesDe(campo)
  return (nomes.some((n) => igual(n, nome)) ? nomes.filter((n) => !igual(n, nome)) : [...nomes, nome]).join(', ')
}

/**
 * Data da última vez, antes desta atividade, em que a pessoa fez a função ('' = nunca).
 * Na faxina vale qualquer função de faxina; sem função informada, qualquer escala.
 */
export function ultimaVez(nome: string, eventos: Evento[], atual: Pick<Evento, 'id' | 'data' | 'tipo'>, funcao: string): string {
  const faxina = atual.tipo === 'faxina'
  return eventos
    .filter((e) => e.id !== atual.id && e.data <= atual.data && (!faxina || e.tipo === 'faxina'))
    .filter((e) => e.escala.some((x) => (faxina || !funcao.trim() || igual(x.funcao, funcao)) && nomesDe(x.pessoa).some((n) => igual(n, nome))))
    .reduce((maior, e) => (e.data > maior ? e.data : maior), '')
}

/** Quem está há mais tempo sem fazer vem primeiro. */
export const rodizio = (nomes: string[], eventos: Evento[], atual: Evento, funcao: string) =>
  nomes.map((nome) => ({ nome, ultima: ultimaVez(nome, eventos, atual, funcao) }))
    .sort((a, b) => a.ultima.localeCompare(b.ultima) || a.nome.localeCompare(b.nome, 'pt-BR'))

export function haQuanto(ultima: string, ate: string) {
  if (!ultima) return 'nunca fez'
  const dias = Math.round((deIso(ate).getTime() - deIso(ultima).getTime()) / 86_400_000)
  return dias === 0 ? 'no mesmo dia' : dias === 1 ? 'há 1 dia' : dias < 14 ? `há ${dias} dias` : `há ${Math.floor(dias / 7)} semanas`
}

/** Horário e local da última atividade do mesmo tipo, para já vir preenchido. */
export function habituais(tipo: Tipo, eventos: Evento[]) {
  const ultimo = ordenar(eventos).filter((e) => e.tipo === tipo).at(-1)
  return { inicio: ultimo?.inicio ?? '', fim: ultimo?.fim ?? '', local: ultimo?.local ?? '' }
}

const CHAVE_BACKUP = 'agenda-terreiro:backup'
export const ultimoBackup = () => { try { return localStorage.getItem(CHAVE_BACKUP) } catch { return null } }
export const marcarBackup = () => { try { localStorage.setItem(CHAVE_BACKUP, new Date().toISOString()) } catch { /* sem armazenamento */ } }

/** Passou um mês sem salvar? Se nunca salvou, conta desde o cadastro mais antigo. */
export function backupAtrasado(ultimo: string | null, eventos: Evento[], agora: number) {
  if (!eventos.length) return false
  const desde = ultimo ? Date.parse(ultimo) : Math.min(...eventos.map((e) => e.atualizadoEm || agora))
  return agora - desde > 30 * 86_400_000
}

/** Em quais atividades a pessoa está escalada. */
export const escalasDe = (nome: string, eventos: Evento[]) =>
  eventos.flatMap((e) => {
    const funcoes = e.escala
      .filter((x) => nomesDe(x.pessoa).some((n) => n.toLowerCase() === nome.toLowerCase()))
      .map((x) => x.funcao)
    return funcoes.length ? [{ evento: e, funcoes: funcoes.filter(Boolean) }] : []
  })

/** Células do mês começando no domingo; null = vazio. */
export function diasDoMes(ano: number, mes: number): (string | null)[] {
  const vazios = new Date(ano, mes, 1).getDay()
  const total = new Date(ano, mes + 1, 0).getDate()
  return [
    ...Array<null>(vazios).fill(null),
    ...Array.from({ length: total }, (_, i) => iso(new Date(ano, mes, i + 1))),
  ]
}

/** Escala da atividade anterior mais recente do mesmo tipo, para reaproveitar. */
export const ultimaEscala = (e: Evento, eventos: Evento[]): Escalado[] =>
  [...ordenar(eventos)].reverse()
    .find((x) => x.id !== e.id && x.tipo === e.tipo && x.data <= e.data && x.escala.length)
    ?.escala.map((x) => ({ ...x })) ?? []

/** As atividades que vêm depois desta, para o rodapé do PDF. */
export const seguintes = (e: Evento, eventos: Evento[], quantas = 4) =>
  ordenar(eventos).filter((x) => x.id !== e.id && x.data + x.inicio >= e.data + e.inicio).slice(0, quantas)

export const horario = (e: Evento) => [e.inicio, e.fim].filter(Boolean).join(' às ')
export const dataLonga = (s: string) =>
  deIso(s).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
export const nomeMes = (ano: number, mes: number) =>
  new Date(ano, mes, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
export function quando(data: string, hoje: string) {
  const dias = Math.round((deIso(data).getTime() - deIso(hoje).getTime()) / 86_400_000)
  return dias === 0 ? 'Hoje' : dias === 1 ? 'Amanhã' : `Em ${dias} dias`
}
