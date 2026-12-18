import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Database,
  Info,
  GitBranch,
  Heart,
  Eye,
  CheckCircle,
  Hash,
  Search,
  X,
  Sparkles,
  Plus,
  RefreshCw,
  Download,
  ChevronDown,
  ChevronUp,
  Lock,
  History,
  Zap,
  Tag,
  Trash2,
  Pencil,
  Link as LinkIcon,
  Clock,
} from 'lucide-react'

// ─── Types ───────────────────────────────────────────────────────────────────

type MemoryType = 'fact' | 'pattern' | 'preference' | 'observation' | 'axiom' | 'embedding'
type MemorySource = 'scanner' | 'predictor' | 'onboarding' | 'user' | 'system'
type SearchMode = 'text' | 'vector' | 'hybrid'

interface MemoryItem {
  id: string
  type: MemoryType
  content: string
  source: MemorySource
  confidence: number
  timestamp: string
  tags: string[]
  appliedCount?: number
  overrideCount?: number
  similarity?: number
  embedding?: number[]
}

interface Axiom {
  text: string
  confidence: number
  protected: boolean
}

// ─── Mock Data ───────────────────────────────────────────────────────────────

const mockMemoryItems: MemoryItem[] = [
  {
    id: 'mem_2847',
    type: 'pattern',
    content: 'User typically archives PDF files in /Downloads after 90 days of inactivity. Applied 23 times, overridden 3 times. Last applied: 2024-12-15. Pattern confidence: 88%.',
    source: 'predictor',
    confidence: 88,
    timestamp: '2 days ago',
    tags: ['pdf', 'archive', '90-days', 'downloads'],
    appliedCount: 23,
    overrideCount: 3,
    similarity: 0.94,
    embedding: [0.023, -0.156, 0.089, 0.212, -0.067, 0.145, -0.033, 0.198, 0.087, -0.112],
  },
  {
    id: 'mem_1923',
    type: 'axiom',
    content: 'Never auto-delete anything in /Legal folder. All legal documents must be preserved indefinitely unless explicit user override.',
    source: 'onboarding',
    confidence: 100,
    timestamp: '1 week ago',
    tags: ['legal', 'do-not-delete', 'protected'],
    appliedCount: 0,
    overrideCount: 0,
    similarity: 0.91,
    embedding: [0.112, -0.089, 0.156, 0.034, -0.198, 0.067, 0.123, -0.045, 0.187, -0.076],
  },
  {
    id: 'mem_3156',
    type: 'preference',
    content: 'User prefers photos to be kept forever unless explicitly deleted. Photo files should never be auto-archived or auto-deleted.',
    source: 'onboarding',
    confidence: 92,
    timestamp: '3 days ago',
    tags: ['photos', 'keep-forever', 'media'],
    appliedCount: 0,
    overrideCount: 1,
    similarity: 0.89,
    embedding: [0.087, 0.134, -0.056, 0.178, 0.045, -0.123, 0.092, 0.156, -0.034, 0.067],
  },
  {
    id: 'mem_0892',
    type: 'fact',
    content: 'All .zip files downloaded from the browser are temporary installation packages. User deletes them within 2 days 94% of the time.',
    source: 'scanner',
    confidence: 94,
    timestamp: '5 hours ago',
    tags: ['zip', 'installer', 'downloads', 'temporary'],
    appliedCount: 47,
    overrideCount: 3,
    similarity: 0.87,
    embedding: [-0.045, 0.123, 0.078, -0.156, 0.089, 0.167, -0.023, 0.134, 0.056, -0.098],
  },
  {
    id: 'mem_4451',
    type: 'observation',
    content: 'User frequently moves screenshot files from Desktop to /Screenshots/[year]/ within 24 hours of creation. Pattern detected over 156 occurrences.',
    source: 'predictor',
    confidence: 96,
    timestamp: '12 hours ago',
    tags: ['screenshots', 'desktop', 'organization'],
    appliedCount: 156,
    overrideCount: 4,
    similarity: 0.85,
    embedding: [0.156, -0.034, 0.087, 0.123, -0.067, 0.045, 0.198, -0.089, 0.112, 0.034],
  },
  {
    id: 'mem_2203',
    type: 'pattern',
    content: 'User renames downloaded invoice PDFs to format: YYYY-MM-vendor-invoice.pdf. Applied 31 times with 100% consistency.',
    source: 'predictor',
    confidence: 100,
    timestamp: '1 day ago',
    tags: ['invoice', 'pdf', 'naming', 'downloads'],
    appliedCount: 31,
    overrideCount: 0,
    similarity: 0.82,
    embedding: [0.067, 0.198, -0.123, 0.045, 0.156, -0.034, 0.089, 0.112, -0.067, 0.145],
  },
  {
    id: 'mem_5678',
    type: 'fact',
    content: 'node_modules folders in /Projects are never manually deleted. User relies on project cleanup scripts for dependency management.',
    source: 'scanner',
    confidence: 89,
    timestamp: '4 days ago',
    tags: ['node_modules', 'projects', 'dependencies'],
    appliedCount: 0,
    overrideCount: 0,
    similarity: 0.78,
    embedding: [-0.089, 0.067, 0.134, -0.045, 0.123, 0.078, -0.156, 0.034, 0.187, -0.112],
  },
  {
    id: 'mem_9012',
    type: 'preference',
    content: 'User prefers dark theme for all development tools and IDEs. Light theme causes eye strain during extended coding sessions.',
    source: 'onboarding',
    confidence: 85,
    timestamp: '2 weeks ago',
    tags: ['theme', 'ide', 'preference'],
    appliedCount: 0,
    overrideCount: 0,
    similarity: 0.75,
    embedding: [0.123, -0.067, 0.045, 0.178, -0.034, 0.112, 0.087, -0.156, 0.067, 0.198],
  },
]

const mockAxioms: Axiom[] = [
  { text: 'Archive PDFs after 90 days', confidence: 92, protected: false },
  { text: 'Keep photos forever unless explicit delete', confidence: 88, protected: false },
  { text: 'Move .zip files to /Downloads within 2 days', confidence: 85, protected: false },
  { text: 'Never auto-delete anything in /Legal', confidence: 100, protected: true },
  { text: 'Rename screenshots with date prefix', confidence: 79, protected: false },
]

// ─── Type Config ─────────────────────────────────────────────────────────────

const typeConfig: Record<MemoryType, { icon: React.ComponentType<{ size?: number; className?: string }>; color: string; label: string; borderColor: string }> = {
  fact: { icon: Info, color: 'text-blue', label: 'Fact', borderColor: 'border-l-blue' },
  pattern: { icon: GitBranch, color: 'text-purple', label: 'Pattern', borderColor: 'border-l-purple' },
  preference: { icon: Heart, color: 'text-gold', label: 'Preference', borderColor: 'border-l-gold' },
  observation: { icon: Eye, color: 'text-cyan', label: 'Observation', borderColor: 'border-l-cyan' },
  axiom: { icon: CheckCircle, color: 'text-green', label: 'Axiom', borderColor: 'border-l-green' },
  embedding: { icon: Hash, color: 'text-text-faint', label: 'Embedding', borderColor: 'border-l-text-faint' },
}

const sourceColors: Record<MemorySource, string> = {
  scanner: 'text-cyan',
  predictor: 'text-purple',
  onboarding: 'text-gold',
  user: 'text-green',
  system: 'text-blue',
}

// ─── Animation Variants ──────────────────────────────────────────────────────

const fadeIn = { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.4, ease: 'easeOut' as const } }
const slideUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] } }
const staggerContainer = { animate: { transition: { staggerChildren: 0.06 } } }
const cardVariants = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] } },
}
const sidebarStagger = { animate: { transition: { staggerChildren: 0.05 } } }
const sidebarSlideUp = { initial: { opacity: 0, y: 15 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] } }

// ─── Mini Bar Chart for Embedding Preview ────────────────────────────────────

function EmbeddingBarChart({ values }: { values: number[] }) {
  const display = values.slice(0, 8)
  return (
    <div className="flex items-end gap-1 h-10">
      {display.map((v, i) => {
        const height = Math.abs(v) * 100
        const isPositive = v >= 0
        return (
          <div key={i} className="flex flex-col items-center gap-0.5 flex-1">
            <div
              className={`w-full rounded-sm ${isPositive ? 'bg-purple/60' : 'bg-red/40'}`}
              style={{ height: `${Math.max(height, 4)}px` }}
            />
            <span className="text-[8px] font-mono text-text-faint">{i}</span>
          </div>
        )
      })}
    </div>
  )
}

// ─── Memory Card ─────────────────────────────────────────────────────────────

function MemoryCard({
  item,
  searchMode,
}: {
  item: MemoryItem
  searchMode: SearchMode
}) {
  const [expanded, setExpanded] = useState(false)
  const cfg = typeConfig[item.type]
  const TypeIcon = cfg.icon

  return (
    <motion.div
      layout
      variants={cardVariants}
      className={`bg-bg-panel border border-border-default ${cfg.borderColor} border-l-[3px] rounded-xl p-4 hover:border-border-hover transition-all duration-200`}
    >
      {/* Header Row */}
      <div className="flex items-start gap-3">
        <div className={`mt-0.5 ${cfg.color}`}>
          <TypeIcon size={18} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            {/* Type Badge */}
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-mono font-medium border ${cfg.color} bg-opacity-10 border-current`}>
              {cfg.label}
            </span>

            {/* Source Badge */}
            <span className={`text-[11px] font-mono ${sourceColors[item.source]} capitalize`}>
              {item.source}
            </span>

            {/* Confidence */}
            <span className="text-[11px] font-mono text-text-faint ml-auto">
              Confidence: <span className="text-purple">{item.confidence}%</span>
            </span>

            {/* Similarity (vector mode) */}
            {searchMode !== 'text' && item.similarity !== undefined && (
              <span className="text-[11px] font-mono text-text-faint">
                Similarity: <span className="text-gold">{(item.similarity * 100).toFixed(0)}%</span>
              </span>
            )}

            <span className="text-[11px] font-mono text-text-faint flex items-center gap-1">
              <Clock size={10} />
              {item.timestamp}
            </span>
          </div>

          {/* Tags */}
          {item.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-1.5">
              {item.tags.map((tag) => (
                <span key={tag} className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-mono text-text-faint border border-border-default">
                  <Tag size={8} />
                  {tag}
                </span>
              ))}
            </div>
          )}

          {/* Content Preview */}
          <p className="text-sm text-text-muted mt-2 leading-relaxed line-clamp-2">
            {item.content}
          </p>
        </div>
      </div>

      {/* Similarity Bar (vector mode) */}
      {searchMode !== 'text' && item.similarity !== undefined && (
        <div className="mt-3 flex items-center gap-2">
          <div className="flex-1 h-1.5 bg-bg-sunken rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${item.similarity * 100}%` }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
              className="h-full rounded-full bg-gradient-to-r from-purple to-gold"
            />
          </div>
          <span className="text-[10px] font-mono text-purple">{(item.similarity * 100).toFixed(0)}%</span>
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center gap-2 mt-3 pt-3 border-t border-border-subtle">
        <button
          onClick={() => setExpanded(!expanded)}
          className="inline-flex items-center gap-1 text-[11px] font-mono text-text-faint hover:text-text-muted transition-colors"
        >
          {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          {expanded ? 'Collapse' : 'View Full'}
        </button>
        <button className="inline-flex items-center gap-1 text-[11px] font-mono text-text-faint hover:text-cyan transition-colors">
          <LinkIcon size={12} /> Related
        </button>
        <button className="inline-flex items-center gap-1 text-[11px] font-mono text-text-faint hover:text-cyan transition-colors">
          <Pencil size={12} /> Edit
        </button>
        <button className="inline-flex items-center gap-1 text-[11px] font-mono text-text-faint hover:text-red transition-colors ml-auto">
          <Trash2 size={12} /> Delete
        </button>
      </div>

      {/* Expanded View */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] }}
            className="overflow-hidden"
          >
            {/* Full Content */}
            <div className="mt-4 bg-bg-sunken rounded-lg p-4 border border-border-subtle">
              <h5 className="text-[11px] font-mono font-medium text-text-faint uppercase tracking-wider mb-2">Full Content</h5>
              <p className="text-sm text-text-muted leading-relaxed">{item.content}</p>
            </div>

            {/* Metadata */}
            <div className="mt-3 bg-bg-sunken rounded-lg p-4 border border-border-subtle">
              <h5 className="text-[11px] font-mono font-medium text-text-faint uppercase tracking-wider mb-2">Metadata</h5>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                <div className="flex gap-2"><span className="text-text-faint w-28 shrink-0">ID:</span><span className="text-text-muted font-mono">{item.id}</span></div>
                <div className="flex gap-2"><span className="text-text-faint w-28 shrink-0">Source:</span><span className="text-text-muted capitalize">{item.source}</span></div>
                <div className="flex gap-2"><span className="text-text-faint w-28 shrink-0">Confidence:</span><span className="text-purple">{item.confidence}%</span></div>
                {item.appliedCount !== undefined && (
                  <div className="flex gap-2"><span className="text-text-faint w-28 shrink-0">Applied:</span><span className="text-text-muted">{item.appliedCount} times</span></div>
                )}
                {item.overrideCount !== undefined && (
                  <div className="flex gap-2"><span className="text-text-faint w-28 shrink-0">Overridden:</span><span className="text-text-muted">{item.overrideCount} times</span></div>
                )}
                <div className="flex gap-2"><span className="text-text-faint w-28 shrink-0">Embedding:</span><span className="text-green text-[11px] font-mono">Embedded (1536d)</span></div>
              </div>
            </div>

            {/* Embedding Preview */}
            {item.embedding && item.embedding.length > 0 && (
              <div className="mt-3 bg-bg-sunken rounded-lg p-4 border border-border-subtle">
                <h5 className="text-[11px] font-mono font-medium text-text-faint uppercase tracking-wider mb-2 flex items-center gap-1">
                  <Hash size={11} />
                  Embedding Preview (first 8 dims)
                </h5>
                <div className="font-mono text-[10px] text-text-faint mb-2">
                  [{item.embedding.slice(0, 8).map((v) => v.toFixed(3)).join(', ')}, ...]
                </div>
                <EmbeddingBarChart values={item.embedding} />
              </div>
            )}

            {/* Related Items Preview */}
            <div className="mt-3 bg-bg-sunken rounded-lg p-4 border border-border-subtle">
              <h5 className="text-[11px] font-mono font-medium text-text-faint uppercase tracking-wider mb-2">Related Items</h5>
              <div className="space-y-2">
                {mockMemoryItems
                  .filter((r) => r.id !== item.id && r.tags.some((t) => item.tags.includes(t)))
                  .slice(0, 3)
                  .map((related) => {
                    const rc = typeConfig[related.type]
                    const RI = rc.icon
                    return (
                      <div key={related.id} className="flex items-center gap-2 p-2 rounded-lg bg-bg-panel/50 border border-border-subtle">
                        <RI size={12} className={rc.color} />
                        <span className="text-xs text-text-muted line-clamp-1 flex-1">{related.content}</span>
                        <span className="text-[10px] font-mono text-text-faint">{related.id}</span>
                      </div>
                    )
                  })}
                {mockMemoryItems.filter((r) => r.id !== item.id && r.tags.some((t) => item.tags.includes(t))).length === 0 && (
                  <p className="text-xs text-text-faint">No directly related items found.</p>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

// ─── Add Memory Item Modal ───────────────────────────────────────────────────

function AddItemModal({ onClose }: { onClose: () => void }) {
  const [type, setType] = useState<MemoryType>('fact')
  const [content, setContent] = useState('')
  const [source, setSource] = useState<MemorySource>('user')
  const [tags, setTags] = useState('')
  const [confidence, setConfidence] = useState(80)
  const [embedImmediately, setEmbedImmediately] = useState(true)

  const handleSubmit = () => {
    onClose()
  }

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'var(--bg-overlay)', backdropFilter: 'blur(4px)' }}
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        className="bg-bg-panel border border-border-default rounded-xl p-6 max-w-[600px] w-full shadow-xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="font-heading text-xl font-semibold text-text-primary mb-6">Add Memory Item</h2>

        <div className="space-y-4">
          {/* Type */}
          <div>
            <label className="text-sm text-text-muted mb-1.5 block">Type</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as MemoryType)}
              className="w-full bg-bg-sunken border border-border-default rounded-lg px-4 py-2.5 text-sm text-text-primary focus:outline-none focus:border-cyan"
            >
              <option value="fact">Fact</option>
              <option value="pattern">Pattern</option>
              <option value="preference">Preference</option>
              <option value="observation">Observation</option>
              <option value="axiom">Axiom</option>
            </select>
          </div>

          {/* Content */}
          <div>
            <label className="text-sm text-text-muted mb-1.5 block">Content</label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="What should the system remember..."
              className="w-full bg-bg-sunken border border-border-default rounded-lg px-4 py-3 text-sm text-text-primary placeholder:text-text-faint focus:outline-none focus:border-cyan resize-none h-28"
            />
          </div>

          {/* Source */}
          <div>
            <label className="text-sm text-text-muted mb-1.5 block">Source</label>
            <select
              value={source}
              onChange={(e) => setSource(e.target.value as MemorySource)}
              className="w-full bg-bg-sunken border border-border-default rounded-lg px-4 py-2.5 text-sm text-text-primary focus:outline-none focus:border-cyan"
            >
              <option value="user">User</option>
              <option value="system">System</option>
              <option value="scanner">Scanner</option>
              <option value="predictor">Predictor</option>
              <option value="onboarding">Onboarding</option>
            </select>
          </div>

          {/* Tags */}
          <div>
            <label className="text-sm text-text-muted mb-1.5 block">Tags (comma-separated)</label>
            <input
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="e.g., pdf, archive, downloads"
              className="w-full bg-bg-sunken border border-border-default rounded-lg px-4 py-2.5 text-sm text-text-primary placeholder:text-text-faint focus:outline-none focus:border-cyan"
            />
          </div>

          {/* Confidence */}
          <div>
            <label className="text-sm text-text-muted mb-1.5 block">Confidence: {confidence}%</label>
            <input
              type="range"
              min={0}
              max={100}
              value={confidence}
              onChange={(e) => setConfidence(Number(e.target.value))}
              className="w-full accent-gold"
            />
            <div className="flex justify-between text-[10px] font-mono text-text-faint mt-1">
              <span>0%</span><span>50%</span><span>100%</span>
            </div>
          </div>

          {/* Embed Immediately */}
          <label className="flex items-center gap-3 cursor-pointer">
            <div
              onClick={() => setEmbedImmediately(!embedImmediately)}
              className={`relative w-10 h-5 rounded-full transition-colors cursor-pointer ${embedImmediately ? 'bg-gold' : 'bg-bg-sunken border border-border-default'}`}
            >
              <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-text-primary transition-transform ${embedImmediately ? 'translate-x-5' : 'translate-x-0.5'}`} />
            </div>
            <span className="text-sm text-text-muted">Embed immediately</span>
          </label>
        </div>

        <div className="flex gap-3 mt-6">
          <button onClick={onClose} className="flex-1 px-4 py-2.5 rounded-lg bg-bg-elevated text-text-primary text-sm font-medium border border-border-default hover:border-border-hover transition-all">Cancel</button>
          <button onClick={handleSubmit} className="flex-1 px-4 py-2.5 rounded-lg bg-gold text-text-inverse text-sm font-medium hover:brightness-110 transition-all">Add Item</button>
        </div>
      </motion.div>
    </motion.div>
  )
}

// ─── Sidebar Panels ──────────────────────────────────────────────────────────

function MemoryStatsPanel() {
  const typeBreakdown = [
    { label: 'Facts', count: 456, pct: 16, color: 'bg-blue', barColor: 'bg-blue/50' },
    { label: 'Patterns', count: 1234, pct: 43, color: 'bg-purple', barColor: 'bg-purple/50' },
    { label: 'Preferences', count: 187, pct: 7, color: 'bg-gold', barColor: 'bg-gold/50' },
    { label: 'Observations', count: 623, pct: 22, color: 'bg-cyan', barColor: 'bg-cyan/50' },
    { label: 'Axioms', count: 89, pct: 3, color: 'bg-green', barColor: 'bg-green/50' },
    { label: 'Embeddings', count: 258, pct: 9, color: 'bg-text-faint', barColor: 'bg-text-faint/50' },
  ]

  return (
    <motion.div variants={sidebarSlideUp} className="bg-bg-panel border border-border-default rounded-xl p-4">
      <h3 className="font-heading text-base font-semibold text-text-primary mb-4">Memory Overview</h3>

      <div className="space-y-3">
        {/* Total */}
        <div className="flex items-center justify-between">
          <span className="text-sm text-text-muted">Total items</span>
          <span className="font-heading text-lg font-bold text-text-primary">2,847</span>
        </div>

        {/* Breakdown */}
        <div className="space-y-2 pt-2 border-t border-border-subtle">
          {typeBreakdown.map((t) => (
            <div key={t.label} className="flex items-center gap-2">
              <span className="text-xs text-text-muted w-24 shrink-0">{t.label}</span>
              <div className="flex-1 h-2 bg-bg-sunken rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${t.pct}%` }}
                  transition={{ duration: 0.8, ease: 'easeOut' }}
                  className={`h-full rounded-full ${t.barColor}`}
                />
              </div>
              <span className="text-[10px] font-mono text-text-faint w-10 text-right">{t.pct}%</span>
            </div>
          ))}
        </div>

        {/* Embedding Coverage */}
        <div className="pt-2 border-t border-border-subtle">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-text-muted">Embedding coverage</span>
            <span className="text-[11px] font-mono text-purple">67.5%</span>
          </div>
          <div className="h-2 bg-bg-sunken rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: '67.5%' }}
              transition={{ duration: 1, ease: 'easeOut' }}
              className="h-full rounded-full bg-gradient-to-r from-purple to-gold"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-1">
          <span className="text-xs text-text-muted">Vector DB size</span>
          <span className="text-[11px] font-mono text-text-faint">14.2 MB</span>
        </div>
      </div>
    </motion.div>
  )
}

function EmbeddingsPanel() {
  const [processing, setProcessing] = useState(false)
  const [progress, setProgress] = useState(0)

  const handleProcess = () => {
    setProcessing(true)
    setProgress(0)
    const interval = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          clearInterval(interval)
          setProcessing(false)
          return 100
        }
        return p + Math.random() * 15
      })
    }, 300)
  }

  return (
    <motion.div variants={sidebarSlideUp} className="bg-bg-panel border border-border-default rounded-xl p-4">
      <div className="flex items-center gap-2 mb-4">
        <Hash size={16} className="text-purple" />
        <h3 className="font-heading text-base font-semibold text-text-primary">Embeddings</h3>
      </div>

      <div className="space-y-3">
        {/* Status */}
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-green animate-pulse" />
          <span className="text-sm text-text-muted">Vector DB: <span className="text-green">Online</span></span>
        </div>

        <div className="text-xs text-text-faint font-mono space-y-1">
          <div className="flex justify-between"><span>Model:</span><span className="text-text-muted">text-embedding-3-small</span></div>
          <div className="flex justify-between"><span>Dimensions:</span><span className="text-text-muted">1,536</span></div>
          <div className="flex justify-between"><span>Last rebuild:</span><span className="text-text-muted">3 days ago</span></div>
        </div>

        {/* Pending */}
        <div className="flex items-center justify-between pt-2 border-t border-border-subtle">
          <span className="text-xs text-text-muted">Pending</span>
          <span className="text-[11px] font-mono text-gold">924 items</span>
        </div>

        {/* Progress */}
        {processing && (
          <div className="space-y-1">
            <div className="h-1.5 bg-bg-sunken rounded-full overflow-hidden">
              <motion.div
                className="h-full rounded-full bg-gold"
                style={{ width: `${Math.min(progress, 100)}%` }}
              />
            </div>
            <span className="text-[10px] font-mono text-text-faint">{Math.min(progress, 100).toFixed(0)}%</span>
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-col gap-2 pt-1">
          <button className="w-full px-3 py-2 rounded-lg bg-bg-elevated text-text-primary text-xs font-medium border border-border-default hover:border-border-hover transition-all flex items-center justify-center gap-1.5">
            <RefreshCw size={12} /> Rebuild All
          </button>
          <button
            onClick={handleProcess}
            disabled={processing}
            className="w-full px-3 py-2 rounded-lg bg-gold text-text-inverse text-xs font-medium hover:brightness-110 transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <Zap size={12} /> {processing ? 'Processing...' : 'Embed Pending'}
          </button>
          <button className="w-full px-3 py-2 rounded-lg bg-transparent text-text-muted text-xs font-medium hover:bg-bg-elevated transition-all flex items-center justify-center gap-1.5">
            <Sparkles size={12} /> View Vector Space
          </button>
        </div>
      </div>
    </motion.div>
  )
}

function TopAxiomsPanel() {
  return (
    <motion.div variants={sidebarSlideUp} className="bg-bg-panel border border-border-default rounded-xl p-4">
      <div className="flex items-center gap-2 mb-4">
        <CheckCircle size={16} className="text-green" />
        <h3 className="font-heading text-base font-semibold text-text-primary">Core Axioms</h3>
      </div>

      <div className="space-y-3">
        {mockAxioms.map((axiom, i) => (
          <div key={i} className="flex items-start gap-2">
            <span className="text-[11px] font-mono text-text-faint mt-0.5 w-4">{i + 1}.</span>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="text-xs text-text-muted line-clamp-1 flex-1">{axiom.text}</p>
                {axiom.protected && <Lock size={10} className="text-gold shrink-0" />}
              </div>
              <div className="flex items-center gap-2 mt-1">
                <div className="flex-1 h-1 bg-bg-sunken rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${axiom.confidence === 100 ? 'bg-green' : 'bg-green/50'}`}
                    style={{ width: `${axiom.confidence}%` }}
                  />
                </div>
                <span className="text-[10px] font-mono text-text-faint w-8 text-right">{axiom.confidence}%</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </motion.div>
  )
}

function RecentChangesPanel() {
  const changes = [
    { text: 'Pattern updated — PDF archive rule', time: '2h ago' },
    { text: 'New axiom added — screenshot naming', time: '1d ago' },
    { text: 'Embedding rebuilt — 156 items', time: '2d ago' },
    { text: 'Preference changed — Downloads cleanup', time: '3d ago' },
  ]

  return (
    <motion.div variants={sidebarSlideUp} className="bg-bg-panel border border-border-default rounded-xl p-4">
      <div className="flex items-center gap-2 mb-4">
        <History size={16} className="text-text-muted" />
        <h3 className="font-heading text-base font-semibold text-text-primary">Recent Changes</h3>
      </div>

      <div className="space-y-2.5">
        {changes.map((change, i) => (
          <div key={i} className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-border-hover mt-1.5 shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-xs text-text-muted line-clamp-1">{change.text}</p>
              <span className="text-[10px] font-mono text-text-faint">{change.time}</span>
            </div>
          </div>
        ))}
      </div>
    </motion.div>
  )
}

// ─── Main Page ───────────────────────────────────────────────────────────────

export default function Memory() {
  const [searchQuery, setSearchQuery] = useState('')
  const [searchMode, setSearchMode] = useState<SearchMode>('text')
  const [typeFilter, setTypeFilter] = useState<string>('all')
  const [sourceFilter, setSourceFilter] = useState<string>('all')
  const [showAddModal, setShowAddModal] = useState(false)

  const filteredItems = mockMemoryItems.filter((item) => {
    if (typeFilter !== 'all' && item.type !== typeFilter) return false
    if (sourceFilter !== 'all' && item.source !== sourceFilter) return false
    if (searchQuery) {
      const q = searchQuery.toLowerCase()
      return (
        item.content.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q)) ||
        item.id.toLowerCase().includes(q)
      )
    }
    return true
  })

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        if (e.key === 'Escape') {
          (e.target as HTMLElement).blur()
        }
        return
      }
      switch (e.key.toLowerCase()) {
        case '/':
          e.preventDefault()
          document.getElementById('memory-search')?.focus()
          break
        case 'n':
          setShowAddModal(true)
          break
        case 't':
          setSearchMode((m) => {
            if (m === 'text') return 'vector'
            if (m === 'vector') return 'hybrid'
            return 'text'
          })
          break
        case 'escape':
          setSearchQuery('')
          setShowAddModal(false)
          break
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  return (
    <div className="space-y-6">
      {/* Section 1: Page Header */}
      <motion.div {...fadeIn} className="space-y-4">
        <div className="flex items-center gap-3">
          <Database size={28} className="text-blue" />
          <h1 className="font-heading text-[32px] font-semibold text-text-primary tracking-tight">Memory</h1>
        </div>
        <p className="text-sm text-text-muted">
          The system's memory — facts, patterns, and embeddings that power predictions. <span className="text-blue font-medium">[2,847]</span> items stored, <span className="text-purple font-medium">[1,923]</span> with embeddings.
        </p>

        {/* Stats Pills */}
        <motion.div
          variants={staggerContainer}
          initial="initial"
          animate="animate"
          className="flex flex-wrap gap-2"
        >
          {[
            { label: '2,847 items', color: 'text-blue', bg: 'bg-blue-dim', border: 'border-blue' },
            { label: '1,923 embedded', color: 'text-purple', bg: 'bg-purple-dim', border: 'border-purple' },
            { label: 'Vector DB: Active', color: 'text-green', bg: 'bg-green-dim', border: 'border-green' },
            { label: 'Last embed: 12m ago', color: 'text-text-faint', bg: 'bg-bg-sunken', border: 'border-border-default' },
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
      </motion.div>

      {/* Section 2: Search & Controls Bar */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.2 }}
        className="bg-bg-panel border border-border-default rounded-xl p-4 flex flex-wrap items-center gap-3"
      >
        {/* Search Input */}
        <div className="relative flex-1 min-w-[200px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-faint pointer-events-none" />
          <input
            id="memory-search"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search memory items..."
            className="w-full bg-bg-sunken border border-border-default rounded-lg pl-9 pr-9 py-2 text-sm text-text-primary placeholder:text-text-faint focus:outline-none focus:border-cyan"
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-text-faint hover:text-text-primary transition-colors">
              <X size={14} />
            </button>
          )}
        </div>

        {/* Search Mode Toggle */}
        <div className="flex items-center bg-bg-sunken rounded-lg p-1 gap-0.5">
          {(['text', 'vector', 'hybrid'] as SearchMode[]).map((mode) => (
            <button
              key={mode}
              onClick={() => setSearchMode(mode)}
              className={`relative px-3 py-1.5 rounded-md text-xs font-medium capitalize transition-all ${searchMode === mode ? 'text-text-primary' : 'text-text-muted hover:text-text-primary'}`}
            >
              {searchMode === mode && (
                <motion.div layoutId="searchMode" className="absolute inset-0 bg-bg-elevated rounded-md border border-border-default" transition={{ type: 'spring', duration: 0.3 }} />
              )}
              <span className="relative z-10 flex items-center gap-1">
                {mode === 'vector' && <Sparkles size={10} className="text-purple" />}
                {mode === 'hybrid' && <Zap size={10} className="text-gold" />}
                {mode}
              </span>
            </button>
          ))}
        </div>

        {/* Type Filter */}
        <div className="relative">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="appearance-none bg-bg-sunken border border-border-default rounded-lg px-3 py-1.5 pr-8 text-xs text-text-primary focus:outline-none focus:border-cyan cursor-pointer"
          >
            <option value="all">All Types</option>
            <option value="fact">Fact</option>
            <option value="pattern">Pattern</option>
            <option value="preference">Preference</option>
            <option value="observation">Observation</option>
            <option value="axiom">Axiom</option>
          </select>
          <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-faint pointer-events-none" />
        </div>

        {/* Source Filter */}
        <div className="relative">
          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="appearance-none bg-bg-sunken border border-border-default rounded-lg px-3 py-1.5 pr-8 text-xs text-text-primary focus:outline-none focus:border-cyan cursor-pointer"
          >
            <option value="all">All Sources</option>
            <option value="scanner">Scanner</option>
            <option value="predictor">Predictor</option>
            <option value="onboarding">Onboarding</option>
            <option value="user">User</option>
            <option value="system">System</option>
          </select>
          <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-faint pointer-events-none" />
        </div>

        <div className="flex-1" />

        {/* Action Buttons */}
        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gold text-text-inverse text-xs font-medium hover:brightness-110 transition-all"
        >
          <Plus size={14} /> Add Item
        </button>
        <button className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-bg-elevated text-text-primary text-xs font-medium border border-border-default hover:border-border-hover transition-all">
          <RefreshCw size={12} /> Rebuild
        </button>
        <button className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-text-muted text-xs font-medium hover:bg-bg-elevated transition-all">
          <Download size={12} /> Export
        </button>
      </motion.div>

      {/* Section 3: Main Content (Split 8 + 4) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Memory Items List (8 cols) */}
        <div className="lg:col-span-8">
          <motion.div
            variants={staggerContainer}
            initial="initial"
            animate="animate"
            className="space-y-3"
          >
            {filteredItems.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex flex-col items-center justify-center py-20"
              >
                <Database size={48} className="text-text-faint mb-4" />
                <h3 className="font-heading text-xl font-semibold text-text-primary mb-2">
                  {searchQuery ? 'No matches found' : 'No memory items yet'}
                </h3>
                <p className="text-text-muted text-sm text-center max-w-sm">
                  {searchQuery
                    ? 'No items match your search. Try different keywords or switch search modes.'
                    : 'The system builds memory as it observes your patterns.'}
                </p>
                {!searchQuery && (
                  <button
                    onClick={() => setShowAddModal(true)}
                    className="mt-4 px-4 py-2 rounded-lg bg-gold text-text-inverse text-sm font-medium hover:brightness-110 transition-all"
                  >
                    Add First Item
                  </button>
                )}
              </motion.div>
            ) : (
              filteredItems.map((item) => (
                <MemoryCard key={item.id} item={item} searchMode={searchMode} />
              ))
            )}
          </motion.div>
        </div>

        {/* Right: Sidebar (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          <motion.div
            variants={sidebarStagger}
            initial="initial"
            animate="animate"
            className="space-y-4"
          >
            <MemoryStatsPanel />
            <EmbeddingsPanel />
            <TopAxiomsPanel />
            <RecentChangesPanel />
          </motion.div>
        </div>
      </div>

      {/* Keyboard Shortcuts Footer */}
      <div className="flex flex-wrap items-center gap-3 text-[10px] font-mono text-text-faint pt-4 border-t border-border-subtle">
        <span className="flex items-center gap-1"><kbd className="px-1.5 py-0.5 bg-bg-sunken rounded text-[10px] border border-border-subtle">/</kbd> Focus search</span>
        <span className="flex items-center gap-1"><kbd className="px-1.5 py-0.5 bg-bg-sunken rounded text-[10px] border border-border-subtle">N</kbd> New item</span>
        <span className="flex items-center gap-1"><kbd className="px-1.5 py-0.5 bg-bg-sunken rounded text-[10px] border border-border-subtle">T</kbd> Toggle search mode</span>
        <span className="flex items-center gap-1"><kbd className="px-1.5 py-0.5 bg-bg-sunken rounded text-[10px] border border-border-subtle">Enter</kbd> Expand</span>
        <span className="flex items-center gap-1"><kbd className="px-1.5 py-0.5 bg-bg-sunken rounded text-[10px] border border-border-subtle">Esc</kbd> Close</span>
      </div>

      {/* Add Item Modal */}
      <AnimatePresence>
        {showAddModal && <AddItemModal onClose={() => setShowAddModal(false)} />}
      </AnimatePresence>
    </div>
  )
}
