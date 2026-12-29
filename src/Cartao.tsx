import { CSSProperties } from 'react'
import { Evento, TIPOS, dataLonga, deIso, horario } from './eventos'
import Icone from './icones'

export interface Acoes {
  editar: (e: Evento) => void
  duplicar: (e: Evento) => void
  enviar: (e: Evento) => void
  pdf: (e: Evento) => void
  lembrar: (e: Evento) => void
}

export const cor = (e: Evento) => ({ '--cor': TIPOS[e.tipo].cor }) as CSSProperties

export default function Cartao({ e, acoes }: { e: Evento; acoes: Acoes }) {
  return (
    <article className="cartao item" style={cor(e)}>
      <div className="selo" aria-label={dataLonga(e.data)}>
        <b>{deIso(e.data).getDate()}</b>
        <span>{deIso(e.data).toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}</span>
      </div>
      <div className="corpo">
        <span className="etiqueta">{TIPOS[e.tipo].nome}</span>
        <h4>{e.titulo}</h4>
        <small>{[horario(e), e.local].filter(Boolean).join(' · ')}</small>
        {e.obs && <p>{e.obs}</p>}
        {e.escala.length > 0 && (
          <dl>{e.escala.map((x, i) => <div key={i}><dt>{x.funcao || 'Escala'}</dt><dd>{x.pessoa || 'a definir'}</dd></div>)}</dl>
        )}
        <div className="ferramentas">
          <button onClick={() => acoes.enviar(e)}><Icone nome="enviar" />Enviar</button>
          <button onClick={() => acoes.pdf(e)}><Icone nome="pdf" />PDF</button>
          <button onClick={() => acoes.lembrar(e)}><Icone nome="sino" />Lembrar</button>
          <button onClick={() => acoes.duplicar(e)} aria-label="Duplicar" title="Duplicar"><Icone nome="copiar" /></button>
          <button onClick={() => acoes.editar(e)} aria-label="Editar" title="Editar"><Icone nome="editar" /></button>
        </div>
      </div>
    </article>
  )
}
