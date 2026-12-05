import '@fontsource-variable/inter'
import '@fontsource-variable/eb-garamond/wght.css'
import '@fontsource-variable/eb-garamond/wght-italic.css'
import '@fontsource/cormorant-garamond/500.css'
import '@fontsource/cormorant-garamond/600.css'
import '@fontsource/cormorant-garamond/600-italic.css'
import './index.css'

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createHashRouter, RouterProvider } from 'react-router'
import { Layout } from './components/Layout'
import { PasswordGate } from './components/PasswordGate'
import { RouteError } from './components/RouteError'
import { LibraryProvider } from './data/LibraryProvider'
import { About } from './pages/About'
import { Home } from './pages/Home'
import { Library } from './pages/Library'
import { NotFound } from './pages/NotFound'
import { ReadingListPage } from './pages/ReadingListPage'
import { ReadingLists } from './pages/ReadingLists'
import { WorkPage } from './pages/WorkPage'

// Hash routing (example.org/#/lists/essentials) works on any static host
// without server-side rewrite rules.
const router = createHashRouter([
  {
    element: <Layout />,
    errorElement: <RouteError />,
    hydrateFallbackElement: <div className="min-h-dvh" />,
    children: [
      { index: true, element: <Home /> },
      { path: 'lists', element: <ReadingLists /> },
      { path: 'lists/:listId', element: <ReadingListPage /> },
      { path: 'library', element: <Library /> },
      { path: 'library/:workId', element: <WorkPage /> },
      {
        // The PDF renderer is large, so it loads only when a reading is opened.
        path: 'read/:workId/:chapterId',
        lazy: async () => ({ Component: (await import('./pages/reader/Reader')).Reader }),
      },
      { path: 'search', lazy: async () => ({ Component: (await import('./pages/Search')).Search }) },
      { path: 'glossary', lazy: async () => ({ Component: (await import('./pages/Glossary')).Glossary }) },
      { path: 'me', lazy: async () => ({ Component: (await import('./pages/Dashboard')).Dashboard }) },
      { path: 'me/profile', lazy: async () => ({ Component: (await import('./pages/Profile')).Profile }) },
      { path: 'contact', lazy: async () => ({ Component: (await import('./pages/Contact')).Contact }) },
      { path: 'together', lazy: async () => ({ Component: (await import('./pages/Together')).Together }) },
      { path: 'about', element: <About /> },
      { path: '*', element: <NotFound /> },
    ],
  },
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PasswordGate>
      <LibraryProvider>
        <RouterProvider router={router} />
      </LibraryProvider>
    </PasswordGate>
  </StrictMode>,
)
