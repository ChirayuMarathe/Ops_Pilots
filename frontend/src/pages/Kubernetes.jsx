import React, { useState, useEffect } from 'react';
import api from '../services/api';
import {
  ModalDialog,
  ConfirmDialog,
  StatusPill,
  MetricTile,
  TabPanel,
  CodeBlock,
  WorkflowExplainer,
} from '../components/ui';
import {
  Layers,
  Server,
  RotateCw,
  Sliders,
  Terminal,
  Box,
  Search,
  RefreshCw,
  AlertCircle,
  Activity,
} from 'lucide-react';

export const Kubernetes = () => {
  const [activeTab, setActiveTab] = useState('deployments');
  const [clusterInfo, setClusterInfo] = useState(null);
  const [namespaces, setNamespaces] = useState([]);
  const [selectedNamespace, setSelectedNamespace] = useState('all');
  const [deployments, setDeployments] = useState([]);
  const [pods, setPods] = useState([]);
  const [services, setServices] = useState([]);
  const [events, setEvents] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [actionError, setActionError] = useState('');
  const [autoPoll, setAutoPoll] = useState(false);

  const [showScaleModal, setShowScaleModal] = useState(false);
  const [selectedDeployment, setSelectedDeployment] = useState(null);
  const [targetReplicas, setTargetReplicas] = useState(1);
  const [scaling, setScaling] = useState(false);

  const [restartTarget, setRestartTarget] = useState(null);
  const [restarting, setRestarting] = useState(null);

  const [showLogsModal, setShowLogsModal] = useState(false);
  const [selectedPod, setSelectedPod] = useState(null);
  const [podLogs, setPodLogs] = useState('');
  const [loadingLogs, setLoadingLogs] = useState(false);

  const fetchClusterOverview = async () => {
    try {
      const [clusterRes, nsRes] = await Promise.all([
        api.get('/kubernetes/cluster'),
        api.get('/kubernetes/namespaces'),
      ]);
      setClusterInfo(clusterRes.data);
      setNamespaces(nsRes.data);
    } catch (err) {
      console.error('Failed to load cluster metadata:', err);
    }
  };

  const fetchWorkloads = async () => {
    try {
      const nsParam = selectedNamespace === 'all' ? 'all' : selectedNamespace;
      const [depsRes, podsRes, svcsRes, evtsRes] = await Promise.all([
        api.get(`/kubernetes/deployments?namespace=${nsParam}`),
        api.get(`/kubernetes/pods?namespace=${nsParam}`),
        api.get(`/kubernetes/services?namespace=${nsParam}`),
        api.get(`/kubernetes/events?namespace=${nsParam}`),
      ]);
      setDeployments(depsRes.data);
      setPods(podsRes.data);
      setServices(svcsRes.data);
      setEvents(evtsRes.data);
    } catch (err) {
      console.error('Failed to query workloads:', err);
    }
  };

  useEffect(() => {
    fetchClusterOverview();
  }, []);

  useEffect(() => {
    fetchWorkloads();
  }, [selectedNamespace]);

  useEffect(() => {
    if (!autoPoll) return undefined;
    const timer = setInterval(() => {
      fetchClusterOverview();
      fetchWorkloads();
    }, 10000);
    return () => clearInterval(timer);
  }, [autoPoll, selectedNamespace]);

  const handleScale = async (e) => {
    e.preventDefault();
    if (!selectedDeployment) return;
    setScaling(true);
    setActionError('');
    try {
      await api.post(
        `/kubernetes/deployments/${selectedDeployment.namespace}/${selectedDeployment.name}/scale`,
        { replicas: targetReplicas }
      );
      setShowScaleModal(false);
      fetchWorkloads();
    } catch (err) {
      setActionError(err.response?.data?.detail || 'Failed to scale deployment replicas.');
    } finally {
      setScaling(false);
    }
  };

  const handleConfirmRestart = async () => {
    if (!restartTarget) return;
    setRestarting(restartTarget.name);
    setActionError('');
    try {
      await api.post(
        `/kubernetes/deployments/${restartTarget.namespace}/${restartTarget.name}/restart`
      );
      setRestartTarget(null);
      await fetchWorkloads();
    } catch (err) {
      setActionError(err.response?.data?.detail || 'Failed to trigger rolling restart.');
    } finally {
      setRestarting(null);
    }
  };

  const openLogs = async (pod) => {
    setSelectedPod(pod);
    setShowLogsModal(true);
    setLoadingLogs(true);
    try {
      const res = await api.get(
        `/kubernetes/pods/${pod.namespace}/${pod.name}/logs?tail_lines=150`
      );
      setPodLogs(res.data.logs || 'No log output emitted.');
    } catch (err) {
      setPodLogs(`Failed to fetch pod logs: ${err.response?.data?.detail || err.message}`);
    } finally {
      setLoadingLogs(false);
    }
  };

  const filteredDeployments = deployments.filter(
    (d) =>
      d.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      d.namespace.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredPods = pods.filter(
    (p) =>
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.namespace.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredServices = services.filter(
    (s) =>
      s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.namespace.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredEvents = events.filter(
    (ev) =>
      ev.message.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ev.involved_object.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const tabs = [
    { id: 'deployments', label: 'Deployments', badge: deployments.length },
    { id: 'pods', label: 'Pods', badge: pods.length },
    { id: 'services', label: 'Services', badge: services.length },
    { id: 'events', label: 'Events', badge: events.length },
    { id: 'nodes', label: 'Nodes', badge: clusterInfo?.nodes?.length || 0 },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/[0.09]">
        <div>
          <h1 className="text-2xl font-display font-bold tracking-tight text-white">
            Kubernetes Cluster &amp; Workloads
          </h1>
          <p className="text-xs text-[#8B95A7] mt-1">
            Cluster topology, waiting/terminated pod reason visibility, scaling, and rolling restarts
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter Kubernetes namespace"
            value={selectedNamespace}
            onChange={(e) => setSelectedNamespace(e.target.value)}
            className="px-3.5 py-2 rounded-lg bg-[#0C0D12] border border-white/10 text-white text-xs font-mono focus:outline-none focus:border-[#00F0FF]"
          >
            <option value="all">All Namespaces</option>
            {namespaces.map((ns) => (
              <option key={ns.name} value={ns.name}>
                ns/{ns.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setAutoPoll((prev) => !prev)}
            aria-pressed={autoPoll}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-mono transition-colors ${
              autoPoll
                ? 'bg-[#00F0FF]/10 border-[#00F0FF]/45 text-[#00F0FF]'
                : 'bg-[#14161F] border-white/10 text-[#8B95A7] hover:text-white'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>{autoPoll ? 'Live 10s: ON' : 'Live 10s: OFF'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              fetchClusterOverview();
              fetchWorkloads();
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#14161F] border border-white/10 text-[#E2E8F0] hover:border-white/25 transition-colors text-xs font-medium"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Sync</span>
          </button>
        </div>
      </div>

      <WorkflowExplainer
        title="How Kubernetes workloads & rollouts operate here"
        summary="OpsPilot connects via kubeconfig/in-cluster service account, inspects container waiting/terminated reasons (surfacing CrashLoopBackOff or ImagePullBackOff explicitly instead of generic Pending), scales replica counts, and triggers rolling restarts by patching pod template annotations."
        steps={['kubeconfig / In-Cluster', 'Deployments & Pods', 'Scale Replicas', 'Rolling Restart']}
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
            Cluster Context
          </span>
          <div className="text-sm font-display font-semibold text-white mt-1.5 truncate">
            {clusterInfo?.cluster_name || 'unconfigured'}
          </div>
          <div className="mt-2">
            <StatusPill
              status={clusterInfo?.is_connected ? 'online' : 'offline'}
              label={
                clusterInfo?.is_connected
                  ? `ONLINE ${clusterInfo.server_version || ''}`
                  : 'OFFLINE'
              }
            />
          </div>
        </div>

        <MetricTile
          label="Cluster Nodes"
          value={clusterInfo?.node_count ?? 0}
          hint="Control plane & worker nodes"
          icon={Server}
          toneClass="text-[#00F0FF]"
        />
        <MetricTile
          label="Active Deployments"
          value={deployments.length}
          hint="Managed replica controllers"
          icon={Layers}
          toneClass="text-[#A3E635]"
        />
        <MetricTile
          label="Total Pods"
          value={pods.length}
          hint="Scheduled workload instances"
          icon={Box}
          toneClass="text-emerald-400"
        />
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <TabPanel tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#8B95A7]" />
          <input
            type="text"
            placeholder="Filter resources..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3.5 py-2 rounded-lg bg-[#0C0D12] border border-white/10 text-white placeholder-[#8B95A7] text-xs font-mono focus:outline-none focus:border-[#00F0FF]"
          />
        </div>
      </div>

      {activeTab === 'deployments' && (
        <div className="overflow-x-auto overscroll-contain rounded-xl border border-white/[0.09] bg-[#0C0D12]">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-white/[0.09] bg-[#14161F]/70 text-[11px] font-mono text-[#8B95A7] uppercase tracking-wider">
                <th className="py-3 px-4">Deployment</th>
                <th className="py-3 px-4">Namespace</th>
                <th className="py-3 px-4">Replicas</th>
                <th className="py-3 px-4">Container Image</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.07]">
              {filteredDeployments.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-[#8B95A7]">
                    {clusterInfo?.is_connected
                      ? 'No deployments found in selected namespace.'
                      : 'Kubernetes cluster unreachable or not configured.'}
                  </td>
                </tr>
              ) : (
                filteredDeployments.map((d) => (
                  <tr key={d.namespace + d.name} className="hover:bg-[#14161F]/60 transition-colors">
                    <td className="py-3.5 px-4 font-medium text-white">{d.name}</td>
                    <td className="py-3.5 px-4 font-mono text-[#8B95A7]">{d.namespace}</td>
                    <td className="py-3.5 px-4">
                      <StatusPill
                        status={d.ready_replicas === d.replicas && d.replicas > 0 ? 'healthy' : 'degraded'}
                        label={`${d.ready_replicas} / ${d.replicas}`}
                      />
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[#B4BDC9] truncate max-w-xs">
                      {d.images?.[0] || 'N/A'}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedDeployment(d);
                            setTargetReplicas(d.replicas);
                            setShowScaleModal(true);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#14161F] hover:bg-[#1C1F2B] border border-white/10 text-white text-xs font-medium transition-colors"
                        >
                          <Sliders className="w-3.5 h-3.5" />
                          <span>Scale</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setRestartTarget(d)}
                          disabled={restarting === d.name}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#00F0FF]/10 hover:bg-[#00F0FF]/20 text-[#00F0FF] border border-[#00F0FF]/30 text-xs font-medium transition-colors"
                        >
                          <RotateCw
                            className={`w-3.5 h-3.5 ${restarting === d.name ? 'animate-spin' : ''}`}
                          />
                          <span>Restart</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'pods' && (
        <div className="overflow-x-auto overscroll-contain rounded-xl border border-white/[0.09] bg-[#0C0D12]">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-white/[0.09] bg-[#14161F]/70 text-[11px] font-mono text-[#8B95A7] uppercase tracking-wider">
                <th className="py-3 px-4">Pod Name</th>
                <th className="py-3 px-4">Namespace</th>
                <th className="py-3 px-4">Ready</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Restarts</th>
                <th className="py-3 px-4">Node</th>
                <th className="py-3 px-4 text-right">Logs</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.07]">
              {filteredPods.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-[#8B95A7]">
                    No active pods found.
                  </td>
                </tr>
              ) : (
                filteredPods.map((p) => {
                  const displayStatus = p.status || p.phase;
                  return (
                    <tr key={p.namespace + p.name} className="h-14 hover:bg-[#14161F]/60 transition-colors">
                      <td className="py-3 px-4 font-mono font-medium text-white whitespace-nowrap">{p.name}</td>
                      <td className="py-3 px-4 font-mono text-[#8B95A7] whitespace-nowrap">{p.namespace}</td>
                      <td className="py-3 px-4 font-mono text-[#B4BDC9] tabular-nums whitespace-nowrap">
                        {p.ready_containers}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <StatusPill status={displayStatus === 'Running' ? 'running' : 'critical'} label={displayStatus} />
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums whitespace-nowrap">
                        <span className={p.restarts > 0 ? 'text-amber-400 font-semibold' : 'text-[#8B95A7]'}>
                          {p.restarts}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-[#8B95A7] whitespace-nowrap">{p.node || 'N/A'}</td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => openLogs(p)}
                          aria-label={`Stream logs for pod ${p.name}`}
                          className="p-1.5 rounded-md hover:bg-[#1C1F2B] text-[#8B95A7] hover:text-white transition-colors"
                          title="Stream Pod Logs"
                        >
                          <Terminal className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'services' && (
        <div className="overflow-x-auto overscroll-contain rounded-xl border border-white/[0.09] bg-[#0C0D12]">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-white/[0.09] bg-[#14161F]/70 text-[11px] font-mono text-[#8B95A7] uppercase tracking-wider">
                <th className="py-3 px-4">Service</th>
                <th className="py-3 px-4">Namespace</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Cluster IP</th>
                <th className="py-3 px-4">Ports</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.07]">
              {filteredServices.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-[#8B95A7]">
                    No services discovered.
                  </td>
                </tr>
              ) : (
                filteredServices.map((s) => (
                  <tr key={s.namespace + s.name} className="hover:bg-[#14161F]/60 transition-colors">
                    <td className="py-3.5 px-4 font-medium text-white">{s.name}</td>
                    <td className="py-3.5 px-4 font-mono text-[#8B95A7]">{s.namespace}</td>
                    <td className="py-3.5 px-4 font-mono text-[#00F0FF]">{s.service_type}</td>
                    <td className="py-3.5 px-4 font-mono text-[#B4BDC9] tabular-nums">
                      {s.cluster_ip || 'None'}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[#8B95A7]">{s.ports.join(', ') || 'N/A'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'events' && (
        <div className="overflow-x-auto overscroll-contain rounded-xl border border-white/[0.09] bg-[#0C0D12]">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-white/[0.09] bg-[#14161F]/70 text-[11px] font-mono text-[#8B95A7] uppercase tracking-wider">
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Reason</th>
                <th className="py-3 px-4">Involved Object</th>
                <th className="py-3 px-4">Message</th>
                <th className="py-3 px-4">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.07]">
              {filteredEvents.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-[#8B95A7]">
                    No recent cluster events logged.
                  </td>
                </tr>
              ) : (
                filteredEvents.map((ev, idx) => (
                  <tr key={idx} className="hover:bg-[#14161F]/60 transition-colors">
                    <td className="py-3 px-4">
                      <StatusPill
                        status={ev.event_type === 'Warning' ? 'warning' : 'healthy'}
                        label={ev.event_type}
                      />
                    </td>
                    <td className="py-3 px-4 font-medium text-white">{ev.reason}</td>
                    <td className="py-3 px-4 font-mono text-[#B4BDC9]">{ev.involved_object}</td>
                    <td className="py-3 px-4 text-[#8B95A7] max-w-md truncate">{ev.message}</td>
                    <td className="py-3 px-4 font-mono text-[#8B95A7] tabular-nums">
                      {ev.timestamp ? new Date(ev.timestamp).toLocaleTimeString() : 'N/A'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'nodes' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(clusterInfo?.nodes || []).map((node) => (
            <div key={node.name} className="p-5 rounded-xl bg-[#0C0D12] border border-white/[0.09] space-y-3">
              <div className="flex items-center justify-between">
                <div className="font-display font-semibold text-white text-sm">{node.name}</div>
                <StatusPill status={node.status === 'Ready' ? 'healthy' : 'critical'} label={node.status} />
              </div>
              <div className="text-xs text-[#8B95A7] space-y-1 font-mono">
                <div>
                  Roles: <span className="text-white">{node.roles.join(', ')}</span>
                </div>
                <div>
                  Kubelet: <span className="text-white">{node.version}</span>
                </div>
                <div>
                  OS: <span className="text-white">{node.os_image}</span>
                </div>
                <div>
                  CPU Capacity: <span className="text-[#00F0FF] tabular-nums">{node.cpu_capacity} cores</span>
                </div>
                <div>
                  Memory Capacity: <span className="text-[#A3E635] tabular-nums">{node.memory_capacity}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ModalDialog
        open={showScaleModal && Boolean(selectedDeployment)}
        onClose={() => setShowScaleModal(false)}
        title="Scale Deployment"
        description={
          selectedDeployment
            ? `Adjust pod replicas for ${selectedDeployment.name} in ns/${selectedDeployment.namespace}.`
            : undefined
        }
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleScale} className="space-y-5">
          <div>
            <label
              htmlFor="replica-range"
              className="block text-[11px] font-mono text-[#B4BDC9] uppercase tracking-wider mb-2 tabular-nums"
            >
              Target Replicas: {targetReplicas}
            </label>
            <input
              id="replica-range"
              type="range"
              min="0"
              max="10"
              value={targetReplicas}
              onChange={(e) => setTargetReplicas(parseInt(e.target.value, 10))}
              className="w-full accent-[#00F0FF] cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-[#8B95A7] font-mono mt-1 tabular-nums">
              <span>0 (Scaled to zero)</span>
              <span>5</span>
              <span>10 (Max)</span>
            </div>
          </div>

          <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-white/10">
            <button
              type="button"
              onClick={() => setShowScaleModal(false)}
              className="px-4 py-2 rounded-lg bg-[#14161F] hover:bg-[#1C1F2B] text-[#B4BDC9] border border-white/10 text-xs font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={scaling}
              className="px-4 py-2 rounded-lg bg-white hover:bg-[#B4BDC9] text-[#050507] text-xs font-semibold transition-all duration-150 active:scale-[0.98] disabled:opacity-50"
            >
              {scaling ? 'Updating...' : `Set Replicas to ${targetReplicas}`}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ModalDialog
        open={showLogsModal && Boolean(selectedPod)}
        onClose={() => setShowLogsModal(false)}
        title={selectedPod ? `Pod Logs: ${selectedPod.name}` : 'Pod Logs'}
        description={selectedPod ? `Namespace: ${selectedPod.namespace} · Tail: 150 lines` : undefined}
        maxWidthClass="max-w-4xl"
      >
        <div className="space-y-4">
          <CodeBlock
            code={loadingLogs ? 'Streaming pod logs...' : podLogs}
            language="kubernetes-logs"
            maxHeightClass="max-h-96"
          />
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => selectedPod && openLogs(selectedPod)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#14161F] hover:bg-[#1C1F2B] border border-white/10 text-white text-xs font-medium transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh Logs</span>
            </button>
          </div>
        </div>
      </ModalDialog>

      <ConfirmDialog
        open={Boolean(restartTarget)}
        onCancel={() => setRestartTarget(null)}
        onConfirm={handleConfirmRestart}
        busy={Boolean(restarting)}
        tone="warning"
        title="Trigger Rolling Restart"
        message={
          restartTarget
            ? `Initiate a rolling restart of Deployment '${restartTarget.name}' in namespace '${restartTarget.namespace}'? Existing pods will rotate cleanly.`
            : ''
        }
        confirmLabel="Trigger Restart"
      />
    </div>
  );
};
