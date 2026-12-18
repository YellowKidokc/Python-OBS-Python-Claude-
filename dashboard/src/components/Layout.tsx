import Vault from './Vault'
import { useState, useEffect } from 'react'
import { Outlet } from 'react-router'
import { motion } from 'framer-motion'
import Navbar from './Navbar'
import TopBar from './TopBar'
import Footer from './Footer'

function useSidebarWidth() {
  const [width, setWidth] = useState(240)

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1023px)')
    const handler = (e: MediaQueryListEvent | MediaQueryList) => {
      setWidth(e.matches ? 64 : 240)
    }
    handler(mq)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  return width
}

export default function Layout() {
  const sidebarWidth = useSidebarWidth()

  return (
    <div
      className="min-h-[100dvh]"
      style={{ '--sidebar-width': `${sidebarWidth}px` } as React.CSSProperties}
    >
      {/* Left sidebar navigation */}
      <Navbar />

      {/* Fixed top bar */}
      <TopBar />

      {/* Main content area with sidebar and topbar offsets */}
      <main
        className="relative transition-[margin-left] duration-300"
        style={{
          marginLeft: 'var(--sidebar-width, 240px)',
          marginTop: '56px',
          padding: '24px',
          minHeight: 'calc(100dvh - 56px)',
        }}
      >
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          className="max-w-[1400px] mx-auto"
        >
          <Vault />
          <Outlet />
        </motion.div>

        <Footer />
      </main>
    </div>
  )
}
