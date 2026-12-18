import LocalFiles from './pages/LocalFiles'
import { Routes, Route } from 'react-router'
import {lazy,Suspense} from 'react'
const Atlas=lazy(()=>import('./pages/Atlas'))
import Hub,{Library} from './pages/Hub'
import Intel from './pages/Intel'
import Workshop from './pages/Workshop'
import Research from './components/Research'
import River from './components/River'
import Layout from './components/Layout'
import Home from './pages/Home'
import TopOfMind from './pages/TopOfMind'
import FileBrowser from './pages/FileBrowser'
import FolderManager from './pages/FolderManager'
import ReviewGate from './pages/ReviewGate'
import Memory from './pages/Memory'
import Operator from './pages/Operator'
import Onboarding from './pages/Onboarding'
import Settings from './pages/Settings'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="papers/:tool?" element={<Workshop />} />
        <Route path="overview" element={<Hub />} />
        <Route path="library" element={<Library />} />
        <Route path="papers/intelligence" element={<Intel />} />
        <Route path="graph" element={<Suspense fallback={<p>Opening atlas…</p>}><Atlas/></Suspense>}/>
        <Route path="graph/explorer" element={<Suspense fallback={<p>Opening explorer…</p>}><Atlas/></Suspense>}/>
        <Route index element={<Research />} />
        <Route path="vault" element={null} />
        <Route path="prototype" element={<Home />} />
        <Route path="top-of-mind" element={<River />} />
        <Route path="prototype/top-of-mind" element={<TopOfMind />} />
        <Route path="files" element={<LocalFiles />} />
        <Route path="prototype/files" element={<FileBrowser />} />
        <Route path="prototype/river-files" element={<River />} />
        <Route path="folders" element={<FolderManager />} />
        <Route path="prototype/folders" element={<FolderManager />} />
        <Route path="prototype/river-folders" element={<River />} />
        <Route path="reviews" element={<River />} />
        <Route path="prototype/reviews" element={<ReviewGate />} />
        <Route path="memory" element={<River />} />
        <Route path="prototype/memory" element={<Memory />} />
        <Route path="operator" element={<River />} />
        <Route path="prototype/operator" element={<Operator />} />
        <Route path="onboarding" element={<River />} />
        <Route path="prototype/onboarding" element={<Onboarding />} />
        <Route path="settings" element={<River />} />
        <Route path="prototype/settings" element={<Settings />} />
      </Route>
    </Routes>
  )
}
