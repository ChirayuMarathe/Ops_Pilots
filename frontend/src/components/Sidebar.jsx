import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { NAV_SECTIONS } from '../config/navigation';
import { Layers, ArrowUpRight, LogOut } from 'lucide-react';

export const Sidebar = ({ mobileOpen = false, onCloseMobile }) => {
  const { user, logout, isSandbox } = useAuth();

  const content = (
    <div className="flex flex-col justify-between h-full p-4">
      <div className="space-y-5">
        <div className="px-3 py-2.5 rounded-lg bg-[#0C0D12] border border-white/[0.09] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-1.5 rounded-md bg-[#14161F] border border-white/[0.09] text-white flex-shrink-0">
              <Layers className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-display font-semibold text-white truncate">
                {user?.username ? `${user.username} Org` : 'OpsPilot Org'}
              </div>
              <div className="text-[10px] font-mono text-[#8B95A7] truncate">
                {isSandbox ? 'Browser Sandbox' : 'Control Plane'}
              </div>
            </div>
          </div>
          <Link
            to="/console/projects"
            onClick={() => onCloseMobile?.()}
            title="All projects"
            aria-label="Open projects"
            className="p-1 rounded hover:bg-[#14161F] text-[#8B95A7] hover:text-white transition-colors"
          >
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <nav aria-label="Platform navigation" className="space-y-5">
          {NAV_SECTIONS.map((section) => (
            <div key={section.title} className="space-y-1">
              <h3 className="text-[10px] font-semibold text-[#8B95A7] uppercase tracking-wider px-3 mb-1.5 font-mono">
                {section.title}
              </h3>
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end || false}
                    onClick={() => onCloseMobile?.()}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-colors duration-150 border ${
                        isActive
                          ? 'bg-[#14161F] text-white border-white/[0.14]'
                          : 'text-[#8B95A7] border-transparent hover:text-white hover:bg-[#0C0D12]'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon
                          className={`w-4 h-4 flex-shrink-0 ${
                            isActive ? 'text-[#00F0FF]' : 'text-[#8B95A7]'
                          }`}
                        />
                        <span>{item.label}</span>
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>
      </div>

      <div className="pt-4 mt-6 border-t border-white/[0.08] space-y-2.5">
        <div className="px-3 py-2 rounded-lg bg-[#0C0D12] border border-white/[0.09] text-xs flex items-center justify-between gap-2">
          <span className="font-mono text-[11px] text-[#B4BDC9]">
            {isSandbox ? 'Sandbox Adapter' : 'API Connected'}
          </span>
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              isSandbox ? 'bg-amber-400' : 'bg-emerald-400'
            }`}
          />
        </div>

        {user && (
          <div className="px-3 py-2.5 rounded-lg bg-[#0C0D12] border border-white/[0.09] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 rounded-md bg-[#14161F] border border-white/[0.12] flex items-center justify-center text-white font-mono text-[11px] font-semibold flex-shrink-0">
                {user.username.substring(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-medium text-white truncate">
                  {user.full_name || user.username}
                </div>
                <div className="text-[10px] font-mono text-[#8B95A7] truncate capitalize">
                  @{user.username} · {user.role}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={logout}
              aria-label="Sign out"
              title="Sign out"
              className="p-1.5 rounded text-[#8B95A7] hover:text-rose-400 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-64 flex-shrink-0 border-r border-white/[0.09] bg-[#050507] min-h-[calc(100vh-4rem)] select-none">
        {content}
      </aside>

      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => onCloseMobile?.()}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-[#050507] border-r border-white/15 h-full overflow-y-auto">
            {content}
          </aside>
        </div>
      )}
    </>
  );
};
