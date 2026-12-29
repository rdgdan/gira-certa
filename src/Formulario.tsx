import { CSSProperties, FormEvent, useEffect, useRef, useState } from 'react'
import {
  Dados, Escalado, Evento, LISTA_TIPOS, TIPOS, Tipo, alternarNome, comCargo, equipe, habituais, haQuanto,
  listaCargos, nomesDe, repetir, rodizio, ultimaEscala, unicos,
} from './eventos'
import Icone from './icones'
import { CampoData, CampoHorario, mostrar } from './Seletores'

/** Quem tem o cargo da linha; sem ninguém no cargo, quem está há mais tempo sem fazer. */
function Sugestoes({ linha, evento, dados, onEscolher }: {
  linha: Escalado; evento: Evento; dados: Dados; onEscolher: (nome: string) => void
}) {
  const funcao = linha.funcao.trim()
  const membros = funcao ? comCargo(funcao, dados) : []
  const escolhidos = nomesDe(linha.pessoa).map((n) => n.toLowerCase())
  const lista = rodizio(membros.length ? membros : equipe(dados), dados.eventos, evento, funcao)
    .filter((x, i) => membros.length || i < 6 || escolhidos.includes(x.nome.toLowerCase()))
  if (!lista.length) return null
  return (
    <div className="sugestoes" ref={mostrar}>
      <span>{membros.length ? `Quem tem o cargo de ${funcao}` : `Há mais tempo sem ${evento.tipo === 'faxina' ? 'faxina' : funcao || 'escala'}`}</span>
      <div className="chips">
        {lista.map((x) => (
          <button type="button" key={x.nome} aria-pressed={escolhidos.includes(x.nome.toLowerCase())} onClick={() => onEscolher(x.nome)}>
            {x.nome}<small>{haQuanto(x.ultima, evento.data)}</small>
          </button>
        ))}
      </div>
    </div>
  )
}

export default function Formulario({ inicial, novo, dados, onSalvar, onExcluir, onFechar }: {
  inicial: Evento; novo: boolean; dados: Dados
  onSalvar: (l: Evento[]) => boolean; onExcluir: () => void; onFechar: () => void
}) {
  const [e, setE] = useState(inicial)
  const [confirmar, setConfirmar] = useState(false)
  const [intervalo, setIntervalo] = useState(0)
  const [vezes, setVezes] = useState(4)
  const [ativa, setAtiva] = useState(-1) // linha da escala que mostra as sugestões
  const set = (p: Partial<Evento>) => setE((a) => ({ ...a, ...p }))
  const linha = (i: number, p: Partial<Escalado>) =>
    set({ escala: e.escala.map((x, j) => (j === i ? { ...x, ...p } : x)) })
  const acrescentar = (funcao: string) => { set({ escala: [...e.escala, { funcao, pessoa: '' }] }); setAtiva(e.escala.length) }
  const tipo = TIPOS[e.tipo]
  // na gira valem os cargos da casa; na faxina, os lugares; nos demais, os dois
  const opcoes = e.tipo === 'faxina' ? tipo.funcoes : e.tipo === 'gira' ? listaCargos(dados) : unicos([...tipo.funcoes, ...listaCargos(dados)])
  const faltam = opcoes.filter((f) => !e.escala.some((x) => x.funcao.toLowerCase() === f.toLowerCase()))

  const trocarTipo = (t: Tipo) => {
    if (!novo) return set({ tipo: t })
    // horário e local acompanham o tipo, a menos que já tenham sido mudados
    const antes = habituais(e.tipo, dados.eventos), depois = habituais(t, dados.eventos)
    const horarioIntacto = (!e.inicio && !e.fim) || (e.inicio === antes.inicio && e.fim === antes.fim)
    set({
      tipo: t,
      ...(horarioIntacto && { inicio: depois.inicio, fim: depois.fim }),
      ...((!e.local || e.local === antes.local) && { local: depois.local }),
    })
  }

  const [descartar, setDescartar] = useState(false)
  const [falhou, setFalhou] = useState(false)
  const janela = useRef<HTMLDialogElement>(null)
  useEffect(() => janela.current?.showModal(), [])
  const alterado = intervalo > 0 || JSON.stringify(e) !== JSON.stringify(inicial)
  const fechar = () => (alterado ? setDescartar(true) : onFechar())
  const anterior = e.escala.length ? [] : ultimaEscala(e, dados.eventos)

  const enviar = (ev: FormEvent) => {
    ev.preventDefault()
    const pronto = {
      ...e,
      titulo: e.titulo.trim() || tipo.titulo,
      escala: e.escala.filter((x) => x.funcao.trim() || x.pessoa.trim()),
      atualizadoEm: Date.now(),
    }
    setFalhou(!onSalvar(repetir(pronto, novo ? intervalo : 0, vezes, () => crypto.randomUUID())))
  }

  return (
    <dialog ref={janela} className="fundo" aria-label={novo ? 'Novo cadastro' : 'Editar'}
      onCancel={(ev) => { ev.preventDefault(); fechar() }} onClose={onFechar}
      onClick={(ev) => ev.target === ev.currentTarget && fechar()}>
      <form className="painel" onSubmit={enviar}>
        <header>
          <h2>{novo ? 'Novo cadastro' : 'Editar'}</h2>
          <button type="button" className="redondo" onClick={fechar} aria-label="Fechar"><Icone nome="fechar" /></button>
        </header>
        <div className="tipos">
          {LISTA_TIPOS.map((t) => (
            <button type="button" key={t} aria-pressed={e.tipo === t} style={{ '--cor': TIPOS[t].cor } as CSSProperties} onClick={() => trocarTipo(t)}>
              {TIPOS[t].nome}
            </button>
          ))}
        </div>
        <label>Título<input value={e.titulo} onChange={(v) => set({ titulo: v.target.value })} placeholder={tipo.titulo} /></label>
        <CampoData valor={e.data} onMudar={(data) => set({ data })} eventos={dados.eventos.filter((x) => x.id !== e.id)} />
        <CampoHorario inicio={e.inicio} fim={e.fim} onMudar={set} />
        <label>Local<input value={e.local} onChange={(v) => set({ local: v.target.value })} placeholder="Salão" /></label>
        <label>Observação<textarea rows={2} value={e.obs} onChange={(v) => set({ obs: v.target.value })} placeholder="Ex.: levar roupa branca" /></label>

        {novo && (
          <div className="duas">
            <label>Repetir
              <select value={intervalo} onChange={(v) => setIntervalo(+v.target.value)}>
                <option value={0}>Não repetir</option>
                <option value={7}>Toda semana</option>
                <option value={14}>A cada 15 dias</option>
                <option value={28}>A cada 4 semanas</option>
              </select>
            </label>
            {intervalo > 0 && (
              <label>Quantas vezes
                <select value={vezes} onChange={(v) => setVezes(+v.target.value)}>
                  {[2, 3, 4, 6, 8, 12, 24].map((n) => <option key={n}>{n}</option>)}
                </select>
              </label>
            )}
          </div>
        )}

        <h3>Escala</h3>
        <datalist id="funcoes">{opcoes.map((s) => <option key={s} value={s} />)}</datalist>
        <datalist id="pessoas">{equipe(dados).map((s) => <option key={s} value={s} />)}</datalist>
        {e.escala.map((x, i) => (
          <div className="linha-escala" key={i}>
            <div className="escala">
              <input list="funcoes" aria-label="Cargo ou função" placeholder="Cargo / função" value={x.funcao} onFocus={() => setAtiva(i)} onChange={(v) => linha(i, { funcao: v.target.value })} />
              <input list="pessoas" aria-label="Quem" placeholder="Quem" value={x.pessoa} onFocus={() => setAtiva(i)} onChange={(v) => linha(i, { pessoa: v.target.value })} />
              <button type="button" className="redondo" aria-label="Remover" onClick={() => { set({ escala: e.escala.filter((_, j) => j !== i) }); setAtiva(-1) }}><Icone nome="fechar" /></button>
            </div>
            {ativa === i && <Sugestoes linha={x} evento={e} dados={dados} onEscolher={(nome) => linha(i, { pessoa: alternarNome(x.pessoa, nome) })} />}
          </div>
        ))}
        {anterior.length > 0 && (
          <button type="button" onClick={() => set({ escala: anterior })}><Icone nome="copiar" />Usar a última escala de {tipo.nome.toLowerCase()}</button>
        )}
        <div className="chips">
          {faltam.map((f) => <button type="button" key={f} onClick={() => acrescentar(f)}>+ {f}</button>)}
          <button type="button" onClick={() => acrescentar('')}>+ Outra</button>
        </div>

        <footer>
          {falhou && <p role="alert">Não foi possível salvar: armazenamento do aparelho cheio ou bloqueado.</p>}
          {descartar ? <>
            <p role="alert">Sair sem salvar as alterações?</p>
            <button type="button" className="perigo" onClick={onFechar}>Descartar</button>
            <button type="button" className="principal" onClick={() => setDescartar(false)}>Continuar editando</button>
          </> : <>
          {!novo && (confirmar
            ? <button type="button" className="perigo" onClick={onExcluir}>Confirmar exclusão</button>
            : <button type="button" className="perigo" onClick={() => setConfirmar(true)}>Excluir</button>)}
          <button className="principal">Salvar</button>
          </>}
        </footer>
      </form>
    </dialog>
  )
}
