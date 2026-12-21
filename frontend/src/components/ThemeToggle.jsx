import { useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import { applyTheme, getInitialTheme } from '../utils/theme.js'

export default function ThemeToggle() {
  const [theme, setTheme] = useState(getInitialTheme)

  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    applyTheme(next)
    setTheme(next)
  }

  return (
    <button type="button" className="btn btn-ghost btn-circle" onClick={toggle} aria-label="Toggle dark mode">
      {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  )
}
