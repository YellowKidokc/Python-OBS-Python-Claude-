import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Brain,
  ScanEye,
  Sparkles,
  ShieldCheck,
  Database,
  Terminal,
  Server,
  RefreshCw,
  Square,
  Search,
  Check,
  Pencil,
  X,
  Lock,
  Zap,
  AlertTriangle,
  Layers,
  Bot,
  FolderTree,
  Plus,
  Minus,
  Pause,
  LockIcon,
  Eye,
  EyeOff,
  FolderOpen,
  Link,
  BarChart3,
} from 'lucide-react'
import { Switch } from '@/components/ui/switch'
import { Slider } from '@/components/ui/slider'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'
import {
  messages as mockMessages,
  sources as mockSources,
  walls as mockWalls,
  watchedFolders as mockWatchedFolders,
  sourceColors,
} from '@/data/topOfMindMock'
import type { Message, Source, Wall } from '@/data/topOfMindMock'

/* ------------------------------------------------------------------ */
/*  Source icon helper                                                  */
/* ------------------------------------------------------------------ */
function SourceIcon({ kind, size = 16 }: { kind: string; size?: number }) {
  const color = sourceColors[kind] ?? '#9aa3b5'
  switch (kind) {
    case 'scanner': return <ScanEye size={size} style={{ color }} />
    case 'predictor': return <Sparkles size={size} style={{ color }} />
    case 'reviewer': return <ShieldCheck size={size} style={{ color }} />
    case 'memory': return <Database size={size} style={{ color }} />
    case 'operator': return <Terminal size={size} style={{ color }} />
    case 'system': return <Server size={size} style={{ color }} />
    default: return <Bot size={size} style={{ color }} />
  }
}

/* ------------------------------------------------------------------ */
/*  Timestamp helper                                                    */
/* ------------------------------------------------------------------ */
function timeAgo(iso: string): string {
  const now = new Date('2024-01-15T12:00:00Z').getTime()
  const then = new Date(iso).getTime()
  const diff = Math.max(0, now - then)
  const m = Math.floor(diff / 60000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  const d = Math.floor(h / 24)
  return `${d}d ago`
}

/* ------------------------------------------------------------------ */
/*  Role badge config                                                   */
/* ------------------------------------------------------------------ */
const roleConfig: Record<string, { label: string; color: string }> = {
  observation: { label: 'Observation', color: '#5fb3ae' },
  prediction: { label: 'Prediction', color: '#a78bfa' },
  'review-request': { label: 'Review', color: '#d9a441' },
  'memory-recall': { label: 'Memory', color: '#60a5fa' },
  'action-complete': { label: 'Complete', color: '#4ade80' },
  'system-alert': { label: 'System', color: '#9aa3b5' },
}

/* ------------------------------------------------------------------ */
/*  Stagger animation variants                                          */
/* ------------------------------------------------------------------ */
const containerVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } },
}

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] } },
}

const sidebarItemVariants = {
  hidden: { opacity: 0, x: -12 },
  show: { opacity: 1, x: 0, transition: { duration: 0.3, ease: 'easeOut' as const } },
}

/* ================================================================== */
/*  MAIN PAGE COMPONENT                                                 */
/* ================================================================== */
export default function TopOfMind() {
  /* -- state -------------------------------------------------------- */
  const [messages, setMessages] = useState<Message[]>(mockMessages)
  const [sources, setSources] = useState<Source[]>(mockSources)
  const [walls] = useState<Wall[]>(mockWalls)
  const [watchedFolders] = useState(mockWatchedFolders)

  const [activeTab, setActiveTab] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [sourceFilter, setSourceFilter] = useState('all')
  const [sortBy, setSortBy] = useState('relevance')
  const [showWallsOnly, setShowWallsOnly] = useState(false)
  const [combineMode, setCombineMode] = useState(false)
  const [selectedMessages, setSelectedMessages] = useState<Set<string>>(new Set())
  const [detailMessage, setDetailMessage] = useState<Message | null>(null)
  const [endAllOpen, setEndAllOpen] = useState(false)
  const [endAllConfirm, setEndAllConfirm] = useState('')
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [autoCombine, setAutoCombine] = useState(true)
  const [combineThreshold, setCombineThreshold] = useState([5])

  /* -- keyboard shortcuts ------------------------------------------- */
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      switch (e.key.toLowerCase()) {
        case 'r': handleRefresh(); break
        case 'escape': setDetailMessage(null); setEndAllOpen(false); break
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  /* -- filtered messages -------------------------------------------- */
  const filteredMessages = useMemo(() => {
    let result = [...messages]

    // Tab filter
    if (activeTab === 'unread') {
      // Mock: treat all as unread for demo
    } else if (activeTab === 'urgent') {
      result = result.filter((m) => m.priority >= 7)
    } else if (activeTab === 'by-source') {
      if (sourceFilter !== 'all') {
        result = result.filter((m) => m.source_id === sourceFilter)
      }
    } else if (activeTab === 'walls') {
      result = result.filter((m) => m.wall !== null)
    }

    // Source filter (when not on by-source tab)
    if (activeTab !== 'by-source' && sourceFilter !== 'all') {
      result = result.filter((m) => m.source_id === sourceFilter)
    }

    // Walls only toggle
    if (showWallsOnly) {
      result = result.filter((m) => m.wall !== null)
    }

    // Search
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      result = result.filter(
        (m) =>
          m.body.toLowerCase().includes(q) ||
          m.source_label.toLowerCase().includes(q) ||
          (m.folder && m.folder.toLowerCase().includes(q)),
      )
    }

    // Sort
    if (sortBy === 'newest') {
      result.sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at))
    } else if (sortBy === 'oldest') {
      result.sort((a, b) => +new Date(a.created_at) - +new Date(b.created_at))
    } else if (sortBy === 'priority') {
      result.sort((a, b) => b.priority - a.priority)
    }
    // relevance = default order

    return result
  }, [messages, activeTab, sourceFilter, showWallsOnly, searchQuery, sortBy])

  /* -- handlers ----------------------------------------------------- */
  const handleRefresh = useCallback(() => {
    setIsRefreshing(true)
    setTimeout(() => setIsRefreshing(false), 800)
  }, [])

  const toggleSourceStatus = useCallback((sourceId: string) => {
    setSources((prev) =>
      prev.map((s) =>
        s.source_id === sourceId
          ? { ...s, paused: !s.paused, status: s.paused ? 'active' : 'paused' as const }
          : s,
      ),
    )
  }, [])

  const toggleSourceMute = useCallback((sourceId: string) => {
    setSources((prev) =>
      prev.map((s) => (s.source_id === sourceId ? { ...s, muted: !s.muted } : s)),
    )
  }, [])

  const toggleMessageSelect = useCallback((id: string) => {
    setSelectedMessages((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  const handleDismiss = useCallback((id: string) => {
    setMessages((prev) => prev.filter((m) => m.id !== id))
  }, [])

  const handleAccept = useCallback((id: string) => {
    setMessages((prev) => prev.filter((m) => m.id !== id))
  }, [])

  const totalMessageCount = messages.length

  /* ================================================================= */
  /*  RENDER                                                             */
  /* ================================================================= */
  return (
    <div className="space-y-6">
      {/* ====== PAGE HEADER ====== */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
        className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-4 border-b border-border-subtle"
      >
        {/* Title */}
        <div>
          <div className="flex items-center gap-3">
            <Brain size={28} className="text-purple" />
            <h1 className="font-heading text-[32px] font-semibold text-text-primary tracking-[-0.015em]">
              Top of Mind
            </h1>
          </div>
          <p className="text-body text-text-muted mt-1">
            Live feed from all AI sources. Messages are ranked by relevance, urgency, and your preference patterns.
          </p>
        </div>

        {/* Controls */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] }}
          className="flex items-center flex-wrap gap-3"
        >
          {/* Source filter */}
          <Select value={sourceFilter} onValueChange={setSourceFilter}>
            <SelectTrigger className="w-[150px] h-9 bg-bg-elevated border-border-default text-text-primary text-[13px]">
              <SelectValue placeholder="All Sources" />
            </SelectTrigger>
            <SelectContent className="bg-bg-panel border-border-default">
              <SelectItem value="all" className="text-text-primary text-[13px]">All Sources</SelectItem>
              {sources.map((s) => (
                <SelectItem key={s.source_id} value={s.source_id} className="text-text-primary text-[13px]">
                  <span className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full" style={{ background: sourceColors[s.kind] }} />
                    {s.label}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Wall toggle */}
          <div className="flex items-center gap-2">
            <Switch
              id="wall-toggle"
              checked={showWallsOnly}
              onCheckedChange={setShowWallsOnly}
            />
            <label htmlFor="wall-toggle" className="text-[13px] text-text-muted cursor-pointer select-none">
              Walls Only
            </label>
          </div>

          {/* Combine toggle */}
          <div className="flex items-center gap-2">
            <Switch
              id="combine-toggle"
              checked={combineMode}
              onCheckedChange={setCombineMode}
              className={combineMode ? 'data-[state=checked]:bg-gold' : ''}
            />
            <label
              htmlFor="combine-toggle"
              className={cn('text-[13px] cursor-pointer select-none', combineMode ? 'text-gold' : 'text-text-muted')}
            >
              Combine
            </label>
          </div>

          {/* Refresh */}
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 text-text-muted hover:text-text-primary"
            onClick={handleRefresh}
          >
            <RefreshCw size={16} className={cn(isRefreshing && 'animate-spin-slow')} />
          </Button>

          {/* End All */}
          <Button
            variant="outline"
            size="sm"
            className="h-9 bg-red-dim text-red border-red hover:bg-red hover:text-text-inverse text-[13px] gap-2"
            onClick={() => setEndAllOpen(true)}
          >
            <Square size={14} />
            End All
          </Button>
        </motion.div>
      </motion.div>

      {/* ====== MAIN CONTENT GRID ====== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* ====== LEFT: MESSAGE FEED (8 cols) ====== */}
        <div className="lg:col-span-8 space-y-4">
          {/* Feed header */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.15 }}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="bg-bg-panel border border-border-default h-9">
                <TabsTrigger value="all" className="text-[12px] data-[state=active]:bg-bg-elevated data-[state=active]:text-text-primary">
                  All <span className="ml-1.5 text-[10px] font-mono text-text-faint">{totalMessageCount}</span>
                </TabsTrigger>
                <TabsTrigger value="urgent" className="text-[12px] data-[state=active]:bg-bg-elevated data-[state=active]:text-text-primary">
                  Urgent
                </TabsTrigger>
                <TabsTrigger value="walls" className="text-[12px] data-[state=active]:bg-bg-elevated data-[state=active]:text-text-primary">
                  Walls
                </TabsTrigger>
                <TabsTrigger value="by-source" className="text-[12px] data-[state=active]:bg-bg-elevated data-[state=active]:text-text-primary">
                  By Source
                </TabsTrigger>
              </TabsList>
            </Tabs>

            <div className="flex items-center gap-3">
              {/* Search */}
              <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-faint" />
                <Input
                  placeholder="Search messages..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 h-9 w-[220px] bg-bg-sunken border-border-default text-text-primary placeholder:text-text-faint text-[13px] focus:border-cyan focus:ring-1 focus:ring-cyan-dim"
                />
              </div>

              {/* Sort */}
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-[140px] h-9 bg-bg-elevated border-border-default text-text-primary text-[13px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-bg-panel border-border-default">
                  <SelectItem value="relevance" className="text-text-primary text-[13px]">Relevance</SelectItem>
                  <SelectItem value="newest" className="text-text-primary text-[13px]">Newest</SelectItem>
                  <SelectItem value="oldest" className="text-text-primary text-[13px]">Oldest</SelectItem>
                  <SelectItem value="priority" className="text-text-primary text-[13px]">Priority</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </motion.div>

          {/* Combine mode banner */}
          <AnimatePresence>
            {combineMode && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="bg-gold-dim border border-gold rounded-xl px-4 py-3 flex items-center justify-between"
              >
                <div className="flex items-center gap-2 text-gold text-[13px]">
                  <Layers size={14} />
                  <span>
                    Combine mode active — select messages to merge ({selectedMessages.size} selected)
                  </span>
                </div>
                {selectedMessages.size >= 2 && (
                  <Button
                    size="sm"
                    className="h-7 bg-gold text-text-inverse hover:brightness-110 text-[12px] gap-1"
                  >
                    <Layers size={12} />
                    Combine {selectedMessages.size}
                  </Button>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Message list */}
          <ScrollArea className="h-[calc(100dvh-280px)] min-h-[400px]">
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="show"
              className="space-y-3 pr-3"
            >
              {filteredMessages.length === 0 ? (
                <EmptyState />
              ) : (
                filteredMessages.map((msg) => (
                  <MessageCard
                    key={msg.id}
                    message={msg}
                    combineMode={combineMode}
                    isSelected={selectedMessages.has(msg.id)}
                    onToggleSelect={() => toggleMessageSelect(msg.id)}
                    onDismiss={() => handleDismiss(msg.id)}
                    onAccept={() => handleAccept(msg.id)}
                    onOpenDetail={() => setDetailMessage(msg)}
                  />
                ))
              )}
            </motion.div>
          </ScrollArea>
        </div>

        {/* ====== RIGHT: SIDEBAR (4 cols) ====== */}
        <div className="lg:col-span-4 space-y-4">
          {/* Panel A: Active Sources */}
          <SourcesPanel
            sources={sources}
            messages={messages}
            onToggleStatus={toggleSourceStatus}
            onToggleMute={toggleSourceMute}
          />

          {/* Panel B: Active Walls */}
          <WallsPanel walls={walls} />

          {/* Panel C: Folder Controls */}
          <FolderPanel watchedFolders={watchedFolders} onRefresh={handleRefresh} />

          {/* Panel D: Combine Messages */}
          <CombinePanel
            autoCombine={autoCombine}
            onAutoCombineChange={setAutoCombine}
            combineThreshold={combineThreshold}
            onThresholdChange={setCombineThreshold}
          />
        </div>
      </div>

      {/* ====== MESSAGE DETAIL MODAL ====== */}
      <Dialog open={!!detailMessage} onOpenChange={() => setDetailMessage(null)}>
        <DialogContent className="max-w-[700px] bg-bg-panel border-border-default text-text-primary">
          {detailMessage && <MessageDetailContent message={detailMessage} onAccept={() => { handleAccept(detailMessage.id); setDetailMessage(null) }} onDismiss={() => { handleDismiss(detailMessage.id); setDetailMessage(null) }} />}
        </DialogContent>
      </Dialog>

      {/* ====== END-ALL CONFIRMATION DIALOG ====== */}
      <Dialog open={endAllOpen} onOpenChange={setEndAllOpen}>
        <DialogContent className="max-w-[500px] bg-bg-panel border-border-default text-text-primary">
          <DialogHeader className="text-center">
            <AlertTriangle size={48} className="text-red mx-auto mb-2" />
            <DialogTitle className="font-heading text-2xl font-semibold text-text-primary">
              End All Active Processes?
            </DialogTitle>
            <DialogDescription className="text-red text-[14px]">
              This will terminate all running jobs, scans, and pending predictions. Active file operations will be cancelled. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>

          <div className="bg-bg-sunken rounded-lg p-4 space-y-2 my-2">
            <div className="flex items-center gap-2 text-[13px] text-text-muted">
              <BarChart3 size={14} className="text-text-faint" />
              4 running jobs will be stopped
            </div>
            <div className="flex items-center gap-2 text-[13px] text-text-muted">
              <RefreshCw size={14} className="text-text-faint" />
              1 active folder scan will be cancelled
            </div>
            <div className="flex items-center gap-2 text-[13px] text-text-muted">
              <Sparkles size={14} className="text-text-faint" />
              7 pending predictions will be discarded
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[12px] font-mono text-text-faint uppercase tracking-wider">
              Type &quot;END ALL&quot; to confirm
            </label>
            <Input
              value={endAllConfirm}
              onChange={(e) => setEndAllConfirm(e.target.value)}
              placeholder="END ALL"
              className="bg-bg-sunken border-border-default text-text-primary placeholder:text-text-faint font-mono focus:border-red focus:ring-1 focus:ring-red-dim"
            />
          </div>

          <div className="flex gap-3 justify-end mt-2">
            <Button
              variant="outline"
              onClick={() => { setEndAllOpen(false); setEndAllConfirm('') }}
              className="border-border-default text-text-primary hover:bg-bg-elevated"
            >
              Cancel
            </Button>
            <Button
              disabled={endAllConfirm !== 'END ALL'}
              className={cn(
                'gap-2',
                endAllConfirm === 'END ALL'
                  ? 'bg-red text-text-inverse hover:bg-red hover:brightness-110'
                  : 'bg-red-dim text-red cursor-not-allowed',
              )}
              onClick={() => { setEndAllOpen(false); setEndAllConfirm('') }}
            >
              <Square size={14} />
              End All Processes
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

/* ================================================================== */
/*  MESSAGE CARD                                                       */
/* ================================================================== */
function MessageCard({
  message,
  combineMode,
  isSelected,
  onToggleSelect,
  onDismiss,
  onAccept,
  onOpenDetail,
}: {
  message: Message
  combineMode: boolean
  isSelected: boolean
  onToggleSelect: () => void
  onDismiss: () => void
  onAccept: () => void
  onOpenDetail: () => void
}) {
  const color = sourceColors[message.source_id] ?? '#9aa3b5'
  const role = roleConfig[message.role] ?? { label: message.role, color: '#9aa3b5' }

  return (
    <motion.div
      variants={itemVariants}
      layout
      className={cn(
        'relative bg-bg-panel border rounded-xl p-4 transition-all duration-200 cursor-pointer',
        'hover:border-border-hover hover:shadow-[0_4px_20px_rgba(0,0,0,0.2)]',
        isSelected ? 'border-gold shadow-[0_0_0_1px_rgba(217,164,65,0.3)]' : 'border-border-default',
      )}
      style={{ borderLeftWidth: '3px', borderLeftColor: color }}
      onClick={() => {
        if (combineMode) onToggleSelect()
        else onOpenDetail()
      }}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-3 min-w-0">
          {/* Checkbox in combine mode */}
          {combineMode && (
            <div
              className={cn(
                'w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors',
                isSelected
                  ? 'bg-gold border-gold'
                  : 'border-border-default bg-bg-sunken',
              )}
              onClick={(e) => { e.stopPropagation(); onToggleSelect() }}
            >
              {isSelected && <Check size={12} className="text-text-inverse" />}
            </div>
          )}

          {/* Source icon */}
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
            style={{ background: `${color}22` }}
          >
            <SourceIcon kind={message.source_id} size={16} />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[13px] font-medium text-text-primary">{message.source_label}</span>
              <Badge
                variant="outline"
                className="text-[10px] font-mono px-1.5 py-0 h-5 border-opacity-40"
                style={{ borderColor: role.color, color: role.color, background: `${role.color}22` }}
              >
                {role.label}
              </Badge>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Wall badge */}
          {message.wall && (
            <Badge variant="outline" className="text-[10px] font-mono gap-1 px-1.5 py-0 h-5 border-red text-red bg-red-dim">
              <LockIcon size={10} />
              Wall
            </Badge>
          )}
          {/* Priority indicator */}
          {message.priority >= 7 && (
            <Badge variant="outline" className="text-[10px] font-mono gap-1 px-1.5 py-0 h-5 border-gold text-gold bg-gold-dim">
              <AlertTriangle size={10} />
              {message.priority}
            </Badge>
          )}
          {/* Pinned */}
          {message.pinned && (
            <Lock size={12} className="text-gold" />
          )}
          <span className="text-[11px] font-mono text-text-faint">{timeAgo(message.created_at)}</span>
        </div>
      </div>

      {/* Body */}
      <p className="text-[13px] text-text-muted leading-relaxed mb-3 pl-0">
        {highlightRefs(message.body)}
      </p>

      {/* Tags */}
      <div className="flex items-center flex-wrap gap-2 mb-3">
        {message.folder && (
          <Badge variant="outline" className="text-[10px] font-mono gap-1 px-1.5 py-0 h-5 border-cyan text-cyan bg-cyan-dim">
            <FolderOpen size={10} />
            {message.folder}
          </Badge>
        )}
        {message.metadata?.file_refs?.slice(0, 2).map((ref) => (
          <Badge key={ref} variant="outline" className="text-[10px] font-mono gap-1 px-1.5 py-0 h-5 border-gold text-gold bg-gold-dim">
            <Link size={10} />
            {ref.split('/').pop()}
          </Badge>
        ))}
        {message.metadata?.confidence !== undefined && (
          <Badge variant="outline" className="text-[10px] font-mono gap-1 px-1.5 py-0 h-5 border-purple text-purple bg-purple-dim">
            <BarChart3 size={10} />
            {(message.metadata.confidence * 100).toFixed(0)}%
          </Badge>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between pt-2 border-t border-border-subtle">
        <div className="flex items-center gap-1">
          <ActionButton icon={<Check size={13} />} label="Accept" color="gold" onClick={(e) => { e.stopPropagation(); onAccept() }} />
          <ActionButton icon={<Pencil size={13} />} label="Edit" color="default" onClick={(e) => { e.stopPropagation(); onOpenDetail() }} />
          <ActionButton icon={<X size={13} />} label="Dismiss" color="muted" onClick={(e) => { e.stopPropagation(); onDismiss() }} />
          <ActionButton icon={<Lock size={13} />} label="Protect" color="cyan" onClick={(e) => { e.stopPropagation() }} />
          {message.priority <= 5 && (
            <ActionButton icon={<Zap size={13} />} label="Act" color="green" onClick={(e) => { e.stopPropagation() }} />
          )}
        </div>
      </div>
    </motion.div>
  )
}

/* Helper: highlight file/folder refs in message body */
function highlightRefs(body: string) {
  const parts: (string | React.JSX.Element)[] = []
  const regex = /(\/[^\s,]+)/g
  let lastIndex = 0
  let key = 0

  // Simple manual regex iteration
  const matches: Array<{ index: number; text: string }> = []
  const re = new RegExp(regex.source, 'g')
  let m: RegExpExecArray | null
  while ((m = re.exec(body)) !== null) {
    matches.push({ index: m.index, text: m[0] })
  }

  for (const mat of matches) {
    if (mat.index > lastIndex) {
      parts.push(body.slice(lastIndex, mat.index))
    }
    const isFolder = !mat.text.includes('.') || mat.text.endsWith('/')
    parts.push(
      <span
        key={`ref-${key++}`}
        className={cn('font-mono text-[12px]', isFolder ? 'text-cyan' : 'text-gold')}
      >
        {mat.text}
      </span>,
    )
    lastIndex = mat.index + mat.text.length
  }
  if (lastIndex < body.length) {
    parts.push(body.slice(lastIndex))
  }
  return parts.length > 0 ? parts : body
}

/* Action button sub-component */
function ActionButton({
  icon,
  label,
  color,
  onClick,
}: {
  icon: React.ReactNode
  label: string
  color: 'gold' | 'green' | 'cyan' | 'muted' | 'default'
  onClick: (e: React.MouseEvent) => void
}) {
  const colorMap: Record<string, string> = {
    gold: 'text-gold hover:bg-gold-dim',
    green: 'text-green hover:bg-green-dim',
    cyan: 'text-cyan hover:bg-cyan-dim',
    muted: 'text-text-faint hover:text-text-muted hover:bg-bg-elevated',
    default: 'text-text-muted hover:text-text-primary hover:bg-bg-elevated',
  }
  return (
    <button
      onClick={onClick}
      className={cn('flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition-colors', colorMap[color])}
    >
      {icon}
      <span className="hidden sm:inline">{label}</span>
    </button>
  )
}

/* ================================================================== */
/*  EMPTY STATE                                                        */
/* ================================================================== */
function EmptyState() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center py-16 text-center"
    >
      <Brain size={48} className="text-text-faint mb-4" />
      <p className="text-text-muted text-[15px] font-medium mb-1">No messages yet</p>
      <p className="text-text-faint text-[13px] max-w-[360px]">
        The system is observing your file patterns. Messages will appear here when the AI has observations or recommendations.
      </p>
      <Button
        variant="outline"
        className="mt-4 border-gold text-gold hover:bg-gold-dim gap-2"
      >
        <RefreshCw size={14} />
        Start a folder scan
      </Button>
    </motion.div>
  )
}

/* ================================================================== */
/*  SOURCES PANEL                                                      */
/* ================================================================== */
function SourcesPanel({
  sources,
  messages,
  onToggleStatus,
  onToggleMute,
}: {
  sources: Source[]
  messages: Message[]
  onToggleStatus: (id: string) => void
  onToggleMute: (id: string) => void
}) {
  const activeCount = sources.filter((s) => s.status === 'active').length

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="bg-bg-panel border border-border-default rounded-xl p-4"
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Bot size={16} className="text-purple" />
          <h3 className="font-heading text-[18px] font-semibold text-text-primary">Active Sources</h3>
        </div>
        <span className="text-[11px] font-mono text-text-faint">
          {activeCount}/{sources.length}
        </span>
      </div>

      <div className="space-y-1">
        {sources.map((source) => {
          const count = messages.filter((m) => m.source_id === source.source_id).length
          const color = sourceColors[source.kind] ?? '#9aa3b5'
          return (
            <motion.div
              key={source.source_id}
              variants={sidebarItemVariants}
              className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-bg-elevated transition-colors group"
            >
              {/* Color dot */}
              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: color }} />

              {/* Label */}
              <span className="flex-1 text-[13px] text-text-primary truncate">{source.label}</span>

              {/* Count */}
              <span className="text-[10px] font-mono text-text-faint px-1.5 py-0.5 rounded bg-bg-sunken">
                {count}
              </span>

              {/* Mute toggle */}
              <button
                onClick={() => onToggleMute(source.source_id)}
                className={cn(
                  'p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity',
                  source.muted ? 'text-red opacity-100' : 'text-text-faint hover:text-text-muted',
                )}
                title={source.muted ? 'Unmute' : 'Mute'}
              >
                {source.muted ? <EyeOff size={12} /> : <Eye size={12} />}
              </button>

              {/* On/Off toggle */}
              <button
                onClick={() => onToggleStatus(source.source_id)}
                className={cn(
                  'w-7 h-4 rounded-full relative transition-colors',
                  source.status === 'active' ? 'bg-green' : 'bg-bg-sunken border border-border-default',
                )}
              >
                <span
                  className={cn(
                    'absolute top-0.5 w-3 h-3 rounded-full bg-white transition-transform',
                    source.status === 'active' ? 'left-3.5' : 'left-0.5',
                  )}
                />
              </button>
            </motion.div>
          )
        })}
      </div>
    </motion.div>
  )
}

/* ================================================================== */
/*  WALLS PANEL                                                        */
/* ================================================================== */
function WallsPanel({ walls }: { walls: Wall[] }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4, delay: 0.2 }}
      className="bg-bg-panel border border-border-default rounded-xl p-4"
    >
      <div className="flex items-center gap-2 mb-2">
        <Lock size={16} className="text-red" />
        <h3 className="font-heading text-[18px] font-semibold text-text-primary">Active Walls</h3>
      </div>
      <p className="text-[12px] text-text-muted mb-3">
        Walls block actions until explicitly resolved.
      </p>

      <div className="space-y-2">
        {walls.map((wall, i) => (
          <motion.div
            key={wall.id}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.25 + i * 0.05 }}
            className="flex items-start gap-2 p-2 rounded-lg bg-bg-sunken border border-border-subtle"
          >
            <div className="flex-1 min-w-0">
              <p className="text-[12px] text-text-muted truncate">{wall.description}</p>
              <p className="text-[10px] font-mono text-text-faint mt-0.5">{wall.age}</p>
            </div>
            <Button
              size="sm"
              variant="outline"
              className="h-7 text-[11px] border-gold text-gold hover:bg-gold-dim shrink-0"
            >
              Resolve
            </Button>
          </motion.div>
        ))}
      </div>

      <p className="text-[11px] font-mono text-gold mt-3 leading-relaxed">
        All walls require manual review. The system will not bypass them.
      </p>
    </motion.div>
  )
}

/* ================================================================== */
/*  FOLDER PANEL                                                       */
/* ================================================================== */
function FolderPanel({
  watchedFolders,
  onRefresh,
}: {
  watchedFolders: Array<{ path: string; status: 'active' | 'scanning' | 'paused' }>
  onRefresh: () => void
}) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4, delay: 0.3 }}
      className="bg-bg-panel border border-border-default rounded-xl p-4"
    >
      <div className="flex items-center gap-2 mb-3">
        <FolderTree size={16} className="text-cyan" />
        <h3 className="font-heading text-[18px] font-semibold text-text-primary">Folder Quick Controls</h3>
      </div>

      <div className="grid grid-cols-2 gap-2 mb-3">
        <Button size="sm" className="h-8 bg-gold text-text-inverse hover:brightness-110 text-[11px] gap-1">
          <Plus size={12} />
          Add Folder
        </Button>
        <Button size="sm" variant="outline" className="h-8 border-border-default text-text-primary hover:bg-bg-elevated text-[11px] gap-1">
          <Minus size={12} />
          Remove
        </Button>
        <Button size="sm" variant="outline" className="h-8 border-border-default text-text-primary hover:bg-bg-elevated text-[11px] gap-1" onClick={onRefresh}>
          <RefreshCw size={12} />
          Full Scan
        </Button>
        <Button size="sm" variant="ghost" className="h-8 text-text-muted hover:text-text-primary hover:bg-bg-elevated text-[11px] gap-1">
          <Pause size={12} />
          Pause All
        </Button>
      </div>

      <Separator className="bg-border-subtle my-3" />

      <p className="text-[11px] font-mono text-text-faint uppercase tracking-wider mb-2">Watched Folders</p>
      <ScrollArea className="max-h-[160px]">
        <div className="space-y-1 pr-2">
          {watchedFolders.map((f) => (
            <div key={f.path} className="flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-bg-elevated transition-colors">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{
                  background: f.status === 'active' ? '#4ade80' : f.status === 'scanning' ? '#d9a441' : '#687285',
                }}
              />
              <span className="text-[11px] font-mono text-text-muted truncate">{f.path}</span>
            </div>
          ))}
        </div>
      </ScrollArea>
    </motion.div>
  )
}

/* ================================================================== */
/*  COMBINE PANEL                                                      */
/* ================================================================== */
function CombinePanel({
  autoCombine,
  onAutoCombineChange,
  combineThreshold,
  onThresholdChange,
}: {
  autoCombine: boolean
  onAutoCombineChange: (v: boolean) => void
  combineThreshold: number[]
  onThresholdChange: (v: number[]) => void
}) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4, delay: 0.35 }}
      className="bg-bg-panel border border-border-default rounded-xl p-4"
    >
      <div className="flex items-center gap-2 mb-2">
        <Layers size={16} className="text-purple" />
        <h3 className="font-heading text-[18px] font-semibold text-text-primary">Message Combining</h3>
      </div>
      <p className="text-[12px] text-text-muted mb-3">
        Combine related messages to see the full picture.
      </p>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <label className="text-[13px] text-text-muted">Auto-combine related</label>
          <Switch checked={autoCombine} onCheckedChange={onAutoCombineChange} />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-[13px] text-text-muted">Combine threshold</label>
            <span className="text-[11px] font-mono text-text-faint">{combineThreshold[0]}/10</span>
          </div>
          <Slider
            value={combineThreshold}
            onValueChange={onThresholdChange}
            min={1}
            max={10}
            step={1}
            className="w-full"
          />
        </div>
      </div>
    </motion.div>
  )
}

/* ================================================================== */
/*  MESSAGE DETAIL (Modal Content)                                     */
/* ================================================================== */
function MessageDetailContent({
  message,
  onAccept,
  onDismiss,
}: {
  message: Message
  onAccept: () => void
  onDismiss: () => void
}) {
  const color = sourceColors[message.source_id] ?? '#9aa3b5'
  const role = roleConfig[message.role] ?? { label: message.role, color: '#9aa3b5' }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-start gap-3">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
          style={{ background: `${color}22` }}
        >
          <SourceIcon kind={message.source_id} size={20} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-heading text-[18px] font-semibold text-text-primary">{message.source_label}</span>
            <Badge
              variant="outline"
              className="text-[10px] font-mono border-opacity-40"
              style={{ borderColor: role.color, color: role.color, background: `${role.color}22` }}
            >
              {role.label}
            </Badge>
          </div>
          <p className="text-[11px] font-mono text-text-faint mt-0.5">
            {new Date(message.created_at).toLocaleString()} · Priority {message.priority}/10
          </p>
        </div>
      </div>

      <Separator className="bg-border-subtle" />

      {/* Full message */}
      <p className="text-[14px] text-text-muted leading-relaxed">{message.body}</p>

      {/* Referenced files/folders */}
      {(message.metadata?.file_refs?.length || message.metadata?.folder_refs?.length) ? (
        <div className="bg-bg-sunken rounded-lg p-3 space-y-1.5">
          <p className="text-[11px] font-mono text-text-faint uppercase tracking-wider">References</p>
          {message.metadata.folder_refs?.map((f) => (
            <div key={f} className="flex items-center gap-2 text-[12px] font-mono text-cyan">
              <FolderOpen size={12} />
              {f}
            </div>
          ))}
          {message.metadata.file_refs?.map((f) => (
            <div key={f} className="flex items-center gap-2 text-[12px] font-mono text-gold">
              <Link size={12} />
              {f}
            </div>
          ))}
        </div>
      ) : null}

      {/* Context */}
      <div className="space-y-2">
        <p className="text-[11px] font-mono text-text-faint uppercase tracking-wider">Why this message was generated</p>
        <p className="text-[12px] text-text-muted">
          Based on your historical file patterns and preferences, the system identified this action as relevant.
        </p>
        {message.metadata?.similar_count !== undefined && (
          <p className="text-[12px] text-text-muted">
            You have performed similar actions <span className="text-gold font-medium">{message.metadata.similar_count}</span> times in the past 30 days,
            with <span className="text-green font-medium">{message.metadata.accepted_count}</span> accepted.
          </p>
        )}
        {message.metadata?.confidence !== undefined && (
          <div className="flex items-center gap-3 mt-2">
            <span className="text-[12px] text-text-muted">Confidence</span>
            <div className="flex-1 h-1.5 bg-bg-sunken rounded-full overflow-hidden">
              <div
                className="h-full rounded-full bg-purple transition-all duration-500"
                style={{ width: `${message.metadata.confidence * 100}%` }}
              />
            </div>
            <span className="text-[11px] font-mono text-purple">{(message.metadata.confidence * 100).toFixed(0)}%</span>
          </div>
        )}
      </div>

      <Separator className="bg-border-subtle" />

      {/* Actions */}
      <div className="flex flex-col gap-2">
        <Button
          className="w-full bg-gold text-text-inverse hover:brightness-110 gap-2"
          onClick={onAccept}
        >
          <Check size={16} />
          Accept Recommendation
        </Button>
        <div className="grid grid-cols-3 gap-2">
          <Button variant="outline" className="border-border-default text-text-primary hover:bg-bg-elevated gap-1 text-[12px]">
            <Pencil size={13} />
            Edit
          </Button>
          <Button
            variant="outline"
            className="border-border-default text-text-muted hover:text-text-primary hover:bg-bg-elevated gap-1 text-[12px]"
            onClick={onDismiss}
          >
            <X size={13} />
            Dismiss
          </Button>
          <Button variant="outline" className="border-border-default text-cyan hover:bg-cyan-dim gap-1 text-[12px]">
            <Lock size={13} />
            Protect
          </Button>
        </div>
      </div>
    </div>
  )
}
