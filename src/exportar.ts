import { Dados, Evento, TIPOS, dataLonga, horario, iso, marcarBackup, somarDias } from './eventos'

export function mensagem(titulo: string, eventos: Evento[]): string {
  return [`*${titulo}*`, ...eventos.map((e) => [
    `\n📅 *${dataLonga(e.data)}*${horario(e) && ` · ${horario(e)}`}`,
    `${TIPOS[e.tipo].nome}: ${e.titulo}`,
    e.local && `📍 ${e.local}`,
    ...e.escala.map((x) => `• ${[x.funcao, x.pessoa].filter(Boolean).join(': ')}`),
    e.obs && `_${e.obs}_`,
  ].filter(Boolean).join('\n'))].join('\n')
}

const escapar = (s: string) => s.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n')
const compacto = (data: string, hora?: string) =>
  data.replaceAll('-', '') + (hora ? `T${hora.replace(':', '')}00` : '')

/** Arquivo de calendário: o app de agenda do celular passa a lembrar na véspera. */
export function ics(e: Evento): string {
  let datas: string[]
  if (e.inicio) {
    const fim = e.fim || `${String((+e.inicio.slice(0, 2) + 2) % 24).padStart(2, '0')}${e.inicio.slice(2)}`
    const diaFim = fim <= e.inicio ? somarDias(e.data, 1) : e.data
    datas = [`DTSTART:${compacto(e.data, e.inicio)}`, `DTEND:${compacto(diaFim, fim)}`]
  } else {
    datas = [`DTSTART;VALUE=DATE:${compacto(e.data)}`, `DTEND;VALUE=DATE:${compacto(somarDias(e.data, 1))}`]
  }
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//agenda-terreiro//PT', 'BEGIN:VEVENT',
    `UID:${e.id}@agenda-terreiro`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d{3}/g, '')}`,
    ...datas,
    `SUMMARY:${escapar(e.titulo)}`,
    `LOCATION:${escapar(e.local)}`,
    `DESCRIPTION:${escapar(mensagem(e.titulo, [e]))}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escapar(e.titulo)}`, 'TRIGGER:-P1D', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n')
}

/** Nome do PDF, sem os caracteres que o celular ou o Windows recusam em arquivos. */
export const nomePdf = (titulo: string, quando: string) =>
  `${titulo.replace(/[\\/:*?"<>|\s]+/g, ' ').trim().slice(0, 80)} - ${quando}.pdf`

export function baixar(blob: Blob, nome: string) {
  const url = URL.createObjectURL(blob)
  Object.assign(document.createElement('a'), { href: url, download: nome }).click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export function salvarBackup(dados: Dados) {
  baixar(new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json' }), `gira-certa-${iso(new Date())}.json`)
  marcarBackup()
}

/** Abre o compartilhamento do aparelho. Sem suporte, baixa o arquivo e devolve false. */
export async function compartilharArquivo(blob: Blob, nome: string): Promise<boolean> {
  const arquivo = new File([blob], nome, { type: blob.type })
  if (navigator.canShare?.({ files: [arquivo] })) {
    try {
      await navigator.share({ files: [arquivo] })
      return true
    } catch (e) {
      if ((e as Error).name === 'AbortError') return true // a pessoa fechou a janela
    }
  }
  baixar(blob, nome)
  return false
}

/** Manda o texto para o WhatsApp; sem compartilhamento, copia. Devolve o aviso a mostrar. */
export async function compartilharTexto(texto: string): Promise<string> {
  if (navigator.share) {
    try {
      await navigator.share({ text: texto })
      return ''
    } catch (e) {
      if ((e as Error).name === 'AbortError') return ''
    }
  }
  try {
    await navigator.clipboard.writeText(texto)
    return 'Mensagem copiada. Cole no WhatsApp.'
  } catch {
    return 'Este navegador não permitiu compartilhar.'
  }
}
