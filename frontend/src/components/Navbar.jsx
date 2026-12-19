import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { resolveConsoleBreadcrumb } from '../config/navigation';
import { CommandPalette } from './ui';
import { Terminal, LogOut, Menu, X, ChevronRight, Search } from 'lucide-react';

export const Navbar = ({ mobileNavOpen = false, onToggleMobileNav }) => {
  const { user, logout, isSandbox } = useAuth();
  const location = useLocation();
  const [paletteOpen, setPaletteOpen] = useState(false);

  const crumb = resolveConsoleBreadcrumb(location.pathname);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <>
      <header className="h-16 border-b border-white/[0.09] bg-[#050507]/95 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-40">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onToggleMobileNav}
            aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileNavOpen}
            className="lg:hidden p-2 rounded-lg bg-[#0C0D12] border border-white/10 text-[#B4BDC9] hover:text-white transition-colors duration-150 flex-shrink-0"
          >
            {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>

          <Link to="/console" className="flex items-center gap-2.5 group flex-shrink-0">
            <div className="w-8 h-8 rounded-lg bg-white text-[#050507] flex items-center justify-center group-hover:bg-[#B4BDC9] transition-colors duration-150">
              <Terminal className="w-4 h-4 stroke-[2.25]" />
            </div>
            <span className="font-display font-bold text-base tracking-tight text-white">
              OpsPilot
            </span>
          </Link>

          <nav
            aria-label="Breadcrumb"
            className="hidden md:flex items-center gap-1.5 pl-3 ml-1 border-l border-white/[0.09] text-xs min-w-0"
          >
            <span className="text-[#8B95A7] font-mono">{crumb.section}</span>
            <ChevronRight className="w-3.5 h-3.5 text-[#8B95A7]/70 flex-shrink-0" />
            <span
              className={`font-medium truncate ${
                crumb.slug ? 'font-mono text-[#00F0FF]' : 'text-white'
              }`}
            >
              {crumb.slug ? `/${crumb.slug}` : crumb.label}
            </span>
          </nav>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3 flex-shrink-0">
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="hidden sm:inline-flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-[#0C0D12] border border-white/[0.09] hover:border-white/[0.22] text-xs text-[#8B95A7] hover:text-white transition-colors"
            title="Open Command Jump (Ctrl+K)"
          >
            <Search className="w-3.5 h-3.5 text-[#8B95A7]" />
            <span className="hidden lg:inline">Jump to project or module...</span>
            <span className="lg:hidden">Search</span>
            <kbd className="px-1.5 py-0.5 rounded bg-[#14161F] border border-white/[0.09] text-[10px] font-mono text-[#B4BDC9]">
              Ctrl K
            </kbd>
          </button>

          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            aria-label="Quick command search"
            className="sm:hidden p-2 rounded-lg bg-[#0C0D12] border border-white/[0.09] text-[#B4BDC9] hover:text-white transition-colors"
          >
            <Search className="w-4 h-4" />
          </button>

          <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-lg bg-[#0C0D12] border border-white/[0.09] text-xs font-medium">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isSandbox ? 'bg-amber-400' : 'bg-emerald-400'
              }`}
            />
            <span className="text-[#B4BDC9] font-mono text-[11px]">
              {isSandbox ? 'Sandbox' : 'Live'}
            </span>
          </div>

          <div className="hidden sm:block h-5 w-px bg-white/[0.09]" />

          {user && (
            <div className="flex items-center gap-2.5">
              <div className="hidden md:block text-right">
                <p className="text-xs font-medium text-white leading-tight">
                  {user.full_name || user.username}
                </p>
                <p className="text-[11px] font-mono text-[#8B95A7] capitalize leading-tight">
                  {user.role}
                </p>
              </div>
              <div className="w-8 h-8 rounded-lg bg-[#14161F] border border-white/[0.12] flex items-center justify-center text-white font-mono font-semibold text-xs">
                {user.username.substring(0, 2).toUpperCase()}
              </div>
              <button
                type="button"
                onClick={logout}
                title="Sign out"
                aria-label="Sign out"
                className="p-2 rounded-lg hover:bg-[#14161F] text-[#8B95A7] hover:text-rose-400 border border-transparent hover:border-white/10 transition-colors duration-150"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </header>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </>
  );
};
