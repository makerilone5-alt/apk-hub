import { useEffect, useMemo, useState } from 'react';
import { BrainCircuit, Inbox } from 'lucide-react';
import type { ApkRequest } from '../../types';
import {
  bulkDelete KareinRequests,
  deleteRequest,
  getAllRequests,
  updateRequestStatus,
} from '../../services/apiService';
import { AdminShell } from '../../components/layout/AdminShell';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { Spinner } from '../../components/ui/Spinner';
import { Toast } from '../../components/ui/Toast';
import { AiThinkingAdvisorModal } from '../../components/apk/AiThinkingAdvisorModal';
import { useToast } from '../../hooks/useToast';
import { formatShortDate } from '../../utils/formatters';

export function AdminRequestsPage() {
  const [requests, setRequests] = useState<ApkRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'new' | 'reviewed'>('all');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [deleteTarget, setDelete KareinTarget] = useState<ApkRequest | null>(null);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const { toast, showToast, dismissToast } = useToast();

  const loadRequests = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAllRequests();
      setRequests(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load requests.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequests();
  }, []);

  const counts = useMemo(() => {
    const newCount = requests.filter((r) => r.status === 'new').length;
    const reviewedCount = requests.filter((r) => r.status === 'reviewed').length;
    return { all: requests.length, new: newCount, reviewed: reviewedCount };
  }, [requests]);

  const filteredRequests = useMemo(() => {
    if (filter === 'all') return requests;
    return requests.filter((r) => r.status === filter);
  }, [requests, filter]);

  const handleMarkJaiza Liya Gaya = async (req: ApkRequest) => {
    try {
      const updated = await updateRequestStatus(req.id, 'reviewed');
      setRequests((prev) => prev.map((r) => (r.id === req.id ? updated : r)));
      showToast(`Marked ${req.app_name} as reviewed`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update status.', 'error');
    }
  };

  const handleConfirmDelete Karein = async () => {
    if (!deleteTarget) return;
    try {
      await deleteRequest(deleteTarget.id);
      setRequests((prev) => prev.filter((r) => r.id !== deleteTarget.id));
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(deleteTarget.id);
        return next;
      });
      showToast(`Delete Kareind request for ${deleteTarget.app_name}`, 'success');
      setDelete KareinTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete Karein failed.', 'error');
    }
  };

  const handleBulkDelete Karein = async () => {
    if (selectedIds.size === 0) return;
    try {
      const ids = Array.from(selectedIds);
      await bulkDelete KareinRequests(ids);
      setRequests((prev) => prev.filter((r) => !selectedIds.has(r.id)));
      setSelectedIds(new Set());
      showToast(`Delete Kareind ${ids.length} selected request(s)`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Bulk delete failed.', 'error');
    }
  };

  const allVisibleSelected =
    filteredRequests.length > 0 && filteredRequests.every((r) => selectedIds.has(r.id));

  const toggleAllVisible = () => {
    if (allVisibleSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredRequests.map((r) => r.id)));
    }
  };

  const toggleRow = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const requestsContext = useMemo(() => {
    return requests
      .map(
        (r) =>
          `- ${r.app_name} [${r.category || 'Other'}] (${r.status}): ${r.notes || 'No notes'} ${
            r.store_link ? `Link: ${r.store_link}` : ''
          }`,
      )
      .join('\n');
  }, [requests]);

  return (
    <AdminShell
      activeSection="requests"
      mobileTitle="APK ki Darkhwastein"
      mobileBackTo="/admin/dashboard"
      mobileRightAction={
        <button
          type="button"
          onClick={() => setAiModalOpen(true)}
          aria-label="AI Jaiza"
          className="px-2.5 py-1.5 rounded-lg bg-primary-soft text-primary font-label text-label-sm shrink-0 cursor-pointer"
        >
          AI Jaiza
        </button>
      }
    >
      <div className="p-md md:p-xl flex flex-col gap-md md:gap-lg">
        <div className="hidden md:flex items-center justify-between gap-md">
          <h1 className="font-headline text-headline-lg text-text-primary">APK ki Darkhwastein</h1>
          <div className="flex items-center gap-sm">
            <button
              type="button"
              onClick={() => setAiModalOpen(true)}
              className="inline-flex items-center gap-xs px-4 py-2 rounded-lg bg-primary-soft text-primary hover:bg-primary hover:text-on-primary font-label text-label-sm transition-colors duration-state-change cursor-pointer"
            >
              <BrainCircuit size={16} aria-hidden="true" />
              <span>AI se Darkhwaston ka Jaiza</span>
            </button>
            <button
              type="button"
              disabled={selectedIds.size === 0}
              onClick={handleBulkDelete Karein}
              className="px-4 py-2 rounded-lg border border-error text-error hover:bg-error-bg font-label text-label-sm disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              Delete Karein Selected{selectedIds.size > 0 ? ` (${selectedIds.size})` : ''}
            </button>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-sm overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-3.5 md:px-4 py-1.5 md:py-2 rounded-full font-label text-label-sm shrink-0 cursor-pointer ${
              filter === 'all'
                ? 'bg-primary text-on-primary'
                : 'bg-surface border border-border text-text-secondary hover:text-text-primary'
            }`}
          >
            All ({counts.all})
          </button>
          <button
            type="button"
            onClick={() => setFilter('new')}
            className={`px-3.5 md:px-4 py-1.5 md:py-2 rounded-full font-label text-label-sm shrink-0 cursor-pointer ${
              filter === 'new'
                ? 'bg-primary text-on-primary'
                : 'bg-surface border border-border text-text-secondary hover:text-text-primary'
            }`}
          >
            Nayi ({counts.new})
          </button>
          <button
            type="button"
            onClick={() => setFilter('reviewed')}
            className={`px-3.5 md:px-4 py-1.5 md:py-2 rounded-full font-label text-label-sm shrink-0 cursor-pointer ${
              filter === 'reviewed'
                ? 'bg-primary text-on-primary'
                : 'bg-surface border border-border text-text-secondary hover:text-text-primary'
            }`}
          >
            Jaiza Liya Gaya ({counts.reviewed})
          </button>
        </div>

        {error && (
          <div className="p-md rounded-xl bg-error-bg border border-error/30 text-error font-body text-body-sm">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-2xl gap-sm text-text-secondary">
            <Spinner size={22} />
            <span className="font-body text-body-sm">Darkhwastein load ho rahi hain...</span>
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="bg-surface border border-border rounded-xl p-2xl text-center flex flex-col items-center gap-sm">
            <div className="w-12 h-12 rounded-full bg-surface-container text-text-secondary flex items-center justify-center">
              <Inbox size={24} aria-hidden="true" />
            </div>
            <h2 className="font-title text-title-md text-text-primary">Abhi koi darkhwast nahi aayi.</h2>
            <p className="font-body text-body-sm text-text-secondary">
              User APK requests submitted from the public page will appear here.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block bg-surface border border-border rounded-xl overflow-hidden shadow-[0_2px_12px_rgba(0,0,0,0.07)]">
              <table className="w-full text-left border-collapse">
                <thead className="bg-surface-dim border-b border-border">
                  <tr>
                    <th scope="col" className="px-4 py-3 w-10">
                      <input
                        type="checkbox"
                        checked={allVisibleSelected}
                        onChange={toggleAllVisible}
                        aria-label="Tamam darkhwastein select karein"
                        className="rounded border-border text-primary focus:ring-primary"
                      />
                    </th>
                    <th className="px-4 py-3 font-label text-label-sm text-text-secondary uppercase tracking-wider">
                      App Name
                    </th>
                    <th className="px-4 py-3 font-label text-label-sm text-text-secondary uppercase tracking-wider">
                      Category
                    </th>
                    <th className="px-4 py-3 font-label text-label-sm text-text-secondary uppercase tracking-wider">
                      Drive/Store Link
                    </th>
                    <th className="px-4 py-3 font-label text-label-sm text-text-secondary uppercase tracking-wider">
                      Message
                    </th>
                    <th className="px-4 py-3 font-label text-label-sm text-text-secondary uppercase tracking-wider">
                      Date
                    </th>
                    <th className="px-4 py-3 font-label text-label-sm text-text-secondary uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-4 py-3 font-label text-label-sm text-text-secondary uppercase tracking-wider text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {filteredRequests.map((req) => (
                    <tr key={req.id} className="hover:bg-surface-dim">
                      <td className="px-4 py-3.5">
                        <input
                          type="checkbox"
                          checked={selectedIds.has(req.id)}
                          onChange={() => toggleRow(req.id)}
                          aria-label={`Select karein ${req.app_name}`}
                          className="rounded border-border text-primary focus:ring-primary"
                        />
                      </td>
                      <td className="px-4 py-3.5 font-title text-body-sm font-semibold text-text-primary">
                        {req.app_name}
                      </td>
                      <td className="px-4 py-3.5 font-body text-body-sm text-text-secondary">
                        {req.category || 'Other'}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-mono-sm">
                        {req.store_link ? (
                          <a
                            href={req.store_link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary hover:underline truncate block max-w-[180px]"
                          >
                            {req.store_link.replace(/^https?:\/\//, '')}
                          </a>
                        ) : (
                          <span className="font-body text-body-sm text-text-muted">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 font-body text-body-sm text-text-secondary max-w-[240px] truncate">
                        {req.notes || '—'}
                      </td>
                      <td className="px-4 py-3.5 font-body text-body-sm text-text-secondary tabular-nums whitespace-nowrap">
                        {formatShortDate(req.created_at)}
                      </td>
                      <td className="px-4 py-3.5">
                        {req.status === 'new' ? (
                          <Badge variant="primary">Nayi</Badge>
                        ) : (
                          <Badge variant="neutral">Jaiza Liya Gaya</Badge>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        {req.status === 'new' && (
                          <button
                            type="button"
                            onClick={() => handleMarkJaiza Liya Gaya(req)}
                            className="font-label text-label-sm text-primary hover:underline mr-3 cursor-pointer"
                          >
                            Mark Jaiza Liya Gaya
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setDelete KareinTarget(req)}
                          className="font-label text-label-sm text-error hover:underline cursor-pointer"
                        >
                          Delete Karein
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden flex flex-col gap-md">
              {filteredRequests.map((req) => (
                <article
                  key={req.id}
                  className="bg-surface border border-border rounded-xl p-md shadow-[0_2px_12px_rgba(0,0,0,0.07)] flex flex-col gap-sm"
                >
                  <div className="flex items-start justify-between gap-sm">
                    <div>
                      <h2 className="font-title text-title-md text-text-primary">
                        {req.app_name}
                      </h2>
                      <div className="flex items-center gap-xs mt-1">
                        <Badge variant="neutral">{req.category || 'Other'}</Badge>
                        <span className="font-body text-label-sm text-text-muted tabular-nums">
                          {formatShortDate(req.created_at)}
                        </span>
                      </div>
                    </div>
                    {req.status === 'new' ? (
                      <Badge variant="primary">Nayi</Badge>
                    ) : (
                      <Badge variant="neutral">Jaiza Liya Gaya</Badge>
                    )}
                  </div>
                  {req.notes && (
                    <p className="font-body text-body-sm text-text-secondary">{req.notes}</p>
                  )}
                  <div className="flex items-center justify-end gap-sm pt-sm border-t border-border-subtle">
                    {req.status === 'new' && (
                      <button
                        type="button"
                        onClick={() => handleMarkJaiza Liya Gaya(req)}
                        className="flex-1 py-2 rounded-lg bg-primary-soft text-primary font-label text-label-sm cursor-pointer"
                      >
                        Mark Jaiza Liya Gaya
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setDelete KareinTarget(req)}
                      className="px-3 py-2 rounded-lg border border-error text-error font-label text-label-sm cursor-pointer"
                    >
                      Delete Karein
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Delete Karein Request Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDelete KareinTarget(null)}
        title={`Delete Karein Request for ${deleteTarget?.app_name || 'App'}?`}
      >
        <p className="font-body text-body-sm text-text-secondary">
          Are you sure you want to remove this APK request?
        </p>
        <div className="flex items-center justify-end gap-sm pt-sm">
          <button
            type="button"
            onClick={() => setDelete KareinTarget(null)}
            className="px-4 py-2 rounded-lg border border-border font-label text-label-lg text-text-primary cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirmDelete Karein}
            className="px-4 py-2 rounded-lg bg-error text-on-primary font-label text-label-lg cursor-pointer"
          >
            Delete Karein
          </button>
        </div>
      </Modal>

      <AiThinkingAdvisorModal
        open={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        title="AI se Darkhwaston ka Jaiza & Risk Analysis"
        mode="admin-triage"
        context={requestsContext}
        suggestedQueries={[
          'Prioritize the new APK requests by user demand, licensing risk, and technical feasibility.',
          'Which requested apps require extra signature verification or split-APK handling?',
        ]}
      />

      <Toast toast={toast} onDismiss={dismissToast} />
    </AdminShell>
  );
}
