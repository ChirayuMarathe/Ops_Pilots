import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { MetricTile, StatusPill, WorkflowExplainer, TimeSeriesChart } from '../components/ui';
import {
  Activity,
  Cpu,
  HardDrive,
  Zap,
  AlertTriangle,
  Clock,
  Play,
  RotateCw,
  Search,
  XCircle,
  FileText,
  ArrowRight,
} from 'lucide-react';

const PRESETS = [
  { name: 'HTTP Request Rate', query: 'rate(http_requests_total[5m])', unit: ' rps' },
  {
    name: '5xx Error Rate',
    query: '(sum(rate(http_requests_total{status=~"5.."}[5m])) / sum(rate(http_requests_total[5m]))) * 100',
    unit: '%',
  },
  {
    name: 'CPU Usage %',
    query: '100 - (avg by (instance) (rate(node_cpu_seconds_total{mode="idle"}[5m])) * 100)',
    unit: '%',
  },
  {
    name: 'Memory Usage %',
    query: '(1 - (node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes)) * 100',
    unit: '%',
  },
  {
    name: 'p95 Response Latency',
    query: 'histogram_quantile(0.95, sum(rate(http_request_duration_seconds_bucket[5m])) by (le)) * 1000',
    unit: ' ms',
  },
];

const TIME_WINDOWS = [
  { id: '15m', label: '15m', seconds: 900, step: '15s' },
  { id: '1h', label: '1h', seconds: 3600, step: '60s' },
  { id: '6h', label: '6h', seconds: 21600, step: '300s' },
  { id: '24h', label: '24h', seconds: 86400, step: '900s' },
];

export const Metrics = () => {
  const [overview, setOverview] = useState(null);
  const [queryInput, setQueryInput] = useState('rate(http_requests_total[5m])');
  const [activeWindow, setActiveWindow] = useState('1h');
  const [fillArea, setFillArea] = useState(true);
  const [queryResult, setQueryResult] = useState(null);
  const [rangeResult, setRangeResult] = useState(null);
  const [executing, setExecuting] = useState(false);
  const [queryError, setQueryError] = useState('');

  const matchedPreset = PRESETS.find((p) => p.query === queryInput);

  const fetchOverview = async () => {
    try {
      const res = await api.get('/monitoring/overview');
      setOverview(res.data);
    } catch (err) {
      console.error('Failed to load metrics overview:', err);
    }
  };

  const handleExecuteQuery = async (queryToRun, windowId = activeWindow) => {
    const q = queryToRun || queryInput;
    if (!q) return;
    setExecuting(true);
    setQueryError('');

    const win = TIME_WINDOWS.find((w) => w.id === windowId) || TIME_WINDOWS[1];
    const nowSec = Math.floor(Date.now() / 1000);

    try {
      const [instantRes, rangeRes] = await Promise.all([
        api.post('/monitoring/query', { query: q }),
        api.post('/monitoring/query_range', {
          query: q,
          start: nowSec - win.seconds,
          end: nowSec,
          step: win.step,
        }),
      ]);
      setQueryResult(instantRes.data);
      setRangeResult(rangeRes.data);
    } catch (err) {
      setQueryError(err.response?.data?.detail || 'Failed to execute PromQL query.');
      setQueryResult(null);
      setRangeResult(null);
    } finally {
      setExecuting(false);
    }
  };

  useEffect(() => {
    fetchOverview();
    handleExecuteQuery('rate(http_requests_total[5m])', '1h');
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/[0.09]">
        <div>
          <h1 className="text-2xl font-display font-bold tracking-tight text-white">
            Prometheus Metrics &amp; Golden Signals
          </h1>
          <p className="text-xs text-[#8B95A7] mt-1">
            Time-series PromQL range graphs, SRE saturation readouts, and direct LogQL drilldowns
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <StatusPill
            status={overview?.is_prometheus_online ? 'online' : 'offline'}
            label={overview?.is_prometheus_online ? 'PROMETHEUS ONLINE' : 'PROMETHEUS OFFLINE'}
          />
          <Link
            to="/console/observability/logs"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#14161F] border border-white/10 hover:border-[#00F0FF]/40 text-xs font-medium text-[#E2E8F0]"
          >
            <FileText className="w-3.5 h-3.5 text-[#00F0FF]" />
            <span>Drilldown to Loki Logs</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
          <button
            type="button"
            onClick={fetchOverview}
            title="Refresh metrics"
            aria-label="Refresh metrics"
            className="p-2 rounded-lg bg-[#14161F] border border-white/10 text-[#8B95A7] hover:text-white transition-colors"
          >
            <RotateCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <WorkflowExplainer
        title="How PromQL instant & range time-series queries work"
        summary="OpsPilot executes both instant vectors (/query) and range matrix intervals (/query_range) over HTTP, returning explicit source unions ('live' or 'offline') so charts render empirical points cleanly without synthetic extrapolation when Prometheus is unreachable."
        steps={['App Exporters', 'Prometheus TSDB', 'Range Chart (/query_range)', 'Correlate in Loki Logs']}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <MetricTile
          label="CPU Saturation"
          value={`${overview?.cpu_usage_percent ?? 0}%`}
          hint="Avg 5m cluster load"
          icon={Cpu}
          toneClass="text-[#00F0FF]"
        />
        <MetricTile
          label="Memory Saturation"
          value={`${overview?.memory_usage_percent ?? 0}%`}
          hint="RAM committed"
          icon={HardDrive}
          toneClass="text-[#A3E635]"
        />
        <MetricTile
          label="Traffic (RPS)"
          value={overview?.request_rate_rps ?? 0}
          hint="Requests per second"
          icon={Zap}
          toneClass="text-emerald-400"
        />
        <MetricTile
          label="Error Rate (5xx)"
          value={`${overview?.error_rate_percent ?? 0}%`}
          hint="HTTP 5xx responses"
          icon={AlertTriangle}
          toneClass="text-rose-400"
        />
        <MetricTile
          label="p95 Latency"
          value={`${overview?.p95_latency_ms ?? 0} ms`}
          hint="95th percentile"
          icon={Clock}
          toneClass="text-amber-400"
        />
      </div>

      <div className="p-5 rounded-2xl bg-[#0C0D12] border border-white/[0.09] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
          <h2 className="text-sm font-display font-semibold text-white flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#00F0FF]" />
            <span>PromQL Time-Series &amp; Query Workbench</span>
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#050507] border border-white/10">
              {TIME_WINDOWS.map((win) => (
                <button
                  key={win.id}
                  type="button"
                  onClick={() => {
                    setActiveWindow(win.id);
                    handleExecuteQuery(queryInput, win.id);
                  }}
                  className={`px-2 py-0.5 rounded font-mono text-[11px] transition-colors ${
                    activeWindow === win.id
                      ? 'bg-white text-[#050507] font-semibold'
                      : 'text-[#8B95A7] hover:text-white'
                  }`}
                >
                  {win.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setFillArea((prev) => !prev)}
              className="px-2.5 py-1 rounded-lg bg-[#14161F] border border-white/10 font-mono text-[11px] text-[#B4BDC9] hover:text-white"
            >
              {fillArea ? 'Area: Fill' : 'Area: Line'}
            </button>

            {queryResult?.source && <StatusPill status={queryResult.source} />}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-[#8B95A7]">Presets:</span>
          {PRESETS.map((p) => (
            <button
              key={p.name}
              type="button"
              onClick={() => {
                setQueryInput(p.query);
                handleExecuteQuery(p.query, activeWindow);
              }}
              className="text-[11px] px-2.5 py-1 rounded-lg bg-[#14161F] border border-white/10 hover:border-[#00F0FF]/45 hover:text-[#00F0FF] text-[#B4BDC9] font-mono transition-colors"
            >
              {p.name}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleExecuteQuery(queryInput, activeWindow);
          }}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
        >
          <div className="relative flex-1 font-mono text-xs">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#8B95A7]" />
            <input
              type="text"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder="e.g. rate(http_requests_total[5m])"
              aria-label="PromQL expression"
              className="w-full pl-9 pr-4 py-2 rounded-lg bg-[#050507] border border-white/10 text-[#00F0FF] placeholder-[#8B95A7] focus:outline-none focus:border-[#00F0FF] text-xs font-mono"
            />
          </div>
          <button
            type="submit"
            disabled={executing || !queryInput}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-white hover:bg-[#B4BDC9] text-[#050507] font-semibold text-xs transition-all duration-150 active:scale-[0.98] disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{executing ? 'Executing...' : 'Execute'}</span>
          </button>
        </form>

        {queryError && (
          <div
            role="alert"
            className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2"
          >
            <XCircle className="w-4 h-4 flex-shrink-0" />
            <span>{queryError}</span>
          </div>
        )}

        <TimeSeriesChart
          series={rangeResult?.series || []}
          unit={matchedPreset?.unit || ''}
          fillArea={fillArea}
          emptyMessage={
            overview?.is_prometheus_online
              ? 'No range data points returned for this time window.'
              : 'Prometheus offline: start Prometheus via docker compose up -d prometheus to render time-series charts.'
          }
        />

        <div className="space-y-2">
          <div className="text-[11px] font-mono text-[#8B95A7] uppercase tracking-wider tabular-nums">
            Instant Vector Snapshot ({queryResult?.series?.length || 0})
          </div>

          <div className="rounded-xl border border-white/10 bg-[#050507] p-4 font-mono text-xs max-h-60 overflow-y-auto overscroll-contain">
            {executing ? (
              <div className="text-[#8B95A7] py-4 text-center">Evaluating PromQL query...</div>
            ) : queryResult?.series?.length > 0 ? (
              <div className="divide-y divide-white/[0.08]">
                {queryResult.series.map((s, idx) => (
                  <div key={idx} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="space-x-2 text-[#B4BDC9] min-w-0">
                      <span className="text-[#00F0FF] font-semibold">{queryResult.query}</span>
                      <span className="text-[#8B95A7] break-all">{JSON.stringify(s.labels)}</span>
                    </div>
                    <div className="text-emerald-300 font-semibold px-2.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/25 tabular-nums">
                      {s.values[0]?.value ?? 0}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-[#8B95A7] py-4 text-center">
                {overview?.is_prometheus_online
                  ? 'No vector series returned for this query.'
                  : 'Prometheus unreachable locally.'}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
