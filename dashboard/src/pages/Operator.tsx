import { useState, useRef, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Terminal,
  Lock,
  Unlock,
  FileEdit,
  ArrowRightLeft,
  Copy,
  Archive,
  Trash2,
  Pencil,
  FileCode,
  History,
  AlertTriangle,
  Eye,
  Play,
  ChevronDown,
  CheckCircle2,
  XCircle,
  Clock,
  ShieldCheck,
  Zap,
  X,
  RotateCcw,
  FolderOpen,
  Send,
} from 'lucide-react'
import { cn } from '@/lib/utils'

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

type ActionType = 'write' | 'move' | 'copy' | 'archive' | 'delete' | 'rename'
type MainTab = 'actions' | 'terminal' | 'history'
type Status = 'completed' | 'waiting_review' | 'failed' | 'pending'

interface HistoryEntry {
  id: string
  timestamp: string
  actionType: ActionType
  description: string
  target: string
  status: Status
  via: 'Direct' | 'Review Gate' | 'Auto'
  duration?: string
  result?: string
  error?: string
}

interface TerminalLine {
  id: string
  type: 'prompt' | 'output' | 'error'
  text: string
  timestamp: string
  exitCode?: number
}

const ACTION_DEFS: {
  id: ActionType
  label: string
  icon: React.ComponentType<{ size?: number; className?: string }>
  color: string
  description: string
}[] = [
  { id: 'write', label: 'Write', icon: FileEdit, color: 'text-gold', description: 'Create or modify file content' },
  { id: 'move', label: 'Move', icon: ArrowRightLeft, color: 'text-blue', description: 'Move files to another folder' },
  { id: 'copy', label: 'Copy', icon: Copy, color: 'text-cyan', description: 'Copy files to another location' },
  { id: 'archive', label: 'Archive', icon: Archive, color: 'text-muted', description: 'Move to archive with compression' },
  { id: 'delete', label: 'Delete', icon: Trash2, color: 'text-red', description: 'Delete files permanently' },
  { id: 'rename', label: 'Rename', icon: Pencil, color: 'text-purple', description: 'Rename files with schema' },
]

const STAGGER = {
  initial: {},
  animate: { transition: { staggerChildren: 0.05 } },
}
const STAGGER_ITEM = {
  initial: { opacity: 0, y: 15 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.3, ease: 'easeOut' as const } },
}

const STATUS_CONFIG: Record<Status, { bg: string; border: string; text: string; icon: React.ComponentType<{ size?: number; className?: string }> }> = {
  completed: { bg: 'bg-green-dim', border: 'border-green', text: 'text-green', icon: CheckCircle2 },
  waiting_review: { bg: 'bg-gold-dim', border: 'border-gold', text: 'text-gold', icon: Clock },
  failed: { bg: 'bg-red-dim', border: 'border-red', text: 'text-red', icon: XCircle },
  pending: { bg: 'bg-gold-dim', border: 'border-gold', text: 'text-gold', icon: Clock },
}

/* ------------------------------------------------------------------ */
/*  Mock Data                                                          */
/* ------------------------------------------------------------------ */

const MOCK_HISTORY: HistoryEntry[] = [
  { id: '1', timestamp: '2024-12-18T09:14:00', actionType: 'move', description: 'Move reports to /Archive/2024-12/', target: '/Users/operator/Documents/reports/*.pdf', status: 'completed', via: 'Review Gate', duration: '2.3s', result: 'Moved 12 files (45.2 MB)' },
  { id: '2', timestamp: '2024-12-18T08:52:00', actionType: 'write', description: 'Create project README', target: '/Users/operator/Projects/alpha/README.md', status: 'completed', via: 'Direct', duration: '0.1s' },
  { id: '3', timestamp: '2024-12-18T08:30:00', actionType: 'delete', description: 'Clean temp files', target: '/Users/operator/Downloads/temp/*', status: 'waiting_review', via: 'Review Gate' },
  { id: '4', timestamp: '2024-12-17T16:45:00', actionType: 'copy', description: 'Backup photos', target: '/Users/operator/Photos → /Backup/Photos', status: 'completed', via: 'Auto', duration: '45.2s', result: 'Copied 1,234 files (3.1 GB)' },
  { id: '5', timestamp: '2024-12-17T14:22:00', actionType: 'rename', description: 'Batch rename invoices', target: '/Users/operator/Documents/Invoices/*.pdf', status: 'failed', via: 'Direct', duration: '1.2s', error: 'Permission denied on 2 files' },
  { id: '6', timestamp: '2024-12-17T11:00:00', actionType: 'archive', description: 'Archive old projects', target: '/Users/operator/Projects/2023/*', status: 'completed', via: 'Review Gate', duration: '12.8s', result: 'Archived 8 folders (1.2 GB)' },
]

const MOCK_TERMINAL_HISTORY: TerminalLine[] = [
  { id: 't1', type: 'prompt', text: 'ls -la /Users/operator/Documents', timestamp: '09:14:32', exitCode: 0 },
  { id: 't2', type: 'output', text: 'total 248\ndrwxr-xr-x  12 operator  staff   384 Dec 18 09:14 .\ndrwxr-xr-x   5 operator  staff   160 Dec 15 14:22 ..\n-rw-r--r--   1 operator  staff  2.4M Dec 10 16:33 report.pdf\n-rw-r--r--   1 operator  staff  128K Dec 11 09:22 notes.md', timestamp: '09:14:32' },
]

/* ------------------------------------------------------------------ */
/*  Sub-Components                                                     */
/* ------------------------------------------------------------------ */

function Switch({ checked, onChange, label, description }: { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string }) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex-1">
        <div className="text-sm font-medium text-text-primary">{label}</div>
        {description && <div className="text-xs text-text-faint mt-0.5">{description}</div>}
      </div>
      <button
        onClick={() => onChange(!checked)}
        className={cn(
          'relative w-11 h-6 rounded-full transition-colors duration-200 shrink-0',
          checked ? 'bg-gold' : 'bg-bg-elevated border border-border-default'
        )}
      >
        <span
          className={cn(
            'absolute top-1 w-4 h-4 rounded-full bg-white transition-transform duration-200',
            checked ? 'left-6' : 'left-1'
          )}
        />
      </button>
    </div>
  )
}

function FormInput({ label, value, onChange, placeholder, type = 'text' }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; type?: string }) {
  return (
    <div>
      <label className="block text-xs font-medium text-text-muted mb-1.5 font-mono tracking-wide">{label}</label>
      <div className="relative">
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full bg-bg-sunken border border-border-default rounded-lg px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-faint focus:border-cyan focus:ring-2 focus:ring-cyan-dim transition-all outline-none"
        />
      </div>
    </div>
  )
}

function FormTextarea({ label, value, onChange, placeholder, rows = 4 }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; rows?: number }) {
  return (
    <div>
      <label className="block text-xs font-medium text-text-muted mb-1.5 font-mono tracking-wide">{label}</label>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={rows}
        className="w-full bg-bg-sunken border border-border-default rounded-lg px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-faint focus:border-cyan focus:ring-2 focus:ring-cyan-dim transition-all outline-none resize-vertical font-mono"
      />
    </div>
  )
}

function SelectDropdown({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: string[] }) {
  return (
    <div>
      <label className="block text-xs font-medium text-text-muted mb-1.5 font-mono tracking-wide">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-bg-sunken border border-border-default rounded-lg px-3.5 py-2.5 text-sm text-text-primary focus:border-cyan focus:ring-2 focus:ring-cyan-dim transition-all outline-none appearance-none cursor-pointer"
      >
        {options.map((o) => (
          <option key={o} value={o}>{o}</option>
        ))}
      </select>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Action Forms                                                       */
/* ------------------------------------------------------------------ */

function WriteForm() {
  const [path, setPath] = useState('')
  const [content, setContent] = useState('')
  const [append, setAppend] = useState(false)
  const [createIfMissing, setCreateIfMissing] = useState(true)

  return (
    <div className="space-y-4">
      <FormInput label="FILE PATH" value={path} onChange={setPath} placeholder="/path/to/file.txt" />
      <FormTextarea label="CONTENT" value={content} onChange={setContent} placeholder="Enter file content..." rows={6} />
      <div className="flex flex-col gap-3 pt-2">
        <Switch checked={append} onChange={setAppend} label="Append mode" description="Add to existing content instead of overwriting" />
        <Switch checked={createIfMissing} onChange={setCreateIfMissing} label="Create if missing" description="Create parent directories if needed" />
      </div>
    </div>
  )
}

function MoveForm() {
  const [source, setSource] = useState('')
  const [dest, setDest] = useState('')
  const [overwrite, setOverwrite] = useState(false)
  const [createDest, setCreateDest] = useState(true)
  const [preserveTimestamps, setPreserveTimestamps] = useState(true)

  return (
    <div className="space-y-4">
      <FormInput label="SOURCE PATH" value={source} onChange={setSource} placeholder="/path/to/source" />
      <FormInput label="DESTINATION PATH" value={dest} onChange={setDest} placeholder="/path/to/destination" />
      <div className="flex flex-col gap-3 pt-2">
        <Switch checked={overwrite} onChange={setOverwrite} label="Overwrite if exists" />
        <Switch checked={createDest} onChange={setCreateDest} label="Create destination if missing" />
        <Switch checked={preserveTimestamps} onChange={setPreserveTimestamps} label="Preserve timestamps" />
      </div>
    </div>
  )
}

function CopyForm() {
  const [source, setSource] = useState('')
  const [dest, setDest] = useState('')
  const [recursive, setRecursive] = useState(true)
  const [verifyChecksum, setVerifyChecksum] = useState(false)

  return (
    <div className="space-y-4">
      <FormInput label="SOURCE PATH" value={source} onChange={setSource} placeholder="/path/to/source" />
      <FormInput label="DESTINATION PATH" value={dest} onChange={setDest} placeholder="/path/to/destination" />
      <div className="flex flex-col gap-3 pt-2">
        <Switch checked={recursive} onChange={setRecursive} label="Copy recursively" description="Include subdirectories and their contents" />
        <Switch checked={verifyChecksum} onChange={setVerifyChecksum} label="Verify checksum after copy" description="Compare hash to ensure integrity" />
      </div>
    </div>
  )
}

function ArchiveForm() {
  const [source, setSource] = useState('')
  const [location, setLocation] = useState('/Archive/2024-12/')
  const [format, setFormat] = useState('zip')
  const [deleteSource, setDeleteSource] = useState(false)
  const [addTimestamp, setAddTimestamp] = useState(true)

  return (
    <div className="space-y-4">
      <FormInput label="SOURCE PATH" value={source} onChange={setSource} placeholder="/path/to/files" />
      <FormInput label="ARCHIVE LOCATION" value={location} onChange={setLocation} placeholder="/Archive/YYYY-MM/" />
      <SelectDropdown label="FORMAT" value={format} onChange={setFormat} options={['zip', 'tar.gz', '7z', 'folder-move']} />
      <div className="flex flex-col gap-3 pt-2">
        <Switch checked={deleteSource} onChange={setDeleteSource} label="Delete source after archive" description="Remove original files once archived" />
        <Switch checked={addTimestamp} onChange={setAddTimestamp} label="Add timestamp to archive name" />
      </div>
    </div>
  )
}

function DeleteForm() {
  const [target, setTarget] = useState('')
  const [moveToTrash, setMoveToTrash] = useState(true)
  const [confirmList, setConfirmList] = useState(true)
  const [createBackup, setCreateBackup] = useState(false)

  return (
    <div className="space-y-4">
      <FormInput label="TARGET PATH" value={target} onChange={setTarget} placeholder="/path/to/files" />
      <div className="bg-red-dim border border-red rounded-lg p-4 flex gap-3 items-start">
        <AlertTriangle size={20} className="text-red shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-medium text-red">Destructive Action Warning</p>
          <p className="text-xs text-red/80 mt-1">This action cannot be undone without a backup. The files will be permanently removed from your system.</p>
        </div>
      </div>
      <div className="flex flex-col gap-3 pt-2">
        <Switch checked={moveToTrash} onChange={setMoveToTrash} label="Move to trash instead of permanent delete" description="Files can be recovered from trash" />
        <Switch checked={confirmList} onChange={setConfirmList} label="Confirm file list before deleting" description="Show affected files for verification" />
        <Switch checked={createBackup} onChange={setCreateBackup} label="Create backup before delete" description="Save a copy to /Backup before removing" />
      </div>
    </div>
  )
}

const RENAME_SCHEMAS = [
  { id: 'descriptive', label: 'Descriptive', example: 'Vacation_Photo_Summer_2024.jpg' },
  { id: 'date_prefix', label: 'Date Prefix', example: '2024-12-18_Invoice_Acme.pdf' },
  { id: 'compact', label: 'Compact', example: 'VAC-SUM24-001.jpg' },
  { id: 'original', label: 'Keep Original', example: 'IMG_20241218_143022.jpg' },
]

function RenameForm() {
  const [source, setSource] = useState('')
  const [selectedSchema, setSelectedSchema] = useState('descriptive')

  return (
    <div className="space-y-4">
      <FormInput label="SOURCE PATH" value={source} onChange={setSource} placeholder="/path/to/file-or-folder" />
      <div>
        <label className="block text-xs font-medium text-text-muted mb-3 font-mono tracking-wide">RENAME STUDIO — SELECT SCHEMA</label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {RENAME_SCHEMAS.map((schema) => (
            <button
              key={schema.id}
              onClick={() => setSelectedSchema(schema.id)}
              className={cn(
                'text-left p-4 rounded-xl border transition-all duration-200',
                selectedSchema === schema.id
                  ? 'border-purple bg-purple-dim'
                  : 'border-border-default bg-bg-panel hover:border-border-hover'
              )}
            >
              <div className="flex items-center gap-2 mb-2">
                <div className={cn('w-4 h-4 rounded-full border-2 flex items-center justify-center', selectedSchema === schema.id ? 'border-purple' : 'border-text-faint')}>
                  {selectedSchema === schema.id && <div className="w-2 h-2 rounded-full bg-purple" />}
                </div>
                <span className="text-sm font-medium text-text-primary">{schema.label}</span>
              </div>
              <p className="text-xs text-text-muted font-mono truncate">{schema.example}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Preview Modal                                                      */
/* ------------------------------------------------------------------ */

function PreviewModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null

  const previewFiles = [
    { before: '/Downloads/report_dec.pdf', after: '/Documents/Reports/2024-12_report.pdf', size: '2.4 MB' },
    { before: '/Downloads/notes.txt', after: '/Documents/Notes/general_notes.txt', size: '128 KB' },
    { before: '/Downloads/image_vacation.jpg', after: '/Photos/2024/vacation_image.jpg', size: '4.1 MB' },
    { before: '/Downloads/backup_old.zip', after: '/Archive/2024-12/backup_old.zip', size: '156 MB' },
  ]

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] flex items-center justify-center p-4"
        style={{ background: 'var(--bg-overlay)', backdropFilter: 'blur(4px)' }}
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ duration: 0.3 }}
          className="bg-bg-panel border border-border-default rounded-xl w-full max-w-[800px] max-h-[80vh] overflow-hidden flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-border-default shrink-0">
            <div className="flex items-center gap-3">
              <Eye size={20} className="text-cyan" />
              <h2 className="font-heading text-xl font-semibold text-text-primary">Action Preview</h2>
            </div>
            <button onClick={onClose} className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-bg-elevated transition-colors">
              <X size={18} />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6">
            <p className="text-sm text-text-muted mb-4">This action will affect <strong className="text-text-primary">4 files</strong> (<strong className="text-text-primary">162.6 MB</strong> total)</p>

            {/* Trust banner */}
            <div className="bg-gold-dim border border-gold rounded-lg p-3 flex items-center gap-3 mb-6">
              <ShieldCheck size={18} className="text-gold shrink-0" />
              <p className="text-sm text-gold">You usually confirm previews before executing (94% of the time).</p>
            </div>

            {/* File list */}
            <div className="space-y-2">
              <div className="grid grid-cols-[1fr_auto_1fr_auto] gap-2 px-3 py-2 text-xs font-mono text-text-faint uppercase tracking-wider">
                <span>Before</span>
                <span></span>
                <span>After</span>
                <span className="text-right">Size</span>
              </div>
              {previewFiles.map((f, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="grid grid-cols-[1fr_auto_1fr_auto] gap-2 items-center bg-bg-sunken rounded-lg px-3 py-2.5 border border-border-subtle"
                >
                  <span className="text-sm text-text-primary font-mono truncate">{f.before}</span>
                  <ArrowRightLeft size={14} className="text-text-faint shrink-0" />
                  <span className="text-sm text-green font-mono truncate">{f.after}</span>
                  <span className="text-xs text-text-faint font-mono text-right">{f.size}</span>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-border-default shrink-0">
            <button onClick={onClose} className="px-4 py-2 rounded-lg bg-bg-elevated border border-border-default text-sm text-text-primary hover:border-border-hover transition-colors">
              Back to Edit
            </button>
            <button onClick={onClose} className="px-4 py-2 rounded-lg bg-gold text-text-inverse text-sm font-medium hover:brightness-110 transition-all">
              Submit for Review
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}


/* ------------------------------------------------------------------ */
/*  Terminal Tab                                                       */
/* ------------------------------------------------------------------ */

function TerminalTab() {
  const [lines, setLines] = useState<TerminalLine[]>(MOCK_TERMINAL_HISTORY)
  const [input, setInput] = useState('')
  const [showTimestamps, setShowTimestamps] = useState(false)
  const [autoScroll, setAutoScroll] = useState(true)
  const [historyOpen, setHistoryOpen] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  const commandHistory = ['ls -la /Users/operator/Documents', 'find . -name "*.pdf" -type f', 'du -sh /Users/operator/Downloads', 'cat /etc/hosts', 'mkdir -p /Users/operator/Projects/new']

  const executeCommand = useCallback(() => {
    if (!input.trim()) return
    const now = new Date()
    const ts = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`
    const newPrompt: TerminalLine = { id: `t${Date.now()}`, type: 'prompt', text: input, timestamp: ts, exitCode: 0 }
    let output: TerminalLine

    if (input.startsWith('ls')) {
      output = { id: `t${Date.now()}-o`, type: 'output', text: 'drwxr-xr-x  12 operator  staff   384 Dec 18 09:14 .\ndrwxr-xr-x   5 operator  staff   160 Dec 15 14:22 ..\n-rw-r--r--   1 operator  staff  2.4M Dec 10 16:33 report.pdf\n-rw-r--r--   1 operator  staff  128K Dec 11 09:22 notes.md\ndrwxr-xr-x   3 operator  staff    96 Dec 12 11:00 Projects', timestamp: ts }
    } else if (input.startsWith('cat')) {
      output = { id: `t${Date.now()}-o`, type: 'output', text: '# Project Notes\n\nThis is a sample output from the command terminal.\nThe File Intelligence Hub command line interface is ready.', timestamp: ts }
    } else if (input.startsWith('find')) {
      output = { id: `t${Date.now()}-o`, type: 'output', text: './Documents/report.pdf\n./Downloads/invoice.pdf\n./Archive/2023/summary.pdf\n\n3 matches found', timestamp: ts }
    } else if (input.includes('error') || input.includes('rm -rf /')) {
      output = { id: `t${Date.now()}-o`, type: 'error', text: `Error: Command blocked by safety policy.\nDestructive commands require explicit confirmation.\nUse the Review Gate for file deletion operations.`, timestamp: ts, exitCode: 1 }
    } else {
      output = { id: `t${Date.now()}-o`, type: 'output', text: `Command executed successfully.\nOutput for: ${input}\n\n[Mock output - this would execute in a real environment]`, timestamp: ts }
    }

    setLines((prev) => [...prev, newPrompt, output])
    setInput('')
    setHistoryOpen(false)
  }, [input])

  useEffect(() => {
    if (autoScroll && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [lines, autoScroll])

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }} className="space-y-3">
      {/* Terminal Panel */}
      <div className="bg-bg-sunken border border-border-default rounded-xl overflow-hidden">
        {/* Terminal header */}
        <div className="flex items-center justify-between px-4 py-2 border-b border-border-default bg-bg-panel">
          <div className="flex items-center gap-2">
            <Terminal size={16} className="text-gold" />
            <span className="text-xs font-mono text-text-muted">Command Terminal</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-full bg-red/60" />
            <div className="w-3 h-3 rounded-full bg-gold/60" />
            <div className="w-3 h-3 rounded-full bg-green/60" />
          </div>
        </div>

        {/* Output area */}
        <div ref={scrollRef} className="min-h-[400px] max-h-[500px] overflow-y-auto p-4 font-mono text-[13px] space-y-1">
          {lines.map((line) => (
            <div key={line.id}>
              {line.type === 'prompt' && (
                <div className="flex items-center gap-2">
                  {showTimestamps && <span className="text-text-faint text-[11px]">{line.timestamp}</span>}
                  <span className="text-gold select-none">$</span>
                  <span className="text-cyan">{line.text}</span>
                  {line.exitCode !== undefined && (
                    <span className={line.exitCode === 0 ? 'text-green text-[11px]' : 'text-red text-[11px]'}>
                      [{line.exitCode}]
                    </span>
                  )}
                </div>
              )}
              {line.type === 'output' && (
                <pre className="text-text-primary whitespace-pre-wrap pl-5">{line.text}</pre>
              )}
              {line.type === 'error' && (
                <pre className="text-red whitespace-pre-wrap pl-5">{line.text}</pre>
              )}
            </div>
          ))}
          {/* Blinking cursor */}
          <div className="flex items-center gap-2">
            {showTimestamps && <span className="text-text-faint text-[11px]">{new Date().toLocaleTimeString('en-US', { hour12: false })}</span>}
            <span className="text-gold select-none">$</span>
            <span className="w-2 h-4 bg-gold animate-caret-blink" />
          </div>
        </div>

        {/* Input area */}
        <div className="border-t border-border-default px-4 py-3 flex items-center gap-3">
          <span className="text-gold font-mono text-sm select-none">$</span>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') executeCommand() }}
            placeholder="Type a command..."
            className="flex-1 bg-transparent text-text-primary font-mono text-sm placeholder:text-text-faint outline-none"
          />
          <button
            onClick={executeCommand}
            disabled={!input.trim()}
            className="p-2 rounded-lg text-gold hover:bg-gold-dim disabled:text-text-faint disabled:hover:bg-transparent transition-colors"
          >
            <Send size={16} />
          </button>
        </div>
      </div>

      {/* Controls bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button onClick={executeCommand} className="px-4 py-2 rounded-lg bg-gold text-text-inverse text-sm font-medium hover:brightness-110 transition-all flex items-center gap-2">
            <Play size={14} /> Execute
          </button>
          <button onClick={() => setLines([])} className="px-3 py-2 rounded-lg text-text-muted hover:text-text-primary hover:bg-bg-elevated text-sm transition-colors flex items-center gap-2">
            <RotateCcw size={14} /> Clear
          </button>
          <div className="relative">
            <button onClick={() => setHistoryOpen(!historyOpen)} className="px-3 py-2 rounded-lg text-text-muted hover:text-text-primary hover:bg-bg-elevated text-sm transition-colors flex items-center gap-1">
              History <ChevronDown size={14} className={historyOpen ? 'rotate-180' : ''} />
            </button>
            <AnimatePresence>
              {historyOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  className="absolute bottom-full mb-2 left-0 bg-bg-panel border border-border-default rounded-lg shadow-xl overflow-hidden z-10 w-72"
                >
                  {commandHistory.map((cmd, i) => (
                    <button
                      key={i}
                      onClick={() => { setInput(cmd); setHistoryOpen(false) }}
                      className="w-full text-left px-3 py-2 text-xs font-mono text-text-muted hover:bg-bg-elevated hover:text-text-primary transition-colors"
                    >
                      {cmd}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-xs text-text-faint font-mono">
            <FolderOpen size={14} />
            <span>/Users/operator</span>
          </div>
          <Switch checked={showTimestamps} onChange={setShowTimestamps} label="Timestamps" />
          <Switch checked={autoScroll} onChange={setAutoScroll} label="Auto-scroll" />
        </div>
      </div>
    </motion.div>
  )
}

/* ------------------------------------------------------------------ */
/*  History Tab                                                        */
/* ------------------------------------------------------------------ */

function HistoryTab() {
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [filter, setFilter] = useState<Status | 'all'>('all')

  const filtered = filter === 'all' ? MOCK_HISTORY : MOCK_HISTORY.filter((h) => h.status === filter)

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }} className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-heading text-lg font-semibold text-text-primary">Action History</h3>
          <p className="text-xs text-text-muted mt-1">
            <strong className="text-text-primary">{MOCK_HISTORY.length}</strong> actions today
            {' · '}<strong className="text-gold">{MOCK_HISTORY.filter((h) => h.via === 'Review Gate').length}</strong> through review
            {' · '}<strong className="text-red">{MOCK_HISTORY.filter((h) => h.status === 'failed').length}</strong> failed
          </p>
        </div>
        <div className="flex items-center gap-2">
          {(['all', 'completed', 'waiting_review', 'failed', 'pending'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border',
                filter === f
                  ? 'bg-gold-dim border-gold text-gold'
                  : 'bg-bg-panel border-border-default text-text-muted hover:border-border-hover'
              )}
            >
              {f === 'all' ? 'All' : f.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-bg-panel border border-border-default rounded-xl overflow-hidden">
        {/* Header row */}
        <div className="grid grid-cols-[140px_120px_1fr_110px_110px_80px] gap-2 px-4 py-3 border-b border-border-default bg-bg-sunken text-xs font-mono text-text-faint uppercase tracking-wider">
          <span>Time</span>
          <span>Action</span>
          <span>Target</span>
          <span>Status</span>
          <span>Via</span>
          <span className="text-right">Duration</span>
        </div>

        {/* Rows */}
        <div className="divide-y divide-border-subtle">
          {filtered.map((entry, i) => {
            const statusCfg = STATUS_CONFIG[entry.status]
            const StatusIcon = statusCfg.icon
            const isExpanded = expandedId === entry.id

            return (
              <motion.div
                key={entry.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: i * 0.03 }}
              >
                <button
                  onClick={() => setExpandedId(isExpanded ? null : entry.id)}
                  className="w-full grid grid-cols-[140px_120px_1fr_110px_110px_80px] gap-2 px-4 py-3 items-center hover:bg-bg-elevated transition-colors text-left"
                >
                  <span className="text-xs font-mono text-text-faint">{new Date(entry.timestamp).toLocaleTimeString('en-US', { hour12: false })}</span>
                  <div className="flex items-center gap-2">
                    <span className={cn('text-xs font-medium px-2 py-0.5 rounded border', statusCfg.bg, statusCfg.border, statusCfg.text)}>
                      {entry.actionType}
                    </span>
                  </div>
                  <span className="text-sm font-mono text-text-primary truncate pr-4">{entry.target}</span>
                  <div className="flex items-center gap-1.5">
                    <StatusIcon size={14} className={statusCfg.text} />
                    <span className={cn('text-xs capitalize', statusCfg.text)}>{entry.status.replace('_', ' ')}</span>
                  </div>
                  <span className={cn(
                    'text-xs',
                    entry.via === 'Direct' ? 'text-cyan' : entry.via === 'Review Gate' ? 'text-gold' : 'text-purple'
                  )}>{entry.via}</span>
                  <span className="text-xs font-mono text-text-faint text-right">{entry.duration ?? '-'}</span>
                </button>

                {/* Expanded detail */}
                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3 }}
                      className="overflow-hidden"
                    >
                      <div className="px-4 py-4 bg-bg-sunken border-t border-border-subtle space-y-2">
                        <p className="text-sm text-text-muted"><strong className="text-text-primary">Description:</strong> {entry.description}</p>
                        {entry.result && <p className="text-sm text-green">{entry.result}</p>}
                        {entry.error && <p className="text-sm text-red bg-red-dim p-2 rounded-lg">{entry.error}</p>}
                        {entry.via === 'Review Gate' && (
                          <div className="flex items-center gap-2 text-xs text-gold">
                            <ShieldCheck size={14} />
                            <span>This action was reviewed and approved through the Review Gate</span>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )
          })}
        </div>

        {filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12 text-text-muted">
            <History size={32} className="mb-3 text-text-faint" />
            <p className="text-sm">No actions found for this filter.</p>
          </div>
        )}
      </div>
    </motion.div>
  )
}

/* ------------------------------------------------------------------ */
/*  Main Operator Page                                                 */
/* ------------------------------------------------------------------ */

export default function Operator() {
  const [mainTab, setMainTab] = useState<MainTab>('actions')
  const [selectedAction, setSelectedAction] = useState<ActionType>('write')
  const [reviewRequired, setReviewRequired] = useState(true)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [reason, setReason] = useState('')

  const tabs: { id: MainTab; label: string; icon: React.ComponentType<{ size?: number; className?: string }> }[] = [
    { id: 'actions', label: 'File Actions', icon: FileCode },
    { id: 'terminal', label: 'Command Terminal', icon: Terminal },
    { id: 'history', label: 'Action History', icon: History },
  ]

  const actionForms: Record<ActionType, React.ReactNode> = {
    write: <WriteForm />,
    move: <MoveForm />,
    copy: <CopyForm />,
    archive: <ArchiveForm />,
    delete: <DeleteForm />,
    rename: <RenameForm />,
  }

  return (
    <div className="space-y-6">
      {/* Section 1: Page Header */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }} className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <Terminal size={28} className="text-green" />
            <h1 className="font-heading text-[32px] font-semibold text-text-primary tracking-tight">Operator</h1>
          </div>
          <p className="text-sm text-text-muted max-w-xl">
            Execute file actions and commands. All destructive operations can be routed through the Review Gate.
          </p>
        </div>

        {/* Trust Toggle */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.1 }}
          className={cn(
            'flex items-center gap-4 px-5 py-3.5 rounded-xl border shrink-0',
            reviewRequired ? 'bg-gold-dim border-gold' : 'bg-red-dim border-red'
          )}
        >
          {reviewRequired ? <Lock size={20} className="text-gold shrink-0" /> : <Unlock size={20} className="text-red shrink-0" />}
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <span className={cn('text-sm font-semibold', reviewRequired ? 'text-gold' : 'text-red')}>
                Review Gate {reviewRequired ? 'Required' : 'Bypassed'}
              </span>
            </div>
            <p className={cn('text-xs mt-0.5', reviewRequired ? 'text-gold/80' : 'text-red/80')}>
              {reviewRequired ? 'All actions will be reviewed before execution' : 'Actions execute immediately — use with caution'}
            </p>
          </div>
          <Switch checked={reviewRequired} onChange={setReviewRequired} label="" />
        </motion.div>
      </motion.div>

      {/* Trust warning banner */}
      <AnimatePresence>
        {!reviewRequired && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-red-dim border border-red rounded-xl p-4 flex items-center gap-3"
          >
            <AlertTriangle size={20} className="text-red shrink-0" />
            <p className="text-sm text-red font-medium">Direct execution bypasses the Review Gate. Use with caution — destructive actions cannot be undone.</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Section 2: Tabs */}
      <div className="bg-bg-panel border border-border-default rounded-xl overflow-hidden">
        <div className="flex border-b border-border-default">
          {tabs.map((tab) => {
            const Icon = tab.icon
            const isActive = mainTab === tab.id
            return (
              <button
                key={tab.id}
                onClick={() => setMainTab(tab.id)}
                className={cn(
                  'flex items-center gap-2 px-5 py-3.5 text-sm font-medium transition-all relative',
                  isActive ? 'text-text-primary' : 'text-text-muted hover:text-text-primary hover:bg-bg-elevated'
                )}
              >
                <Icon size={18} />
                <span className="hidden sm:inline">{tab.label}</span>
                {isActive && <motion.div layoutId="operator-tab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-gold" />}
              </button>
            )
          })}
        </div>

        <div className="p-6">
          <AnimatePresence mode="wait">
            {mainTab === 'actions' && (
              <motion.div
                key="actions"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="space-y-6"
              >
                {/* Action Type Selector */}
                <motion.div variants={STAGGER} initial="initial" animate="animate" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  {ACTION_DEFS.map((action) => {
                    const Icon = action.icon
                    const isSelected = selectedAction === action.id
                    return (
                      <motion.button
                        key={action.id}
                        variants={STAGGER_ITEM}
                        onClick={() => setSelectedAction(action.id)}
                        className={cn(
                          'flex flex-col items-center gap-2 p-4 rounded-xl border transition-all duration-200 text-center',
                          isSelected
                            ? 'border-2 border-gold bg-gold-dim shadow-lg'
                            : 'border-border-default bg-bg-panel hover:border-border-hover hover:-translate-y-0.5 hover:shadow-md'
                        )}
                      >
                        <Icon size={32} className={action.color} />
                        <span className="text-sm font-semibold text-text-primary">{action.label}</span>
                        <span className="text-[11px] text-text-muted leading-tight">{action.description}</span>
                      </motion.button>
                    )
                  })}
                </motion.div>

                {/* Selected Action Form */}
                <AnimatePresence mode="wait">
                  <motion.div
                    key={selectedAction}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.3 }}
                    className="bg-bg-panel border border-border-default rounded-xl p-6 space-y-6"
                  >
                    {/* Form header */}
                    <div className="flex items-center gap-3 pb-4 border-b border-border-subtle">
                      {(() => {
                        const def = ACTION_DEFS.find((a) => a.id === selectedAction)!
                        const Icon = def.icon
                        return (
                          <>
                            <div className={cn('w-10 h-10 rounded-lg flex items-center justify-center', def.color.replace('text-', 'bg-').replace('red', 'red-dim').replace('blue', 'blue-dim').replace('cyan', 'cyan-dim').replace('purple', 'purple-dim').replace('gold', 'gold-dim').replace('muted', 'bg-elevated'))}>
                              <Icon size={20} className={def.color} />
                            </div>
                            <div>
                              <h3 className="font-heading text-lg font-semibold text-text-primary">{def.label} Action</h3>
                              <p className="text-xs text-text-muted">{def.description}</p>
                            </div>
                          </>
                        )
                      })()}
                    </div>

                    {/* Form fields */}
                    {actionForms[selectedAction]}

                    {/* Common elements */}
                    <div className="pt-4 border-t border-border-subtle space-y-4">
                      <Switch
                        checked={reviewRequired}
                        onChange={setReviewRequired}
                        label="Submit to Review Gate"
                        description={reviewRequired ? 'Action will be queued for review before execution' : 'Action will execute immediately'}
                      />
                      <FormTextarea
                        label="REASON / NOTE"
                        value={reason}
                        onChange={setReason}
                        placeholder="Why are you performing this action? (optional)"
                        rows={2}
                      />
                    </div>

                    {/* Submit bar */}
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.2 }}
                      className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-border-subtle"
                    >
                      <p className="text-sm text-text-muted">This will affect <strong className="text-text-primary">4 files</strong> (<strong className="text-text-primary">162.6 MB</strong>)</p>
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => setPreviewOpen(true)}
                          className="px-4 py-2.5 rounded-lg bg-bg-elevated border border-border-default text-sm text-text-primary hover:border-border-hover transition-colors flex items-center gap-2"
                        >
                          <Eye size={16} /> Preview Changes
                        </button>
                        <button
                          className={cn(
                            'px-5 py-2.5 rounded-lg text-sm font-medium transition-all flex items-center gap-2',
                            selectedAction === 'delete'
                              ? 'bg-red text-white hover:brightness-110'
                              : 'bg-gold text-text-inverse hover:brightness-110'
                          )}
                        >
                          <Zap size={16} />
                          {reviewRequired ? 'Submit for Review' : 'Execute Now'}
                        </button>
                      </div>
                    </motion.div>
                  </motion.div>
                </AnimatePresence>
              </motion.div>
            )}

            {mainTab === 'terminal' && <TerminalTab key="terminal" />}
            {mainTab === 'history' && <HistoryTab key="history" />}
          </AnimatePresence>
        </div>
      </div>

      {/* Preview Modal */}
      <PreviewModal open={previewOpen} onClose={() => setPreviewOpen(false)} />
    </div>
  )
}
