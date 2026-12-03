import { useState, type FormEvent } from 'react';
import { Bot, MessageCircle, Send, X } from 'lucide-react';
import { analyzeWithHighThinking } from '../../services/apiService';
import { Spinner } from '../ui/Spinner';

interface Message { role: 'user' | 'assistant'; text: string; }
export function AiChatWidget() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', text: 'Assalam-o-alaikum! Main APK Hub ka AI madadgar hoon. Kisi APK, version, installation ya compatibility ke bare mein poochein.' },
  ]);
  const send = async (event: FormEvent) => {
    event.preventDefault();
    const question = query.trim();
    if (!question || busy) return;
    setQuery('');
    setMessages((items) => [...items, { role: 'user', text: question }]);
    setBusy(true);
    try {
      const history = messages.slice(-8).map((m) => (m.role === 'user' ? 'User: ' : 'Assistant: ') + m.text).join('\n');
      const result = await analyzeWithHighThinking({
        query: question,
        context: 'You are the public customer-support assistant for APK Hub. Answer in the language the visitor uses. Help with APK Hub catalog, app descriptions, Android compatibility, installation and troubleshooting. Do not invent apps, download links, security scans or guarantees. If information is not available, say so.\nConversation so far:\n' + history,
        mode: 'public-advisor',
      });
      setMessages((items) => [...items, { role: 'assistant', text: result.answer }]);
    } catch (error) {
      setMessages((items) => [...items, { role: 'assistant', text: error instanceof Error ? error.message : 'Maazrat, abhi jawab nahi mil saka. Dobara koshish karein.' }]);
    } finally { setBusy(false); }
  };
  return (
    <div className="fixed right-4 bottom-20 md:bottom-6 z-40 flex flex-col items-end gap-3">
      {open && <section className="w-[min( min( calc(100vw - 2rem), 22rem), 22rem)] h-[min(70vh, 34rem)] bg-surface border border-border rounded-2xl shadow-2xl flex flex-col overflow-hidden" aria-label="APK Hub AI chat">
        <header className="flex items-center justify-between p-3 bg-primary text-on-primary">
          <div className="flex items-center gap-2"><Bot size={20}/><div><p className="font-semibold text-sm">APK Hub AI</p><p className="text-xs opacity-80">Aap ke sawalat ke liye</p></div></div>
          <button type="button" onClick={() => setOpen(false)} aria-label="AI chat band karein"><X size={19}/></button>
        </header>
        <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-3">
          {messages.map((m, i) => <div key={i} className={`max-w-[90%] rounded-xl p-3 text-sm whitespace-pre-wrap ${m.role === 'user' ? 'self-end bg-primary text-on-primary' : 'self-start bg-surface-container text-text-primary'}`}>{m.text}</div>)}
          {busy && <div className="self-start flex items-center gap-2 text-sm text-text-secondary"><Spinner size={16}/> Jawab tayyar ho raha hai...</div>}
        </div>
        <form onSubmit={send} className="p-3 border-t border-border flex gap-2">
          <input value={query} onChange={(e) => setQuery(e.target.value)} maxLength={1500} placeholder="Apna sawal likhein..." className="min-w-0 flex-1 rounded-lg border border-border bg-surface px-3 py-2 text-sm" />
          <button type="submit" disabled={busy || !query.trim()} aria-label="Sawal bhejein" className="rounded-lg bg-primary text-on-primary px-3 disabled:opacity-50"><Send size={18}/></button>
        </form>
      </section>}
      <button type="button" onClick={() => setOpen((v) => !v)} className="rounded-full shadow-lg bg-primary text-on-primary px-4 py-3 inline-flex items-center gap-2 font-semibold"><MessageCircle size={20}/><span>AI se poochein</span></button>
    </div>
  );
}
