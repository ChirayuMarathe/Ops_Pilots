import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../services/api';
import { StatusPill, CodeBlock } from '../components/ui';
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Clock,
  RotateCw,
  ExternalLink,
  ChevronDown,
  ChevronRight,
  Activity,
  Check,
} from 'lucide-react';

export const PipelineDetail = () => {
  const { pipelineId } = useParams();
  const [pipeline, setPipeline] = useState(null);
  const [runs, setRuns] = useState([]);
  const [selectedRun, setSelectedRun] = useState(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [expandedStage, setExpandedStage] = useState(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [pipeRes, runsRes] = await Promise.all([
        api.get(`/pipelines/${pipelineId}`),
        api.get(`/pipelines/${pipelineId}/runs`),
      ]);
      setPipeline(pipeRes.data);
      setRuns(runsRes.data);
      if (runsRes.data.length > 0) {
        setSelectedRun(runsRes.data[0]);
      }
    } catch (err) {
      console.error('Failed to load pipeline runs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [pipelineId]);

  const handleSyncRun = async (runId) => {
    try {
      setSyncing(true);
      const res = await api.post(`/pipelines/runs/${runId}/sync`);
      setSelectedRun(res.data);
      setRuns((prev) => prev.map((r) => (r.id === runId ? res.data : r)));
    } catch (err) {
      console.error('Failed to sync run:', err);
    } finally {
      setSyncing(false);
    }
  };

  const defaultStages = [
    { name: 'Run Tests', status: 'completed', conclusion: 'success' },
    { name: 'Build Docker Image', status: 'completed', conclusion: 'success' },
    { name: 'Security Scan (Trivy)', status: 'completed', conclusion: 'success' },
    { name: 'Deploy to Kubernetes', status: 'completed', conclusion: 'success' },
    { name: 'Verify Deployment', status: 'completed', conclusion: 'success' },
  ];

  const stages =
    selectedRun?.stages_data && selectedRun.stages_data.length > 0
      ? selectedRun.stages_data
      : defaultStages;

  const terminalSummary = selectedRun
    ? [
        `[workflow] ${pipeline?.workflow_file || '.github/workflows/deploy.yml'}`,
        `[run] #${selectedRun.run_number} on branch '${selectedRun.branch || 'main'}' (commit ${selectedRun.commit_hash || 'HEAD'})`,
        `[actor] triggered by ${selectedRun.triggered_by || 'webhook'} · duration ${selectedRun.duration_seconds ?? 0}s`,
        `[result] status=${selectedRun.status} conclusion=${selectedRun.conclusion || 'pending'}`,
      ].join('\n')
    : '';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/[0.09]">
        <div className="flex items-start gap-3">
          <Link
            to="/console/pipelines"
            aria-label="Back to pipelines"
            className="p-2 rounded-lg bg-[#14161F] border border-white/10 text-[#8B95A7] hover:text-white transition-colors mt-0.5"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-display font-bold tracking-tight text-white">
                {pipeline?.name || 'Pipeline'}
              </h1>
              {pipeline?.workflow_file && (
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#14161F] border border-white/10 text-[#00F0FF]">
                  {pipeline.workflow_file}
                </span>
              )}
            </div>
            <p className="text-xs text-[#8B95A7] mt-1">
              Execution run history and stage breakdown
            </p>
          </div>
        </div>

        {selectedRun && (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => handleSyncRun(selectedRun.id)}
              disabled={syncing}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#14161F] border border-white/10 text-[#E2E8F0] hover:border-white/25 transition-colors text-xs font-medium disabled:opacity-50"
            >
              <RotateCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin text-[#00F0FF]' : ''}`} />
              <span>Sync GitHub Status</span>
            </button>
            {selectedRun.html_url && (
              <a
                href={selectedRun.html_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#14161F] border border-white/10 text-[#00F0FF] hover:border-[#00F0FF]/40 transition-colors text-xs font-medium"
              >
                <span>GitHub Actions</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        )}
      </div>

      {loading ? (
        <div className="py-16 text-center text-[#8B95A7] font-mono text-xs">
          Loading execution telemetry...
        </div>
      ) : runs.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-[#0C0D12] border border-white/[0.09]">
          <Clock className="w-10 h-10 mx-auto text-[#8B95A7] mb-2" />
          <h3 className="text-sm font-display font-semibold text-white">No execution runs yet</h3>
          <p className="text-xs text-[#8B95A7] mt-1">
            Dispatch this pipeline or push a commit to start recording runs.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-1 space-y-2.5">
            <h2 className="text-[11px] font-mono uppercase tracking-wider text-[#8B95A7] px-1">
              Execution Runs
            </h2>
            <div className="space-y-2">
              {runs.map((run) => {
                const selected = selectedRun?.id === run.id;
                return (
                  <button
                    key={run.id}
                    type="button"
                    onClick={() => setSelectedRun(run)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-colors ${
                      selected
                        ? 'bg-[#14161F] border-[#00F0FF]/45'
                        : 'bg-[#0C0D12] border-white/[0.09] hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-mono font-semibold text-white text-xs tabular-nums">
                        Run #{run.run_number}
                      </span>
                      <StatusPill status={run.conclusion || run.status || 'pending'} />
                    </div>
                    <div className="text-xs text-[#8B95A7] space-y-0.5">
                      <div>
                        Branch:{' '}
                        <span className="text-white font-mono">{run.branch || 'main'}</span>
                      </div>
                      <div>Actor: {run.triggered_by || 'Webhook'}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-2 space-y-5">
            <div className="p-5 rounded-xl bg-[#0C0D12] border border-white/[0.09] space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/[0.08]">
                <div>
                  <h2 className="text-base font-display font-semibold text-white tabular-nums">
                    Run #{selectedRun.run_number} Stage Breakdown
                  </h2>
                  <p className="text-xs text-[#8B95A7] mt-0.5 font-mono tabular-nums">
                    branch: {selectedRun.branch || 'main'} · duration: {selectedRun.duration_seconds ?? 0}s
                  </p>
                </div>
                <StatusPill status={selectedRun.conclusion || selectedRun.status} />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {stages.map((stage, idx) => {
                  const ok = stage.conclusion === 'success' || stage.status === 'completed';
                  const bad = stage.conclusion === 'failure';
                  return (
                    <button
                      key={`bar-${idx}`}
                      type="button"
                      onClick={() => setExpandedStage(idx)}
                      className={`px-2.5 py-2 rounded-lg border text-left transition-colors ${
                        ok
                          ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'
                          : bad
                          ? 'bg-rose-500/10 border-rose-500/25 text-rose-300'
                          : 'bg-[#14161F] border-[#00F0FF]/35 text-[#00F0FF]'
                      }`}
                    >
                      <div className="text-[10px] font-mono uppercase truncate">
                        {stage.name}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2.5">
                {stages.map((stage, idx) => {
                  const isSuccess =
                    stage.conclusion === 'success' || stage.status === 'completed';
                  const isFailed = stage.conclusion === 'failure';
                  const isExpanded = expandedStage === idx;

                  return (
                    <div
                      key={idx}
                      className="rounded-xl border border-white/10 bg-[#14161F]/60 overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => setExpandedStage(isExpanded ? null : idx)}
                        className="w-full p-3.5 flex items-center justify-between hover:bg-[#14161F] text-left transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`p-2 rounded-lg border ${
                              isSuccess
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
                                : isFailed
                                ? 'bg-rose-500/10 text-rose-400 border-rose-500/25'
                                : 'bg-[#0C0D12] text-[#00F0FF] border-[#00F0FF]/30'
                            }`}
                          >
                            {isSuccess ? (
                              <CheckCircle2 className="w-4 h-4" />
                            ) : isFailed ? (
                              <XCircle className="w-4 h-4" />
                            ) : (
                              <Activity className="w-4 h-4" />
                            )}
                          </div>
                          <div>
                            <div className="text-xs font-semibold text-white">{stage.name}</div>
                            <div className="text-[11px] font-mono text-[#8B95A7] capitalize">
                              {stage.conclusion || stage.status || 'queued'}
                            </div>
                          </div>
                        </div>

                        <div className="text-[#8B95A7]">
                          {isExpanded ? (
                            <ChevronDown className="w-4 h-4" />
                          ) : (
                            <ChevronRight className="w-4 h-4" />
                          )}
                        </div>
                      </button>

                      {isExpanded && (
                        <div className="p-3.5 border-t border-white/[0.08] bg-[#050507] font-mono text-xs text-[#B4BDC9] space-y-1.5 max-h-56 overflow-y-auto overscroll-contain">
                          {stage.steps && stage.steps.length > 0 ? (
                            stage.steps.map((step, sIdx) => (
                              <div
                                key={sIdx}
                                className="flex items-center justify-between py-1 border-b border-white/[0.06] last:border-0"
                              >
                                <div className="flex items-center gap-2">
                                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                                  <span>{step.name}</span>
                                </div>
                                <span className="text-[10px] text-[#8B95A7] capitalize">
                                  {step.conclusion || step.status}
                                </span>
                              </div>
                            ))
                          ) : (
                            <div className="text-[#8B95A7] py-1">
                              Stage metadata synced from workflow run payload.
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <CodeBlock code={terminalSummary} language="run-metadata" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
