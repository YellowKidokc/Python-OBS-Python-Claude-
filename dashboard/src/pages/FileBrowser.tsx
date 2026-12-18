import { useState, useEffect, useCallback, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  FolderOpen,
  Search,
  List,
  LayoutGrid,
  Pencil,
  RefreshCw,
  Eye,
  MoreHorizontal,
  X,
  Copy,
  Archive,
  Trash2,
  ArrowRightLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  FileText,
  Image,
  FileArchive,
  FileCode,
  FileSpreadsheet,
  FileVideo,
  File,
  Sparkles,
  Hash,
  CheckSquare,
  Square,
  Clock,
  Calendar,
  HardDrive,
} from 'lucide-react'
import type { FileItem, FileTier, RenameSchema } from '@/data/fileBrowserMock'
import {
  mockFiles,
  tierColors,
  tierLabels,
  extensionColors,
  knownExtensions,
  mockRenameSchemas,
  trustComparison,
} from '@/data/fileBrowserMock'

/* ------------------------------------------------------------------ */
/*  Helpers                                                           */
/* ------------------------------------------------------------------ */

function getFileIcon(ext: string) {
  switch (ext) {
    case 'pdf':
      return FileText
    case 'jpg':
    case 'jpeg':
    case 'png':
      return Image
    case 'zip':
      return FileArchive
    case 'py':
    case 'js':
    case 'ts':
    case 'sh':
      return FileCode
    case 'xlsx':
      return FileSpreadsheet
    case 'mp4':
      return FileVideo
    default:
      return File
  }
}

function extensionMatchesFilter(ext: string, filter: string): boolean {
  if (filter === 'All') return true
  if (filter === '.doc/.docx') return ext === 'doc' || ext === 'docx'
  if (filter === '.jpg/.png') return ext === 'jpg' || ext === 'jpeg' || ext === 'png'
  if (filter === 'Other')
    return !['pdf', 'doc', 'docx', 'jpg', 'jpeg', 'png', 'zip', 'txt', 'json', 'py', 'js', 'xlsx', 'md', 'sh'].includes(ext)
  return ext === filter.slice(1)
}

function tierMatchesFilter(tier: FileTier, filter: string): boolean {
  if (filter === 'All') return true
  return tier === filter
}

function dateMatchesFilter(modified: string, filter: string): boolean {
  if (filter === 'All') return true
  const modDate = new Date(modified)
  const now = new Date()
  const diffDays = (now.getTime() - modDate.getTime()) / (1000 * 60 * 60 * 24)
  switch (filter) {
    case 'Today':
      return diffDays < 1
    case 'This Week':
      return diffDays < 7
    case 'This Month':
      return diffDays < 30
    case 'Older':
      return diffDays >= 30
    default:
      return true
  }
}

/* ------------------------------------------------------------------ */
/*  Rename Studio — diff highlighter                                  */
/* ------------------------------------------------------------------ */

function highlightDiff(original: string, renamed: string): React.ReactNode[] {
  const parts: React.ReactNode[] = []
  const maxLen = Math.max(original.length, renamed.length)
  let i = 0
  while (i < maxLen) {
    if (i < original.length && i < renamed.length && original[i] === renamed[i]) {
      let j = i
      while (j < maxLen && j < original.length && j < renamed.length && original[j] === renamed[j]) {
        j++
      }
      parts.push(
        <span key={`same-${i}`} className="text-text-primary">
          {renamed.slice(i, j)}
        </span>
      )
      i = j
    } else {
      let j = i
      while (j < maxLen && (j >= original.length || j >= renamed.length || original[j] !== renamed[j])) {
        j++
      }
      parts.push(
        <span key={`diff-${i}`} className="bg-gold-dim text-gold rounded px-0.5">
          {renamed.slice(i, j) || '_'}
        </span>
      )
      i = j
    }
  }
  return parts
}

/* ------------------------------------------------------------------ */
/*  Sub-components                                                    */
/* ------------------------------------------------------------------ */

function TierBadge({ tier }: { tier: FileTier }) {
  const c = tierColors[tier]
  return (
    <span
      className="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-mono font-medium border"
      style={{ background: c.bg, borderColor: c.border, color: c.text }}
    >
      {tier}
    </span>
  )
}

function ExtensionIcon({ ext, size = 16 }: { ext: string; size?: number }) {
  const Icon = getFileIcon(ext)
  const color = extensionColors[ext] || '#9aa3b5'
  return <Icon size={size} style={{ color }} />
}

/* ------------------------------------------------------------------ */
/*  Main Page Component                                               */
/* ------------------------------------------------------------------ */

export default function FileBrowser() {
  /* -- state -- */
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [extFilter, setExtFilter] = useState('All')
  const [tierFilter, setTierFilter] = useState('All')
  const [sizeMin, setSizeMin] = useState('')
  const [sizeMax, setSizeMax] = useState('')
  const [dateFilter, setDateFilter] = useState('All')
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list')
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [detailFile, setDetailFile] = useState<FileItem | null>(null)
  const [showRenameStudio, setShowRenameStudio] = useState(false)
  const [renameTarget, setRenameTarget] = useState<FileItem | null>(null)
  const [selectedSchema, setSelectedSchema] = useState<string>('clean_title')
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(10)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [extDropdownOpen, setExtDropdownOpen] = useState(false)
  const [tierDropdownOpen, setTierDropdownOpen] = useState(false)
  const [dateDropdownOpen, setDateDropdownOpen] = useState(false)

  /* -- debounce search -- */
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 300)
    return () => clearTimeout(t)
  }, [search])

  /* -- filtered files -- */
  const filtered = useMemo(() => {
    return mockFiles.filter((f) => {
      if (debouncedSearch && !f.name.toLowerCase().includes(debouncedSearch.toLowerCase()) && !f.path.toLowerCase().includes(debouncedSearch.toLowerCase())) {
        return false
      }
      if (!extensionMatchesFilter(f.extension, extFilter)) return false
      if (!tierMatchesFilter(f.tier, tierFilter)) return false
      if (!dateMatchesFilter(f.modified, dateFilter)) return false
      if (sizeMin && f.size < parseFloat(sizeMin)) return false
      if (sizeMax && f.size > parseFloat(sizeMax)) return false
      return true
    })
  }, [debouncedSearch, extFilter, tierFilter, dateFilter, sizeMin, sizeMax])

  const totalPages = Math.ceil(filtered.length / itemsPerPage)
  const paginated = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage
    return filtered.slice(start, start + itemsPerPage)
  }, [filtered, currentPage, itemsPerPage])

  /* -- selection handlers -- */
  const toggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  const selectAll = useCallback(() => {
    if (selectedIds.size === paginated.length) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(paginated.map((f) => f.id)))
    }
  }, [paginated, selectedIds.size])

  const clearSelection = useCallback(() => setSelectedIds(new Set()), [])

  /* -- detail drawer -- */
  const openDetail = useCallback((file: FileItem) => setDetailFile(file), [])
  const closeDetail = useCallback(() => setDetailFile(null), [])

  /* -- rename studio -- */
  const openRenameStudio = useCallback(
    (file?: FileItem) => {
      setRenameTarget(file || null)
      setShowRenameStudio(true)
    },
    []
  )

  const closeRenameStudio = useCallback(() => {
    setShowRenameStudio(false)
    setRenameTarget(null)
  }, [])

  /* -- refresh -- */
  const handleRefresh = useCallback(() => {
    setIsRefreshing(true)
    setTimeout(() => setIsRefreshing(false), 800)
  }, [])

  /* -- pagination reset on filter change -- */
  useEffect(() => {
    setCurrentPage(1)
  }, [debouncedSearch, extFilter, tierFilter, dateFilter, sizeMin, sizeMax, itemsPerPage])

  /* -- keyboard shortcuts -- */
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeDetail()
        closeRenameStudio()
        clearSelection()
      }
      if (e.key === '/' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault()
        document.getElementById('file-search')?.focus()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [closeDetail, closeRenameStudio, clearSelection])

  const selectedFiles = useMemo(
    () => mockFiles.filter((f) => selectedIds.has(f.id)),
    [selectedIds]
  )

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className="space-y-6"
    >
      {/* ============ SECTION 1: Page Header ============ */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
        <div className="flex items-center gap-3 mb-2">
          <FolderOpen size={28} className="text-blue" />
          <h1 className="font-heading text-[32px] font-semibold text-text-primary tracking-[-0.015em]">
            File Browser
          </h1>
        </div>
        <p className="text-sm text-text-muted mb-3">
          Browse cached files from your desktop.{" "}
          <span className="text-text-primary font-medium">{mockFiles.length.toLocaleString()}</span>{" "}
          files indexed across{" "}
          <span className="text-text-primary font-medium">47</span> folders.
        </p>
        <div className="flex items-center gap-2">
          <motion.span
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-mono font-medium border bg-blue-dim border-blue text-blue"
          >
            {mockFiles.length.toLocaleString()} files
          </motion.span>
          <motion.span
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-mono font-medium border bg-cyan-dim border-cyan text-cyan"
          >
            47 folders
          </motion.span>
          <motion.span
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-mono font-medium border bg-transparent border-border-default text-text-faint"
          >
            Last scan: 12m ago
          </motion.span>
        </div>
        <div className="border-b border-border-default mt-4" />
      </motion.div>

      {/* ============ SECTION 2: Search & Filter Bar ============ */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="card-base p-3 flex flex-wrap items-center gap-3 sticky top-[72px] z-30"
      >
        {/* Search */}
        <div className="relative flex-1 min-w-[300px]">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-faint" />
          <input
            id="file-search"
            type="text"
            placeholder="Search by filename or path..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-bg-sunken border border-border-default rounded-lg py-2.5 pl-10 pr-4 text-sm text-text-primary placeholder:text-text-faint focus:border-cyan focus:ring-2 focus:ring-cyan-dim outline-none transition-all"
          />
          {debouncedSearch !== search && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-text-faint text-xs">...</span>}
        </div>

        {/* Extension filter */}
        <div className="relative">
          <button
            onClick={() => setExtDropdownOpen(!extDropdownOpen)}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-bg-elevated border border-border-default text-sm text-text-primary hover:border-border-hover transition-colors"
          >
            {extFilter === 'All' ? 'All Extensions' : extFilter}
            <ChevronRight
              size={14}
              className={`transition-transform ${extDropdownOpen ? 'rotate-90' : ''}`}
            />
          </button>
          <AnimatePresence>
            {extDropdownOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setExtDropdownOpen(false)} />
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="absolute top-full mt-1 right-0 w-48 bg-bg-panel border border-border-default rounded-lg shadow-lg z-50 py-1 max-h-64 overflow-y-auto"
                >
                  {knownExtensions.map((ext) => (
                    <button
                      key={ext}
                      onClick={() => {
                        setExtFilter(ext)
                        setExtDropdownOpen(false)
                      }}
                      className={`w-full text-left px-3 py-1.5 text-sm hover:bg-bg-elevated transition-colors flex items-center gap-2 ${
                        extFilter === ext ? 'text-gold' : 'text-text-muted'
                      }`}
                    >
                      {extFilter === ext && <Check size={12} />}
                      {ext}
                    </button>
                  ))}
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>

        {/* Tier filter */}
        <div className="relative">
          <button
            onClick={() => setTierDropdownOpen(!tierDropdownOpen)}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-bg-elevated border border-border-default text-sm text-text-primary hover:border-border-hover transition-colors"
          >
            {tierFilter === 'All' ? 'All Tiers' : tierFilter}
            <ChevronRight
              size={14}
              className={`transition-transform ${tierDropdownOpen ? 'rotate-90' : ''}`}
            />
          </button>
          <AnimatePresence>
            {tierDropdownOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setTierDropdownOpen(false)} />
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="absolute top-full mt-1 right-0 w-48 bg-bg-panel border border-border-default rounded-lg shadow-lg z-50 py-1"
                >
                  {['All', 'Tier 1', 'Tier 2', 'Tier 3', 'Tier 4'].map((t) => {
                    const tier = t as FileTier | 'All'
                    const color = tier !== 'All' ? tierColors[tier].text : '#9aa3b5'
                    return (
                      <button
                        key={t}
                        onClick={() => {
                          setTierFilter(t)
                          setTierDropdownOpen(false)
                        }}
                        className={`w-full text-left px-3 py-1.5 text-sm hover:bg-bg-elevated transition-colors flex items-center gap-2 ${
                          tierFilter === t ? 'text-gold' : 'text-text-muted'
                        }`}
                      >
                        {tierFilter === t && <Check size={12} />}
                        {tier !== 'All' && (
                          <span className="w-2 h-2 rounded-full" style={{ background: color }} />
                        )}
                        {t} {tier !== 'All' ? `(${tierLabels[tier]})` : ''}
                      </button>
                    )
                  })}
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>

        {/* Size range */}
        <div className="flex items-center gap-1.5 text-sm">
          <HardDrive size={14} className="text-text-faint" />
          <input
            type="number"
            placeholder="Min MB"
            value={sizeMin}
            onChange={(e) => setSizeMin(e.target.value)}
            className="w-20 bg-bg-sunken border border-border-default rounded-md py-1.5 px-2 text-xs text-text-primary placeholder:text-text-faint focus:border-cyan outline-none"
          />
          <span className="text-text-faint">-</span>
          <input
            type="number"
            placeholder="Max MB"
            value={sizeMax}
            onChange={(e) => setSizeMax(e.target.value)}
            className="w-20 bg-bg-sunken border border-border-default rounded-md py-1.5 px-2 text-xs text-text-primary placeholder:text-text-faint focus:border-cyan outline-none"
          />
          <span className="text-text-faint text-xs">MB</span>
        </div>

        {/* Date filter */}
        <div className="relative">
          <button
            onClick={() => setDateDropdownOpen(!dateDropdownOpen)}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-bg-elevated border border-border-default text-sm text-text-primary hover:border-border-hover transition-colors"
          >
            <Calendar size={14} />
            {dateFilter === 'All' ? 'All Dates' : dateFilter}
            <ChevronRight
              size={14}
              className={`transition-transform ${dateDropdownOpen ? 'rotate-90' : ''}`}
            />
          </button>
          <AnimatePresence>
            {dateDropdownOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setDateDropdownOpen(false)} />
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="absolute top-full mt-1 right-0 w-44 bg-bg-panel border border-border-default rounded-lg shadow-lg z-50 py-1"
                >
                  {['All', 'Today', 'This Week', 'This Month', 'Older'].map((d) => (
                    <button
                      key={d}
                      onClick={() => {
                        setDateFilter(d)
                        setDateDropdownOpen(false)
                      }}
                      className={`w-full text-left px-3 py-1.5 text-sm hover:bg-bg-elevated transition-colors flex items-center gap-2 ${
                        dateFilter === d ? 'text-gold' : 'text-text-muted'
                      }`}
                    >
                      {dateFilter === d && <Check size={12} />}
                      {d}
                    </button>
                  ))}
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>

        {/* View toggle */}
        <div className="flex items-center border border-border-default rounded-lg overflow-hidden ml-auto">
          <button
            onClick={() => setViewMode('list')}
            className={`p-2 transition-colors ${viewMode === 'list' ? 'bg-bg-elevated text-text-primary' : 'text-text-muted hover:text-text-primary'}`}
          >
            <List size={16} />
          </button>
          <button
            onClick={() => setViewMode('grid')}
            className={`p-2 transition-colors ${viewMode === 'grid' ? 'bg-bg-elevated text-text-primary' : 'text-text-muted hover:text-text-primary'}`}
          >
            <LayoutGrid size={16} />
          </button>
        </div>

        {/* Actions */}
        <button
          onClick={() => openRenameStudio()}
          className="flex items-center gap-2 px-3 py-2 rounded-lg border border-gold text-gold text-sm hover:bg-gold-dim transition-colors"
        >
          <Pencil size={14} />
          Rename Studio
        </button>
        <button
          onClick={handleRefresh}
          className="flex items-center gap-2 p-2 rounded-lg text-text-muted hover:text-text-primary hover:bg-bg-elevated transition-colors"
        >
          <RefreshCw size={16} className={isRefreshing ? 'animate-spin' : ''} />
        </button>
      </motion.div>

      {/* ============ SECTION 3: File Display Area ============ */}
      <AnimatePresence mode="wait">
        {isRefreshing ? (
          <motion.div key="refreshing" initial={{ opacity: 0 }} animate={{ opacity: 0.5 }} exit={{ opacity: 0 }}>
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-12 shimmer-skeleton rounded-lg" />
              ))}
            </div>
          </motion.div>
        ) : viewMode === 'list' ? (
          <motion.div key="list" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {/* List View Table */}
            <div className="card-base overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="bg-bg-sunken border-b border-border-default">
                    <th className="px-3 py-3 text-left w-10">
                      <button
                        onClick={selectAll}
                        className="text-text-faint hover:text-text-primary transition-colors"
                      >
                        {selectedIds.size === paginated.length && paginated.length > 0 ? (
                          <CheckSquare size={16} className="text-gold" />
                        ) : (
                          <Square size={16} />
                        )}
                      </button>
                    </th>
                    <th className="px-4 py-3 text-left text-[11px] font-mono font-medium text-text-faint uppercase tracking-wider">
                      Name
                    </th>
                    <th className="px-4 py-3 text-left text-[11px] font-mono font-medium text-text-faint uppercase tracking-wider w-[25%]">
                      Path
                    </th>
                    <th className="px-4 py-3 text-left text-[11px] font-mono font-medium text-text-faint uppercase tracking-wider w-[80px]">
                      Size
                    </th>
                    <th className="px-4 py-3 text-left text-[11px] font-mono font-medium text-text-faint uppercase tracking-wider w-[100px]">
                      Modified
                    </th>
                    <th className="px-4 py-3 text-left text-[11px] font-mono font-medium text-text-faint uppercase tracking-wider w-[80px]">
                      Tier
                    </th>
                    <th className="px-4 py-3 text-left text-[11px] font-mono font-medium text-text-faint uppercase tracking-wider w-[120px]">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <AnimatePresence>
                    {paginated.map((file, idx) => {
                      const isSelected = selectedIds.has(file.id)
                      return (
                        <motion.tr
                          key={file.id}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          transition={{ delay: idx * 0.03 }}
                          className={`border-b border-border-subtle transition-colors group ${
                            isSelected ? 'bg-gold-dim border-l-2 border-l-gold' : 'hover:bg-bg-elevated'
                          }`}
                        >
                          <td className="px-3 py-3">
                            <button
                              onClick={() => toggleSelect(file.id)}
                              className="text-text-faint hover:text-text-primary transition-colors"
                            >
                              {isSelected ? (
                                <CheckSquare size={16} className="text-gold" />
                              ) : (
                                <Square size={16} />
                              )}
                            </button>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2.5">
                              <ExtensionIcon ext={file.extension} />
                              <span className="text-sm text-text-primary font-medium truncate max-w-[280px]">
                                {file.name}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span className="font-mono text-xs text-text-faint truncate block max-w-[200px]">
                              {file.path}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-text-muted">
                            {file.size >= 1 ? `${file.size.toFixed(1)} MB` : `${(file.size * 1024).toFixed(0)} KB`}
                          </td>
                          <td className="px-4 py-3 text-[11px] font-mono text-text-faint">{file.modifiedRelative}</td>
                          <td className="px-4 py-3">
                            <TierBadge tier={file.tier} />
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button
                                onClick={() => openDetail(file)}
                                className="p-1.5 rounded-md text-text-muted hover:text-blue hover:bg-blue-dim transition-colors"
                                title="View details"
                              >
                                <Eye size={14} />
                              </button>
                              <button
                                onClick={() => openRenameStudio(file)}
                                className="p-1.5 rounded-md text-text-muted hover:text-gold hover:bg-gold-dim transition-colors"
                                title="Rename"
                              >
                                <Pencil size={14} />
                              </button>
                              <button className="p-1.5 rounded-md text-text-muted hover:text-text-primary hover:bg-bg-elevated transition-colors">
                                <MoreHorizontal size={14} />
                              </button>
                            </div>
                          </td>
                        </motion.tr>
                      )
                    })}
                  </AnimatePresence>
                </tbody>
              </table>

              {/* Empty state */}
              {paginated.length === 0 && (
                <div className="py-16 flex flex-col items-center gap-3 text-text-faint">
                  <Search size={32} />
                  <p className="text-sm">No files match your search. Try different terms.</p>
                </div>
              )}
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="grid"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4"
          >
            {paginated.map((file, idx) => {
              const isSelected = selectedIds.has(file.id)
              return (
                <motion.div
                  key={file.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ delay: idx * 0.04 }}
                  onClick={() => toggleSelect(file.id)}
                  className={`card-base p-4 cursor-pointer transition-all relative group ${
                    isSelected ? 'ring-2 ring-gold bg-gold-dim' : ''
                  }`}
                >
                  {/* Checkbox */}
                  <div className="absolute top-2 left-2 z-10">
                    {isSelected ? (
                      <CheckSquare size={16} className="text-gold" />
                    ) : (
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                        <Square size={16} className="text-text-faint" />
                      </div>
                    )}
                  </div>

                  {/* Actions overlay */}
                  <div className="absolute top-2 right-2 z-10 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        openDetail(file)
                      }}
                      className="p-1.5 rounded-md bg-bg-panel/80 text-text-muted hover:text-blue transition-colors"
                    >
                      <Eye size={12} />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        openRenameStudio(file)
                      }}
                      className="p-1.5 rounded-md bg-bg-panel/80 text-text-muted hover:text-gold transition-colors"
                    >
                      <Pencil size={12} />
                    </button>
                  </div>

                  <div className="flex flex-col items-center text-center gap-2 pt-4">
                    <ExtensionIcon ext={file.extension} size={40} />
                    <p className="text-sm text-text-primary font-medium truncate w-full">{file.name}</p>
                    <p className="font-mono text-[11px] text-text-faint truncate w-full">{file.path}</p>
                    <div className="flex items-center gap-2 text-[11px] font-mono text-text-muted">
                      <span>{file.size >= 1 ? `${file.size.toFixed(1)} MB` : `${(file.size * 1024).toFixed(0)} KB`}</span>
                      <span>·</span>
                      <span>{file.modifiedRelative}</span>
                    </div>
                    <TierBadge tier={file.tier} />
                  </div>
                </motion.div>
              )
            })}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Pagination */}
      <div className="flex items-center justify-between text-[11px] font-mono text-text-faint">
        <span>
          Showing {(currentPage - 1) * itemsPerPage + 1}-{Math.min(currentPage * itemsPerPage, filtered.length)} of{' '}
          {filtered.length}
        </span>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="p-1 rounded hover:bg-bg-elevated disabled:opacity-30 transition-colors"
          >
            <ChevronLeft size={14} />
          </button>
          {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
            let page: number
            if (totalPages <= 5) {
              page = i + 1
            } else if (currentPage <= 3) {
              page = i + 1
            } else if (currentPage >= totalPages - 2) {
              page = totalPages - 4 + i
            } else {
              page = currentPage - 2 + i
            }
            return (
              <button
                key={page}
                onClick={() => setCurrentPage(page)}
                className={`w-6 h-6 rounded flex items-center justify-center text-xs transition-colors ${
                  page === currentPage ? 'bg-gold text-text-inverse font-medium' : 'hover:bg-bg-elevated text-text-muted'
                }`}
              >
                {page}
              </button>
            )
          })}
          <button
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
            className="p-1 rounded hover:bg-bg-elevated disabled:opacity-30 transition-colors"
          >
            <ChevronRight size={14} />
          </button>
          <select
            value={itemsPerPage}
            onChange={(e) => setItemsPerPage(Number(e.target.value))}
            className="bg-bg-sunken border border-border-default rounded px-2 py-1 text-xs outline-none focus:border-cyan ml-2"
          >
            {[10, 25, 50].map((n) => (
              <option key={n} value={n}>
                {n}/page
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* ============ SECTION 4: File Detail Drawer ============ */}
      <AnimatePresence>
        {detailFile && (
          <>
            {/* Overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-bg-overlay backdrop-blur-sm z-40"
              onClick={closeDetail}
            />
            {/* Drawer */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] }}
              className="fixed top-0 right-0 h-full w-[400px] max-w-full bg-bg-panel border-l border-border-default z-50 overflow-y-auto shadow-2xl"
            >
              {/* Header */}
              <div className="flex items-start justify-between p-4 border-b border-border-default">
                <div className="flex-1 min-w-0 pr-2">
                  <h3 className="font-heading text-lg font-semibold text-text-primary truncate">
                    {detailFile.name}
                  </h3>
                  <span
                    className="inline-block mt-1 px-2 py-0.5 rounded text-[11px] font-mono font-medium border"
                    style={{
                      background: `${extensionColors[detailFile.extension] || '#9aa3b5'}22`,
                      borderColor: extensionColors[detailFile.extension] || '#9aa3b5',
                      color: extensionColors[detailFile.extension] || '#9aa3b5',
                    }}
                  >
                    .{detailFile.extension}
                  </span>
                </div>
                <button
                  onClick={closeDetail}
                  className="p-2 rounded-lg text-text-muted hover:text-text-primary hover:bg-bg-elevated transition-colors shrink-0"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Content */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.1, staggerChildren: 0.04 }}
                className="p-4 space-y-5"
              >
                {/* Preview */}
                <div className="flex justify-center py-4">
                  <ExtensionIcon ext={detailFile.extension} size={80} />
                </div>

                {/* Metadata */}
                <div className="space-y-3">
                  <h4 className="text-xs font-mono font-medium text-text-faint uppercase tracking-wider">Metadata</h4>
                  <div className="space-y-2">
                    <MetadataRow label="Full Path" value={detailFile.fullPath} mono copyable />
                    <MetadataRow label="Size" value={`${detailFile.size} MB (${detailFile.sizeBytes.toLocaleString()} bytes)`} />
                    <MetadataRow label="Created" value={new Date(detailFile.created).toLocaleString()} />
                    <MetadataRow label="Modified" value={new Date(detailFile.modified).toLocaleString()} />
                    <MetadataRow label="Accessed" value={new Date(detailFile.accessed).toLocaleString()} />
                    <MetadataRow label="Extension" value={`.${detailFile.extension}`} />
                    <MetadataRow label="MIME Type" value={detailFile.mimeType} />
                    <MetadataRow label="Checksum" value={detailFile.checksum} mono copyable />
                  </div>
                </div>

                {/* Intelligence */}
                {detailFile.intelligence && (
                  <div className="space-y-3">
                    <h4 className="text-xs font-mono font-medium text-purple uppercase tracking-wider flex items-center gap-1.5">
                      <Sparkles size={12} />
                      Intelligence
                    </h4>
                    <div className="bg-purple-dim border border-purple/30 rounded-lg p-3 space-y-2">
                      <p className="text-sm text-text-muted italic">{detailFile.intelligence.folderSummary}</p>
                      <div className="border-t border-purple/20 pt-2 space-y-1.5">
                        <div className="flex items-center gap-2 text-xs text-text-muted">
                          <Hash size={12} className="text-purple" />
                          <span>Similar files: {detailFile.intelligence.similarFiles}</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-text-muted">
                          <Clock size={12} className="text-purple" />
                          <span>{detailFile.intelligence.lastAction}</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-text-muted">
                          <Sparkles size={12} className="text-purple" />
                          <span>{detailFile.intelligence.pattern}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Tags */}
                <div className="space-y-2">
                  <h4 className="text-xs font-mono font-medium text-text-faint uppercase tracking-wider">Tags</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {detailFile.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 rounded-md text-[11px] font-mono font-medium border bg-cyan-dim border-cyan text-cyan"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Actions */}
                <div className="sticky bottom-0 pt-3 pb-2 border-t border-border-default bg-bg-panel space-y-2">
                  <button
                    onClick={() => {
                      closeDetail()
                      openRenameStudio(detailFile)
                    }}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-bg-elevated border border-border-default text-sm text-text-primary hover:border-border-hover transition-colors"
                  >
                    <Pencil size={14} />
                    Rename
                  </button>
                  <div className="grid grid-cols-3 gap-2">
                    <button className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-bg-elevated border border-border-default text-xs text-text-primary hover:border-border-hover transition-colors">
                      <ArrowRightLeft size={12} />
                      Move
                    </button>
                    <button className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-bg-elevated border border-border-default text-xs text-text-primary hover:border-border-hover transition-colors">
                      <Archive size={12} />
                      Archive
                    </button>
                    <button className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-red-dim border border-red text-xs text-red hover:bg-red hover:text-text-inverse transition-colors">
                      <Trash2 size={12} />
                      Delete
                    </button>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* ============ SECTION 5: Rename Studio Modal ============ */}
      <AnimatePresence>
        {showRenameStudio && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-bg-overlay backdrop-blur-sm z-50"
              onClick={closeRenameStudio}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.3 }}
              className="fixed inset-4 md:inset-8 lg:inset-12 bg-bg-panel border border-border-default rounded-xl z-50 overflow-hidden flex flex-col max-w-[1200px] mx-auto shadow-2xl"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between p-4 border-b border-border-default shrink-0">
                <div>
                  <h2 className="font-heading text-xl font-semibold text-text-primary flex items-center gap-2">
                    <Pencil size={20} className="text-gold" />
                    Rename Studio
                  </h2>
                  <p className="text-xs text-text-muted mt-0.5">
                    Preview all naming schemas before touching any files.
                  </p>
                </div>
                <button
                  onClick={closeRenameStudio}
                  className="p-2 rounded-lg text-text-muted hover:text-text-primary hover:bg-bg-elevated transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Schema Comparison Table */}
              <div className="flex-1 overflow-auto p-4">
                {renameTarget ? (
                  /* Single file rename */
                  <div className="space-y-4">
                    <div className="text-sm text-text-muted">
                      Renaming: <span className="text-text-primary font-medium">{renameTarget.name}</span>
                    </div>
                    {(() => {
                      const schema = mockRenameSchemas.find((s) => s.original === renameTarget.name) || mockRenameSchemas[0]
                      return <RenameSchemaRow schema={schema} selected={selectedSchema} onSelect={setSelectedSchema} />
                    })()}
                  </div>
                ) : selectedFiles.length > 0 ? (
                  /* Multi-file rename */
                  <div className="space-y-3">
                    <div className="text-sm text-text-muted">
                      Showing {Math.min(selectedFiles.length, 5)} of {selectedFiles.length} selected files
                    </div>
                    {selectedFiles.slice(0, 5).map((file) => {
                      const schema = mockRenameSchemas.find((s) => s.original === file.name) || {
                        ...mockRenameSchemas[0],
                        original: file.name,
                        clean_snake: file.name.toLowerCase().replace(/[^a-z0-9.]/g, '_').replace(/_+/g, '_'),
                        clean_title: file.name.replace(/[_-]/g, ' ').replace(/\.[^.]+$/, '').replace(/\b\w/g, (c) => c.toUpperCase()) + '.' + file.extension,
                      }
                      return <RenameSchemaRow key={file.id} schema={schema} selected={selectedSchema} onSelect={setSelectedSchema} />
                    })}
                    {selectedFiles.length > 5 && (
                      <div className="text-xs text-text-faint text-center py-2">
                        ...and {selectedFiles.length - 5} more files
                      </div>
                    )}
                  </div>
                ) : (
                  /* Demo mode - show all mock schemas */
                  <div className="space-y-3">
                    <div className="text-sm text-text-muted">Preview mode — select files to rename, or use these examples</div>
                    {mockRenameSchemas.map((schema, idx) => (
                      <motion.div
                        key={schema.original}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.04 }}
                      >
                        <RenameSchemaRow schema={schema} selected={selectedSchema} onSelect={setSelectedSchema} />
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>

              {/* Trust Comparison + Actions */}
              <div className="border-t border-border-default p-4 space-y-4 shrink-0 bg-bg-panel">
                {/* Trust banner */}
                <div className="bg-gold-dim border border-gold/40 rounded-lg p-3 flex items-start gap-2">
                  <AlertTriangle size={16} className="text-gold shrink-0 mt-0.5" />
                  <div className="text-xs space-y-1">
                    <p className="text-text-primary">
                      <span className="font-medium">Your usual:</span> {trustComparison.userPattern}
                    </p>
                    <p className="text-text-primary">
                      <span className="font-medium">System recommends:</span> {trustComparison.systemRecommendation}
                    </p>
                    <p className="text-text-muted italic">{trustComparison.difference}</p>
                  </div>
                </div>

                {/* Schema selector + buttons */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <span className="text-xs font-mono text-text-faint uppercase">Select Schema:</span>
                    {[
                      { key: 'clean_snake', label: 'clean_snake' },
                      { key: 'clean_title', label: 'clean_title' },
                      { key: 'date_project_slug', label: 'date_project_slug' },
                      { key: 'domain_date_type', label: 'domain_date_type' },
                    ].map((s) => (
                      <label key={s.key} className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="radio"
                          name="schema"
                          value={s.key}
                          checked={selectedSchema === s.key}
                          onChange={() => setSelectedSchema(s.key)}
                          className="accent-gold"
                        />
                        <span className={`text-xs ${selectedSchema === s.key ? 'text-gold' : 'text-text-muted'}`}>
                          {s.label}
                        </span>
                      </label>
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={closeRenameStudio}
                      className="px-4 py-2 rounded-lg text-sm text-text-muted hover:text-text-primary hover:bg-bg-elevated transition-colors"
                    >
                      Cancel
                    </button>
                    <button className="px-4 py-2 rounded-lg bg-bg-elevated border border-border-default text-sm text-text-primary hover:border-border-hover transition-colors flex items-center gap-2">
                      <Eye size={14} />
                      Preview
                    </button>
                    <button className="px-4 py-2 rounded-lg bg-gold text-text-inverse text-sm font-medium hover:brightness-110 transition-all flex items-center gap-2">
                      <Check size={14} />
                      Apply Selected
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* ============ SECTION 6: Bulk Actions Bar ============ */}
      <AnimatePresence>
        {selectedIds.size > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] }}
            className="fixed bottom-6 left-[260px] right-6 z-30"
          >
            <div className="bg-bg-elevated border border-border-default rounded-xl px-5 py-3 flex items-center gap-4 shadow-xl">
              <span className="text-sm text-text-primary font-medium">
                {selectedIds.size} file{selectedIds.size > 1 ? 's' : ''} selected
              </span>
              <div className="flex-1" />
              <button
                onClick={() => openRenameStudio()}
                className="flex items-center gap-2 px-3 py-2 rounded-lg bg-bg-elevated border border-border-default text-sm text-text-primary hover:border-border-hover transition-colors"
              >
                <Pencil size={14} />
                Rename
              </button>
              <button className="flex items-center gap-2 px-3 py-2 rounded-lg bg-bg-elevated border border-border-default text-sm text-text-primary hover:border-border-hover transition-colors">
                <ArrowRightLeft size={14} />
                Move
              </button>
              <button className="flex items-center gap-2 px-3 py-2 rounded-lg bg-bg-elevated border border-border-default text-sm text-text-primary hover:border-border-hover transition-colors">
                <Archive size={14} />
                Archive
              </button>
              <button className="flex items-center gap-2 px-3 py-2 rounded-lg bg-red-dim border border-red text-sm text-red hover:bg-red hover:text-text-inverse transition-colors">
                <Trash2 size={14} />
                Delete
              </button>
              <div className="w-px h-5 bg-border-default" />
              <button
                onClick={clearSelection}
                className="text-sm text-text-muted hover:text-text-primary transition-colors"
              >
                Clear
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

/* ------------------------------------------------------------------ */
/*  Metadata Row (for detail drawer)                                  */
/* ------------------------------------------------------------------ */

function MetadataRow({
  label,
  value,
  mono,
  copyable,
}: {
  label: string
  value: string
  mono?: boolean
  copyable?: boolean
}) {
  const [copied, setCopied] = useState(false)
  const handleCopy = () => {
    navigator.clipboard.writeText(value).catch(() => {})
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div className="flex items-start justify-between gap-3">
      <span className="text-xs text-text-faint shrink-0">{label}</span>
      <div className="flex items-center gap-1.5 min-w-0">
        <span className={`text-xs text-text-muted truncate max-w-[240px] ${mono ? 'font-mono' : ''}`}>
          {value}
        </span>
        {copyable && (
          <button
            onClick={handleCopy}
            className="text-text-faint hover:text-cyan transition-colors shrink-0"
          >
            {copied ? <Check size={12} className="text-green" /> : <Copy size={12} />}
          </button>
        )}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Rename Schema Row Component                                       */
/* ------------------------------------------------------------------ */

function RenameSchemaRow({
  schema,
  selected,
  onSelect,
}: {
  schema: RenameSchema
  selected: string
  onSelect: (s: string) => void
}) {
  return (
    <div className="card-base p-4 space-y-3">
      {/* Original name */}
      <div className="flex items-center gap-2 pb-2 border-b border-border-subtle">
        <span className="text-xs font-mono text-text-faint uppercase w-32 shrink-0">Original</span>
        <span className="font-mono text-sm text-text-primary">{schema.original}</span>
        {schema.collisionWarning && (
          <span className="ml-auto flex items-center gap-1 text-[11px] text-red bg-red-dim px-2 py-0.5 rounded border border-red">
            <AlertTriangle size={10} />
            {schema.collisionWarning}
          </span>
        )}
        <span className="ml-auto text-[11px] font-mono text-text-faint">
          {(schema.confidence * 100).toFixed(0)}% confidence
        </span>
      </div>

      {/* Schema columns */}
      <div className="grid grid-cols-4 gap-3">
        {/* clean_snake */}
        <button
          onClick={() => onSelect('clean_snake')}
          className={`text-left p-3 rounded-lg border transition-all ${
            selected === 'clean_snake'
              ? 'border-gold bg-gold-dim ring-1 ring-gold'
              : 'border-border-subtle hover:border-border-hover hover:bg-bg-elevated'
          }`}
        >
          <span className="text-[10px] font-mono text-text-faint uppercase block mb-1">clean_snake</span>
          <span className="font-mono text-xs text-text-primary break-all">
            {highlightDiff(schema.original, schema.clean_snake)}
          </span>
          <span className="text-[10px] font-mono text-text-faint block mt-1">
            {schema.clean_snake.length} chars
          </span>
        </button>

        {/* clean_title */}
        <button
          onClick={() => onSelect('clean_title')}
          className={`text-left p-3 rounded-lg border transition-all ${
            selected === 'clean_title'
              ? 'border-gold bg-gold-dim ring-1 ring-gold'
              : 'border-border-subtle hover:border-border-hover hover:bg-bg-elevated'
          }`}
        >
          <span className="text-[10px] font-mono text-text-faint uppercase block mb-1">clean_title</span>
          <span className="font-mono text-xs text-text-primary break-all">
            {highlightDiff(schema.original, schema.clean_title)}
          </span>
          <span className="text-[10px] font-mono text-text-faint block mt-1">
            {schema.clean_title.length} chars
          </span>
        </button>

        {/* date_project_slug */}
        <button
          onClick={() => onSelect('date_project_slug')}
          className={`text-left p-3 rounded-lg border transition-all ${
            selected === 'date_project_slug'
              ? 'border-gold bg-gold-dim ring-1 ring-gold'
              : 'border-border-subtle hover:border-border-hover hover:bg-bg-elevated'
          }`}
        >
          <span className="text-[10px] font-mono text-text-faint uppercase block mb-1">date_project_slug</span>
          <span className="font-mono text-xs text-text-primary break-all">
            {highlightDiff(schema.original, schema.date_project_slug)}
          </span>
          <span className="text-[10px] font-mono text-text-faint block mt-1">
            {schema.date_project_slug.length} chars
          </span>
        </button>

        {/* domain_date_type */}
        <button
          onClick={() => onSelect('domain_date_type')}
          className={`text-left p-3 rounded-lg border transition-all ${
            selected === 'domain_date_type'
              ? 'border-gold bg-gold-dim ring-1 ring-gold'
              : 'border-border-subtle hover:border-border-hover hover:bg-bg-elevated'
          }`}
        >
          <span className="text-[10px] font-mono text-text-faint uppercase block mb-1">domain_date_type</span>
          <span className="font-mono text-xs text-text-primary break-all">
            {highlightDiff(schema.original, schema.domain_date_type)}
          </span>
          <span className="text-[10px] font-mono text-text-faint block mt-1">
            {schema.domain_date_type.length} chars
          </span>
        </button>
      </div>
    </div>
  )
}
