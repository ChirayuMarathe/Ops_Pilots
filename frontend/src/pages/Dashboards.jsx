import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { StatusPill, WorkflowExplainer } from '../components/ui';
import {
  ExternalLink,
  Layers,
  Server,
  Activity,
  FileText,
} from 'lucide-react';

const DASHBOARD_CARDS = [
  {
    name: 'Kubernetes Cluster Telemetry',
    uid: 'k8s-cluster',
    desc: 'Node CPU/RAM saturation, pod capacity, network throughput, and PVC utilization.',
    icon: Layers,
    toneClass: 'text-[#00F0FF]',
  },
  {
    name: 'Linux Node Exporter Metrics',
    uid: 'node-exporter',
    desc: 'OS kernel telemetry, load averages, context switches, disk I/O, and filesystem health.',
    icon: Server,
    toneClass: 'text-[#A3E635]',
  },
  {
    name: 'Microservices SRE Golden Signals',
    uid: 'microservices-sre',
    desc: 'Latency percentiles (p50, p95, p99), request throughput rates, and HTTP 5xx rates.',
    icon: Activity,
    toneClass: 'text-emerald-400',
  },
  {
    name: 'Loki Centralized Workload Logs',
    uid: 'loki-logs',
    desc: 'Log streaming, LogQL error rate panels, and correlated deployment trace queries.',
    icon: FileText,
    toneClass: 'text-amber-400',
  },
];

export const Dashboards = () => {
  const [grafanaConfig, setGrafanaConfig] = useState(null);
  const [obsStatus, setObsStatus] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [grafRes, statusRes] = await Promise.all([
          api.get('/monitoring/grafana'),
          api.get('/monitoring/status'),
        ]);
        setGrafanaConfig(grafRes.data);
        setObsStatus(statusRes.data);
      } catch (err) {
        console.error('Failed to load Grafana configuration:', err);
      }
    };
    fetchData();
  }, []);

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/[0.09]">
        <div>
          <h1 className="text-2xl font-display font-bold tracking-tight text-white">
            Grafana Observability Dashboards
          </h1>
          <p className="text-xs text-[#8B95A7] mt-1">
            Datasource reachability and curated provisioned dashboards
          </p>
        </div>

        {grafanaConfig?.url && (
          <a
            href={grafanaConfig.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white hover:bg-[#B4BDC9] text-[#050507] font-semibold text-xs transition-all duration-150 active:scale-[0.98] self-start sm:self-auto"
          >
            <span>Launch Grafana Console</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}
      </div>

      <WorkflowExplainer
        title="How provisioned Grafana datasources connect to Prometheus & Loki"
        summary="OpsPilot auto-provisions Prometheus and Loki datasources via infra/monitoring YAML definitions. Status badges below reflect real HTTP probes from FastAPI."
        steps={['docker compose monitoring', 'Prometheus + Loki Provisioned', 'Grafana Dashboards']}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl bg-[#0C0D12] border border-white/[0.09] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] font-mono text-[#8B95A7] uppercase tracking-wider">
              Prometheus Store
            </div>
            <div className="text-xs font-semibold text-white mt-1 font-mono truncate">
              {obsStatus?.prometheus?.url || 'http://localhost:9090'}
            </div>
          </div>
          <StatusPill status={obsStatus?.prometheus?.status || 'offline'} />
        </div>

        <div className="p-4 rounded-xl bg-[#0C0D12] border border-white/[0.09] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] font-mono text-[#8B95A7] uppercase tracking-wider">
              Loki Log Daemon
            </div>
            <div className="text-xs font-semibold text-white mt-1 font-mono truncate">
              {obsStatus?.loki?.url || 'http://localhost:3100'}
            </div>
          </div>
          <StatusPill status={obsStatus?.loki?.status || 'offline'} />
        </div>

        <div className="p-4 rounded-xl bg-[#0C0D12] border border-white/[0.09] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] font-mono text-[#8B95A7] uppercase tracking-wider">
              Grafana Instance
            </div>
            <div className="text-xs font-semibold text-white mt-1 font-mono truncate">
              {obsStatus?.grafana?.url || 'http://localhost:3001'}
            </div>
          </div>
          <StatusPill status={obsStatus?.grafana?.status || 'offline'} />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {DASHBOARD_CARDS.map((dash) => {
          const Icon = dash.icon;
          const directUrl = `${grafanaConfig?.url || 'http://localhost:3001'}/d/${dash.uid}`;
          return (
            <div
              key={dash.uid}
              className="p-5 rounded-2xl bg-[#0C0D12] border border-white/[0.09] hover:border-white/25 transition-colors flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className={`p-2.5 rounded-xl bg-[#14161F] border border-white/10 ${dash.toneClass}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-display font-semibold text-white text-sm">{dash.name}</h3>
                    <span className="text-[11px] font-mono text-[#8B95A7]">uid: {dash.uid}</span>
                  </div>
                </div>
                <p className="text-xs text-[#B4BDC9] leading-relaxed">{dash.desc}</p>
              </div>

              <div className="pt-3 border-t border-white/[0.08] flex items-center justify-between text-xs">
                <span className="text-[#8B95A7] font-mono">Provisioned dashboard</span>
                <a
                  href={directUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 font-medium text-[#00F0FF] hover:underline"
                >
                  <span>Open Dashboard</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
