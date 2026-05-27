import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom' // IMPORT NOU
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/* BrowserRouter activează sistemul de rute în toată aplicația */}
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)