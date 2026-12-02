import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Bell, CheckCheck, Calendar, Activity, Briefcase, Clock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { adminApi, interviewsApi, applicationsApi } from '../../api/client';

export default function NotificationCenter() {
  const { isAuthenticated, isAdmin, isHR, isCandidate } = useAuth();
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState('ALL');
  const [notifications, setNotifications] = useState([]);
  const [readIds, setReadIds] = useState(() => {
    try {
      const saved = localStorage.getItem('ats_read_notifications');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const panelRef = useRef(null);

  useEffect(() => {
    function handleOutside(e) {
      if (panelRef.current && !panelRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setNotifications([]);
      return;
    }

    let cancelled = false;
    const loadRealNotifications = async () => {
      const items = [];
      try {
        if (isHR || isAdmin) {
          const intRes = await interviewsApi.listInterviews().catch(() => ({ data: [] }));
          const now = Date.now();
          const in48h = now + 48 * 3600 * 1000;
          (intRes.data || []).forEach((iv) => {
            const ts = new Date(iv.scheduled_at).getTime();
            if (iv.status !== 'CANCELLED' && ts >= now && ts <= in48h) {
              items.push({
                id: `iv-${iv.id}`,
                category: 'INTERVIEWS',
                title: `Upcoming Interview: ${iv.candidate_name}`,
                detail: `${iv.job_title} · ${new Date(iv.scheduled_at).toLocaleString([], {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                })}`,
                timestamp: iv.scheduled_at
              });
            }
          });
        }

        if (isAdmin) {
          const auditRes = await adminApi.getAuditLogs({ limit: 8 }).catch(() => ({ data: [] }));
          (auditRes.data || []).forEach((log) => {
            items.push({
              id: `audit-${log.id}`,
              category: 'AUDIT',
              title: `${log.from_stage || 'EVENT'} → ${log.to_stage || 'UPDATED'}`,
              detail: `${log.candidate_name || 'System'} · by ${log.changed_by_name || 'Operator'}`,
              timestamp: log.changed_at
            });
          });
        }

        if (isCandidate) {
          const appRes = await applicationsApi.getMyApplications().catch(() => ({ data: [] }));
          (appRes.data || []).slice(0, 5).forEach((app) => {
            items.push({
              id: `app-${app.id}-${app.current_stage}`,
              category: 'APPLICATIONS',
              title: `Application Status: ${app.current_stage}`,
              detail: app.job_title || `Application #${app.id}`,
              timestamp: app.updated_at || app.applied_at
            });
          });
        }
      } catch {
        // Keep empty on network error without fabricating notifications
      }

      if (!cancelled) {
        items.sort((a, b) => new Date(b.timestamp || 0) - new Date(a.timestamp || 0));
        setNotifications(items);
      }
    };

    loadRealNotifications();
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, isAdmin, isHR, isCandidate]);

  const filtered = useMemo(() => {
    if (category === 'ALL') return notifications;
    return notifications.filter((n) => n.category === category);
  }, [notifications, category]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !readIds.includes(n.id)).length,
    [notifications, readIds]
  );

  const markAsRead = (id) => {
    if (readIds.includes(id)) return;
    const next = [...readIds, id];
    setReadIds(next);
    try {
      localStorage.setItem('ats_read_notifications', JSON.stringify(next));
    } catch {}
  };

  const markAllAsRead = () => {
    const allIds = Array.from(new Set([...readIds, ...notifications.map((n) => n.id)]));
    setReadIds(allIds);
    try {
      localStorage.setItem('ats_read_notifications', JSON.stringify(allIds));
    } catch {}
  };

  if (!isAuthenticated) return null;

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="relative p-2 rounded-lg border border-border bg-background hover:bg-muted text-foreground transition-colors"
        aria-label="Open notifications"
        title="Notifications"
      >
        <Bell size={16} />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-card border border-border shadow-xl z-50 overflow-hidden animate-fadeIn">
          <div className="p-3.5 border-b border-border flex items-center justify-between">
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                Notification Center
              </h4>
              <p className="text-[11px] text-muted-foreground">
                {unreadCount} unread alert{unreadCount === 1 ? '' : 's'}
              </p>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllAsRead}
                className="text-[11px] font-semibold text-primary hover:underline flex items-center gap-1"
              >
                <CheckCheck size={13} />
                <span>Mark all read</span>
              </button>
            )}
          </div>

          <div className="px-3 py-2 border-b border-border flex items-center gap-1.5 text-[11px] overflow-x-auto">
            {['ALL', 'INTERVIEWS', 'AUDIT', 'APPLICATIONS'].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-2 py-1 rounded-md font-semibold transition-colors ${
                  category === cat
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground hover:text-foreground'
                }`}
              >
                {cat === 'ALL' ? 'All' : cat.charAt(0) + cat.slice(1).toLowerCase()}
              </button>
            ))}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-border/60">
            {filtered.length === 0 ? (
              <div className="p-6 text-center text-xs text-muted-foreground">
                No notifications in this category.
              </div>
            ) : (
              filtered.map((n) => {
                const isRead = readIds.includes(n.id);
                const Icon =
                  n.category === 'INTERVIEWS'
                    ? Calendar
                    : n.category === 'AUDIT'
                    ? Activity
                    : Briefcase;
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => markAsRead(n.id)}
                    className={`w-full text-left p-3 hover:bg-muted/50 transition-colors flex items-start gap-2.5 ${
                      isRead ? 'opacity-70' : 'bg-primary/5'
                    }`}
                  >
                    <div className="p-1.5 rounded-lg bg-muted text-primary flex-shrink-0 mt-0.5">
                      <Icon size={14} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-foreground truncate">{n.title}</span>
                        {!isRead && <span className="w-2 h-2 rounded-full bg-primary flex-shrink-0" />}
                      </div>
                      <p className="text-[11px] text-muted-foreground truncate mt-0.5">{n.detail}</p>
                      <span className="text-[10px] text-muted-foreground/80 flex items-center gap-1 mt-1">
                        <Clock size={10} />
                        {n.timestamp ? new Date(n.timestamp).toLocaleString() : 'Recent'}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
