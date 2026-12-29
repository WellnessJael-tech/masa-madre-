import { createRoot } from 'react-dom/client'
import './styles.css'
import { App } from './App.jsx'
import { EmpleadoPortal } from './EmpleadoPortal.jsx'

const m = window.location.pathname.match(/^\/empleado\/([a-f0-9]+)/i)
createRoot(document.getElementById('root')).render(m ? <EmpleadoPortal token={m[1]} /> : <App />)
