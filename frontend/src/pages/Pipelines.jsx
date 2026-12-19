import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { ModalDialog, StatusPill, WorkflowExplainer } from '../components/ui';
import {
  PlayCircle,
  Plus,
  GitBranch,
  Play,
  CheckCircle2,
  AlertCircle,
  FolderGit2,
  RefreshCw,
  ChevronRight,
  Search,
} from 'lucide-react';

export const Pipelines = () => {
  const [pipelines, setPipelines] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [triggerFilter, setTriggerFilter] = useState('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showTriggerModal, setShowTriggerModal] = useState(false);
  const [selectedPipeline, setSelectedPipeline] = useState(null);

  const [projectId, setProjectId] = useState('');
  const [name, setName] = useState('');
  const [workflowFile, setWorkflowFile] = useState('.github/workflows/deploy.yml');
  const [triggerType, setTriggerType] = useState('push');
  const [submitting, setSubmitting] = useState(false);
  const [createError, setCreateError] = useState('');

  const [triggerBranch, setTriggerBranch] = useState('main');
  const [triggering, setTriggering] = useState(false);
  const [triggerError, setTriggerError] = useState('');
  const [triggerSuccess, setTriggerSuccess] = useState(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [pipeRes, projRes] = await Promise.all([
        api.get('/pipelines'),
        api.get('/projects'),
      ]);
      setPipelines(pipeRes.data);
      setProjects(projRes.data);
      if (projRes.data.length > 0 && !projectId) {
        setProjectId(projRes.data[0].id);
      }
    } catch (err) {
      console.error('Failed to load pipelines:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreatePipeline = async (e) => {
    e.preventDefault();
    setCreateError('');
    setSubmitting(true);

    try {
      await api.post('/pipelines', {
        project_id: projectId,
        name,
        workflow_file: workflowFile,
        trigger_type: triggerType,
        is_active: true,
      });
      setShowCreateModal(false);
      setName('');
      fetchData();
    } catch (err) {
      setCreateError(err.response?.data?.detail || 'Failed to register pipeline.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTriggerPipeline = async (e) => {
    e.preventDefault();
    if (!selectedPipeline) return;
    setTriggering(true);
    setTriggerError('');

    try {
      const res = await api.post(`/pipelines/${selectedPipeline.id}/trigger`, {
        branch: triggerBranch,
      });
      setTriggerSuccess(res.data);
      setTimeout(() => {
        setShowTriggerModal(false);
        setTriggerSuccess(null);
        fetchData();
      }, 1100);
    } catch (err) {
      setTriggerError(err.response?.data?.detail || 'Failed to dispatch workflow.');
    } finally {
      setTriggering(false);
    }
  };

  const openTriggerModal = (pipe) => {
    setSelectedPipeline(pipe);
    setTriggerBranch('main');
    setTriggerError('');
    setTriggerSuccess(null);
    setShowTriggerModal(true);
  };

  const filteredPipelines = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    return pipelines.filter((pipe) => {
      const matchesTrigger = triggerFilter === 'all' || pipe.trigger_type === triggerFilter;
      if (!matchesTrigger) return false;
      if (!q) return true;
      const proj = projects.find((p) => p.id === pipe.project_id);
      return (
        pipe.name.toLowerCase().includes(q) ||
        (pipe.workflow_file || '').toLowerCase().includes(q) ||
        (proj?.name || '').toLowerCase().includes(q)
      );
    });
  }, [pipelines, projects, searchTerm, triggerFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/[0.09]">
        <div>
          <h1 className="text-2xl font-display font-bold tracking-tight text-white">
            CI/CD Pipelines
          </h1>
          <p className="text-xs text-[#8B95A7] mt-1">
            Orchestrate GitHub Actions workflows, inspect stages, and track execution history
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={fetchData}
            title="Refresh pipelines"
            aria-label="Refresh pipelines"
            className="p-2 rounded-lg bg-[#14161F] border border-white/10 text-[#8B95A7] hover:text-white transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setCreateError('');
              setShowCreateModal(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white hover:bg-[#B4BDC9] text-[#050507] font-semibold transition-all duration-150 active:scale-[0.98] text-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Register Pipeline</span>
          </button>
        </div>
      </div>

      <WorkflowExplainer
        title="How GitHub Actions webhooks and dispatches work"
        summary="OpsPilot registers workflow paths (.github/workflows/*.yml) against Projects. When GitHub sends a signed HMAC-SHA256 webhook event or you dispatch manually, every stage records execution duration and status."
        steps={[
          'Connect GitHub PAT',
          'Register Pipeline',
          'Push Commit or Manual Run',
          'View Stage Telemetry',
        ]}
      />

      <div className="p-3 rounded-xl bg-[#0C0D12] border border-white/[0.09] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-[#8B95A7]" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filter workflows by name, project, or YAML path..."
            className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#050507] border border-white/10 text-xs font-mono text-white placeholder-[#8B95A7] focus:outline-none focus:border-[#00F0FF]"
          />
        </div>

        <div className="inline-flex flex-wrap rounded-lg bg-[#050507] border border-white/10 p-0.5 self-start sm:self-auto">
          {['all', 'push', 'pull_request', 'manual'].map((trig) => (
            <button
              key={trig}
              type="button"
              onClick={() => setTriggerFilter(trig)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-mono uppercase transition-colors ${
                triggerFilter === trig
                  ? 'bg-[#FFFFFF] text-[#050507] font-semibold'
                  : 'text-[#8B95A7] hover:text-white'
              }`}
            >
              {trig.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="py-16 text-center text-[#8B95A7] font-mono text-xs">
          Loading pipelines...
        </div>
      ) : pipelines.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-[#0C0D12] border border-white/[0.09]">
          <PlayCircle className="w-10 h-10 mx-auto text-[#8B95A7] mb-3" />
          <h3 className="text-sm font-display font-semibold text-white">
            No CI/CD pipelines defined yet
          </h3>
          <p className="text-xs text-[#8B95A7] max-w-md mx-auto mt-1 mb-5">
            Register a GitHub Actions workflow from a connected project to automate builds and rollouts.
          </p>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2 rounded-lg bg-white hover:bg-[#B4BDC9] text-[#050507] text-xs font-semibold transition-colors"
          >
            Register First Pipeline
          </button>
        </div>
      ) : filteredPipelines.length === 0 ? (
        <div className="p-10 text-center rounded-2xl bg-[#0C0D12] border border-dashed border-white/15 text-xs text-[#8B95A7]">
          No CI/CD pipelines match active search or trigger filter.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredPipelines.map((pipe) => {
            const project = projects.find((p) => p.id === pipe.project_id);
            return (
              <div
                key={pipe.id}
                className="p-5 rounded-xl bg-[#0C0D12] border border-white/[0.09] hover:border-white/25 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5">
                  <div className="p-2.5 rounded-lg bg-[#14161F] text-[#00F0FF] border border-white/10">
                    <PlayCircle className="w-4 h-4" />
                  </div>
                  <div className="space-y-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display font-semibold text-white text-sm">{pipe.name}</h3>
                        <StatusPill status={pipe.is_active ? 'active' : 'stopped'} label={pipe.trigger_type} />
                      </div>
                      <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#8B95A7] mt-1">
                        {project ? (
                          <Link
                            to={`/console/projects/${project.slug}`}
                            className="inline-flex items-center gap-1 text-[#B4BDC9] hover:text-[#00F0FF] transition-colors"
                          >
                            <FolderGit2 className="w-3.5 h-3.5" />
                            <span>{project.name}</span>
                          </Link>
                        ) : (
                          <span className="inline-flex items-center gap-1">
                            <FolderGit2 className="w-3.5 h-3.5" />
                            <span>Project</span>
                          </span>
                        )}
                        <span>·</span>
                        <span className="font-mono text-[#B4BDC9]">{pipe.workflow_file}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono text-[#8B95A7]">
                      {['Checkout', 'Build Image', 'Verify Checks', 'Rollout'].map((stage, idx) => (
                        <React.Fragment key={stage}>
                          <span className="px-2 py-0.5 rounded bg-[#050507] border border-white/10 text-[#B4BDC9]">
                            {stage}
                          </span>
                          {idx < 3 && <span className="text-[#8B95A7]/60">&rarr;</span>}
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 self-end md:self-center">
                  <Link
                    to={`/console/pipelines/${pipe.id}/history`}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#14161F] border border-white/10 text-[#E2E8F0] hover:border-white/25 transition-colors text-xs font-medium"
                  >
                    <span>Stages &amp; History</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>

                  <button
                    type="button"
                    onClick={() => openTriggerModal(pipe)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-[#B4BDC9] text-[#050507] transition-all duration-150 active:scale-[0.98] text-xs font-semibold"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Run Pipeline</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ModalDialog
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Register CI/CD Pipeline"
        description="Connect a GitHub Actions workflow path to enable automated dispatch and telemetry tracking."
      >
        {createError && (
          <div
            role="alert"
            className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{createError}</span>
          </div>
        )}

        <form onSubmit={handleCreatePipeline} className="space-y-4">
          <div>
            <label
              htmlFor="pipe-project"
              className="block text-[11px] font-mono text-[#B4BDC9] uppercase tracking-wider mb-1.5"
            >
              Target Project
            </label>
            <select
              id="pipe-project"
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg bg-[#14161F] border border-white/10 text-white text-xs focus:outline-none focus:border-[#00F0FF]"
            >
              {projects.map((proj) => (
                <option key={proj.id} value={proj.id}>
                  {proj.name} ({proj.slug})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="pipe-name"
              className="block text-[11px] font-mono text-[#B4BDC9] uppercase tracking-wider mb-1.5"
            >
              Pipeline Name
            </label>
            <input
              id="pipe-name"
              type="text"
              required
              placeholder="e.g. Production Build & Deploy"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg bg-[#14161F] border border-white/10 text-white placeholder-[#8B95A7] text-xs focus:outline-none focus:border-[#00F0FF]"
            />
          </div>

          <div>
            <label
              htmlFor="pipe-file"
              className="block text-[11px] font-mono text-[#B4BDC9] uppercase tracking-wider mb-1.5"
            >
              Workflow File
            </label>
            <input
              id="pipe-file"
              type="text"
              required
              placeholder=".github/workflows/deploy.yml"
              value={workflowFile}
              onChange={(e) => setWorkflowFile(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg bg-[#14161F] border border-white/10 text-white placeholder-[#8B95A7] text-xs font-mono focus:outline-none focus:border-[#00F0FF]"
            />
          </div>

          <div>
            <label
              htmlFor="pipe-trigger"
              className="block text-[11px] font-mono text-[#B4BDC9] uppercase tracking-wider mb-1.5"
            >
              Trigger Mechanism
            </label>
            <select
              id="pipe-trigger"
              value={triggerType}
              onChange={(e) => setTriggerType(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg bg-[#14161F] border border-white/10 text-white text-xs focus:outline-none focus:border-[#00F0FF]"
            >
              <option value="push">On Code Push (Webhook)</option>
              <option value="manual">Manual Dispatch Only</option>
              <option value="pull_request">On Pull Request</option>
            </select>
          </div>

          <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-white/10">
            <button
              type="button"
              onClick={() => setShowCreateModal(false)}
              className="px-4 py-2 rounded-lg bg-[#14161F] hover:bg-[#1C1F2B] text-[#B4BDC9] hover:text-white border border-white/10 text-xs font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !projectId}
              className="px-4 py-2 rounded-lg bg-white hover:bg-[#B4BDC9] text-[#050507] text-xs font-semibold transition-all duration-150 active:scale-[0.98] disabled:opacity-50"
            >
              {submitting ? 'Registering...' : 'Register Pipeline'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ModalDialog
        open={showTriggerModal && Boolean(selectedPipeline)}
        onClose={() => setShowTriggerModal(false)}
        title="Run Pipeline"
        description={
          selectedPipeline
            ? `Dispatch ${selectedPipeline.name} workflow run.`
            : undefined
        }
        maxWidthClass="max-w-md"
      >
        {triggerError && (
          <div
            role="alert"
            className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{triggerError}</span>
          </div>
        )}

        {triggerSuccess ? (
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>Workflow dispatched cleanly. Run #{triggerSuccess.run_number} queued.</span>
          </div>
        ) : (
          <form onSubmit={handleTriggerPipeline} className="space-y-4">
            <div>
              <label
                htmlFor="trigger-branch"
                className="block text-[11px] font-mono text-[#B4BDC9] uppercase tracking-wider mb-1.5"
              >
                Target Branch
              </label>
              <div className="relative">
                <GitBranch className="w-4 h-4 absolute left-3 top-2.5 text-[#8B95A7]" />
                <input
                  id="trigger-branch"
                  type="text"
                  required
                  value={triggerBranch}
                  onChange={(e) => setTriggerBranch(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2 rounded-lg bg-[#14161F] border border-white/10 text-white text-xs font-mono focus:outline-none focus:border-[#00F0FF]"
                />
              </div>
            </div>

            <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-white/10">
              <button
                type="button"
                onClick={() => setShowTriggerModal(false)}
                className="px-4 py-2 rounded-lg bg-[#14161F] hover:bg-[#1C1F2B] text-[#B4BDC9] hover:text-white border border-white/10 text-xs font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={triggering}
                className="px-4 py-2 rounded-lg bg-white hover:bg-[#B4BDC9] text-[#050507] text-xs font-semibold transition-all duration-150 active:scale-[0.98] inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{triggering ? 'Dispatching...' : 'Dispatch Workflow'}</span>
              </button>
            </div>
          </form>
        )}
      </ModalDialog>
    </div>
  );
};
