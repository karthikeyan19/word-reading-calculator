import type { CSSProperties } from 'react'

export type KikiMood = 'idle' | 'reading' | 'success' | 'thinking' | 'encouraging' | 'streak'

type KikiProps = {
  mood?: KikiMood
  size?: number
  message?: string
  className?: string
}

export default function Kiki({ mood = 'idle', size = 148, message, className = '' }: KikiProps) {
  return (
    <div className={`kiki-companion kiki-${mood} ${className}`.trim()} style={{ '--kiki-size': `${size}px` } as CSSProperties}>
      {message && <span className="kiki-message">{message}</span>}
      <img
        src={mood === 'reading' ? '/mascot/kiki-reading.svg' : mood === 'success' || mood === 'streak' ? '/mascot/kiki-celebration.svg' : '/mascot/kiki.svg'}
        alt={mood === 'reading' ? 'Kiki putting on reading glasses' : mood === 'success' || mood === 'streak' ? 'Kiki celebrating with wings spread wide' : 'Kiki, the WordsMeter kingfisher mascot'}
        width={size}
        height={size}
      />
    </div>
  )
}
