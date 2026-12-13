import React from 'react'

export const Footer: React.FC = () => {
  const currentYear = new Date().getFullYear()
  return (
    <footer className="border-t border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 transition-colors duration-300 py-5 mt-auto print:hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
        <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
          &copy; {currentYear} Hechos Comunidad Cristiana. Todos los derechos reservados.
        </p>
        <p className="text-xs text-gray-400 dark:text-gray-500">
          Cancionero Digital · Alabanza y Adoración
        </p>
      </div>
    </footer>
  )
}
