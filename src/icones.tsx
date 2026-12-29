const CAMINHOS = {
  relogio: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3.5 2',
  cargos: 'M12 14a5.5 5.5 0 100-11 5.5 5.5 0 000 11zM8.5 12.8L7 21l5-2.8 5 2.8-1.5-8.2',
  agenda: 'M7 3v4M17 3v4M4 9h16M5 5h14a1 1 0 011 1v13a1 1 0 01-1 1H5a1 1 0 01-1-1V6a1 1 0 011-1z',
  equipe: 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM3 20c0-3.5 2.7-6 6-6s6 2.500 6 6M16 4.5a3.5 3.5 0 010 6.5M18 14.500c2 .9 3 2.900 3 5.500',
  ajustes: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 5a2 2 0 100 4 2 2 0 000-4zM8 15a2 2 0 100 4 2 2 0 000-4z',
  mais: 'M12 5v14M5 12h14',
  voltar: 'M15 5l-7 7 7 7',
  avancar: 'M9 5l7 7-7 7',
  editar: 'M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4',
  enviar: 'M21 4L3 11l7 3 3 7 8-17zM10 14l5-5',
  pdf: 'M7 3h7l5 5v13H7a2 2 0 01-2-2V5a2 2 0 012-2zM14 3v5h5M9 14h6M9 17h4',
  sino: 'M6 16V11a6 6 0 0112 0v5l2 2H4l2-2zM10 21h4',
  copiar: 'M9 9h11v11H9zM5 15H4V4h11v1',
  fechar: 'M6 6l12 12M18 6L6 18',
}
export default function Icone({ nome }: { nome: keyof typeof CAMINHOS }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={CAMINHOS[nome]} />
    </svg>
  )
}
