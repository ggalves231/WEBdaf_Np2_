import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './tema-escuro.css'
import App from './App.jsx'
import { lerTemaSalvo } from './hooks/useTema'

// Aplica o tema salvo antes da primeira pintura, para a tela não "piscar" no claro.
document.documentElement.classList.toggle('dark', lerTemaSalvo() === 'escuro')

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
