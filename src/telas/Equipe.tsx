import { FormEvent, useState } from 'react'
import { cor } from '../Cartao'
import { Dados, cargosDe, dataLonga, equipe, escalasDe, haQuanto, iso, listaCargos, ultimaVez, unicos } from '../eventos'
import Icone from '../icones'

const SUGERIDOS = ['Pai Pequeno', 'Mãe Pequena', 'Ogã', 'Cambono', 'Curimba', 'Porteira', 'Defumação', 'Recepção']

export default function Equipe({ dados, gravar }: { dados: Dados; gravar: (d: Dados) => void }) {
  const [nome, setNome] = useState('')
  const [aberta, setAberta] = useState('')
  const [outro, setOutro] = useState('')
  const hoje = iso(new Date())
  const todos = equipe(dados)
  const opcoes = unicos([...listaCargos(dados), ...SUGERIDOS])

  const abrir = (p: string) => { setAberta(p); setOutro('') }
  const adicionar = (ev: FormEvent) => {
    ev.preventDefault()
    const n = nome.trim()
    if (!n) return
    const existente = todos.find((p) => p.toLowerCase() === n.toLowerCase())
    if (!existente) gravar({ ...dados, pessoas: [...dados.pessoas, n] })
    abrir(existente ?? n) // já abre para marcar os cargos
    setNome('')
  }
  const definir = (p: string, cargos: string[]) => gravar({ ...dados, cargos: { ...dados.cargos, [p.toLowerCase()]: unicos(cargos) } })
  const remover = (p: string) => {
    const cargos = { ...dados.cargos }
    delete cargos[p.toLowerCase()]
    gravar({ ...dados, cargos, pessoas: dados.pessoas.filter((x) => x.toLowerCase() !== p.toLowerCase()) })
  }

  return (
    <>
      <form className="cartao linha" onSubmit={adicionar}>
        <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Nome de quem participa" aria-label="Nome" />
        <button className="principal">Adicionar</button>
      </form>
      {!todos.length && <p className="vazio">Cadastre as pessoas e os cargos para escolher na hora de montar a escala.</p>}
      {todos.map((p) => {
        const meus = cargosDe(p, dados)
        const escalas = escalasDe(p, dados.eventos)
        const proximas = escalas.filter((x) => x.evento.data >= hoje)
        const faxina = ultimaVez(p, dados.eventos, { id: '', data: hoje, tipo: 'faxina' }, '')
        return (
          <article key={p} className="cartao pessoa">
            <button className="cabeca" aria-expanded={aberta === p} onClick={() => abrir(aberta === p ? '' : p)}>
              <span className="avatar">{p.charAt(0).toUpperCase()}</span>
              <span>
                <b>{p}</b>
                {meus.length > 0 && <em>{meus.join(' · ')}</em>}
                <small>{proximas.length} {proximas.length === 1 ? 'escala' : 'escalas'} pela frente · {faxina ? `última faxina ${haQuanto(faxina, hoje)}` : 'sem faxina registrada'}</small>
              </span>
            </button>
            {aberta === p && (
              <>
                <div className="ficha">
                  <span>Cargos na casa</span>
                  <div className="chips">
                    {opcoes.map((c) => {
                      const tem = meus.some((m) => m.toLowerCase() === c.toLowerCase())
                      return (
                        <button type="button" key={c} aria-pressed={tem}
                          onClick={() => definir(p, tem ? meus.filter((m) => m.toLowerCase() !== c.toLowerCase()) : [...meus, c])}>{c}</button>
                      )
                    })}
                  </div>
                  <form className="linha" onSubmit={(ev) => { ev.preventDefault(); definir(p, [...meus, outro]); setOutro('') }}>
                    <input value={outro} onChange={(e) => setOutro(e.target.value)} placeholder="Outro cargo" aria-label="Outro cargo" />
                    <button>Incluir</button>
                  </form>
                </div>
                <ul>
                  {proximas.map(({ evento, funcoes }) => (
                    <li key={evento.id} style={cor(evento)}><b>{dataLonga(evento.data)}</b> {evento.titulo}{funcoes.length > 0 && ` (${funcoes.join(', ')})`}</li>
                  ))}
                  {!proximas.length && <li>Nenhuma escala pela frente.</li>}
                  {!escalas.length && (
                    <li><button className="perigo" onClick={() => remover(p)}><Icone nome="fechar" />Remover nome</button></li>
                  )}
                </ul>
              </>
            )}
          </article>
        )
      })}
    </>
  )
}
