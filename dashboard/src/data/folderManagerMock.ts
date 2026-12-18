export type FolderRole =
  | 'inbox'
  | 'project'
  | 'business'
  | 'personal'
  | 'finance'
  | 'legal'
  | 'research'
  | 'media_dump'
  | 'archive'
  | 'program_root'
  | 'backup'
  | 'do_not_touch'

export interface FolderNode {
  id: string
  name: string
  path: string
  role: FolderRole
  fileCount: number
  sizeGB: number
  lastScan: string
  status: 'active' | 'scanning' | 'idle'
  isExpanded?: boolean
  children?: FolderNode[]
}

export interface RoleConfig {
  label: string
  icon: string
  color: string
  bg: string
  border: string
  description: string
}

export const roleConfigs: Record<FolderRole, RoleConfig> = {
  inbox: {
    label: 'inbox',
    icon: 'Inbox',
    color: '#d9a441',
    bg: 'rgba(217,164,65,0.2)',
    border: '#d9a441',
    description: 'Temporary drop zone, files moved out quickly',
  },
  project: {
    label: 'project',
    icon: 'FolderGit2',
    color: '#60a5fa',
    bg: 'rgba(96,165,250,0.13)',
    border: '#60a5fa',
    description: 'Active work, organized by task',
  },
  business: {
    label: 'business',
    icon: 'Briefcase',
    color: '#60a5fa',
    bg: 'rgba(96,165,250,0.13)',
    border: '#60a5fa',
    description: 'Business documents, invoices, contracts',
  },
  personal: {
    label: 'personal',
    icon: 'User',
    color: '#5fb3ae',
    bg: 'rgba(95,179,174,0.13)',
    border: '#5fb3ae',
    description: 'Personal files, photos, hobbies',
  },
  finance: {
    label: 'finance',
    icon: 'DollarSign',
    color: '#4ade80',
    bg: 'rgba(74,222,128,0.13)',
    border: '#4ade80',
    description: 'Financial records, receipts, tax',
  },
  legal: {
    label: 'legal',
    icon: 'Scale',
    color: '#f87171',
    bg: 'rgba(248,113,113,0.13)',
    border: '#f87171',
    description: 'Legal documents, contracts, sensitive',
  },
  research: {
    label: 'research',
    icon: 'BookOpen',
    color: '#a78bfa',
    bg: 'rgba(167,139,250,0.13)',
    border: '#a78bfa',
    description: 'Research, references, learning materials',
  },
  media_dump: {
    label: 'media_dump',
    icon: 'Image',
    color: '#a78bfa',
    bg: 'rgba(167,139,250,0.13)',
    border: '#a78bfa',
    description: 'Unsorted media, raw photos, screenshots',
  },
  archive: {
    label: 'archive',
    icon: 'Archive',
    color: '#687285',
    bg: 'rgba(104,114,133,0.2)',
    border: '#687285',
    description: 'Long-term storage, rarely accessed',
  },
  program_root: {
    label: 'program_root',
    icon: 'Code',
    color: '#5fb3ae',
    bg: 'rgba(95,179,174,0.13)',
    border: '#5fb3ae',
    description: 'Software projects, repositories',
  },
  backup: {
    label: 'backup',
    icon: 'HardDrive',
    color: '#4ade80',
    bg: 'rgba(74,222,128,0.13)',
    border: '#4ade80',
    description: 'Backup copies, system images',
  },
  do_not_touch: {
    label: 'do_not_touch',
    icon: 'Lock',
    color: '#f87171',
    bg: 'rgba(248,113,113,0.13)',
    border: '#f87171',
    description: 'Protected, manual only, no automation',
  },
}

export const folderTreeData: FolderNode[] = [
  {
    id: 'root',
    name: 'Users/operator',
    path: '/Users/operator',
    role: 'project',
    fileCount: 12847,
    sizeGB: 142.5,
    lastScan: '12m ago',
    status: 'active',
    isExpanded: true,
    children: [
      {
        id: 'documents',
        name: 'Documents',
        path: '/Users/operator/Documents',
        role: 'project',
        fileCount: 2340,
        sizeGB: 18.2,
        lastScan: '15m ago',
        status: 'active',
        children: [
          {
            id: 'reports',
            name: 'Reports',
            path: '/Users/operator/Documents/Reports',
            role: 'business',
            fileCount: 145,
            sizeGB: 2.4,
            lastScan: '1h ago',
            status: 'idle',
          },
          {
            id: 'notes',
            name: 'Notes',
            path: '/Users/operator/Documents/Notes',
            role: 'project',
            fileCount: 312,
            sizeGB: 0.8,
            lastScan: '30m ago',
            status: 'active',
          },
          {
            id: 'quicknotes',
            name: 'QuickNotes',
            path: '/Users/operator/Documents/QuickNotes',
            role: 'inbox',
            fileCount: 89,
            sizeGB: 0.3,
            lastScan: '2h ago',
            status: 'idle',
          },
        ],
      },
      {
        id: 'downloads',
        name: 'Downloads',
        path: '/Users/operator/Downloads',
        role: 'inbox',
        fileCount: 1247,
        sizeGB: 24.8,
        lastScan: '12m ago',
        status: 'scanning',
        isExpanded: true,
        children: [
          {
            id: 'downloads-archives',
            name: 'Archives',
            path: '/Users/operator/Downloads/Archives',
            role: 'archive',
            fileCount: 456,
            sizeGB: 12.1,
            lastScan: '3d ago',
            status: 'idle',
          },
          {
            id: 'downloads-temp',
            name: 'Temp',
            path: '/Users/operator/Downloads/Temp',
            role: 'media_dump',
            fileCount: 328,
            sizeGB: 8.5,
            lastScan: '5d ago',
            status: 'idle',
          },
        ],
      },
      {
        id: 'photos',
        name: 'Photos',
        path: '/Users/operator/Photos',
        role: 'personal',
        fileCount: 4532,
        sizeGB: 48.6,
        lastScan: '20m ago',
        status: 'active',
        children: [
          {
            id: 'photos-2024',
            name: '2024',
            path: '/Users/operator/Photos/2024',
            role: 'personal',
            fileCount: 1234,
            sizeGB: 15.2,
            lastScan: '1h ago',
            status: 'idle',
          },
          {
            id: 'photos-events',
            name: 'Events',
            path: '/Users/operator/Photos/Events',
            role: 'personal',
            fileCount: 567,
            sizeGB: 8.9,
            lastScan: '2h ago',
            status: 'idle',
          },
        ],
      },
      {
        id: 'work',
        name: 'Work',
        path: '/Users/operator/Work',
        role: 'project',
        fileCount: 1890,
        sizeGB: 22.1,
        lastScan: '25m ago',
        status: 'active',
        children: [
          {
            id: 'work-client-a',
            name: 'Client-A',
            path: '/Users/operator/Work/Client-A',
            role: 'business',
            fileCount: 423,
            sizeGB: 5.6,
            lastScan: '3h ago',
            status: 'idle',
          },
          {
            id: 'work-client-b',
            name: 'Client-B',
            path: '/Users/operator/Work/Client-B',
            role: 'business',
            fileCount: 312,
            sizeGB: 4.2,
            lastScan: '1d ago',
            status: 'idle',
          },
        ],
      },
      {
        id: 'dev',
        name: 'Development',
        path: '/Users/operator/Dev',
        role: 'program_root',
        fileCount: 1567,
        sizeGB: 8.4,
        lastScan: '18m ago',
        status: 'active',
        children: [
          {
            id: 'dev-projects',
            name: 'Projects',
            path: '/Users/operator/Dev/Projects',
            role: 'program_root',
            fileCount: 890,
            sizeGB: 4.8,
            lastScan: '30m ago',
            status: 'active',
          },
          {
            id: 'dev-tools',
            name: 'Tools',
            path: '/Users/operator/Dev/Tools',
            role: 'program_root',
            fileCount: 234,
            sizeGB: 1.2,
            lastScan: '2h ago',
            status: 'idle',
          },
          {
            id: 'dev-scripts',
            name: 'Scripts',
            path: '/Users/operator/Dev/Scripts',
            role: 'program_root',
            fileCount: 156,
            sizeGB: 0.8,
            lastScan: '1d ago',
            status: 'idle',
          },
        ],
      },
      {
        id: 'finance',
        name: 'Finance',
        path: '/Users/operator/Finance',
        role: 'finance',
        fileCount: 678,
        sizeGB: 8.9,
        lastScan: '1h ago',
        status: 'active',
        children: [
          {
            id: 'finance-invoices',
            name: 'Invoices',
            path: '/Users/operator/Finance/Invoices',
            role: 'finance',
            fileCount: 234,
            sizeGB: 3.2,
            lastScan: '2h ago',
            status: 'idle',
          },
          {
            id: 'finance-taxes',
            name: 'Taxes',
            path: '/Users/operator/Finance/Taxes',
            role: 'finance',
            fileCount: 89,
            sizeGB: 2.1,
            lastScan: '1d ago',
            status: 'idle',
          },
          {
            id: 'finance-receipts',
            name: 'Receipts',
            path: '/Users/operator/Finance/Receipts',
            role: 'finance',
            fileCount: 345,
            sizeGB: 3.6,
            lastScan: '3h ago',
            status: 'idle',
          },
        ],
      },
      {
        id: 'legal',
        name: 'Legal',
        path: '/Users/operator/Legal',
        role: 'legal',
        fileCount: 45,
        sizeGB: 1.2,
        lastScan: '3d ago',
        status: 'idle',
        children: [
          {
            id: 'legal-contracts',
            name: 'Contracts',
            path: '/Users/operator/Legal/Contracts',
            role: 'legal',
            fileCount: 23,
            sizeGB: 0.8,
            lastScan: '1w ago',
            status: 'idle',
          },
        ],
      },
      {
        id: 'research',
        name: 'Research',
        path: '/Users/operator/Research',
        role: 'research',
        fileCount: 234,
        sizeGB: 5.6,
        lastScan: '2h ago',
        status: 'idle',
        children: [
          {
            id: 'research-papers',
            name: 'Papers',
            path: '/Users/operator/Research/Papers',
            role: 'research',
            fileCount: 89,
            sizeGB: 3.2,
            lastScan: '1d ago',
            status: 'idle',
          },
        ],
      },
      {
        id: 'backups',
        name: 'Backups',
        path: '/Users/operator/Backups',
        role: 'backup',
        fileCount: 156,
        sizeGB: 45.2,
        lastScan: '1d ago',
        status: 'idle',
        children: [
          {
            id: 'backups-system',
            name: 'System',
            path: '/Users/operator/Backups/System',
            role: 'backup',
            fileCount: 89,
            sizeGB: 38.4,
            lastScan: '2d ago',
            status: 'idle',
          },
        ],
      },
      {
        id: 'videos',
        name: 'Videos',
        path: '/Users/operator/Videos',
        role: 'media_dump',
        fileCount: 89,
        sizeGB: 312.4,
        lastScan: '5d ago',
        status: 'idle',
      },
    ],
  },
]

export interface FolderDetail {
  id: string
  breadcrumb: string[]
  fullPath: string
  role: FolderRole
  status: 'active' | 'scanning' | 'idle'
  stats: {
    files: number
    size: string
    subfolders: number
    lastScan: string
  }
  intelligence: {
    summary: string
  }
  fileTypeDistribution: { label: string; percentage: number; color: string }[]
  recentActivity: { action: string; detail: string; time: string }[]
  topFiles: { name: string; size: string; sizeBytes: number }[]
}

export const folderDetails: Record<string, FolderDetail> = {
  downloads: {
    id: 'downloads',
    breadcrumb: ['Users', 'operator', 'Downloads'],
    fullPath: '/Users/operator/Downloads',
    role: 'inbox',
    status: 'scanning',
    stats: { files: 1247, size: '24.8 GB', subfolders: 8, lastScan: '12m ago' },
    intelligence: {
      summary:
        'This folder acts as a download inbox. Files accumulate here and are typically moved elsewhere within 7 days. 23% of files are never moved and become stale.',
    },
    fileTypeDistribution: [
      { label: 'PDF', percentage: 35, color: '#f87171' },
      { label: 'Images', percentage: 28, color: '#a78bfa' },
      { label: 'Archives', percentage: 15, color: '#d9a441' },
      { label: 'Documents', percentage: 12, color: '#60a5fa' },
      { label: 'Other', percentage: 10, color: '#687285' },
    ],
    recentActivity: [
      { action: 'Scanned', detail: '47 new files found', time: '12m ago' },
      { action: 'Moved', detail: '12 files to /Archive', time: '2h ago' },
      { action: 'Renamed', detail: '3 files', time: '1d ago' },
      { action: 'Job #4821', detail: 'cleanup completed', time: '2d ago' },
      { action: 'Detected', detail: '156 duplicate file candidates', time: '3d ago' },
    ],
    topFiles: [
      { name: 'installer_package_v3.dmg', size: '4.2 GB', sizeBytes: 4509715660 },
      { name: 'video_export_final.mp4', size: '2.8 GB', sizeBytes: 3006477107 },
      { name: 'backup_bundle_2024.zip', size: '1.5 GB', sizeBytes: 1610612736 },
      { name: 'dataset_large.csv', size: '890 MB', sizeBytes: 933232640 },
      { name: 'presentation_deck.pptx', size: '456 MB', sizeBytes: 478150656 },
    ],
  },
  root: {
    id: 'root',
    breadcrumb: ['Users', 'operator'],
    fullPath: '/Users/operator',
    role: 'project',
    status: 'active',
    stats: { files: 12847, size: '142.5 GB', subfolders: 47, lastScan: '12m ago' },
    intelligence: {
      summary:
        'Root user directory with diverse content spanning work, personal, development, and financial data. Well-organized with clear role assignments across subfolders.',
    },
    fileTypeDistribution: [
      { label: 'Images', percentage: 32, color: '#a78bfa' },
      { label: 'Documents', percentage: 25, color: '#60a5fa' },
      { label: 'PDFs', percentage: 20, color: '#f87171' },
      { label: 'Videos', percentage: 12, color: '#d9a441' },
      { label: 'Other', percentage: 11, color: '#687285' },
    ],
    recentActivity: [
      { action: 'Scanned', detail: 'Full system scan completed', time: '12m ago' },
      { action: 'Organized', detail: 'Auto-sorted 234 files', time: '1h ago' },
      { action: 'Detected', detail: '3 new folders since last scan', time: '2h ago' },
      { action: 'Archived', detail: '45 old files moved to archive', time: '1d ago' },
    ],
    topFiles: [
      { name: 'family_reunion_video.mp4', size: '245 GB', sizeBytes: 263019970560 },
      { name: 'system_backup_2024.dmg', size: '45 GB', sizeBytes: 48318382080 },
      { name: 'photo_library_raw.zip', size: '38 GB', sizeBytes: 40802189312 },
      { name: 'project_assets_bundle.zip', size: '12 GB', sizeBytes: 12884901888 },
      { name: 'financial_records_2024.pdf', size: '8 GB', sizeBytes: 8589934592 },
    ],
  },
}

export interface StructureProposal {
  id: string
  title: string
  confidence: number
  currentTree: string[]
  proposedTree: string[]
  reasoning: string
  trustBanner: string
}

export const structureProposals: StructureProposal[] = [
  {
    id: 'date-based',
    title: 'Date-Based Inbox System',
    confidence: 78,
    currentTree: [
      '📁 Downloads',
      '  📁 Archives',
      '  📁 Temp',
      '  📄 (1,247 mixed files)',
    ],
    proposedTree: [
      '📁 Downloads',
      '  📁 01_Inbox ← new [inbox]',
      '  📁 02_Processing ← new [project]',
      '  📁 03_Archive ← from 📁 Archives [archive]',
      '  📁 04_Media ← new [media_dump]',
      '  📄 (files sorted by date)',
    ],
    reasoning:
      'Your Downloads folder has 1,247 files with no substructure. Based on your patterns, you move files within 7 days. A 4-bucket system (Inbox → Processing → Archive → Media) would reduce search time by ~60%.',
    trustBanner:
      'You usually organize folders by project (68% of the time). This proposal uses a date-based inbox system. The difference: projects are long-term; this is for high-throughput temporary files.',
  },
  {
    id: 'project-first',
    title: 'Project-First Organization',
    confidence: 82,
    currentTree: [
      '📁 Work',
      '  📁 Client-A',
      '  📁 Client-B',
      '  📄 (scattered files)',
    ],
    proposedTree: [
      '📁 Work',
      '  📁 01_Active [project]',
      '    📁 Client-A',
      '    📁 Client-B',
      '  📁 02_Backlog [project]',
      '  📁 03_Templates [business]',
      '  📁 04_Completed [archive]',
    ],
    reasoning:
      'Project-first structure groups work by lifecycle stage. Active projects get priority placement, completed work is archived but accessible. Matches your pattern of working on 2-3 projects simultaneously.',
    trustBanner:
      'You organize by project 68% of the time. This proposal extends that pattern with lifecycle stages. The difference: adds explicit stage boundaries you do not currently have.',
  },
  {
    id: 'domain-first',
    title: 'Domain-Based Classification',
    confidence: 71,
    currentTree: [
      '📁 Documents',
      '  📁 Reports',
      '  📁 Notes',
      '  📁 QuickNotes',
    ],
    proposedTree: [
      '📁 Documents',
      '  📁 Business [business]',
      '    📁 Reports',
      '    📁 Financial',
      '  📁 Personal [personal]',
      '    📁 Notes',
      '    📁 Journal',
      '  📁 Reference [research]',
    ],
    reasoning:
      'Domain-first structure separates content by life area. This reduces context switching and makes it easier to find related documents. Best for users with clear work/personal boundaries.',
    trustBanner:
      'You have strong work/personal separation in your existing structure. This proposal formalizes those boundaries with explicit domain labels.',
  },
]

export type AdaptableStructure = 'Personal-first' | 'Business-first' | 'Project-first' | 'Domain-first' | 'Hybrid'

export const adaptableStructures: { name: AdaptableStructure; description: string; confidence: number }[] = [
  { name: 'Personal-first', description: 'Organizes around personal life areas: Health, Family, Hobbies, Finance', confidence: 64 },
  { name: 'Business-first', description: 'Organizes around business functions: Clients, Projects, Admin, Marketing', confidence: 78 },
  { name: 'Project-first', description: 'Organizes around active projects with lifecycle stages', confidence: 82 },
  { name: 'Domain-first', description: 'Organizes around content domains: Work, Personal, Research, Media', confidence: 71 },
  { name: 'Hybrid', description: 'Combines date-based inbox at root with project folders underneath', confidence: 85 },
]
