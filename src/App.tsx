import { useState } from 'react'
import { Acoes } from './Cartao'
import Formulario from './Formulario'
import { Dados, Evento, carregar, dataLonga, equipe, iso, ordenar, salvar } from './eventos'
import { baixar, compartilharArquivo, compartilharTexto, ics, mensagem } from './exportar'
import Icone from './icones'
import Agenda from './telas/Agenda'
import Ajustes from './telas/Ajustes'
import Equipe from './telas/Equipe'

const ABAS = [['agenda', 'Agenda'], ['equipe', 'Equipe'], ['ajustes', 'Ajustes']] as const

export default function App() {
  const [dados, setDados] = useState(carregar)
  const [aba, setAba] = useState<(typeof ABAS)[number][0]>('agenda')
  const [mes, setMes] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1))
  const [dia, setDia] = useState<string | null>(null)
  const [editando, setEditando] = useState<Evento | null>(null)
  const [aviso, setAviso] = useState('')
  const casa = dados.casa.trim() || 'Agenda do Terreiro'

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

  // O gerador de PDF só é baixado quando usado.
  const pdf = async (titulo: string, itens: Evento[], nome: string, enviar: boolean) => {
    const { gerarPdf } = await import('./pdf')
    const blob = gerarPdf(casa, titulo, itens)
    if (enviar) await compartilharArquivo(blob, nome)
    else baixar(blob, nome)
  }
  const enviarTexto = async (titulo: string, itens: Evento[]) => setAviso(await compartilharTexto(mensagem(`${casa} · ${titulo}`, itens)))

  const acoes: Acoes = {
    editar: setEditando,
    duplicar: (e) => setEditando({ ...e, id: crypto.randomUUID(), escala: e.escala.map((x) => ({ ...x })) }),
    enviar: (e) => enviarTexto(e.titulo, [e]),
    pdf: (e) => pdf(dataLonga(e.data), [e], `escala-${e.data}.pdf`, false),
    lembrar: (e) => compartilharArquivo(new Blob([ics(e)], { type: 'text/calendar' }), `${e.data}.ics`),
  }

  const novo = () => {
    const hoje = iso(new Date())
    setEditando({
      id: crypto.randomUUID(), tipo: 'gira', titulo: '', data: dia ?? (hoje.startsWith(iso(mes).slice(0, 7)) ? hoje : iso(mes)),
      inicio: '', fim: '', local: '', obs: '', escala: [], atualizadoEm: 0,
    })
  }

  return (
    <>
      <header className="topo">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1l2.6 7.200L22 6l-5 6 5 6-7.400-2.200L12 23l-2.600-7.200L2 18l5-6-5-6 7.400 2.200z" /></svg>
        <h1>{casa}</h1>
        <p>Giras, festas e escalas</p>
      </header>
      <main>
        {aviso && <button className="aviso" role="status" onClick={() => setAviso('')}>{aviso}<Icone nome="fechar" /></button>}
        {aba === 'agenda' && (
          <Agenda eventos={dados.eventos} mes={mes} setMes={setMes} dia={dia} setDia={setDia} acoes={acoes}
            mes_pdf={(t, l, enviar) => pdf(t, l, `agenda-${iso(mes).slice(0, 7)}.pdf`, enviar)} mes_enviar={enviarTexto} />
        )}
        {aba === 'equipe' && <Equipe dados={dados} gravar={gravar} />}
        {aba === 'ajustes' && <Ajustes dados={dados} gravar={gravar} avisar={setAviso} />}
      </main>
      {aba === 'agenda' && <button className="mais" onClick={novo} aria-label="Novo cadastro"><Icone nome="mais" /></button>}
      <nav className="abas">
        {ABAS.map(([id, nome]) => (
          <button key={id} aria-current={aba === id ? 'page' : undefined} onClick={() => setAba(id)}><Icone nome={id} />{nome}</button>
        ))}
      </nav>
      {editando && (
        <Formulario inicial={editando} novo={!dados.eventos.some((e) => e.id === editando.id)} pessoas={equipe(dados)}
          onFechar={() => setEditando(null)}
          onSalvar={(lista) => {
            const ids = new Set(lista.map((e) => e.id))
            if (!gravar({ ...dados, eventos: ordenar([...dados.eventos.filter((x) => !ids.has(x.id)), ...lista]) })) return
            setEditando(null)
            setMes(new Date(+lista[0].data.slice(0, 4), +lista[0].data.slice(5, 7) - 1, 1))
            setDia(null)
            setAviso(lista.length > 1 ? `${lista.length} datas cadastradas.` : 'Salvo.')
          }}
          onExcluir={() => { if (gravar({ ...dados, eventos: dados.eventos.filter((x) => x.id !== editando.id) })) setEditando(null) }} />
      )}
    </>
  )
}
