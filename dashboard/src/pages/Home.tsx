import { useState, useEffect, useRef } from 'react'
import { motion, useInView } from 'framer-motion'
import {
  Zap,
  ShieldCheck,
  FolderOpen,
  Activity,
  Sparkles,
  TrendingUp,
  AlertTriangle,
  Check,
  X,
  Info,
  Server,
  Terminal,
  Download,
  Workflow,
  Heart,
  Pencil,
  Lock,
  ChevronRight,
} from 'lucide-react'

/* ──────────────────────────── mock data ──────────────────────────── */

const STATS = [
  {
    label: 'Active Jobs',
    value: 24,
    suffix: '',
    delta: '+3 today',
    deltaColor: 'var(--green)',
    icon: Zap,
    iconColor: 'var(--gold)',
    iconBg: 'var(--gold-dim)',
    valueColor: 'var(--gold)',
  },
  {
    label: 'Pending Reviews',
    value: 7,
    suffix: '',
    delta: '2 urgent',
    deltaColor: 'var(--red)',
    icon: ShieldCheck,
    iconColor: 'var(--cyan)',
    iconBg: 'var(--cyan-dim)',
    valueColor: 'var(--cyan)',
  },
  {
    label: 'Files Tracked',
    value: 12847,
    suffix: '',
    delta: '+156 today',
    deltaColor: 'var(--green)',
    icon: FolderOpen,
    iconColor: 'var(--blue)',
    iconBg: 'var(--blue-dim)',
    valueColor: 'var(--blue)',
  },
  {
    label: 'System Health',
    value: 98.2,
    suffix: '%',
    delta: 'All nodes up',
    deltaColor: 'var(--green)',
    icon: Activity,
    iconColor: 'var(--green)',
    iconBg: 'var(--green-dim)',
    valueColor: 'var(--green)',
  },
]

interface PredictionRow {
  id: string
  fileName: string
  path: string
  userAction: string
  systemAction: string
  confidence: number
  trustNote: string
}

const PREDICTIONS: PredictionRow[] = [
  {
    id: 'p1',
    fileName: 'Q4-Report-v3-final-FINAL.pdf',
    path: '/Documents/Reports/',
    userAction: 'Archive after 30 days',
    systemAction: 'Keep — accessed yesterday',
    confidence: 87,
    trustNote: 'The system recommends Keep because this file was accessed yesterday, contradicting your usual 30-day archive pattern. Your rule may need updating.',
  },
  {
    id: 'p2',
    fileName: 'IMG_2847.jpg',
    path: '/Photos/2024/',
    userAction: 'Move to Archive after 90 days',
    systemAction: 'Keep — in active folder',
    confidence: 72,
    trustNote: 'This photo is in a recently accessed folder. System suggests keeping it.',
  },
  {
    id: 'p3',
    fileName: 'temp-export.csv',
    path: '/Downloads/',
    userAction: 'Delete after 1 day',
    systemAction: 'Delete — old temp file',
    confidence: 94,
    trustNote: 'Both you and the system agree this temp file should be deleted.',
  },
  {
    id: 'p4',
    fileName: 'Budget-2024.xlsx',
    path: '/Finance/',
    userAction: 'Move to /Finance/Archive/',
    systemAction: 'Keep — modified 2 days ago',
    confidence: 68,
    trustNote: 'File was modified recently despite your usual archiving pattern.',
  },
]

type ActivityType = 'job-created' | 'review-pending' | 'action-approved' | 'action-rejected' | 'error' | 'info'

interface ActivityItem {
  id: string
  type: ActivityType
  description: string
  timestamp: string
}

const ACTIVITIES: ActivityItem[] = [
  { id: 'a1', type: 'job-created', description: 'Job #4821 created — scan /Downloads folder', timestamp: '2m ago' },
  { id: 'a2', type: 'review-pending', description: 'Review required — move 3 files to Archive', timestamp: '5m ago' },
  { id: 'a3', type: 'action-approved', description: 'Approved — renamed 12 files in /Photos', timestamp: '12m ago' },
  { id: 'a4', type: 'action-rejected', description: 'Rejected — delete request for /Temp/cache', timestamp: '18m ago' },
  { id: 'a5', type: 'error', description: 'Error — worker node-2 heartbeat timeout', timestamp: '25m ago' },
  { id: 'a6', type: 'info', description: 'Folder scan complete — 47 new files indexed', timestamp: '32m ago' },
  { id: 'a7', type: 'job-created', description: 'Job #4820 created — cleanup /Temp', timestamp: '45m ago' },
  { id: 'a8', type: 'action-approved', description: 'Approved — moved 5 files to Archive', timestamp: '1h ago' },
]

const ACTIVITY_CONFIG: Record<ActivityType, { borderColor: string; icon: React.ComponentType<{ size?: number; className?: string }>; iconColor: string }> = {
  'job-created': { borderColor: 'var(--green)', icon: Zap, iconColor: 'var(--green)' },
  'review-pending': { borderColor: 'var(--gold)', icon: ShieldCheck, iconColor: 'var(--gold)' },
  'action-approved': { borderColor: 'var(--green)', icon: Check, iconColor: 'var(--green)' },
  'action-rejected': { borderColor: 'var(--red)', icon: X, iconColor: 'var(--red)' },
  'error': { borderColor: 'var(--red)', icon: AlertTriangle, iconColor: 'var(--red)' },
  'info': { borderColor: 'var(--cyan)', icon: Info, iconColor: 'var(--cyan)' },
}

interface NodeStatus {
  name: string
  status: 'healthy' | 'warning' | 'error'
  uptime: string
  heartbeat: string
}

const NODES: NodeStatus[] = [
  { name: 'node-primary', status: 'healthy', uptime: '24d 7h', heartbeat: '12ms' },
  { name: 'node-worker-1', status: 'healthy', uptime: '12d 3h', heartbeat: '18ms' },
  { name: 'node-worker-2', status: 'warning', uptime: '8d 14h', heartbeat: '245ms' },
  { name: 'node-scanner', status: 'healthy', uptime: '3d 22h', heartbeat: '8ms' },
]

const JOB_QUEUE = {
  queued: 8,
  running: 4,
  completed: 1247,
  failed: 3,
}

/* ──────────────────── reusable: AnimatedCounter ──────────────────── */

function AnimatedCounter({ target, suffix = '', duration = 1200 }: { target: number; suffix?: string; duration?: number }) {
  const [count, setCount] = useState(0)
  const ref = useRef<HTMLSpanElement>(null)
  const isInView = useInView(ref, { once: true })
  const hasAnimated = useRef(false)

  useEffect(() => {
    if (!isInView || hasAnimated.current) return
    hasAnimated.current = true

    const start = performance.now()
    const animate = (now: number) => {
      const elapsed = now - start
      const progress = Math.min(elapsed / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3) // ease-out cubic
      setCount(Math.round(eased * target))
      if (progress < 1) requestAnimationFrame(animate)
    }
    requestAnimationFrame(animate)
  }, [isInView, target, duration])

  const display = target >= 1000
    ? count.toLocaleString()
    : String(count)

  return (
    <span ref={ref}>
      {display}{suffix}
    </span>
  )
}

/* ──────────────────────── reusable: StatCard ─────────────────────── */

function StatCard({
  stat,
  index,
}: {
  stat: typeof STATS[0]
  index: number
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.5,
        delay: index * 0.08,
        ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
      }}
      className="card-base p-4"
    >
      <div className="flex items-start justify-between mb-3">
        <div
          className="w-9 h-9 rounded-full flex items-center justify-center"
          style={{ background: stat.iconBg }}
        >
          <stat.icon size={18} style={{ color: stat.iconColor }} />
        </div>
        <div
          className="flex items-center gap-1 text-[11px] font-mono"
          style={{ color: stat.deltaColor }}
        >
          {stat.delta.includes('today') || stat.delta.includes('+') ? (
            <TrendingUp size={12} />
          ) : stat.delta.includes('urgent') ? (
            <AlertTriangle size={12} />
          ) : stat.delta === 'All nodes up' ? (
            <Check size={12} />
          ) : null}
          <span>{stat.delta}</span>
        </div>
      </div>
      <div
        className="text-4xl font-heading font-bold tracking-tight leading-none mb-1.5"
        style={{ color: stat.valueColor }}
      >
        <AnimatedCounter target={stat.value} suffix={stat.suffix} />
      </div>
      <div className="text-xs font-mono text-text-faint uppercase tracking-wide">
        {stat.label}
      </div>
    </motion.div>
  )
}

/* ──────────────────────── reusable: SectionHeader ─────────────────── */

function SectionHeader({
  title,
  icon: Icon,
  iconColor = 'var(--text-primary)',
  subtitle,
}: {
  title: string
  icon: React.ComponentType<{ size?: number; className?: string }>
  iconColor?: string
  subtitle?: string
}) {
  return (
    <div className="mb-3">
      <div className="flex items-center gap-2 mb-1">
        <span style={{ color: iconColor }}>
          <Icon size={18} />
        </span>
        <h2 className="font-heading text-lg font-semibold text-text-primary tracking-tight">
          {title}
        </h2>
      </div>
      {subtitle && (
        <p className="text-[13px] text-text-muted ml-6">{subtitle}</p>
      )}
    </div>
  )
}

/* ───────────────────── reusable: ActionButton ────────────────────── */

function ActionButton({
  variant,
  children,
  icon: Icon,
  badge,
  onClick,
}: {
  variant: 'primary' | 'secondary' | 'ghost'
  children: React.ReactNode
  icon?: React.ComponentType<{ size?: number; className?: string }>
  badge?: number
  onClick?: () => void
}) {
  const baseClasses = 'w-full flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-all duration-150 relative'

  const variantClasses = {
    primary: 'bg-gold text-text-inverse hover:brightness-110',
    secondary: 'bg-bg-elevated text-text-primary border border-border-default hover:border-border-hover',
    ghost: 'bg-transparent text-text-muted hover:bg-bg-elevated hover:text-text-primary',
  }

  return (
    <button className={`${baseClasses} ${variantClasses[variant]}`} onClick={onClick}>
      {Icon && <Icon size={16} />}
      <span>{children}</span>
      {badge !== undefined && (
        <span className="ml-auto flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-mono font-semibold bg-gold text-text-inverse">
          {badge}
        </span>
      )}
    </button>
  )
}

/* ──────────────────────────── Dashboard ──────────────────────────── */

export default function Home() {
  const [activityFilter, setActivityFilter] = useState<ActivityType | 'all'>('all')
  const [selectedPrediction, setSelectedPrediction] = useState<string | null>(PREDICTIONS[0]?.id ?? null)

  const filteredActivities = activityFilter === 'all'
    ? ACTIVITIES
    : ACTIVITIES.filter((a) => a.type === activityFilter)

  const activityFilters: { label: string; value: ActivityType | 'all' }[] = [
    { label: 'All', value: 'all' },
    { label: 'Jobs', value: 'job-created' },
    { label: 'Reviews', value: 'review-pending' },
    { label: 'Actions', value: 'action-approved' },
    { label: 'Errors', value: 'error' },
  ]

  const selectedTrustNote = PREDICTIONS.find((p) => p.id === selectedPrediction)?.trustNote ?? ''

  // Job queue bar proportions
  const totalJobs = JOB_QUEUE.queued + JOB_QUEUE.running + JOB_QUEUE.completed + JOB_QUEUE.failed
  const queuedPct = (JOB_QUEUE.queued / totalJobs) * 100
  const runningPct = (JOB_QUEUE.running / totalJobs) * 100
  const completedPct = (JOB_QUEUE.completed / totalJobs) * 100
  const failedPct = (JOB_QUEUE.failed / totalJobs) * 100

  return (
    <div className="space-y-6">
      {/* ───── Section 1: Welcome Header ───── */}
      <motion.section
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4, delay: 0.1 }}
      >
        <h1 className="font-heading text-3xl md:text-[32px] font-semibold text-text-primary tracking-tight mb-2">
          Welcome back, Operator.
        </h1>
        <p className="text-sm text-text-muted mb-2">
          File Intelligence Hub is observing <strong className="text-text-primary">12</strong> folders, tracking{' '}
          <strong className="text-text-primary">12,847</strong> files, with{' '}
          <strong className="text-cyan">7</strong> pending decisions.
        </p>
        <p className="text-xs font-mono text-text-faint">
          Last sync: {new Date().toLocaleTimeString('en-US', { hour12: false })}
        </p>
        <div className="mt-4 border-b border-border-subtle" />
      </motion.section>

      {/* ───── Section 2: Stats Row ───── */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {STATS.map((stat, i) => (
          <StatCard key={stat.label} stat={stat} index={i} />
        ))}
      </section>

      {/* ───── Section 3: Main Content Grid ───── */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Column (8 cols): Prediction Board + Activity Feed */}
        <div className="lg:col-span-8 space-y-4">
          {/* Panel A: Prediction Board */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.35, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] }}
            className="card-base p-4"
          >
            <SectionHeader
              title="Prediction Board"
              icon={Sparkles}
              iconColor="var(--purple)"
              subtitle="Files where your usual action differs from the system's recommendation"
            />

            {/* Prediction table */}
            <div className="overflow-x-auto mt-3">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-border-default">
                    <th className="text-[11px] font-mono font-medium text-text-faint uppercase tracking-wider pb-2 pr-3">File/Folder</th>
                    <th className="text-[11px] font-mono font-medium text-text-faint uppercase tracking-wider pb-2 pr-3">Your Usual</th>
                    <th className="text-[11px] font-mono font-medium text-text-faint uppercase tracking-wider pb-2 pr-3">System Says</th>
                    <th className="text-[11px] font-mono font-medium text-text-faint uppercase tracking-wider pb-2 pr-3">Confidence</th>
                    <th className="text-[11px] font-mono font-medium text-text-faint uppercase tracking-wider pb-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {PREDICTIONS.map((row, i) => (
                    <motion.tr
                      key={row.id}
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.4,
                        delay: 0.4 + i * 0.06,
                        ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
                      }}
                      className={`border-b border-border-subtle last:border-0 hover:bg-bg-elevated/50 transition-colors cursor-pointer ${
                        selectedPrediction === row.id ? 'bg-bg-elevated/50' : ''
                      }`}
                      onClick={() => setSelectedPrediction(row.id)}
                    >
                      <td className="py-3 pr-3">
                        <div className="text-sm text-text-primary font-medium truncate max-w-[200px]">
                          {row.fileName}
                        </div>
                        <div className="text-[11px] font-mono text-text-faint truncate max-w-[200px]">
                          {row.path}
                        </div>
                      </td>
                      <td className="py-3 pr-3">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono font-medium border"
                          style={{
                            background: 'var(--blue-dim)',
                            borderColor: 'var(--blue)',
                            color: 'var(--blue)',
                          }}
                        >
                          {row.userAction}
                        </span>
                      </td>
                      <td className="py-3 pr-3">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono font-medium border"
                          style={{
                            background: 'var(--purple-dim)',
                            borderColor: 'var(--purple)',
                            color: 'var(--purple)',
                          }}
                        >
                          {row.systemAction}
                        </span>
                      </td>
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--bg-sunken)' }}>
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${row.confidence}%` }}
                              transition={{ duration: 0.8, delay: 0.6 + i * 0.1 }}
                              className="h-full rounded-full"
                              style={{ background: 'linear-gradient(90deg, var(--purple), var(--purple-dim))' }}
                            />
                          </div>
                          <span className="text-[11px] font-mono text-purple font-medium">
                            {row.confidence}%
                          </span>
                        </div>
                      </td>
                      <td className="py-3">
                        <div className="flex items-center gap-1">
                          <button className="p-1 rounded hover:bg-green-dim text-text-muted hover:text-green transition-colors" title="Accept">
                            <Check size={14} />
                          </button>
                          <button className="p-1 rounded hover:bg-blue-dim text-text-muted hover:text-blue transition-colors" title="Edit">
                            <Pencil size={14} />
                          </button>
                          <button className="p-1 rounded hover:bg-red-dim text-text-muted hover:text-red transition-colors" title="Reject">
                            <X size={14} />
                          </button>
                          <button className="p-1 rounded hover:bg-gold-dim text-text-muted hover:text-gold transition-colors" title="Protect">
                            <Lock size={14} />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Trust Banner */}
            {selectedTrustNote && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="mt-3 rounded-lg p-3 text-[13px] text-text-muted bg-bg-sunken gold-border-left leading-relaxed"
              >
                {selectedTrustNote}
              </motion.div>
            )}

            {/* Footer link */}
            <div className="mt-3 flex justify-end">
              <button className="flex items-center gap-1 text-[13px] text-blue hover:underline">
                View all predictions <ChevronRight size={14} />
              </button>
            </div>
          </motion.div>

          {/* Panel B: Recent Activity Feed */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.45, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] }}
            className="card-base p-4"
          >
            <SectionHeader title="Recent Activity" icon={Activity} />

            {/* Filter tabs */}
            <div className="flex flex-wrap gap-1 mb-3 ml-0">
              {activityFilters.map((f) => (
                <button
                  key={f.value}
                  onClick={() => setActivityFilter(f.value)}
                  className={`px-3 py-1 rounded-md text-[12px] font-medium transition-all duration-150 ${
                    activityFilter === f.value
                      ? 'bg-bg-elevated text-text-primary border border-border-default'
                      : 'text-text-muted hover:text-text-primary hover:bg-bg-elevated/50'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {/* Feed items */}
            <div className="max-h-[300px] overflow-y-auto space-y-1 pr-1">
              {filteredActivities.map((item, i) => {
                const config = ACTIVITY_CONFIG[item.type]
                return (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{
                      duration: 0.4,
                      delay: 0.5 + i * 0.04,
                      ease: 'easeOut',
                    }}
                    className="flex items-start gap-3 rounded-lg p-2.5 hover:bg-bg-elevated/40 transition-colors"
                    style={{ borderLeft: `2px solid ${config.borderColor}` }}
                  >
                    <span style={{ color: config.iconColor }} className="mt-0.5 shrink-0">
                      <config.icon size={16} />
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] text-text-primary leading-snug">{item.description}</p>
                      <span className="text-[11px] font-mono text-text-faint">{item.timestamp}</span>
                    </div>
                  </motion.div>
                )
              })}
            </div>
          </motion.div>
        </div>

        {/* Right Column (4 cols): System Health + Quick Actions */}
        <div className="lg:col-span-4 space-y-4">
          {/* Panel C: System Health */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.5, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] }}
            className="card-base p-4"
          >
            <SectionHeader title="System Health" icon={Server} />

            {/* Node list */}
            <div className="space-y-2.5 mt-3">
              {NODES.map((node, i) => (
                <motion.div
                  key={node.name}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.3, delay: 0.55 + i * 0.1 }}
                  className="flex items-center gap-3"
                >
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      node.status === 'healthy'
                        ? 'bg-green'
                        : node.status === 'warning'
                        ? 'bg-gold'
                        : 'bg-red'
                    }`}
                  />
                  <span className="text-[12px] font-mono text-text-primary flex-1 truncate">{node.name}</span>
                  <span className="text-[11px] font-mono text-text-faint">{node.uptime}</span>
                  <span
                    className={`text-[11px] font-mono font-medium ${
                      parseInt(node.heartbeat) > 200 ? 'text-gold' : 'text-green'
                    }`}
                  >
                    {node.heartbeat}
                  </span>
                </motion.div>
              ))}
            </div>

            {/* Mini sparkline chart */}
            <div className="mt-4 pt-3 border-t border-border-subtle">
              <div className="text-[11px] font-mono text-text-faint mb-2">Response time (last hour)</div>
              <svg viewBox="0 0 200 40" className="w-full h-10" preserveAspectRatio="none">
                <polyline
                  fill="none"
                  stroke="var(--cyan)"
                  strokeWidth="1.5"
                  points="0,35 25,30 50,32 75,25 100,28 125,20 150,22 175,15 200,18"
                />
                <polygon
                  fill="var(--cyan)"
                  fillOpacity="0.1"
                  points="0,35 25,30 50,32 75,25 100,28 125,20 150,22 175,15 200,18 200,40 0,40"
                />
              </svg>
            </div>

            {/* Footer link */}
            <div className="mt-3 flex justify-end">
              <button className="flex items-center gap-1 text-[13px] text-blue hover:underline">
                View all nodes <ChevronRight size={14} />
              </button>
            </div>
          </motion.div>

          {/* Panel D: Quick Actions */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.55, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] }}
            className="card-base p-4"
          >
            <SectionHeader title="Quick Actions" icon={Zap} />
            <div className="space-y-2 mt-3">
              {[
                { label: 'Scan Folder Now', variant: 'primary' as const, icon: undefined, badge: undefined },
                { label: 'Run File Cleanup', variant: 'secondary' as const, icon: undefined, badge: undefined },
                { label: 'Review Pending Decisions', variant: 'secondary' as const, icon: undefined, badge: 7 },
                { label: 'Open Operator Terminal', variant: 'ghost' as const, icon: Terminal, badge: undefined },
                { label: 'Export Report', variant: 'ghost' as const, icon: Download, badge: undefined },
              ].map((action, i) => (
                <motion.div
                  key={action.label}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: 0.6 + i * 0.05 }}
                >
                  <ActionButton
                    variant={action.variant}
                    icon={action.icon}
                    badge={action.badge}
                  >
                    {action.label}
                  </ActionButton>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* ───── Section 4: Jobs Overview Bar ───── */}
      <motion.section
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.6, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] }}
        className="card-base p-4"
      >
        <div className="flex items-center gap-2 mb-4">
          <Workflow size={18} className="text-text-muted" />
          <h3 className="font-heading text-base font-semibold text-text-primary tracking-tight">
            Job Queue Status
          </h3>
        </div>

        {/* Status groups */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4">
          {[
            { label: 'Queued', value: JOB_QUEUE.queued, color: 'var(--text-muted)', bg: 'var(--bg-elevated)' },
            { label: 'Running', value: JOB_QUEUE.running, color: 'var(--gold)', bg: 'var(--gold-dim)', spinning: true },
            { label: 'Completed', value: JOB_QUEUE.completed, color: 'var(--green)', bg: 'var(--green-dim)' },
            { label: 'Failed', value: JOB_QUEUE.failed, color: 'var(--red)', bg: 'var(--red-dim)' },
          ].map((group) => (
            <div key={group.label} className="text-center">
              <div className="flex items-center justify-center gap-2 mb-1">
                <span
                  className="text-xl font-heading font-bold"
                  style={{ color: group.color }}
                >
                  <AnimatedCounter target={group.value} />
                </span>
                {group.spinning && (
                  <span className="w-3 h-3 border-2 border-gold border-t-transparent rounded-full animate-spin" />
                )}
              </div>
              <span
                className="inline-block px-2 py-0.5 rounded text-[11px] font-mono font-medium"
                style={{ background: group.bg, color: group.color }}
              >
                {group.label}
              </span>
            </div>
          ))}
        </div>

        {/* Progress bar */}
        <div className="w-full h-1.5 rounded-full overflow-hidden flex" style={{ background: 'var(--bg-sunken)' }}>
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${queuedPct}%` }}
            transition={{ duration: 1, delay: 0.7, ease: 'easeOut' }}
            className="h-full"
            style={{ background: 'var(--text-muted)' }}
          />
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${runningPct}%` }}
            transition={{ duration: 1, delay: 0.8, ease: 'easeOut' }}
            className="h-full"
            style={{ background: 'var(--gold)' }}
          />
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${completedPct}%` }}
            transition={{ duration: 1, delay: 0.9, ease: 'easeOut' }}
            className="h-full"
            style={{ background: 'var(--green)' }}
          />
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${failedPct}%` }}
            transition={{ duration: 1, delay: 1.0, ease: 'easeOut' }}
            className="h-full"
            style={{ background: 'var(--red)' }}
          />
        </div>
      </motion.section>

      {/* ───── Section 5: Trust Banner ───── */}
      <motion.section
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.7 }}
        className="card-base p-4 gold-border-left animate-pulse-gold"
      >
        <div className="flex items-start gap-3">
          <Heart size={18} className="text-gold mt-0.5 shrink-0" />
          <div>
            <p className="text-[13px] text-text-muted leading-relaxed">
              <strong className="text-text-primary">Trust-First Mode Active</strong> — Every destructive action is reviewed. The system learns your preferences and shows you why recommendations differ from your usual patterns.
            </p>
            <button className="flex items-center gap-1 text-[13px] text-blue hover:underline mt-2">
              Learn more about trust settings <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </motion.section>
    </div>
  )
}
