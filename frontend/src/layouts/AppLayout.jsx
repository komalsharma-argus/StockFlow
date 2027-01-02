import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { TasksProvider } from '../tasks/TasksContext.jsx'
import Header from '../components/shell/Header.jsx'
import IconRail from '../components/shell/IconRail.jsx'
import MobileNav from '../components/shell/MobileNav.jsx'
import NotesPanel from '../components/shell/NotesPanel.jsx'
import WelcomeLine from '../components/shell/WelcomeLine.jsx'

// The frame around every logged-in page: header, icon rail, welcome line, notes panel.
export default function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [notesOpen, setNotesOpen] = useState(false)

  return (
    <TasksProvider>
      <div className="flex min-h-screen flex-col bg-base-100 text-base-content">
        <Header onOpenMenu={() => setMenuOpen(true)} onOpenNotes={() => setNotesOpen(true)} />
        <div className="flex flex-1">
          <IconRail />
          <main className="min-w-0 flex-1 px-4 py-4 md:px-6">
            <WelcomeLine />
            <Outlet />
          </main>
        </div>
        <MobileNav open={menuOpen} onClose={() => setMenuOpen(false)} />
        <NotesPanel open={notesOpen} onClose={() => setNotesOpen(false)} />
      </div>
    </TasksProvider>
  )
}
