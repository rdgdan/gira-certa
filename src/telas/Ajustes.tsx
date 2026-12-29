import { ChangeEvent, useState } from 'react'
import { salvarBackup } from '../exportar'
import { escolherTema, lerTema } from '../tema'
import { Dados, juntarCargos, lerDados, mesclar, ultimoBackup, unicos } from '../eventos'

export default function Ajustes({ dados, gravar, avisar }: { dados: Dados; gravar: (d: Dados) => boolean; avisar: (s: string) => void }) {
  const importar = async (ev: ChangeEvent<HTMLInputElement>) => {
    const arquivo = ev.target.files?.[0]
    ev.target.value = ''
    if (!arquivo) return
    try {
      const novo = lerDados(JSON.parse(await arquivo.text()))
      if (!novo.eventos.length && !novo.pessoas.length) throw new Error('vazio')
      const junto = {
        casa: dados.casa || novo.casa,
        recado: dados.recado || novo.recado,
        cargos: juntarCargos(dados.cargos, novo.cargos),
        cargosDaCasa: dados.cargosDaCasa || novo.cargosDaCasa ? unicos([...(dados.cargosDaCasa ?? []), ...(novo.cargosDaCasa ?? [])]) : undefined,
        pessoas: [...new Set([...dados.pessoas, ...novo.pessoas])],
        eventos: mesclar(dados.eventos, novo.eventos),
      }
      if (gravar(junto)) avisar(`Backup importado: ${novo.eventos.length} atividade(s).`)
    } catch {
      avisar('Arquivo de backup inválido.')
    }
  }
  const ultimo = ultimoBackup()
  const [tema, setTema] = useState(lerTema)
  return (
    <>
      <section className="cartao">
        <h4>Sua casa</h4>
        <label>Nome, que aparece no topo e nos PDFs
          <input value={dados.casa} onChange={(e) => gravar({ ...dados, casa: e.target.value })} placeholder="Gira Certa" />
        </label>
        <label>Recado que vai em todos os PDFs
          <textarea rows={3} value={dados.recado ?? ''} onChange={(e) => gravar({ ...dados, recado: e.target.value })} placeholder="Ex.: chegar 30 minutos antes, de roupa branca" />
        </label>
      </section>
      <section className="cartao">
        <h4>Aparência</h4>
        <div className="chips">
          {([['auto', 'Automático'], ['claro', 'Claro'], ['escuro', 'Escuro']] as const).map(([id, nome]) => (
            <button type="button" key={id} aria-pressed={tema === id} onClick={() => { escolherTema(id); setTema(id) }}>{nome}</button>
          ))}
        </div>
        <p>Automático acompanha o tema do celular.</p>
      </section>
      <section className="cartao">
        <h4>Backup</h4>
        <p>Os cadastros ficam só neste aparelho. {ultimo ? `Último backup: ${new Date(ultimo).toLocaleDateString('pt-BR')}.` : 'Nenhum backup salvo ainda.'}</p>
        <div className="ferramentas">
          <button onClick={() => { salvarBackup(dados); avisar('Backup salvo. Guarde uma cópia fora do aparelho.') }}>Salvar backup</button>
          <label className="botao">Importar backup<input type="file" accept=".json,application/json" hidden onChange={importar} /></label>
        </div>
      </section>
      <section className="cartao">
        <h4>Instalar no celular</h4>
        <p>No Android, abra no Chrome, toque no menu ⋮ e escolha <b>Instalar app</b>.</p>
      </section>
    </>
  )
}
