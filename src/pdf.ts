import { jsPDF } from 'jspdf'
import autoTable, { UserOptions } from 'jspdf-autotable'
import { Escalado, Evento, LISTA_TIPOS, TIPOS, deIso, diasDoMes, equipe, escalasDe, horario, nomeMes, nomesDe } from './eventos'

type Cor = [number, number, number]
const NOITE: Cor = [22, 48, 79]
const OURO: Cor = [217, 180, 91]
const TEXTO: Cor = [35, 42, 49]
const SUAVE: Cor = [109, 118, 133]
const LINHA: Cor = [228, 222, 208]
const CREME: Cor = [249, 246, 238]
const MEL: Cor = [255, 247, 221]
const BRANCO: Cor = [255, 255, 255]
const AMBAR: Cor = [168, 110, 0]

// Medidas em milímetros (folha A4).
const MARGEM = 14
const LARGURA = 210
const UTIL = LARGURA - 2 * MARGEM
const FIM = 278 // abaixo disto fica o rodapé

const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const curta = (data: string) => data.split('-').reverse().join('/')
const diaSemana = (data: string, formato: 'long' | 'short' = 'long') =>
  maiuscula(deIso(data).toLocaleDateString('pt-BR', { weekday: formato }).replace('.', ''))
const plural = (n: number, um: string, varios = `${um}s`) => `${n} ${n === 1 ? um : varios}`

function escrever(doc: jsPDF, texto: string | string[], x: number, y: number, tamanho: number, cor: Cor,
  estilo: 'normal' | 'bold' | 'italic' = 'normal', align: 'left' | 'center' | 'right' = 'left', fonte = 'helvetica') {
  doc.setFont(fonte, estilo).setFontSize(tamanho).setTextColor(...cor).text(texto, x, y, { align })
}

/** Quebra o texto na largura dada, medindo com o mesmo tamanho e estilo em que será escrito. */
function quebrar(doc: jsPDF, texto: string, largura: number, tamanho: number, estilo = 'normal', fonte = 'helvetica'): string[] {
  doc.setFont(fonte, estilo).setFontSize(tamanho)
  return doc.splitTextToSize(texto, largura)
}

/** Passa para outra folha quando o próximo bloco não cabe. */
function caber(doc: jsPDF, y: number, altura: number) {
  if (y + altura <= FIM) return y
  doc.addPage()
  return MARGEM + 4
}

/** O mesmo desenho do ícone do aplicativo: roda de contas com uma vela. */
function logo(doc: jsPDF, cx: number, cy: number, tamanho: number) {
  const s = tamanho / 382
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8
    doc.setFillColor(...(i % 2 ? BRANCO : OURO)).circle(cx + 165 * s * Math.sin(a), cy - 165 * s * Math.cos(a), 27 * s, 'F')
  }
  doc.setFillColor(...OURO).lines([[-2, 42, 42, 64, 42, 97], [0, 27, -22, 45, -50, 45], [-28, 0, -50, -18, -50, -45], [0, -37, 44, -57, 58, -97]],
    cx + 8 * s, cy - 120 * s, [s, s], 'F', true)
  doc.setFillColor(255, 244, 209).lines([[2, 21, 21, 29, 21, 44], [0, 13, -10, 22, -23, 22], [-13, 0, -23, -9, -23, -22], [0, -17, 19, -23, 25, -44]],
    cx + 2 * s, cy - 50 * s, [s, s], 'F', true)
  doc.setFillColor(...OURO).rect(cx - 4 * s, cy + 18 * s, 8 * s, 18 * s, 'F')
  doc.setFillColor(...BRANCO).roundedRect(cx - 36 * s, cy + 34 * s, 72 * s, 88 * s, 14 * s, 14 * s, 'F')
}

function cabecalho(doc: jsPDF, casa: string, rotulo: string) {
  doc.setFillColor(...NOITE).rect(0, 0, LARGURA, 38, 'F')
  doc.setFillColor(...OURO).rect(0, 38, LARGURA, 1.5, 'F')
  logo(doc, MARGEM + 12, 19, 24)
  const nome = quebrar(doc, casa, 105, 20, 'bold', 'times').slice(0, 2)
  const y = nome.length > 1 ? 15 : 19
  escrever(doc, nome, MARGEM + 30, y, 20, BRANCO, 'bold', 'left', 'times')
  escrever(doc, 'Giras, festas e escalas', MARGEM + 30, y + 6 + (nome.length - 1) * 8, 9.5, [197, 211, 227])
  escrever(doc, rotulo, LARGURA - MARGEM, 11, 8.5, OURO, 'bold', 'right')
}

function rodape(doc: jsPDF, casa: string) {
  const paginas = doc.getNumberOfPages()
  const hoje = new Date().toLocaleDateString('pt-BR')
  for (let p = 1; p <= paginas; p++) {
    doc.setPage(p)
    doc.setDrawColor(...OURO).setLineWidth(0.4).line(MARGEM, 284, LARGURA - MARGEM, 284)
    escrever(doc, quebrar(doc, casa, 100, 8)[0], MARGEM, 289.5, 8, SUAVE)
    escrever(doc, `Gerado em ${hoje} · Página ${p} de ${paginas}`, LARGURA - MARGEM, 289.5, 8, SUAVE, 'normal', 'right')
  }
}

/** Quadro destacado para observação e recado. */
function caixa(doc: jsPDF, y: number, titulo: string, texto: string, barra: Cor, fundo: Cor) {
  const linhas = quebrar(doc, texto, UTIL - 12, 10.5)
  const altura = 11 + linhas.length * 4.3
  y = caber(doc, y, altura)
  doc.setFillColor(...fundo).roundedRect(MARGEM, y, UTIL, altura, 2, 2, 'F')
  doc.setFillColor(...barra).rect(MARGEM, y, 1.8, altura, 'F')
  escrever(doc, titulo, MARGEM + 6, y + 6, 8, SUAVE, 'bold')
  escrever(doc, linhas, MARGEM + 6, y + 11.5, 10.5, TEXTO)
  return y + altura + 5
}

function secao(doc: jsPDF, y: number, titulo: string, complemento = '') {
  y = caber(doc, y, 30)
  escrever(doc, titulo, MARGEM, y + 5, 14, NOITE, 'bold', 'left', 'times')
  if (complemento) escrever(doc, complemento, LARGURA - MARGEM, y + 5, 9, SUAVE, 'normal', 'right')
  doc.setDrawColor(...LINHA).setLineWidth(0.3).line(MARGEM, y + 8, LARGURA - MARGEM, y + 8)
  return y + 11
}

function tabela(doc: jsPDF, y: number, opcoes: UserOptions) {
  autoTable(doc, {
    ...opcoes,
    startY: y,
    margin: { left: MARGEM, right: MARGEM, top: MARGEM, bottom: 297 - FIM },
    rowPageBreak: 'avoid',
    theme: 'plain',
    styles: { fontSize: 10, cellPadding: 3, valign: 'middle', textColor: TEXTO, lineColor: LINHA, lineWidth: { bottom: 0.2 }, ...opcoes.styles },
    headStyles: { fontStyle: 'bold', fontSize: 8, textColor: SUAVE, fillColor: CREME, ...opcoes.headStyles },
  })
  return (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7
}

/** Escala em quadros, dois por linha, para ocupar a largura da folha; um quadro sozinho fica inteiro. */
function grade(doc: jsPDF, y: number, escala: Escalado[], cor: Cor) {
  for (let i = 0; i < escala.length; i += 2) {
    const par = escala.slice(i, i + 2)
    const lado = par.length > 1 ? (UTIL - 4) / 2 : UTIL
    const nomes = par.map((x) => quebrar(doc, x.pessoa.trim() || 'a definir', lado - 12, 13, x.pessoa.trim() ? 'bold' : 'italic'))
    const altura = 12 + Math.max(...nomes.map((n) => n.length)) * 5.4
    y = caber(doc, y, altura)
    par.forEach((x, j) => {
      const esquerda = MARGEM + j * (lado + 4)
      doc.setFillColor(...CREME).roundedRect(esquerda, y, lado, altura, 2.5, 2.5, 'F')
      doc.setFillColor(...cor).rect(esquerda, y + 3, 1.4, altura - 6, 'F')
      escrever(doc, (x.funcao || 'Escala').toUpperCase(), esquerda + 6, y + 6.5, 8, SUAVE, 'bold')
      escrever(doc, nomes[j], esquerda + 6, y + 13, 13, x.pessoa.trim() ? TEXTO : AMBAR, x.pessoa.trim() ? 'bold' : 'italic')
    })
    y += altura + 3
  }
  return y + 4
}

/** Folha de uma atividade: dados, recados, escala e as próximas datas. */
export function pdfEvento(casa: string, e: Evento, proximas: Evento[], recado = ''): Blob {
  const doc = new jsPDF()
  const tipo = TIPOS[e.tipo]
  cabecalho(doc, casa, 'ESCALA DA ATIVIDADE')

  const etiqueta = tipo.nome.toUpperCase()
  doc.setFont('helvetica', 'bold').setFontSize(9)
  doc.setFillColor(...tipo.rgb).roundedRect(MARGEM, 47, doc.getTextWidth(etiqueta) + 8, 6.5, 3.2, 3.2, 'F')
  escrever(doc, etiqueta, MARGEM + 4, 51.5, 9, BRANCO, 'bold')
  const titulo = quebrar(doc, e.titulo, UTIL, 26, 'bold', 'times')
  escrever(doc, titulo, MARGEM, 65, 26, TEXTO, 'bold', 'left', 'times')
  let y = 65 + (titulo.length - 1) * 10.6 + 6

  const quadros = [
    ['DATA', curta(e.data), diaSemana(e.data)],
    ['HORÁRIO', horario(e) || 'A definir', ''],
    ['LOCAL', e.local || 'A definir', ''],
  ]
  const lado = (UTIL - 8) / 3
  quadros.forEach(([nome, valor, extra], i) => {
    const x = MARGEM + i * (lado + 4)
    doc.setFillColor(...CREME).roundedRect(x, y, lado, 27, 2.5, 2.5, 'F')
    doc.setFillColor(...tipo.rgb).rect(x + 4, y, 12, 1.2, 'F')
    escrever(doc, nome, x + 4, y + 8, 8, SUAVE, 'bold')
    escrever(doc, quebrar(doc, valor, lado - 8, 13, 'bold').slice(0, 2), x + 4, y + 16, 13, TEXTO, 'bold')
    if (extra) escrever(doc, extra, x + 4, y + 22.5, 9, SUAVE)
  })
  y += 33

  if (e.obs) y = caixa(doc, y, 'OBSERVAÇÃO', e.obs, tipo.rgb, CREME)
  if (recado.trim()) y = caixa(doc, y, 'RECADO DA CASA', recado.trim(), OURO, MEL)

  const pessoas = new Set(e.escala.flatMap((x) => nomesDe(x.pessoa)).map((n) => n.toLowerCase())).size
  const vagas = e.escala.filter((x) => !x.pessoa.trim()).length
  y = secao(doc, y + 2, 'Escala', e.escala.length
    ? [plural(e.escala.length, 'função', 'funções'), plural(pessoas, 'pessoa'), vagas && `${vagas} a definir`].filter(Boolean).join(' · ')
    : '')
  if (e.escala.length) {
    y = grade(doc, y, e.escala, tipo.rgb)
  } else {
    escrever(doc, 'A escala ainda não foi definida.', MARGEM, y + 4, 10.5, SUAVE, 'italic')
    y += 13
  }

  // Informação extra: entra só no espaço que sobrar, para não jogar uma linha solta em outra folha.
  if (proximas.length && y + 30 <= FIM) {
    const cabem = proximas.slice(0, Math.floor((FIM - y - 11) / 8.4))
    y = secao(doc, y, 'Próximas datas')
    tabela(doc, y, {
      body: cabem.map((x) => [`${curta(x.data)} · ${diaSemana(x.data, 'short')}`, x.titulo, TIPOS[x.tipo].nome, horario(x)]),
      styles: { fontSize: 9.5, cellPadding: { top: 2.1, bottom: 2.1, left: 4, right: 2 } },
      columnStyles: { 0: { cellWidth: 40 }, 1: { fontStyle: 'bold' }, 2: { cellWidth: 24, textColor: SUAVE }, 3: { cellWidth: 34, halign: 'right', textColor: SUAVE } },
      didDrawCell: ({ section, column, row, cell }) => {
        if (section === 'body' && column.index === 0) doc.setFillColor(...TIPOS[cabem[row.index].tipo].rgb).rect(cell.x, cell.y + 1.6, 1.4, cell.height - 3.2, 'F')
      },
    })
  }
  rodape(doc, casa)
  return doc.output('blob')
}

/** Uma atividade na lista do mês, com a escala em duas colunas. */
function cartao(doc: jsPDF, y: number, e: Evento) {
  const tipo = TIPOS[e.tipo]
  const x = MARGEM + 27
  const largura = UTIL - 31
  const coluna = largura / 2
  const titulo = quebrar(doc, e.titulo, largura, 13, 'bold', 'times')
  const meta = quebrar(doc, [tipo.nome, horario(e), e.local].filter(Boolean).join(' · '), largura, 9)
  const obs = e.obs ? quebrar(doc, e.obs, largura, 9, 'italic') : []
  const itens = e.escala.map((i) => ({ funcao: `${i.funcao || 'Escala'}: `, pessoa: i.pessoa || 'a definir' }))
  const celulas = itens.map((i) => quebrar(doc, i.funcao + i.pessoa, coluna - 4, 9.5, 'bold'))
  const alturas = Array.from({ length: Math.ceil(itens.length / 2) }, (_, l) =>
    Math.max(celulas[2 * l].length, celulas[2 * l + 1]?.length ?? 0) * 4.2 + 0.8)

  const altura = Math.max(24, 7 + titulo.length * 5.4 + meta.length * 4.2 + obs.length * 4.2
    + (itens.length ? 4 + alturas.reduce((a, b) => a + b, 0) : 0) + 2)
  y = caber(doc, y, altura)

  doc.setDrawColor(...LINHA).setLineWidth(0.3).roundedRect(MARGEM, y, UTIL, altura, 2.5, 2.5, 'S')
  doc.setFillColor(...tipo.rgb).roundedRect(MARGEM + 3.5, y + 3.5, 18, 17, 2, 2, 'F')
  escrever(doc, e.data.slice(8), MARGEM + 12.5, y + 12.5, 18, BRANCO, 'bold', 'center', 'times')
  escrever(doc, diaSemana(e.data, 'short').toUpperCase(), MARGEM + 12.5, y + 17.5, 7.5, BRANCO, 'bold', 'center')

  let linha = y + 8
  escrever(doc, titulo, x, linha, 13, TEXTO, 'bold', 'left', 'times')
  linha += titulo.length * 5.4
  escrever(doc, meta, x, linha, 9, SUAVE)
  linha += meta.length * 4.2
  if (obs.length) {
    escrever(doc, obs, x, linha, 9, TEXTO, 'italic')
    linha += obs.length * 4.2
  }
  if (!itens.length) return y + altura + 4

  doc.setDrawColor(...LINHA).line(x, linha - 1.5, x + largura, linha - 1.5)
  linha += 3.5
  itens.forEach((item, i) => {
    const cx = x + (i % 2) * coluna
    if (celulas[i].length === 1) {
      escrever(doc, item.funcao, cx, linha, 9.5, SUAVE)
      const recuo = doc.getTextWidth(item.funcao)
      escrever(doc, item.pessoa, cx + recuo, linha, 9.5, item.pessoa === 'a definir' ? AMBAR : TEXTO, 'bold')
    } else escrever(doc, celulas[i], cx, linha, 9.5, TEXTO, 'bold')
    if (i % 2 || i === itens.length - 1) linha += alturas[Math.floor(i / 2)]
  })
  return y + altura + 4
}

/** Agenda do mês: resumo, calendário, atividades e o que cabe a cada pessoa. */
export function pdfMes(casa: string, ano: number, mes: number, eventos: Evento[], recado = ''): Blob {
  const doc = new jsPDF()
  cabecalho(doc, casa, 'AGENDA DO MÊS')
  escrever(doc, maiuscula(nomeMes(ano, mes)), MARGEM, 54, 24, TEXTO, 'bold', 'left', 'times')

  let x = MARGEM
  for (const t of LISTA_TIPOS) {
    const n = eventos.filter((e) => e.tipo === t).length
    if (!n) continue
    const resumo = plural(n, TIPOS[t].nome.toLowerCase())
    doc.setFillColor(...TIPOS[t].rgb).circle(x + 1.5, 60.8, 1.5, 'F')
    escrever(doc, resumo, x + 4.5, 62, 10, TEXTO)
    x += doc.getTextWidth(resumo) + 12
  }

  const coluna = UTIL / 7
  const dias = diasDoMes(ano, mes)
  let y = 68
  const altura = Math.ceil(dias.length / 7) * 8 + 12
  doc.setFillColor(...CREME).roundedRect(MARGEM, y, UTIL, altura, 3, 3, 'F')
  ;['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'].forEach((d, i) => escrever(doc, d, MARGEM + coluna * (i + 0.5), y + 7, 8, SUAVE, 'bold', 'center'))
  dias.forEach((data, i) => {
    if (!data) return
    const cx = MARGEM + coluna * ((i % 7) + 0.5)
    const cy = y + 14 + Math.floor(i / 7) * 8
    const doDia = eventos.filter((e) => e.data === data)
    if (doDia.length) doc.setFillColor(...TIPOS[doDia[0].tipo].rgb).roundedRect(cx - 5, cy - 4.6, 10, 6.6, 2, 2, 'F')
    doDia.slice(1, 3).forEach((e, k) => doc.setFillColor(...TIPOS[e.tipo].rgb).circle(cx + 7, cy - 3 + k * 3, 1, 'F'))
    escrever(doc, String(+data.slice(8)), cx, cy, 10, doDia.length ? BRANCO : TEXTO, doDia.length ? 'bold' : 'normal', 'center')
  })
  y += altura + 6

  if (recado.trim()) y = caixa(doc, y, 'RECADO DA CASA', recado.trim(), OURO, MEL)

  y = secao(doc, y, 'Atividades', plural(eventos.length, 'atividade'))
  for (const e of eventos) y = cartao(doc, y, e)

  const nomes = equipe({ casa: '', pessoas: [], eventos })
  if (nomes.length) {
    y = secao(doc, y + 3, 'Escala por pessoa', plural(nomes.length, 'pessoa'))
    tabela(doc, y, {
      head: [['PESSOA', 'DIAS E FUNÇÕES']],
      body: nomes.map((n) => [n, escalasDe(n, eventos)
        .map(({ evento, funcoes }) => `${curta(evento.data).slice(0, 5)} ${funcoes.join(', ') || evento.titulo}`).join('   ·   ')]),
      columnStyles: { 0: { cellWidth: 45, fontStyle: 'bold' } },
    })
  }
  rodape(doc, casa)
  return doc.output('blob')
}
