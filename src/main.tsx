import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'
import App from './App'

try { document.documentElement.dataset.theme = localStorage.getItem('ledgerly:theme') === 'dark' ? 'dark' : 'light' } catch { /* ignore */ }
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
