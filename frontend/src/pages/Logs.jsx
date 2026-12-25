import React, { useState, useEffect, useMemo } from 'react';
import api from '../services/api';
import { StatusPill, WorkflowExplainer } from '../components/ui';
import {
  Search,
  RefreshCw,
  Terminal,
  Copy,
  Check,
  Activity,
  Download,
} from 'lucide-react';

const SEVERITY_BADGE = {
  ERROR: 'text-rose-300 bg-rose-500/10 border-rose-500/30',
  WARNING: 'text-amber-300 bg-amber-500/10 border-amber-500/30',
  DEBUG: 'text-[#00F0FF] bg-[#00F0FF]/10 border-[#00F0FF]/30',
  INFO: 'text-[#B4BDC9] bg-[#14161F] border-white/15',
};

export const Logs = () => {
  const [logs, setLogs] = useState([]);
  const [services, setServices] = useState([]);
  const [selectedService, setSelectedService] = useState('all');
  const [selectedSeverity, setSelectedSeverity] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('{app=~".+"}');
  const [loading, setLoading] = useState(true);
  const [lokiStatus, setLokiStatus] = useState(null);
  const [logSource, setLogSource] = useState(null);
  const [copiedId, setCopiedId] = useState(null);
  const [autoStream, setAutoStream] = useState(false);
  const [wrapLines, setWrapLines] = useState(true);

  const fetchStatusAndServices = async () => {
    try {
      const [statusRes, svcsRes] = await Promise.all([
        api.get('/logs/status'),
        api.get('/logs/services'),
      ]);
      setLokiStatus(statusRes.data);
      setServices(svcsRes.data);
    } catch (err) {
      console.error('Failed to load Loki status:', err);
    }
  };

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.append('query', searchQuery);
      params.append('limit', '150');
      if (selectedSeverity !== 'ALL') {
        params.append('severity', selectedSeverity);
      }
      if (selectedService !== 'all') {
        params.append('service', selectedService);
      }

      const res = await api.get(`/logs/query?${params.toString()}`);
      setLogs(res.data.logs || []);
      setLogSource(res.data.source || (res.data.is_connected ? 'live' : 'offline'));
    } catch (err) {
      console.error('Failed to fetch logs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatusAndServices();
  }, []);

  useEffect(() => {
    fetchLogs();
  }, [selectedService, selectedSeverity]);

  useEffect(() => {
    if (!autoStream) return undefined;
    const timer = setInterval(fetchLogs, 5000);
    return () => clearInterval(timer);
  }, [autoStream, selectedService, selectedSeverity, searchQuery]);

  const severityCounts = useMemo(() => {
    const counts = { ALL: logs.length, ERROR: 0, WARNING: 0, INFO: 0, DEBUG: 0 };
    for (const item of logs) {
      const sev = String(item.severity || 'INFO').toUpperCase();
      if (sev in counts) counts[sev] += 1;
    }
    return counts;
  }, [logs]);

  const handleDownloadLogs = () => {
    if (!logs.length) return;
    const content = logs
      .map((l) => `${l.timestamp} [${l.severity}] [${l.service}] ${l.message}`)
      .join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `opspilot-logs-${selectedService}.log`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    fetchLogs();
  };

  const copyLogLine = async (log) => {
    try {
      await navigator.clipboard.writeText(
        `${log.timestamp} [${log.severity}] [${log.service}] ${log.message}`
      );
      setCopiedId(log.id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/[0.09]">
        <div>
          <h1 className="text-2xl font-display font-bold tracking-tight text-white">
            Centralized Loki Log Explorer
          </h1>
          <p className="text-xs text-[#8B95A7] mt-1">
            Real-time LogQL streams, service filtering, and typed error correlation
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <StatusPill
            status={lokiStatus?.is_connected ? lokiStatus?.status || 'online' : 'offline'}
            label={lokiStatus?.is_connected ? 'LOKI STREAMING' : 'LOKI OFFLINE'}
          />
          <button
            type="button"
            onClick={() => setAutoStream((prev) => !prev)}
            aria-pressed={autoStream}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-mono transition-colors ${
              autoStream
                ? 'bg-[#00F0FF]/10 border-[#00F0FF]/45 text-[#00F0FF]'
                : 'bg-[#14161F] border-white/10 text-[#8B95A7] hover:text-white'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>{autoStream ? 'Live 5s: ON' : 'Live 5s: OFF'}</span>
          </button>
          <button
            type="button"
            onClick={fetchLogs}
            title="Refresh logs"
            aria-label="Refresh logs"
            className="p-2 rounded-lg bg-[#14161F] border border-white/10 text-[#8B95A7] hover:text-white transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-[#00F0FF]' : ''}`} />
          </button>
        </div>
      </div>

      <WorkflowExplainer
        title="How Loki log aggregation connects to Incidents"
        summary="Promtail collects stdout/stderr from Docker and Kubernetes containers and ships indexed streams to Grafana Loki. Incident correlation queries both PromQL and LogQL lines by service name."
        steps={['Container stdout', 'Promtail Agent', 'Loki Index', 'LogQL Query Explorer']}
      />

      <div className="p-5 rounded-2xl bg-[#0C0D12] border border-white/[0.09] space-y-4">
        <form onSubmit={handleSearch} className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#8B95A7]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder='LogQL query, e.g. {app=~".+"} |= "ERROR"'
              aria-label="LogQL query"
              className="w-full pl-9 pr-4 py-2 rounded-lg bg-[#050507] border border-white/10 text-[#00F0FF] font-mono text-xs focus:outline-none focus:border-[#00F0FF]"
            />
          </div>

          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-white hover:bg-[#B4BDC9] text-[#050507] text-xs font-semibold transition-all duration-150 active:scale-[0.98]"
          >
            Run Query
          </button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/[0.08] text-xs">
          <div className="flex items-center gap-2">
            <span className="text-[#8B95A7] font-mono">Service:</span>
            <select
              aria-label="Filter logs by service"
              value={selectedService}
              onChange={(e) => setSelectedService(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg bg-[#14161F] border border-white/10 text-white font-mono text-xs focus:outline-none focus:border-[#00F0FF]"
            >
              <option value="all">All Services</option>
              {services.map((svc) => (
                <option key={svc} value={svc}>
                  {svc}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[#8B95A7] font-mono mr-1">Severity Breakdown:</span>
            {['ALL', 'ERROR', 'WARNING', 'INFO', 'DEBUG'].map((sev) => (
              <button
                key={sev}
                type="button"
                onClick={() => setSelectedSeverity(sev)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-mono text-[11px] font-medium transition-colors border tabular-nums ${
                  selectedSeverity === sev
                    ? 'bg-white text-[#050507] border-white font-semibold'
                    : 'bg-[#14161F] text-[#8B95A7] hover:text-white border-white/10'
                }`}
              >
                <span>{sev}</span>
                <span className="opacity-75 text-[10px]">({severityCounts[sev]})</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-white/[0.09] bg-[#050507] overflow-hidden flex flex-col min-h-[440px]">
        <div className="px-4 py-3 bg-[#0C0D12] border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-[#B4BDC9] font-mono tabular-nums">
            <Terminal className="w-4 h-4 text-[#00F0FF]" />
            <span>Log Stream ({logs.length} entries)</span>
          </div>
          <div className="flex items-center gap-2">
            {logSource && <StatusPill status={logSource} />}
            <button
              type="button"
              onClick={() => setWrapLines((prev) => !prev)}
              className="px-2 py-1 rounded bg-[#14161F] border border-white/10 text-[11px] font-mono text-[#B4BDC9] hover:text-white transition-colors"
            >
              Wrap: {wrapLines ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              onClick={handleDownloadLogs}
              disabled={logs.length === 0}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#14161F] border border-white/10 text-[11px] font-mono text-[#B4BDC9] hover:text-white disabled:opacity-40 transition-colors"
              title="Download visible logs"
            >
              <Download className="w-3 h-3" />
              <span>Export .log</span>
            </button>
          </div>
        </div>

        <div
          className={`p-4 flex-1 max-h-[540px] overflow-y-auto overscroll-contain font-mono text-xs leading-relaxed divide-y divide-white/[0.06] select-text ${
            wrapLines ? '' : 'overflow-x-auto'
          }`}
        >
          {loading ? (
            <div className="py-16 text-center text-[#8B95A7]">Executing LogQL query stream...</div>
          ) : logs.length === 0 ? (
            <div className="py-16 text-center text-[#8B95A7]">
              {lokiStatus?.is_connected
                ? 'No matching log events returned for current filters.'
                : 'Loki daemon offline. Start Loki via docker compose up -d loki to inspect live container logs.'}
            </div>
          ) : (
            logs.map((item, idx) => (
              <div
                key={item.id || idx}
                className="py-1.5 px-2 hover:bg-[#0C0D12] rounded flex items-start gap-3 transition-colors group"
              >
                <span className="text-[#8B95A7]/60 select-none w-7 text-right flex-shrink-0 text-[11px] tabular-nums">
                  {idx + 1}
                </span>

                <span className="text-[#8B95A7] flex-shrink-0 w-20 text-[11px] tabular-nums">
                  {new Date(item.timestamp).toLocaleTimeString([], { hour12: false })}
                </span>

                <span
                  className={`px-1.5 py-0.2 rounded border text-[10px] font-semibold flex-shrink-0 uppercase ${
                    SEVERITY_BADGE[item.severity] || SEVERITY_BADGE.INFO
                  }`}
                >
                  {item.severity}
                </span>

                <span className="text-[#00F0FF] flex-shrink-0 font-medium text-[11px]">
                  [{item.service}]
                </span>

                <span className={`text-[#E2E8F0] flex-1 ${wrapLines ? 'break-all' : 'whitespace-pre'}`}>
                  {item.message}
                </span>

                <button
                  type="button"
                  onClick={() => copyLogLine(item)}
                  title="Copy log entry"
                  aria-label="Copy log entry"
                  className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1 text-[#8B95A7] hover:text-white transition-opacity flex-shrink-0"
                >
                  {copiedId === item.id ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
