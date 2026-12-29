import { FormEvent, useState } from 'react'
import { Evento, NOME_TIPO, Tipo } from './eventos'

const SUGESTOES: Record<Tipo, string[]> = {
  evento: ['Abertura', 'Curimba', 'Cambono', 'Recepção', 'Cantina'],
  faxina: ['Salão', 'Banheiros', 'Cozinha', 'Área externa', 'Altar'],
}

export default function Formulario({ inicial, novo, onSalvar, onExcluir, onFechar }: {
  inicial: Evento; novo: boolean
  onSalvar: (e: Evento) => void; onExcluir: () => void; onFechar: () => void
}) {
  const [e, setE] = useState(inicial)
  const [confirmar, setConfirmar] = useState(false)
  const set = (p: Partial<Evento>) => setE((a) => ({ ...a, ...p }))
  const linha = (i: number, p: Partial<Evento['escala'][number]>) =>
    set({ escala: e.escala.map((x, j) => (j === i ? { ...x, ...p } : x)) })

  const enviar = (ev: FormEvent) => {
    ev.preventDefault()
    if (!e.titulo.trim()) return
    onSalvar({
      ...e,
      titulo: e.titulo.trim(),
      escala: e.escala.filter((x) => x.funcao.trim() || x.pessoa.trim()),
      atualizadoEm: Date.now(),
    })
  }

  return (
    <div className="fundo" onClick={onFechar}>
      <form className="painel" onSubmit={enviar} onClick={(ev) => ev.stopPropagation()}>
        <h2>{novo ? 'Novo cadastro' : 'Editar'}</h2>
        <div className="tipos">
          {(['evento', 'faxina'] as Tipo[]).map((t) => (
            <button type="button" key={t} className={e.tipo === t ? `ativo ${t}` : ''} onClick={() => set({ tipo: t })}>
              {NOME_TIPO[t]}
            </button>
          ))}
        </div>
        <label>Título<input required value={e.titulo} onChange={(v) => set({ titulo: v.target.value })} placeholder={e.tipo === 'faxina' ? 'Faxina do salão' : 'Gira'} /></label>
        <label>Data<input type="date" required value={e.data} onChange={(v) => set({ data: v.target.value })} /></label>
        <div className="duas">
          <label>Início<input type="time" value={e.inicio} onChange={(v) => set({ inicio: v.target.value })} /></label>
          <label>Fim<input type="time" value={e.fim} onChange={(v) => set({ fim: v.target.value })} /></label>
        </div>
        <label>Local<input value={e.local} onChange={(v) => set({ local: v.target.value })} /></label>
        <label>Observação<textarea rows={2} value={e.obs} onChange={(v) => set({ obs: v.target.value })} /></label>

        <h3>Escala</h3>
        <datalist id="funcoes">{SUGESTOES[e.tipo].map((s) => <option key={s} value={s} />)}</datalist>
        {e.escala.map((x, i) => (
          <div className="escala" key={i}>
            <input list="funcoes" aria-label="Função" placeholder="Função" value={x.funcao} onChange={(v) => linha(i, { funcao: v.target.value })} />
            <input aria-label="Pessoa" placeholder="Quem" value={x.pessoa} onChange={(v) => linha(i, { pessoa: v.target.value })} />
            <button type="button" aria-label="Remover" onClick={() => set({ escala: e.escala.filter((_, j) => j !== i) })}>✕</button>
          </div>
        ))}
        <button type="button" onClick={() => set({ escala: [...e.escala, { funcao: '', pessoa: '' }] })}>+ Pessoa</button>

        <div className="acoes">
          {!novo && (confirmar
            ? <button type="button" className="perigo" onClick={onExcluir}>Confirmar exclusão</button>
            : <button type="button" className="perigo" onClick={() => setConfirmar(true)}>Excluir</button>)}
          <span />
          <button type="button" onClick={onFechar}>Cancelar</button>
          <button className="principal">Salvar</button>
        </div>
      </form>
    </div>
  )
}
