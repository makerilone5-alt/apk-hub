import { useState, type FormEvent } from 'react';
import { BrainCircuit, Sparkles } from 'lucide-react';
import { analyzeWithHighThinking } from '../../services/apiService';
import { Modal } from '../ui/Modal';
import { Spinner } from '../ui/Spinner';

interface AiThinkingAdvisorModalProps {
  open: boolean;
  onBand karein: () => void;
  title?: string;
  placeholder?: string;
  context?: string;
  mode?: 'public-advisor' | 'admin-triage';
  suggestedQueries?: string[];
}

export function AiThinkingAdvisorModal({
  open,
  onBand karein,
  title = 'APK Compatibility & Safety Advisor',
  placeholder = 'Ask a complex question about Android version compatibility, permissions, or troubleshooting...',
  context,
  mode = 'public-advisor',
  suggestedQueries = [],
}: AiThinkingAdvisorModalProps) {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [answer, setAnswer] = useState<string | null>(null);

  const runQuery = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setLoading(true);
    setError(null);
    setAnswer(null);
    try {
      const res = await analyzeWithHighThinking({
        query: trimmed,
        context,
        mode,
      });
      setAnswer(res.answer);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI tajziya mukammal nahi ho saka.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    runQuery(query);
  };

  return (
    <Modal open={open} onBand karein={onBand karein} title={title} maxWidthClass="max-w-[36rem]">
      <div className="flex flex-col gap-md">
        <div className="flex items-center gap-xs text-label-sm text-primary bg-primary-soft px-3 py-1.5 rounded-lg self-start">
          <BrainCircuit size={15} aria-hidden="true" />
          <span>Gehra Tajziya Mode</span>
        </div>

        {suggestedQueries.length > 0 && (
          <div className="flex flex-wrap gap-xs">
            {suggestedQueries.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => {
                  setQuery(suggestion);
                  runQuery(suggestion);
                }}
                className="text-left px-3 py-1.5 rounded-lg border border-border bg-surface-dim hover:border-primary hover:bg-primary-soft text-label-sm text-text-secondary hover:text-primary transition-colors duration-state-change cursor-pointer"
              >
                {suggestion}
              </button>
            ))}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-sm">
          <textarea
            rows={3}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={placeholder}
            className="w-full rounded-lg border border-border bg-surface px-3.5 py-2.5 font-body text-body-sm text-text-primary placeholder:text-text-muted focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
          />
          <div className="flex items-center justify-end gap-sm">
            <button
              type="button"
              onClick={onBand karein}
              className="px-4 py-2 rounded-lg border border-border font-label text-label-lg text-text-primary cursor-pointer"
            >
              Band karein
            </button>
            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="inline-flex items-center gap-xs px-4 py-2 rounded-lg bg-primary hover:bg-primary-dark text-on-primary font-label text-label-lg disabled:opacity-60 cursor-pointer"
            >
              {loading ? <Spinner size={16} /> : <Sparkles size={16} />}
              <span>{loading ? 'Gehra tajziya ho raha hai...' : 'Sawal ka jawab hasil karein'}</span>
            </button>
          </div>
        </form>

        {error && (
          <div className="p-3 rounded-lg bg-error-bg border border-error/30 text-error font-body text-body-sm">
            {error}
          </div>
        )}

        {answer && (
          <div className="p-md rounded-xl bg-surface-dim border border-border max-h-72 overflow-y-auto">
            <p className="font-body text-body-sm text-text-primary whitespace-pre-wrap leading-relaxed">
              {answer}
            </p>
          </div>
        )}
      </div>
    </Modal>
  );
}
