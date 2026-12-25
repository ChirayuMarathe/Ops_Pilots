import React, { useMemo, useState } from 'react';

const DEFAULT_SLOTS = 16;

const TICK_COLOR = {
  online: 'bg-emerald-400 hover:bg-emerald-300',
  healthy: 'bg-emerald-400 hover:bg-emerald-300',
  degraded: 'bg-amber-400 hover:bg-amber-300',
  warning: 'bg-amber-400 hover:bg-amber-300',
  missing: 'bg-amber-400 hover:bg-amber-300',
  offline: 'bg-rose-500 hover:bg-rose-400',
  critical: 'bg-rose-500 hover:bg-rose-400',
};

/**
 * Uptime Kuma-inspired segmented probe heartbeat bar.
 * Renders only observed checks collected in session history (never synthetic uptime history).
 */
export const HeartbeatStrip = ({ history = [], slots = DEFAULT_SLOTS }) => {
  const [hoveredIndex, setHoveredIndex] = useState(null);

  const ticks = useMemo(() => {
    const trimmed = history.slice(-slots);
    const padCount = Math.max(0, slots - trimmed.length);
    const emptySlots = Array.from({ length: padCount }, () => null);
    return [...emptySlots, ...trimmed];
  }, [history, slots]);

  const activeTick = hoveredIndex !== null ? ticks[hoveredIndex] : null;

  return (
    <div className="space-y-1.5">
      <div
        className="flex items-center gap-1 h-4"
        role="group"
        aria-label="Recent observed probe heartbeats"
      >
        {ticks.map((tick, idx) => {
          if (!tick) {
            return (
              <span
                key={`empty-${idx}`}
                className="flex-1 h-3 rounded-sm bg-white/[0.06]"
                title="No probe recorded yet"
              />
            );
          }

          const tone = TICK_COLOR[String(tick.status || '').toLowerCase()] || 'bg-[#00F0FF]';
          return (
            <button
              key={`${tick.checkedAt}-${idx}`}
              type="button"
              onMouseEnter={() => setHoveredIndex(idx)}
              onMouseLeave={() => setHoveredIndex(null)}
              onFocus={() => setHoveredIndex(idx)}
              onBlur={() => setHoveredIndex(null)}
              aria-label={`Probe at ${tick.checkedAt}: ${tick.status}`}
              className={`flex-1 h-3.5 rounded-sm transition-transform duration-150 focus:outline-none ${tone}`}
            />
          );
        })}
      </div>

      {activeTick && (
        <div className="flex items-center justify-between text-[10px] font-mono text-[#B4BDC9] tabular-nums">
          <span>
            {new Date(activeTick.checkedAt).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            })}
          </span>
          <span className="uppercase">{activeTick.status}</span>
        </div>
      )}
    </div>
  );
};
