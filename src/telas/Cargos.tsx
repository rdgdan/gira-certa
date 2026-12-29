import { FormEvent, useState } from 'react'
import { Dados, cargosDe, comCargo, criarCargo, definirCargos, equipe, excluirCargo, listaCargos, renomearCargo } from '../eventos'
import Icone from '../icones'

export default function Cargos({ dados, gravar }: { dados: Dados; gravar: (d: Dados) => boolean }) {
  const [novo, setNovo] = useState('')
  const [aberto, setAberto] = useState('')
  const [nome, setNome] = useState('') // campo de renomear
  const [confirmar, setConfirmar] = useState(false)
  const cargos = listaCargos(dados)
  const pessoas = equipe(dados)
  const abrir = (c: string) => { setAberto(c); setNome(c); setConfirmar(false) }

  const adicionar = (ev: FormEvent) => {
    ev.preventDefault()
    const n = novo.trim()
    if (!n) return
    const existente = cargos.find((c) => c.toLowerCase() === n.toLowerCase())
    if (!existente) gravar(criarCargo(dados, n))
    abrir(existente ?? n) // já abre para marcar as pessoas
    setNovo('')
  }

  return (
    <>
      <form className="cartao linha" onSubmit={adicionar}>
        <input value={novo} onChange={(e) => setNovo(e.target.value)} placeholder="Novo cargo" aria-label="Novo cargo" />
        <button className="principal">Adicionar</button>
      </form>
      {!cargos.length && <p className="vazio">Nenhum cargo. Adicione os que a casa usa.</p>}
      {cargos.map((c) => {
        const quem = comCargo(c, dados)
        return (
          <article key={c} className="cartao pessoa">
            <button className="cabeca" aria-expanded={aberto === c} onClick={() => abrir(aberto === c ? '' : c)}>
              <span className="avatar"><Icone nome="cargos" /></span>
              <span><b>{c}</b><small>{quem.join(', ') || 'Ninguém ainda'}</small></span>
            </button>
            {aberto === c && (
              <div className="ficha">
                <span>Quem tem este cargo</span>
                {!pessoas.length && <small>Cadastre as pessoas na aba Equipe.</small>}
                <div className="chips">
                  {pessoas.map((p) => {
                    const tem = quem.includes(p)
                    const meus = cargosDe(p, dados)
                    return (
                      <button type="button" key={p} aria-pressed={tem}
                        onClick={() => gravar(definirCargos(dados, p, tem ? meus.filter((x) => x.toLowerCase() !== c.toLowerCase()) : [...meus, c]))}>{p}</button>
                    )
                  })}
                </div>
                <span>Nome do cargo</span>
                <form className="linha" onSubmit={(ev) => {
                  ev.preventDefault()
                  const n = nome.trim()
                  if (n && n !== c && gravar(renomearCargo(dados, c, n, Date.now()))) abrir(n)
                }}>
                  <input value={nome} onChange={(e) => setNome(e.target.value)} aria-label="Nome do cargo" />
                  <button>Renomear</button>
                </form>
                <button type="button" className={confirmar ? 'perigo confirmar' : 'perigo'}
                  onClick={() => { if (!confirmar) setConfirmar(true); else if (gravar(excluirCargo(dados, c))) abrir('') }}>
                  <Icone nome="fechar" />{confirmar ? 'Toque de novo para excluir' : 'Excluir cargo'}
                </button>
              </div>
            )}
          </article>
        )
      })}
    </>
  )
}
