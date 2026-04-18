import { useEffect, useRef, useState } from 'react'

const API_BASE = import.meta.env.VITE_API_BASE || ''

function uuid() {
  return 'sess-' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36)
}

function nowTime() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function TypingDots() {
  return (
    <div className="flex items-center gap-1 px-1 py-1">
      <span className="w-2 h-2 rounded-full bg-wa-sub animate-dot-1" />
      <span className="w-2 h-2 rounded-full bg-wa-sub animate-dot-2" />
      <span className="w-2 h-2 rounded-full bg-wa-sub animate-dot-3" />
    </div>
  )
}

function Bubble({ msg }) {
  const mine = msg.role === 'user'
  return (
    <div className={`flex ${mine ? 'justify-end' : 'justify-start'} px-3`}>
      <div
        className={`max-w-[78%] rounded-lg px-3 py-2 shadow-sm text-[14.5px] leading-snug whitespace-pre-wrap
          ${mine ? 'bg-wa-outgoing text-wa-text rounded-tr-sm' : 'bg-wa-incoming text-wa-text rounded-tl-sm'}`}
      >
        {msg.typing ? <TypingDots /> : msg.text}
        {!msg.typing && (
          <div className="text-[10.5px] text-wa-sub text-right mt-1 select-none">
            {msg.time}
          </div>
        )}
      </div>
    </div>
  )
}

export default function App() {
  const [sessionId] = useState(uuid)
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'bot',
      text:
        'Hi! Welcome to Akademi Gemilang 👋\nHow can I help you today?\n\nHai! Selamat datang ke Akademi Gemilang. Apa yang boleh saya bantu?',
      time: nowTime(),
    },
  ])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const scrollRef = useRef(null)

  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages])

  async function send() {
    const text = input.trim()
    if (!text || sending) return
    setInput('')
    setSending(true)

    const userMsg = { id: crypto.randomUUID(), role: 'user', text, time: nowTime() }
    const typingMsg = { id: 'typing', role: 'bot', typing: true }
    setMessages((m) => [...m, userMsg, typingMsg])

    try {
      const res = await fetch(`${API_BASE}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, session_id: sessionId }),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      setMessages((m) =>
        m
          .filter((x) => x.id !== 'typing')
          .concat({
            id: crypto.randomUUID(),
            role: 'bot',
            text: data.reply,
            time: nowTime(),
          }),
      )
    } catch (err) {
      setMessages((m) =>
        m
          .filter((x) => x.id !== 'typing')
          .concat({
            id: crypto.randomUUID(),
            role: 'bot',
            text: '⚠️ Connection error. Please try again.',
            time: nowTime(),
          }),
      )
    } finally {
      setSending(false)
    }
  }

  function onKey(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      send()
    }
  }

  return (
    <div className="min-h-screen w-full flex items-stretch sm:items-center justify-center sm:py-6">
      <div className="w-full max-w-[480px] h-screen sm:h-[92vh] flex flex-col bg-wa-bg shadow-xl sm:rounded-lg overflow-hidden">
        {/* Header */}
        <header className="bg-wa-header text-white px-4 py-3 flex items-center gap-3 shrink-0">
          <div className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center text-xl">
            🎓
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-semibold leading-tight truncate">Akademi Gemilang</div>
            <div className="text-[12px] text-white/80 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-wa-online inline-block" />
              online
            </div>
          </div>
        </header>

        {/* Messages */}
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto py-3 space-y-2 bg-wa-bg bg-wa-pattern"
        >
          {messages.map((m) => (
            <Bubble key={m.id} msg={m} />
          ))}
        </div>

        {/* Input */}
        <div className="bg-wa-inputBg px-3 py-2 flex items-end gap-2 shrink-0">
          <textarea
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKey}
            placeholder="Type a message"
            className="flex-1 resize-none rounded-3xl bg-white px-4 py-2 text-[14.5px] outline-none max-h-28"
          />
          <button
            onClick={send}
            disabled={!input.trim() || sending}
            className="w-10 h-10 rounded-full bg-wa-headerAccent text-white flex items-center justify-center disabled:opacity-50"
            aria-label="Send"
          >
            <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
              <path d="M2.01 21l20.99-9L2.01 3 2 10l15 2-15 2z" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  )
}
