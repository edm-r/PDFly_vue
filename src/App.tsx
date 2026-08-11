import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import Sidebar from './components/Sidebar'
import ToastContainer from './components/Toast'
import ErrorBoundary from './components/ErrorBoundary'
import Home from './pages/Home'
import Merge from './pages/Merge'
import Watermark from './pages/Watermark'
import Compress from './pages/Compress'
import Split from './pages/Split'
import Rotate from './pages/Rotate'
import Protect from './pages/Protect'
import Extract from './pages/Extract'
import Metadata from './pages/Metadata'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 0 },
  },
})

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <div className="min-h-screen flex">
          <Sidebar />
          <div className="flex-1 min-w-0">
            <ErrorBoundary>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/merge" element={<Merge />} />
                <Route path="/watermark" element={<Watermark />} />
                <Route path="/compress" element={<Compress />} />
                <Route path="/split" element={<Split />} />
                <Route path="/rotate" element={<Rotate />} />
                <Route path="/protect" element={<Protect />} />
                <Route path="/extract" element={<Extract />} />
                <Route path="/metadata" element={<Metadata />} />
              </Routes>
            </ErrorBoundary>
          </div>
        </div>
        <ToastContainer />
      </BrowserRouter>
    </QueryClientProvider>
  )
}
