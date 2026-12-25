import React, { useState, useEffect } from 'react';
import api from '../services/api';
import {
  ModalDialog,
  ConfirmDialog,
  StatusPill,
  TabPanel,
  CodeBlock,
  WorkflowExplainer,
} from '../components/ui';
import {
  Binary,
  Plus,
  CheckCircle2,
  AlertCircle,
  Clock,
  Terminal,
  ShieldCheck,
  FileCode,
  RefreshCw,
  Trash2,
  AlertTriangle,
  Check,
  X,
  Database,
} from 'lucide-react';

const HCL_TEMPLATES = [
  {
    name: 'Local System Config',
    slug: 'local-config',
    description: 'Generates managed configuration artifacts on the host filesystem',
    main_tf: `terraform {
  required_version = ">= 1.0.0"
}

resource "local_file" "environment_config" {
  filename = "\${path.module}/config.env"
  content  = "APP_ENV=production\\nDEBUG=false\\nPORT=8080\\n"
}
`,
  },
  {
    name: 'Docker Microservice Stack',
    slug: 'docker-microservices',
    description: 'Declarative container and virtual bridge network setup',
    main_tf: `terraform {
  required_providers {
    docker = {
      source  = "kreuzwerker/docker"
      version = "~> 3.0.1"
    }
  }
}

resource "docker_network" "private_network" {
  name = "opspilot-network"
}
`,
  },
  {
    name: 'AWS Cloud VPC',
    slug: 'aws-cloud-vpc',
    description: 'Multi-AZ AWS VPC configuration with DNS support enabled',
    main_tf: `terraform {
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

resource "aws_vpc" "production" {
  cidr_block           = "10.0.0.0/16"
  enable_dns_hostnames = true
  enable_dns_support   = true
}
`,
  },
];

export const Terraform = () => {
  const [workspaces, setWorkspaces] = useState([]);
  const [selectedWorkspace, setSelectedWorkspace] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);
  const [activeTab, setActiveTab] = useState('editor');

  const [codeContent, setCodeContent] = useState('');
  const [isSavingCode, setIsSavingCode] = useState(false);

  const [runs, setRuns] = useState([]);
  const [stateResources, setStateResources] = useState([]);
  const [activeLogOutput, setActiveLogOutput] = useState('');

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [confirmDestroy, setConfirmDestroy] = useState(false);

  const [newWsData, setNewWsData] = useState({
    name: '',
    slug: '',
    description: '',
    main_tf: HCL_TEMPLATES[0].main_tf,
    requires_approval: true,
  });

  const loadWorkspaceRuns = async (wsId) => {
    try {
      const res = await api.get(`/terraform/workspaces/${wsId}/runs`);
      setRuns(res.data);
    } catch (err) {
      console.error('Failed to fetch runs:', err);
    }
  };

  const loadWorkspaceState = async (wsId) => {
    try {
      const res = await api.get(`/terraform/workspaces/${wsId}/state`);
      setStateResources(res.data);
    } catch (err) {
      console.error('Failed to fetch state resources:', err);
    }
  };

  const selectWorkspace = (ws) => {
    setSelectedWorkspace(ws);
    setCodeContent(ws.main_tf || '');
    setErrorMsg(null);
    setSuccessMsg(null);
    setActiveLogOutput(ws.last_plan_output || '');
    loadWorkspaceRuns(ws.id);
    loadWorkspaceState(ws.id);
  };

  const fetchWorkspaces = async () => {
    try {
      setLoading(true);
      const res = await api.get('/terraform/workspaces');
      setWorkspaces(res.data);
      if (res.data.length > 0 && !selectedWorkspace) {
        selectWorkspace(res.data[0]);
      } else if (selectedWorkspace) {
        const updated = res.data.find((w) => w.id === selectedWorkspace.id);
        if (updated) setSelectedWorkspace(updated);
      }
    } catch (err) {
      console.error('Failed to load workspaces:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkspaces();
  }, []);

  const handleSaveCode = async () => {
    if (!selectedWorkspace) return;
    try {
      setIsSavingCode(true);
      const res = await api.put(`/terraform/workspaces/${selectedWorkspace.id}`, {
        main_tf: codeContent,
      });
      setSelectedWorkspace(res.data);
      setSuccessMsg('HCL configuration saved. Code changes reset plan approval.');
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Failed to save configuration.');
    } finally {
      setIsSavingCode(false);
    }
  };

  const executeAction = async (action) => {
    if (!selectedWorkspace) return;
    try {
      setActionLoading(true);
      setErrorMsg(null);
      setSuccessMsg(null);

      const res = await api.post(`/terraform/workspaces/${selectedWorkspace.id}/${action}`);
      setActiveLogOutput(res.data.output || 'No output recorded.');
      setActiveTab('logs');

      const wsRes = await api.get(`/terraform/workspaces/${selectedWorkspace.id}`);
      setSelectedWorkspace(wsRes.data);
      setWorkspaces((prev) => prev.map((w) => (w.id === wsRes.data.id ? wsRes.data : w)));

      loadWorkspaceRuns(selectedWorkspace.id);
      loadWorkspaceState(selectedWorkspace.id);

      if (res.data.status === 'success') {
        setSuccessMsg(`Action '${action.toUpperCase()}' finished cleanly.`);
      } else {
        setErrorMsg(`Action '${action.toUpperCase()}' exited with code ${res.data.exit_code}.`);
      }
    } catch (err) {
      const detail = err.response?.data?.detail || err.message;
      setErrorMsg(`Failed to execute ${action}: ${detail}`);
    } finally {
      setActionLoading(false);
      setConfirmDestroy(false);
    }
  };

  const handleApprove = async () => {
    if (!selectedWorkspace) return;
    try {
      setActionLoading(true);
      setErrorMsg(null);
      const res = await api.post(`/terraform/workspaces/${selectedWorkspace.id}/approve`);
      setSelectedWorkspace(res.data);
      setWorkspaces((prev) => prev.map((w) => (w.id === res.data.id ? res.data : w)));
      setSuccessMsg('Terraform execution plan approved. Apply/Destroy gate unlocked.');
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Failed to approve plan.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCreateWorkspace = async (e) => {
    e.preventDefault();
    try {
      setActionLoading(true);
      setErrorMsg(null);
      const res = await api.post('/terraform/workspaces', newWsData);
      setShowCreateModal(false);
      setWorkspaces((prev) => [...prev, res.data]);
      selectWorkspace(res.data);
      setSuccessMsg(`Workspace '${res.data.name}' initialized.`);
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Failed to create workspace.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setActionLoading(true);
      await api.delete(`/terraform/workspaces/${deleteTarget.id}`);
      const updated = workspaces.filter((w) => w.id !== deleteTarget.id);
      setWorkspaces(updated);
      if (selectedWorkspace?.id === deleteTarget.id) {
        if (updated.length > 0) selectWorkspace(updated[0]);
        else setSelectedWorkspace(null);
      }
      setDeleteTarget(null);
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Failed to delete workspace.');
    } finally {
      setActionLoading(false);
    }
  };

  const applyTemplate = (tpl) => {
    setNewWsData({
      ...newWsData,
      name: tpl.name,
      slug: tpl.slug,
      description: tpl.description,
      main_tf: tpl.main_tf,
    });
  };

  const studioTabs = [
    { id: 'editor', label: 'HCL (main.tf)', icon: FileCode },
    { id: 'plan', label: 'Plan Diff', icon: ShieldCheck },
    { id: 'logs', label: 'Console Output', icon: Terminal },
    { id: 'runs', label: 'Runs', icon: Clock, badge: runs.length },
    { id: 'state', label: 'State', icon: Database, badge: stateResources.length },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.09] pb-5">
        <div>
          <h1 className="text-2xl font-display font-bold tracking-tight text-white">
            Infrastructure as Code (Terraform)
          </h1>
          <p className="text-xs text-[#8B95A7] mt-1">
            Isolated HCL workspaces, strict HTTP 403 plan approval gates, and state resource inspection
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={fetchWorkspaces}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#14161F] border border-white/10 text-[#E2E8F0] hover:border-white/25 transition-colors text-xs font-medium"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#00F0FF]' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white hover:bg-[#B4BDC9] text-[#050507] font-semibold text-xs transition-all duration-150 active:scale-[0.98]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Workspace</span>
          </button>
        </div>
      </div>

      <WorkflowExplainer
        title="How Terraform approval gates prevent unsafe changes"
        summary="OpsPilot writes each workspace's main.tf into an isolated directory. Any edit to main.tf resets is_approved to false, and both Apply and Destroy enforce HTTP 403 Forbidden until an operator explicitly reviews the Plan diff and approves."
        steps={['Edit HCL', 'terraform init', 'terraform plan', 'Approve Plan Gate', 'terraform apply / destroy']}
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

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
        <div className="lg:col-span-1 space-y-3">
          <div className="flex items-center justify-between text-[11px] font-mono text-[#8B95A7] uppercase tracking-wider px-1">
            <span>Workspaces ({workspaces.length})</span>
            <span>Isolated</span>
          </div>

          <div className="space-y-2">
            {workspaces.map((ws) => {
              const isSelected = selectedWorkspace?.id === ws.id;
              return (
                <div
                  key={ws.id}
                  onClick={() => selectWorkspace(ws)}
                  className={`p-3.5 rounded-xl border cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-[#14161F] border-[#00F0FF]/45'
                      : 'bg-[#0C0D12] border-white/[0.09] hover:border-white/25'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-display font-semibold text-xs text-white truncate">
                        {ws.name}
                      </h3>
                      <p className="text-[11px] text-[#8B95A7] font-mono mt-0.5 truncate">
                        {ws.slug}
                      </p>
                    </div>
                    <StatusPill status={ws.status} />
                  </div>

                  <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-white/[0.07] text-[11px]">
                    <span className="text-[#8B95A7] font-mono">
                      {ws.requires_approval ? 'Approval Gate' : 'Auto Apply'}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteTarget(ws);
                      }}
                      className="text-[#8B95A7] hover:text-rose-400 transition-colors"
                      title="Delete Workspace"
                      aria-label={`Delete ${ws.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}

            {workspaces.length === 0 && !loading && (
              <div className="p-6 rounded-xl border border-dashed border-white/15 text-center text-[#8B95A7] text-xs">
                No Terraform workspaces found. Create one to start provisioning.
              </div>
            )}
          </div>
        </div>

        {selectedWorkspace ? (
          <div className="lg:col-span-3 space-y-5">
            <div className="p-4 rounded-xl bg-[#0C0D12] border border-white/[0.09] flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-base font-display font-semibold text-white">
                    {selectedWorkspace.name}
                  </h2>
                  <span className="text-xs font-mono text-[#8B95A7]">
                    ({selectedWorkspace.slug})
                  </span>
                  {selectedWorkspace.is_approved ? (
                    <StatusPill
                      status="healthy"
                      label={`Approved by ${selectedWorkspace.approved_by || 'Operator'}`}
                    />
                  ) : (
                    selectedWorkspace.requires_approval && (
                      <StatusPill status="warning" label="Approval Required" />
                    )
                  )}
                </div>
                <p className="text-xs text-[#8B95A7] mt-1">
                  {selectedWorkspace.description || 'No description provided.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => executeAction('init')}
                  className="px-3 py-1.5 rounded-lg bg-[#14161F] hover:bg-[#1C1F2B] text-white text-xs font-medium border border-white/10 disabled:opacity-50"
                >
                  Init
                </button>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => executeAction('validate')}
                  className="px-3 py-1.5 rounded-lg bg-[#14161F] hover:bg-[#1C1F2B] text-white text-xs font-medium border border-white/10 disabled:opacity-50"
                >
                  Validate
                </button>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => executeAction('plan')}
                  className="px-3 py-1.5 rounded-lg bg-[#00F0FF]/10 hover:bg-[#00F0FF]/20 text-[#00F0FF] border border-[#00F0FF]/35 text-xs font-medium disabled:opacity-50"
                >
                  Plan
                </button>
                <button
                  type="button"
                  disabled={
                    actionLoading ||
                    (selectedWorkspace.requires_approval && !selectedWorkspace.is_approved)
                  }
                  onClick={() => executeAction('apply')}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#050507] text-xs font-semibold disabled:opacity-35 disabled:cursor-not-allowed"
                >
                  Apply
                </button>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => setConfirmDestroy(true)}
                  className="px-3 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-medium disabled:opacity-50"
                >
                  Destroy
                </button>
              </div>
            </div>

            {selectedWorkspace.status === 'planned' &&
              selectedWorkspace.requires_approval &&
              !selectedWorkspace.is_approved && (
                <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                    <div className="text-xs">
                      <div className="font-semibold text-white">Plan Approval Gate Required</div>
                      <p className="text-amber-200/80 mt-0.5 tabular-nums">
                        Changes: <span className="font-mono text-emerald-300">+{selectedWorkspace.resources_to_add}</span>,{' '}
                        <span className="font-mono text-amber-300">~{selectedWorkspace.resources_to_change}</span>,{' '}
                        <span className="font-mono text-rose-300">-{selectedWorkspace.resources_to_destroy}</span>. Review the diff and approve before Apply/Destroy.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={handleApprove}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#050507] font-semibold text-xs flex-shrink-0"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Approve Plan</span>
                  </button>
                </div>
              )}

            <TabPanel tabs={studioTabs} activeTab={activeTab} onChange={setActiveTab}>
              {activeTab === 'editor' && (
                <div className="rounded-xl border border-white/[0.09] bg-[#050507] overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-2.5 bg-[#0C0D12] border-b border-white/[0.08] text-xs text-[#8B95A7]">
                    <span className="font-mono">main.tf</span>
                    <button
                      type="button"
                      disabled={isSavingCode}
                      onClick={handleSaveCode}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-white hover:bg-[#B4BDC9] text-[#050507] font-semibold text-xs disabled:opacity-50"
                    >
                      <Check className="w-3 h-3" />
                      <span>{isSavingCode ? 'Saving...' : 'Save HCL'}</span>
                    </button>
                  </div>
                  <textarea
                    value={codeContent}
                    onChange={(e) => setCodeContent(e.target.value)}
                    rows={16}
                    aria-label="Terraform main.tf editor"
                    className="w-full bg-transparent p-4 font-mono text-xs text-[#E2E8F0] focus:outline-none resize-y leading-relaxed overscroll-contain"
                    spellCheck={false}
                  />
                </div>
              )}

              {activeTab === 'plan' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="p-4 rounded-xl bg-[#0C0D12] border border-white/[0.09]">
                      <div className="text-[11px] font-mono uppercase text-[#8B95A7]">Add</div>
                      <div className="text-2xl font-display font-bold font-mono text-emerald-400 tabular-nums mt-1">
                        +{selectedWorkspace.resources_to_add}
                      </div>
                    </div>
                    <div className="p-4 rounded-xl bg-[#0C0D12] border border-white/[0.09]">
                      <div className="text-[11px] font-mono uppercase text-[#8B95A7]">Change</div>
                      <div className="text-2xl font-display font-bold font-mono text-amber-400 tabular-nums mt-1">
                        ~{selectedWorkspace.resources_to_change}
                      </div>
                    </div>
                    <div className="p-4 rounded-xl bg-[#0C0D12] border border-white/[0.09]">
                      <div className="text-[11px] font-mono uppercase text-[#8B95A7]">Destroy</div>
                      <div className="text-2xl font-display font-bold font-mono text-rose-400 tabular-nums mt-1">
                        -{selectedWorkspace.resources_to_destroy}
                      </div>
                    </div>
                  </div>
                  {selectedWorkspace.last_plan_output ? (
                    <div className="rounded-xl border border-white/[0.09] bg-[#050507] overflow-hidden">
                      <div className="px-4 py-2.5 bg-[#0C0D12] border-b border-white/[0.08] flex items-center justify-between text-[11px] font-mono text-[#8B95A7]">
                        <span>terraform-plan diff</span>
                        <span>
                          {selectedWorkspace.last_plan_output.split('\n').length} lines
                        </span>
                      </div>
                      <pre className="p-4 font-mono text-xs overflow-x-auto max-h-96 overflow-y-auto overscroll-contain leading-relaxed tabular-nums">
                        {selectedWorkspace.last_plan_output.split('\n').map((line, idx) => {
                          const trimmed = line.trimStart();
                          let tone = 'text-[#E2E8F0]';
                          if (trimmed.startsWith('+')) tone = 'text-emerald-300 bg-emerald-500/10 block px-1.5 -mx-1.5 rounded';
                          else if (trimmed.startsWith('-')) tone = 'text-rose-300 bg-rose-500/10 block px-1.5 -mx-1.5 rounded';
                          else if (trimmed.startsWith('~')) tone = 'text-amber-300 bg-amber-500/10 block px-1.5 -mx-1.5 rounded';
                          else if (trimmed.startsWith('#')) tone = 'text-[#00F0FF]/90';
                          return (
                            <span key={idx} className={tone}>
                              {line}
                              {'\n'}
                            </span>
                          );
                        })}
                      </pre>
                    </div>
                  ) : (
                    <CodeBlock
                      code="No plan recorded yet. Run Plan to compute resource changes."
                      language="terraform-plan"
                      maxHeightClass="max-h-96"
                    />
                  )}
                </div>
              )}

              {activeTab === 'logs' && (
                <CodeBlock
                  code={activeLogOutput || 'No active command output. Trigger Init, Plan, or Apply.'}
                  language="terraform-cli"
                  maxHeightClass="max-h-[420px]"
                />
              )}

              {activeTab === 'runs' && (
                <div className="rounded-xl border border-white/[0.09] bg-[#0C0D12] overflow-hidden divide-y divide-white/[0.07]">
                  {runs.length === 0 ? (
                    <div className="p-8 text-center text-[#8B95A7] text-xs">
                      No runs recorded for this workspace.
                    </div>
                  ) : (
                    runs.map((r) => (
                      <div
                        key={r.id}
                        onClick={() => {
                          setActiveLogOutput(r.output_log || '');
                          setActiveTab('logs');
                        }}
                        className="p-3.5 hover:bg-[#14161F] cursor-pointer transition-colors flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-3">
                          <span className="font-mono font-semibold uppercase text-white">
                            {r.action}
                          </span>
                          <span className="text-[#8B95A7]">by {r.initiated_by || 'system'}</span>
                        </div>
                        <div className="flex items-center gap-3 font-mono text-[#8B95A7] tabular-nums">
                          <span>{r.duration_seconds}s</span>
                          <span>{new Date(r.created_at).toLocaleTimeString()}</span>
                          <StatusPill status={r.status} />
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {activeTab === 'state' && (
                <div className="rounded-xl border border-white/[0.09] bg-[#0C0D12] overflow-hidden divide-y divide-white/[0.07]">
                  {stateResources.length === 0 ? (
                    <div className="p-8 text-center text-[#8B95A7] text-xs">
                      No active state resources. Approve and Apply a plan to inspect provisioned state.
                    </div>
                  ) : (
                    stateResources.map((res, idx) => (
                      <div key={idx} className="p-3.5 flex items-center justify-between text-xs">
                        <div className="flex items-center gap-3">
                          <Database className="w-4 h-4 text-[#00F0FF]" />
                          <div>
                            <p className="font-mono text-white font-medium">{res.address}</p>
                            <p className="text-[11px] text-[#8B95A7]">Type: {res.resource_type}</p>
                          </div>
                        </div>
                        <StatusPill status="active" label="Managed" />
                      </div>
                    ))
                  )}
                </div>
              )}
            </TabPanel>
          </div>
        ) : (
          <div className="lg:col-span-3 p-12 text-center rounded-2xl bg-[#0C0D12] border border-white/[0.09]">
            <Binary className="w-10 h-10 text-[#8B95A7] mx-auto mb-3" />
            <h3 className="text-sm font-display font-semibold text-white mb-1">
              No Workspace Selected
            </h3>
            <p className="text-xs text-[#8B95A7] max-w-sm mx-auto">
              Select a workspace from the list or create one from quick-start HCL templates.
            </p>
          </div>
        )}
      </div>

      <ModalDialog
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Create Terraform Workspace"
        description="Initialize an isolated HCL workspace directory with optional approval gates."
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-4">
          <div>
            <div className="text-[11px] font-mono text-[#B4BDC9] uppercase tracking-wider mb-2">
              Quick-Start HCL Templates
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {HCL_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.slug}
                  type="button"
                  onClick={() => applyTemplate(tpl)}
                  className="p-2.5 rounded-lg border border-white/10 bg-[#14161F] hover:border-[#00F0FF]/45 text-left transition-colors"
                >
                  <p className="font-medium text-xs text-white">{tpl.name}</p>
                  <p className="text-[10px] text-[#8B95A7] mt-0.5 line-clamp-2">{tpl.description}</p>
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleCreateWorkspace} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-mono text-[#B4BDC9] uppercase mb-1">
                  Workspace Name
                </label>
                <input
                  type="text"
                  required
                  value={newWsData.name}
                  onChange={(e) =>
                    setNewWsData({
                      ...newWsData,
                      name: e.target.value,
                      slug: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''),
                    })
                  }
                  placeholder="e.g. Production Network"
                  className="w-full px-3 py-2 bg-[#14161F] border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-[#00F0FF]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-mono text-[#B4BDC9] uppercase mb-1">
                  Slug
                </label>
                <input
                  type="text"
                  required
                  value={newWsData.slug}
                  onChange={(e) => setNewWsData({ ...newWsData, slug: e.target.value })}
                  placeholder="e.g. prod-network"
                  className="w-full px-3 py-2 bg-[#14161F] border border-white/10 rounded-lg text-xs text-white font-mono focus:outline-none focus:border-[#00F0FF]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-mono text-[#B4BDC9] uppercase mb-1">
                Initial main.tf HCL
              </label>
              <textarea
                value={newWsData.main_tf}
                onChange={(e) => setNewWsData({ ...newWsData, main_tf: e.target.value })}
                rows={7}
                className="w-full px-3 py-2 bg-[#050507] border border-white/10 rounded-lg text-xs font-mono text-[#E2E8F0] focus:outline-none focus:border-[#00F0FF]"
                spellCheck={false}
              />
            </div>

            <label className="flex items-start gap-2.5 p-3 rounded-lg bg-[#14161F] border border-white/10 cursor-pointer text-xs text-[#B4BDC9]">
              <input
                type="checkbox"
                checked={newWsData.requires_approval}
                onChange={(e) => setNewWsData({ ...newWsData, requires_approval: e.target.checked })}
                className="mt-0.5 accent-[#00F0FF]"
              />
              <span>
                <strong className="text-white">Require Operator Plan Approval:</strong> Block Apply and
                Destroy unless plan diff is approved.
              </span>
            </label>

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
                className="px-4 py-2 rounded-lg bg-white hover:bg-[#B4BDC9] text-[#050507] font-semibold text-xs disabled:opacity-50"
              >
                {actionLoading ? 'Creating...' : 'Create Workspace'}
              </button>
            </div>
          </form>
        </div>
      </ModalDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        busy={actionLoading}
        title="Delete Terraform Workspace"
        message={
          deleteTarget
            ? `Delete workspace '${deleteTarget.name}' and its isolated HCL files?`
            : ''
        }
        confirmLabel="Delete Workspace"
      />

      <ConfirmDialog
        open={confirmDestroy}
        onCancel={() => setConfirmDestroy(false)}
        onConfirm={() => executeAction('destroy')}
        busy={actionLoading}
        title="Destroy Managed Infrastructure"
        message="Run 'terraform destroy' on the selected workspace? Remember approved plan sign-off is required when Approval Gate is enabled."
        confirmLabel="Run Destroy"
      />
    </div>
  );
};
