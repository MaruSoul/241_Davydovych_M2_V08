import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { App } from './app/App'
import { store } from './app/store'
import { UiSettingsProvider } from './app/UiSettingsContext'
import './index.css'

const root = document.getElementById('root')
if (!root) throw new Error('Не знайдено #root у index.html')

createRoot(root).render(
  <StrictMode>
    <Provider store={store}>
      <UiSettingsProvider>
        <App />
      </UiSettingsProvider>
    </Provider>
  </StrictMode>,
)
