import { useState } from 'react'
import Icon from './Icon.jsx'
import { applyTheme, getInitialTheme } from '../utils/theme.js'

export default function ThemeToggle() {
  const [theme, setTheme] = useState(getInitialTheme)

  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    applyTheme(next)
    setTheme(next)
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Switch between light and dark theme"
      className="inline-flex h-9 w-9 items-center justify-center rounded text-muted transition-colors duration-100 hover:bg-base-200 hover:text-base-content"
    >
      <Icon name={theme === 'dark' ? 'light_mode' : 'dark_mode'} />
    </button>
  )
}
