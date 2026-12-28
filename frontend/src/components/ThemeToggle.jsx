import { useState } from 'react'
import { applyTheme, getInitialTheme } from '../utils/theme.js'

export default function ThemeToggle() {
  const [theme, setTheme] = useState(getInitialTheme)

  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    applyTheme(next)
    setTheme(next)
  }

  return (
    <button type="button" className="underline opacity-70 hover:opacity-100" onClick={toggle}>
      {theme === 'dark' ? 'Light mode' : 'Dark mode'}
    </button>
  )
}
