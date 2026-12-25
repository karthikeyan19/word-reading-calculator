import { useEffect, useMemo, useState } from 'react'

const readingPassage = "A good book can take us to places we have never visited and introduce us to people we may never meet. Reading regularly helps us learn new ideas, improve our vocabulary, and understand the world from different perspectives. Even a few minutes of focused reading each day can become a valuable habit. The important thing is to choose something that interests you and enjoy the process without rushing through every page.";

function duration(words: number, wpm: number) {
  const seconds = Math.ceil(words / Math.max(1, wpm) * 60)
  return seconds < 60 ? `${seconds} sec` : `${Math.floor(seconds / 60)} min${seconds % 60 ? ` ${seconds % 60} sec` : ''}`
}

export default function App() {
  const [theme, setTheme] = useState<'white' | 'dark' | 'night'>(() => (localStorage.getItem('reading-theme') as 'white' | 'dark' | 'night') || 'white')
  const [text, setText] = useState('')
  const [readingWpm, setReadingWpm] = useState(225)
  const [speakingWpm, setSpeakingWpm] = useState(130)
  const [copied, setCopied] = useState(false)
  const [activeTab, setActiveTab] = useState<'counter' | 'test'>('counter')
  const [testPassage, setTestPassage] = useState(readingPassage)
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const [resultSeconds, setResultSeconds] = useState<number | null>(null)
  const passageWords = testPassage.trim().split(/\s+/).length
  useEffect(() => {\n    document.documentElement.setAttribute('data-theme', theme)\n    document.body.setAttribute('data-theme', theme)\n    localStorage.setItem('reading-theme', theme)\n  }, [theme])\n  useEffect(() => {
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
  async function copy() {
    await navigator.clipboard.writeText(`Words: ${words}\nCharacters: ${characters}\nCharacters without spaces: ${noSpaces}\nSentences: ${sentences}\nParagraphs: ${paragraphs}\nReading time: ${duration(words, readingWpm)}\nSpeaking time: ${duration(words, speakingWpm)}`)
    setCopied(true); window.setTimeout(() => setCopied(false), 1600)
  }
  return <div className="shell">
    <header className="top"><div className="brand">everyday<span>tools</span></div><div className="header-right"><div className="theme-switch" role="group" aria-label="Choose colour theme"><button className={theme === 'white' ? 'selected' : ''} onClick={() => setTheme('white')} aria-label="White theme" title="White theme"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></svg></button><button className={theme === 'dark' ? 'selected' : ''} onClick={() => setTheme('dark')} aria-label="Dark theme" title="Dark theme"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5 8.5 8.5 0 1 0 20.5 14.2Z"/></svg></button><button className={theme === 'night' ? 'selected' : ''} onClick={() => setTheme('night')} aria-label="Night reading theme" title="Night reading theme"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21V5.5Z"/><path d="M4 5.5V21m4-14h8m-8 4h8"/></svg></button></div><span className="pill">Free · No sign-up</span></div></header>
    <section className="hero"><div className="eyebrow">WRITING TOOL</div><h1>Word counter & <span>reading time</span></h1><p>Understand your text at a glance. Count words, check reading time and get the details that matter.</p></section>
    <nav className="tool-tabs" aria-label="Calculator tools">
      <button className={activeTab === 'counter' ? 'active' : ''} onClick={() => setActiveTab('counter')}>Word counter</button>
      <button className={activeTab === 'test' ? 'active' : ''} onClick={() => setActiveTab('test')}>Reading test</button>
    </nav>
    {activeTab === 'counter' && <>
    <div className="layout"><section className="panel editor"><div className="label">Your text</div><textarea value={text} onChange={e => setText(e.target.value)} placeholder="Start typing or paste your text here…" spellCheck /><div className="muted">{characters.toLocaleString()} characters · Text stays in your browser</div><div className="editor-actions"><button className="btn" disabled={!text.trim()} onClick={() => { setTestPassage(text.trim()); setElapsed(0); setResultSeconds(null); setStartedAt(null); setActiveTab('test') }}>Create reading test</button></div></section>
      <aside className="stats"><section className="panel"><div className="label">WORD COUNT</div><div className="number">{words.toLocaleString()}</div><div className="muted">words in your text</div><div className="statgrid"><div><strong>{characters.toLocaleString()}</strong><small>Characters</small></div><div><strong>{noSpaces.toLocaleString()}</strong><small>No spaces</small></div></div></section>
        <section className="panel"><div className="label">TIME ESTIMATES</div><div className="time"><span>Reading time</span><strong>{duration(words, readingWpm)}</strong></div><div className="speed"><label>Reading speed <b>{readingWpm} WPM</b></label><input type="range" min="100" max="500" step="5" value={readingWpm} onChange={e => setReadingWpm(Number(e.target.value))}/></div><div className="time"><span>Speaking time</span><strong>{duration(words, speakingWpm)}</strong></div><div className="speed"><label>Speaking speed <b>{speakingWpm} WPM</b></label><input type="range" min="80" max="220" step="5" value={speakingWpm} onChange={e => setSpeakingWpm(Number(e.target.value))}/></div></section></aside>
    </div>
    </>}
    {activeTab === 'test' && <section className="panel reading-test">
      <div className="reading-head">
        <div><div className="eyebrow">PRACTICE & MEASURE</div><h2>Reading speed test</h2><p>Read this paragraph at your natural pace. Start the timer and stop when you finish.</p></div>
        <strong className="reading-clock">{clock(elapsed)}</strong>
      </div>
      <div className="passage">{testPassage}</div>
      <div className="reading-meta">{passageWords} words</div>
      <div className="reading-actions">
        {startedAt === null
          ? <button className="btn" onClick={() => { setElapsed(0); setResultSeconds(null); setStartedAt(Date.now()) }}>{resultSeconds === null ? 'Start reading' : 'Try again'}</button>
          : <button className="btn" onClick={() => { const seconds = Math.max(1, Math.ceil((Date.now() - startedAt) / 1000)); setElapsed(seconds); setResultSeconds(seconds); setStartedAt(null) }}>Finish reading</button>}
        {resultSeconds !== null && <button className="btn secondary" onClick={() => { setElapsed(0); setResultSeconds(null) }}>Reset</button>}
      </div>
      {resultSeconds !== null && <div className="reading-result"><small>YOUR READING SPEED</small><strong>{Math.round(passageWords / (resultSeconds / 60))} WPM</strong><span>Time taken: {clock(resultSeconds)}</span></div>}
    </section>}
    {activeTab === 'counter' && <div className="details"><div className="detail"><strong>{sentences}</strong><span>Sentences</span></div><div className="detail"><strong>{paragraphs}</strong><span>Paragraphs</span></div><div className="detail"><strong>{words ? (words / Math.max(1, paragraphs)).toFixed(1) : '0'}</strong><span>Words / paragraph</span></div><button className="detail" style={{textAlign:'left',border:'1px solid #e9edf3',cursor:'pointer'}} onClick={copy}><strong>{copied ? 'Copied!' : 'Copy stats'}</strong><span>Copy your results</span></button></div>
    }
    <footer className="footer">Useful little tools for everyday life. · Made to keep things simple.</footer>
  </div>
}
