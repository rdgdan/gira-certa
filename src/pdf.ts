import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import { Evento, NOME_TIPO, dataLonga, horario } from './eventos'

export function gerarPdf(titulo: string, eventos: Evento[]): Blob {
  const doc = new jsPDF()
  doc.setFontSize(18).setTextColor(31, 78, 121).text('Agenda do Terreiro', 14, 18)
  doc.setFontSize(12).setTextColor(90).text(titulo, 14, 25)
  autoTable(doc, {
    startY: 31,
    head: [['Data', 'Horário', 'Atividade', 'Escala']],
    body: eventos.map((e) => [
      dataLonga(e.data),
      horario(e),
      [`${NOME_TIPO[e.tipo]}: ${e.titulo}`, e.local, e.obs].filter(Boolean).join('\n'),
      e.escala.map((x) => [x.funcao, x.pessoa].filter(Boolean).join(': ')).join('\n'),
    ]),
    styles: { fontSize: 10, cellPadding: 3, valign: 'top', overflow: 'linebreak' },
    headStyles: { fillColor: [31, 78, 121] },
    columnStyles: { 0: { cellWidth: 36 }, 1: { cellWidth: 24 }, 3: { cellWidth: 55 } },
  })
  return doc.output('blob')
}

export function baixar(blob: Blob, nome: string) {
  const url = URL.createObjectURL(blob)
  const a = Object.assign(document.createElement('a'), { href: url, download: nome })
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

/** Abre o compartilhamento do aparelho (WhatsApp etc.); sem suporte, baixa o arquivo. */
export async function compartilhar(blob: Blob, nome: string) {
  const arquivo = new File([blob], nome, { type: blob.type })
  if (!navigator.canShare?.({ files: [arquivo] })) return baixar(blob, nome)
  try {
    await navigator.share({ files: [arquivo] })
  } catch (e) {
    if ((e as Error).name !== 'AbortError') baixar(blob, nome)
  }
}
