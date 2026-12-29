import { CSSProperties, useState } from 'react'
import { Evento, TIPOS, dataLonga, deIso, horario, iso } from './eventos'
import Icone from './icones'

export interface Acoes {
  editar: (e: Evento) => void
  duplicar: (e: Evento) => void
  enviar: (e: Evento) => void
  pdf: (e: Evento) => void
  enviarPdf: (e: Evento) => void
  lembrar: (e: Evento) => void
  excluir: (e: Evento) => void
}

export const cor = (e: Evento) => ({ '--cor': TIPOS[e.tipo].cor }) as CSSProperties

export default function Cartao({ e, acoes }: { e: Evento; acoes: Acoes }) {
  const [escala, setEscala] = useState(false)
  const [mais, setMais] = useState(false)
  const [confirmar, setConfirmar] = useState(false)
  const vagas = e.escala.filter((x) => !x.pessoa.trim()).length
  const detalhes = [horario(e), e.local].filter(Boolean).join(' · ')
  return (
    <article className={`cartao item${e.data < iso(new Date()) ? ' passado' : ''}`} style={cor(e)}>
      <div className="selo" aria-label={dataLonga(e.data)}>
        <b>{deIso(e.data).getDate()}</b>
        <span>{deIso(e.data).toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}</span>
      </div>
      <div className="corpo">
        <span className="etiqueta">{TIPOS[e.tipo].nome}</span>
        <h4>{e.titulo}</h4>
        {detalhes && <small>{detalhes}</small>}
        {e.obs && <p>{e.obs}</p>}
        {e.escala.length > 0 && (
          <button className="ver-escala" aria-expanded={escala} onClick={() => setEscala(!escala)}>
            <span>Escala ({e.escala.length}){vagas > 0 && <em>{vagas} a definir</em>}</span>
            <Icone nome="avancar" />
          </button>
        )}
        {escala && (
          <dl>{e.escala.map((x, i) => <div key={i}><dt>{x.funcao || 'Escala'}</dt><dd>{x.pessoa || 'a definir'}</dd></div>)}</dl>
        )}
      </div>
      <div className="ferramentas">
        <button className="principal" onClick={() => acoes.enviarPdf(e)}><Icone nome="enviar" />Enviar PDF</button>
        <button onClick={() => acoes.editar(e)}><Icone nome="editar" />Editar</button>
        <button aria-expanded={mais} onClick={() => { setMais(!mais); setConfirmar(false) }}>{mais ? 'Menos' : 'Mais'}</button>
      </div>
      {mais && (
        <div className="ferramentas extras">
          <button onClick={() => acoes.pdf(e)}><Icone nome="pdf" />Baixar PDF</button>
          <button onClick={() => acoes.enviar(e)}><Icone nome="copiar" />Enviar texto</button>
          <button onClick={() => acoes.lembrar(e)}><Icone nome="sino" />Lembrar-me</button>
          <button onClick={() => acoes.duplicar(e)}><Icone nome="copiar" />Duplicar</button>
          <button className={confirmar ? 'perigo confirmar' : 'perigo'} onClick={() => (confirmar ? acoes.excluir(e) : setConfirmar(true))}>
            <Icone nome="fechar" />{confirmar ? 'Toque de novo para excluir' : 'Excluir evento'}
          </button>
        </div>
      )}
    </article>
  )
}
