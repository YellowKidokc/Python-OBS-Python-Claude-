import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ScanEye,
  GitBranch,
  Heart,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  SkipForward,
  FolderOpen,
  Check,
  X,
  Brain,
  Lock,
  TrendingUp,
  Target,
} from 'lucide-react'
import { cn } from '@/lib/utils'

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

type QuestionType = 'text' | 'single' | 'multiple' | 'slider' | 'toggle' | 'path'

interface QuestionOption {
  label: string
  description?: string
}

interface Question {
  id: number
  stage: number
  stageLabel: string
  stageIcon: React.ComponentType<{ size?: number; className?: string }>
  stageColor: string
  type: QuestionType
  question: string
  subtitle?: string
  why: string
  options?: QuestionOption[]
  sliderMin?: number
  sliderMax?: number
  sliderLabels?: [string, string]
  placeholder?: string
  scannerContext: string
}

interface Answer {
  questionId: number
  value: string | string[] | number | boolean
}

interface Prediction {
  id: string
  file: string
  location: string
  predictedAction: string
  confidence: number
  userPattern: string
  systemSays: string
  accepted?: boolean
  rejected?: boolean
}

/* ------------------------------------------------------------------ */
/*  Question Data                                                      */
/* ------------------------------------------------------------------ */

const QUESTIONS: Question[] = [
  // Stage 1: SCAN (1-4) — Cyan
  {
    id: 1, stage: 1, stageLabel: 'SCAN', stageIcon: ScanEye, stageColor: 'cyan',
    type: 'path', question: 'What is your primary working directory?',
    subtitle: 'This helps us understand where you spend most of your time.',
    why: 'Knowing your primary workspace helps the scanner prioritize monitoring and recommendations where they matter most.',
    placeholder: '/Users/yourname/Documents',
    scannerContext: 'Most active folder detected: /Users/operator/Documents — 3,241 files accessed in the last 30 days.',
  },
  {
    id: 2, stage: 2, stageLabel: 'PATTERNS', stageIcon: GitBranch, stageColor: 'purple',
    type: 'single', question: 'How many folders do you actively work in on a regular basis?',
    subtitle: 'We want to understand the breadth of your workspace.',
    why: 'The number of active folders tells us how complex your organization system is and how wide our monitoring scope should be.',
    options: [
      { label: '1–3 folders', description: 'I keep everything in a few focused locations' },
      { label: '4–7 folders', description: 'I have several active areas' },
      { label: '8–15 folders', description: 'I work across many different directories' },
      { label: '15+ folders', description: 'My workspace is very distributed' },
      { label: "I'm not sure", description: 'Let the scanner figure it out' },
    ],
    scannerContext: 'The scanner found 12 folders with recent activity (modified within 30 days).',
  },
  {
    id: 3, stage: 3, stageLabel: 'PREFERENCES', stageIcon: Heart, stageColor: 'gold',
    type: 'multiple', question: 'Which folder types do you use most?',
    subtitle: 'Select all that apply.',
    why: 'Different folder types have different patterns. Downloads behaves very differently from Projects, and we tune our predictions accordingly.',
    options: [
      { label: 'Downloads', description: 'Browser and app downloads' },
      { label: 'Documents', description: 'General documents' },
      { label: 'Desktop', description: 'Files I need visible' },
      { label: 'Projects', description: 'Code and project files' },
      { label: 'Photos', description: 'Images and media' },
      { label: 'Cloud sync', description: 'Dropbox, Drive, iCloud, etc.' },
      { label: 'Other', description: 'Custom organization' },
    ],
    scannerContext: '/Downloads contains 847 files (oldest: 200+ days). /Projects has 23 active repositories.',
  },
  {
    id: 4, stage: 4, stageLabel: 'BOUNDARIES', stageIcon: ShieldCheck, stageColor: 'red',
    type: 'slider', question: 'How often do you manually organize files?',
    subtitle: 'From daily organizing to never touching files.',
    why: 'Your manual organization frequency tells us how much the system should automate vs. how much you prefer hands-on control.',
    sliderMin: 1, sliderMax: 10, sliderLabels: ['Daily', 'Never'],
    scannerContext: 'Based on modification timestamps, you last moved files 3 days ago. Average: once per week.',
  },
  // Stage 2: PATTERNS (5-8) — Purple
  {
    id: 5, stage: 5, stageLabel: 'SCAN', stageIcon: ScanEye, stageColor: 'cyan',
    type: 'single', question: 'When you download a file, what usually happens next?',
    subtitle: 'We want to understand your default behavior with new files.',
    why: 'This is one of the most important patterns. If you usually move files the same day, we can predict that and offer to automate it.',
    options: [
      { label: 'Leave it in Downloads', description: 'It stays where it landed' },
      { label: 'Move it the same day', description: 'I file things immediately' },
      { label: 'Move it within a week', description: 'I get to it eventually' },
      { label: 'Forget about it', description: 'Out of sight, out of mind' },
    ],
    scannerContext: 'Of 847 files in /Downloads, 312 were moved within 24h, 198 within a week, and 337 have been there 30+ days.',
  },
  {
    id: 6, stage: 6, stageLabel: 'PATTERNS', stageIcon: GitBranch, stageColor: 'purple',
    type: 'single', question: 'How do you prefer to name your files?',
    subtitle: 'Your naming convention reveals your organizational style.',
    why: 'File naming is the foundation of findability. We use your preference to suggest renames that match your style.',
    options: [
      { label: 'Descriptive words', description: 'Quarterly Report Final Draft.pdf' },
      { label: 'Dates first', description: '2024-12-18_Report.pdf' },
      { label: 'Project codes', description: 'PROJ-001-Q4Rpt.pdf' },
      { label: 'Whatever the app names them', description: 'Document (12).pdf' },
      { label: 'Consistent schema', description: 'I have a system I always follow' },
    ],
    scannerContext: 'Analysis of 1,200 filenames: 34% use dates, 28% are descriptive, 38% appear randomly named.',
  },
  {
    id: 7, stage: 7, stageLabel: 'PREFERENCES', stageIcon: Heart, stageColor: 'gold',
    type: 'single', question: 'For project folders, what structure do you prefer?',
    subtitle: 'Different structures suit different workflows.',
    why: 'When we suggest folder organization, we want to match your natural structure preference rather than imposing a foreign system.',
    options: [
      { label: 'Flat (all files together)', description: 'Everything in one place' },
      { label: 'By file type', description: 'docs/, images/, code/, etc.' },
      { label: 'By date', description: '2024-01/, 2024-02/, etc.' },
      { label: 'By workflow stage', description: 'draft/, review/, final/, archive/' },
      { label: 'Custom', description: 'My own unique system' },
    ],
    scannerContext: '/Projects/alpha has structure: docs/, assets/, archive/ — consistent with "by file type" pattern.',
  },
  {
    id: 8, stage: 8, stageLabel: 'BOUNDARIES', stageIcon: ShieldCheck, stageColor: 'red',
    type: 'single', question: 'How do you handle duplicate files?',
    subtitle: 'Duplicates are a common source of clutter.',
    why: 'Duplicate handling tells us your risk tolerance for deletion and whether we should flag or auto-clean duplicates.',
    options: [
      { label: 'Keep all versions', description: 'Storage is cheap, safety first' },
      { label: 'Keep only latest', description: 'I just need the current version' },
      { label: 'Manually deduplicate', description: 'I review and decide case by case' },
      { label: 'Never noticed', description: 'I have duplicates?' },
      { label: 'Use dedup tool', description: 'I already have a system for this' },
    ],
    scannerContext: 'Found 234 potential duplicate files (~1.2 GB). Most common: downloaded PDFs saved to multiple locations.',
  },
  // Stage 3: PREFERENCES (9-13) — Gold
  {
    id: 9, stage: 9, stageLabel: 'SCAN', stageIcon: ScanEye, stageColor: 'cyan',
    type: 'multiple', question: 'What file types are most important to you?',
    subtitle: 'Rank these by importance to your work.',
    why: 'Important file types get different treatment. We are more cautious with photos than temp files, for instance.',
    options: [
      { label: 'Documents', description: 'PDFs, Word, text files' },
      { label: 'Photos', description: 'Personal and work images' },
      { label: 'Code', description: 'Source files, configs' },
      { label: 'Media', description: 'Videos, music, podcasts' },
      { label: 'Archives', description: 'ZIPs, backups' },
      { label: 'Configs', description: 'Settings, dotfiles' },
    ],
    scannerContext: 'Your most common extensions: .pdf (23%), .jpg (18%), .py (12%), .zip (8%), .md (7%).',
  },
  {
    id: 10, stage: 10, stageLabel: 'PATTERNS', stageIcon: GitBranch, stageColor: 'purple',
    type: 'slider', question: 'How long should files stay in Downloads before being flagged?',
    subtitle: 'Set your threshold for "Downloads cleanup."',
    why: 'This directly controls one of our most useful automations: identifying stale downloads that should be moved or archived.',
    sliderMin: 1, sliderMax: 90, sliderLabels: ['1 day', '90 days'],
    scannerContext: 'Your /Downloads has 337 files older than 30 days. 89 of those are PDFs you likely meant to file.',
  },
  {
    id: 11, stage: 11, stageLabel: 'PREFERENCES', stageIcon: Heart, stageColor: 'gold',
    type: 'single', question: 'When archiving, what matters most?',
    subtitle: 'We tune our archive suggestions to your priorities.',
    why: 'Some users want maximum compression, others want easy access. Your preference changes which archive strategy we recommend.',
    options: [
      { label: 'Access speed', description: 'I might need these files again soon' },
      { label: 'Compression size', description: 'Save as much disk space as possible' },
      { label: 'Organization', description: 'Clear structure matters most' },
      { label: 'Date-based structure', description: 'Archive/2024/12/filename' },
      { label: "I don't archive", description: 'I just keep everything' },
    ],
    scannerContext: 'You have 4.3 GB of files in /Downloads that have not been accessed in 60+ days.',
  },
  {
    id: 12, stage: 12, stageLabel: 'BOUNDARIES', stageIcon: ShieldCheck, stageColor: 'red',
    type: 'single', question: 'How do you prefer to handle old versions of documents?',
    subtitle: 'Version control is key to a clean workspace.',
    why: 'This determines whether we suggest keeping, archiving, or deleting old versions when we detect multiple revisions.',
    options: [
      { label: 'Keep all', description: 'Every version has potential value' },
      { label: 'Keep last 3', description: 'Recent history only' },
      { label: 'Keep last 10', description: 'Moderate history' },
      { label: 'Keep for 1 year', description: 'Then auto-archive' },
      { label: 'Delete immediately', description: 'Only the latest matters' },
    ],
    scannerContext: 'Found 47 files with version suffixes like _v1, _final, _FINAL2, _actual_final.docx.',
  },
  {
    id: 13, stage: 13, stageLabel: 'SCAN', stageIcon: ScanEye, stageColor: 'cyan',
    type: 'single', question: 'What naming convention do you prefer for dated files?',
    subtitle: 'Consistency makes files searchable.',
    why: 'When we auto-rename files, we use your preferred date format. YYYY-MM-DD sorts chronically, which most users prefer.',
    options: [
      { label: 'YYYY-MM-DD', description: '2024-12-18 — sorts perfectly' },
      { label: 'DD-MM-YYYY', description: '18-12-2024 — common in EU' },
      { label: 'MM-DD-YYYY', description: '12-18-2024 — common in US' },
      { label: 'No dates in filenames', description: 'I use folder structure instead' },
      { label: 'Unix timestamp', description: '1734518400 — for the technical' },
    ],
    scannerContext: 'Of files with dates in names, 62% use YYYY-MM-DD, 21% use MM-DD-YYYY, 17% use other formats.',
  },
  // Stage 4: BOUNDARIES (14-17) — Red
  {
    id: 14, stage: 14, stageLabel: 'PATTERNS', stageIcon: GitBranch, stageColor: 'purple',
    type: 'multiple', question: 'Are there folders that should NEVER be automatically modified?',
    subtitle: 'Protected domains — the system will always ask before touching these.',
    why: 'Setting boundaries early prevents accidents. These folders become no-go zones for any automated action.',
    options: [
      { label: '/Legal', description: 'Contracts, compliance documents' },
      { label: '/Finance', description: 'Taxes, invoices, receipts' },
      { label: '/Personal', description: 'Private photos, medical' },
      { label: '/Work/Active', description: 'Current work in progress' },
    ],
    scannerContext: 'Detected /Legal and /Finance folders with 56 and 128 files respectively. Both appear sensitive.',
  },
  {
    id: 15, stage: 15, stageLabel: 'PREFERENCES', stageIcon: Heart, stageColor: 'gold',
    type: 'multiple', question: 'What actions should always require your explicit approval?',
    subtitle: 'These become your personal safety net.',
    why: 'Everyone has different comfort levels. Some users never want auto-delete, others trust the system completely.',
    options: [
      { label: 'Delete' },
      { label: 'Move' },
      { label: 'Rename' },
      { label: 'Archive' },
      { label: 'Overwrite' },
      { label: 'All of the above' },
    ],
    scannerContext: 'Recommended: At minimum, protect Delete and Overwrite — these are the hardest actions to undo.',
  },
  {
    id: 16, stage: 16, stageLabel: 'BOUNDARIES', stageIcon: ShieldCheck, stageColor: 'red',
    type: 'single', question: 'How do you want the system to handle uncertain recommendations?',
    subtitle: 'When confidence is low, what should happen?',
    why: 'This is your trust dial. Low threshold means more automation (and more surprises). High threshold means more safety (and more prompts).',
    options: [
      { label: 'Always ask me', description: 'Never act without my say' },
      { label: 'Ask if confidence < 80%', description: 'Only when somewhat unsure' },
      { label: 'Ask if confidence < 50%', description: 'Only when really unsure' },
      { label: 'Log and proceed', description: 'Show me later what happened' },
      { label: "Don't act", description: 'When in doubt, do nothing' },
    ],
    scannerContext: 'Our prediction engine achieves 94% confidence on average for file move recommendations.',
  },
  {
    id: 17, stage: 17, stageLabel: 'SCAN', stageIcon: ScanEye, stageColor: 'cyan',
    type: 'single', question: 'What should happen if the recommendation differs from your usual pattern?',
    subtitle: 'Conflict resolution — system vs. habit.',
    why: 'This scenario happens when you start a new habit or the system detects a pattern change. We need to know how to handle disagreements.',
    options: [
      { label: 'Show both and ask', description: 'Let me decide case by case' },
      { label: 'Follow my pattern', description: 'My past behavior knows best' },
      { label: "Follow system's logic", description: 'The AI might see something I missed' },
      { label: 'Pause and explain', description: 'Tell me why it differs' },
      { label: 'Alert me', description: 'Notification, not interruption' },
    ],
    scannerContext: 'Pattern conflicts detected 3 times in the last 30 days — all were you trying a new organization approach.',
  },
  // Stage 5: REVIEW (18-20) — Green
  {
    id: 18, stage: 18, stageLabel: 'PATTERNS', stageIcon: GitBranch, stageColor: 'purple',
    type: 'toggle', question: 'Review your axioms',
    subtitle: 'These rules have been derived from your answers. Toggle to enable/disable each one.',
    why: 'Axioms are the rules that govern every recommendation. Reviewing them ensures the system understands you correctly.',
    scannerContext: '17 axioms generated from your answers so far. Review and confirm each one.',
  },
  {
    id: 19, stage: 19, stageLabel: 'PREFERENCES', stageIcon: Heart, stageColor: 'gold',
    type: 'single', question: 'Prediction Preview',
    subtitle: 'Based on your answers, here are predictions the system would make right now.',
    why: 'This is where you see the system in action before it goes live. Accepting or rejecting predictions trains the model.',
    options: [], // Special handling
    scannerContext: 'Generating predictions based on your 18 answers... 5 predictions ready for review.',
  },
  {
    id: 20, stage: 20, stageLabel: 'BOUNDARIES', stageIcon: ShieldCheck, stageColor: 'red',
    type: 'toggle', question: 'Confirm and activate',
    subtitle: 'Your trust profile is ready. Activate the File Intelligence Hub.',
    why: 'This is the final checkpoint. After activation, the system begins making real recommendations based on everything you have taught it.',
    scannerContext: 'Trust profile complete. 18 axioms, 4 protected folders, 5 prediction preferences configured.',
  },
]

const STAGE_COLORS: Record<string, string> = {
  cyan: '#5fb3ae',
  purple: '#a78bfa',
  gold: '#d9a441',
  red: '#f87171',
  green: '#4ade80',
}

const STAGE_DEFS = [
  { num: 1, label: 'SCAN', icon: ScanEye, color: 'cyan', qRange: [1, 4] },
  { num: 2, label: 'PATTERNS', icon: GitBranch, color: 'purple', qRange: [5, 8] },
  { num: 3, label: 'PREFERENCES', icon: Heart, color: 'gold', qRange: [9, 13] },
  { num: 4, label: 'BOUNDARIES', icon: ShieldCheck, color: 'red', qRange: [14, 17] },
  { num: 5, label: 'REVIEW', icon: Sparkles, color: 'green', qRange: [18, 20] },
]

/* ------------------------------------------------------------------ */
/*  Axioms derived from answers                                        */
/* ------------------------------------------------------------------ */

function deriveAxioms(_answers: Answer[]) {
  const axioms: { text: string; confidence: number; source: string }[] = [
    { text: 'Photos are sacred — never auto-archive or delete photo files', confidence: 94, source: 'Q9' },
    { text: 'Downloads older than 30 days should be flagged for cleanup', confidence: 87, source: 'Q10' },
    { text: 'Prefer YYYY-MM-DD date format in filenames', confidence: 91, source: 'Q13' },
    { text: 'Documents and Legal folders require explicit approval for any modification', confidence: 96, source: 'Q14, Q15' },
    { text: 'Keep last 3 versions of documents, archive older ones', confidence: 78, source: 'Q12' },
    { text: 'Descriptive filenames preferred over codes or dates', confidence: 72, source: 'Q6' },
    { text: 'Move files from Downloads within a week of download', confidence: 85, source: 'Q5' },
    { text: 'When uncertain, always ask before acting', confidence: 88, source: 'Q16' },
    { text: 'Follow user pattern over system logic when they conflict', confidence: 82, source: 'Q17' },
    { text: 'Organize by file type within project folders', confidence: 76, source: 'Q7' },
    { text: 'Archive for organization over compression or speed', confidence: 71, source: 'Q11' },
    { text: 'Manually handle duplicates — do not auto-deduplicate', confidence: 69, source: 'Q8' },
  ]
  return axioms
}

/* ------------------------------------------------------------------ */
/*  Mock Predictions                                                   */
/* ------------------------------------------------------------------ */

const INITIAL_PREDICTIONS: Prediction[] = [
  { id: 'p1', file: 'IMG_20241215_vacation.jpg', location: '/Photos/', predictedAction: 'Keep permanently — photo files are never auto-archived per your axiom #1', confidence: 91, userPattern: 'You never delete photos', systemSays: 'Keep — matches your "photos are sacred" preference' },
  { id: 'p2', file: 'Q4_Financial_Report_draft_v3.pdf', location: '/Downloads/', predictedAction: 'Move to /Documents/Reports/ — Download aged 12 days, matches report pattern', confidence: 88, userPattern: 'You usually move reports within a week', systemSays: 'Move — high confidence match for your filing behavior' },
  { id: 'p3', file: 'temp_export_20241210.csv', location: '/Downloads/', predictedAction: 'Archive to /Archive/2024-12/ — temp file, 8+ days old, not accessed', confidence: 76, userPattern: 'You rarely keep temp files', systemSays: 'Archive — low access probability, save space' },
  { id: 'p4', file: 'Project_Alpha_Spec.md', location: '/Work/Active/', predictedAction: 'Keep in place — protected folder, requires explicit approval', confidence: 98, userPattern: 'Protected folder — no auto-actions', systemSays: 'Skip — /Work/Active is in your protected list' },
  { id: 'p5', file: 'scan_001_2024-11-15.pdf', location: '/Documents/', predictedAction: 'Rename to 2024-11-15_scan_001.pdf — match your date-prefix preference', confidence: 82, userPattern: 'You prefer dated filenames', systemSays: 'Rename — applies your YYYY-MM-DD naming convention' },
]


/* ------------------------------------------------------------------ */
/*  Main Onboarding Component                                          */
/* ------------------------------------------------------------------ */

export default function Onboarding() {
  const [currentQ, setCurrentQ] = useState(0) // 0-19
  const [answers, setAnswers] = useState<Answer[]>([])
  const [direction, setDirection] = useState(1) // 1 = forward, -1 = back
  const [predictions, setPredictions] = useState<Prediction[]>(INITIAL_PREDICTIONS)
  const [completed, setCompleted] = useState(false)

  const question = QUESTIONS[currentQ]
  const progress = ((currentQ) / QUESTIONS.length) * 100
  const currentAnswer = answers.find((a) => a.questionId === question.id)

  const stageDef = STAGE_DEFS.find((s) => s.num === Math.min(5, Math.floor((currentQ) / 4) + 1)) ?? STAGE_DEFS[0]
  const StageIcon = stageDef.icon

  function goNext() {
    if (currentQ < QUESTIONS.length - 1) {
      setDirection(1)
      setCurrentQ((q) => q + 1)
    } else {
      setCompleted(true)
    }
  }

  function goBack() {
    if (currentQ > 0) {
      setDirection(-1)
      setCurrentQ((q) => q - 1)
    }
  }

  function jumpToQuestion(qIdx: number) {
    if (qIdx < currentQ) {
      setDirection(-1)
      setCurrentQ(qIdx)
    }
  }

  function setAnswer(value: string | string[] | number | boolean) {
    setAnswers((prev) => {
      const filtered = prev.filter((a) => a.questionId !== question.id)
      return [...filtered, { questionId: question.id, value }]
    })
  }

  function skipQuestion() {
    setAnswers((prev) => {
      const filtered = prev.filter((a) => a.questionId !== question.id)
      return [...filtered, { questionId: question.id, value: 'skipped' }]
    })
    goNext()
  }

  // Derive axioms for review screens
  const axioms = useMemo(() => deriveAxioms(answers), [answers])

  // Predictions handlers
  function handleAcceptPrediction(id: string) {
    setPredictions((prev) => prev.map((p) => p.id === id ? { ...p, accepted: true, rejected: false } : p))
  }
  function handleRejectPrediction(id: string) {
    setPredictions((prev) => prev.map((p) => p.id === id ? { ...p, accepted: false, rejected: true } : p))
  }
  const acceptedCount = predictions.filter((p) => p.accepted).length
  const rejectedCount = predictions.filter((p) => p.rejected).length

  // Animation variants
  const cardVariants = {
    enter: (dir: number) => ({ x: dir > 0 ? 60 : -60, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (dir: number) => ({ x: dir > 0 ? -60 : 60, opacity: 0 }),
  }

  if (completed) {
    return <CompletionScreen axioms={axioms} predictions={predictions} />
  }

  return (
    <div className="min-h-[calc(100dvh-56px-48px)] flex flex-col items-center justify-center py-8">
      <div className="w-full max-w-[720px] mx-auto space-y-6">
        {/* Header */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }} className="text-center space-y-3">
          <div className="flex items-center justify-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-gold" />
            <span className="font-heading font-semibold text-lg text-text-primary tracking-tight">File Intelligence Hub</span>
          </div>
          <h1 className="font-heading text-[32px] font-semibold text-text-primary tracking-tight">Let&apos;s build your trust profile.</h1>
          <p className="text-sm text-text-muted max-w-[560px] mx-auto leading-relaxed">
            Answer 20 questions about how you work with files. The scanner is already observing your system. Your answers become the axioms that power every recommendation.
          </p>
        </motion.div>

        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-mono text-text-faint">
            <span>Step {currentQ + 1} of {QUESTIONS.length}</span>
            <span>{Math.round(progress)}% complete</span>
          </div>
          <div className="h-1.5 bg-bg-sunken rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-gold rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.4, ease: 'easeOut' }}
            />
          </div>
          {/* Stage markers */}
          <div className="flex items-center justify-between pt-1">
            {STAGE_DEFS.map((stage) => {
              const StageIcon = stage.icon
              const isActive = stage.num === stageDef.num
              const isPast = stage.num < stageDef.num
              return (
                <button
                  key={stage.num}
                  onClick={() => {
                    if (isPast) jumpToQuestion((stage.num - 1) * 4)
                  }}
                  className={cn(
                    'flex items-center gap-1.5 transition-colors',
                    isPast ? 'cursor-pointer hover:opacity-80' : 'cursor-default'
                  )}
                >
                  <StageIcon size={14} className={cn(
                    isActive ? 'text-gold' : isPast ? 'text-text-muted' : 'text-text-faint'
                  )} />
                  <span className={cn(
                    'text-[10px] font-mono font-medium uppercase tracking-wider',
                    isActive ? 'text-gold' : isPast ? 'text-text-muted' : 'text-text-faint'
                  )}>{stage.label}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Question Card */}
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={currentQ}
            custom={direction}
            variants={cardVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] }}
            className="bg-bg-panel border border-border-default rounded-2xl overflow-hidden"
            style={{ borderTopWidth: 3, borderTopColor: STAGE_COLORS[stageDef.color] || '#d9a441' }}
          >
            {/* Card header */}
            <div className="px-8 pt-6 pb-2">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <StageIcon size={18} style={{ color: STAGE_COLORS[stageDef.color] }} />
                  <span className="text-xs font-mono font-medium uppercase tracking-wider" style={{ color: STAGE_COLORS[stageDef.color] }}>
                    {question.stageLabel}
                  </span>
                </div>
                <span className="text-xs font-mono text-text-faint">
                  Question {question.id} of {QUESTIONS.length}
                </span>
              </div>
            </div>

            {/* Question content */}
            <div className="px-8 pb-6">
              <h2 className="font-heading text-xl font-semibold text-text-primary mb-1">{question.question}</h2>
              {question.subtitle && <p className="text-sm text-text-muted mb-1">{question.subtitle}</p>}
              <p className="text-xs text-text-faint mb-6 italic">Why this matters: {question.why}</p>

              {/* Question input */}
              <div className="mb-6">
                {question.type === 'text' && (
                  <textarea
                    value={(currentAnswer?.value as string) ?? ''}
                    onChange={(e) => setAnswer(e.target.value)}
                    placeholder={question.placeholder}
                    rows={4}
                    className="w-full bg-bg-sunken border border-border-default rounded-lg px-4 py-3 text-sm text-text-primary placeholder:text-text-faint focus:border-cyan focus:ring-2 focus:ring-cyan-dim transition-all outline-none resize-vertical"
                  />
                )}

                {question.type === 'path' && (
                  <div className="relative">
                    <FolderOpen size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-faint" />
                    <input
                      type="text"
                      value={(currentAnswer?.value as string) ?? ''}
                      onChange={(e) => setAnswer(e.target.value)}
                      placeholder={question.placeholder}
                      className="w-full bg-bg-sunken border border-border-default rounded-lg pl-11 pr-4 py-3 text-sm text-text-primary placeholder:text-text-faint focus:border-cyan focus:ring-2 focus:ring-cyan-dim transition-all outline-none font-mono"
                    />
                  </div>
                )}

                {question.type === 'single' && question.options && (
                  <div className="space-y-2">
                    {question.options.map((opt, i) => (
                      <motion.button
                        key={i}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.05 }}
                        onClick={() => setAnswer(opt.label)}
                        className={cn(
                          'w-full text-left p-4 rounded-xl border transition-all duration-200',
                          currentAnswer?.value === opt.label
                            ? 'border-gold bg-gold-dim'
                            : 'border-border-default hover:border-border-hover bg-bg-sunken'
                        )}
                      >
                        <div className="flex items-center gap-3">
                          <div className={cn(
                            'w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0',
                            currentAnswer?.value === opt.label ? 'border-gold' : 'border-text-faint'
                          )}>
                            {currentAnswer?.value === opt.label && <div className="w-2.5 h-2.5 rounded-full bg-gold" />}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-text-primary">{opt.label}</p>
                            {opt.description && <p className="text-xs text-text-muted mt-0.5">{opt.description}</p>}
                          </div>
                        </div>
                      </motion.button>
                    ))}
                  </div>
                )}

                {question.type === 'multiple' && question.options && (
                  <div className="space-y-2">
                    <p className="text-xs text-text-faint mb-2">Select all that apply</p>
                    {question.options.map((opt, i) => {
                      const vals = (currentAnswer?.value as string[]) ?? []
                      const isSelected = vals.includes(opt.label)
                      return (
                        <motion.button
                          key={i}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: i * 0.05 }}
                          onClick={() => {
                            if (isSelected) {
                              setAnswer(vals.filter((v) => v !== opt.label))
                            } else {
                              setAnswer([...vals, opt.label])
                            }
                          }}
                          className={cn(
                            'w-full text-left p-4 rounded-xl border transition-all duration-200',
                            isSelected
                              ? 'border-gold bg-gold-dim'
                              : 'border-border-default hover:border-border-hover bg-bg-sunken'
                          )}
                        >
                          <div className="flex items-center gap-3">
                            <div className={cn(
                              'w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0',
                              isSelected ? 'border-gold bg-gold' : 'border-text-faint'
                            )}>
                              {isSelected && <Check size={12} className="text-text-inverse" />}
                            </div>
                            <div>
                              <p className="text-sm font-medium text-text-primary">{opt.label}</p>
                              {opt.description && <p className="text-xs text-text-muted mt-0.5">{opt.description}</p>}
                            </div>
                          </div>
                        </motion.button>
                      )
                    })}
                  </div>
                )}

                {question.type === 'slider' && (
                  <div className="py-4">
                    <div className="flex items-center gap-4">
                      <span className="text-xs text-text-faint shrink-0">{question.sliderLabels?.[0]}</span>
                      <input
                        type="range"
                        min={question.sliderMin ?? 1}
                        max={question.sliderMax ?? 10}
                        value={(currentAnswer?.value as number) ?? (question.sliderMin ?? 1)}
                        onChange={(e) => setAnswer(Number(e.target.value))}
                        className="flex-1 h-2 bg-bg-elevated rounded-full appearance-none cursor-pointer accent-gold"
                        style={{ accentColor: '#d9a441' }}
                      />
                      <span className="text-xs text-text-faint shrink-0">{question.sliderLabels?.[1]}</span>
                    </div>
                    <div className="text-center mt-3">
                      <span className="text-2xl font-heading font-bold text-gold">{(currentAnswer?.value as number) ?? (question.sliderMin ?? 1)}</span>
                      <span className="text-xs text-text-faint ml-2">{question.sliderMax === 90 ? 'days' : '/10'}</span>
                    </div>
                  </div>
                )}

                {question.type === 'toggle' && question.id === 18 && (
                  /* Axiom Review */
                  <div className="space-y-3">
                    {axioms.map((axiom, i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.05 }}
                        className="flex items-center gap-3 p-3 bg-bg-sunken border border-border-subtle rounded-lg"
                      >
                        <div className="w-8 h-8 rounded-lg bg-gold-dim flex items-center justify-center shrink-0">
                          <CheckCircle2 size={16} className="text-gold" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-text-primary">{axiom.text}</p>
                          <p className="text-xs text-text-faint">Source: {axiom.source}</p>
                        </div>
                        <div className="shrink-0">
                          <div className="w-20 h-1.5 bg-bg-elevated rounded-full overflow-hidden">
                            <div className="h-full bg-purple rounded-full" style={{ width: `${axiom.confidence}%` }} />
                          </div>
                          <p className="text-[10px] text-text-faint text-right mt-0.5">{axiom.confidence}%</p>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}

                {question.type === 'toggle' && question.id === 20 && (
                  /* Final confirmation */
                  <div className="space-y-4">
                    <div className="grid grid-cols-3 gap-3">
                      <div className="bg-gold-dim border border-gold rounded-xl p-4 text-center">
                        <p className="text-2xl font-heading font-bold text-gold">{axioms.length}</p>
                        <p className="text-xs text-gold/80 mt-1">Axioms Created</p>
                      </div>
                      <div className="bg-red-dim border border-red rounded-xl p-4 text-center">
                        <p className="text-2xl font-heading font-bold text-red">4</p>
                        <p className="text-xs text-red/80 mt-1">Folders Protected</p>
                      </div>
                      <div className="bg-purple-dim border border-purple rounded-xl p-4 text-center">
                        <p className="text-2xl font-heading font-bold text-purple">{predictions.length}</p>
                        <p className="text-xs text-purple/80 mt-1">Predictions Ready</p>
                      </div>
                    </div>
                    <div className="bg-gold-dim border border-gold rounded-lg p-4 flex items-center gap-3">
                      <ShieldCheck size={20} className="text-gold shrink-0" />
                      <p className="text-sm text-gold">
                        Your trust profile is configured. The system will respect your boundaries and follow your preferences.
                      </p>
                    </div>
                  </div>
                )}

                {/* Prediction Preview (Q19) */}
                {question.id === 19 && (
                  <div className="space-y-3">
                    <p className="text-xs text-text-muted mb-3">
                      Based on your answers, here are {predictions.length} predictions the system would make right now. Accept or reject each to train the system.
                    </p>
                    {predictions.map((pred, i) => (
                      <motion.div
                        key={pred.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.06 }}
                        className={cn(
                          'bg-bg-sunken border rounded-xl p-4 transition-all',
                          pred.accepted ? 'border-green bg-green-dim' : pred.rejected ? 'border-red bg-red-dim opacity-60' : 'border-border-subtle'
                        )}
                      >
                        <div className="flex items-start justify-between gap-3 mb-2">
                          <div className="min-w-0">
                            <p className="text-sm font-mono text-text-primary truncate">{pred.file}</p>
                            <p className="text-xs text-text-faint">{pred.location}</p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <span className="text-xs font-mono text-purple">{pred.confidence}%</span>
                          </div>
                        </div>
                        <p className="text-sm text-text-muted mb-3">{pred.predictedAction}</p>
                        <div className="flex flex-wrap gap-2 mb-3">
                          <span className="text-[11px] px-2 py-0.5 rounded border border-green text-green bg-green-dim">{pred.userPattern}</span>
                          <span className="text-[11px] px-2 py-0.5 rounded border border-purple text-purple bg-purple-dim">{pred.systemSays}</span>
                        </div>
                        {!pred.accepted && !pred.rejected && (
                          <div className="flex items-center gap-2">
                            <button onClick={() => handleAcceptPrediction(pred.id)} className="px-3 py-1.5 rounded-lg text-xs font-medium bg-green text-text-inverse hover:brightness-110 transition-all flex items-center gap-1">
                              <Check size={12} /> Accept
                            </button>
                            <button onClick={() => handleRejectPrediction(pred.id)} className="px-3 py-1.5 rounded-lg text-xs font-medium bg-red text-white hover:brightness-110 transition-all flex items-center gap-1">
                              <X size={12} /> Reject
                            </button>
                          </div>
                        )}
                        {pred.accepted && <p className="text-xs text-green font-medium">Accepted — system will follow this pattern</p>}
                        {pred.rejected && <p className="text-xs text-red font-medium">Rejected — system will avoid this pattern</p>}
                      </motion.div>
                    ))}
                    <div className="text-center py-2">
                      <p className="text-sm text-text-muted">
                        You&apos;ve accepted <strong className="text-green">{acceptedCount}</strong> and rejected <strong className="text-red">{rejectedCount}</strong> predictions.
                        {acceptedCount + rejectedCount === predictions.length && ' All done!'}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Scanner Context */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="bg-bg-sunken border-l-[3px] border-cyan rounded-lg p-4 flex items-start gap-3"
              >
                <ScanEye size={16} className="text-cyan shrink-0 mt-0.5" />
                <p className="text-xs text-text-muted leading-relaxed">
                  <strong className="text-cyan">Scanner:</strong> {question.scannerContext}
                </p>
              </motion.div>
            </div>

            {/* Navigation */}
            <div className="px-8 py-4 border-t border-border-default flex items-center justify-between">
              <button
                onClick={goBack}
                disabled={currentQ === 0}
                className={cn(
                  'px-4 py-2.5 rounded-lg text-sm font-medium flex items-center gap-2 transition-all',
                  currentQ === 0
                    ? 'text-text-faint cursor-not-allowed'
                    : 'bg-bg-elevated border border-border-default text-text-primary hover:border-border-hover'
                )}
              >
                <ChevronLeft size={16} /> Back
              </button>

              <button
                onClick={skipQuestion}
                className="px-3 py-2 text-sm text-text-muted hover:text-text-primary transition-colors flex items-center gap-1.5"
              >
                <SkipForward size={14} /> Skip
              </button>

              <button
                onClick={goNext}
                className="px-5 py-2.5 rounded-lg bg-gold text-text-inverse text-sm font-medium hover:brightness-110 transition-all flex items-center gap-2"
              >
                {currentQ === QUESTIONS.length - 1 ? 'Finish & Activate' : 'Next'}
                <ChevronRight size={16} />
              </button>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Completion Screen                                                  */
/* ------------------------------------------------------------------ */

function CompletionScreen({ axioms, predictions }: { axioms: { text: string; confidence: number; source: string }[]; predictions: Prediction[] }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="min-h-[calc(100dvh-56px-48px)] flex flex-col items-center justify-center py-8"
    >
      <div className="w-full max-w-[640px] mx-auto text-center space-y-8">
        {/* Checkmark */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ duration: 0.5, type: 'spring' }}
          className="w-20 h-20 rounded-full bg-green-dim border-2 border-green flex items-center justify-center mx-auto"
        >
          <CheckCircle2 size={40} className="text-green" />
        </motion.div>

        {/* Title */}
        <div>
          <h1 className="font-heading text-4xl font-bold text-text-primary tracking-tight mb-3">Your Trust Profile is Ready</h1>
          <p className="text-sm text-text-muted">The File Intelligence Hub now understands your preferences and boundaries.</p>
        </div>

        {/* Summary Stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="grid grid-cols-3 gap-4"
        >
          <div className="bg-gold-dim border border-gold rounded-xl p-5">
            <div className="flex items-center justify-center gap-2 mb-2">
              <Brain size={18} className="text-gold" />
            </div>
            <p className="text-3xl font-heading font-bold text-gold">{axioms.length}</p>
            <p className="text-xs text-gold/80 mt-1">Axioms Created</p>
          </div>
          <div className="bg-red-dim border border-red rounded-xl p-5">
            <div className="flex items-center justify-center gap-2 mb-2">
              <Lock size={18} className="text-red" />
            </div>
            <p className="text-3xl font-heading font-bold text-red">4</p>
            <p className="text-xs text-red/80 mt-1">Folders Protected</p>
          </div>
          <div className="bg-purple-dim border border-purple rounded-xl p-5">
            <div className="flex items-center justify-center gap-2 mb-2">
              <Target size={18} className="text-purple" />
            </div>
            <p className="text-3xl font-heading font-bold text-purple">{predictions.length}</p>
            <p className="text-xs text-purple/80 mt-1">Predictions Ready</p>
          </div>
        </motion.div>

        {/* Axiom Preview */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="text-left bg-bg-panel border border-border-default rounded-xl p-6"
        >
          <h3 className="font-heading text-lg font-semibold text-text-primary mb-4 flex items-center gap-2">
            <TrendingUp size={18} className="text-gold" /> Top Axioms
          </h3>
          <div className="space-y-3">
            {axioms.slice(0, 5).map((axiom, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.6 + i * 0.05 }}
                className="flex items-center gap-3"
              >
                <div className="w-6 h-6 rounded-full bg-gold-dim flex items-center justify-center shrink-0">
                  <span className="text-[10px] font-mono font-bold text-gold">{i + 1}</span>
                </div>
                <p className="text-sm text-text-muted flex-1">{axiom.text}</p>
                <div className="w-16 h-1.5 bg-bg-elevated rounded-full overflow-hidden shrink-0">
                  <div className="h-full bg-purple rounded-full" style={{ width: `${axiom.confidence}%` }} />
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.9 }}
          className="space-y-3"
        >
          <button className="w-full px-6 py-3.5 rounded-xl bg-gold text-text-inverse text-base font-semibold hover:brightness-110 transition-all flex items-center justify-center gap-2">
            <Sparkles size={18} /> Begin Using System
          </button>
          <button className="w-full px-6 py-2.5 rounded-xl text-sm text-text-muted hover:text-text-primary hover:bg-bg-elevated transition-colors">
            Retake Onboarding
          </button>
          <p className="text-xs text-text-faint">You can always adjust preferences in Settings</p>
        </motion.div>
      </div>
    </motion.div>
  )
}
