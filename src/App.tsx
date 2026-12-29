import { useEffect, useState } from 'react'
import { Acoes } from './Cartao'
import Formulario from './Formulario'
import { Dados, Evento, backupAtrasado, carregar, habituais, iso, ordenar, salvar, seguintes, ultimoBackup } from './eventos'
import { baixar, compartilharArquivo, compartilharTexto, ics, mensagem, nomePdf, salvarBackup } from './exportar'
import Icone from './icones'
import Agenda from './telas/Agenda'
import Ajustes from './telas/Ajustes'
import Cargos from './telas/Cargos'
import Equipe from './telas/Equipe'

const ABAS = [['agenda', 'Agenda'], ['equipe', 'Equipe'], ['cargos', 'Cargos'], ['ajustes', 'Ajustes']] as const

export default function App() {
  const [dados, setDados] = useState(carregar)
  const [aba, setAba] = useState<(typeof ABAS)[number][0]>('agenda')
  const [mes, setMes] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1))
  const [dia, setDia] = useState<string | null>(null)
  const [editando, setEditando] = useState<Evento | null>(null)
  const [aviso, setAviso] = useState('')
  const casa = dados.casa.trim() || 'Gira Certa'
  const [adiado, setAdiado] = useState(false)
  const cobrarBackup = !adiado && backupAtrasado(ultimoBackup(), dados.eventos, Date.now())

  // O aviso some sozinho; tocar nele fecha antes.
  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(() => setAviso(''), 6000)
    return () => clearTimeout(t)
  }, [aviso])

  const gravar = (d: Dados) => {
    try {
      salvar(d)
      setDados(d)
      return true
    } catch {
      setAviso('Não foi possível salvar neste aparelho (armazenamento cheio ou bloqueado).')
      return false
    }
  }

  // O gerador de PDF é carregado em segundo plano: o envio precisa abrir no mesmo toque.
  useEffect(() => { import('./pdf').catch(() => {}) }, [])

  const entregar = async (blob: Blob, nome: string, enviar: boolean) => {
    if (!enviar) baixar(blob, nome)
    else if (!(await compartilharArquivo(blob, nome))) setAviso('As opções de envio não abriram. O PDF foi baixado.')
  }
  const enviarTexto = async (titulo: string, itens: Evento[]) => setAviso(await compartilharTexto(mensagem(`${casa} · ${titulo}`, itens)))

  const pdfDe = async (e: Evento, enviar: boolean) => {
    const { pdfEvento } = await import('./pdf')
    const blob = pdfEvento(casa, e, seguintes(e, dados.eventos), dados.recado)
    await entregar(blob, nomePdf(e.titulo, e.data.split('-').reverse().join('-')), enviar)
  }
  const pdfDoMes = async (titulo: string, itens: Evento[], enviar: boolean) => {
    const { pdfMes } = await import('./pdf')
    const blob = pdfMes(casa, mes.getFullYear(), mes.getMonth(), itens, dados.recado)
    await entregar(blob, nomePdf('Agenda', titulo), enviar)
  }

  const acoes: Acoes = {
    excluir: (e) => { if (gravar({ ...dados, eventos: dados.eventos.filter((x) => x.id !== e.id) })) setAviso('Evento excluído.') },
    editar: setEditando,
    duplicar: (e) => setEditando({ ...e, id: crypto.randomUUID(), escala: e.escala.map((x) => ({ ...x })) }),
    enviar: (e) => enviarTexto(e.titulo, [e]),
    pdf: (e) => pdfDe(e, false),
    enviarPdf: (e) => pdfDe(e, true),
    lembrar: (e) => compartilharArquivo(new Blob([ics(e)], { type: 'text/calendar' }), `${e.data}.ics`),
  }

  const novo = () => {
    const hoje = iso(new Date())
    setEditando({
      id: crypto.randomUUID(), tipo: 'gira', titulo: '', data: dia ?? (hoje.startsWith(iso(mes).slice(0, 7)) ? hoje : iso(mes)),
      ...habituais('gira', dados.eventos), obs: '', escala: [], atualizadoEm: 0,
    })
  }

  return (
    <>
      <header className="topo">
        <img src="gira-192.png" alt="" />
        <div>
          <h1>{casa}</h1>
          <p>Giras, festas e escalas</p>
        </div>
      </header>
      <main>
        {aba === 'agenda' && cobrarBackup && (
          <section className="cartao lembrete">
            <p><b>Hora de salvar um backup.</b> Faz mais de um mês. Os cadastros estão só neste aparelho: salve e guarde uma cópia fora dele.</p>
            <div className="ferramentas">
              <button className="principal" onClick={() => { salvarBackup(dados); setAviso('Backup salvo. Guarde uma cópia no Drive ou no e-mail.') }}>Salvar backup</button>
              <button onClick={() => setAdiado(true)}>Depois</button>
            </div>
          </section>
        )}
        {aba === 'agenda' && (
          <Agenda eventos={dados.eventos} mes={mes} setMes={setMes} dia={dia} setDia={setDia} acoes={acoes}
            mes_pdf={pdfDoMes} mes_enviar={enviarTexto} />
        )}
        {aba === 'equipe' && <Equipe dados={dados} gravar={gravar} />}
        {aba === 'cargos' && <Cargos dados={dados} gravar={gravar} />}
        {aba === 'ajustes' && <Ajustes dados={dados} gravar={gravar} avisar={setAviso} />}
      </main>
      <div role="status">
        {aviso && <button className="aviso" onClick={() => setAviso('')}>{aviso}<Icone nome="fechar" /></button>}
      </div>
      {aba === 'agenda' && <button className="mais" onClick={novo} aria-label="Novo cadastro"><Icone nome="mais" />Novo</button>}
      <nav className="abas">
        {ABAS.map(([id, nome]) => (
          <button key={id} aria-current={aba === id ? 'page' : undefined} onClick={() => setAba(id)}><Icone nome={id} />{nome}</button>
        ))}
      </nav>
      {editando && (
        <Formulario inicial={editando} novo={!dados.eventos.some((e) => e.id === editando.id)} dados={dados}
          onFechar={() => setEditando(null)}
          onSalvar={(lista) => {
            const ids = new Set(lista.map((e) => e.id))
            if (!gravar({ ...dados, eventos: ordenar([...dados.eventos.filter((x) => !ids.has(x.id)), ...lista]) })) return false
            setEditando(null)
            setMes(new Date(+lista[0].data.slice(0, 4), +lista[0].data.slice(5, 7) - 1, 1))
            setDia(null)
            setAviso(lista.length > 1 ? `${lista.length} datas cadastradas.` : 'Salvo.')
            return true
          }}
          onExcluir={() => { if (gravar({ ...dados, eventos: dados.eventos.filter((x) => x.id !== editando.id) })) setEditando(null) }} />
      )}
    </>
  )
}
