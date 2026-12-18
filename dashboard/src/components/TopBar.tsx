import { useState, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { Settings, Wifi, WifiOff } from 'lucide-react'
import { getPageTitle } from './Navbar'

export default function TopBar() {
  const navigate=useNavigate()
  const location = useLocation()
  const [isConnected, setConnected] = useState(false)
  useEffect(() => {
    const ping = () => fetch('/__vault',{method:'POST', headers:{'Content-Type':'application/json','X-FIS-Vault':'1'},body:'{"action":"health"}'})
      .then(r=>r.json()).then(data=>setConnected(data.ok===true)).catch(()=>setConnected(false))
    void ping()
    const timer = setInterval(ping, 60000)
    return () => clearInterval(timer)
  }, [])
  const [currentTime, setCurrentTime] = useState(new Date())

  useEffect(() => {
    const interval = setInterval(() => setCurrentTime(new Date()), 1000)
    return () => clearInterval(interval)
  }, [])

  const formattedTime = currentTime.toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })

  const formattedDate = currentTime.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  })

  const pageTitle = getPageTitle(location.pathname)

  return (
    <header
      className="fixed top-0 right-0 h-14 bg-bg-base/95 backdrop-blur-sm border-b border-border-default z-50 flex items-center justify-between px-6 transition-[left] duration-300"
      style={{ left: 'var(--sidebar-width, 240px)' }}
    >
      {/* Page title */}
      <h2 className="font-heading text-xl font-semibold text-text-primary tracking-tight pl-8 lg:pl-0">
        {pageTitle}
      </h2>

      {/* Right side: connection status + timestamp + settings */}
      <div className="flex items-center gap-4">
        {/* Connection status badge */}
        <div
          className="flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium border"
          style={{
            background: isConnected ? 'var(--green-dim)' : 'var(--red-dim)',
            borderColor: isConnected ? 'var(--green)' : 'var(--red)',
            color: isConnected ? 'var(--green)' : 'var(--red)',
          }}
        >
          {isConnected ? <Wifi size={14} /> : <WifiOff size={14} />}
          <span className="hidden sm:inline">{isConnected ? 'FIS online' : 'FIS offline'}</span>
        </div>

        {/* Timestamp in mono font */}
        <div className="font-mono text-xs text-text-faint hidden sm:flex items-center gap-2">
          <span>{formattedDate}</span>
          <span className="text-text-muted">{formattedTime}</span>
        </div>

        {/* Settings gear icon */}
        <button
          className="p-2 rounded-lg text-text-muted hover:text-text-primary hover:bg-bg-elevated transition-all duration-150"
          aria-label="Settings" onClick={()=>navigate('/settings')}
        >
          <Settings size={18} />
        </button>
      </div>
    </header>
  )
}
