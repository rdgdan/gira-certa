import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import { Evento, TIPOS, dataLonga, horario } from './eventos'

const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export function gerarPdf(casa: string, titulo: string, eventos: Evento[]): Blob {
  const doc = new jsPDF()
  const largura = doc.internal.pageSize.getWidth()
  const altura = doc.internal.pageSize.getHeight()
  doc.setFillColor(22, 48, 79).rect(0, 0, largura, 34, 'F')
  doc.setFillColor(217, 180, 91).rect(0, 34, largura, 1.6, 'F')
  doc.setFont('times', 'bold').setFontSize(20).setTextColor(255).text(casa, largura / 2, 16, { align: 'center' })
  doc.setFont('helvetica', 'normal').setFontSize(12).setTextColor(217, 180, 91).text(maiuscula(titulo), largura / 2, 25, { align: 'center' })
  autoTable(doc, {
    startY: 43,
    margin: { bottom: 18 },
    rowPageBreak: 'avoid',
    head: [['Data', 'Atividade', 'Escala']],
    body: eventos.map((e) => [
      [maiuscula(dataLonga(e.data)), horario(e)].filter(Boolean).join('\n'),
      [`${TIPOS[e.tipo].nome.toUpperCase()}\n${e.titulo}`, e.local, e.obs].filter(Boolean).join('\n'),
      e.escala.map((x) => [x.funcao, x.pessoa].filter(Boolean).join(': ')).join('\n'),
    ]),
    theme: 'grid',
    styles: { fontSize: 10, cellPadding: 3.5, valign: 'top', lineColor: [225, 220, 208], textColor: [35, 42, 49] },
    headStyles: { fillColor: [22, 48, 79], textColor: 255 },
    alternateRowStyles: { fillColor: [250, 248, 243] },
    columnStyles: { 0: { cellWidth: 42, fontStyle: 'bold' }, 2: { cellWidth: 68 } },
    // faixa com a cor do tipo à esquerda de cada linha
    didDrawCell: ({ section, column, row, cell }) => {
      if (section !== 'body' || column.index !== 0) return
      doc.setFillColor(...TIPOS[eventos[row.index].tipo].rgb).rect(cell.x, cell.y, 1.6, cell.height, 'F')
    },
  })
  const paginas = doc.getNumberOfPages()
  for (let p = 1; p <= paginas; p++) {
    doc.setPage(p).setFontSize(8).setTextColor(140)
      .text(`Gerado em ${new Date().toLocaleDateString('pt-BR')} · Página ${p} de ${paginas}`, largura / 2, altura - 8, { align: 'center' })
  }
  return doc.output('blob')
}
