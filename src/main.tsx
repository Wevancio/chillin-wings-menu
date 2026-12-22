import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { Privacidad } from './privacidad.tsx'

const privacidad = new URLSearchParams(location.search).has('privacidad')
if (privacidad) document.title = 'Aviso de privacidad · Chillin Wings'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {privacidad ? <Privacidad /> : <App />}
  </StrictMode>,
)
