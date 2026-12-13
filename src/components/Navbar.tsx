import React, { useState } from 'react'
import { usePersonalization } from '../context/personalizationStore'
import { useAppFeedback } from '../context/appFeedbackStore'
import { Home as HomeIcon, ListMusic, PlusCircle, Sun, Moon, Search, X } from 'lucide-react'
import logoHcc from '../assets/logo-de-hcc.svg'

interface NavbarProps {
  searchQuery: string
  setSearchQuery: (query: string) => void
  currentRoute: string
  onNavigate: (route: string) => void
}

export const Navbar: React.FC<NavbarProps> = ({
  searchQuery,
  setSearchQuery,
  currentRoute,
  onNavigate,
}) => {
  const { theme, toggleTheme } = usePersonalization()
  const { serviceCount } = useAppFeedback()
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)

  const isHome = currentRoute === '' || currentRoute === '#/'
  const showMobileSearch = isHome || mobileSearchOpen || searchQuery.length > 0

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value
    setSearchQuery(val)
    if (!isHome && val.trim().length > 0) {
      onNavigate('#/')
    }
  }

  const handleLinkClick = (e: React.MouseEvent, route: string) => {
    e.preventDefault()
    onNavigate(route)
  }

  const linkClass = (route: string) => {
    const isActive = currentRoute === route || (route === '#/' && currentRoute === '')
    return `relative flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold transition-all duration-200 whitespace-nowrap ${
      isActive
        ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
    }`
  }

  const mobileLinkClass = (route: string) => {
    const isActive = currentRoute === route || (route === '#/' && currentRoute === '')
    return `relative flex items-center justify-center w-10 h-10 rounded-xl transition-all ${
      isActive
        ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/25'
        : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
    }`
  }

  return (
    <nav className="sticky top-0 z-40 border-b border-gray-200 dark:border-gray-800 bg-white/85 dark:bg-gray-900/85 backdrop-blur-md transition-colors duration-300 print:hidden">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 sm:h-16 gap-2 sm:gap-4">
          {/* Logo / Brand */}
          <div className="shrink-0 flex items-center">
            <a
              href="#/"
              onClick={e => handleLinkClick(e, '#/')}
              className="flex items-center gap-2.5 text-lg sm:text-xl font-extrabold tracking-tight bg-gradient-to-r from-blue-700 to-indigo-600 dark:from-blue-400 dark:to-sky-300 bg-clip-text text-transparent"
            >
              <img src={logoHcc} alt="HCC Logo" className="w-7 h-7 shrink-0 dark:invert" />
              <span className="hidden lg:inline">Hechos Comunidad Cristiana</span>
              <span className="lg:hidden">HCC</span>
            </a>
          </div>

          {/* Desktop / Tablet Navigation Links */}
          <div className="hidden md:flex items-center gap-1.5">
            <a href="#/" onClick={e => handleLinkClick(e, '#/')} className={linkClass('#/')}>
              <HomeIcon className="w-4 h-4" />
              <span>Inicio</span>
            </a>
            <a
              href="#/service-list"
              onClick={e => handleLinkClick(e, '#/service-list')}
              className={linkClass('#/service-list')}
            >
              <ListMusic className="w-4 h-4" />
              <span>Listado de Servicio</span>
              {serviceCount > 0 && (
                <span
                  className={`ml-0.5 px-1.5 py-0.5 text-[11px] font-bold rounded-full leading-none tabular-nums ${
                    currentRoute === '#/service-list'
                      ? 'bg-white/25 text-white'
                      : 'bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300'
                  }`}
                >
                  {serviceCount}
                </span>
              )}
            </a>
            <a
              href="#/add-song"
              onClick={e => handleLinkClick(e, '#/add-song')}
              className={linkClass('#/add-song')}
            >
              <PlusCircle className="w-4 h-4" />
              <span>Agregar</span>
            </a>
          </div>

          {/* Right Controls: Desktop Search + Mobile Nav Icons + Theme Toggle */}
          <div className="flex items-center gap-1.5 sm:gap-2 justify-end">
            {/* Desktop Search */}
            <div className="hidden md:block relative w-52 lg:w-64">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                <Search className="h-4 w-4 text-gray-400" />
              </span>
              <input
                type="text"
                placeholder="Buscar canciones..."
                value={searchQuery}
                onChange={handleSearchChange}
                aria-label="Buscar canciones"
                className="w-full pl-9 pr-8 py-2 border border-gray-200 dark:border-gray-700 rounded-full bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute inset-y-0 right-0 flex items-center pr-2.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                  aria-label="Limpiar búsqueda"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Mobile Nav Icons */}
            <div className="flex md:hidden items-center gap-1">
              {!isHome && (
                <button
                  type="button"
                  onClick={() => setMobileSearchOpen(prev => !prev)}
                  className="flex items-center justify-center w-10 h-10 rounded-xl text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                  aria-label="Buscar canciones"
                  title="Buscar"
                >
                  <Search className="w-5 h-5" />
                </button>
              )}
              <a
                href="#/"
                onClick={e => handleLinkClick(e, '#/')}
                title="Inicio"
                aria-label="Inicio"
                className={mobileLinkClass('#/')}
              >
                <HomeIcon className="w-5 h-5" />
              </a>
              <a
                href="#/service-list"
                onClick={e => handleLinkClick(e, '#/service-list')}
                title="Listado de Servicio"
                aria-label="Listado de Servicio"
                className={mobileLinkClass('#/service-list')}
              >
                <ListMusic className="w-5 h-5" />
                {serviceCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 flex items-center justify-center text-[10px] font-bold rounded-full bg-emerald-500 text-white shadow-sm tabular-nums">
                    {serviceCount}
                  </span>
                )}
              </a>
              <a
                href="#/add-song"
                onClick={e => handleLinkClick(e, '#/add-song')}
                title="Agregar Acordes"
                aria-label="Agregar Acordes"
                className={mobileLinkClass('#/add-song')}
              >
                <PlusCircle className="w-5 h-5" />
              </a>
            </div>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="flex items-center justify-center w-10 h-10 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all shrink-0"
              aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              title={theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}
            >
              {theme === 'dark' ? (
                <Sun className="w-5 h-5 text-amber-400" />
              ) : (
                <Moon className="w-5 h-5 text-indigo-600" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Full-Width Search Row */}
        {showMobileSearch && (
          <div className="md:hidden pb-3 pt-0.5">
            <div className="relative w-full">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none">
                <Search className="h-4 w-4 text-gray-400" />
              </span>
              <input
                type="text"
                placeholder="Buscar por nombre o autor..."
                value={searchQuery}
                onChange={handleSearchChange}
                aria-label="Buscar canciones"
                className="w-full pl-10 pr-9 py-2 border border-gray-200 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                  aria-label="Limpiar búsqueda"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  )
}
