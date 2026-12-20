import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

// Note: StrictMode is intentionally omitted — its dev-only double-invocation
// would run the game loop interval twice per tick.
ReactDOM.createRoot(document.getElementById('root')!).render(<App />)
