import { FormEvent, useState } from 'react'
import { cor } from '../Cartao'
import { Dados, dataLonga, equipe, escalasDe, iso } from '../eventos'
import Icone from '../icones'

export default function Equipe({ dados, gravar }: { dados: Dados; gravar: (d: Dados) => void }) {
  const [nome, setNome] = useState('')
  const [aberta, setAberta] = useState('')
  const hoje = iso(new Date())
  const todos = equipe(dados)

  const adicionar = (ev: FormEvent) => {
    ev.preventDefault()
    const n = nome.trim()
    if (n && !todos.some((p) => p.toLowerCase() === n.toLowerCase())) gravar({ ...dados, pessoas: [...dados.pessoas, n] })
    setNome('')
  }

  return (
    <>
      <form className="cartao linha" onSubmit={adicionar}>
        <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Nome de quem participa" aria-label="Nome" />
        <button className="principal">Adicionar</button>
      </form>
      {!todos.length && <p className="vazio">Cadastre as pessoas para escolher na hora de montar a escala.</p>}
      {todos.map((p) => {
        const escalas = escalasDe(p, dados.eventos)
        const proximas = escalas.filter((x) => x.evento.data >= hoje)
        const faxinas = proximas.filter((x) => x.evento.tipo === 'faxina').length
        return (
          <article key={p} className="cartao pessoa">
            <button className="cabeca" aria-expanded={aberta === p} onClick={() => setAberta(aberta === p ? '' : p)}>
              <span className="avatar">{p.charAt(0).toUpperCase()}</span>
              <span><b>{p}</b><small>{proximas.length} {proximas.length === 1 ? 'escala' : 'escalas'} pela frente · {faxinas} de faxina</small></span>
            </button>
            {aberta === p && (
              <ul>
                {proximas.map(({ evento, funcoes }) => (
                  <li key={evento.id} style={cor(evento)}><b>{dataLonga(evento.data)}</b> {evento.titulo}{funcoes.length > 0 && ` (${funcoes.join(', ')})`}</li>
                ))}
                {!proximas.length && <li>Nenhuma escala pela frente.</li>}
                {!escalas.length && (
                  <li><button className="perigo" onClick={() => gravar({ ...dados, pessoas: dados.pessoas.filter((x) => x !== p) })}><Icone nome="fechar" />Remover nome</button></li>
                )}
              </ul>
            )}
          </article>
        )
      })}
    </>
  )
}
