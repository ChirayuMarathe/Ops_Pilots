import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { CodeBlock, StatusPill, WorkflowExplainer } from '../components/ui';
import {
  Rocket,
  GitBranch,
  FolderGit2,
  Binary,
  Lock,
  Play,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Server,
} from 'lucide-react';

const BLUEPRINTS = [
  {
    id: 'fastapi-service',
    name: 'FastAPI Microservice + Postgres',
    summary: 'Python API service with GitHub Actions workflow, isolated HCL config, and masked DB secret.',
    defaults: {
      name: 'Analytics API',
      slug: 'analytics-api',
      repositoryUrl: 'https://github.com/org/analytics-api',
      defaultBranch: 'main',
      workflowFile: '.github/workflows/deploy.yml',
      environment: 'production',
      description: 'FastAPI microservice onboarded via Guided Deploy workflow.',
      secretKey: 'ANALYTICS_DATABASE_URL',
      secretValue: 'postgresql://app:changeme@postgres:5432/analytics',
      mainTf: `terraform {
  required_version = ">= 1.0.0"
}

resource "local_file" "service_env" {
  filename = "\${path.module}/analytics-api.env"
  content  = "APP_ENV=production\\nPORT=8000\\n"
}
`,
    },
  },
  {
    id: 'node-web-app',
    name: 'Full-Stack Web App (Vite / Next)',
    summary: 'Frontend or Node API repository deployed via container pipeline and Kubernetes checks.',
    defaults: {
      name: 'Checkout Portal',
      slug: 'checkout-portal',
      repositoryUrl: 'https://github.com/org/checkout-portal',
      defaultBranch: 'main',
      workflowFile: '.github/workflows/ci-cd.yml',
      environment: 'staging',
      description: 'Web application managed with CI/CD stage validation and Terraform config.',
      secretKey: 'CHECKOUT_WEBHOOK_SECRET',
      secretValue: 'whsec_sample_staging_9421',
      mainTf: `terraform {
  required_version = ">= 1.0.0"
}

resource "local_file" "portal_config" {
  filename = "\${path.module}/checkout-portal.json"
  content  = jsonencode({ env = "staging", replicas = 2 })
}
`,
    },
  },
  {
    id: 'custom-repo',
    name: 'Custom Git Repository',
    summary: 'Configure your own repository URL, workflow YAML path, HCL workspace, and secrets from scratch.',
    defaults: {
      name: '',
      slug: '',
      repositoryUrl: '',
      defaultBranch: 'main',
      workflowFile: '.github/workflows/deploy.yml',
      environment: 'production',
      description: '',
      secretKey: 'SERVICE_API_KEY',
      secretValue: '',
      mainTf: `terraform {
  required_version = ">= 1.0.0"
}

resource "local_file" "service_manifest" {
  filename = "\${path.module}/service.env"
  content  = "MANAGED_BY=OpsPilot\\n"
}
`,
    },
  },
];

function deriveSlug(input) {
  return String(input || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const DeployWorkflow = () => {
  const [step, setStep] = useState(1); // 1: Source | 2: Config | 3: Guardrails | 4: Provision
  const [selectedBlueprint, setSelectedBlueprint] = useState('fastapi-service');
  const [slugEdited, setSlugEdited] = useState(false);

  const initial = BLUEPRINTS[0].defaults;
  const [form, setForm] = useState({ ...initial });
  const [options, setOptions] = useState({
    attachPipeline: true,
    triggerInitialRun: true,
    createTerraform: true,
    requireApproval: true,
    storeSecret: false,
  });

  const [running, setRunning] = useState(false);
  const [stepLogs, setStepLogs] = useState([]);
  const [completedSlug, setCompletedSlug] = useState('');
  const [runError, setRunError] = useState('');

  const selectBlueprint = (bp) => {
    setSelectedBlueprint(bp.id);
    setSlugEdited(false);
    setForm({ ...bp.defaults });
  };

  const handleNameChange = (value) => {
    setForm((prev) => ({
      ...prev,
      name: value,
      slug: slugEdited ? prev.slug : deriveSlug(value),
    }));
  };

  const apiPreviewPlan = [
    `POST /api/v1/projects  -> { slug: "${form.slug || deriveSlug(form.name) || 'service'}", branch: "${form.defaultBranch}" }`,
    options.attachPipeline
      ? `POST /api/v1/pipelines -> { workflow_file: "${form.workflowFile}", trigger_type: "push" }`
      : null,
    options.attachPipeline && options.triggerInitialRun
      ? `POST /api/v1/pipelines/{id}/trigger -> { branch: "${form.defaultBranch}" }`
      : null,
    options.createTerraform
      ? `POST /api/v1/terraform/workspaces -> { slug: "${form.slug || 'service'}-infra", requires_approval: ${options.requireApproval} }`
      : null,
    options.storeSecret && form.secretValue
      ? `POST /api/v1/security/secrets -> { key: "${form.secretKey}", environment: "${form.environment}", encryption: "enc:v1" }`
      : null,
  ]
    .filter(Boolean)
    .join('\n');

  const appendLog = (entry) => {
    setStepLogs((prev) => [...prev, entry]);
  };

  const handleProvision = async () => {
    const effectiveSlug = form.slug.trim() || deriveSlug(form.name) || 'service';
    setStep(4);
    setRunning(true);
    setRunError('');
    setCompletedSlug('');
    setStepLogs([]);

    try {
      // 1. Register Project
      appendLog({ id: 'proj', label: `Registering project '${form.name}' (/${effectiveSlug})`, status: 'in_progress' });
      const projRes = await api.post('/projects', {
        name: form.name.trim(),
        slug: effectiveSlug,
        description: form.description.trim() || null,
        repository_url: form.repositoryUrl.trim() || null,
        default_branch: form.defaultBranch.trim() || 'main',
      });
      const createdProject = projRes.data;
      setStepLogs((prev) =>
        prev.map((item) =>
          item.id === 'proj'
            ? { ...item, status: 'completed', detail: `Project ID ${createdProject.id} persisted.` }
            : item
        )
      );

      // 2. Attach CI/CD Pipeline + optional trigger
      if (options.attachPipeline) {
        appendLog({ id: 'pipe', label: `Linking CI/CD workflow ${form.workflowFile}`, status: 'in_progress' });
        const pipeRes = await api.post('/pipelines', {
          project_id: createdProject.id,
          name: `${createdProject.name} Delivery`,
          workflow_file: form.workflowFile.trim() || '.github/workflows/deploy.yml',
          trigger_type: 'push',
          is_active: true,
        });
        setStepLogs((prev) =>
          prev.map((item) =>
            item.id === 'pipe'
              ? { ...item, status: 'completed', detail: `Pipeline ID ${pipeRes.data.id} linked.` }
              : item
          )
        );

        if (options.triggerInitialRun) {
          appendLog({ id: 'run', label: `Dispatching initial pipeline run on '${form.defaultBranch}'`, status: 'in_progress' });
          const runRes = await api.post(`/pipelines/${pipeRes.data.id}/trigger`, {
            branch: form.defaultBranch.trim() || 'main',
          });
          setStepLogs((prev) =>
            prev.map((item) =>
              item.id === 'run'
                ? {
                    ...item,
                    status: 'completed',
                    detail: `Run #${runRes.data.run_number} queued (${runRes.data.status}).`,
                  }
                : item
            )
          );
        }
      }

      // 3. Provision Terraform Workspace
      if (options.createTerraform) {
        const wsSlug = `${effectiveSlug}-infra`;
        appendLog({ id: 'tf', label: `Creating isolated Terraform workspace '${wsSlug}'`, status: 'in_progress' });
        const tfRes = await api.post('/terraform/workspaces', {
          name: `${createdProject.name} Infrastructure`,
          slug: wsSlug,
          description: `Managed IaC stack for ${createdProject.name} (${form.environment}).`,
          main_tf: form.mainTf,
          requires_approval: options.requireApproval,
        });
        setStepLogs((prev) =>
          prev.map((item) =>
            item.id === 'tf'
              ? {
                  ...item,
                  status: 'completed',
                  detail: `Workspace '${tfRes.data.slug}' created (approval gate: ${options.requireApproval}).`,
                }
              : item
          )
        );
      }

      // 4. Encrypt Initial Secret
      if (options.storeSecret && form.secretValue.trim()) {
        appendLog({ id: 'sec', label: `Encrypting secret '${form.secretKey}' (${form.environment})`, status: 'in_progress' });
        const secRes = await api.post('/security/secrets', {
          name: `${createdProject.name} ${form.secretKey}`,
          key: form.secretKey.trim().toUpperCase(),
          value: form.secretValue,
          environment: form.environment,
          description: `Provisioned via Guided Deploy for ${createdProject.slug}.`,
          provider: 'local',
        });
        setStepLogs((prev) =>
          prev.map((item) =>
            item.id === 'sec'
              ? { ...item, status: 'completed', detail: `Stored masked ${secRes.data.masked_value}.` }
              : item
          )
        );
      }

      setCompletedSlug(createdProject.slug);
    } catch (err) {
      const detail = err.response?.data?.detail || err.message || 'Provisioning step failed.';
      setRunError(detail);
      setStepLogs((prev) =>
        prev.map((item) =>
          item.status === 'in_progress' ? { ...item, status: 'failed', detail } : item
        )
      );
    } finally {
      setRunning(false);
    }
  };

  const stepsMeta = [
    { num: 1, title: 'Source Blueprint' },
    { num: 2, title: 'Repository & Env' },
    { num: 3, title: 'Pipelines, IaC & Vault' },
    { num: 4, title: 'Provision & Trace' },
  ];

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.09] pb-5">
        <div>
          <h1 className="text-2xl font-display font-bold tracking-tight text-white">
            Guided Onboarding &amp; Deploy Workflow
          </h1>
          <p className="text-xs text-[#8B95A7] mt-1">
            Step-by-step setup linking your repository, CI/CD workflow, approval-gated Terraform stack, and Vault secrets
          </p>
        </div>

        <Link
          to="/console/projects"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#14161F] border border-white/10 text-[#E2E8F0] hover:border-white/25 text-xs font-medium self-start sm:self-auto"
        >
          <FolderGit2 className="w-3.5 h-3.5" />
          <span>View All Projects</span>
        </Link>
      </div>

      <WorkflowExplainer
        title="How this guided flow mirrors self-hosted PaaS onboarding inside OpsPilot"
        summary="Instead of navigating four separate menus, this wizard chains real OpsPilot REST calls sequentially—registering the Project slug, attaching the CI/CD pipeline, creating an isolated Terraform workspace matching that slug, and encrypting runtime secrets—then opens the cross-layer Project Trace."
        steps={['Choose Source', 'Configure Slug & Branch', 'Enable Guardrails', 'Provision & Open Trace']}
      />

      {/* Horizontal Step Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {stepsMeta.map((item) => {
          const active = step === item.num;
          const done = step > item.num || (item.num === 4 && Boolean(completedSlug));
          return (
            <button
              key={item.num}
              type="button"
              disabled={running || item.num === 4}
              onClick={() => item.num < 4 && setStep(item.num)}
              className={`p-3 rounded-xl border text-left transition-colors ${
                active
                  ? 'bg-[#14161F] border-[#00F0FF]/50'
                  : done
                  ? 'bg-[#0C0D12] border-emerald-500/35'
                  : 'bg-[#0C0D12] border-white/[0.08] opacity-75'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className={active ? 'text-[#00F0FF]' : done ? 'text-emerald-400' : 'text-[#8B95A7]'}>
                  STEP 0{item.num}
                </span>
                {done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
              </div>
              <div className="text-xs font-display font-semibold text-white mt-1">
                {item.title}
              </div>
            </button>
          );
        })}
      </div>

      {/* Step 1: Source Blueprint */}
      {step === 1 && (
        <div className="p-6 rounded-2xl bg-[#0C0D12] border border-white/[0.09] space-y-5">
          <div>
            <h2 className="text-base font-display font-semibold text-white">
              1. Pick a starting blueprint
            </h2>
            <p className="text-xs text-[#8B95A7] mt-1">
              Select a starter configuration to pre-populate pipeline and Terraform files, or configure your own Git repository.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {BLUEPRINTS.map((bp) => {
              const selected = selectedBlueprint === bp.id;
              return (
                <button
                  key={bp.id}
                  type="button"
                  onClick={() => selectBlueprint(bp)}
                  className={`p-4 rounded-xl border text-left transition-colors flex flex-col justify-between gap-3 ${
                    selected
                      ? 'bg-[#14161F] border-[#00F0FF]/55'
                      : 'bg-[#050507] border-white/10 hover:border-white/25'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Server className={`w-4 h-4 ${selected ? 'text-[#00F0FF]' : 'text-[#8B95A7]'}`} />
                      {selected && <StatusPill status="planned" label="Selected" />}
                    </div>
                    <h3 className="text-sm font-display font-semibold text-white">{bp.name}</h3>
                    <p className="text-xs text-[#8B95A7] leading-relaxed">{bp.summary}</p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex justify-end pt-3 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white hover:bg-[#B4BDC9] text-[#050507] text-xs font-semibold transition-all duration-150 active:scale-[0.98]"
            >
              <span>Continue to Repository &amp; Env</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Repository & Environment */}
      {step === 2 && (
        <div className="p-6 rounded-2xl bg-[#0C0D12] border border-white/[0.09] space-y-5">
          <div>
            <h2 className="text-base font-display font-semibold text-white">
              2. Configure service repository &amp; target environment
            </h2>
            <p className="text-xs text-[#8B95A7] mt-1">
              The project slug connects Docker containers, Kubernetes pods, and Loki log streams automatically.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="wf-name" className="block text-[11px] font-mono text-[#B4BDC9] uppercase mb-1.5">
                Service / Project Name
              </label>
              <input
                id="wf-name"
                type="text"
                required
                value={form.name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="e.g. Analytics API"
                className="w-full px-3.5 py-2 rounded-lg bg-[#14161F] border border-white/10 text-white text-xs focus:outline-none focus:border-[#00F0FF]"
              />
            </div>

            <div>
              <label htmlFor="wf-slug" className="block text-[11px] font-mono text-[#B4BDC9] uppercase mb-1.5">
                Project Slug (Correlation Key)
              </label>
              <input
                id="wf-slug"
                type="text"
                required
                value={form.slug}
                onChange={(e) => {
                  setSlugEdited(true);
                  setForm({ ...form, slug: e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, '') });
                }}
                placeholder="e.g. analytics-api"
                className="w-full px-3.5 py-2 rounded-lg bg-[#14161F] border border-white/10 text-white font-mono text-xs focus:outline-none focus:border-[#00F0FF]"
              />
            </div>

            <div>
              <label htmlFor="wf-repo" className="block text-[11px] font-mono text-[#B4BDC9] uppercase mb-1.5">
                Git Repository URL
              </label>
              <input
                id="wf-repo"
                type="url"
                value={form.repositoryUrl}
                onChange={(e) => setForm({ ...form, repositoryUrl: e.target.value })}
                placeholder="https://github.com/org/repo"
                className="w-full px-3.5 py-2 rounded-lg bg-[#14161F] border border-white/10 text-white font-mono text-xs focus:outline-none focus:border-[#00F0FF]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="wf-branch" className="block text-[11px] font-mono text-[#B4BDC9] uppercase mb-1.5">
                  Default Branch
                </label>
                <input
                  id="wf-branch"
                  type="text"
                  value={form.defaultBranch}
                  onChange={(e) => setForm({ ...form, defaultBranch: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-lg bg-[#14161F] border border-white/10 text-white font-mono text-xs focus:outline-none focus:border-[#00F0FF]"
                />
              </div>

              <div>
                <label htmlFor="wf-env" className="block text-[11px] font-mono text-[#B4BDC9] uppercase mb-1.5">
                  Environment
                </label>
                <select
                  id="wf-env"
                  value={form.environment}
                  onChange={(e) => setForm({ ...form, environment: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-lg bg-[#14161F] border border-white/10 text-white text-xs focus:outline-none focus:border-[#00F0FF]"
                >
                  <option value="production">production</option>
                  <option value="staging">staging</option>
                  <option value="development">development</option>
                </select>
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="wf-desc" className="block text-[11px] font-mono text-[#B4BDC9] uppercase mb-1.5">
              Description
            </label>
            <input
              id="wf-desc"
              type="text"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Short workload summary..."
              className="w-full px-3.5 py-2 rounded-lg bg-[#14161F] border border-white/10 text-white text-xs focus:outline-none focus:border-[#00F0FF]"
            />
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#14161F] border border-white/10 text-[#B4BDC9] hover:text-white text-xs"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>

            <button
              type="button"
              disabled={!form.name.trim()}
              onClick={() => setStep(3)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white hover:bg-[#B4BDC9] text-[#050507] text-xs font-semibold disabled:opacity-50"
            >
              <span>Configure Pipelines &amp; Guardrails</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Guardrails, Terraform & Vault */}
      {step === 3 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 p-6 rounded-2xl bg-[#0C0D12] border border-white/[0.09] space-y-5">
            <h2 className="text-base font-display font-semibold text-white">
              3. Delivery, IaC gates, and secrets setup
            </h2>

            <div className="space-y-3">
              <div className="p-4 rounded-xl bg-[#14161F] border border-white/10 space-y-3">
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <div className="flex items-center gap-2.5">
                    <GitBranch className="w-4 h-4 text-[#00F0FF]" />
                    <div>
                      <div className="text-xs font-semibold text-white">Attach CI/CD Pipeline</div>
                      <div className="text-[11px] text-[#8B95A7]">Link a GitHub Actions workflow path</div>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={options.attachPipeline}
                    onChange={(e) => setOptions({ ...options, attachPipeline: e.target.checked })}
                    className="accent-[#00F0FF]"
                  />
                </label>

                {options.attachPipeline && (
                  <div className="pt-2 border-t border-white/[0.08] space-y-2.5">
                    <input
                      type="text"
                      value={form.workflowFile}
                      onChange={(e) => setForm({ ...form, workflowFile: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg bg-[#050507] border border-white/10 text-white font-mono text-xs"
                    />
                    <label className="flex items-center gap-2 text-xs text-[#B4BDC9] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={options.triggerInitialRun}
                        onChange={(e) => setOptions({ ...options, triggerInitialRun: e.target.checked })}
                        className="accent-[#00F0FF]"
                      />
                      <span>Dispatch initial verification run immediately</span>
                    </label>
                  </div>
                )}
              </div>

              <div className="p-4 rounded-xl bg-[#14161F] border border-white/10 space-y-3">
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <div className="flex items-center gap-2.5">
                    <Binary className="w-4 h-4 text-[#A3E635]" />
                    <div>
                      <div className="text-xs font-semibold text-white">Provision Terraform Workspace</div>
                      <div className="text-[11px] text-[#8B95A7]">Creates isolated HCL workspace matching service slug</div>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={options.createTerraform}
                    onChange={(e) => setOptions({ ...options, createTerraform: e.target.checked })}
                    className="accent-[#00F0FF]"
                  />
                </label>

                {options.createTerraform && (
                  <label className="flex items-center gap-2 pt-2 border-t border-white/[0.08] text-xs text-[#B4BDC9] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={options.requireApproval}
                      onChange={(e) => setOptions({ ...options, requireApproval: e.target.checked })}
                      className="accent-[#00F0FF]"
                    />
                    <span>Enforce HTTP 403 Plan Approval Gate before Apply / Destroy</span>
                  </label>
                )}
              </div>

              <div className="p-4 rounded-xl bg-[#14161F] border border-white/10 space-y-3">
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <div className="flex items-center gap-2.5">
                    <Lock className="w-4 h-4 text-amber-400" />
                    <div>
                      <div className="text-xs font-semibold text-white">Store Runtime Secret (enc:v1 Vault)</div>
                      <div className="text-[11px] text-[#8B95A7]">Encrypted with per-secret nonce + HMAC tag</div>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={options.storeSecret}
                    onChange={(e) => setOptions({ ...options, storeSecret: e.target.checked })}
                    className="accent-[#00F0FF]"
                  />
                </label>

                {options.storeSecret && (
                  <div className="pt-2 border-t border-white/[0.08] grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={form.secretKey}
                      onChange={(e) =>
                        setForm({ ...form, secretKey: e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, '_') })
                      }
                      placeholder="KEY_NAME"
                      className="px-3 py-1.5 rounded-lg bg-[#050507] border border-white/10 text-white font-mono text-xs"
                    />
                    <input
                      type="password"
                      value={form.secretValue}
                      onChange={(e) => setForm({ ...form, secretValue: e.target.value })}
                      placeholder="Secret value..."
                      className="px-3 py-1.5 rounded-lg bg-[#050507] border border-white/10 text-white font-mono text-xs"
                    />
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-white/[0.08]">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#14161F] border border-white/10 text-[#B4BDC9] hover:text-white text-xs"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>

              <button
                type="button"
                onClick={handleProvision}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white hover:bg-[#B4BDC9] text-[#050507] text-xs font-semibold transition-all duration-150 active:scale-[0.98]"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Provision Stack</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 p-5 rounded-2xl bg-[#0C0D12] border border-white/[0.09] space-y-3">
            <h3 className="text-xs font-mono uppercase tracking-wider text-[#8B95A7]">
              API Operations Execution Plan
            </h3>
            <CodeBlock code={apiPreviewPlan} language="http-sequence" maxHeightClass="max-h-72" />
            <p className="text-[11px] text-[#8B95A7] leading-relaxed">
              OpsPilot executes these exact API endpoints cleanly under your RBAC session and logs each action to <span className="font-mono text-white">AuditLog</span>.
            </p>
          </div>
        </div>
      )}

      {/* Step 4: Live Provisioning Log */}
      {step === 4 && (
        <div className="p-6 rounded-2xl bg-[#0C0D12] border border-white/[0.09] space-y-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-display font-semibold text-white">
              4. Execution Trace
            </h2>
            <StatusPill
              status={running ? 'in_progress' : runError ? 'failed' : 'completed'}
              label={running ? 'Running' : runError ? 'Error' : 'Provisioned'}
            />
          </div>

          <div className="space-y-2.5">
            {stepLogs.map((entry) => (
              <div
                key={entry.id}
                className="p-3.5 rounded-xl bg-[#14161F] border border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-center gap-2.5">
                  {entry.status === 'in_progress' ? (
                    <Loader2 className="w-4 h-4 text-[#00F0FF] animate-spin" />
                  ) : entry.status === 'completed' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-400" />
                  )}
                  <span className="font-medium text-white">{entry.label}</span>
                </div>
                {entry.detail && (
                  <span className="font-mono text-[11px] text-[#B4BDC9]">{entry.detail}</span>
                )}
              </div>
            ))}
          </div>

          {runError && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center justify-between gap-3"
            >
              <span>{runError}</span>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-3 py-1 rounded bg-rose-500/20 text-white font-medium flex-shrink-0"
              >
                Adjust Slug / Settings
              </button>
            </div>
          )}

          {completedSlug && !running && (
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex flex-wrap items-center justify-between gap-4">
              <div className="text-xs text-emerald-200">
                All requested resources for <span className="font-mono font-semibold">/{completedSlug}</span> are provisioned. Open the cross-layer trace inspector to view them together.
              </div>
              <Link
                to={`/console/projects/${completedSlug}`}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white hover:bg-[#B4BDC9] text-[#050507] text-xs font-semibold transition-colors"
              >
                <Rocket className="w-3.5 h-3.5" />
                <span>Inspect /{completedSlug} Stack</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
