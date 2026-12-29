import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import '@fontsource/fraunces/latin-600.css'
import '@fontsource/nunito/latin-400.css'
import '@fontsource/nunito/latin-700.css'
import App from './App'
import './estilo.css'
import { iniciarTema } from './tema'

iniciarTema()
registerSW({ immediate: true })
createRoot(document.getElementById('root')!).render(<App />)
