import { useState } from 'react'
import Cartao, { Acoes, cor } from '../Cartao'
import { Evento, LISTA_TIPOS, TIPOS, Tipo, dataLonga, diasDoMes, horario, iso, nomeMes, quando } from '../eventos'
import Icone from '../icones'

export default function Agenda({ eventos, mes, setMes, dia, setDia, acoes, mes_pdf, mes_enviar }: {
  eventos: Evento[]; mes: Date; setMes: (d: Date) => void; dia: string | null; setDia: (d: string | null) => void
  acoes: Acoes; mes_pdf: (titulo: string, l: Evento[], enviar: boolean) => void; mes_enviar: (titulo: string, l: Evento[]) => void
}) {
  const [filtro, setFiltro] = useState<Tipo | null>(null)
  const hoje = iso(new Date())
  const ano = mes.getFullYear(), m = mes.getMonth()
  const visiveis = filtro ? eventos.filter((e) => e.tipo === filtro) : eventos
  const doMes = visiveis.filter((e) => e.data.startsWith(iso(mes).slice(0, 7)))
  const lista = dia ? doMes.filter((e) => e.data === dia) : doMes
  const proximo = eventos.find((e) => e.data >= hoje)
  const titulo = nomeMes(ano, m)
  const mudar = (d: number) => { setMes(new Date(ano, m + d, 1)); setDia(null) }
  const irPara = (data: string) => { setMes(new Date(+data.slice(0, 4), +data.slice(5, 7) - 1, 1)); setDia(data) }

  return (
    <>
      {proximo && (
        <button className="destaque" style={cor(proximo)} onClick={() => irPara(proximo.data)}>
          <span>{quando(proximo.data, hoje)} · {TIPOS[proximo.tipo].nome}</span>
          <strong>{proximo.titulo}</strong>
          <small>{dataLonga(proximo.data)}{horario(proximo) && ` · ${horario(proximo)}`}</small>
        </button>
      )}

      <section className="cartao calendario">
        <nav>
          <button className="redondo" onClick={() => mudar(-1)} aria-label="Mês anterior"><Icone nome="voltar" /></button>
          <h2>{titulo}</h2>
          {!hoje.startsWith(iso(mes).slice(0, 7)) && <button className="hoje-atalho" onClick={() => irPara(hoje)}>Hoje</button>}
          <button className="redondo" onClick={() => mudar(1)} aria-label="Próximo mês"><Icone nome="avancar" /></button>
        </nav>
        <div className="grade">
          {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((d) => <b key={d}>{d}</b>)}
          {diasDoMes(ano, m).map((d, i) => d ? (
            <button key={d} aria-label={dataLonga(d)} aria-pressed={d === dia}
              className={[d === hoje && 'hoje', d === dia && 'sel'].filter(Boolean).join(' ')}
              onClick={() => setDia(d === dia ? null : d)}>
              {+d.slice(8)}
              <i>{doMes.filter((e) => e.data === d).slice(0, 3).map((e) => <u key={e.id} style={cor(e)} />)}</i>
            </button>
          ) : <span key={i} />)}
        </div>
      </section>

      <div className="chips filtros">
        <button aria-pressed={!filtro} onClick={() => setFiltro(null)}>Tudo</button>
        {LISTA_TIPOS.map((t) => (
          <button key={t} aria-pressed={filtro === t} onClick={() => setFiltro(filtro === t ? null : t)}>
            <u style={{ background: TIPOS[t].cor }} />{TIPOS[t].nome}
          </button>
        ))}
      </div>

      <div className="titulo-lista">
        <h3>{dia ? dataLonga(dia) : 'Neste mês'}</h3>
        {dia && <button onClick={() => setDia(null)}>Ver o mês todo</button>}
      </div>
      {!lista.length && <p className="vazio">Nada agendado. Toque em <b>Novo</b> para cadastrar.</p>}
      {lista.map((e) => <Cartao key={e.id} e={e} acoes={acoes} />)}

      {doMes.length > 0 && (
        <section className="cartao mensal">
          <h4>{titulo}: agenda completa</h4>
          <div className="ferramentas">
            <button onClick={() => mes_pdf(titulo, doMes, false)}><Icone nome="pdf" />Baixar PDF</button>
            <button onClick={() => mes_pdf(titulo, doMes, true)}><Icone nome="enviar" />Enviar PDF</button>
            <button onClick={() => mes_enviar(titulo, doMes)}><Icone nome="copiar" />Enviar texto</button>
          </div>
        </section>
      )}
    </>
  )
}
