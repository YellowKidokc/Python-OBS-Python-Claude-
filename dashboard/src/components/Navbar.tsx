import { useState, useEffect } from 'react'
import { NavLink, useLocation } from 'react-router'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Network, ScanSearch, Link2, PanelsTopLeft, BookOpen,
  LayoutDashboard,
  Brain,
  FolderOpen,
  FolderTree,
  ShieldCheck,
  Database,
  Terminal,
  UserCheck,
  Settings,
  Menu,
  X,
  Wifi,
  WifiOff,
  Map,
  LayoutGrid,
  Activity,
} from 'lucide-react'

interface NavItem {
  label: string
  path: string
  icon: React.ComponentType<{ size?: number; className?: string }>
  statusColor?: string
}

interface StageGroup {
  label: string
  items: NavItem[]
}

const stageGroups: StageGroup[] = [
  {
    label: 'RESEARCH',
    items: [
      { label: 'Overview', path: '/overview', icon: LayoutDashboard },
      { label: 'Knowledge graph', path: '/graph', icon: Network },
      { label: 'Research library', path: '/library', icon: FolderTree },
      { label: 'Definition Atlas', path: '/definition-atlas/index.html', icon: BookOpen },
      { label: 'Obsidian Research', path: '/definition-atlas/index.html#obsidian', icon: BookOpen },
      { label: 'Series Desk', path: '/series/index.html', icon: PanelsTopLeft },
      { label: 'Series Atlas', path: '/definition-atlas/index.html#series/GOD-IS', icon: BookOpen },
      { label: 'Definitions', path: '/', icon: BookOpen },
      { label: 'Paper Intelligence', path: '/papers/intelligence', icon: Brain },
      { label: 'Paper tools', path: '/papers', icon: PanelsTopLeft },
      { label: 'Paper Scanner', path: '/papers/scanner', icon: ScanSearch },
      { label: 'Auto-Linker', path: '/papers/linker', icon: Link2 },
      { label: 'Research vault', path: '/vault', icon: LayoutDashboard, statusColor: '#4ade80' },
      { label: 'Scan history', path: '/top-of-mind', icon: Brain, statusColor: '#d9a441' },
      { label: 'Click-Down Atlas', path: '/atlas/index.html', icon: Map, statusColor: '#d9a441' },
      { label: 'The Consilient · ledger', path: '/consilient/index.html', icon: BookOpen, statusColor: '#d9a441' },
      { label: 'Page Assembler', path: '/engine/', icon: PanelsTopLeft, statusColor: '#d9a441' },
    ],
  },
  {
    label: 'PROCESS',
    items: [
      { label: 'File Browser', path: '/files', icon: FolderOpen, statusColor: '#4ade80' },
      { label: 'Folder Manager', path: '/folders', icon: FolderTree, statusColor: '#4ade80' },
    ],
  },
  {
    label: 'DECIDE',
    items: [
      { label: 'Review Gate', path: '/reviews', icon: ShieldCheck, statusColor: '#f87171' },
      { label: 'Memory', path: '/memory', icon: Database, statusColor: '#4ade80' },
    ],
  },
  {
    label: 'ACT',
    items: [
      { label: 'Operator', path: '/operator', icon: Terminal, statusColor: '#4ade80' },
      { label: 'Onboarding', path: '/onboarding', icon: UserCheck, statusColor: '#a78bfa' },
      { label: 'Settings', path: '/settings', icon: Settings, statusColor: '#4ade80' },
    ],
  },
  {
    label: 'APPS',
    items: [
      { label: 'App Intake', path: '/apps/index.html', icon: LayoutGrid, statusColor: '#d9a441' },
      { label: 'API Console', path: '/api/index.html', icon: Activity, statusColor: '#d9a441' },
    ],
  },
]

const navItems = stageGroups.flatMap((g) => g.items)

function getPageTitle(path: string): string {
  const item = navItems.find((n) => n.path === path)
  return item?.label ?? (path.startsWith('/papers/')?'Paper tools':'Dashboard')
}

export { getPageTitle }

export default function Navbar() {
  const location = useLocation()
  const [isCollapsed, setIsCollapsed] = useState(false)
  const [isMobileOpen, setIsMobileOpen] = useState(false)
  const [isConnected, setConnected] = useState(false)
  useEffect(() => {
    const ping = () => fetch('/__vault',{method:'POST', headers:{'Content-Type':'application/json','X-FIS-Vault':'1'},body:'{"action":"health"}'})
      .then(r=>r.json()).then(data=>setConnected(data.ok===true)).catch(()=>setConnected(false))
    void ping()
    const timer = setInterval(ping, 60000)
    return () => clearInterval(timer)
  }, [])

  // Collapse at 1024px
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1023px)')
    const handler = (e: MediaQueryListEvent | MediaQueryList) => {
      setIsCollapsed(e.matches)
    }
    handler(mq)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  // Close mobile menu on route change
  useEffect(() => {
    setIsMobileOpen(false)
  }, [location.pathname])

  const sidebarWidth = isCollapsed ? '64px' : '240px'

  return (
    <>
      {/* Mobile hamburger */}
      <button
        onClick={() => setIsMobileOpen(!isMobileOpen)}
        className="fixed top-0 left-0 z-[70] w-14 h-14 flex items-center justify-center text-text-muted hover:text-text-primary transition-colors lg:hidden"
        aria-label="Toggle menu"
      >
        {isMobileOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      {/* Mobile overlay */}
      <AnimatePresence>
        {isMobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-bg-overlay backdrop-blur-sm z-[58] lg:hidden"
            onClick={() => setIsMobileOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <motion.aside
        style={{ width: sidebarWidth }}
        className={`fixed top-0 left-0 h-full bg-bg-panel border-r border-border-default z-[60] flex flex-col transition-[width] duration-300 ease-in-out
          ${isMobileOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0`}
      >
        {/* App header */}
        <div className="flex items-center gap-3 px-4 h-14 border-b border-border-default shrink-0">
          <span className="w-2 h-2 rounded-full bg-gold shrink-0" />
          {!isCollapsed && (
            <span className="font-heading font-semibold text-sm text-text-primary tracking-tight truncate">
              File Intelligence Hub
            </span>
          )}
        </div>

        {/* Nav items */}
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-5">
          {stageGroups.map((group) => (
            <div key={group.label}>
              {!isCollapsed && (
                <div className="px-3 mb-2 text-[10px] font-mono font-medium text-text-faint uppercase tracking-[0.08em]">
                  {group.label}
                </div>
              )}
              {group.items.map((item) => {
                const isActive = location.pathname === item.path
                const linkCls = `flex items-center gap-3 rounded-lg transition-all duration-150 relative my-0.5
                      ${isCollapsed ? 'justify-center px-0 py-3' : 'px-3 py-2.5'}
                      ${isActive ? 'bg-bg-elevated text-text-primary' : 'text-text-muted hover:bg-bg-elevated hover:text-text-primary'}`
                /* Static/external pages live outside the SPA router — plain anchor opens them */
                if (item.path.split('#')[0].endsWith('.html') || item.path === '/engine/') {
                  return (
                    <a
                      key={item.path}
                      href={item.path}
                      target="_blank"
                      rel="noreferrer"
                      className={linkCls}
                      title={item.label}
                    >
                      <div className="relative">
                        <item.icon size={20} />
                        <span
                          className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full border-2 border-bg-panel"
                          style={{ backgroundColor: item.statusColor }}
                        />
                      </div>
                      {!isCollapsed && (
                        <span className="text-[13px] font-medium font-body">{item.label}</span>
                      )}
                    </a>
                  )
                }
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    className={linkCls}
                  >
                    {/* Active gold left border */}
                    {isActive && (
                      <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-gold rounded-full" />
                    )}
                    <div className="relative">
                      <item.icon size={20} />
                      {/* Status dot */}
                      <span
                        className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full border-2 border-bg-panel"
                        style={{ backgroundColor: item.statusColor }}
                      />
                    </div>
                    {!isCollapsed && (
                      <span className="text-[13px] font-medium font-body">{item.label}</span>
                    )}
                  </NavLink>
                )
              })}
            </div>
          ))}
        </nav>

        {/* Connection status pill at bottom */}
        <div className="shrink-0 p-3 border-t border-border-default">
          <div
            className={`flex items-center gap-2 rounded-lg px-3 py-2 ${isCollapsed ? 'justify-center px-0' : ''}`}
            style={{ background: 'var(--bg-sunken)' }}
          >
            {isConnected ? (
              <Wifi size={14} className="text-green" />
            ) : (
              <WifiOff size={14} className="text-red" />
            )}
            {!isCollapsed && (
              <>
                <span className="text-[11px] font-mono text-text-muted">
                  Local FIS server
                </span>
                <span
                  className={`ml-auto w-1.5 h-1.5 rounded-full ${isConnected ? 'bg-green' : 'bg-red'}`}
                />
              </>
            )}
          </div>
          {!isCollapsed && (
            <div className="mt-2 text-center text-[10px] font-mono text-text-faint">
              Kimi GUI v0.1.0
            </div>
          )}
        </div>
      </motion.aside>
    </>
  )
}
