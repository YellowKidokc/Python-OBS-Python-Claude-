export interface Message {
  id: string
  source_id: string
  source_label: string
  body: string
  role: 'observation' | 'prediction' | 'review-request' | 'memory-recall' | 'action-complete' | 'system-alert'
  priority: number
  wall: string | null
  folder: string | null
  pinned: boolean
  created_at: string
  metadata: {
    file_refs?: string[]
    folder_refs?: string[]
    confidence?: number
    similar_count?: number
    accepted_count?: number
  }
}

export interface Source {
  source_id: string
  label: string
  kind: 'scanner' | 'predictor' | 'reviewer' | 'memory' | 'operator' | 'system'
  priority: number
  status: 'active' | 'paused' | 'error'
  muted: boolean
  paused: boolean
}

export interface Wall {
  id: string
  description: string
  folder: string
  age: string
  action: string
}

export interface WatchedFolder {
  path: string
  status: 'active' | 'scanning' | 'paused'
}

export const sources: Source[] = [
  { source_id: 'scanner', label: 'Scanner', kind: 'scanner', priority: 7, status: 'active', muted: false, paused: false },
  { source_id: 'predictor', label: 'Predictor', kind: 'predictor', priority: 6, status: 'active', muted: false, paused: false },
  { source_id: 'reviewer', label: 'Reviewer', kind: 'reviewer', priority: 8, status: 'active', muted: false, paused: false },
  { source_id: 'memory', label: 'Memory', kind: 'memory', priority: 5, status: 'active', muted: false, paused: false },
  { source_id: 'operator', label: 'Operator', kind: 'operator', priority: 4, status: 'active', muted: false, paused: false },
  { source_id: 'system', label: 'System', kind: 'system', priority: 3, status: 'active', muted: false, paused: false },
]

export const messages: Message[] = [
  {
    id: 'msg-001',
    source_id: 'scanner',
    source_label: 'Scanner',
    body: 'Found 12 new files in /Downloads. 8 are .zip archives, 3 are PDFs, and 1 is an unrecognized .dmg file. Based on your history, .zip files are typically moved to /Archive within 2 days.',
    role: 'observation',
    priority: 6,
    wall: null,
    folder: '/Users/operator/Downloads',
    pinned: false,
    created_at: '2024-01-15T10:30:00Z',
    metadata: {
      file_refs: ['/Downloads/report_Q4.zip', '/Downloads/data_export.zip', '/Downloads/photos_2024.zip'],
      folder_refs: ['/Downloads', '/Archive'],
      confidence: 0.92,
      similar_count: 23,
      accepted_count: 19,
    },
  },
  {
    id: 'msg-002',
    source_id: 'predictor',
    source_label: 'Predictor',
    body: 'You usually move .zip files to /Archive within 2 days. Current batch: 8 files totaling 234MB. System recommends scheduling an auto-archive for tonight at 2 AM when the machine is typically idle.',
    role: 'prediction',
    priority: 5,
    wall: null,
    folder: '/Users/operator/Downloads',
    pinned: false,
    created_at: '2024-01-15T10:32:00Z',
    metadata: {
      file_refs: [],
      folder_refs: ['/Downloads', '/Archive/2024'],
      confidence: 0.87,
      similar_count: 15,
      accepted_count: 13,
    },
  },
  {
    id: 'msg-003',
    source_id: 'reviewer',
    source_label: 'Reviewer',
    body: 'Action required: approve file deletion of 3 temporary files in /tmp/cleanup/ older than 30 days. These files have not been accessed and match your cleanup policy. Review before proceeding.',
    role: 'review-request',
    priority: 9,
    wall: 'delete-tmp-files',
    folder: '/tmp/cleanup',
    pinned: true,
    created_at: '2024-01-15T09:15:00Z',
    metadata: {
      file_refs: ['/tmp/cleanup/session_001.log', '/tmp/cleanup/cache_old.db', '/tmp/cleanup/temp_export.csv'],
      folder_refs: ['/tmp/cleanup'],
      confidence: 0.95,
      similar_count: 8,
      accepted_count: 7,
    },
  },
  {
    id: 'msg-004',
    source_id: 'memory',
    source_label: 'Memory',
    body: 'Similar pattern detected — see archive_job_2847 from December. You archived 47 files from the same folder with a similar file type distribution. Your preferred destination was /Archive/2024/Q4.',
    role: 'memory-recall',
    priority: 4,
    wall: null,
    folder: '/Users/operator/Downloads',
    pinned: false,
    created_at: '2024-01-15T10:33:00Z',
    metadata: {
      file_refs: [],
      folder_refs: ['/Archive/2024/Q4'],
      confidence: 0.78,
      similar_count: 47,
      accepted_count: 42,
    },
  },
  {
    id: 'msg-005',
    source_id: 'operator',
    source_label: 'Operator',
    body: 'Successfully archived 47 files to /Archive/2024/January batch. Total size: 1.2GB. Operation completed in 3.4s. No errors encountered. Original files moved (not copied) per your preference.',
    role: 'action-complete',
    priority: 3,
    wall: null,
    folder: '/Archive/2024',
    pinned: false,
    created_at: '2024-01-15T08:45:00Z',
    metadata: {
      file_refs: [],
      folder_refs: ['/Archive/2024/January'],
      confidence: 1.0,
      similar_count: 12,
      accepted_count: 12,
    },
  },
  {
    id: 'msg-006',
    source_id: 'system',
    source_label: 'System',
    body: 'Worker node-2 response time elevated (245ms, threshold: 200ms). File scanner service experiencing minor delays. All other nodes operational. Auto-recovery in progress.',
    role: 'system-alert',
    priority: 7,
    wall: null,
    folder: null,
    pinned: false,
    created_at: '2024-01-15T10:25:00Z',
    metadata: {
      file_refs: [],
      folder_refs: [],
      confidence: 1.0,
    },
  },
  {
    id: 'msg-007',
    source_id: 'scanner',
    source_label: 'Scanner',
    body: 'The folder /Downloads/Reports contains 47 files older than 90 days. Your usual pattern: archive after review. 3 files were accessed in the last week — recommend keeping those, archiving the rest.',
    role: 'observation',
    priority: 8,
    wall: 'archive-reports',
    folder: '/Users/operator/Downloads/Reports',
    pinned: true,
    created_at: '2024-01-15T09:50:00Z',
    metadata: {
      file_refs: ['/Downloads/Reports/Q3_summary.pdf', '/Downloads/Reports/analysis_final.xlsx'],
      folder_refs: ['/Downloads/Reports', '/Archive/Reports'],
      confidence: 0.89,
      similar_count: 31,
      accepted_count: 28,
    },
  },
  {
    id: 'msg-008',
    source_id: 'predictor',
    source_label: 'Predictor',
    body: 'Predicted: You will likely organize the /Desktop/screenshots folder within the next 24 hours. Historical pattern shows weekly cleanup of screenshot files (avg 23 files). Suggest creating /Archive/Screenshots/2024 subfolder.',
    role: 'prediction',
    priority: 4,
    wall: null,
    folder: '/Users/operator/Desktop/screenshots',
    pinned: false,
    created_at: '2024-01-15T10:00:00Z',
    metadata: {
      file_refs: [],
      folder_refs: ['/Desktop/screenshots', '/Archive/Screenshots/2024'],
      confidence: 0.73,
      similar_count: 18,
      accepted_count: 14,
    },
  },
  {
    id: 'msg-009',
    source_id: 'reviewer',
    source_label: 'Reviewer',
    body: 'Move request: /Work/contract.pdf to /Archive/Legal/2024/. File is 8 months old and has not been accessed in 120 days. Legal folder retention policy: 7 years. Action is compliant with policy.',
    role: 'review-request',
    priority: 6,
    wall: 'move-contract',
    folder: '/Users/operator/Work',
    pinned: false,
    created_at: '2024-01-15T08:20:00Z',
    metadata: {
      file_refs: ['/Work/contract.pdf'],
      folder_refs: ['/Work', '/Archive/Legal/2024'],
      confidence: 0.91,
      similar_count: 6,
      accepted_count: 6,
    },
  },
  {
    id: 'msg-010',
    source_id: 'memory',
    source_label: 'Memory',
    body: 'You previously set a preference to keep all .md files in /Projects/ regardless of age. 3 .md files in /Downloads/ were flagged for cleanup but will be excluded based on this preference.',
    role: 'memory-recall',
    priority: 3,
    wall: null,
    folder: '/Users/operator/Projects',
    pinned: false,
    created_at: '2024-01-15T07:55:00Z',
    metadata: {
      file_refs: ['/Downloads/notes.md', '/Downloads/todo.md'],
      folder_refs: ['/Projects', '/Downloads'],
      confidence: 0.85,
      similar_count: 5,
      accepted_count: 5,
    },
  },
  {
    id: 'msg-011',
    source_id: 'operator',
    source_label: 'Operator',
    body: 'Permission update completed: Added read access for /Shared/Team folder. 3 users affected. Directory sync completed successfully. No conflicts detected.',
    role: 'action-complete',
    priority: 2,
    wall: null,
    folder: '/Shared/Team',
    pinned: false,
    created_at: '2024-01-15T06:30:00Z',
    metadata: {
      file_refs: [],
      folder_refs: ['/Shared/Team'],
      confidence: 1.0,
    },
  },
  {
    id: 'msg-012',
    source_id: 'scanner',
    source_label: 'Scanner',
    body: 'Duplicate detection complete: Found 23 potential duplicate files across /Photos and /Backup/Photos. Total reclaimable space: 4.7GB. Detailed report available for review.',
    role: 'observation',
    priority: 7,
    wall: null,
    folder: '/Users/operator/Photos',
    pinned: false,
    created_at: '2024-01-15T05:15:00Z',
    metadata: {
      file_refs: [],
      folder_refs: ['/Photos', '/Backup/Photos'],
      confidence: 0.88,
      similar_count: 9,
      accepted_count: 8,
    },
  },
]

export const walls: Wall[] = [
  { id: 'wall-001', description: 'Delete /Photos/vacation/ — 47 files flagged for removal', folder: '/Photos/vacation', age: '2 days old', action: 'delete' },
  { id: 'wall-002', description: 'Move /Work/contract.pdf to archive', folder: '/Work/contract.pdf', age: '5 hours old', action: 'move' },
  { id: 'wall-003', description: 'Archive /Downloads/Reports/ — 44 of 47 files', folder: '/Downloads/Reports', age: '1 day old', action: 'archive' },
  { id: 'wall-004', description: 'Cleanup /tmp/cleanup/ — 3 temp files', folder: '/tmp/cleanup', age: '3 hours old', action: 'delete' },
]

export const watchedFolders: WatchedFolder[] = [
  { path: '/Users/operator/Documents', status: 'active' },
  { path: '/Users/operator/Downloads', status: 'scanning' },
  { path: '/Users/operator/Desktop', status: 'active' },
  { path: '/Users/operator/Photos', status: 'active' },
  { path: '/Users/operator/Work', status: 'active' },
]

export const sourceColors: Record<string, string> = {
  scanner: '#5fb3ae',
  predictor: '#a78bfa',
  reviewer: '#d9a441',
  memory: '#60a5fa',
  operator: '#4ade80',
  system: '#9aa3b5',
}

export const sourceIcons: Record<string, string> = {
  scanner: 'ScanEye',
  predictor: 'Sparkles',
  reviewer: 'ShieldCheck',
  memory: 'Database',
  operator: 'Terminal',
  system: 'Server',
}
