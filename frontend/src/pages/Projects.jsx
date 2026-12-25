import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { formatRelativeTime } from '../config/navigation';
import {
  ModalDialog,
  ConfirmDialog,
  StatusPill,
  WorkflowExplainer,
} from '../components/ui';
import {
  FolderGit2,
  Plus,
  Rocket,
  GitBranch,
  ExternalLink,
  Trash2,
  AlertCircle,
  Search,
  ArrowUpRight,
} from 'lucide-react';

function deriveSlug(input) {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const Projects = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('recent');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedIds, setSelectedIds] = useState([]);
  const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false);

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [description, setDescription] = useState('');
  const [repositoryUrl, setRepositoryUrl] = useState('');
  const [defaultBranch, setDefaultBranch] = useState('main');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchProjects = async () => {
    try {
      setLoading(true);
      const res = await api.get('/projects');
      setProjects(res.data);
    } catch (err) {
      console.error('Failed to load projects:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const openCreateModal = () => {
    setFormError('');
    setName('');
    setSlug('');
    setSlugManuallyEdited(false);
    setDescription('');
    setRepositoryUrl('');
    setDefaultBranch('main');
    setShowModal(true);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);

    const effectiveSlug = slug.trim() || deriveSlug(name) || 'project';

    try {
      await api.post('/projects', {
        name: name.trim(),
        slug: effectiveSlug,
        description: description.trim() || null,
        repository_url: repositoryUrl.trim() || null,
        default_branch: defaultBranch.trim() || 'main',
      });
      setShowModal(false);
      fetchProjects();
    } catch (err) {
      setFormError(err.response?.data?.detail || 'Failed to create project.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await api.delete(`/projects/${deleteTarget.id}`);
      setSelectedIds((prev) => prev.filter((id) => id !== deleteTarget.id));
      setDeleteTarget(null);
      fetchProjects();
    } catch (err) {
      console.error('Failed to delete project:', err);
    } finally {
      setDeleting(false);
    }
  };

  const handleConfirmBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    try {
      setDeleting(true);
      await Promise.all(selectedIds.map((id) => api.delete(`/projects/${id}`)));
      setSelectedIds([]);
      setShowBulkDeleteConfirm(false);
      fetchProjects();
    } catch (err) {
      console.error('Failed to bulk delete projects:', err);
    } finally {
      setDeleting(false);
    }
  };

  const toggleProjectSelection = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const filteredProjects = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    const list = projects.filter((p) => {
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q);
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active'
          ? String(p.status).toLowerCase() === 'active'
          : String(p.status).toLowerCase() !== 'active');
      return matchesSearch && matchesStatus;
    });

    const sorted = [...list];
    if (sortBy === 'name') {
      sorted.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === 'status') {
      sorted.sort((a, b) => String(a.status).localeCompare(String(b.status)));
    } else {
      sorted.sort(
        (a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
      );
    }
    return sorted;
  }, [projects, searchTerm, statusFilter, sortBy]);

  const allFilteredSelected =
    filteredProjects.length > 0 &&
    filteredProjects.every((p) => selectedIds.includes(p.id));

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      const visibleSet = new Set(filteredProjects.map((p) => p.id));
      setSelectedIds((prev) => prev.filter((id) => !visibleSet.has(id)));
    } else {
      const merged = new Set([...selectedIds, ...filteredProjects.map((p) => p.id)]);
      setSelectedIds(Array.from(merged));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.09] pb-5">
        <div>
          <h1 className="text-2xl font-display font-bold tracking-tight text-white">
            Application Projects
          </h1>
          <p className="text-xs text-[#8B95A7] mt-1">
            Register repositories and open any project to inspect its cross-layer deployment trace
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/console/deploy"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#14161F] hover:bg-[#1C1F2B] border border-white/[0.14] text-white font-medium transition-colors text-xs"
          >
            <Rocket className="w-3.5 h-3.5 text-[#00F0FF]" />
            <span>Guided Deploy</span>
          </Link>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white hover:bg-[#B4BDC9] text-[#050507] font-semibold transition-all duration-150 active:scale-[0.98] text-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Register New Project</span>
          </button>
        </div>
      </div>

      <WorkflowExplainer
        title="Beginner Guide: How a registered project links all OpsPilot layers"
        summary="A Project ties together a GitHub repository slug (for example, 'job-ai') with CI/CD workflow runs, matching Docker containers, Kubernetes Deployments/Pods, Terraform stacks, and Loki/Prometheus telemetry."
        steps={[
          'Register Project Slug',
          'Connect Pipeline (.github/workflows)',
          'Match Containers & Pods by Slug',
          'Open Deep Trace Inspector',
        ]}
        tryItHint="Click 'Inspect Stack' on any project card below to see all correlated infrastructure layers on one screen."
      />

      <div className="p-3 rounded-xl bg-[#0C0D12] border border-white/[0.09] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 text-xs text-[#B4BDC9] cursor-pointer select-none px-2 py-1 rounded-md hover:bg-[#14161F]">
            <input
              type="checkbox"
              checked={allFilteredSelected}
              onChange={toggleSelectAll}
              disabled={filteredProjects.length === 0}
              className="rounded border-white/20 bg-[#050507] accent-[#00F0FF]"
            />
            <span className="font-mono text-[11px]">Select All</span>
          </label>

          {selectedIds.length > 0 && (
            <button
              type="button"
              onClick={() => setShowBulkDeleteConfirm(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-300 text-xs font-medium transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete Selected ({selectedIds.length})</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 flex-1 lg:justify-end">
          <div className="relative w-full sm:flex-1 sm:min-w-[200px] lg:max-w-xs">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-[#8B95A7]" />
            <input
              type="text"
              placeholder="Filter services..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#050507] border border-white/10 text-white placeholder-[#8B95A7] focus:outline-none focus:border-[#00F0FF] text-xs font-mono transition-colors duration-150"
            />
          </div>

          <div className="inline-flex rounded-lg bg-[#050507] border border-white/10 p-0.5">
            {['all', 'active', 'other'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-mono uppercase transition-colors ${
                  statusFilter === st
                    ? 'bg-[#FFFFFF] text-[#050507] font-semibold'
                    : 'text-[#8B95A7] hover:text-white'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <select
            aria-label="Sort projects"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-[#050507] border border-white/10 text-xs font-mono text-[#E2E8F0] focus:outline-none focus:border-[#00F0FF]"
          >
            <option value="recent">Recently created</option>
            <option value="name">Name (A-Z)</option>
            <option value="status">Status</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="py-16 text-center text-[#8B95A7] text-xs font-mono">
          Loading projects...
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-[#0C0D12] border border-white/[0.09]">
          <FolderGit2 className="w-10 h-10 mx-auto text-[#8B95A7] mb-3" />
          <h3 className="text-sm font-display font-semibold text-white">
            No matching projects found
          </h3>
          <p className="text-xs text-[#8B95A7] max-w-md mx-auto mt-1 mb-5">
            Register your application repository to track builds, containers, Kubernetes workloads, and telemetry.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="px-4 py-2 rounded-lg bg-white hover:bg-[#B4BDC9] text-[#050507] text-xs font-semibold transition-colors"
          >
            Register Project
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredProjects.map((project) => {
            const isChecked = selectedIds.includes(project.id);
            const isHealthy = String(project.status).toLowerCase() === 'active';
            return (
            <div
              key={project.id}
              className={`relative p-5 rounded-xl bg-[#0C0D12] border transition-colors duration-150 flex flex-col justify-between ${
                isChecked
                  ? 'border-[#00F0FF]/55 bg-[#14161F]/40'
                  : 'border-white/[0.09] hover:border-white/25'
              }`}
            >
              <span
                className={`absolute top-3.5 right-3.5 w-2 h-2 rounded-full ${
                  isHealthy ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
                title={`Status: ${project.status}`}
              />
              <div>
                <div className="flex items-start justify-between gap-2 pr-4">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleProjectSelection(project.id)}
                      aria-label={`Select ${project.name}`}
                      className="rounded border-white/20 bg-[#050507] accent-[#00F0FF] flex-shrink-0"
                    />
                    <div className="p-2 rounded-lg bg-[#14161F] text-[#00F0FF] border border-white/10 flex-shrink-0">
                      <FolderGit2 className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <Link
                        to={`/console/projects/${project.slug}`}
                        className="font-display font-semibold text-white hover:text-[#00F0FF] text-sm block truncate transition-colors"
                      >
                        {project.name}
                      </Link>
                      <span className="font-mono text-[11px] text-[#8B95A7]">/{project.slug}</span>
                    </div>
                  </div>
                  <StatusPill status={project.status} className="flex-shrink-0" />
                </div>

                <p className="text-xs text-[#B4BDC9] mt-3 line-clamp-2 leading-relaxed">
                  {project.description || 'No description provided.'}
                </p>

                <div className="mt-4 pt-3 border-t border-white/[0.08] space-y-1.5 text-xs text-[#8B95A7]">
                  <div className="flex items-center gap-2">
                    <GitBranch className="w-3.5 h-3.5 flex-shrink-0" />
                    <span>
                      Default branch:{' '}
                      <span className="text-white font-mono">{project.default_branch}</span>
                    </span>
                  </div>
                  {project.repository_url && (
                    <div className="flex items-center gap-2 truncate">
                      <ExternalLink className="w-3.5 h-3.5 flex-shrink-0" />
                      <a
                        href={project.repository_url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#00F0FF] hover:underline truncate font-mono text-[11px]"
                      >
                        {project.repository_url}
                      </a>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-white/[0.08] flex items-center justify-between gap-2">
                <Link
                  to={`/console/projects/${project.slug}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#14161F] hover:bg-[#1C1F2B] border border-[#00F0FF]/30 text-[#00F0FF] text-xs font-medium transition-colors duration-150"
                >
                  <span>Inspect Stack</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>

                <div className="flex items-center gap-2">
                  <span
                    className="text-[10px] font-mono text-[#8B95A7] tabular-nums"
                    title={new Date(project.created_at).toLocaleString()}
                  >
                    Created {formatRelativeTime(project.created_at)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(project)}
                    title="Delete project"
                    aria-label={`Delete ${project.name}`}
                    className="p-1.5 rounded-md hover:bg-[#14161F] text-[#8B95A7] hover:text-rose-400 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
            );
          })}
        </div>
      )}

      <ModalDialog
        open={showModal}
        onClose={() => setShowModal(false)}
        title="Register New Project"
        description="Connect a service repository to correlate CI/CD runs, containers, Kubernetes workloads, and telemetry."
      >
        {formError && (
          <div
            role="alert"
            className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label
              htmlFor="proj-name"
              className="block text-[11px] font-mono text-[#B4BDC9] uppercase tracking-wider mb-1.5"
            >
              Project Name
            </label>
            <input
              id="proj-name"
              type="text"
              required
              placeholder="e.g. Payment Gateway"
              value={name}
              onChange={(e) => {
                const newName = e.target.value;
                setName(newName);
                if (!slugManuallyEdited) {
                  setSlug(deriveSlug(newName));
                }
              }}
              className="w-full px-3.5 py-2 rounded-lg bg-[#14161F] border border-white/10 text-white placeholder-[#8B95A7] text-xs focus:outline-none focus:border-[#00F0FF]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="proj-slug"
                className="block text-[11px] font-mono text-[#B4BDC9] uppercase tracking-wider"
              >
                Project Slug (URL Identifier)
              </label>
              <span className="text-[10px] text-[#8B95A7] font-mono">Auto-derived if blank</span>
            </div>
            <input
              id="proj-slug"
              type="text"
              placeholder={name ? deriveSlug(name) || 'project' : 'e.g. payment-gateway'}
              value={slug}
              onChange={(e) => {
                setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''));
                setSlugManuallyEdited(true);
              }}
              className="w-full px-3.5 py-2 rounded-lg bg-[#14161F] border border-white/10 text-white placeholder-[#8B95A7] text-xs font-mono focus:outline-none focus:border-[#00F0FF]"
            />
          </div>

          <div>
            <label
              htmlFor="proj-repo"
              className="block text-[11px] font-mono text-[#B4BDC9] uppercase tracking-wider mb-1.5"
            >
              Repository URL
            </label>
            <input
              id="proj-repo"
              type="url"
              placeholder="https://github.com/organization/repo"
              value={repositoryUrl}
              onChange={(e) => setRepositoryUrl(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg bg-[#14161F] border border-white/10 text-white placeholder-[#8B95A7] text-xs font-mono focus:outline-none focus:border-[#00F0FF]"
            />
          </div>

          <div>
            <label
              htmlFor="proj-branch"
              className="block text-[11px] font-mono text-[#B4BDC9] uppercase tracking-wider mb-1.5"
            >
              Default Branch
            </label>
            <input
              id="proj-branch"
              type="text"
              required
              value={defaultBranch}
              onChange={(e) => setDefaultBranch(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg bg-[#14161F] border border-white/10 text-white text-xs font-mono focus:outline-none focus:border-[#00F0FF]"
            />
          </div>

          <div>
            <label
              htmlFor="proj-desc"
              className="block text-[11px] font-mono text-[#B4BDC9] uppercase tracking-wider mb-1.5"
            >
              Description
            </label>
            <textarea
              id="proj-desc"
              rows={2}
              placeholder="Briefly describe this service..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg bg-[#14161F] border border-white/10 text-white placeholder-[#8B95A7] text-xs focus:outline-none focus:border-[#00F0FF]"
            />
          </div>

          <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-white/10">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="px-4 py-2 rounded-lg bg-[#14161F] hover:bg-[#1C1F2B] text-[#B4BDC9] hover:text-white border border-white/10 text-xs font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-lg bg-white hover:bg-[#B4BDC9] text-[#050507] text-xs font-semibold transition-all duration-150 active:scale-[0.98] disabled:opacity-50"
            >
              {submitting ? 'Creating...' : 'Register Project'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        busy={deleting}
        title="Delete Project"
        message={
          deleteTarget
            ? `Delete project '${deleteTarget.name}' (/${deleteTarget.slug})? Connected metadata links will be removed.`
            : ''
        }
        confirmLabel="Delete Project"
      />

      <ConfirmDialog
        open={showBulkDeleteConfirm}
        onCancel={() => setShowBulkDeleteConfirm(false)}
        onConfirm={handleConfirmBulkDelete}
        busy={deleting}
        title={`Delete ${selectedIds.length} Selected Projects`}
        message={`Delete all ${selectedIds.length} checked projects and their connected pipeline metadata? This action cannot be undone.`}
        confirmLabel={`Delete ${selectedIds.length} Projects`}
      />
    </div>
  );
};
