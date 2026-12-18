import { motion } from 'framer-motion'
import { Construction } from 'lucide-react'

interface PlaceholderPageProps {
  title: string
}

export default function PlaceholderPage({ title }: PlaceholderPageProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] }}
      className="flex items-center justify-center min-h-[60vh]"
    >
      <div className="card-base p-12 text-center max-w-md w-full">
        <div className="w-14 h-14 rounded-full bg-gold-dim flex items-center justify-center mx-auto mb-5">
          <Construction size={24} className="text-gold" />
        </div>
        <h2 className="font-heading text-2xl font-semibold text-text-primary mb-2">
          {title}
        </h2>
        <p className="text-text-muted text-sm mb-1">
          Coming soon
        </p>
        <p className="text-text-faint text-xs font-mono mt-4">
          This page is under construction
        </p>
      </div>
    </motion.div>
  )
}
