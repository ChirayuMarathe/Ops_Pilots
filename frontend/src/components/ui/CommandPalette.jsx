import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, FolderGit2, ArrowRight } from 'lucide-react';
import api from '../../services/api';
import { FLAT_NAV_ITEMS } from '../../config/navigation';
import { ModalDialog } from './ModalDialog';

export const CommandPalette = ({ open, onClose }) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [projects, setProjects] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIndex(0);
    api
      .get('/projects')
      .then((res) => setProjects(res.data || []))
      .catch(() => setProjects([]));
  }, [open]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const projectEntries = projects.map((proj) => ({
      id: `proj-${proj.id}`,
      label: proj.name,
      meta: `/${proj.slug}`,
      group: 'Project Trace',
      to: `/console/projects/${proj.slug}`,
      icon: FolderGit2,
      keywords: `${proj.name} ${proj.slug} ${proj.default_branch || ''}`.toLowerCase(),
    }));

    const navEntries = FLAT_NAV_ITEMS.map((nav) => ({
      id: `nav-${nav.to}`,
      label: nav.label,
      meta: nav.to,
      group: nav.section,
      to: nav.to,
      icon: nav.icon,
      keywords: `${nav.label} ${nav.section} ${nav.keywords}`.toLowerCase(),
    }));

    const combined = [...projectEntries, ...navEntries];
    if (!q) return combined.slice(0, 12);
    return combined.filter(
      (entry) =>
        entry.label.toLowerCase().includes(q) ||
        entry.meta.toLowerCase().includes(q) ||
        entry.keywords.includes(q)
    );
  }, [projects, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const handleSelect = (entry) => {
    if (!entry) return;
    onClose?.();
    navigate(entry.to);
  };

  const handleKeyDown = (e) => {
    if (!items.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % items.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + items.length) % items.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      handleSelect(items[activeIndex]);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Quick Command Jump"
      description="Search projects by slug or jump directly to any OpsPilot module."
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-3" onKeyDown={handleKeyDown}>
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#8B95A7]" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type project name, slug, or screen (e.g. terraform, logs, secrets)..."
            aria-label="Command palette search"
            className="w-full pl-9 pr-3.5 py-2 rounded-lg bg-[#050507] border border-white/15 text-xs font-mono text-white placeholder-[#8B95A7] focus:outline-none focus:border-[#00F0FF]"
          />
        </div>

        <div className="max-h-72 overflow-y-auto divide-y divide-white/[0.06] rounded-lg border border-white/10 bg-[#050507]">
          {items.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#8B95A7] font-mono">
              No matching routes or projects for &quot;{query}&quot;.
            </div>
          ) : (
            items.map((entry, idx) => {
              const Icon = entry.icon;
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => handleSelect(entry)}
                  onMouseEnter={() => setActiveIndex(idx)}
                  className={`w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition-colors ${
                    isSelected ? 'bg-[#14161F] text-white' : 'text-[#B4BDC9] hover:bg-[#0C0D12]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`p-1.5 rounded-md border flex-shrink-0 ${
                        isSelected
                          ? 'bg-[#050507] border-[#00F0FF]/45 text-[#00F0FF]'
                          : 'bg-[#0C0D12] border-white/10 text-[#8B95A7]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-white truncate">{entry.label}</div>
                      <div className="text-[11px] font-mono text-[#8B95A7] truncate">
                        {entry.group} · {entry.meta}
                      </div>
                    </div>
                  </div>
                  <ArrowRight
                    className={`w-3.5 h-3.5 flex-shrink-0 ${
                      isSelected ? 'text-[#00F0FF]' : 'text-[#8B95A7]/50'
                    }`}
                  />
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between text-[11px] font-mono text-[#8B95A7]">
          <span>Up/Down to select · Enter to open · Esc to close</span>
          <span>Ctrl+K / Cmd+K</span>
        </div>
      </div>
    </ModalDialog>
  );
};
