export type Tema = 'auto' | 'claro' | 'escuro'

// A preferência é do aparelho, por isso fica fora dos cadastros e do backup.
const CHAVE = 'agenda-terreiro:tema'
const escuroNoAparelho = () => matchMedia('(prefers-color-scheme: dark)')

export function lerTema(): Tema {
  try {
    const t = localStorage.getItem(CHAVE)
    return t === 'claro' || t === 'escuro' ? t : 'auto'
  } catch {
    return 'auto'
  }
}

export function aplicarTema(tema: Tema = lerTema()) {
  const escuro = tema === 'escuro' || (tema === 'auto' && escuroNoAparelho().matches)
  document.documentElement.dataset.tema = escuro ? 'escuro' : 'claro'
}

export function escolherTema(tema: Tema) {
  try {
    localStorage.setItem(CHAVE, tema)
  } catch { /* sem armazenamento: vale só até fechar */ }
  aplicarTema(tema)
}

/** Aplica a escolha e, no automático, acompanha quando o aparelho muda. */
export function iniciarTema() {
  aplicarTema()
  escuroNoAparelho().addEventListener('change', () => aplicarTema())
}
