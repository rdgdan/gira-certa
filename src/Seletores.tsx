import { useState } from 'react'
import { cor } from './Cartao'
import { Evento, deIso, diasDoMes, horario, iso, nomeMes } from './eventos'
import Icone from './icones'

const porExtenso = (data: string) =>
  deIso(data).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
const dois = (n: number) => String(n).padStart(2, '0')
const HORAS = Array.from({ length: 24 }, (_, i) => dois(i))
const MINUTOS = ['00', '15', '30', '45']

/** O painel aberto fica à vista, mesmo perto do fim do formulário. */
export const mostrar = (el: HTMLElement | null) => el?.scrollIntoView({ block: 'nearest' })

/** Calendário no estilo do app, marcando os dias que já têm atividade. */
export function CampoData({ valor, onMudar, eventos }: { valor: string; onMudar: (data: string) => void; eventos: Evento[] }) {
  const [mes, setMes] = useState<Date | null>(null) // null = fechado
  const hoje = iso(new Date())
  const noDia = eventos.filter((e) => e.data === valor)
  const mudar = (d: number) => mes && setMes(new Date(mes.getFullYear(), mes.getMonth() + d, 1))

  return (
    <div className="campo">
      <span>Data</span>
      <button type="button" className="valor" aria-expanded={!!mes} onClick={() => setMes(mes ? null : deIso(valor))}>
        <Icone nome="agenda" /><span>{porExtenso(valor)}</span>
      </button>
      {mes && (
        <div className="seletor" ref={mostrar}>
          <nav>
            <button type="button" className="redondo" onClick={() => mudar(-1)} aria-label="Mês anterior"><Icone nome="voltar" /></button>
            <h3>{nomeMes(mes.getFullYear(), mes.getMonth())}</h3>
            <button type="button" className="redondo" onClick={() => mudar(1)} aria-label="Próximo mês"><Icone nome="avancar" /></button>
          </nav>
          <div className="grade">
            {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((d) => <b key={d}>{d}</b>)}
            {diasDoMes(mes.getFullYear(), mes.getMonth()).map((d, i) => d ? (
              <button type="button" key={d} aria-label={porExtenso(d)} aria-pressed={d === valor}
                className={[d === hoje && 'hoje', d === valor && 'sel'].filter(Boolean).join(' ')}
                onClick={() => { onMudar(d); setMes(null) }}>
                {+d.slice(8)}
                <i>{eventos.filter((e) => e.data === d).slice(0, 3).map((e) => <u key={e.id} style={cor(e)} />)}</i>
              </button>
            ) : <span key={i} />)}
          </div>
        </div>
      )}
      {noDia.length > 0 && (
        <p className="ja-marcado">Já marcado neste dia: {noDia.map((e) => [e.titulo, horario(e)].filter(Boolean).join(', ')).join('; ')}</p>
      )}
    </div>
  )
}

/** Início e fim com um só painel: toca na hora e depois nos minutos. */
export function CampoHorario({ inicio, fim, onMudar }: {
  inicio: string; fim: string; onMudar: (p: Partial<Pick<Evento, 'inicio' | 'fim'>>) => void
}) {
  const [aberto, setAberto] = useState<'inicio' | 'fim' | null>(null)
  const valor = aberto === 'fim' ? fim : inicio
  const [hora, minuto] = valor ? valor.split(':') : ['', '']
  const escolher = (novo: string) => aberto && onMudar({ [aberto]: novo })

  return (
    <div className="campo">
      <div className="duas">
        {([['inicio', 'Início', inicio], ['fim', 'Fim', fim]] as const).map(([id, rotulo, v]) => (
          <div className="campo" key={id}>
            <span>{rotulo}</span>
            <button type="button" className="valor" aria-label={`${rotulo}: ${v || 'sem horário'}`} aria-expanded={aberto === id}
              onClick={() => setAberto(aberto === id ? null : id)}>
              <Icone nome="relogio" /><span>{v || '--:--'}</span>
            </button>
          </div>
        ))}
      </div>
      {aberto && (
        <div className="seletor" ref={mostrar}>
          <span>Hora</span>
          <div className="horas">
            {HORAS.map((h) => <button type="button" key={h} aria-pressed={h === hora} onClick={() => escolher(`${h}:${minuto || '00'}`)}>{h}</button>)}
          </div>
          <span>Minutos</span>
          <div className="minutos">
            {MINUTOS.map((m) => (
              <button type="button" key={m} aria-pressed={m === minuto} disabled={!hora}
                onClick={() => { escolher(`${hora}:${m}`); setAberto(null) }}>:{m}</button>
            ))}
          </div>
          <div className="duas">
            <button type="button" onClick={() => { escolher(''); setAberto(null) }}>Sem horário</button>
            <button type="button" className="principal" onClick={() => setAberto(null)}>Pronto</button>
          </div>
        </div>
      )}
    </div>
  )
}
