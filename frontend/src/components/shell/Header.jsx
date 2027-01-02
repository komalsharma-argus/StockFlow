import Icon from '../Icon.jsx'
import ThemeToggle from '../ThemeToggle.jsx'
import SearchBox from './SearchBox.jsx'
import ProfileMenu from './ProfileMenu.jsx'
import { useTasks } from '../../tasks/TasksContext.jsx'

// 56px header: wordmark at the left, search in the middle, theme, notes and profile at the right.
export default function Header({ onOpenMenu, onOpenNotes }) {
  const { openCount } = useTasks()

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-base-300 bg-base-100 px-2 md:gap-4 md:px-4">
      <div className="flex shrink-0 items-center gap-1 md:gap-3">
        <button
          type="button"
          aria-label="Open navigation"
          onClick={onOpenMenu}
          className="inline-flex h-9 w-9 items-center justify-center rounded text-muted hover:bg-base-200 md:hidden"
        >
          <Icon name="menu" />
        </button>
        <span className="wordmark text-[22px] leading-7">StockFlow</span>
      </div>

      <SearchBox />

      <div className="flex shrink-0 items-center gap-1">
        <ThemeToggle />
        <button
          type="button"
          aria-label={openCount > 0 ? `Open notes and tasks, ${openCount} open` : 'Open notes and tasks'}
          onClick={onOpenNotes}
          className="relative inline-flex h-9 w-9 items-center justify-center rounded text-muted transition-colors duration-100 hover:bg-base-200 hover:text-base-content"
        >
          <Icon name="edit_note" />
          {openCount > 0 && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-primary" />}
        </button>
        <ProfileMenu />
      </div>
    </header>
  )
}
