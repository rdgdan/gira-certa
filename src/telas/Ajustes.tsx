import { ChangeEvent } from 'react'
import { baixar } from '../exportar'
import { Dados, iso, lerDados, mesclar } from '../eventos'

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
        pessoas: [...new Set([...dados.pessoas, ...novo.pessoas])],
        eventos: mesclar(dados.eventos, novo.eventos),
      }
      if (gravar(junto)) avisar(`Backup importado: ${novo.eventos.length} atividade(s).`)
    } catch {
      avisar('Arquivo de backup inválido.')
    }
  }
  return (
    <>
      <section className="cartao">
        <h4>Nome da casa</h4>
        <label>Aparece no topo e nos PDFs
          <input value={dados.casa} onChange={(e) => gravar({ ...dados, casa: e.target.value })} placeholder="Agenda do Terreiro" />
        </label>
      </section>
      <section className="cartao">
        <h4>Backup</h4>
        <p>Os cadastros ficam só neste aparelho. Salve um backup de vez em quando.</p>
        <div className="ferramentas">
          <button onClick={() => baixar(new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json' }), `agenda-${iso(new Date())}.json`)}>Salvar backup</button>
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
