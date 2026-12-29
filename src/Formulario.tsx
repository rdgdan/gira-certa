import { FormEvent, useEffect, useRef, useState } from 'react'
import { Evento, LISTA_TIPOS, TIPOS, repetir, ultimaEscala } from './eventos'
import Icone from './icones'

export default function Formulario({ inicial, novo, pessoas, eventos, onSalvar, onExcluir, onFechar }: {
  inicial: Evento; novo: boolean; pessoas: string[]; eventos: Evento[]
  onSalvar: (l: Evento[]) => boolean; onExcluir: () => void; onFechar: () => void
}) {
  const [e, setE] = useState(inicial)
  const [confirmar, setConfirmar] = useState(false)
  const [intervalo, setIntervalo] = useState(0)
  const [vezes, setVezes] = useState(4)
  const set = (p: Partial<Evento>) => setE((a) => ({ ...a, ...p }))
  const linha = (i: number, p: Partial<Evento['escala'][number]>) =>
    set({ escala: e.escala.map((x, j) => (j === i ? { ...x, ...p } : x)) })
  const tipo = TIPOS[e.tipo]
  const faltam = tipo.funcoes.filter((f) => !e.escala.some((x) => x.funcao === f))

  const [descartar, setDescartar] = useState(false)
  const [falhou, setFalhou] = useState(false)
  const janela = useRef<HTMLDialogElement>(null)
  useEffect(() => janela.current?.showModal(), [])
  const alterado = intervalo > 0 || JSON.stringify(e) !== JSON.stringify(inicial)
  const fechar = () => (alterado ? setDescartar(true) : onFechar())
  const anterior = e.escala.length ? [] : ultimaEscala(e, eventos)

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
            <button type="button" key={t} aria-pressed={e.tipo === t} style={{ '--cor': TIPOS[t].cor } as React.CSSProperties} onClick={() => set({ tipo: t })}>
              {TIPOS[t].nome}
            </button>
          ))}
        </div>
        <label>Título<input value={e.titulo} onChange={(v) => set({ titulo: v.target.value })} placeholder={tipo.titulo} /></label>
        <label>Data<input type="date" required value={e.data} onChange={(v) => set({ data: v.target.value })} /></label>
        <div className="duas">
          <label>Início<input type="time" value={e.inicio} onChange={(v) => set({ inicio: v.target.value })} /></label>
          <label>Fim<input type="time" value={e.fim} onChange={(v) => set({ fim: v.target.value })} /></label>
        </div>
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
        <datalist id="funcoes">{tipo.funcoes.map((s) => <option key={s} value={s} />)}</datalist>
        <datalist id="pessoas">{pessoas.map((s) => <option key={s} value={s} />)}</datalist>
        {e.escala.map((x, i) => (
          <div className="escala" key={i}>
            <input list="funcoes" aria-label="Função" placeholder="Função" value={x.funcao} onChange={(v) => linha(i, { funcao: v.target.value })} />
            <input list="pessoas" aria-label="Quem" placeholder="Quem" value={x.pessoa} onChange={(v) => linha(i, { pessoa: v.target.value })} />
            <button type="button" className="redondo" aria-label="Remover" onClick={() => set({ escala: e.escala.filter((_, j) => j !== i) })}><Icone nome="fechar" /></button>
          </div>
        ))}
        {anterior.length > 0 && (
          <button type="button" onClick={() => set({ escala: anterior })}><Icone nome="copiar" />Usar a última escala de {tipo.nome.toLowerCase()}</button>
        )}
        <div className="chips">
          {faltam.map((f) => <button type="button" key={f} onClick={() => set({ escala: [...e.escala, { funcao: f, pessoa: '' }] })}>+ {f}</button>)}
          <button type="button" onClick={() => set({ escala: [...e.escala, { funcao: '', pessoa: '' }] })}>+ Outra</button>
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
