import { useEffect, useState } from 'react'

const navigation = [
  ['About', 'about'],
  ['Disciplines', 'disciplines'],
  ['Training', 'training'],
  ['Dojos', 'dojos'],
  ['Camps', 'camps'],
  ['Testimonials', 'testimonials'],
  ['Gallery', 'gallery'],
  ['Videos', 'videos'],
]

const moreNavigation = [
  ['Teachers', 'teachers'],
  ['Find Us', 'location'],
  ['News', 'news'],
  ['Live Updates', 'live-updates'],
  ['Achievements', 'achievements'],
  ['FAQs', 'faqs'],
  ['Contact Us', 'contact'],
]

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const [dark, setDark] = useState(false)

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  }, [dark])

  function closeNavigation() {
    setMenuOpen(false)
    setMoreOpen(false)
  }

  return (
    <header className="navbar">
      <a href="#home" className="brand" onClick={closeNavigation}>
        <span className="brand-mark">KW</span>
        <span>
          <strong>KENDRAPARA WUSHU</strong>
          <small>District Wushu Association</small>
        </span>
      </a>

      <button
        type="button"
        className="menu-toggle"
        onClick={() => setMenuOpen((isOpen) => !isOpen)}
        aria-label="Toggle navigation"
        aria-expanded={menuOpen}
        aria-controls="primary-navigation"
      >
        {menuOpen ? '✕' : '☰'}
      </button>

      <nav
        id="primary-navigation"
        aria-label="Main navigation"
        className={menuOpen ? 'nav-links open' : 'nav-links'}
      >
        {navigation.map(([name, id]) => (
          <a key={id} href={`#${id}`} onClick={closeNavigation}>
            {name}
          </a>
        ))}

        <div className={`more-menu${moreOpen ? ' is-open' : ''}`}>
          <button
            type="button"
            className="more-toggle"
            aria-expanded={moreOpen}
            aria-controls="more-navigation"
            onClick={() => setMoreOpen((isOpen) => !isOpen)}
          >
            More <span aria-hidden="true">▾</span>
          </button>
          <div
            id="more-navigation"
            className="more-dropdown"
            hidden={!moreOpen}
          >
            {moreNavigation.map(([name, id]) => (
              <a key={id} href={`#${id}`} onClick={closeNavigation}>
                {name}
              </a>
            ))}
          </div>
        </div>

        <button
          type="button"
          className="theme-toggle"
          onClick={() => setDark(!dark)}
          aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-pressed={dark}
        >
          {dark ? '☀️' : '🌙'}
        </button>
      </nav>
    </header>
  )
}
