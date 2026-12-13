import { useEffect, useState, useCallback } from 'react'
import { PersonalizationProvider } from './context/PersonalizationContext'
import { AppFeedbackProvider } from './context/AppFeedbackContext'
import { Layout } from './components/Layout'
import { OptionsSidebar } from './components/OptionsSidebar'
import { Home } from './pages/Home'
import { ServiceList } from './pages/ServiceList'
import { AddSong } from './pages/AddSong'
import { EditSong } from './pages/EditSong'
import { ViewSong } from './pages/ViewSong'

function AppContent() {
  const [currentRoute, setCurrentRoute] = useState(() => window.location.hash || '#/')
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    const handleHashChange = () => {
      setCurrentRoute(window.location.hash || '#/')
      window.scrollTo({ top: 0, behavior: 'instant' })
    }

    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  const navigate = useCallback((route: string) => {
    if (window.location.hash === route) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    window.location.hash = route
  }, [])

  const renderPage = () => {
    const route = currentRoute

    if (route.startsWith('#/view-song/')) {
      const songId = route.substring('#/view-song/'.length).split('?')[0]
      if (songId) {
        return <ViewSong songId={songId} onNavigate={navigate} />
      }
    }

    if (route.startsWith('#/edit-song/')) {
      const songId = route.substring('#/edit-song/'.length).split('?')[0]
      if (songId) {
        return <EditSong songId={songId} onNavigate={navigate} />
      }
    }

    switch (route) {
      case '#/service-list':
        return <ServiceList onNavigate={navigate} />
      case '#/add-song':
        return <AddSong onNavigate={navigate} />
      case '#/':
      case '':
      default:
        return (
          <Home
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            onNavigate={navigate}
          />
        )
    }
  }

  return (
    <Layout
      searchQuery={searchQuery}
      setSearchQuery={setSearchQuery}
      currentRoute={currentRoute}
      onNavigate={navigate}
    >
      {renderPage()}
      <OptionsSidebar />
    </Layout>
  )
}

function App() {
  return (
    <PersonalizationProvider>
      <AppFeedbackProvider>
        <AppContent />
      </AppFeedbackProvider>
    </PersonalizationProvider>
  )
}

export default App
