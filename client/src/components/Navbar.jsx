import './Navbar.css'
import { useEffect, useRef, useState } from 'react'
import { readSetting, saveSetting } from '../utils/storage.js'

function getInitialTheme() {
  const saved = readSetting('theme')
  if (saved === 'dark' || saved === 'light') return saved === 'dark'
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

export default function Navbar({ content, navigation }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const [dark, setDark] = useState(getInitialTheme)
  const moreRef = useRef(null)
  const moreToggleRef = useRef(null)

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  }, [dark])

  useEffect(() => {
    function handlePointerDown(event) {
      if (moreOpen && !moreRef.current?.contains(event.target)) {
        setMoreOpen(false)
        moreToggleRef.current?.focus()
      }
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape' && moreOpen) {
        event.preventDefault()
        setMoreOpen(false)
        moreToggleRef.current?.focus()
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [moreOpen])

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    function handleSystemTheme(event) {
      if (!readSetting('theme')) {
        setDark(event.matches)
      }
    }
    media.addEventListener('change', handleSystemTheme)
    return () => media.removeEventListener('change', handleSystemTheme)
  }, [])

  function closeNavigation() {
    setMenuOpen(false)
    setMoreOpen(false)
  }

  function toggleTheme() {
    setDark((current) => {
      const next = !current
      saveSetting('theme', next ? 'dark' : 'light')
      return next
    })
  }

  return (
    <header className="navbar">
      <a href="#home" className="brand" onClick={closeNavigation}>
        <span className="brand-mark">{content.brandMark}</span>
        <span>
          <strong>{content.brand}</strong>
          <small>{content.district}</small>
        </span>
      </a>

      <button
        type="button"
        className="menu-toggle"
        onClick={() => setMenuOpen((isOpen) => !isOpen)}
        aria-label={content.toggleNavigation}
        aria-expanded={menuOpen}
        aria-controls="primary-navigation"
      >
        {menuOpen ? '✕' : '☰'}
      </button>

      <nav
        id="primary-navigation"
        aria-label={content.mainNavigation}
        className={menuOpen ? 'nav-links open' : 'nav-links'}
      >
        {navigation.primary.map(({ label, id }) => (
          <a key={id} href={`#${id}`} onClick={closeNavigation}>
            {label}
          </a>
        ))}

        <div ref={moreRef} className={`more-menu${moreOpen ? ' is-open' : ''}`}>
          <button
            ref={moreToggleRef}
            type="button"
            className="more-toggle"
            aria-expanded={moreOpen}
            aria-controls="more-navigation"
            onClick={() => setMoreOpen((isOpen) => !isOpen)}
          >
            {content.more} <span aria-hidden="true">▾</span>
          </button>
          <div
            id="more-navigation"
            className="more-dropdown"
            hidden={!moreOpen}
          >
            {navigation.more.map(({ label, id }) => (
              <a key={id} href={`#${id}`} onClick={closeNavigation}>
                {label}
              </a>
            ))}
          </div>
        </div>

        <button
          type="button"
          className="theme-toggle"
          onClick={toggleTheme}
          aria-label={
            dark ? content.switchToLightMode : content.switchToDarkMode
          }
          aria-pressed={dark}
        >
          {dark ? '☀️' : '🌙'}
        </button>
      </nav>
    </header>
  )
}
