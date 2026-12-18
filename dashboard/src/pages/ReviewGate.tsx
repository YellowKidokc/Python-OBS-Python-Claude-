import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ShieldCheck,
  Trash2,
  ArrowRightLeft,
  Pencil,
  Archive,
  Copy,
  FileEdit,
  Check,
  X,
  Pause,
  Lock,
  AlertTriangle,
  ChevronDown,
  Clock,
  CheckCircle,
  XCircle,
  PauseCircle,
  Filter,
  Sparkles,
  FileText,
  Eye,
} from 'lucide-react'

// ─── Types ───────────────────────────────────────────────────────────────────

type ActionType = 'delete' | 'move' | 'rename' | 'archive' | 'copy' | 'write'
type RiskLevel = 'low' | 'medium' | 'high' | 'critical'
type ReviewStatus = 'pending' | 'approved' | 'rejected' | 'deferred'
type StatusTab = 'all' | 'pending' | 'approved' | 'rejected' | 'deferred'

interface Review {
  id: string
  actionType: ActionType
  fileName: string
  filePath: string
  fileSize: string
  modifiedDate: string
  folderContext: string
  reason: string
  riskLevel: RiskLevel
  confidence: number
  waitingTime: string
  status: ReviewStatus
  userPattern: string
  systemRecommendation: string
  difference: string
  agree: boolean
  similarCount: number
  workers: number
}

// ─── Mock Data ───────────────────────────────────────────────────────────────

const mockReviews: Review[] = [
  {
    id: 'rev-001',
    actionType: 'move',
    fileName: 'invoice_Q2_2026.pdf',
    filePath: '/Users/operator/Downloads/invoice_Q2_2026.pdf',
    fileSize: '1.8 MB',
    modifiedDate: '2026-06-30 (4 days ago)',
    folderContext: 'Downloads [inbox] — 1,247 files',
    reason: 'Move invoice.pdf from Downloads to Finance/Invoices/2026',
    riskLevel: 'low',
    confidence: 94,
    waitingTime: '12m',
    status: 'pending',
    userPattern: 'Move invoices to Finance/Invoices within 7 days (94% match)',
    systemRecommendation: 'Move to /Finance/Invoices/2026/ — Q2 invoice, properly named, Downloads inbox is overflowing.',
    difference: 'Both agree: move to Finance. System suggests year subfolder for better organization.',
    agree: true,
    similarCount: 3,
    workers: 1,
  },
  {
    id: 'rev-002',
    actionType: 'rename',
    fileName: 'IMG_2847.jpg',
    filePath: '/Users/operator/Desktop/IMG_2847.jpg',
    fileSize: '3.2 MB',
    modifiedDate: '2026-07-03 (today)',
    folderContext: 'Desktop — 23 files',
    reason: 'Rename screenshot to date-prefixed format',
    riskLevel: 'low',
    confidence: 87,
    waitingTime: '45m',
    status: 'pending',
    userPattern: 'Rename screenshots with date prefix 79% of the time',
    systemRecommendation: 'Rename to screenshot_2026-07-03.png — detected screenshot pattern, convert to PNG for smaller size.',
    difference: 'You usually keep JPG format; system suggests PNG conversion for smaller file size. Format differs, naming agrees.',
    agree: false,
    similarCount: 0,
    workers: 1,
  },
  {
    id: 'rev-003',
    actionType: 'archive',
    fileName: 'old-report-v2.pdf',
    filePath: '/Users/operator/Downloads/old-report-v2.pdf',
    fileSize: '2.4 MB',
    modifiedDate: '2024-06-15 (6 months ago)',
    folderContext: 'Downloads [inbox] — 1,247 files',
    reason: 'Archive outdated report — newer version exists',
    riskLevel: 'low',
    confidence: 91,
    waitingTime: '2h',
    status: 'pending',
    userPattern: 'Archive PDFs after 90 days of inactivity (78% match)',
    systemRecommendation: 'Archive — file is 6 months old, has newer versions, and Downloads inbox is overflowing.',
    difference: 'Your 90-day rule vs. system\'s version-aware + inbox space consideration. Both agree: archive.',
    agree: true,
    similarCount: 4,
    workers: 1,
  },
  {
    id: 'rev-004',
    actionType: 'delete',
    fileName: 'temp_installer.dmg',
    filePath: '/Users/operator/Downloads/temp_installer.dmg',
    fileSize: '452 MB',
    modifiedDate: '2026-05-10 (8 weeks ago)',
    folderContext: 'Downloads [inbox] — 1,247 files',
    reason: 'Delete temporary installer — 8 weeks old, 452MB',
    riskLevel: 'medium',
    confidence: 82,
    waitingTime: '3h',
    status: 'pending',
    userPattern: 'Delete .dmg files after 30 days (65% match — sometimes keep for reinstall)',
    systemRecommendation: 'Delete — installer is 8 weeks old, app is already installed, file is 452MB consuming space.',
    difference: 'You sometimes keep installers for reinstall. System detected app is already installed and running.',
    agree: false,
    similarCount: 2,
    workers: 1,
  },
  {
    id: 'rev-005',
    actionType: 'write',
    fileName: '.env.local',
    filePath: '/Users/operator/Projects/app/.env.local',
    fileSize: '1.2 KB',
    modifiedDate: '2026-07-03 (today)',
    folderContext: 'Projects/app — config file',
    reason: 'Write environment configuration file',
    riskLevel: 'high',
    confidence: 76,
    waitingTime: '5h',
    status: 'pending',
    userPattern: 'Rarely create .env files manually — usually copied from .env.example',
    systemRecommendation: 'Create .env.local with API keys — project scaffold requires this file for local development.',
    difference: 'You usually copy from .env.example; system suggests creating fresh. Both approaches are valid.',
    agree: false,
    similarCount: 0,
    workers: 2,
  },
  {
    id: 'rev-006',
    actionType: 'move',
    fileName: 'vacation_photos_2025',
    filePath: '/Users/operator/Downloads/vacation_photos_2025',
    fileSize: '2.1 GB',
    modifiedDate: '2025-12-20 (6 months ago)',
    folderContext: 'Downloads [inbox] — 1,247 files',
    reason: 'Move photo folder to Photos/Vacations/2025/',
    riskLevel: 'low',
    confidence: 96,
    waitingTime: '6h',
    status: 'pending',
    userPattern: 'Move photos to Photos/Vacations/[year] within 2 weeks (96% match)',
    systemRecommendation: 'Move to /Photos/Vacations/2025/ — 2.1GB photo collection belongs in media library, not Downloads.',
    difference: 'Both agree: move to Photos/Vacations/2025. High confidence match.',
    agree: true,
    similarCount: 1,
    workers: 1,
  },
  {
    id: 'rev-007',
    actionType: 'delete',
    fileName: 'node_modules_backup',
    filePath: '/Users/operator/Projects/deprecated/node_modules_backup',
    fileSize: '847 MB',
    modifiedDate: '2024-11-01 (8 months ago)',
    folderContext: 'Projects/deprecated — stale backup',
    reason: 'Delete stale node_modules backup — 8 months old, project deprecated',
    riskLevel: 'critical',
    confidence: 98,
    waitingTime: '8h',
    status: 'pending',
    userPattern: 'Delete node_modules backups after project deprecation (100% match)',
    systemRecommendation: 'Delete — project is deprecated, backup is 8 months old, can be recreated with npm install if needed.',
    difference: 'Both agree: delete. 100% historical agreement. This is a safe deletion.',
    agree: true,
    similarCount: 0,
    workers: 1,
  },
]

// ─── Action Type Config ──────────────────────────────────────────────────────

const actionTypeConfig: Record<ActionType, { icon: React.ComponentType<{ size?: number; className?: string }>; color: string; label: string }> = {
  delete: { icon: Trash2, color: 'text-red', label: 'Delete' },
  move: { icon: ArrowRightLeft, color: 'text-blue', label: 'Move' },
  rename: { icon: Pencil, color: 'text-purple', label: 'Rename' },
  archive: { icon: Archive, color: 'text-text-muted', label: 'Archive' },
  copy: { icon: Copy, color: 'text-cyan', label: 'Copy' },
  write: { icon: FileEdit, color: 'text-gold', label: 'Write' },
}

const riskConfig: Record<RiskLevel, { color: string; bg: string; border: string; label: string }> = {
  low: { color: 'text-green', bg: 'bg-green-dim', border: 'border-green', label: 'Low' },
  medium: { color: 'text-gold', bg: 'bg-gold-dim', border: 'border-gold', label: 'Medium' },
  high: { color: 'text-orange-400', bg: 'bg-orange-400/10', border: 'border-orange-400', label: 'High' },
  critical: { color: 'text-red', bg: 'bg-red-dim', border: 'border-red', label: 'Critical' },
}

const statusConfig: Record<ReviewStatus, { color: string; bg: string; border: string; icon: React.ComponentType<{ size?: number; className?: string }> }> = {
  pending: { color: 'text-gold', bg: 'bg-gold-dim', border: 'border-gold', icon: Clock },
  approved: { color: 'text-green', bg: 'bg-green-dim', border: 'border-green', icon: CheckCircle },
  rejected: { color: 'text-red', bg: 'bg-red-dim', border: 'border-red', icon: XCircle },
  deferred: { color: 'text-blue', bg: 'bg-blue-dim', border: 'border-blue', icon: PauseCircle },
}

// ─── Animation Variants ──────────────────────────────────────────────────────

const fadeIn = { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.4, ease: 'easeOut' as const } }
const slideUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] } }
const staggerContainer = { animate: { transition: { staggerChildren: 0.08 } } }
const cardVariants = {
  initial: { opacity: 0, y: 25 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] } },
  exit: (direction: string) => ({
    opacity: 0,
    x: direction === 'reject' ? -100 : direction === 'approve' ? 0 : 0,
    y: direction === 'approve' ? -30 : direction === 'defer' ? 0 : 0,
    scale: direction === 'defer' ? 0.95 : 1,
    transition: { duration: 0.5, ease: 'easeInOut' as const },
  }),
}

// ─── Modal Components ────────────────────────────────────────────────────────

function ApproveModal({ review, onConfirm, onCancel }: { review: Review; onConfirm: () => void; onCancel: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'var(--bg-overlay)', backdropFilter: 'blur(4px)' }}
      onClick={onCancel}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        className="bg-bg-panel border border-border-default rounded-xl p-6 max-w-md w-full shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-green-dim flex items-center justify-center">
            <Check size={20} className="text-green" />
          </div>
          <div>
            <h3 className="font-heading text-lg font-semibold text-text-primary">Approve Action</h3>
            <p className="text-text-faint text-xs font-mono">{review.id}</p>
          </div>
        </div>

        <div className="bg-bg-sunken rounded-lg p-4 mb-4 border border-border-subtle">
          <div className="flex items-center gap-2 mb-2">
            {(() => { const C = actionTypeConfig[review.actionType].icon; return <C size={14} className={actionTypeConfig[review.actionType].color} /> })()}
            <span className="text-text-primary text-sm font-medium capitalize">{review.actionType}</span>
          </div>
          <p className="font-mono text-xs text-text-muted break-all">{review.filePath}</p>
          <p className="text-text-muted text-xs mt-2">{review.reason}</p>
        </div>

        <div className="flex items-start gap-2 mb-6 text-sm text-text-muted">
          <Sparkles size={14} className="text-purple mt-0.5 shrink-0" />
          <p>This action will be queued for execution. The system will learn from your approval to improve future recommendations.</p>
        </div>

        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 px-4 py-2.5 rounded-lg bg-bg-elevated text-text-primary text-sm font-medium border border-border-default hover:border-border-hover transition-all">Cancel</button>
          <button onClick={onConfirm} className="flex-1 px-4 py-2.5 rounded-lg bg-green-dim text-green text-sm font-medium border border-green hover:bg-green hover:text-text-inverse transition-all">Approve</button>
        </div>
      </motion.div>
    </motion.div>
  )
}

function RejectModal({ review, onConfirm, onCancel }: { review: Review; onConfirm: () => void; onCancel: () => void }) {
  const [_reason, setReason] = useState('')
  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'var(--bg-overlay)', backdropFilter: 'blur(4px)' }}
      onClick={onCancel}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        className="bg-bg-panel border border-border-default rounded-xl p-6 max-w-md w-full shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-red-dim flex items-center justify-center">
            <X size={20} className="text-red" />
          </div>
          <div>
            <h3 className="font-heading text-lg font-semibold text-text-primary">Reject Action</h3>
            <p className="text-text-faint text-xs font-mono">{review.id}</p>
          </div>
        </div>

        <div className="flex items-start gap-2 mb-4 text-sm text-red">
          <AlertTriangle size={14} className="mt-0.5 shrink-0" />
          <p>This action will be cancelled and logged. The system will learn from this rejection.</p>
        </div>

        <div className="bg-bg-sunken rounded-lg p-4 mb-4 border border-border-subtle">
          <p className="font-mono text-xs text-text-muted break-all">{review.filePath}</p>
          <p className="text-text-muted text-xs mt-1">{review.reason}</p>
        </div>

        <div className="mb-4">
          <label className="text-sm text-text-muted mb-2 block">Why are you rejecting?</label>
          <div className="space-y-2">
            {['Wrong action type', 'File is still needed', 'Timing is wrong', 'Don\'t automate this file', 'Other'].map((option) => (
              <label key={option} className="flex items-center gap-2 cursor-pointer group">
                <input type="radio" name="rejectReason" value={option} onChange={(e) => setReason(e.target.value)} className="accent-red" />
                <span className="text-sm text-text-muted group-hover:text-text-primary transition-colors">{option}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 px-4 py-2.5 rounded-lg bg-bg-elevated text-text-primary text-sm font-medium border border-border-default hover:border-border-hover transition-all">Cancel</button>
          <button onClick={onConfirm} className="flex-1 px-4 py-2.5 rounded-lg bg-red-dim text-red text-sm font-medium border border-red hover:bg-red hover:text-text-inverse transition-all">Reject Action</button>
        </div>
      </motion.div>
    </motion.div>
  )
}

function DeferModal({ review, onConfirm, onCancel }: { review: Review; onConfirm: () => void; onCancel: () => void }) {
  const [duration, setDuration] = useState('24h')
  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'var(--bg-overlay)', backdropFilter: 'blur(4px)' }}
      onClick={onCancel}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        className="bg-bg-panel border border-border-default rounded-xl p-6 max-w-md w-full shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-blue-dim flex items-center justify-center">
            <Pause size={20} className="text-blue" />
          </div>
          <div>
            <h3 className="font-heading text-lg font-semibold text-text-primary">Defer Decision</h3>
            <p className="text-text-faint text-xs font-mono">{review.id}</p>
          </div>
        </div>

        <div className="bg-bg-sunken rounded-lg p-4 mb-4 border border-border-subtle">
          <p className="text-text-muted text-sm">{review.reason}</p>
          <p className="font-mono text-xs text-text-faint mt-1 break-all">{review.filePath}</p>
        </div>

        <div className="mb-4">
          <label className="text-sm text-text-muted mb-2 block">Remind me in:</label>
          <div className="grid grid-cols-3 gap-2">
            {['1 hour', '4 hours', '24 hours', '1 week', '1 month'].map((option) => (
              <button
                key={option}
                onClick={() => setDuration(option)}
                className={`px-3 py-2 rounded-lg text-xs font-medium border transition-all ${duration === option ? 'bg-blue-dim border-blue text-blue' : 'bg-bg-sunken border-border-subtle text-text-muted hover:text-text-primary hover:border-border-default'}`}
              >
                {option}
              </button>
            ))}
          </div>
        </div>

        <div className="mb-6">
          <label className="text-sm text-text-muted mb-2 block">Reason (optional):</label>
          <textarea
            placeholder="Why are you deferring..."
            className="w-full bg-bg-sunken border border-border-default rounded-lg px-4 py-3 text-sm text-text-primary placeholder:text-text-faint focus:border-cyan focus:outline-none focus:ring-2 focus:ring-cyan-dim resize-none h-20"
          />
        </div>

        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 px-4 py-2.5 rounded-lg bg-bg-elevated text-text-primary text-sm font-medium border border-border-default hover:border-border-hover transition-all">Cancel</button>
          <button onClick={onConfirm} className="flex-1 px-4 py-2.5 rounded-lg bg-blue-dim text-blue text-sm font-medium border border-blue hover:bg-blue hover:text-text-inverse transition-all">Defer Decision</button>
        </div>
      </motion.div>
    </motion.div>
  )
}

function ProtectModal({ review, onConfirm, onCancel }: { review: Review; onConfirm: () => void; onCancel: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'var(--bg-overlay)', backdropFilter: 'blur(4px)' }}
      onClick={onCancel}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        className="bg-bg-panel border border-border-default rounded-xl p-6 max-w-md w-full shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-gold-dim flex items-center justify-center">
            <Lock size={20} className="text-gold" />
          </div>
          <div>
            <h3 className="font-heading text-lg font-semibold text-text-primary">Protect File</h3>
            <p className="text-text-faint text-xs font-mono">{review.id}</p>
          </div>
        </div>

        <div className="bg-bg-sunken rounded-lg p-4 mb-4 border border-gold/30">
          <p className="font-mono text-xs text-text-muted break-all">{review.filePath}</p>
        </div>

        <div className="flex items-start gap-2 mb-6 text-sm text-text-muted">
          <ShieldCheck size={14} className="text-gold mt-0.5 shrink-0" />
          <p>This file will be added to the protected list. The system will never auto-suggest actions for protected files again. You can still manually act on them.</p>
        </div>

        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 px-4 py-2.5 rounded-lg bg-bg-elevated text-text-primary text-sm font-medium border border-border-default hover:border-border-hover transition-all">Cancel</button>
          <button onClick={onConfirm} className="flex-1 px-4 py-2.5 rounded-lg bg-gold-dim text-gold text-sm font-medium border border-gold hover:bg-gold hover:text-text-inverse transition-all">Protect</button>
        </div>
      </motion.div>
    </motion.div>
  )
}

// ─── Review Card ─────────────────────────────────────────────────────────────

function ReviewCard({
  review,
  selected,
  onToggleSelect,
  onAction,
}: {
  review: Review
  selected: boolean
  onToggleSelect: () => void
  onAction: (id: string, action: string) => void
}) {
  const [expanded, setExpanded] = useState(false)
  const [modal, setModal] = useState<string | null>(null)
  const actionCfg = actionTypeConfig[review.actionType]
  const riskCfg = riskConfig[review.riskLevel]
  const ActionIcon = actionCfg.icon

  const handleConfirm = (action: string) => {
    setModal(null)
    onAction(review.id, action)
  }

  const leftBorderColor =
    review.status === 'approved' ? 'border-l-green' :
    review.status === 'rejected' ? 'border-l-red' :
    review.status === 'deferred' ? 'border-l-blue' :
    'border-l-gold'

  return (
    <>
      <motion.div
        layout
        variants={cardVariants}
        custom={review.status}
        className={`bg-bg-panel border border-border-default ${leftBorderColor} border-l-4 rounded-xl p-5 hover:border-border-hover transition-all duration-200 group`}
      >
        {/* Top Row: Checkbox + Action Badge + File Name + Risk */}
        <div className="flex items-start gap-3">
          <input
            type="checkbox"
            checked={selected}
            onChange={onToggleSelect}
            className="mt-1.5 accent-gold"
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 flex-wrap">
              {/* Action Type Badge */}
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-mono font-medium border ${actionCfg.color} bg-opacity-10 border-current`}>
                <ActionIcon size={12} />
                {actionCfg.label}
              </span>

              {/* File Name */}
              <h4 className="font-mono text-sm text-text-primary font-medium truncate">
                {review.fileName}
              </h4>

              {/* Risk Badge */}
              <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-mono font-medium border ${riskCfg.color} ${riskCfg.bg} ${riskCfg.border}`}>
                {riskCfg.label}
              </span>

              <span className="text-text-faint text-[11px] font-mono ml-auto flex items-center gap-1">
                <Clock size={11} />
                {review.waitingTime}
              </span>
            </div>

            {/* File Path */}
            <p className="font-mono text-xs text-text-faint mt-1 break-all">{review.filePath}</p>

            {/* Confidence Bar */}
            <div className="flex items-center gap-3 mt-2">
              <div className="flex-1 h-1.5 bg-bg-sunken rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${review.confidence}%` }}
                  transition={{ duration: 0.8, ease: 'easeOut' }}
                  className="h-full rounded-full"
                  style={{ background: 'linear-gradient(90deg, #a78bfa, #d9a441)' }}
                />
              </div>
              <span className="text-[11px] font-mono text-purple shrink-0">{review.confidence}%</span>
            </div>

            {/* Reason */}
            <p className="text-sm text-text-muted mt-2">{review.reason}</p>
          </div>
        </div>

        {/* Expand Toggle */}
        <button
          onClick={() => setExpanded(!expanded)}
          className="flex items-center gap-1 mt-3 text-[11px] font-mono text-text-faint hover:text-text-muted transition-colors"
        >
          <ChevronDown size={12} className={`transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`} />
          {expanded ? 'Less context' : 'Full context & comparison'}
        </button>

        {/* Expanded Content */}
        <AnimatePresence>
          {expanded && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] }}
              className="overflow-hidden"
            >
              {/* File Context */}
              <div className="mt-4 bg-bg-sunken rounded-lg p-4 border border-border-subtle">
                <h5 className="text-[11px] font-mono font-medium text-text-faint uppercase tracking-wider mb-2">File Context</h5>
                <div className="space-y-1 text-xs">
                  <div className="flex gap-2">
                    <span className="text-text-faint w-24 shrink-0">Size:</span>
                    <span className="text-text-muted">{review.fileSize}</span>
                  </div>
                  <div className="flex gap-2">
                    <span className="text-text-faint w-24 shrink-0">Modified:</span>
                    <span className="text-text-muted">{review.modifiedDate}</span>
                  </div>
                  <div className="flex gap-2">
                    <span className="text-text-faint w-24 shrink-0">Location:</span>
                    <span className="text-text-muted">{review.folderContext}</span>
                  </div>
                </div>
              </div>

              {/* Trust Comparison Panel */}
              <div className="mt-4">
                <h5 className="text-[11px] font-mono font-medium text-text-faint uppercase tracking-wider mb-3 flex items-center gap-1.5">
                  <ShieldCheck size={12} className="text-gold" />
                  Trust Comparison
                </h5>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {/* User Pattern */}
                  <div className="bg-bg-sunken rounded-lg p-4 border border-border-subtle">
                    <div className="flex items-center gap-1.5 mb-2">
                      <Eye size={12} className="text-blue" />
                      <span className="text-[11px] font-mono font-medium text-blue uppercase tracking-wider">You Usually Do</span>
                    </div>
                    <p className="text-sm text-text-muted">{review.userPattern}</p>
                  </div>

                  {/* System Recommendation */}
                  <div className="bg-bg-sunken rounded-lg p-4 border border-border-subtle">
                    <div className="flex items-center gap-1.5 mb-2">
                      <Sparkles size={12} className="text-purple" />
                      <span className="text-[11px] font-mono font-medium text-purple uppercase tracking-wider">System Recommends</span>
                    </div>
                    <p className="text-sm text-text-muted">{review.systemRecommendation}</p>
                  </div>
                </div>

                {/* Difference */}
                <div className={`mt-3 flex items-start gap-2 p-3 rounded-lg border ${review.agree ? 'bg-green-dim/50 border-green/30' : 'bg-gold-dim/50 border-gold/30'}`}>
                  {review.agree ? <CheckCircle size={14} className="text-green mt-0.5 shrink-0" /> : <AlertTriangle size={14} className="text-gold mt-0.5 shrink-0" />}
                  <div>
                    <span className="text-[11px] font-mono font-medium text-text-muted uppercase">{review.agree ? 'Both agree' : 'Why they differ'}:</span>
                    <p className="text-sm text-text-muted mt-0.5">{review.difference}</p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bottom Info + Actions */}
        <div className="flex items-center justify-between mt-4 pt-3 border-t border-border-subtle">
          <div className="flex items-center gap-4 text-[11px] font-mono text-text-faint">
            <span className="flex items-center gap-1">
              <span className="text-purple">Confidence:</span> {review.confidence}%
            </span>
            <span className="flex items-center gap-1">
              <span className={riskCfg.color}>Risk:</span> {review.riskLevel}
            </span>
            <span>Workers: {review.workers}</span>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
            <button onClick={() => setModal('approve')} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-green-dim text-green text-xs font-medium border border-green hover:bg-green hover:text-text-inverse transition-all">
              <Check size={12} /> Approve
            </button>
            <button onClick={() => setModal('reject')} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-red-dim text-red text-xs font-medium border border-red hover:bg-red hover:text-text-inverse transition-all">
              <X size={12} /> Reject
            </button>
            <button onClick={() => setModal('defer')} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-blue-dim text-blue text-xs font-medium border border-blue hover:bg-blue hover:text-text-inverse transition-all">
              <Pause size={12} /> Defer
            </button>
            <button className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-bg-elevated text-cyan text-xs font-medium border border-border-default hover:border-cyan transition-all">
              <Pencil size={12} /> Edit
            </button>
            <button onClick={() => setModal('protect')} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-gold-dim text-gold text-xs font-medium border border-gold hover:bg-gold hover:text-text-inverse transition-all">
              <Lock size={12} /> Protect
            </button>
          </div>
        </div>

        {/* Similar Files */}
        {review.similarCount > 0 && (
          <div className="mt-3 pt-3 border-t border-border-subtle">
            <button className="text-[11px] font-mono text-gold hover:text-gold/80 transition-colors flex items-center gap-1">
              <Copy size={11} />
              Apply to similar ({review.similarCount} files)
            </button>
          </div>
        )}
      </motion.div>

      {/* Modals */}
      <AnimatePresence>
        {modal === 'approve' && <ApproveModal review={review} onConfirm={() => handleConfirm('approved')} onCancel={() => setModal(null)} />}
        {modal === 'reject' && <RejectModal review={review} onConfirm={() => handleConfirm('rejected')} onCancel={() => setModal(null)} />}
        {modal === 'defer' && <DeferModal review={review} onConfirm={() => handleConfirm('deferred')} onCancel={() => setModal(null)} />}
        {modal === 'protect' && <ProtectModal review={review} onConfirm={() => handleConfirm('protected')} onCancel={() => setModal(null)} />}
      </AnimatePresence>
    </>
  )
}

// ─── History Table ───────────────────────────────────────────────────────────

function HistoryTable({ reviews }: { reviews: Review[] }) {
  return (
    <div className="bg-bg-panel border border-border-default rounded-xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-bg-sunken border-b border-border-default">
              {['Action', 'File', 'Decision', 'Confidence', 'Decided', 'By'].map((h) => (
                <th key={h} className="px-4 py-3 text-left text-[11px] font-mono font-medium text-text-faint uppercase tracking-wider">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {reviews.map((review) => {
              const cfg = statusConfig[review.status]
              const StatusIcon = cfg.icon
              return (
                <tr key={review.id} className="border-b border-border-subtle hover:bg-bg-elevated transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      {(() => { const I = actionTypeConfig[review.actionType].icon; return <I size={14} className={actionTypeConfig[review.actionType].color} /> })()}
                      <span className="text-sm text-text-primary capitalize">{review.actionType}</span>
                    </div>
                    <p className="text-xs text-text-muted mt-0.5">{review.reason}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-mono text-xs text-text-primary">{review.fileName}</p>
                    <p className="font-mono text-[11px] text-text-faint truncate max-w-[200px]">{review.filePath}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-mono font-medium border ${cfg.color} ${cfg.bg} ${cfg.border}`}>
                      <StatusIcon size={11} />
                      {review.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-1.5 bg-bg-sunken rounded-full overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${review.confidence}%`, background: 'linear-gradient(90deg, #a78bfa, #d9a441)' }} />
                      </div>
                      <span className="text-[11px] font-mono text-text-faint">{review.confidence}%</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-[11px] font-mono text-text-faint">{review.waitingTime} ago</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 text-[11px] font-mono text-text-muted">
                      <CheckCircle size={11} className="text-green" />
                      You
                    </span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ─── Main Page ───────────────────────────────────────────────────────────────

export default function ReviewGate() {
  const [reviews, setReviews] = useState<Review[]>(mockReviews)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [statusTab, setStatusTab] = useState<StatusTab>('all')
  const [actionFilter, setActionFilter] = useState<string>('all')
  const [riskFilter, setRiskFilter] = useState<string>('all')
  const [sortBy, setSortBy] = useState<string>('newest')

  const pendingCount = reviews.filter((r) => r.status === 'pending').length
  const urgentCount = reviews.filter((r) => r.status === 'pending' && (r.riskLevel === 'high' || r.riskLevel === 'critical')).length

  const filteredReviews = reviews.filter((r) => {
    if (statusTab !== 'all' && r.status !== statusTab) return false
    if (actionFilter !== 'all' && r.actionType !== actionFilter) return false
    if (riskFilter !== 'all' && r.riskLevel !== riskFilter) return false
    return true
  })

  const sortedReviews = [...filteredReviews].sort((a, b) => {
    switch (sortBy) {
      case 'newest': return 0 // Already in order
      case 'oldest': return 1
      case 'risk':
        const riskOrder: Record<RiskLevel, number> = { critical: 0, high: 1, medium: 2, low: 3 }
        return riskOrder[a.riskLevel] - riskOrder[b.riskLevel]
      case 'confidence': return a.confidence - b.confidence
      default: return 0
    }
  })

  const toggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  const selectAll = useCallback(() => {
    const allPending = filteredReviews.filter((r) => r.status === 'pending').map((r) => r.id)
    setSelectedIds((prev) => {
      if (prev.size === allPending.length) return new Set()
      return new Set(allPending)
    })
  }, [filteredReviews])

  const handleAction = useCallback((id: string, action: string) => {
    setReviews((prev) => prev.map((r) => r.id === id ? { ...r, status: action as ReviewStatus } : r))
    setSelectedIds((prev) => {
      const next = new Set(prev)
      next.delete(id)
      return next
    })
  }, [])

  const batchAction = useCallback((action: string) => {
    setReviews((prev) => prev.map((r) => selectedIds.has(r.id) ? { ...r, status: action as ReviewStatus } : r))
    setSelectedIds(new Set())
  }, [selectedIds])

  const isPendingView = statusTab === 'pending' || statusTab === 'all'
  const selectedPending = Array.from(selectedIds).filter((id) => reviews.find((r) => r.id === id)?.status === 'pending')
  const hasSelection = selectedPending.length > 0

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      switch (e.key.toLowerCase()) {
        case 'a': if (hasSelection) batchAction('approved'); break
        case 'r': if (hasSelection) batchAction('rejected'); break
        case 'd': if (hasSelection) batchAction('deferred'); break
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [hasSelection, batchAction])

  const tabCounts = {
    all: reviews.length,
    pending: reviews.filter((r) => r.status === 'pending').length,
    approved: reviews.filter((r) => r.status === 'approved').length,
    rejected: reviews.filter((r) => r.status === 'rejected').length,
    deferred: reviews.filter((r) => r.status === 'deferred').length,
  }

  return (
    <div className="space-y-6">
      {/* Section 1: Page Header */}
      <motion.div {...fadeIn} className="space-y-4">
        <div className="flex items-center gap-3">
          <ShieldCheck size={28} className="text-gold" />
          <h1 className="font-heading text-[32px] font-semibold text-text-primary tracking-tight">Review Gate</h1>
        </div>
        <p className="text-sm text-text-muted">
          All file mutations require your approval. <span className="text-gold font-medium">[{pendingCount}]</span> decisions pending — <span className="text-red font-medium">[{urgentCount}]</span> urgent.
        </p>

        {/* Stats Pills */}
        <motion.div
          variants={staggerContainer}
          initial="initial"
          animate="animate"
          className="flex flex-wrap gap-2"
        >
          {[
            { label: `${pendingCount} pending`, color: 'text-gold', bg: 'bg-gold-dim', border: 'border-gold' },
            { label: `${urgentCount} urgent`, color: 'text-red', bg: 'bg-red-dim', border: 'border-red' },
            { label: '42 approved today', color: 'text-green', bg: 'bg-green-dim', border: 'border-green' },
            { label: '3 rejected today', color: 'text-red', bg: 'bg-red-dim', border: 'border-red' },
          ].map((pill, i) => (
            <motion.span
              key={i}
              variants={slideUp}
              className={`inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-mono font-medium border ${pill.color} ${pill.bg} ${pill.border}`}
            >
              {pill.label}
            </motion.span>
          ))}
        </motion.div>

        {/* Trust Banner */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] }}
          className="bg-bg-panel border border-border-default rounded-lg px-4 py-3 border-l-[3px] border-l-gold"
        >
          <p className="text-[13px] text-text-muted leading-relaxed">
            Every action below was flagged because it could modify, move, or delete files. The system shows you what it knows about your patterns and asks you to choose. Nothing happens without your say.
          </p>
        </motion.div>
      </motion.div>

      {/* Section 2: Filter & Sort Bar */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.2 }}
        className="bg-bg-panel border border-border-default rounded-xl p-4 flex flex-wrap items-center gap-3"
      >
        {/* Status Tabs */}
        <div className="flex items-center gap-1 bg-bg-sunken rounded-lg p-1">
          {(['all', 'pending', 'approved', 'rejected', 'deferred'] as StatusTab[]).map((tab) => (
            <button
              key={tab}
              onClick={() => setStatusTab(tab)}
              className={`relative px-3 py-1.5 rounded-md text-xs font-medium transition-all capitalize ${statusTab === tab ? 'text-text-primary' : 'text-text-muted hover:text-text-primary'}`}
            >
              {statusTab === tab && (
                <motion.div layoutId="statusTab" className="absolute inset-0 bg-bg-elevated rounded-md border border-border-default" transition={{ type: 'spring', duration: 0.3 }} />
              )}
              <span className="relative z-10 flex items-center gap-1.5">
                {tab}
                <span className="text-[10px] font-mono text-text-faint">{tabCounts[tab]}</span>
                {tab === 'pending' && tabCounts.pending > 0 && (
                  <span className="w-1.5 h-1.5 rounded-full bg-gold animate-pulse" />
                )}
              </span>
            </button>
          ))}
        </div>

        <div className="w-px h-6 bg-border-subtle" />

        {/* Action Type Filter */}
        <div className="relative">
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="appearance-none bg-bg-sunken border border-border-default rounded-lg px-3 py-1.5 pr-8 text-xs text-text-primary focus:outline-none focus:border-cyan cursor-pointer"
          >
            <option value="all">All Types</option>
            <option value="delete">Delete</option>
            <option value="move">Move</option>
            <option value="rename">Rename</option>
            <option value="archive">Archive</option>
            <option value="copy">Copy</option>
            <option value="write">Write</option>
          </select>
          <Filter size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-faint pointer-events-none" />
        </div>

        {/* Risk Filter */}
        <div className="relative">
          <select
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value)}
            className="appearance-none bg-bg-sunken border border-border-default rounded-lg px-3 py-1.5 pr-8 text-xs text-text-primary focus:outline-none focus:border-cyan cursor-pointer"
          >
            <option value="all">All Risks</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
          <AlertTriangle size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-faint pointer-events-none" />
        </div>

        {/* Sort */}
        <div className="relative">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="appearance-none bg-bg-sunken border border-border-default rounded-lg px-3 py-1.5 pr-8 text-xs text-text-primary focus:outline-none focus:border-cyan cursor-pointer"
          >
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
            <option value="risk">Risk (high→low)</option>
            <option value="confidence">Confidence (low→high)</option>
          </select>
          <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-faint pointer-events-none" />
        </div>

        <div className="flex-1" />

        {/* Select All + Batch Actions */}
        {isPendingView && (
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-1.5 text-xs text-text-muted cursor-pointer mr-2">
              <input type="checkbox" checked={hasSelection && selectedPending.length === filteredReviews.filter((r) => r.status === 'pending').length} onChange={selectAll} className="accent-gold" />
              Select all
            </label>
            <button
              onClick={() => batchAction('approved')}
              disabled={!hasSelection}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium border border-green bg-green-dim text-green hover:bg-green hover:text-text-inverse transition-all disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <Check size={12} /> Approve
            </button>
            <button
              onClick={() => batchAction('rejected')}
              disabled={!hasSelection}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium border border-red bg-red-dim text-red hover:bg-red hover:text-text-inverse transition-all disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <X size={12} /> Reject
            </button>
            <button
              onClick={() => batchAction('deferred')}
              disabled={!hasSelection}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium border border-blue bg-blue-dim text-blue hover:bg-blue hover:text-text-inverse transition-all disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <Pause size={12} /> Defer
            </button>
          </div>
        )}
      </motion.div>

      {/* Section 3: Review Queue / History */}
      {isPendingView ? (
        <motion.div
          variants={staggerContainer}
          initial="initial"
          animate="animate"
          className="space-y-4"
        >
          {sortedReviews.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col items-center justify-center py-20"
            >
              <ShieldCheck size={48} className="text-green mb-4" />
              <h3 className="font-heading text-xl font-semibold text-text-primary mb-2">All caught up!</h3>
              <p className="text-text-muted text-sm">No pending reviews.</p>
              <p className="text-text-faint text-xs font-mono mt-2">The system will notify you when new actions need approval.</p>
            </motion.div>
          ) : (
            sortedReviews.map((review) => (
              <ReviewCard
                key={review.id}
                review={review}
                selected={selectedIds.has(review.id)}
                onToggleSelect={() => toggleSelect(review.id)}
                onAction={handleAction}
              />
            ))
          )}
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
        >
          {sortedReviews.length > 0 ? (
            <HistoryTable reviews={sortedReviews} />
          ) : (
            <div className="flex flex-col items-center justify-center py-20">
              <FileText size={36} className="text-text-faint mb-4" />
              <p className="text-text-muted text-sm">No decisions made yet.</p>
            </div>
          )}
        </motion.div>
      )}

      {/* Keyboard Shortcuts Footer */}
      <div className="flex flex-wrap items-center gap-3 text-[10px] font-mono text-text-faint pt-4 border-t border-border-subtle">
        <span className="flex items-center gap-1"><kbd className="px-1.5 py-0.5 bg-bg-sunken rounded text-[10px] border border-border-subtle">J</kbd> Next</span>
        <span className="flex items-center gap-1"><kbd className="px-1.5 py-0.5 bg-bg-sunken rounded text-[10px] border border-border-subtle">K</kbd> Prev</span>
        <span className="flex items-center gap-1"><kbd className="px-1.5 py-0.5 bg-bg-sunken rounded text-[10px] border border-border-subtle">A</kbd> Approve</span>
        <span className="flex items-center gap-1"><kbd className="px-1.5 py-0.5 bg-bg-sunken rounded text-[10px] border border-border-subtle">R</kbd> Reject</span>
        <span className="flex items-center gap-1"><kbd className="px-1.5 py-0.5 bg-bg-sunken rounded text-[10px] border border-border-subtle">D</kbd> Defer</span>
        <span className="flex items-center gap-1"><kbd className="px-1.5 py-0.5 bg-bg-sunken rounded text-[10px] border border-border-subtle">E</kbd> Edit</span>
        <span className="flex items-center gap-1"><kbd className="px-1.5 py-0.5 bg-bg-sunken rounded text-[10px] border border-border-subtle">P</kbd> Protect</span>
      </div>
    </div>
  )
}
