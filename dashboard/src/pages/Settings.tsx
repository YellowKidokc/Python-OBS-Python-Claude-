import { useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Link,
  Server,
  SlidersHorizontal,
  ShieldCheck,
  Bell,
  Palette,
  Keyboard,
  Info,
  Settings,
  Check,
  X,
  RefreshCw,
  Eye,
  EyeOff,
  Lock,
  Plus,
  Trash2,
  ExternalLink,
  ChevronRight,
  Wifi,
  WifiOff,
  Activity,
  Moon,
  Sun,
  Monitor,

  Heart,
  FileCode,
  Github,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Slider } from '@/components/ui/slider'
import { Kbd } from '@/components/ui/kbd'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface NodeInfo {
  id: string
  name: string
  status: 'online' | 'degraded' | 'offline'
  lastHeartbeat: string
  uptime: number
  responseTimes: number[]
  version: string
}

interface ShortcutItem {
  keys: string[]
  action: string
  context: string
}

interface ConnectionLogEntry {
  time: string
  status: string
  latency: string
  details: string
}

interface NodeEvent {
  time: string
  node: string
  event: string
  duration: string
}

/* ------------------------------------------------------------------ */
/*  Mock Data                                                          */
/* ------------------------------------------------------------------ */

const MOCK_NODES: NodeInfo[] = [
  {
    id: 'node-1',
    name: 'node-primary',
    status: 'online',
    lastHeartbeat: '2s ago',
    uptime: 99.97,
    responseTimes: [12, 15, 11, 14, 13, 12, 16, 14, 12, 13, 15, 11, 14, 12, 13, 16, 14, 12, 11, 13, 15, 14, 12, 13],
    version: 'v2.1.0',
  },
  {
    id: 'node-2',
    name: 'node-worker-01',
    status: 'online',
    lastHeartbeat: '3s ago',
    uptime: 99.85,
    responseTimes: [28, 32, 30, 35, 31, 29, 33, 30, 32, 34, 31, 29, 30, 33, 31, 32, 30, 35, 31, 29, 30, 32, 31, 30],
    version: 'v2.1.0',
  },
  {
    id: 'node-3',
    name: 'node-worker-02',
    status: 'degraded',
    lastHeartbeat: '8s ago',
    uptime: 97.42,
    responseTimes: [45, 120, 85, 200, 150, 95, 180, 130, 110, 160, 90, 140, 175, 105, 85, 200, 155, 130, 95, 180, 140, 110, 165, 125],
    version: 'v2.0.4',
  },
  {
    id: 'node-4',
    name: 'node-cache',
    status: 'online',
    lastHeartbeat: '1s ago',
    uptime: 99.99,
    responseTimes: [5, 6, 5, 7, 6, 5, 6, 8, 5, 6, 7, 5, 6, 5, 7, 6, 5, 6, 8, 5, 6, 7, 5, 6],
    version: 'v2.1.0',
  },
  {
    id: 'node-5',
    name: 'node-indexer',
    status: 'offline',
    lastHeartbeat: '15m ago',
    uptime: 92.15,
    responseTimes: [300, 0, 0, 450, 0, 0, 320, 0, 0, 0, 280, 0, 0, 0, 0, 350, 0, 0, 0, 0, 0, 290, 0, 0],
    version: 'v2.0.1',
  },
  {
    id: 'node-6',
    name: 'node-ml',
    status: 'online',
    lastHeartbeat: '4s ago',
    uptime: 98.76,
    responseTimes: [65, 72, 68, 75, 70, 66, 73, 69, 71, 74, 68, 70, 72, 69, 67, 73, 70, 68, 74, 71, 69, 72, 70, 68],
    version: 'v2.1.0',
  },
]

const CONNECTION_LOG: ConnectionLogEntry[] = [
  { time: '14:22:18', status: 'Connected', latency: '12ms', details: 'Handshake successful' },
  { time: '14:20:05', status: 'Reconnecting', latency: '—', details: 'Attempt 2 of 3' },
  { time: '14:19:55', status: 'Disconnected', latency: '—', details: 'Connection timeout' },
  { time: '14:15:32', status: 'Connected', latency: '10ms', details: 'Handshake successful' },
  { time: '13:45:10', status: 'Connected', latency: '15ms', details: 'Heartbeat restored' },
  { time: '12:30:00', status: 'Connected', latency: '11ms', details: 'Initial connection' },
]

const NODE_EVENTS: NodeEvent[] = [
  { time: '14:19:55', node: 'node-primary', event: 'Timeout', duration: '30s' },
  { time: '14:20:05', node: 'node-primary', event: 'Reconnect', duration: '10s' },
  { time: '13:15:22', node: 'node-worker-02', event: 'High latency', duration: '5m' },
  { time: '12:45:00', node: 'node-worker-02', event: 'Recovery', duration: '2s' },
  { time: '11:30:15', node: 'node-indexer', event: 'Restart', duration: '45s' },
  { time: '10:00:00', node: 'node-ml', event: 'Deployment', duration: '30s' },
]

const SHORTCUTS: ShortcutItem[] = [
  { keys: ['Ctrl', 'K'], action: 'Focus search', context: 'Global' },
  { keys: ['Ctrl', 'R'], action: 'Refresh data', context: 'Global' },
  { keys: ['Ctrl', '1'], action: 'Go to Dashboard', context: 'Global' },
  { keys: ['Ctrl', '2'], action: 'Go to Top of Mind', context: 'Global' },
  { keys: ['Ctrl', '3'], action: 'Go to File Browser', context: 'Global' },
  { keys: ['Ctrl', '4'], action: 'Go to Folder Manager', context: 'Global' },
  { keys: ['Ctrl', '5'], action: 'Go to Review Gate', context: 'Global' },
  { keys: ['Ctrl', '6'], action: 'Go to Memory', context: 'Global' },
  { keys: ['Ctrl', '7'], action: 'Go to Operator', context: 'Global' },
  { keys: ['Ctrl', '8'], action: 'Go to Onboarding', context: 'Global' },
  { keys: ['Ctrl', '9'], action: 'Go to Settings', context: 'Global' },
  { keys: ['?'], action: 'Show shortcuts help', context: 'Global' },
  { keys: ['Esc'], action: 'Close modal / deselect', context: 'Global' },
  { keys: ['Ctrl', 'Enter'], action: 'Submit form', context: 'Forms' },
  { keys: ['Space'], action: 'Toggle selection', context: 'Lists' },
  { keys: ['Ctrl', 'A'], action: 'Select all', context: 'Lists' },
  { keys: ['Ctrl', 'D'], action: 'Deselect all', context: 'Lists' },
  { keys: ['J'], action: 'Next item', context: 'Lists' },
  { keys: ['K'], action: 'Previous item', context: 'Lists' },
  { keys: ['Ctrl', 'Shift', 'R'], action: 'Restart node', context: 'Node Health' },
  { keys: ['Ctrl', 'S'], action: 'Save settings', context: 'Settings' },
]

const TAB_LIST = [
  { key: 'connection', label: 'Connection', icon: Link },
  { key: 'node-health', label: 'Node Health', icon: Server },
  { key: 'preferences', label: 'Preferences', icon: SlidersHorizontal },
  { key: 'trust', label: 'Trust & Review', icon: ShieldCheck },
  { key: 'notifications', label: 'Notifications', icon: Bell },
  { key: 'appearance', label: 'Appearance', icon: Palette },
  { key: 'shortcuts', label: 'Shortcuts', icon: Keyboard },
  { key: 'about', label: 'About', icon: Info },
] as const

type TabKey = (typeof TAB_LIST)[number]['key']

/* ------------------------------------------------------------------ */
/*  Sparkline Component                                                */
/* ------------------------------------------------------------------ */

function Sparkline({ data, color = '#4ade80', height = 40, width = 160 }: { data: number[]; color?: string; height?: number; width?: number }) {
  const validData = data.filter((v) => v > 0)
  if (validData.length === 0) {
    return (
      <svg width={width} height={height} className="opacity-30">
        <text x={width / 2} y={height / 2} textAnchor="middle" fill="#687285" fontSize="10">
          No data
        </text>
      </svg>
    )
  }
  const max = Math.max(...validData)
  const min = Math.min(...validData)
  const range = max - min || 1
  const stepX = width / (validData.length - 1)
  const points = validData.map((v, i) => {
    const x = i * stepX
    const y = height - ((v - min) / range) * (height - 4) - 2
    return `${x},${y}`
  })
  const linePath = `M${points.join(' L')}`
  const areaPath = `${linePath} L${width},${height} L0,${height} Z`

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <defs>
        <linearGradient id={`grad-${color.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#grad-${color.replace('#', '')})`} />
      <path d={linePath} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/* ------------------------------------------------------------------ */
/*  Section Card                                                       */
/* ------------------------------------------------------------------ */

function SectionCard({ title, children, className = '' }: { title?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-bg-panel border border-border-default rounded-xl p-5 ${className}`}>
      {title && <h3 className="font-heading text-lg font-semibold text-text-primary mb-4">{title}</h3>}
      {children}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Setting Row                                                        */
/* ------------------------------------------------------------------ */

function SettingRow({ label, description, children }: { label: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-border-subtle last:border-0">
      <div className="flex-1 pr-4">
        <div className="text-sm font-medium text-text-primary">{label}</div>
        {description && <div className="text-xs text-text-faint mt-0.5">{description}</div>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Tab 1: Connection                                                  */
/* ------------------------------------------------------------------ */

function ConnectionTab() {
  const [apiUrl, setApiUrl] = useState('http://localhost:10000')
  const [apiToken, setApiToken] = useState('')
  const [showToken, setShowToken] = useState(false)
  const [isTesting, setIsTesting] = useState(false)
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null)
  const [timeout, setTimeout] = useState([30])
  const [autoReconnect, setAutoReconnect] = useState(true)
  const [retryAttempts, setRetryAttempts] = useState(3)
  const [corsProxy, setCorsProxy] = useState(false)

  const handleTest = useCallback(() => {
    setIsTesting(true)
    setTestResult(null)
    window.setTimeout(() => {
      setIsTesting(false)
      if (apiUrl.includes('localhost')) {
        setTestResult({ success: true, message: 'Connected — API v2.1.0' })
      } else {
        setTestResult({ success: false, message: 'Failed to connect' })
      }
    }, 1500)
  }, [apiUrl])

  return (
    <div className="space-y-6">
      <SectionCard title="API Configuration">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-text-primary mb-2">API Base URL</label>
            <div className="flex gap-3">
              <Input
                value={apiUrl}
                onChange={(e) => setApiUrl(e.target.value)}
                placeholder="http://localhost:10000"
                className="flex-1 bg-bg-sunken border-border-default text-text-primary"
              />
              <Button
                variant="secondary"
                onClick={handleTest}
                disabled={isTesting}
                className="shrink-0"
              >
                {isTesting ? (
                  <RefreshCw size={14} className="animate-spin mr-2" />
                ) : null}
                {isTesting ? 'Testing...' : 'Test Connection'}
              </Button>
            </div>
            <AnimatePresence>
              {testResult && (
                <motion.div
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className={`flex items-center gap-2 mt-2 text-sm ${testResult.success ? 'text-green' : 'text-red'}`}
                >
                  {testResult.success ? <Check size={14} /> : <X size={14} />}
                  {testResult.message}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div>
            <label className="block text-sm font-medium text-text-primary mb-2">API Token</label>
            <div className="relative">
              <Input
                type={showToken ? 'text' : 'password'}
                value={apiToken}
                onChange={(e) => setApiToken(e.target.value)}
                placeholder="Enter API token"
                className="pr-10 bg-bg-sunken border-border-default text-text-primary"
              />
              <button
                onClick={() => setShowToken(!showToken)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-faint hover:text-text-muted transition-colors"
              >
                {showToken ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
          </div>

          <div className="pt-2">
            <label className="block text-sm font-medium text-text-primary mb-2">
              Connection Timeout: {timeout[0]}s
            </label>
            <Slider
              value={timeout}
              onValueChange={setTimeout}
              min={5}
              max={120}
              step={1}
              className="w-full"
            />
            <div className="flex justify-between text-[10px] text-text-faint mt-1 font-mono">
              <span>5s</span>
              <span>120s</span>
            </div>
          </div>

          <SettingRow label="Auto-reconnect" description="Automatically reconnect if connection drops">
            <Switch checked={autoReconnect} onCheckedChange={setAutoReconnect} />
          </SettingRow>

          <div className="flex items-center justify-between py-3">
            <div>
              <div className="text-sm font-medium text-text-primary">Retry attempts</div>
            </div>
            <Input
              type="number"
              value={retryAttempts}
              onChange={(e) => setRetryAttempts(Number(e.target.value))}
              min={1}
              max={10}
              className="w-20 bg-bg-sunken border-border-default text-text-primary text-center"
            />
          </div>

          <SettingRow label="CORS proxy" description="Route API requests through a CORS proxy">
            <Switch checked={corsProxy} onCheckedChange={setCorsProxy} />
          </SettingRow>
        </div>
      </SectionCard>

      <SectionCard title="Connection History">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border-default text-left">
                <th className="pb-2 pr-4 text-[11px] font-mono font-medium text-text-faint uppercase tracking-wider">Time</th>
                <th className="pb-2 pr-4 text-[11px] font-mono font-medium text-text-faint uppercase tracking-wider">Status</th>
                <th className="pb-2 pr-4 text-[11px] font-mono font-medium text-text-faint uppercase tracking-wider">Latency</th>
                <th className="pb-2 text-[11px] font-mono font-medium text-text-faint uppercase tracking-wider">Details</th>
              </tr>
            </thead>
            <tbody>
              {CONNECTION_LOG.map((entry, i) => (
                <tr key={i} className="border-b border-border-subtle last:border-0 hover:bg-bg-elevated transition-colors">
                  <td className="py-2.5 pr-4 font-mono text-xs text-text-muted">{entry.time}</td>
                  <td className="py-2.5 pr-4">
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                        entry.status === 'Connected'
                          ? 'text-green'
                          : entry.status === 'Disconnected'
                            ? 'text-red'
                            : 'text-gold'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          entry.status === 'Connected'
                            ? 'bg-green'
                            : entry.status === 'Disconnected'
                              ? 'bg-red'
                              : 'bg-gold'
                        }`}
                      />
                      {entry.status}
                    </span>
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-xs text-text-muted">{entry.latency}</td>
                  <td className="py-2.5 text-xs text-text-faint">{entry.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Tab 2: Node Health                                                 */
/* ------------------------------------------------------------------ */

function NodeHealthTab() {
  const getStatusColor = (status: NodeInfo['status']) => {
    switch (status) {
      case 'online': return { border: 'border-green', dot: 'bg-green', text: 'text-green' }
      case 'degraded': return { border: 'border-gold', dot: 'bg-gold', text: 'text-gold' }
      case 'offline': return { border: 'border-red', dot: 'bg-red', text: 'text-red' }
    }
  }

  const getSparklineColor = (status: NodeInfo['status']) => {
    switch (status) {
      case 'online': return '#4ade80'
      case 'degraded': return '#d9a441'
      case 'offline': return '#f87171'
    }
  }

  const onlineCount = MOCK_NODES.filter((n) => n.status === 'online').length
  const healthScore = Math.round((onlineCount / MOCK_NODES.length) * 100)

  return (
    <div className="space-y-6">
      {/* Overall health score */}
      <div className="flex items-center gap-6 bg-bg-panel border border-border-default rounded-xl p-5">
        <div className="text-center">
          <div
            className="text-4xl font-heading font-bold"
            style={{ color: healthScore >= 80 ? 'var(--green)' : healthScore >= 50 ? 'var(--gold)' : 'var(--red)' }}
          >
            {healthScore}%
          </div>
          <div className="text-[11px] font-mono text-text-faint mt-1 uppercase tracking-wider">System Health</div>
        </div>
        <div className="flex-1 grid grid-cols-3 gap-4">
          <div className="text-center">
            <div className="text-xl font-heading font-semibold text-green">{onlineCount}</div>
            <div className="text-[10px] font-mono text-text-faint uppercase">Online</div>
          </div>
          <div className="text-center">
            <div className="text-xl font-heading font-semibold text-gold">
              {MOCK_NODES.filter((n) => n.status === 'degraded').length}
            </div>
            <div className="text-[10px] font-mono text-text-faint uppercase">Degraded</div>
          </div>
          <div className="text-center">
            <div className="text-xl font-heading font-semibold text-red">
              {MOCK_NODES.filter((n) => n.status === 'offline').length}
            </div>
            <div className="text-[10px] font-mono text-text-faint uppercase">Offline</div>
          </div>
        </div>
      </div>

      {/* Node cards grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {MOCK_NODES.map((node, i) => {
          const colors = getStatusColor(node.status)
          return (
            <motion.div
              key={node.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05, duration: 0.3, ease: 'easeOut' }}
              className={`bg-bg-panel border rounded-xl p-4 ${colors.border} hover:border-border-hover transition-all`}
            >
              <div className="flex items-center gap-2 mb-3">
                <span className={`w-2 h-2 rounded-full ${colors.dot} ${node.status === 'online' ? 'animate-pulse' : ''}`} />
                <span className="font-mono text-sm font-medium text-text-primary">{node.name}</span>
                <span className="ml-auto text-[10px] font-mono text-text-faint">{node.version}</span>
              </div>

              <div className="grid grid-cols-2 gap-2 mb-3 text-xs">
                <div>
                  <div className="text-text-faint font-mono text-[10px] uppercase">Status</div>
                  <div className={`font-medium capitalize ${colors.text}`}>{node.status}</div>
                </div>
                <div>
                  <div className="text-text-faint font-mono text-[10px] uppercase">Heartbeat</div>
                  <div className="text-text-muted font-mono">{node.lastHeartbeat}</div>
                </div>
                <div>
                  <div className="text-text-faint font-mono text-[10px] uppercase">Uptime</div>
                  <div className="text-text-muted font-mono">{node.uptime}%</div>
                </div>
                <div>
                  <div className="text-text-faint font-mono text-[10px] uppercase">Avg Latency</div>
                  <div className="text-text-muted font-mono">
                    {Math.round(
                      node.responseTimes.filter((v) => v > 0).reduce((a, b) => a + b, 0) /
                        (node.responseTimes.filter((v) => v > 0).length || 1)
                    )}
                    ms
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <Sparkline data={node.responseTimes} color={getSparklineColor(node.status)} height={36} width={140} />
                <div className="flex gap-1.5 ml-2">
                  <button
                    className="p-1.5 rounded-md text-text-faint hover:text-text-primary hover:bg-bg-elevated transition-colors"
                    title="Restart"
                  >
                    <RefreshCw size={12} />
                  </button>
                  <button
                    className="p-1.5 rounded-md text-text-faint hover:text-text-primary hover:bg-bg-elevated transition-colors"
                    title="Logs"
                  >
                    <Activity size={12} />
                  </button>
                </div>
              </div>
            </motion.div>
          )
        })}
      </div>

      {/* Node events table */}
      <SectionCard title="Recent Events">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border-default text-left">
                <th className="pb-2 pr-4 text-[11px] font-mono font-medium text-text-faint uppercase tracking-wider">Time</th>
                <th className="pb-2 pr-4 text-[11px] font-mono font-medium text-text-faint uppercase tracking-wider">Node</th>
                <th className="pb-2 pr-4 text-[11px] font-mono font-medium text-text-faint uppercase tracking-wider">Event</th>
                <th className="pb-2 text-[11px] font-mono font-medium text-text-faint uppercase tracking-wider">Duration</th>
              </tr>
            </thead>
            <tbody>
              {NODE_EVENTS.map((evt, i) => (
                <tr key={i} className="border-b border-border-subtle last:border-0 hover:bg-bg-elevated transition-colors">
                  <td className="py-2.5 pr-4 font-mono text-xs text-text-muted">{evt.time}</td>
                  <td className="py-2.5 pr-4 font-mono text-xs text-text-primary">{evt.node}</td>
                  <td className="py-2.5 pr-4 text-xs text-text-muted">{evt.event}</td>
                  <td className="py-2.5 font-mono text-xs text-text-faint">{evt.duration}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      <div className="flex gap-3">
        <Button variant="secondary" className="gap-2">
          <RefreshCw size={14} />
          Refresh All
        </Button>
        <Button
          variant="outline"
          className="gap-2 border-red text-red hover:bg-red-dim hover:text-red"
          disabled={MOCK_NODES.every((n) => n.status === 'online')}
        >
          Restart Unhealthy
        </Button>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Tab 3: Preferences                                                 */
/* ------------------------------------------------------------------ */

function PreferencesTab() {
  const [defaultPage, setDefaultPage] = useState('dashboard')
  const [itemsPerPage, setItemsPerPage] = useState('25')
  const [timeFormat, setTimeFormat] = useState('24h')
  const [dateFormat, setDateFormat] = useState('YYYY-MM-DD')
  const [autoRefresh, setAutoRefresh] = useState([30])
  const [scanOnStartup, setScanOnStartup] = useState(true)
  const [notificationSounds, setNotificationSounds] = useState(false)
  const [confirmDestructive, setConfirmDestructive] = useState(true)

  return (
    <div className="space-y-6">
      <SectionCard title="Display">
        <div className="space-y-4">
          <div className="flex items-center justify-between py-2">
            <div>
              <div className="text-sm font-medium text-text-primary">Default page</div>
              <div className="text-xs text-text-faint mt-0.5">Page to show on launch</div>
            </div>
            <Select value={defaultPage} onValueChange={setDefaultPage}>
              <SelectTrigger className="w-44 bg-bg-sunken border-border-default">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="dashboard">Dashboard</SelectItem>
                <SelectItem value="top-of-mind">Top of Mind</SelectItem>
                <SelectItem value="files">File Browser</SelectItem>
                <SelectItem value="folders">Folder Manager</SelectItem>
                <SelectItem value="reviews">Review Gate</SelectItem>
                <SelectItem value="memory">Memory</SelectItem>
                <SelectItem value="operator">Operator</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between py-2">
            <div>
              <div className="text-sm font-medium text-text-primary">Items per page</div>
            </div>
            <Select value={itemsPerPage} onValueChange={setItemsPerPage}>
              <SelectTrigger className="w-24 bg-bg-sunken border-border-default">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="10">10</SelectItem>
                <SelectItem value="25">25</SelectItem>
                <SelectItem value="50">50</SelectItem>
                <SelectItem value="100">100</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between py-2">
            <div>
              <div className="text-sm font-medium text-text-primary">Time format</div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setTimeFormat('12h')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                  timeFormat === '12h' ? 'bg-bg-elevated text-text-primary border border-border-default' : 'text-text-faint hover:text-text-muted'
                }`}
              >
                12h
              </button>
              <button
                onClick={() => setTimeFormat('24h')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                  timeFormat === '24h' ? 'bg-bg-elevated text-text-primary border border-border-default' : 'text-text-faint hover:text-text-muted'
                }`}
              >
                24h
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between py-2">
            <div>
              <div className="text-sm font-medium text-text-primary">Date format</div>
            </div>
            <Select value={dateFormat} onValueChange={setDateFormat}>
              <SelectTrigger className="w-44 bg-bg-sunken border-border-default">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="YYYY-MM-DD">YYYY-MM-DD</SelectItem>
                <SelectItem value="MM/DD/YYYY">MM/DD/YYYY</SelectItem>
                <SelectItem value="DD/MM/YYYY">DD/MM/YYYY</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </SectionCard>

      <SectionCard title="System">
        <div className="space-y-4">
          <div className="pt-1">
            <label className="block text-sm font-medium text-text-primary mb-2">
              Auto-refresh interval: {autoRefresh[0]}s
            </label>
            <Slider value={autoRefresh} onValueChange={setAutoRefresh} min={5} max={300} step={5} className="w-full" />
            <div className="flex justify-between text-[10px] text-text-faint mt-1 font-mono">
              <span>5s</span>
              <span>5m</span>
            </div>
          </div>

          <SettingRow label="Scan on startup" description="Run a system scan when the app launches">
            <Switch checked={scanOnStartup} onCheckedChange={setScanOnStartup} />
          </SettingRow>

          <SettingRow label="Notification sounds" description="Play sounds for notifications">
            <Switch checked={notificationSounds} onCheckedChange={setNotificationSounds} />
          </SettingRow>

          <SettingRow label="Confirm destructive actions" description="Show confirmation dialog before destructive operations">
            <Switch checked={confirmDestructive} onCheckedChange={setConfirmDestructive} />
          </SettingRow>
        </div>
      </SectionCard>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Tab 4: Trust & Review                                              */
/* ------------------------------------------------------------------ */

function TrustTab() {
  const [reviewMode, setReviewMode] = useState(true)
  const [confidenceThreshold, setConfidenceThreshold] = useState([70])
  const [autoApproveAgree, setAutoApproveAgree] = useState(false)

  const [actionRules, setActionRules] = useState([
    { action: 'Write', review: true, threshold: 85 },
    { action: 'Move', review: true, threshold: 75 },
    { action: 'Copy', review: false, threshold: 50 },
    { action: 'Archive', review: true, threshold: 80 },
    { action: 'Delete', review: true, threshold: 90 },
    { action: 'Rename', review: false, threshold: 50 },
  ])

  const [protectedPaths, setProtectedPaths] = useState([
    '/home/user/Documents/Finance',
    '/home/user/Documents/Legal',
    '/etc',
  ])
  const [newPath, setNewPath] = useState('')

  const toggleReview = (index: number) => {
    setActionRules((prev) => {
      const next = [...prev]
      next[index] = { ...next[index], review: !next[index].review }
      return next
    })
  }

  const updateThreshold = (index: number, val: number[]) => {
    setActionRules((prev) => {
      const next = [...prev]
      next[index] = { ...next[index], threshold: val[0] }
      return next
    })
  }

  const addProtectedPath = () => {
    if (newPath.trim() && !protectedPaths.includes(newPath.trim())) {
      setProtectedPaths((prev) => [...prev, newPath.trim()])
      setNewPath('')
    }
  }

  const removeProtectedPath = (path: string) => {
    setProtectedPaths((prev) => prev.filter((p) => p !== path))
  }

  const riskLevel = confidenceThreshold[0] < 50 ? 'Low' : confidenceThreshold[0] < 75 ? 'Medium' : 'High'
  const riskColor = riskLevel === 'Low' ? 'text-green' : riskLevel === 'Medium' ? 'text-gold' : 'text-red'

  return (
    <div className="space-y-6">
      <SectionCard title="Review Gate Defaults">
        <div className="space-y-4">
          <SettingRow label="Require review for all destructive actions" description="All destructive actions go through the Review Gate">
            <Switch checked={reviewMode} onCheckedChange={setReviewMode} />
          </SettingRow>

          <div className="pt-2">
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-text-primary">Confidence threshold</label>
              <span className="text-xs font-mono text-text-faint">
                {confidenceThreshold[0]}% — <span className={riskColor}>{riskLevel} risk</span>
              </span>
            </div>
            <Slider value={confidenceThreshold} onValueChange={setConfidenceThreshold} min={0} max={100} step={1} className="w-full" />
            <p className="text-[11px] text-text-faint mt-1.5">Below this threshold, the system will always ask for confirmation.</p>
          </div>

          <SettingRow label="Auto-approve when user & system agree" description="Skip review when recommendation matches user patterns">
            <Switch checked={autoApproveAgree} onCheckedChange={setAutoApproveAgree} />
          </SettingRow>
        </div>
      </SectionCard>

      <SectionCard title="Action-Specific Rules">
        <div className="space-y-5">
          {actionRules.map((rule, i) => (
            <div key={rule.action} className={`pb-4 ${i < actionRules.length - 1 ? 'border-b border-border-subtle' : ''}`}>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-text-primary w-16">{rule.action}</span>
                  <button
                    onClick={() => toggleReview(i)}
                    className={`flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-medium transition-all ${
                      rule.review
                        ? 'bg-gold-dim text-gold border border-gold/30'
                        : 'bg-bg-elevated text-text-faint border border-border-subtle'
                    }`}
                  >
                    {rule.review ? <Lock size={10} /> : <ShieldCheck size={10} />}
                    {rule.review ? 'Review ON' : 'Review OFF'}
                  </button>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[11px] text-text-faint font-mono shrink-0">Auto-approve at</span>
                <Slider
                  value={[rule.threshold]}
                  onValueChange={(val) => updateThreshold(i, val)}
                  min={0}
                  max={100}
                  step={1}
                  className="flex-1 max-w-[200px]"
                />
                <span className="text-xs font-mono text-text-muted w-10 text-right">{rule.threshold}%</span>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard title="Protected Paths">
        <div className="space-y-3">
          {protectedPaths.map((path) => (
            <div key={path} className="flex items-center justify-between py-2 px-3 bg-bg-sunken rounded-lg">
              <div className="flex items-center gap-2">
                <Lock size={12} className="text-gold" />
                <span className="font-mono text-xs text-text-primary">{path}</span>
              </div>
              <button
                onClick={() => removeProtectedPath(path)}
                className="p-1 rounded text-text-faint hover:text-red hover:bg-red-dim transition-colors"
              >
                <Trash2 size={12} />
              </button>
            </div>
          ))}

          <div className="flex gap-2 pt-2">
            <Input
              value={newPath}
              onChange={(e) => setNewPath(e.target.value)}
              placeholder="Enter path to protect"
              className="flex-1 bg-bg-sunken border-border-default text-text-primary text-sm"
              onKeyDown={(e) => e.key === 'Enter' && addProtectedPath()}
            />
            <Button variant="secondary" size="sm" onClick={addProtectedPath} className="gap-1">
              <Plus size={14} />
              Add
            </Button>
          </div>
        </div>
      </SectionCard>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Tab 5: Notifications                                               */
/* ------------------------------------------------------------------ */

function NotificationsTab() {
  const [events, setEvents] = useState({
    reviewPending: true,
    actionCompleted: true,
    scanFinished: true,
    error: true,
  })

  const [notifyMethod, setNotifyMethod] = useState('both')
  const [quietHours, setQuietHours] = useState(false)
  const [quietStart, setQuietStart] = useState('22:00')
  const [quietEnd, setQuietEnd] = useState('08:00')

  const toggleEvent = (key: keyof typeof events) => {
    setEvents((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  return (
    <div className="space-y-6">
      <SectionCard title="Event Notifications">
        <div className="space-y-1">
          <SettingRow label="Review pending" description="Notify when items are waiting for review">
            <Switch checked={events.reviewPending} onCheckedChange={() => toggleEvent('reviewPending')} />
          </SettingRow>
          <SettingRow label="Action completed" description="Notify when a file action finishes">
            <Switch checked={events.actionCompleted} onCheckedChange={() => toggleEvent('actionCompleted')} />
          </SettingRow>
          <SettingRow label="Scan finished" description="Notify when a system scan completes">
            <Switch checked={events.scanFinished} onCheckedChange={() => toggleEvent('scanFinished')} />
          </SettingRow>
          <SettingRow label="Errors" description="Notify on system errors">
            <Switch checked={events.error} onCheckedChange={() => toggleEvent('error')} />
          </SettingRow>
        </div>
      </SectionCard>

      <SectionCard title="Notification Method">
        <div className="flex items-center gap-2 mb-4">
          {[
            { value: 'in-app', label: 'In-app toast' },
            { value: 'browser', label: 'Browser' },
            { value: 'both', label: 'Both' },
          ].map((opt) => (
            <button
              key={opt.value}
              onClick={() => setNotifyMethod(opt.value)}
              className={`flex-1 px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                notifyMethod === opt.value
                  ? 'bg-bg-elevated text-text-primary border border-border-default'
                  : 'text-text-faint hover:text-text-muted border border-transparent'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </SectionCard>

      <SectionCard title="Quiet Hours">
        <SettingRow label="Enable quiet hours" description="Suppress notifications during set hours">
          <Switch checked={quietHours} onCheckedChange={setQuietHours} />
        </SettingRow>
        {quietHours && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="flex gap-4 pt-3">
            <div className="flex-1">
              <label className="block text-[11px] font-mono text-text-faint mb-1 uppercase">Start</label>
              <Input
                type="time"
                value={quietStart}
                onChange={(e) => setQuietStart(e.target.value)}
                className="bg-bg-sunken border-border-default text-text-primary"
              />
            </div>
            <div className="flex-1">
              <label className="block text-[11px] font-mono text-text-faint mb-1 uppercase">End</label>
              <Input
                type="time"
                value={quietEnd}
                onChange={(e) => setQuietEnd(e.target.value)}
                className="bg-bg-sunken border-border-default text-text-primary"
              />
            </div>
          </motion.div>
        )}
      </SectionCard>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Tab 6: Appearance                                                  */
/* ------------------------------------------------------------------ */

function AppearanceTab() {
  const [theme, setTheme] = useState<'dark' | 'light' | 'system'>('dark')
  const [accentColor, setAccentColor] = useState('gold')
  const [density, setDensity] = useState('comfortable')
  const [fontSize, setFontSize] = useState('default')
  const [animations, setAnimations] = useState('on')

  const accentColors = [
    { key: 'gold', label: 'Gold', color: '#d9a441' },
    { key: 'cyan', label: 'Cyan', color: '#5fb3ae' },
    { key: 'purple', label: 'Purple', color: '#a78bfa' },
  ]

  return (
    <div className="space-y-6">
      <SectionCard title="Theme">
        <div className="flex gap-2">
          {[
            { value: 'dark' as const, icon: Moon, label: 'Dark' },
            { value: 'light' as const, icon: Sun, label: 'Light' },
            { value: 'system' as const, icon: Monitor, label: 'System' },
          ].map((opt) => (
            <button
              key={opt.value}
              onClick={() => setTheme(opt.value)}
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                theme === opt.value
                  ? 'bg-bg-elevated text-text-primary border-2 border-gold'
                  : 'bg-bg-sunken text-text-faint border-2 border-transparent hover:border-border-default'
              }`}
            >
              <opt.icon size={16} />
              {opt.label}
            </button>
          ))}
        </div>
      </SectionCard>

      <SectionCard title="Accent Color">
        <div className="flex gap-3">
          {accentColors.map((ac) => (
            <button
              key={ac.key}
              onClick={() => setAccentColor(ac.key)}
              className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl border-2 transition-all ${
                accentColor === ac.key
                  ? 'border-[var(--accent-color)] bg-bg-elevated'
                  : 'border-transparent bg-bg-sunken hover:border-border-default'
              }`}
              style={{ '--accent-color': ac.color } as React.CSSProperties}
            >
              <span className="w-4 h-4 rounded-full" style={{ backgroundColor: ac.color }} />
              <span className="text-sm font-medium text-text-primary">{ac.label}</span>
              {accentColor === ac.key && <Check size={14} style={{ color: ac.color }} />}
            </button>
          ))}
        </div>
      </SectionCard>

      <SectionCard title="Density">
        <div className="flex gap-2">
          {[
            { value: 'compact', label: 'Compact' },
            { value: 'comfortable', label: 'Comfortable' },
            { value: 'spacious', label: 'Spacious' },
          ].map((opt) => (
            <button
              key={opt.value}
              onClick={() => setDensity(opt.value)}
              className={`flex-1 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
                density === opt.value
                  ? 'bg-bg-elevated text-text-primary border border-border-default'
                  : 'text-text-faint hover:text-text-muted border border-transparent'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </SectionCard>

      <SectionCard title="Font Size">
        <div className="flex gap-2">
          {[
            { value: 'small', label: 'Small', desc: '13px' },
            { value: 'default', label: 'Default', desc: '14px' },
            { value: 'large', label: 'Large', desc: '16px' },
          ].map((opt) => (
            <button
              key={opt.value}
              onClick={() => setFontSize(opt.value)}
              className={`flex-1 flex flex-col items-center px-4 py-3 rounded-lg transition-all ${
                fontSize === opt.value
                  ? 'bg-bg-elevated text-text-primary border border-border-default'
                  : 'text-text-faint hover:text-text-muted border border-transparent'
              }`}
            >
              <span className="text-sm font-medium">{opt.label}</span>
              <span className="text-[10px] font-mono text-text-faint">{opt.desc}</span>
            </button>
          ))}
        </div>
      </SectionCard>

      <SectionCard title="Animations">
        <div className="flex gap-2">
          {[
            { value: 'on', label: 'Enabled', desc: 'Full animations' },
            { value: 'reduced', label: 'Reduced', desc: 'Minimal motion' },
          ].map((opt) => (
            <button
              key={opt.value}
              onClick={() => setAnimations(opt.value)}
              className={`flex-1 flex flex-col items-center px-4 py-3 rounded-lg transition-all ${
                animations === opt.value
                  ? 'bg-bg-elevated text-text-primary border border-border-default'
                  : 'text-text-faint hover:text-text-muted border border-transparent'
              }`}
            >
              <span className="text-sm font-medium">{opt.label}</span>
              <span className="text-[10px] font-mono text-text-faint">{opt.desc}</span>
            </button>
          ))}
        </div>
      </SectionCard>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Tab 7: Shortcuts                                                   */
/* ------------------------------------------------------------------ */

function ShortcutsTab() {
  const contexts = [...new Set(SHORTCUTS.map((s) => s.context))]

  return (
    <div className="space-y-6">
      <SectionCard title="Keyboard Shortcuts">
        <div className="space-y-6">
          {contexts.map((ctx) => (
            <div key={ctx}>
              <h4 className="text-[11px] font-mono font-medium text-text-faint uppercase tracking-wider mb-2">{ctx}</h4>
              <div className="space-y-1">
                {SHORTCUTS.filter((s) => s.context === ctx).map((shortcut, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between py-2.5 px-3 rounded-lg hover:bg-bg-elevated transition-colors"
                  >
                    <span className="text-sm text-text-muted">{shortcut.action}</span>
                    <div className="flex items-center gap-1">
                      {shortcut.keys.map((key, ki) => (
                        <span key={ki} className="flex items-center">
                          <Kbd className="bg-bg-sunken border border-border-default text-text-primary font-mono text-xs px-1.5 py-0.5 min-w-[22px] text-center">
                            {key}
                          </Kbd>
                          {ki < shortcut.keys.length - 1 && (
                            <span className="text-text-faint mx-0.5 text-xs">+</span>
                          )}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </SectionCard>

      <div className="text-sm text-text-faint text-center py-4">
        Custom shortcut configuration coming in a future update.
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Tab 8: About                                                       */
/* ------------------------------------------------------------------ */

function AboutTab() {
  return (
    <div className="space-y-6">
      <div className="bg-bg-panel border border-border-default rounded-xl p-8 text-center">
        <div className="flex items-center justify-center gap-3 mb-3">
          <span className="w-3 h-3 rounded-full bg-gold" />
          <h2 className="font-heading text-2xl font-semibold text-text-primary">File Intelligence Hub</h2>
        </div>
        <p className="text-sm text-text-muted mb-6">Local control plane for file-first automation.</p>

        <div className="flex flex-wrap justify-center gap-4 mb-6">
          <div className="px-3 py-1.5 bg-bg-sunken rounded-lg">
            <span className="text-[10px] font-mono text-text-faint uppercase block">GUI Version</span>
            <span className="text-xs font-mono text-text-muted">v1.0.0</span>
          </div>
          <div className="px-3 py-1.5 bg-bg-sunken rounded-lg">
            <span className="text-[10px] font-mono text-text-faint uppercase block">API Version</span>
            <span className="text-xs font-mono text-text-muted">v2.1.0</span>
          </div>
          <div className="px-3 py-1.5 bg-bg-sunken rounded-lg">
            <span className="text-[10px] font-mono text-text-faint uppercase block">Build</span>
            <span className="text-xs font-mono text-text-muted">2024.12.18-a1b2c3d</span>
          </div>
        </div>

        <p className="text-sm text-text-faint max-w-lg mx-auto leading-relaxed mb-6">
          Kimi GUI for File Intelligence Hub is a desktop interface for managing file automation
          with an intelligent review system. It provides a trust-first approach to file operations,
          ensuring every action is reviewed and every pattern is learned.
        </p>

        <div className="flex flex-wrap justify-center gap-3 mb-8">
          <Button variant="secondary" className="gap-2" asChild>
            <a href="/docs" target="_blank" rel="noopener noreferrer">
              <FileCode size={14} />
              API Documentation
            </a>
          </Button>
          <Button variant="secondary" className="gap-2" asChild>
            <a href="/openapi.json" target="_blank" rel="noopener noreferrer">
              <ExternalLink size={14} />
              OpenAPI Spec
            </a>
          </Button>
          <Button variant="secondary" className="gap-2" asChild>
            <a href="https://github.com" target="_blank" rel="noopener noreferrer">
              <Github size={14} />
              GitHub Repo
            </a>
          </Button>
        </div>

        <div className="border-t border-border-subtle pt-6">
          <div className="flex items-center justify-center gap-1.5 text-sm text-text-muted mb-1">
            <Heart size={13} className="text-red" />
            <span>Designed and built by Kimi</span>
          </div>
          <p className="text-xs text-text-faint">
            Trust-first file intelligence. Every action reviewed. Every pattern learned.
          </p>
        </div>
      </div>

      {/* System stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Connected Nodes', value: '6' },
          { label: 'Memory Items', value: '1,247' },
          { label: 'Tracked Files', value: '38,529' },
          { label: 'Registered Folders', value: '142' },
        ].map((stat) => (
          <div key={stat.label} className="bg-bg-panel border border-border-default rounded-xl p-4 text-center">
            <div className="text-xl font-heading font-bold text-text-primary">{stat.value}</div>
            <div className="text-[10px] font-mono text-text-faint uppercase tracking-wider mt-1">{stat.label}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Main Settings Page                                                 */
/* ------------------------------------------------------------------ */

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<TabKey>('connection')
  const [isConnected] = useState(true)

  const renderTabContent = () => {
    switch (activeTab) {
      case 'connection': return <ConnectionTab />
      case 'node-health': return <NodeHealthTab />
      case 'preferences': return <PreferencesTab />
      case 'trust': return <TrustTab />
      case 'notifications': return <NotificationsTab />
      case 'appearance': return <AppearanceTab />
      case 'shortcuts': return <ShortcutsTab />
      case 'about': return <AboutTab />
      default: return null
    }
  }

  return (
    <div>
      {/* Page header */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.2 }}
        className="mb-6"
      >
        <div className="flex items-center gap-3 mb-2">
          <Settings size={28} className="text-text-muted" />
          <h1 className="font-heading text-[32px] font-semibold text-text-primary tracking-tight">Settings</h1>
        </div>
        <div className="flex items-center gap-4">
          <p className="text-sm text-text-muted">
            Configure the File Intelligence Hub. Connected to API at{' '}
            <span className="font-mono text-text-faint">http://localhost:10000</span>.
          </p>
          <div
            className="flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium border shrink-0"
            style={{
              background: isConnected ? 'var(--green-dim)' : 'var(--red-dim)',
              borderColor: isConnected ? 'var(--green)' : 'var(--red)',
              color: isConnected ? 'var(--green)' : 'var(--red)',
            }}
          >
            {isConnected ? <Wifi size={12} /> : <WifiOff size={12} />}
            {isConnected ? 'Connected' : 'Disconnected'}
          </div>
        </div>
      </motion.div>

      {/* Split layout: 3 col nav + 9 col content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left nav tabs */}
        <motion.nav
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
          className="lg:col-span-3 space-y-0.5"
        >
          {TAB_LIST.map((tab, i) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.key
            return (
              <motion.button
                key={tab.key}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.03, duration: 0.3, ease: 'easeOut' }}
                onClick={() => setActiveTab(tab.key)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-left text-sm font-medium transition-all duration-150 relative ${
                  isActive
                    ? 'bg-bg-elevated text-text-primary'
                    : 'text-text-muted hover:bg-bg-elevated hover:text-text-primary'
                }`}
              >
                {isActive && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-gold rounded-full" />
                )}
                <Icon size={16} className={isActive ? 'text-gold' : 'text-text-faint'} />
                <span>{tab.label}</span>
                {isActive && <ChevronRight size={14} className="ml-auto text-text-faint" />}
              </motion.button>
            )
          })}
        </motion.nav>

        {/* Right content */}
        <div className="lg:col-span-9">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              {renderTabContent()}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}
