import { useEffect, useMemo, useState } from 'react'
import Kiki from './components/Kiki'

const readingPassage = "A good book can take us to places we have never visited and introduce us to people we may never meet. Reading regularly helps us learn new ideas, improve our vocabulary, and understand the world from different perspectives. Even a few minutes of focused reading each day can become a valuable habit. The important thing is to choose something that interests you and enjoy the process without rushing through every page.";

type DailyChallenge = { date: string; title: string; difficulty: number; passage: string; wordCount?: number };

function istDateKey(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date)
}

function previousDateKey(dateKey: string) {
  const date = new Date(`${dateKey}T00:00:00+05:30`)
  date.setDate(date.getDate() - 1)
  return istDateKey(date)
}

function readSavedStreak() {
  try {
    const saved = JSON.parse(localStorage.getItem('wordsmeter-kiki-streak-v1') || '{}')
    return typeof saved.count === 'number' && typeof saved.lastDate === 'string' ? saved : { count: 0, lastDate: '' }
  } catch {
    return { count: 0, lastDate: '' }
  }
}

function duration(words: number, wpm: number) {
  const seconds = Math.ceil(words / Math.max(1, wpm) * 60)
  return seconds < 60 ? `${seconds} sec` : `${Math.floor(seconds / 60)} min${seconds % 60 ? ` ${seconds % 60} sec` : ''}`
}

export default function App() {
  const [theme, setTheme] = useState<'white' | 'dark' | 'night' | 'christmas'>(() => {
    const themeDefaultApplied = localStorage.getItem('reading-theme-christmas-default-v1')
    if (!themeDefaultApplied) {
      localStorage.setItem('reading-theme-christmas-default-v1', '1')
      localStorage.setItem('reading-theme', 'christmas')
      return 'christmas'
    }
    const savedTheme = localStorage.getItem('reading-theme')
    return savedTheme === 'white' || savedTheme === 'dark' || savedTheme === 'night' || savedTheme === 'christmas'
      ? savedTheme
      : 'christmas'
  })
  const [text, setText] = useState('')
  const [readingWpm, setReadingWpm] = useState(225)
  const [speakingWpm, setSpeakingWpm] = useState(130)
  const [copied, setCopied] = useState(false)
  const [activeTab, setActiveTab] = useState<'counter' | 'test'>('counter')
  const [testPassage, setTestPassage] = useState(readingPassage)
  const [testMode, setTestMode] = useState<'daily' | 'custom'>('daily')
  const [dailyChallenge, setDailyChallenge] = useState<DailyChallenge | null>(null)
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const [resultSeconds, setResultSeconds] = useState<number | null>(null)
  const [thinking, setThinking] = useState(false)
  const [dailyStreak, setDailyStreak] = useState(() => readSavedStreak().count as number)
  const passageWords = testPassage.trim().split(/\s+/).length
  useEffect(() => {
    let cancelled = false
    fetch('/daily-challenge.json', { cache: 'no-store' })
      .then(response => { if (!response.ok) throw new Error('Daily challenge unavailable'); return response.json() })
      .then((challenge: DailyChallenge) => {
        if (cancelled || !challenge?.passage || !challenge?.date) return
        setDailyChallenge(challenge)
        if (testMode === 'daily' && startedAt === null) setTestPassage(challenge.passage)
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [testMode, startedAt])
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    document.body.setAttribute('data-theme', theme)
    localStorage.setItem('reading-theme', theme)
  }, [theme])
  useEffect(() => {
    if (startedAt === null) return
    const tick = () => setElapsed(Math.floor((Date.now() - startedAt) / 1000))
    tick()
    const timer = window.setInterval(tick, 250)
    return () => window.clearInterval(timer)
  }, [startedAt])
  const clock = (seconds: number) =>
    `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
  const words = useMemo(() => { const value = text.trim(); return value ? (value.match(/\S+/g) ?? []).length : 0 }, [text])
  const characters = text.length
  const noSpaces = text.replace(/\s/g, '').length
  const sentences = useMemo(() => { const matches = text.trim().match(/[^.!?]+[.!?]+|[^.!?]+$/g); return matches ? matches.filter(s => s.trim()).length : 0 }, [text])
  const paragraphs = text.trim() ? text.trim().split(/\n\s*\n/).filter(p => p.trim()).length : 0
  const scoreWpm = resultSeconds !== null ? Math.round(passageWords / (resultSeconds / 60)) : 0
  const kikiMood = startedAt !== null ? 'reading' : resultSeconds !== null ? (testMode === 'daily' && dailyStreak >= 2 ? 'streak' : 'success') : thinking ? 'thinking' : (activeTab === 'counter' && text.trim() ? 'encouraging' : 'idle')
  const kikiMessage = startedAt !== null ? 'You’ve got this!' : resultSeconds !== null ? (kikiMood === 'streak' ? `🔥 ${dailyStreak}-day streak!` : 'Wonderful reading!') : thinking ? 'Let’s get ready…' : activeTab === 'test' ? 'Ready when you are!' : text.trim() ? 'Great words!' : 'Ready to grow?'
  const scoreCaption = 'I just completed a reading speed test: ' + scoreWpm + ' WPM in ' + clock(resultSeconds ?? 0) + '! Test your reading speed: https://wordsmeter.com/'
  function showThinking() {
    setThinking(true)
    window.setTimeout(() => setThinking(false), 1400)
  }
  function recordDailyCompletion() {
    if (testMode !== 'daily') return
    const today = istDateKey()
    const saved = readSavedStreak()
    if (saved.lastDate === today) {
      setDailyStreak(saved.count)
      return
    }
    const nextCount = saved.lastDate === previousDateKey(today) ? saved.count + 1 : 1
    localStorage.setItem('wordsmeter-kiki-streak-v1', JSON.stringify({ count: nextCount, lastDate: today }))
    setDailyStreak(nextCount)
  }
  function downloadScoreImage() {
    if (resultSeconds === null) return
    const canvas = document.createElement('canvas')
    canvas.width = 1200; canvas.height = 630
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const mascot = new Image()
    mascot.onload = () => {
      const gradient = ctx.createLinearGradient(0, 0, 1200, 630)
      gradient.addColorStop(0, '#173b30'); gradient.addColorStop(1, '#0d211b')
      ctx.fillStyle = gradient; ctx.fillRect(0, 0, 1200, 630)
      ctx.fillStyle = '#e7bd6b'; ctx.fillRect(64, 68, 8, 494)
      ctx.fillStyle = '#fff4df'; ctx.font = '800 42px Georgia'; ctx.fillText('words', 105, 112)
      ctx.fillStyle = '#e7bd6b'; ctx.fillText('meter.', 235, 112)
      ctx.fillStyle = '#d5dfd0'; ctx.font = '700 22px Arial'; ctx.fillText('MY READING SPEED', 105, 190)
      ctx.fillStyle = '#f3cf58'; ctx.font = '800 142px Arial'; ctx.fillText(String(scoreWpm), 98, 360)
      ctx.font = '700 40px Arial'; ctx.fillText('WPM', 380, 355)
      ctx.fillStyle = '#fff4df'; ctx.font = '500 25px Arial'
      ctx.fillText('Time: ' + clock(resultSeconds), 105, 440)
      ctx.fillText('Passage: ' + passageWords.toLocaleString() + ' words', 340, 440)
      ctx.fillStyle = '#d5dfd0'; ctx.font = '500 22px Arial'; ctx.fillText('Take the test yourself · wordsmeter.com', 105, 535)
      ctx.drawImage(mascot, 710, 130, 410, 450)
      canvas.toBlob(blob => {
        if (!blob) return
        const url = URL.createObjectURL(blob); const link = document.createElement('a')
        link.href = url; link.download = 'my-wordsmeter-reading-score.png'; link.click(); URL.revokeObjectURL(url)
      }, 'image/png')
    }
    mascot.onerror = () => {
      ctx.fillStyle = '#173b30'; ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.fillStyle = '#fff4df'; ctx.font = '800 42px Georgia'; ctx.fillText('words meter.', 100, 110)
      ctx.fillStyle = '#f3cf58'; ctx.font = '800 130px Arial'; ctx.fillText(scoreWpm + ' WPM', 100, 330)
      ctx.fillStyle = '#fff4df'; ctx.font = '24px Arial'; ctx.fillText('Take the test yourself · wordsmeter.com', 100, 520)
      canvas.toBlob(blob => {
        if (!blob) return
        const url = URL.createObjectURL(blob); const link = document.createElement('a')
        link.href = url; link.download = 'my-wordsmeter-reading-score.png'; link.click(); URL.revokeObjectURL(url)
      }, 'image/png')
    }
    mascot.src = '/mascot/kiki-celebration.svg'
  }
  function shareScore(network: 'x' | 'facebook' | 'threads' | 'instagram') {
    if (network === 'instagram') {
      downloadScoreImage(); navigator.clipboard?.writeText(scoreCaption).catch(() => {})
      window.open('https://www.instagram.com/', '_blank', 'noopener,noreferrer'); return
    }
    const urls = {
      x: 'https://twitter.com/intent/tweet?text=' + encodeURIComponent(scoreCaption),
      facebook: 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent('https://wordsmeter.com/') + '&quote=' + encodeURIComponent(scoreCaption),
      threads: 'https://www.threads.net/intent/post?text=' + encodeURIComponent(scoreCaption)
    }
    window.open(urls[network], '_blank', 'noopener,noreferrer')
  }
  async function copy() {
    await navigator.clipboard.writeText(`Words: ${words}\nCharacters: ${characters}\nCharacters without spaces: ${noSpaces}\nSentences: ${sentences}\nParagraphs: ${paragraphs}\nReading time: ${duration(words, readingWpm)}\nSpeaking time: ${duration(words, speakingWpm)}`)
    setCopied(true); window.setTimeout(() => setCopied(false), 1600)
  }
  return <div className="shell">
    <header className="top"><div className="brand"><img className="brand-icon" src="/wordsmeter-icon.svg" alt="" /><span className="brand-word">words</span><span className="brand-meter">meter.</span></div><div className="header-right"><a className="support-link" href="https://buymeacoffee.com/karthikeyana" target="_blank" rel="noopener noreferrer" aria-label="Support WordsMeter on Buy Me a Coffee">☕ Support</a><div className="theme-switch" role="group" aria-label="Choose colour theme"><button className={theme === 'white' ? 'selected' : ''} onClick={() => setTheme('white')} aria-label="White theme" title="White theme"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></svg></button><button className={theme === 'dark' ? 'selected' : ''} onClick={() => setTheme('dark')} aria-label="Dark theme" title="Dark theme"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5 8.5 8.5 0 1 0 20.5 14.2Z"/></svg></button><button className={theme === 'night' ? 'selected' : ''} onClick={() => setTheme('night')} aria-label="Night reading theme" title="Night reading theme"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21V5.5Z"/><path d="M4 5.5V21m4-14h8m-8 4h8"/></svg></button><button className={theme === 'christmas' ? 'selected' : ''} onClick={() => setTheme('christmas')} aria-label="Christmas theme" title="Christmas theme"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 9.5 7h5L12 2Zm-4 6-3 5h14l-3-5H8Zm-4 7-2 4h20l-2-4H4Zm6 5v2h4v-2"/></svg></button></div><span className="pill">Free · No sign-up</span></div></header>
    <section className="hero"><div className="hero-inner"><div className="hero-copy"><h1>Word Counter</h1><p>Count words, characters and reading time.</p><p className="daily-promo">Build your reading speed one day at a time. Take a fresh challenge daily, track your words per minute (WPM), and watch your progress improve with consistent practice.</p></div><Kiki mood={kikiMood} size={156} message={kikiMessage} /></div></section>
    <nav className="tool-tabs" aria-label="Calculator tools">
      <button className={activeTab === 'counter' ? 'active' : ''} onClick={() => { setActiveTab('counter'); showThinking() }}>Word counter</button>
      <button className={activeTab === 'test' ? 'active' : ''} onClick={() => { setActiveTab('test'); showThinking() }}>Reading test</button>
    </nav>
    {activeTab === 'counter' && <>
    <div className="layout"><section className="panel editor"><div className="label">Your text</div><textarea value={text} onChange={e => setText(e.target.value)} placeholder="Start typing or paste your text here…" spellCheck /><div className="muted">{characters.toLocaleString()} characters · Text stays in your browser</div><div className="editor-actions"><button className="btn" disabled={!text.trim()} onClick={() => { setTestMode('custom'); setTestPassage(text.trim()); setElapsed(0); setResultSeconds(null); setStartedAt(null); setActiveTab('test'); showThinking() }}>Create reading test</button></div></section>
      <aside className="stats"><section className="panel"><div className="label">WORD COUNT</div><div className="number">{words.toLocaleString()}</div><div className="muted">words in your text</div><div className="statgrid"><div><strong>{characters.toLocaleString()}</strong><small>Characters</small></div><div><strong>{noSpaces.toLocaleString()}</strong><small>No spaces</small></div></div></section>
        <section className="panel"><div className="label">TIME ESTIMATES</div><div className="time"><span>Reading time</span><strong>{duration(words, readingWpm)}</strong></div><div className="speed"><label>Reading speed <b>{readingWpm} WPM</b></label><input type="range" min="100" max="500" step="5" value={readingWpm} onChange={e => setReadingWpm(Number(e.target.value))}/></div><div className="time"><span>Speaking time</span><strong>{duration(words, speakingWpm)}</strong></div><div className="speed"><label>Speaking speed <b>{speakingWpm} WPM</b></label><input type="range" min="80" max="220" step="5" value={speakingWpm} onChange={e => setSpeakingWpm(Number(e.target.value))}/></div></section></aside>
    </div>
    </>}
    {activeTab === 'test' && <section className="panel reading-test">
      <div className="daily-challenge-bar">
        <div className="daily-challenge-copy">
          <div className="eyebrow">{testMode === 'daily' ? 'DAILY CHALLENGE' : 'CUSTOM READING PRACTICE'}</div>
          <h3>{testMode === 'daily' ? (dailyChallenge?.title ?? 'Daily reading challenge') : 'Your custom passage'}</h3>
          {testMode === 'daily' && dailyChallenge && <p>{new Date(dailyChallenge.date + 'T00:00:00+05:30').toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>}
          {testMode === 'daily' && !dailyChallenge && <p>A fresh passage every day. Your daily challenge is loading.</p>}
        </div>
        <div className="daily-challenge-actions">
          {testMode === 'custom' && dailyChallenge && <button className="btn secondary" onClick={() => { setTestMode('daily'); setTestPassage(dailyChallenge.passage); setElapsed(0); setResultSeconds(null); setStartedAt(null) }}>Today's challenge</button>}
          {testMode === 'daily' && <span className="difficulty-pill" aria-label={`Difficulty ${dailyChallenge?.difficulty ?? 0} out of 5`}>Difficulty&nbsp; {Array.from({ length: 5 }, (_, i) => <span key={i} aria-hidden="true" className={i < (dailyChallenge?.difficulty ?? 0) ? 'difficulty-star filled' : 'difficulty-star'}>★</span>)}</span>}
        </div>
      </div>
      <div className="reading-head">
        <div><div className="eyebrow">PRACTICE & MEASURE</div><h2>Reading speed test</h2><p>Read this paragraph at your natural pace. Start the timer and stop when you finish.</p></div>
        <strong className="reading-clock">{clock(elapsed)}</strong>
      </div>
      <div className="passage">{testPassage}</div>
      <div className="reading-meta">{passageWords} words</div>
      <div className="reading-actions">
        {startedAt === null
          ? <button className="btn" onClick={() => { setElapsed(0); setResultSeconds(null); setStartedAt(Date.now()); setThinking(false) }}>{resultSeconds === null ? 'Start reading' : 'Try again'}</button>
          : <button className="btn" onClick={() => { const seconds = Math.max(1, Math.ceil((Date.now() - startedAt) / 1000)); setElapsed(seconds); setResultSeconds(seconds); setStartedAt(null); recordDailyCompletion() }}>Finish reading</button>}
        {resultSeconds !== null && <button className="btn secondary" onClick={() => { setElapsed(0); setResultSeconds(null) }}>Reset</button>}
      </div>
      {resultSeconds !== null && <>
        <div className="reading-result"><small>YOUR READING SPEED</small><strong>{scoreWpm} WPM</strong><span>Time taken: {clock(resultSeconds)}</span></div>
        <section className="score-share">
          <div className="score-share-heading"><div><div className="eyebrow">YOUR RESULT CARD</div><h3>Share your reading score</h3><p>Preview your score card, then download it or share your result.</p></div></div>
          <div className="score-card-preview">
            <div className="score-card-brand">words <span>meter.</span></div>
            <div className="score-card-kicker">MY READING SPEED</div>
            <div className="score-card-number">{scoreWpm}<small>WPM</small></div>
            <div className="score-card-meta"><span>Time <b>{clock(resultSeconds)}</b></span><span>Passage <b>{passageWords} words</b></span></div>
            <div className="score-card-footer">Take the test yourself · wordsmeter.com</div><img className="score-card-kiki" src="/mascot/kiki-celebration.svg" alt="Kiki celebrating with wings spread" />
          </div>
          <button className="btn score-download" onClick={downloadScoreImage}>Download score image</button>
          <div className="share-buttons">
            <button className="share-btn" onClick={() => shareScore('x')}>𝕏 <span>Share on X</span></button>
            <button className="share-btn" onClick={() => shareScore('facebook')}>f <span>Facebook</span></button>
            <button className="share-btn" onClick={() => shareScore('instagram')}>◎ <span>Instagram</span></button>
            <button className="share-btn" onClick={() => shareScore('threads')}>@ <span>Threads</span></button>
          </div>
          <p className="share-note">Instagram: the score image downloads and your caption is copied. Add the image to your Instagram post or story.</p>
        </section>
      </>}
    </section>}
    {activeTab === 'counter' && <div className="details"><div className="detail"><strong>{sentences}</strong><span>Sentences</span></div><div className="detail"><strong>{paragraphs}</strong><span>Paragraphs</span></div><div className="detail"><strong>{words ? (words / Math.max(1, paragraphs)).toFixed(1) : '0'}</strong><span>Words / paragraph</span></div><button className="detail" style={{textAlign:'left',border:'1px solid #e9edf3',cursor:'pointer'}} onClick={copy}><strong>{copied ? 'Copied!' : 'Copy stats'}</strong><span>Copy your results</span></button></div>
    }
    <footer className="footer">Scribe · Words have a story.</footer>
  </div>
}
