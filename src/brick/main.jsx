import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../index.css'
import BrickApp from './BrickApp.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrickApp />
  </StrictMode>,
)
