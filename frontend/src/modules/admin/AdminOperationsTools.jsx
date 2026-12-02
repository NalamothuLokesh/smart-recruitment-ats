import React, { useState, useEffect, useMemo } from 'react';
import {
  Download,
  BellRing,
  Users,
  Clock,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  FileSpreadsheet,
  RefreshCw,
  Calendar,
  Activity
} from 'lucide-react';
import { adminApi, interviewsApi, applicationsApi } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

export default function AdminOperationsTools({ users = [], auditLogs = [] }) {
  const { isAdmin } = useAuth();
  const [subTab, setSubTab] = useState('reports'); // 'reports' | 'timeline' | 'reminders' | 'duplicates'
  const [interviews, setInterviews] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedCandidateId, setSelectedCandidateId] = useState('');
  const [dismissedPairs, setDismissedPairs] = useState({}); // { [pairKey]: 'DUPLICATE' | 'DIFFERENT' | 'DISMISSED' }

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const [intRes, appRes] = await Promise.all([
          interviewsApi.listInterviews().catch(() => ({ data: [] })),
          applicationsApi.listApplications({ limit: 100 }).catch(() => ({ data: [] }))
        ]);
        if (!cancelled) {
          setInterviews(intRes.data || []);
          setApplications(appRes.data || []);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  // H. Reports Export (CSV)
  const exportCsv = (filename, headers, rows) => {
    const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  // G. Candidate Activity Timeline
  const candidateList = useMemo(() => users.filter((u) => u.role === 'CANDIDATE'), [users]);
  const selectedCandidate = useMemo(
    () => candidateList.find((c) => String(c.id) === String(selectedCandidateId)) || candidateList[0],
    [candidateList, selectedCandidateId]
  );

  const candidateTimeline = useMemo(() => {
    if (!selectedCandidate) return [];
    const nameLower = (selectedCandidate.full_name || '').toLowerCase();
    const events = [];

    applications
      .filter((a) => a.candidate_id === selectedCandidate.id || (a.candidate_name || '').toLowerCase() === nameLower)
      .forEach((a) => {
        events.push({
          id: `app-${a.id}`,
          type: 'Application',
          title: `Applied for ${a.job_title || 'Position'}`,
          detail: `Current stage: ${a.current_stage}`,
          timestamp: a.applied_at || a.created_at
        });
      });

    interviews
      .filter((iv) => (iv.candidate_name || '').toLowerCase() === nameLower)
      .forEach((iv) => {
        events.push({
          id: `iv-${iv.id}`,
          type: 'Interview',
          title: `Interview (${iv.status}) — ${iv.job_title || ''}`,
          detail: iv.rating ? `Scorecard rating: ${iv.rating}/5` : 'Scheduled session',
          timestamp: iv.scheduled_at
        });
      });

    auditLogs
      .filter((l) => (l.candidate_name || '').toLowerCase() === nameLower)
      .forEach((l) => {
        events.push({
          id: `log-${l.id}`,
          type: 'Audit',
          title: `${l.from_stage || 'EVENT'} → ${l.to_stage || 'UPDATED'}`,
          detail: l.notes || `Updated by ${l.changed_by_name || 'Operator'}`,
          timestamp: l.changed_at
        });
      });

    return events.sort((a, b) => new Date(b.timestamp || 0) - new Date(a.timestamp || 0));
  }, [selectedCandidate, applications, interviews, auditLogs]);

  // I. Smart Interview Reminders (Upcoming within 72h, deduplicated by interview id)
  const upcomingReminders = useMemo(() => {
    const now = Date.now();
    const in72h = now + 72 * 3600 * 1000;
    const seen = new Set();
    return interviews
      .filter((iv) => {
        if (iv.status === 'CANCELLED' || seen.has(iv.id)) return false;
        seen.add(iv.id);
        const ts = new Date(iv.scheduled_at).getTime();
        return ts >= now && ts <= in72h;
      })
      .sort((a, b) => new Date(a.scheduled_at) - new Date(b.scheduled_at));
  }, [interviews]);

  // J. Duplicate Candidate Detection (normalized email/phone + name similarity)
  const duplicatePairs = useMemo(() => {
    const pairs = [];
    for (let i = 0; i < candidateList.length; i++) {
      for (let j = i + 1; j < candidateList.length; j++) {
        const a = candidateList[i];
        const b = candidateList[j];
        const emailA = (a.email || '').trim().toLowerCase();
        const emailB = (b.email || '').trim().toLowerCase();
        const nameA = (a.full_name || '').trim().toLowerCase();
        const nameB = (b.full_name || '').trim().toLowerCase();

        let confidence = 0;
        const reasons = [];
        if (emailA && emailA === emailB) {
          confidence += 90;
          reasons.push('Exact normalized email match');
        }
        if (nameA && nameB && nameA === nameB) {
          confidence += 50;
          reasons.push('Exact full name match');
        } else if (nameA && nameB && (nameA.includes(nameB) || nameB.includes(nameA))) {
          confidence += 30;
          reasons.push('Similar name');
        }

        if (confidence >= 30) {
          const key = `${a.id}-${b.id}`;
          pairs.push({ key, a, b, confidence: Math.min(100, confidence), reasons });
        }
      }
    }
    return pairs;
  }, [candidateList]);

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-card border border-border">
        <div>
          <h2 className="text-lg font-bold text-foreground">Operations, Reports & Intelligence</h2>
          <p className="text-xs text-muted-foreground">
            Authorized CSV exports, candidate activity timelines, interview reminders, and duplicate detection.
          </p>
        </div>

        <div className="flex bg-muted p-1 rounded-xl border border-border flex-wrap gap-1 text-xs">
          {[
            { id: 'reports', label: 'Reports Export', icon: FileSpreadsheet },
            { id: 'timeline', label: 'Candidate Timeline', icon: Activity },
            { id: 'reminders', label: `Reminders (${upcomingReminders.length})`, icon: BellRing },
            { id: 'duplicates', label: `Duplicates (${duplicatePairs.length})`, icon: Users }
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition-colors ${
                  subTab === t.id ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* H. Reports Export */}
      {subTab === 'reports' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {isAdmin && (
            <div className="p-5 rounded-2xl bg-card border border-border space-y-3">
              <h3 className="text-sm font-bold text-foreground">User Directory Report</h3>
              <p className="text-xs text-muted-foreground">
                Export {users.length} user accounts (ID, name, email, role, status).
              </p>
              <button
                type="button"
                onClick={() =>
                  exportCsv(
                    'smart-ats-users.csv',
                    ['ID', 'Full Name', 'Email', 'Role', 'Active', 'Created At'],
                    users.map((u) => [u.id, u.full_name, u.email, u.role, u.is_active ? 'Active' : 'Inactive', u.created_at])
                  )
                }
                className="btn btn-primary btn-sm flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Users CSV</span>
              </button>
            </div>
          )}

          {isAdmin && (
            <div className="p-5 rounded-2xl bg-card border border-border space-y-3">
              <h3 className="text-sm font-bold text-foreground">System Audit Trail Report</h3>
              <p className="text-xs text-muted-foreground">
                Export {auditLogs.length} audit events with actor, action, and timestamp.
              </p>
              <button
                type="button"
                onClick={() =>
                  exportCsv(
                    'smart-ats-audit-logs.csv',
                    ['ID', 'Timestamp', 'Candidate', 'Job', 'From', 'To', 'Actor', 'Role', 'Notes'],
                    auditLogs.map((l) => [
                      l.id,
                      l.changed_at,
                      l.candidate_name,
                      l.job_title,
                      l.from_stage,
                      l.to_stage,
                      l.changed_by_name,
                      l.changed_by_role,
                      l.notes
                    ])
                  )
                }
                className="btn btn-primary btn-sm flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Audit CSV</span>
              </button>
            </div>
          )}

          <div className="p-5 rounded-2xl bg-card border border-border space-y-3">
            <h3 className="text-sm font-bold text-foreground">Scheduled Interviews Report</h3>
            <p className="text-xs text-muted-foreground">
              Export {interviews.length} scheduled interview sessions and ratings.
            </p>
            <button
              type="button"
              onClick={() =>
                exportCsv(
                  'smart-ats-interviews.csv',
                  ['ID', 'Candidate', 'Job', 'Scheduled At', 'Status', 'Rating'],
                  interviews.map((iv) => [iv.id, iv.candidate_name, iv.job_title, iv.scheduled_at, iv.status, iv.rating ?? ''])
                )
              }
              className="btn btn-primary btn-sm flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Interviews CSV</span>
            </button>
          </div>
        </div>
      )}

      {/* G. Candidate Activity Timeline */}
      {subTab === 'timeline' && (
        <div className="p-5 rounded-2xl bg-card border border-border space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h3 className="text-sm font-bold text-foreground">Candidate Activity Timeline</h3>
            <select
              value={selectedCandidate?.id || ''}
              onChange={(e) => setSelectedCandidateId(e.target.value)}
              className="px-3 py-1.5 rounded-lg text-xs bg-background border border-border text-foreground"
            >
              {candidateList.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.full_name} ({c.email})
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <div className="py-8 text-center text-xs text-muted-foreground">
              <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-primary" />
              Loading candidate timeline...
            </div>
          ) : candidateTimeline.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground">
              No recorded activity events for this candidate.
            </div>
          ) : (
            <div className="divide-y divide-border/60">
              {candidateTimeline.map((ev) => (
                <div key={ev.id} className="py-3 flex items-start justify-between gap-4 text-xs">
                  <div>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-primary/10 text-primary mr-2">
                      {ev.type}
                    </span>
                    <span className="font-bold text-foreground">{ev.title}</span>
                    <p className="text-muted-foreground mt-0.5">{ev.detail}</p>
                  </div>
                  <span className="text-[11px] text-muted-foreground whitespace-nowrap flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {ev.timestamp ? new Date(ev.timestamp).toLocaleString() : '—'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* I. Smart Interview Reminders */}
      {subTab === 'reminders' && (
        <div className="p-5 rounded-2xl bg-card border border-border space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-foreground">Upcoming Interview Reminders (Next 72 Hours)</h3>
            <span className="text-[11px] text-muted-foreground">Local timezone: {Intl.DateTimeFormat().resolvedOptions().timeZone}</span>
          </div>
          {upcomingReminders.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">No upcoming interviews in the next 72 hours.</p>
          ) : (
            <div className="divide-y divide-border/60">
              {upcomingReminders.map((iv) => (
                <div key={iv.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2.5">
                    <Calendar className="w-4 h-4 text-primary" />
                    <div>
                      <div className="font-bold text-foreground">{iv.candidate_name} — {iv.job_title}</div>
                      <div className="text-muted-foreground">Interviewer: {iv.interviewer_name || 'Assigned Panel'}</div>
                    </div>
                  </div>
                  <span className="font-mono font-semibold text-primary">
                    {new Date(iv.scheduled_at).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* J. Duplicate Candidate Detection */}
      {subTab === 'duplicates' && (
        <div className="p-5 rounded-2xl bg-card border border-border space-y-3">
          <h3 className="text-sm font-bold text-foreground">Duplicate Candidate Detection</h3>
          <p className="text-xs text-muted-foreground">
            Detects exact normalized email matches and name similarity. Never auto-merges or deletes records.
          </p>
          {duplicatePairs.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">No potential duplicate candidate profiles detected.</p>
          ) : (
            <div className="space-y-2.5">
              {duplicatePairs.map(({ key, a, b, confidence, reasons }) => {
                const decision = dismissedPairs[key];
                return (
                  <div key={key} className="p-3.5 rounded-xl bg-background border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-amber-400" />
                        <span className="font-bold text-foreground">{a.full_name} ({a.email})</span>
                        <span className="text-muted-foreground">vs</span>
                        <span className="font-bold text-foreground">{b.full_name} ({b.email})</span>
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-1">
                        Confidence: <strong className="text-primary">{confidence}%</strong> · {reasons.join(', ')}
                        {decision && <span className="ml-2 font-bold text-emerald-400">[{decision}]</span>}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setDismissedPairs((p) => ({ ...p, [key]: 'MARKED DUPLICATE' }))}
                        className="btn btn-outline btn-sm text-[11px]"
                      >
                        Mark Duplicate
                      </button>
                      <button
                        type="button"
                        onClick={() => setDismissedPairs((p) => ({ ...p, [key]: 'DIFFERENT' }))}
                        className="btn btn-outline btn-sm text-[11px]"
                      >
                        Different
                      </button>
                      <button
                        type="button"
                        onClick={() => setDismissedPairs((p) => ({ ...p, [key]: 'DISMISSED' }))}
                        className="text-[11px] text-muted-foreground hover:text-foreground px-2"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
