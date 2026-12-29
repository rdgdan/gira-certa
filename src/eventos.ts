export type Tipo = 'evento' | 'faxina'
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

export const NOME_TIPO: Record<Tipo, string> = { evento: 'Evento', faxina: 'Faxina' }
const CHAVE = 'agenda-terreiro:v1'

const texto = (v: unknown) => (typeof v === 'string' ? v : '')

/** Aceita só o que tem formato de evento; usado no armazenamento e na importação. */
export function normalizar(lista: unknown): Evento[] {
  if (!Array.isArray(lista)) return []
  return lista.flatMap((e) => {
    if (!e || !texto(e.id) || !texto(e.titulo) || !/^\d{4}-\d{2}-\d{2}$/.test(texto(e.data))) return []
    return [{
      id: e.id, titulo: e.titulo, data: e.data,
      tipo: e.tipo === 'faxina' ? 'faxina' as const : 'evento' as const,
      inicio: texto(e.inicio), fim: texto(e.fim), local: texto(e.local), obs: texto(e.obs),
      escala: Array.isArray(e.escala)
        ? e.escala.map((x: Partial<Escalado> | null) => ({ funcao: texto(x?.funcao), pessoa: texto(x?.pessoa) }))
        : [],
      atualizadoEm: Number(e.atualizadoEm) || 0,
    }]
  })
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

export function carregar(): Evento[] {
  try {
    return ordenar(normalizar(JSON.parse(localStorage.getItem(CHAVE) ?? '[]')))
  } catch {
    return []
  }
}
export const salvar = (l: Evento[]) => localStorage.setItem(CHAVE, JSON.stringify(l))

const dois = (n: number) => String(n).padStart(2, '0')
export const iso = (d: Date) => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`
export const deIso = (s: string) => new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10))

/** Células do mês começando no domingo; null = vazio. */
export function diasDoMes(ano: number, mes: number): (string | null)[] {
  const vazios = new Date(ano, mes, 1).getDay()
  const total = new Date(ano, mes + 1, 0).getDate()
  return [
    ...Array<null>(vazios).fill(null),
    ...Array.from({ length: total }, (_, i) => iso(new Date(ano, mes, i + 1))),
  ]
}

export const horario = (e: Evento) => [e.inicio, e.fim].filter(Boolean).join(' às ')
export const dataLonga = (s: string) =>
  deIso(s).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
export const nomeMes = (ano: number, mes: number) =>
  new Date(ano, mes, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
