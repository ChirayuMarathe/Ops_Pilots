import React, { useState, useEffect } from 'react';
import api from '../services/api';
import {
  ModalDialog,
  StatusPill,
  MetricTile,
  TabPanel,
  CodeBlock,
  WorkflowExplainer,
} from '../components/ui';
import {
  Box,
  Square,
  RotateCw,
  Terminal,
  Activity,
  Search,
  AlertCircle,
  Cpu,
  HardDrive,
  RefreshCw,
} from 'lucide-react';

export const Containers = () => {
  const [activeTab, setActiveTab] = useState('containers');
  const [status, setStatus] = useState(null);
  const [containers, setContainers] = useState([]);
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [actionError, setActionError] = useState('');

  const [showLogsModal, setShowLogsModal] = useState(false);
  const [activeContainer, setActiveContainer] = useState(null);
  const [logs, setLogs] = useState('');
  const [loadingLogs, setLoadingLogs] = useState(false);

  const [showInspectModal, setShowInspectModal] = useState(false);
  const [inspectData, setInspectData] = useState(null);
  const [containerStats, setContainerStats] = useState(null);
  const [loadingInspect, setLoadingInspect] = useState(false);

  const [actionLoading, setActionLoading] = useState(null);
  const [livePoll, setLivePoll] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [statusRes, contRes, imgRes] = await Promise.all([
        api.get('/docker/status'),
        api.get('/docker/containers?all=true'),
        api.get('/docker/images'),
      ]);
      setStatus(statusRes.data);
      setContainers(contRes.data);
      setImages(imgRes.data);
    } catch (err) {
      console.error('Failed to load Docker telemetry:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (!livePoll) return undefined;
    const timer = setInterval(fetchData, 10000);
    return () => clearInterval(timer);
  }, [livePoll]);

  const handleAction = async (containerId, action) => {
    try {
      setActionError('');
      setActionLoading(`${containerId}-${action}`);
      await api.post(`/docker/containers/${containerId}/action`, { action });
      await fetchData();
    } catch (err) {
      setActionError(err.response?.data?.detail || `Failed to execute ${action} on container.`);
    } finally {
      setActionLoading(null);
    }
  };

  const openLogs = async (container) => {
    setActiveContainer(container);
    setShowLogsModal(true);
    setLoadingLogs(true);
    try {
      const res = await api.get(`/docker/containers/${container.id}/logs?tail=200`);
      setLogs(res.data.logs || 'No log output emitted.');
    } catch (err) {
      setLogs(`Failed to fetch logs: ${err.response?.data?.detail || err.message}`);
    } finally {
      setLoadingLogs(false);
    }
  };

  const openInspect = async (container) => {
    setActiveContainer(container);
    setShowInspectModal(true);
    setLoadingInspect(true);
    try {
      const [inspectRes, statsRes] = await Promise.all([
        api.get(`/docker/containers/${container.id}`),
        api.get(`/docker/containers/${container.id}/stats`).catch(() => null),
      ]);
      setInspectData(inspectRes.data);
      setContainerStats(statsRes?.data || null);
    } catch (err) {
      console.error('Failed to inspect container:', err);
    } finally {
      setLoadingInspect(false);
    }
  };

  const filteredContainers = containers.filter(
    (c) =>
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.image_tag || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredImages = images.filter(
    (img) =>
      img.repository.toLowerCase().includes(searchTerm.toLowerCase()) ||
      img.tag.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const tabs = [
    { id: 'containers', label: 'Containers', badge: containers.length },
    { id: 'images', label: 'Container Images', badge: images.length },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/[0.09]">
        <div>
          <h1 className="text-2xl font-display font-bold tracking-tight text-white">
            Docker Engine Runtime
          </h1>
          <p className="text-xs text-[#8B95A7] mt-1">
            Container lifecycle management, cgroup CPU/RAM telemetry, and stdout stream inspection
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setLivePoll((prev) => !prev)}
            aria-pressed={livePoll}
            className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-mono transition-colors ${
              livePoll
                ? 'bg-[#00F0FF]/10 border-[#00F0FF]/45 text-[#00F0FF]'
                : 'bg-[#14161F] border-white/10 text-[#8B95A7] hover:text-white'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>{livePoll ? 'Live 10s: ON' : 'Live 10s: OFF'}</span>
          </button>

          <button
            type="button"
            onClick={fetchData}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#14161F] border border-white/10 text-[#E2E8F0] hover:border-white/25 transition-colors text-xs font-medium"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Sync Engine</span>
          </button>
        </div>
      </div>

      <WorkflowExplainer
        title="How OpsPilot talks to Docker Engine"
        summary="FastAPI connects to /var/run/docker.sock (or DOCKER_HOST), subtracts inactive_file page cache from raw cgroup memory stats so utilization matches 'docker stats', masks sensitive environment variable values, and logs start/stop/restart actions to AuditLog."
        steps={['Docker Socket', 'Inspect / Stats API', 'Masked Env Vars', 'Audited Lifecycle Action']}
      />

      {actionError && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center justify-between gap-2"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{actionError}</span>
          </div>
          <button type="button" onClick={() => setActionError('')} className="underline">
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-[#0C0D12] border border-white/[0.09] flex flex-col justify-between">
          <span className="text-[11px] font-mono uppercase tracking-wider text-[#8B95A7]">
            Engine Daemon
          </span>
          <div className="mt-2.5">
            <StatusPill
              status={status?.is_available ? 'online' : 'offline'}
              label={status?.is_available ? `ONLINE v${status.server_version}` : 'OFFLINE'}
            />
          </div>
          <p className="text-xs text-[#8B95A7] mt-2">{status?.operating_system || 'Local OS Runtime'}</p>
        </div>

        <MetricTile
          label="Running Workloads"
          value={status?.containers_running ?? 0}
          hint="Active containers"
          icon={Box}
          toneClass="text-emerald-400"
        />
        <MetricTile
          label="Stopped Containers"
          value={status?.containers_stopped ?? 0}
          hint="Exited or terminated"
          icon={Square}
          toneClass="text-[#8B95A7]"
        />
        <MetricTile
          label="Local Images"
          value={status?.images_total ?? images.length}
          hint="Cached in local daemon"
          icon={Activity}
          toneClass="text-[#00F0FF]"
        />
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <TabPanel tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#8B95A7]" />
          <input
            type="text"
            placeholder={activeTab === 'containers' ? 'Filter containers...' : 'Filter images...'}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3.5 py-2 rounded-lg bg-[#0C0D12] border border-white/10 text-white placeholder-[#8B95A7] text-xs font-mono focus:outline-none focus:border-[#00F0FF]"
          />
        </div>
      </div>

      {activeTab === 'containers' && (
        <div className="overflow-x-auto overscroll-contain rounded-xl border border-white/[0.09] bg-[#0C0D12]">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-white/[0.09] bg-[#14161F]/70 text-[11px] font-mono text-[#8B95A7] uppercase tracking-wider">
                <th className="py-3 px-4">Container</th>
                <th className="py-3 px-4">Image Tag</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Restarts</th>
                <th className="py-3 px-4">Ports</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.07]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-[#8B95A7] font-mono">
                    Querying Docker daemon...
                  </td>
                </tr>
              ) : filteredContainers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-[#8B95A7]">
                    No containers found matching criteria.
                  </td>
                </tr>
              ) : (
                filteredContainers.map((c) => {
                  const isRunning = c.status === 'running';
                  return (
                    <tr key={c.id} className="h-14 hover:bg-[#14161F]/60 transition-colors">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-medium text-white">{c.name}</div>
                        <div className="text-[11px] text-[#8B95A7] font-mono tabular-nums">{c.short_id}</div>
                      </td>
                      <td className="py-3 px-4 font-mono text-[#B4BDC9] whitespace-nowrap">{c.image_tag}</td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <StatusPill status={c.status} />
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums whitespace-nowrap">
                        <span className={c.restart_count > 0 ? 'text-amber-400 font-semibold' : 'text-[#8B95A7]'}>
                          {c.restart_count}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-[#8B95A7] tabular-nums whitespace-nowrap">
                        {Object.keys(c.ports || {}).length > 0 ? Object.keys(c.ports).join(', ') : 'None'}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openLogs(c)}
                            title="View Logs"
                            aria-label={`View logs for ${c.name}`}
                            className="p-1.5 rounded-md hover:bg-[#1C1F2B] text-[#8B95A7] hover:text-white transition-colors"
                          >
                            <Terminal className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openInspect(c)}
                            title="Inspect & Metrics"
                            aria-label={`Inspect ${c.name}`}
                            className="p-1.5 rounded-md hover:bg-[#1C1F2B] text-[#8B95A7] hover:text-[#00F0FF] transition-colors"
                          >
                            <Activity className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAction(c.id, isRunning ? 'restart' : 'start')}
                            disabled={Boolean(actionLoading)}
                            title={isRunning ? 'Restart' : 'Start'}
                            aria-label={`${isRunning ? 'Restart' : 'Start'} ${c.name}`}
                            className="p-1.5 rounded-md hover:bg-[#00F0FF]/10 text-[#8B95A7] hover:text-[#00F0FF] transition-colors disabled:opacity-40"
                          >
                            <RotateCw
                              className={`w-4 h-4 ${
                                actionLoading === `${c.id}-${isRunning ? 'restart' : 'start'}`
                                  ? 'animate-spin'
                                  : ''
                              }`}
                            />
                          </button>
                          {isRunning && (
                            <button
                              type="button"
                              onClick={() => handleAction(c.id, 'stop')}
                              disabled={Boolean(actionLoading)}
                              title="Stop Container"
                              aria-label={`Stop ${c.name}`}
                              className="p-1.5 rounded-md hover:bg-rose-500/10 text-[#8B95A7] hover:text-rose-400 transition-colors disabled:opacity-40"
                            >
                              <Square className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'images' && (
        <div className="overflow-x-auto overscroll-contain rounded-xl border border-white/[0.09] bg-[#0C0D12]">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-white/[0.09] bg-[#14161F]/70 text-[11px] font-mono text-[#8B95A7] uppercase tracking-wider">
                <th className="py-3 px-4">Repository</th>
                <th className="py-3 px-4">Tag</th>
                <th className="py-3 px-4">Image ID</th>
                <th className="py-3 px-4">Size</th>
                <th className="py-3 px-4">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.07]">
              {filteredImages.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-[#8B95A7]">
                    No images found.
                  </td>
                </tr>
              ) : (
                filteredImages.map((img) => (
                  <tr key={img.id + img.tag} className="hover:bg-[#14161F]/60 transition-colors">
                    <td className="py-3.5 px-4 font-medium text-white">{img.repository}</td>
                    <td className="py-3.5 px-4 font-mono text-[#00F0FF]">{img.tag}</td>
                    <td className="py-3.5 px-4 font-mono text-[#8B95A7] tabular-nums">{img.short_id}</td>
                    <td className="py-3.5 px-4 font-mono text-[#B4BDC9] tabular-nums">{img.size_mb} MB</td>
                    <td className="py-3.5 px-4 font-mono text-[#8B95A7] tabular-nums">
                      {img.created_at ? new Date(img.created_at).toLocaleDateString() : 'N/A'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      <ModalDialog
        open={showLogsModal && Boolean(activeContainer)}
        onClose={() => setShowLogsModal(false)}
        title={activeContainer ? `Container Logs: ${activeContainer.name}` : 'Container Logs'}
        description="Showing up to 200 recent stdout/stderr lines."
        maxWidthClass="max-w-4xl"
      >
        <div className="space-y-4">
          <CodeBlock
            code={loadingLogs ? 'Streaming container logs...' : logs}
            language="docker-logs"
            maxHeightClass="max-h-96"
          />
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => activeContainer && openLogs(activeContainer)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#14161F] hover:bg-[#1C1F2B] border border-white/10 text-white text-xs font-medium transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh Logs</span>
            </button>
          </div>
        </div>
      </ModalDialog>

      <ModalDialog
        open={showInspectModal && Boolean(activeContainer)}
        onClose={() => setShowInspectModal(false)}
        title={activeContainer ? `Telemetry & Inspect: ${activeContainer.name}` : 'Container Inspect'}
        description={activeContainer?.id}
        maxWidthClass="max-w-2xl"
      >
        {loadingInspect ? (
          <div className="py-8 text-center text-[#8B95A7] font-mono text-xs">
            Querying container stats...
          </div>
        ) : (
          <div className="space-y-4">
            {containerStats && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <MetricTile
                  label="CPU Utilization"
                  value={`${containerStats.cpu_percent}%`}
                  icon={Cpu}
                  toneClass="text-[#00F0FF]"
                />
                <MetricTile
                  label="Working Set RAM"
                  value={`${containerStats.memory_usage_mb} MB`}
                  hint={`${containerStats.memory_percent}% of limit`}
                  icon={HardDrive}
                  toneClass="text-[#A3E635]"
                />
              </div>
            )}

            {inspectData && (
              <div className="space-y-4 text-xs">
                <div className="p-3.5 rounded-lg bg-[#050507] border border-white/10 space-y-1.5 font-mono">
                  <div className="flex justify-between">
                    <span className="text-[#8B95A7]">Status:</span>
                    <StatusPill status={inspectData.status} />
                  </div>
                  <div>
                    <span className="text-[#8B95A7]">IP Address: </span>
                    <span className="text-white tabular-nums">{inspectData.ip_address || 'Host / None'}</span>
                  </div>
                  <div>
                    <span className="text-[#8B95A7]">Restarts: </span>
                    <span className="text-white tabular-nums">{inspectData.restart_count}</span>
                  </div>
                  <div>
                    <span className="text-[#8B95A7]">Command: </span>
                    <span className="text-[#E2E8F0]">{inspectData.command || 'N/A'}</span>
                  </div>
                </div>

                <div>
                  <h4 className="font-mono text-[#8B95A7] mb-1.5 uppercase text-[11px] tracking-wider">
                    Environment Variables (Sensitive keys masked)
                  </h4>
                  <CodeBlock
                    code={(inspectData.env_vars || []).join('\n') || 'None'}
                    language="env"
                    maxHeightClass="max-h-40"
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </ModalDialog>
    </div>
  );
};
