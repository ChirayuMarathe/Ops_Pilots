import React, { useState, useEffect } from 'react';
import api from '../services/api';
import {
  ModalDialog,
  StatusPill,
  MetricTile,
  TabPanel,
  WorkflowExplainer,
} from '../components/ui';
import {
  Flame,
  AlertTriangle,
  Clock,
  CheckCircle2,
  AlertCircle,
  Plus,
  RefreshCw,
  ChevronRight,
  X,
  Activity,
  Sliders,
  Zap,
} from 'lucide-react';

function safeJsonParse(raw, fallback) {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export const Incidents = () => {
  const [summary, setSummary] = useState(null);
  const [incidents, setIncidents] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [activeTab, setActiveTab] = useState('incidents');
  const [selectedIncident, setSelectedIncident] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [severityFilter, setSeverityFilter] = useState('all');

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newIncidentData, setNewIncidentData] = useState({
    title: '',
    service_name: '',
    severity: 'high',
    description: '',
  });

  const [actionLoading, setActionLoading] = useState(false);
  const [notesDraft, setNotesDraft] = useState({ root_cause: '', resolution_notes: '' });
  const [successMsg, setSuccessMsg] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [evalResult, setEvalResult] = useState(null);
  const [showAlertModal, setShowAlertModal] = useState(false);
  const [newAlertData, setNewAlertData] = useState({
    name: '',
    metric_name: 'rate(http_requests_total{status=~"5.."}[5m])',
    condition: 'gt',
    threshold: 0.05,
    duration: '5m',
    severity: 'warning',
    is_enabled: true,
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const [sumRes, incRes, altRes] = await Promise.all([
        api.get('/incidents/summary'),
        api.get('/incidents'),
        api.get('/incidents/alerts/list'),
      ]);
      setSummary(sumRes.data);
      setIncidents(incRes.data);
      setAlerts(altRes.data);

      if (selectedIncident) {
        const updated = incRes.data.find((i) => i.id === selectedIncident.id);
        if (updated) {
          setSelectedIncident(updated);
          setNotesDraft({
            root_cause: updated.root_cause || '',
            resolution_notes: updated.resolution_notes || '',
          });
        }
      }
    } catch (err) {
      console.error('Failed to load incident telemetry:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const openIncidentDrawer = (inc) => {
    setSelectedIncident(inc);
    setNotesDraft({
      root_cause: inc.root_cause || '',
      resolution_notes: inc.resolution_notes || '',
    });
  };

  const handleStatusChange = async (newStatus) => {
    if (!selectedIncident) return;
    try {
      setActionLoading(true);
      setErrorMsg(null);
      const res = await api.patch(`/incidents/${selectedIncident.id}`, {
        status: newStatus,
        root_cause: notesDraft.root_cause,
        resolution_notes: notesDraft.resolution_notes,
      });
      setSelectedIncident(res.data);
      setIncidents((prev) => prev.map((i) => (i.id === res.data.id ? res.data : i)));
      setSuccessMsg(`Incident transitioned to ${newStatus.toUpperCase()}.`);
      fetchData();
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Failed to update incident status.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSaveNotes = async () => {
    if (!selectedIncident) return;
    try {
      setActionLoading(true);
      setErrorMsg(null);
      const res = await api.patch(`/incidents/${selectedIncident.id}`, {
        root_cause: notesDraft.root_cause,
        resolution_notes: notesDraft.resolution_notes,
      });
      setSelectedIncident(res.data);
      setSuccessMsg('Investigation notes and root cause saved.');
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Failed to update notes.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCorrelate = async () => {
    if (!selectedIncident) return;
    try {
      setActionLoading(true);
      setErrorMsg(null);
      const res = await api.post(`/incidents/${selectedIncident.id}/correlate`);
      setSelectedIncident(res.data);
      setSuccessMsg('Re-correlated evidence against Prometheus & Loki DTO streams.');
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Failed to correlate evidence.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCreateIncident = async (e) => {
    e.preventDefault();
    try {
      setActionLoading(true);
      setErrorMsg(null);
      const res = await api.post('/incidents', newIncidentData);
      setShowCreateModal(false);
      setNewIncidentData({ title: '', service_name: '', severity: 'high', description: '' });
      setIncidents((prev) => [res.data, ...prev]);
      openIncidentDrawer(res.data);
      setSuccessMsg(`Incident declared: ${res.data.title}`);
      fetchData();
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Failed to declare incident.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleEvaluateAlert = async (alertId) => {
    try {
      setActionLoading(true);
      setEvalResult(null);
      setErrorMsg(null);
      const res = await api.post(`/incidents/alerts/${alertId}/evaluate`);
      setEvalResult(res.data);
      fetchData();
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Failed to evaluate alert rule.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCreateAlert = async (e) => {
    e.preventDefault();
    try {
      setActionLoading(true);
      setErrorMsg(null);
      await api.post('/incidents/alerts', {
        ...newAlertData,
        threshold: Number(newAlertData.threshold),
      });
      setShowAlertModal(false);
      setNewAlertData({
        name: '',
        metric_name: 'rate(http_requests_total{status=~"5.."}[5m])',
        condition: 'gt',
        threshold: 0.05,
        duration: '5m',
        severity: 'warning',
        is_enabled: true,
      });
      setSuccessMsg('Alert threshold rule created and armed for telemetry evaluation.');
      fetchData();
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Failed to create alert rule.');
    } finally {
      setActionLoading(false);
    }
  };

  const filteredIncidents = incidents.filter((i) => {
    const matchesStatus = statusFilter === 'all' || i.status === statusFilter;
    const matchesSeverity = severityFilter === 'all' || i.severity === severityFilter;
    return matchesStatus && matchesSeverity;
  });

  const groupedIncidents = filteredIncidents.reduce((groups, inc) => {
    const dayLabel = inc.detected_at
      ? new Date(inc.detected_at).toLocaleDateString(undefined, {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })
      : 'Undated Events';
    if (!groups[dayLabel]) {
      groups[dayLabel] = [];
    }
    groups[dayLabel].push(inc);
    return groups;
  }, {});
  const incidentDateGroups = Object.entries(groupedIncidents);

  const parsedMetrics = safeJsonParse(selectedIncident?.evidence_metrics, null);
  const parsedLogs = safeJsonParse(selectedIncident?.evidence_logs, []);

  const tabs = [
    { id: 'incidents', label: 'Incident Stream', icon: Flame, badge: incidents.length },
    { id: 'alerts', label: 'Alerting Rules', icon: Sliders, badge: alerts.length },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.09] pb-5">
        <div>
          <h1 className="text-2xl font-display font-bold tracking-tight text-white">
            Incident War Room &amp; Alerting
          </h1>
          <p className="text-xs text-[#8B95A7] mt-1">
            Typed PromQL/Loki evidence correlation, lifecycle resolution transitions, and real MTTR metrics
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={fetchData}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#14161F] border border-white/10 text-[#E2E8F0] hover:border-white/25 transition-colors text-xs font-medium"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#00F0FF]' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-semibold text-xs transition-all duration-150 active:scale-[0.98]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Declare Incident</span>
          </button>
        </div>
      </div>

      <WorkflowExplainer
        title="How incident telemetry correlation and MTTR calculation work"
        summary="When an incident is declared or an alert rule is evaluated, FastAPI queries typed Prometheus and Loki services concurrently. If daemons are offline, evidence explicitly states telemetry_source='offline' instead of simulating fake outages. MTTR is computed strictly from resolved timestamps (0.0m when no resolved outages exist)."
        steps={['Declare / Evaluate Rule', 'Correlate PromQL & LogQL', 'Investigate & Root Cause', 'Resolve -> Calculate MTTR']}
      />

      {errorMsg && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <div className="flex-1">{errorMsg}</div>
          <button type="button" onClick={() => setErrorMsg(null)} aria-label="Dismiss error">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {successMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-start gap-2.5">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <div className="flex-1">{successMsg}</div>
          <button type="button" onClick={() => setSuccessMsg(null)} aria-label="Dismiss notice">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricTile
          label="Active Incidents"
          value={summary?.total_active ?? 0}
          hint="Open, investigating, or mitigated"
          icon={Flame}
          toneClass="text-amber-400"
        />
        <MetricTile
          label="Critical Severity"
          value={summary?.critical_count ?? 0}
          hint="P1 immediate response"
          icon={AlertCircle}
          toneClass="text-rose-400"
        />
        <MetricTile
          label="High Severity"
          value={summary?.high_count ?? 0}
          hint="Customer-facing impact"
          icon={AlertTriangle}
          toneClass="text-amber-300"
        />
        <MetricTile
          label="MTTR (Resolved)"
          value={`${summary?.mean_time_to_resolve_minutes ?? 0}m`}
          hint="Measured resolved mean time"
          icon={Clock}
          toneClass="text-emerald-400"
        />
      </div>

      <TabPanel tabs={tabs} activeTab={activeTab} onChange={setActiveTab}>
        {activeTab === 'incidents' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-[#0C0D12] border border-white/[0.09]">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-mono text-[#8B95A7] mr-1">Status:</span>
                  {['all', 'open', 'investigating', 'resolved'].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-mono uppercase transition-colors border ${
                        statusFilter === st
                          ? 'bg-white text-[#050507] border-white font-semibold'
                          : 'bg-[#14161F] text-[#8B95A7] hover:text-white border-white/10'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-mono text-[#8B95A7] mr-1">Severity:</span>
                  {['all', 'critical', 'high', 'medium'].map((sev) => (
                    <button
                      key={sev}
                      type="button"
                      onClick={() => setSeverityFilter(sev)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-mono uppercase transition-colors border ${
                        severityFilter === sev
                          ? 'bg-white text-[#050507] border-white font-semibold'
                          : 'bg-[#14161F] text-[#8B95A7] hover:text-white border-white/10'
                      }`}
                    >
                      {sev}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                {incidentDateGroups.map(([dayLabel, dayItems]) => (
                  <div key={dayLabel} className="space-y-2">
                    <div className="flex items-center justify-between px-1">
                      <span className="text-[11px] font-mono uppercase tracking-wider text-[#8B95A7]">
                        {dayLabel}
                      </span>
                      <span className="text-[10px] font-mono text-[#8B95A7] tabular-nums">
                        {dayItems.length} {dayItems.length === 1 ? 'event' : 'events'}
                      </span>
                    </div>
                    <div className="space-y-2.5">
                      {dayItems.map((inc) => {
                        const isSelected = selectedIncident?.id === inc.id;
                        return (
                          <div
                            key={inc.id}
                            onClick={() => openIncidentDrawer(inc)}
                            className={`p-4 rounded-xl border cursor-pointer transition-colors flex items-center justify-between gap-3 ${
                              isSelected
                                ? 'bg-[#14161F] border-[#00F0FF]/45'
                                : 'bg-[#0C0D12] border-white/[0.09] hover:border-white/25'
                            }`}
                          >
                            <div className="space-y-1.5 min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <StatusPill status={inc.severity} />
                                <h3 className="font-display font-semibold text-sm text-white truncate">
                                  {inc.title}
                                </h3>
                              </div>
                              <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#8B95A7] font-mono tabular-nums">
                                <span>svc: {inc.service_name}</span>
                                <span>·</span>
                                <span>{new Date(inc.detected_at).toLocaleTimeString()}</span>
                                <span>·</span>
                                <span>{inc.assigned_to || 'Unassigned'}</span>
                              </div>
                            </div>

                            <div className="flex items-center gap-2.5 flex-shrink-0">
                              <StatusPill status={inc.status} />
                              <ChevronRight className="w-4 h-4 text-[#8B95A7]" />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}

                {filteredIncidents.length === 0 && !loading && (
                  <div className="p-8 rounded-xl border border-dashed border-white/15 text-center text-[#8B95A7] text-xs">
                    No incidents match active filters.
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-1">
              {selectedIncident ? (
                <div className="p-5 rounded-xl bg-[#0C0D12] border border-white/[0.09] space-y-5 lg:sticky lg:top-20">
                  <div className="flex items-start justify-between border-b border-white/[0.08] pb-3 gap-2">
                    <div className="min-w-0">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-[#8B95A7] tabular-nums">
                        Incident #{selectedIncident.id.slice(0, 8)}
                      </span>
                      <h3 className="text-sm font-display font-semibold text-white mt-0.5">
                        {selectedIncident.title}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedIncident(null)}
                      aria-label="Close inspector"
                      className="text-[#8B95A7] hover:text-white transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div>
                    <div className="text-[11px] font-mono text-[#8B95A7] uppercase tracking-wider mb-2">
                      Lifecycle Transition
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {['investigating', 'resolved', 'closed'].map((state) => (
                        <button
                          key={state}
                          type="button"
                          disabled={actionLoading}
                          onClick={() => handleStatusChange(state)}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors border ${
                            selectedIncident.status === state
                              ? 'bg-white text-[#050507] border-white font-semibold'
                              : 'bg-[#14161F] hover:bg-[#1C1F2B] text-[#B4BDC9] border-white/10'
                          }`}
                        >
                          {state}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-mono text-[#8B95A7] uppercase tracking-wider inline-flex items-center gap-1.5">
                        <Activity className="w-3.5 h-3.5 text-[#00F0FF]" />
                        <span>Correlated Evidence</span>
                      </span>
                      <button
                        type="button"
                        onClick={handleCorrelate}
                        disabled={actionLoading}
                        className="text-[11px] text-[#00F0FF] hover:underline inline-flex items-center gap-1"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Re-Correlate</span>
                      </button>
                    </div>

                    {parsedMetrics && (
                      <div className="p-3 rounded-lg bg-[#050507] border border-white/10 space-y-2">
                        <div className="flex items-center justify-between text-[11px] text-[#8B95A7] font-mono">
                          <span>Metrics Snapshot</span>
                          <StatusPill status={parsedMetrics.telemetry_source || 'offline'} />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
                          {Object.entries(parsedMetrics)
                            .filter(([k]) => k !== 'telemetry_source')
                            .map(([k, v]) => (
                              <div
                                key={k}
                                className="p-2 rounded bg-[#0C0D12] border border-white/[0.08]"
                              >
                                <p className="text-[10px] text-[#8B95A7] uppercase truncate">
                                  {k.replace(/_/g, ' ')}
                                </p>
                                <p className="text-white font-semibold tabular-nums mt-0.5">
                                  {v === null || v === undefined ? 'offline' : String(v)}
                                </p>
                              </div>
                            ))}
                        </div>
                      </div>
                    )}

                    {Array.isArray(parsedLogs) && parsedLogs.length > 0 && (
                      <div className="p-3 rounded-lg bg-[#050507] border border-white/10 space-y-2">
                        <div className="text-[11px] font-mono text-[#8B95A7]">
                          Correlated Log Excerpts
                        </div>
                        <div className="space-y-1.5 max-h-40 overflow-y-auto overscroll-contain font-mono text-[10px]">
                          {parsedLogs.map((log, idx) => (
                            <div
                              key={idx}
                              className="p-1.5 rounded bg-[#0C0D12] border border-white/[0.06]"
                            >
                              <span className="text-amber-300 font-semibold mr-1.5">
                                [{log.level || log.severity || 'INFO'}]
                              </span>
                              <span className="text-[#E2E8F0]">{log.line || log.message}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="space-y-3 border-t border-white/[0.08] pt-3">
                    <div>
                      <label className="block text-[11px] font-mono text-[#B4BDC9] uppercase mb-1">
                        Root Cause Analysis
                      </label>
                      <textarea
                        value={notesDraft.root_cause}
                        onChange={(e) =>
                          setNotesDraft({ ...notesDraft, root_cause: e.target.value })
                        }
                        rows={2}
                        placeholder="Identified root cause..."
                        className="w-full p-2.5 bg-[#14161F] border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-[#00F0FF]"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-mono text-[#B4BDC9] uppercase mb-1">
                        Resolution &amp; Post-Mortem Notes
                      </label>
                      <textarea
                        value={notesDraft.resolution_notes}
                        onChange={(e) =>
                          setNotesDraft({ ...notesDraft, resolution_notes: e.target.value })
                        }
                        rows={2}
                        placeholder="Mitigation and follow-up actions..."
                        className="w-full p-2.5 bg-[#14161F] border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-[#00F0FF]"
                      />
                    </div>

                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={handleSaveNotes}
                      className="w-full py-2 rounded-lg bg-white hover:bg-[#B4BDC9] text-[#050507] font-semibold text-xs transition-colors"
                    >
                      {actionLoading ? 'Saving...' : 'Save Post-Mortem Notes'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-8 rounded-xl bg-[#0C0D12] border border-white/[0.09] text-center text-[#8B95A7] text-xs">
                  Select an incident from the list to inspect correlated PromQL/LogQL evidence and update resolution state.
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'alerts' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-[#0C0D12] border border-white/[0.09]">
              <div>
                <h2 className="text-sm font-display font-semibold text-white">
                  Threshold Alert Rule Builder
                </h2>
                <p className="text-[11px] text-[#8B95A7] mt-0.5">
                  Evaluate PromQL expressions against live Prometheus series and escalate threshold breaches.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAlertModal(true)}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#FFFFFF] hover:bg-[#E2E8F0] text-[#050507] font-semibold text-xs transition-all duration-150 active:scale-[0.98] self-start sm:self-auto"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create Alert Rule</span>
              </button>
            </div>

            {evalResult && (
              <div
                className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3 text-xs ${
                  evalResult.is_breached
                    ? 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                    : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  {evalResult.is_breached ? (
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                  )}
                  <div>
                    <strong>{evalResult.alert_name}:</strong> Observed{' '}
                    <span className="font-mono tabular-nums">
                      {evalResult.metric_value !== null && evalResult.metric_value !== undefined
                        ? Number(evalResult.metric_value).toFixed(2)
                        : 'offline'}
                    </span>{' '}
                    vs threshold{' '}
                    <span className="font-mono tabular-nums">{evalResult.threshold_value}</span> ·
                    Source:{' '}
                    <span className="font-mono">{evalResult.telemetry_source || 'live'}</span> ·{' '}
                    <strong>{evalResult.is_breached ? 'BREACHED' : 'NORMAL'}</strong>
                  </div>
                </div>
                <button type="button" onClick={() => setEvalResult(null)} className="underline">
                  Dismiss
                </button>
              </div>
            )}

            <div className="rounded-xl border border-white/[0.09] bg-[#0C0D12] overflow-hidden divide-y divide-white/[0.07]">
              {alerts.map((alt) => (
                <div
                  key={alt.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusPill status={alt.severity} />
                      <h4 className="font-display font-semibold text-sm text-white">{alt.name}</h4>
                    </div>
                    <p className="text-xs font-mono text-[#8B95A7] tabular-nums">
                      Expr: {alt.metric_name} ({alt.condition} {alt.threshold} for {alt.duration})
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => handleEvaluateAlert(alt.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#00F0FF]/10 hover:bg-[#00F0FF]/20 text-[#00F0FF] border border-[#00F0FF]/35 text-xs font-medium transition-colors self-start sm:self-auto"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>Evaluate Live Telemetry</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </TabPanel>

      <ModalDialog
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Declare Production Incident"
        description="Creates an incident record and queries Prometheus/Loki telemetry snapshots for correlation."
      >
        <form onSubmit={handleCreateIncident} className="space-y-4">
          <div>
            <label className="block text-[11px] font-mono text-[#B4BDC9] uppercase mb-1">
              Incident Title
            </label>
            <input
              type="text"
              required
              value={newIncidentData.title}
              onChange={(e) => setNewIncidentData({ ...newIncidentData, title: e.target.value })}
              placeholder="e.g. Payment Gateway 5xx Spike"
              className="w-full px-3 py-2 bg-[#14161F] border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-[#00F0FF]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-mono text-[#B4BDC9] uppercase mb-1">
                Impacted Service
              </label>
              <input
                type="text"
                required
                value={newIncidentData.service_name}
                onChange={(e) =>
                  setNewIncidentData({ ...newIncidentData, service_name: e.target.value })
                }
                placeholder="e.g. job-ai"
                className="w-full px-3 py-2 bg-[#14161F] border border-white/10 rounded-lg text-xs text-white font-mono focus:outline-none focus:border-[#00F0FF]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono text-[#B4BDC9] uppercase mb-1">
                Severity
              </label>
              <select
                value={newIncidentData.severity}
                onChange={(e) =>
                  setNewIncidentData({ ...newIncidentData, severity: e.target.value })
                }
                className="w-full px-3 py-2 bg-[#14161F] border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-[#00F0FF]"
              >
                <option value="critical">CRITICAL (P1)</option>
                <option value="high">HIGH (P2)</option>
                <option value="medium">MEDIUM (P3)</option>
                <option value="low">LOW (P4)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-mono text-[#B4BDC9] uppercase mb-1">
              Observed Symptoms
            </label>
            <textarea
              value={newIncidentData.description}
              onChange={(e) =>
                setNewIncidentData({ ...newIncidentData, description: e.target.value })
              }
              rows={3}
              placeholder="Describe impact and observed anomalies..."
              className="w-full px-3 py-2 bg-[#14161F] border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-[#00F0FF]"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-white/10">
            <button
              type="button"
              onClick={() => setShowCreateModal(false)}
              className="px-4 py-2 rounded-lg bg-[#14161F] border border-white/10 text-[#B4BDC9] text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={actionLoading}
              className="px-4 py-2 rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-semibold text-xs disabled:opacity-50"
            >
              {actionLoading ? 'Declaring...' : 'Declare Incident'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ModalDialog
        open={showAlertModal}
        onClose={() => setShowAlertModal(false)}
        title="Create PromQL Alert Rule"
        description="Define a quantitative threshold expression evaluated against Prometheus telemetry."
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleCreateAlert} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#E2E8F0]">Rule Name *</label>
            <input
              type="text"
              required
              placeholder="High HTTP 5xx Error Ratio"
              value={newAlertData.name}
              onChange={(e) => setNewAlertData({ ...newAlertData, name: e.target.value })}
              className="w-full px-3.5 py-2 rounded-lg bg-[#050507] border border-white/15 text-sm text-white focus:border-[#00F0FF] outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-medium text-[#E2E8F0]">PromQL Expression *</label>
              <div className="flex flex-wrap gap-1">
                {[
                  {
                    label: '5xx Rate',
                    metric: 'rate(http_requests_total{status=~"5.."}[5m])',
                    threshold: 0.05,
                  },
                  {
                    label: 'CPU Load',
                    metric: '100 - (avg(irate(node_cpu_seconds_total{mode="idle"}[5m])) * 100)',
                    threshold: 85,
                  },
                  {
                    label: 'Pod Restarts',
                    metric: 'increase(kube_pod_container_status_restarts_total[15m])',
                    threshold: 3,
                  },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() =>
                      setNewAlertData((prev) => ({
                        ...prev,
                        metric_name: preset.metric,
                        threshold: preset.threshold,
                      }))
                    }
                    className="px-2 py-0.5 rounded bg-[#14161F] border border-white/10 hover:border-[#00F0FF]/50 text-[10px] font-mono text-[#8B95A7] hover:text-white transition-colors"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
            <input
              type="text"
              required
              value={newAlertData.metric_name}
              onChange={(e) => setNewAlertData({ ...newAlertData, metric_name: e.target.value })}
              className="w-full px-3.5 py-2 rounded-lg bg-[#050507] border border-white/15 text-xs font-mono text-white focus:border-[#00F0FF] outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#E2E8F0]">Condition</label>
              <select
                value={newAlertData.condition}
                onChange={(e) => setNewAlertData({ ...newAlertData, condition: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#050507] border border-white/15 text-xs font-mono text-white focus:border-[#00F0FF] outline-none"
              >
                <option value="gt">&gt; Above</option>
                <option value="lt">&lt; Below</option>
                <option value="eq">== Equal</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#E2E8F0]">Threshold</label>
              <input
                type="number"
                step="any"
                required
                value={newAlertData.threshold}
                onChange={(e) => setNewAlertData({ ...newAlertData, threshold: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#050507] border border-white/15 text-xs font-mono text-white focus:border-[#00F0FF] outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#E2E8F0]">Duration</label>
              <select
                value={newAlertData.duration}
                onChange={(e) => setNewAlertData({ ...newAlertData, duration: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#050507] border border-white/15 text-xs font-mono text-white focus:border-[#00F0FF] outline-none"
              >
                <option value="1m">1m</option>
                <option value="5m">5m</option>
                <option value="15m">15m</option>
                <option value="1h">1h</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#E2E8F0]">Severity</label>
              <select
                value={newAlertData.severity}
                onChange={(e) => setNewAlertData({ ...newAlertData, severity: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#050507] border border-white/15 text-xs font-mono text-white focus:border-[#00F0FF] outline-none"
              >
                <option value="warning">Warning</option>
                <option value="critical">Critical</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={() => setShowAlertModal(false)}
              className="px-4 py-2 rounded-lg text-xs font-medium text-[#8B95A7] hover:text-white transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={actionLoading}
              className="px-4 py-2 rounded-lg bg-[#FFFFFF] hover:bg-[#E2E8F0] disabled:opacity-50 text-[#050507] text-xs font-semibold transition-all duration-150 active:scale-[0.98]"
            >
              {actionLoading ? 'Saving Rule...' : 'Save Alert Rule'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
};
