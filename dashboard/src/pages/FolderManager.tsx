import { useState, useCallback, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  FolderTree,
  Folder,
  FolderOpen,
  ChevronRight,
  ChevronDown,
  Search,
  Inbox,
  FolderGit2,
  Briefcase,
  User,
  DollarSign,
  Scale,
  BookOpen,
  Image,
  Archive,
  Code,
  HardDrive,
  Lock,
  Plus,
  Download,
  Copy,
  Check,
  X,
  Pencil,
  Eye,
  BarChart3,
  Clock,
  Sparkles,
  AlertTriangle,
  CheckCircle,
  Hash,
  RotateCcw,
  Target,
} from 'lucide-react'
import type { FolderNode, FolderRole, FolderDetail } from '@/data/folderManagerMock'
import {
  folderTreeData,
  roleConfigs,
  folderDetails,
  structureProposals,
  adaptableStructures,
} from '@/data/folderManagerMock'

/* ------------------------------------------------------------------ */
/*  Icon map for roles                                                */
/* ------------------------------------------------------------------ */

const roleIcons: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
  Inbox,
  FolderGit2,
  Briefcase,
  User,
  DollarSign,
  Scale,
  BookOpen,
  Image,
  Archive,
  Code,
  HardDrive,
  Lock,
}

/* ------------------------------------------------------------------ */
/*  Role Badge                                                        */
/* ------------------------------------------------------------------ */

function RoleBadge({ role, size = 'sm' }: { role: FolderRole; size?: 'sm' | 'md' }) {
  const config = roleConfigs[role]
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md font-mono font-medium border ${
        size === 'sm' ? 'px-1.5 py-0 text-[10px]' : 'px-2 py-0.5 text-[11px]'
      }`}
      style={{ background: config.bg, borderColor: config.border, color: config.color }}
    >
      {config.label}
    </span>
  )
}

/* ------------------------------------------------------------------ */
/*  Status Dot                                                        */
/* ------------------------------------------------------------------ */

function StatusDot({ status }: { status: 'active' | 'scanning' | 'idle' }) {
  const colors = {
    active: '#4ade80',
    scanning: '#d9a441',
    idle: '#687285',
  }
  return (
    <span
      className={`w-2 h-2 rounded-full ${status === 'scanning' ? 'animate-pulse' : ''}`}
      style={{ background: colors[status] }}
    />
  )
}

/* ------------------------------------------------------------------ */
/*  Tree Item Component                                               */
/* ------------------------------------------------------------------ */

function TreeItem({
  node,
  depth,
  selectedId,
  onSelect,
  expandedIds,
  onToggleExpand,
}: {
  node: FolderNode
  depth: number
  selectedId: string | null
  onSelect: (node: FolderNode) => void
  expandedIds: Set<string>
  onToggleExpand: (id: string) => void
}) {
  const isExpanded = expandedIds.has(node.id)
  const isSelected = selectedId === node.id
  const hasChildren = node.children && node.children.length > 0
  const config = roleConfigs[node.role]

  return (
    <div>
      <div
        onClick={() => onSelect(node)}
        className={`flex items-center gap-2 py-2 pr-3 rounded-lg cursor-pointer transition-colors group ${
          isSelected ? 'bg-bg-elevated border-l-2 border-l-gold' : 'hover:bg-bg-elevated border-l-2 border-l-transparent'
        }`}
        style={{ paddingLeft: `${12 + depth * 20}px` }}
      >
        {/* Expand/collapse */}
        <button
          onClick={(e) => {
            e.stopPropagation()
            onToggleExpand(node.id)
          }}
          className={`p-0.5 rounded transition-colors ${hasChildren ? 'text-text-muted hover:text-text-primary' : 'invisible'}`}
        >
          {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
        </button>

        {/* Folder icon */}
        {isExpanded ? (
          <FolderOpen size={16} style={{ color: config.color }} />
        ) : (
          <Folder size={16} style={{ color: config.color }} />
        )}

        {/* Name */}
        <span className={`text-[13px] font-medium truncate flex-1 ${isSelected ? 'text-text-primary' : 'text-text-primary'}`}>
          {node.name}
        </span>

        {/* Role badge */}
        <RoleBadge role={node.role} size="sm" />

        {/* Status dot */}
        <StatusDot status={node.status} />

        {/* File count */}
        <span className="text-[10px] font-mono text-text-faint">{node.fileCount.toLocaleString()}</span>
      </div>

      {/* Children */}
      <AnimatePresence>
        {isExpanded && hasChildren && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="border-l border-border-subtle ml-[19px]">
              {node.children!.map((child) => (
                <TreeItem
                  key={child.id}
                  node={child}
                  depth={depth + 1}
                  selectedId={selectedId}
                  onSelect={onSelect}
                  expandedIds={expandedIds}
                  onToggleExpand={onToggleExpand}
                />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Main Page Component                                               */
/* ------------------------------------------------------------------ */

export default function FolderManager() {
  const [selectedNode, setSelectedNode] = useState<FolderNode | null>(null)
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set(['root', 'downloads']))
  const [treeSearch, setTreeSearch] = useState('')
  const [activeTab, setActiveTab] = useState<'overview' | 'files' | 'history' | 'proposal'>('overview')
  const [showRoleModal, setShowRoleModal] = useState(false)
  const [roleTarget, setRoleTarget] = useState<FolderNode | null>(null)
  const [selectedRole, setSelectedRole] = useState<FolderRole | null>(null)
  const [showAddModal, setShowAddModal] = useState(false)
  const [treeView, setTreeView] = useState<'tree' | 'flat' | 'role'>('tree')
  const [archivedIds, setArchivedIds] = useState<Set<string>>(new Set())

  /* -- expand/collapse -- */
  const toggleExpand = useCallback((id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  const expandAll = useCallback(() => {
    const ids = new Set<string>()
    const collect = (nodes: FolderNode[]) => {
      for (const n of nodes) {
        ids.add(n.id)
        if (n.children) collect(n.children)
      }
    }
    collect(folderTreeData)
    setExpandedIds(ids)
  }, [])

  const collapseAll = useCallback(() => {
    setExpandedIds(new Set(['root']))
  }, [])

  /* -- select folder -- */
  const selectNode = useCallback((node: FolderNode) => {
    setSelectedNode(node)
    setActiveTab('overview')
  }, [])

  /* -- open role modal -- */
  const openRoleModal = useCallback((node: FolderNode) => {
    setRoleTarget(node)
    setSelectedRole(node.role)
    setShowRoleModal(true)
  }, [])

  /* -- archive toggle -- */
  const toggleArchive = useCallback((id: string) => {
    setArchivedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  /* -- keyboard shortcuts -- */
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowRoleModal(false)
        setShowAddModal(false)
      }
      if (e.key === '/' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault()
        document.getElementById('folder-search')?.focus()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  /* -- derive detail -- */
  const detail: FolderDetail | undefined = selectedNode ? folderDetails[selectedNode.id] || folderDetails.root : undefined

  /* -- filtered tree -- */
  const filteredTree = useMemo((): FolderNode[] => {
    if (!treeSearch) return folderTreeData
    const q = treeSearch.toLowerCase()
    const filter = (nodes: FolderNode[]): FolderNode[] =>
      nodes
        .reduce<FolderNode[]>((acc, n) => {
          const match = n.name.toLowerCase().includes(q)
          const children = n.children ? filter(n.children) : undefined
          if (match || (children && children.length > 0)) {
            acc.push({ ...n, children, isExpanded: true })
          }
          return acc
        }, [])
    return filter(folderTreeData)
  }, [treeSearch])

  /* -- count folders with roles -- */
  const countRoles = useMemo(() => {
    let count = 0
    const walk = (nodes: FolderNode[]) => {
      for (const n of nodes) {
        if (n.role !== 'project' && n.role !== 'inbox') count++
        if (n.children) walk(n.children)
      }
    }
    walk(folderTreeData)
    return count
  }, [])

  const totalFolders = useMemo(() => {
    let count = 0
    const walk = (nodes: FolderNode[]) => {
      for (const n of nodes) {
        count++
        if (n.children) walk(n.children)
      }
    }
    walk(folderTreeData)
    return count
  }, [])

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
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <FolderTree size={28} className="text-cyan" />
              <h1 className="font-heading text-[32px] font-semibold text-text-primary tracking-[-0.015em]">
                Folder Manager
              </h1>
            </div>
            <p className="text-sm text-text-muted">
              Manage folder registry, classify roles, and view proposed structures.{" "}
              <span className="text-text-primary font-medium">{totalFolders}</span> folders registered,{" "}
              <span className="text-text-primary font-medium">{countRoles}</span> with defined roles.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <motion.button
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gold text-text-inverse text-sm font-medium hover:brightness-110 transition-all"
            >
              <Plus size={14} />
              Add Folder
            </motion.button>
            <motion.button
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-bg-elevated border border-border-default text-sm text-text-primary hover:border-border-hover transition-colors"
            >
              Import Structure
            </motion.button>
            <motion.button
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-text-muted hover:text-text-primary hover:bg-bg-elevated transition-colors"
            >
              <Download size={14} />
              Export
            </motion.button>
          </div>
        </div>
        <div className="border-b border-border-default mt-4" />
      </motion.div>

      {/* ============ SECTION 2: Main Content Split ============ */}
      <div className="grid grid-cols-12 gap-4">
        {/* Left: Folder Tree (5 cols) */}
        <div className="col-span-12 lg:col-span-5 space-y-4">
          {/* Tree Header */}
          <div className="card-base p-3 space-y-3">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-faint" />
              <input
                id="folder-search"
                type="text"
                placeholder="Search folders..."
                value={treeSearch}
                onChange={(e) => setTreeSearch(e.target.value)}
                className="w-full bg-bg-sunken border border-border-default rounded-lg py-2 pl-9 pr-4 text-sm text-text-primary placeholder:text-text-faint focus:border-cyan focus:ring-2 focus:ring-cyan-dim outline-none transition-all"
              />
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1">
                <button
                  onClick={expandAll}
                  className="p-1.5 rounded text-text-muted hover:text-text-primary hover:bg-bg-elevated transition-colors"
                  title="Expand all"
                >
                  <FolderOpen size={14} />
                </button>
                <button
                  onClick={collapseAll}
                  className="p-1.5 rounded text-text-muted hover:text-text-primary hover:bg-bg-elevated transition-colors"
                  title="Collapse all"
                >
                  <Folder size={14} />
                </button>
              </div>
              <select
                value={treeView}
                onChange={(e) => setTreeView(e.target.value as 'tree' | 'flat' | 'role')}
                className="bg-bg-sunken border border-border-default rounded-md px-2 py-1 text-xs text-text-muted outline-none focus:border-cyan"
              >
                <option value="tree">Tree</option>
                <option value="flat">Flat</option>
                <option value="role">Role Grouped</option>
              </select>
            </div>
          </div>

          {/* Tree View */}
          <div className="card-base p-2 min-h-[400px] max-h-[calc(100vh-280px)] overflow-y-auto">
            {filteredTree.map((node) => (
              <TreeItem
                key={node.id}
                node={node}
                depth={0}
                selectedId={selectedNode?.id || null}
                onSelect={selectNode}
                expandedIds={expandedIds}
                onToggleExpand={toggleExpand}
              />
            ))}
            {filteredTree.length === 0 && (
              <div className="py-12 flex flex-col items-center gap-2 text-text-faint">
                <Search size={24} />
                <p className="text-xs">No folders match your search.</p>
              </div>
            )}
          </div>

          {/* Tree Footer */}
          <div className="text-[11px] font-mono text-text-faint px-1">
            {totalFolders} folders · {countRoles} with roles · {archivedIds.size} archived
          </div>
        </div>

        {/* Right: Folder Detail Panel (7 cols) */}
        <div className="col-span-12 lg:col-span-7">
          {!selectedNode || !detail ? (
            /* Empty state */
            <div className="card-base p-12 flex flex-col items-center justify-center text-center min-h-[400px]">
              <FolderTree size={48} className="text-text-faint mb-4" />
              <p className="text-sm text-text-muted mb-1">
                Select a folder to view details, set its role, and see structure proposals.
              </p>
              <p className="text-xs text-text-faint mb-4">
                Or add a new folder to begin tracking.
              </p>
              <button
                onClick={() => setShowAddModal(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gold text-text-inverse text-sm font-medium hover:brightness-110 transition-all"
              >
                <Plus size={14} />
                Add Folder
              </button>
            </div>
          ) : (
            /* Detail panel */
            <motion.div
              key={selectedNode.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.2 }}
              className="space-y-4"
            >
              {/* Header */}
              <div className="card-base p-4">
                {/* Breadcrumb */}
                <div className="flex items-center gap-1 text-[11px] font-mono text-text-faint mb-2">
                  {detail.breadcrumb.map((segment, i) => (
                    <span key={i} className="flex items-center gap-1">
                      {i > 0 && <ChevronRight size={10} />}
                      <span className="hover:text-text-muted cursor-pointer transition-colors">{segment}</span>
                    </span>
                  ))}
                </div>

                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h2 className="font-heading text-2xl font-semibold text-text-primary">{selectedNode.name}</h2>
                    <div className="flex items-center gap-2 mt-1.5">
                      <span className="font-mono text-xs text-text-faint flex items-center gap-1">
                        {detail.fullPath}
                        <button
                          onClick={() => navigator.clipboard.writeText(detail.fullPath).catch(() => {})}
                          className="text-text-faint hover:text-cyan transition-colors"
                        >
                          <Copy size={10} />
                        </button>
                      </span>
                    </div>
                    <div className="flex items-center gap-3 mt-2">
                      <RoleBadge role={selectedNode.role} size="md" />
                      <span className="flex items-center gap-1.5 text-xs text-text-muted">
                        <StatusDot status={selectedNode.status} />
                        {selectedNode.status === 'scanning'
                          ? 'Scanning now...'
                          : selectedNode.status === 'active'
                            ? 'Active'
                            : 'Idle'}
                      </span>
                      {archivedIds.has(selectedNode.id) && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono bg-gray-500/20 border border-gray-500 text-gray-400">
                          <Archive size={10} />
                          Archived
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openRoleModal(selectedNode)}
                      className="p-2 rounded-lg text-text-muted hover:text-gold hover:bg-gold-dim transition-colors"
                      title="Set Role"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      onClick={() => toggleArchive(selectedNode.id)}
                      className={`p-2 rounded-lg transition-colors ${
                        archivedIds.has(selectedNode.id)
                          ? 'text-gold hover:text-text-muted'
                          : 'text-text-muted hover:text-gold hover:bg-gold-dim'
                      }`}
                      title={archivedIds.has(selectedNode.id) ? 'Unarchive' : 'Archive'}
                    >
                      <Archive size={14} />
                    </button>
                  </div>
                </div>

                {/* Stats Row */}
                <div className="grid grid-cols-4 gap-3 mt-4">
                  {[
                    { label: 'Files', value: detail.stats.files.toLocaleString(), icon: FileCountIcon },
                    { label: 'Size', value: detail.stats.size, icon: SizeIcon },
                    { label: 'Subfolders', value: detail.stats.subfolders.toString(), icon: SubfolderIcon },
                    { label: 'Last Scan', value: detail.stats.lastScan, icon: ScanIcon },
                  ].map((stat) => (
                    <div key={stat.label} className="bg-bg-sunken rounded-lg p-3 text-center">
                      <stat.icon />
                      <div className="font-heading text-lg font-semibold text-text-primary mt-1">{stat.value}</div>
                      <div className="text-[10px] font-mono text-text-faint uppercase">{stat.label}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Tabs */}
              <div className="flex items-center gap-1 border-b border-border-default">
                {[
                  { key: 'overview' as const, label: 'Overview', icon: BarChart3 },
                  { key: 'files' as const, label: 'Files', icon: Folder },
                  { key: 'history' as const, label: 'History', icon: Clock },
                  { key: 'proposal' as const, label: 'Structure Proposal', icon: Target },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                      activeTab === tab.key
                        ? 'border-gold text-gold'
                        : 'border-transparent text-text-muted hover:text-text-primary'
                    }`}
                  >
                    <tab.icon size={14} />
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Tab Content */}
              <AnimatePresence mode="wait">
                {activeTab === 'overview' && (
                  <OverviewTab key="overview" detail={detail} />
                )}
                {activeTab === 'files' && (
                  <FilesTab key="files" />
                )}
                {activeTab === 'history' && (
                  <HistoryTab key="history" detail={detail} />
                )}
                {activeTab === 'proposal' && (
                  <ProposalTab key="proposal" />
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </div>
      </div>

      {/* ============ SECTION 3: Role Selection Modal ============ */}
      <AnimatePresence>
        {showRoleModal && roleTarget && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-bg-overlay backdrop-blur-sm z-50"
              onClick={() => setShowRoleModal(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="fixed inset-0 flex items-center justify-center z-50 p-4 pointer-events-none"
            >
              <div className="bg-bg-panel border border-border-default rounded-xl w-full max-w-[560px] max-h-[80vh] overflow-auto pointer-events-auto shadow-2xl">
                {/* Modal header */}
                <div className="flex items-center justify-between p-4 border-b border-border-default">
                  <div>
                    <h2 className="font-heading text-xl font-semibold text-text-primary">Classify Folder Role</h2>
                    <p className="font-mono text-xs text-text-faint mt-0.5">{roleTarget.path}</p>
                  </div>
                  <button
                    onClick={() => setShowRoleModal(false)}
                    className="p-2 rounded-lg text-text-muted hover:text-text-primary hover:bg-bg-elevated transition-colors"
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="p-4">
                  <p className="text-sm text-text-muted mb-4">
                    Select the role this folder plays in your system. This affects how the AI predicts and recommends actions.
                  </p>

                  {/* Role grid */}
                  <div className="grid grid-cols-3 gap-2">
                    {(Object.keys(roleConfigs) as FolderRole[]).map((role) => {
                      const config = roleConfigs[role]
                      const Icon = roleIcons[config.icon] || Folder
                      const isSelected = selectedRole === role
                      return (
                        <button
                          key={role}
                          onClick={() => setSelectedRole(role)}
                          className={`flex flex-col items-center gap-2 p-3 rounded-lg border transition-all text-left ${
                            isSelected
                              ? 'border-gold bg-gold-dim ring-1 ring-gold'
                              : 'border-border-subtle hover:border-border-hover hover:bg-bg-elevated'
                          }`}
                        >
                          <span style={{ color: config.color }}><Icon size={24} /></span>
                          <span className="text-xs font-medium text-text-primary">{config.label}</span>
                          <span className="text-[10px] text-text-faint text-center leading-tight">{config.description}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-end gap-2 p-4 border-t border-border-default">
                  <button
                    onClick={() => setShowRoleModal(false)}
                    className="px-4 py-2 rounded-lg bg-bg-elevated border border-border-default text-sm text-text-primary hover:border-border-hover transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => {
                      if (selectedRole && roleTarget) {
                        setShowRoleModal(false)
                      }
                    }}
                    className="px-4 py-2 rounded-lg bg-gold text-text-inverse text-sm font-medium hover:brightness-110 transition-all"
                  >
                    Set Role
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* ============ SECTION 4: Add Folder Modal ============ */}
      <AnimatePresence>
        {showAddModal && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-bg-overlay backdrop-blur-sm z-50"
              onClick={() => setShowAddModal(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="fixed inset-0 flex items-center justify-center z-50 p-4 pointer-events-none"
            >
              <div className="bg-bg-panel border border-border-default rounded-xl w-full max-w-[480px] pointer-events-auto shadow-2xl">
                <div className="p-4 border-b border-border-default">
                  <h2 className="font-heading text-xl font-semibold text-text-primary">Add Folder to Registry</h2>
                </div>
                <div className="p-4 space-y-4">
                  <div>
                    <label className="block text-xs font-mono text-text-faint uppercase mb-1">Folder Path</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="/path/to/folder"
                        className="flex-1 bg-bg-sunken border border-border-default rounded-lg py-2 px-3 text-sm text-text-primary placeholder:text-text-faint focus:border-cyan outline-none"
                      />
                      <button className="px-3 py-2 rounded-lg bg-bg-elevated border border-border-default text-text-muted hover:text-text-primary transition-colors">
                        <FolderOpen size={16} />
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-mono text-text-faint uppercase mb-1">Role</label>
                    <select className="w-full bg-bg-sunken border border-border-default rounded-lg py-2 px-3 text-sm text-text-muted outline-none focus:border-cyan">
                      {(Object.keys(roleConfigs) as FolderRole[]).map((role) => (
                        <option key={role} value={role}>
                          {roleConfigs[role].label} — {roleConfigs[role].description}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-2 text-sm text-text-muted cursor-pointer">
                      <input type="checkbox" defaultChecked className="accent-gold" />
                      Scan folder immediately after adding
                    </label>
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-2 text-sm text-text-muted cursor-pointer">
                      <input type="checkbox" defaultChecked className="accent-gold" />
                      Watch for changes
                    </label>
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2 p-4 border-t border-border-default">
                  <button
                    onClick={() => setShowAddModal(false)}
                    className="px-4 py-2 rounded-lg bg-bg-elevated border border-border-default text-sm text-text-primary hover:border-border-hover transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => setShowAddModal(false)}
                    className="px-4 py-2 rounded-lg bg-gold text-text-inverse text-sm font-medium hover:brightness-110 transition-all"
                  >
                    Add Folder
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

/* ------------------------------------------------------------------ */
/*  Tab: Overview                                                     */
/* ------------------------------------------------------------------ */

function OverviewTab({ detail }: { detail: FolderDetail }) {
  const maxBytes = Math.max(...detail.topFiles.map((f) => f.sizeBytes))

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
      className="space-y-4"
    >
      {/* Intelligence */}
      <div className="card-base p-4">
        <h3 className="text-xs font-mono font-medium text-purple uppercase tracking-wider flex items-center gap-1.5 mb-2">
          <Sparkles size={12} />
          Folder Intelligence
        </h3>
        <p className="text-sm text-text-muted italic leading-relaxed">{detail.intelligence.summary}</p>
      </div>

      {/* File Type Distribution */}
      <div className="card-base p-4">
        <h3 className="text-xs font-mono font-medium text-text-faint uppercase tracking-wider mb-3">
          File Type Distribution
        </h3>
        <div className="flex h-6 rounded-full overflow-hidden">
          {detail.fileTypeDistribution.map((ft) => (
            <div
              key={ft.label}
              style={{ width: `${ft.percentage}%`, background: ft.color }}
              className="relative group"
            >
              <div className="absolute bottom-full mb-1 left-1/2 -translate-x-1/2 bg-bg-elevated border border-border-default rounded px-2 py-0.5 text-[10px] font-mono text-text-muted opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-10">
                {ft.label}: {ft.percentage}%
              </div>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-3 mt-3">
          {detail.fileTypeDistribution.map((ft) => (
            <div key={ft.label} className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full" style={{ background: ft.color }} />
              <span className="text-[11px] text-text-muted">{ft.label}</span>
              <span className="text-[11px] font-mono text-text-faint">{ft.percentage}%</span>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="card-base p-4">
        <h3 className="text-xs font-mono font-medium text-text-faint uppercase tracking-wider mb-3">
          Recent Activity
        </h3>
        <div className="space-y-2">
          {detail.recentActivity.map((activity, i) => (
            <div key={i} className="flex items-center gap-3 py-2 border-b border-border-subtle last:border-0">
              <div className="w-7 h-7 rounded-full bg-cyan-dim border border-cyan flex items-center justify-center shrink-0">
                <RotateCcw size={12} className="text-cyan" />
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-sm text-text-primary">{activity.action}</span>
                <span className="text-sm text-text-muted ml-1">— {activity.detail}</span>
              </div>
              <span className="text-[11px] font-mono text-text-faint shrink-0">{activity.time}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Top Files */}
      <div className="card-base p-4">
        <h3 className="text-xs font-mono font-medium text-text-faint uppercase tracking-wider mb-3">
          Largest Files
        </h3>
        <div className="space-y-2">
          {detail.topFiles.map((file, i) => (
            <div key={i} className="flex items-center gap-3">
              <span className="text-xs text-text-muted w-6 text-right">{i + 1}.</span>
              <span className="text-sm text-text-primary flex-1 truncate">{file.name}</span>
              <div className="w-24 h-2 bg-bg-sunken rounded-full overflow-hidden">
                <div
                  className="h-full bg-gold rounded-full"
                  style={{ width: `${(file.sizeBytes / maxBytes) * 100}%` }}
                />
              </div>
              <span className="text-[11px] font-mono text-text-muted w-16 text-right">{file.size}</span>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  )
}

/* ------------------------------------------------------------------ */
/*  Tab: Files                                                        */
/* ------------------------------------------------------------------ */

function FilesTab() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
      className="card-base p-8 text-center"
    >
      <FolderOpen size={32} className="text-text-faint mx-auto mb-3" />
      <p className="text-sm text-text-muted">Files in this folder would be listed here.</p>
      <p className="text-xs text-text-faint mt-1">Integrates with the File Browser component.</p>
    </motion.div>
  )
}

/* ------------------------------------------------------------------ */
/*  Tab: History                                                      */
/* ------------------------------------------------------------------ */

function HistoryTab({ detail }: { detail: FolderDetail }) {
  const [historyFilter, setHistoryFilter] = useState('All')
  const filters = ['All', 'Scan', 'Move', 'Rename', 'Archive', 'Delete']

  const filtered = historyFilter === 'All'
    ? detail.recentActivity
    : detail.recentActivity.filter((a) => a.action.toLowerCase().includes(historyFilter.toLowerCase()))

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
      className="card-base p-4"
    >
      <div className="flex items-center gap-2 mb-4">
        <span className="text-xs font-mono text-text-faint uppercase">Filter:</span>
        {filters.map((f) => (
          <button
            key={f}
            onClick={() => setHistoryFilter(f)}
            className={`px-2 py-1 rounded text-xs transition-colors ${
              historyFilter === f
                ? 'bg-gold text-text-inverse font-medium'
                : 'text-text-muted hover:text-text-primary hover:bg-bg-elevated'
            }`}
          >
            {f}
          </button>
        ))}
      </div>
      <div className="space-y-2">
        {filtered.map((activity, i) => (
          <div key={i} className="flex items-center gap-3 py-2 border-b border-border-subtle last:border-0">
            <div className="w-8 h-8 rounded-full bg-bg-sunken border border-border-default flex items-center justify-center shrink-0">
              <Clock size={14} className="text-text-faint" />
            </div>
            <div className="flex-1">
              <span className="text-sm text-text-primary">{activity.action}</span>
              <span className="text-sm text-text-muted ml-1">— {activity.detail}</span>
            </div>
            <span className="text-[11px] font-mono text-text-faint">{activity.time}</span>
          </div>
        ))}
        {filtered.length === 0 && (
          <p className="text-xs text-text-faint text-center py-8">No history entries match this filter.</p>
        )}
      </div>
    </motion.div>
  )
}

/* ------------------------------------------------------------------ */
/*  Tab: Structure Proposal                                           */
/* ------------------------------------------------------------------ */

function ProposalTab() {
  const [selectedProposal, setSelectedProposal] = useState<string>(structureProposals[0].id)
  const [selectedStructure, setSelectedStructure] = useState<string>('Hybrid')

  const proposal = structureProposals.find((p) => p.id === selectedProposal) || structureProposals[0]
  const adaptable = adaptableStructures.find((s) => s.name === selectedStructure) || adaptableStructures[4]

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
      className="space-y-4"
    >
      {/* Proposal selector */}
      <div className="card-base p-4">
        <h3 className="text-xs font-mono font-medium text-text-faint uppercase tracking-wider mb-3">
          Select Proposal
        </h3>
        <div className="flex flex-wrap gap-2">
          {structureProposals.map((p) => (
            <button
              key={p.id}
              onClick={() => setSelectedProposal(p.id)}
              className={`px-3 py-2 rounded-lg border text-sm transition-all ${
                selectedProposal === p.id
                  ? 'border-gold bg-gold-dim text-gold'
                  : 'border-border-subtle text-text-muted hover:border-border-hover hover:bg-bg-elevated'
              }`}
            >
              {p.title}
            </button>
          ))}
        </div>
      </div>

      {/* Adaptable structures */}
      <div className="card-base p-4">
        <h3 className="text-xs font-mono font-medium text-text-faint uppercase tracking-wider mb-3">
          Adaptable Structure Style
        </h3>
        <div className="grid grid-cols-5 gap-2">
          {adaptableStructures.map((s) => (
            <button
              key={s.name}
              onClick={() => setSelectedStructure(s.name)}
              className={`p-2 rounded-lg border text-center transition-all ${
                selectedStructure === s.name
                  ? 'border-gold bg-gold-dim text-gold'
                  : 'border-border-subtle text-text-muted hover:border-border-hover hover:bg-bg-elevated'
              }`}
            >
              <div className="text-xs font-medium">{s.name}</div>
              <div className="text-[10px] text-text-faint mt-0.5">{s.confidence}%</div>
            </button>
          ))}
        </div>
        <p className="text-xs text-text-muted mt-2">{adaptable.description}</p>
      </div>

      {/* Before/After Comparison */}
      <div className="card-base p-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-heading text-lg font-semibold text-text-primary">{proposal.title}</h3>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-text-faint">Confidence</span>
            <div className="w-24 h-2 bg-bg-sunken rounded-full overflow-hidden">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${proposal.confidence}%`,
                  background: 'linear-gradient(90deg, #a78bfa, #d9a441)',
                }}
              />
            </div>
            <span className="text-xs font-mono text-purple">{proposal.confidence}%</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-6">
          {/* Current */}
          <div>
            <h4 className="text-xs font-mono text-text-faint uppercase tracking-wider mb-2">Current Structure</h4>
            <div className="bg-bg-sunken rounded-lg p-3 font-mono text-xs space-y-1">
              {proposal.currentTree.map((line, i) => (
                <div key={i} className="text-text-muted whitespace-pre">{line}</div>
              ))}
            </div>
          </div>

          {/* Proposed */}
          <div>
            <h4 className="text-xs font-mono text-text-faint uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Sparkles size={12} className="text-gold" />
              Proposed Structure
            </h4>
            <div className="bg-bg-sunken rounded-lg p-3 font-mono text-xs space-y-1">
              {proposal.proposedTree.map((line, i) => (
                <div
                  key={i}
                  className={`whitespace-pre ${
                    line.includes('←') ? 'text-gold' : 'text-text-muted'
                  }`}
                >
                  {line}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Reasoning */}
        <div className="mt-4 bg-bg-sunken rounded-lg p-3">
          <p className="text-sm text-text-muted">{proposal.reasoning}</p>
        </div>

        {/* Trust banner */}
        <div className="mt-4 bg-gold-dim border border-gold/40 rounded-lg p-3 flex items-start gap-2">
          <AlertTriangle size={16} className="text-gold shrink-0 mt-0.5" />
          <p className="text-xs text-text-primary italic">{proposal.trustBanner}</p>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 mt-4">
          <button className="flex items-center gap-2 px-4 py-2 rounded-lg bg-bg-elevated border border-border-default text-sm text-text-primary hover:border-border-hover transition-colors">
            <Eye size={14} />
            Preview Changes
          </button>
          <button className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gold text-text-inverse text-sm font-medium hover:brightness-110 transition-all">
            <Check size={14} />
            Apply Structure
          </button>
          <button className="flex items-center gap-2 px-4 py-2 rounded-lg bg-bg-elevated border border-border-default text-sm text-text-primary hover:border-border-hover transition-colors">
            <Pencil size={14} />
            Customize
          </button>
          <button className="px-4 py-2 rounded-lg text-sm text-text-muted hover:text-text-primary hover:bg-bg-elevated transition-colors ml-auto">
            Dismiss
          </button>
        </div>
      </div>
    </motion.div>
  )
}

/* ------------------------------------------------------------------ */
/*  Stat icons                                                        */
/* ------------------------------------------------------------------ */

function FileCountIcon() {
  return (
    <div className="w-8 h-8 rounded-full bg-blue-dim border border-blue flex items-center justify-center mx-auto">
      <Hash size={14} className="text-blue" />
    </div>
  )
}

function SizeIcon() {
  return (
    <div className="w-8 h-8 rounded-full bg-cyan-dim border border-cyan flex items-center justify-center mx-auto">
      <HardDrive size={14} className="text-cyan" />
    </div>
  )
}

function SubfolderIcon() {
  return (
    <div className="w-8 h-8 rounded-full bg-purple-dim border border-purple flex items-center justify-center mx-auto">
      <FolderTree size={14} className="text-purple" />
    </div>
  )
}

function ScanIcon() {
  return (
    <div className="w-8 h-8 rounded-full bg-green-dim border border-green flex items-center justify-center mx-auto">
      <CheckCircle size={14} className="text-green" />
    </div>
  )
}
