/**
 * @file main.tsx
 * @description React application entry point. Mounts the App component into the DOM.
 * Fonts are imported here to ensure they are bundled with the renderer.
 */

import React from 'react'
import ReactDOM from 'react-dom/client'
import '@fontsource/geist/400.css'
import '@fontsource/geist/500.css'
import '@fontsource/geist/600.css'
import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import '@fontsource/jetbrains-mono/400.css'
import '@fontsource/jetbrains-mono/500.css'
import 'material-symbols/outlined.css'
import './index.css'
import App from './App'

const rootElement = document.getElementById('root')

if (!rootElement) {
    throw new Error('Root element #root not found. Check your index.html file.')
}

ReactDOM.createRoot(rootElement).render(
    <React.StrictMode>
        <App />
    </React.StrictMode>
)
