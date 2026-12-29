import { ChangeEvent, useState } from 'react'
import Formulario from './Formulario'
import {
  Evento, NOME_TIPO, carregar, dataLonga, diasDoMes, horario, iso, mesclar, nomeMes, normalizar, ordenar, salvar,
} from './eventos'

export default function App() {
  const hoje = iso(new Date())
  const [eventos, setEventos] = useState(carregar)
  const [mes, setMes] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1))
  const [dia, setDia] = useState<string | null>(null)
  const [editando, setEditando] = useState<Evento | null>(null)
  const [aviso, setAviso] = useState('')

  const ano = mes.getFullYear(), m = mes.getMonth()
  const doMes = eventos.filter((e) => e.data.startsWith(iso(mes).slice(0, 7)))
  const lista = dia ? doMes.filter((e) => e.data === dia) : doMes

  const gravar = (l: Evento[]) => {
    try {
      salvar(l)
      setEventos(l)
      return true
    } catch {
      setAviso('Não foi possível salvar neste aparelho (armazenamento cheio ou bloqueado).')
      return false
    }
  }
  const mudarMes = (d: number) => { setMes(new Date(ano, m + d, 1)); setDia(null) }
  const novo = () => setEditando({
    id: crypto.randomUUID(), tipo: 'evento', titulo: '', data: dia ?? (hoje.startsWith(iso(mes).slice(0, 7)) ? hoje : iso(mes)),
    inicio: '', fim: '', local: '', obs: '', escala: [], atualizadoEm: 0,
  })

  // O gerador de PDF só é baixado quando usado.
  const pdf = async (titulo: string, itens: Evento[], nome: string, enviar: boolean) => {
    const p = await import('./pdf')
    const blob = p.gerarPdf(titulo, itens)
    if (enviar) await p.compartilhar(blob, nome)
    else p.baixar(blob, nome)
  }

  const exportarBackup = async () => {
    const { baixar } = await import('./pdf')
    baixar(new Blob([JSON.stringify(eventos, null, 2)], { type: 'application/json' }), `agenda-${hoje}.json`)
  }
  const importar = async (ev: ChangeEvent<HTMLInputElement>) => {
    const arquivo = ev.target.files?.[0]
    ev.target.value = ''
    if (!arquivo) return
    try {
      const novos = normalizar(JSON.parse(await arquivo.text()))
      if (!novos.length) throw new Error('vazio')
      if (gravar(mesclar(eventos, novos))) setAviso(`${novos.length} registro(s) lido(s) do backup.`)
    } catch {
      setAviso('Arquivo de backup inválido.')
    }
  }

  return (
    <>
      <header><h1>Agenda do Terreiro</h1></header>
      <main>
        {aviso && <p className="aviso" onClick={() => setAviso('')}>{aviso} ✕</p>}
        <section className="cartao">
          <nav>
            <button onClick={() => mudarMes(-1)} aria-label="Mês anterior">‹</button>
            <h2>{nomeMes(ano, m)}</h2>
            <button onClick={() => mudarMes(1)} aria-label="Próximo mês">›</button>
          </nav>
          <div className="grade">
            {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d, i) => <b key={i}>{d}</b>)}
            {diasDoMes(ano, m).map((d, i) => d ? (
              <button key={d} aria-label={dataLonga(d)} aria-pressed={d === dia}
                className={[d === hoje && 'hoje', d === dia && 'sel'].filter(Boolean).join(' ')}
                onClick={() => setDia(d === dia ? null : d)}>
                {+d.slice(8)}
                <i>{doMes.filter((e) => e.data === d).slice(0, 3).map((e) => <u key={e.id} className={e.tipo} />)}</i>
              </button>
            ) : <span key={i} />)}
          </div>
        </section>

        <section>
          <h3>{dia ? dataLonga(dia) : 'Neste mês'}</h3>
          {!lista.length && <p className="vazio">Nada agendado.</p>}
          {lista.map((e) => (
            <article key={e.id} className={`cartao item ${e.tipo}`}>
              <small>{dataLonga(e.data)}{horario(e) && ` · ${horario(e)}`}</small>
              <strong>{e.titulo}</strong>
              <small>{[NOME_TIPO[e.tipo], e.local].filter(Boolean).join(' · ')}</small>
              {e.obs && <p>{e.obs}</p>}
              {e.escala.length > 0 && (
                <ul>{e.escala.map((x, i) => <li key={i}>{x.funcao && <b>{x.funcao}: </b>}{x.pessoa}</li>)}</ul>
              )}
              <div className="acoes">
                <button onClick={() => setEditando(e)}>Editar</button>
                <button onClick={() => pdf(dataLonga(e.data), [e], `escala-${e.data}.pdf`, true)}>Compartilhar</button>
              </div>
            </article>
          ))}
        </section>

        <section className="rodape">
          <button disabled={!doMes.length} onClick={() => pdf(nomeMes(ano, m), ordenar(doMes), `agenda-${iso(mes).slice(0, 7)}.pdf`, false)}>Baixar PDF do mês</button>
          <button disabled={!doMes.length} onClick={() => pdf(nomeMes(ano, m), ordenar(doMes), `agenda-${iso(mes).slice(0, 7)}.pdf`, true)}>Compartilhar mês</button>
          <button disabled={!eventos.length} onClick={exportarBackup}>Salvar backup</button>
          <label className="botao">Importar backup<input type="file" accept=".json,application/json" hidden onChange={importar} /></label>
        </section>
      </main>
      <button className="mais" onClick={novo} aria-label="Novo cadastro">+</button>
      {editando && (
        <Formulario inicial={editando} novo={!eventos.some((e) => e.id === editando.id)}
          onFechar={() => setEditando(null)}
          onSalvar={(e) => {
            if (gravar(ordenar([...eventos.filter((x) => x.id !== e.id), e]))) {
              setEditando(null)
              setMes(new Date(+e.data.slice(0, 4), +e.data.slice(5, 7) - 1, 1))
              setDia(null)
            }
          }}
          onExcluir={() => { if (gravar(eventos.filter((x) => x.id !== editando.id))) setEditando(null) }} />
      )}
    </>
  )
}
