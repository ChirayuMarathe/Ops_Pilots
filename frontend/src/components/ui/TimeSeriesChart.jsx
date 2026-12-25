import React, { useMemo, useState } from 'react';

const CHART_WIDTH = 720;
const CHART_HEIGHT = 220;
const PAD_LEFT = 46;
const PAD_RIGHT = 14;
const PAD_TOP = 16;
const PAD_BOTTOM = 28;

/**
 * SigNoz-inspired lightweight SVG Time Series Area Chart for PromQL range vectors.
 */
export const TimeSeriesChart = ({
  series = [],
  unit = '',
  fillArea = true,
  emptyMessage = 'No time-series data points returned.',
}) => {
  const [hoverIdx, setHoverIdx] = useState(null);

  const primary = series[0];
  const points = primary?.values || [];

  const geometry = useMemo(() => {
    if (!points.length) return null;

    const plotW = CHART_WIDTH - PAD_LEFT - PAD_RIGHT;
    const plotH = CHART_HEIGHT - PAD_TOP - PAD_BOTTOM;

    const values = points.map((p) => Number(p.value) || 0);
    const minVal = Math.min(...values);
    const maxVal = Math.max(...values);
    const avgVal = values.reduce((acc, v) => acc + v, 0) / values.length;
    const spread = maxVal - minVal || Math.max(Math.abs(maxVal) * 0.25, 1);
    const yMin = Math.max(0, minVal - spread * 0.12);
    const yMax = maxVal + spread * 0.12;
    const yRange = yMax - yMin || 1;

    const coords = points.map((pt, i) => {
      const ratioX = points.length === 1 ? 0.5 : i / (points.length - 1);
      const x = PAD_LEFT + ratioX * plotW;
      const y = PAD_TOP + plotH - ((Number(pt.value) - yMin) / yRange) * plotH;
      return {
        x,
        y,
        timestamp: pt.timestamp,
        value: Number(pt.value) || 0,
      };
    });

    const linePath = coords
      .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(' ');
    const baseLineY = PAD_TOP + plotH;
    const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${baseLineY} L ${coords[0].x.toFixed(1)} ${baseLineY} Z`;

    const yTicks = [0, 0.5, 1].map((t) => ({
      y: PAD_TOP + plotH * (1 - t),
      label: (yMin + yRange * t).toFixed(yRange < 5 ? 2 : 1),
    }));

    const xTickIndices =
      coords.length >= 3
        ? [0, Math.floor((coords.length - 1) / 2), coords.length - 1]
        : [0, coords.length - 1].filter((v, i, a) => a.indexOf(v) === i);
    const xTicks = xTickIndices.map((idx) => ({
      x: coords[idx].x,
      align: idx === 0 ? 'start' : idx === coords.length - 1 ? 'end' : 'middle',
      label: new Date(coords[idx].timestamp * 1000).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
    }));

    return {
      coords,
      linePath,
      areaPath,
      yTicks,
      xTicks,
      baseLineY,
      stats: { minVal, avgVal, maxVal },
    };
  }, [points]);

  if (!geometry) {
    return (
      <div className="h-52 rounded-xl border border-white/10 bg-[#050507] flex items-center justify-center text-xs font-mono text-[#8B95A7] px-4 text-center">
        {emptyMessage}
      </div>
    );
  }

  const activePoint =
    hoverIdx !== null && geometry.coords[hoverIdx]
      ? geometry.coords[hoverIdx]
      : geometry.coords[geometry.coords.length - 1];

  return (
    <div className="rounded-xl border border-white/[0.09] bg-[#050507] p-4 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <span className="inline-flex items-center gap-1.5 text-[#8B95A7] truncate">
            <span className="w-2 h-2 rounded-full bg-[#00F0FF] flex-shrink-0" />
            <span className="text-[#E2E8F0] truncate">
              {JSON.stringify(primary?.labels || {})}
            </span>
          </span>
          <span className="text-[#8B95A7] tabular-nums hidden sm:inline">
            min {geometry.stats.minVal.toFixed(2)}{unit} · avg {geometry.stats.avgVal.toFixed(2)}{unit} · max {geometry.stats.maxVal.toFixed(2)}{unit}
          </span>
        </div>
        <div className="flex items-center gap-3 tabular-nums">
          <span className="text-[#8B95A7]">
            {new Date(activePoint.timestamp * 1000).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            })}
          </span>
          <span className="text-[#00F0FF] font-semibold">
            {activePoint.value.toFixed(2)}
            {unit}
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
        className="w-full h-52 overflow-visible select-none"
        role="img"
        aria-label="PromQL time-series chart"
      >
        <defs>
          <linearGradient id="opspilotSeriesFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#00F0FF" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#00F0FF" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {geometry.yTicks.map((tick, idx) => (
          <g key={idx}>
            <line
              x1={PAD_LEFT}
              y1={tick.y}
              x2={CHART_WIDTH - PAD_RIGHT}
              y2={tick.y}
              stroke="rgba(255,255,255,0.08)"
              strokeDasharray="3 3"
            />
            <text
              x={PAD_LEFT - 6}
              y={tick.y + 3}
              textAnchor="end"
              fill="#8B95A7"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
            >
              {tick.label}
            </text>
          </g>
        ))}

        {fillArea && <path d={geometry.areaPath} fill="url(#opspilotSeriesFill)" />}
        <path d={geometry.linePath} fill="none" stroke="#00F0FF" strokeWidth="2" />

        {geometry.xTicks.map((tick, idx) => (
          <text
            key={idx}
            x={tick.x}
            y={CHART_HEIGHT - 6}
            textAnchor={tick.align}
            fill="#8B95A7"
            fontSize="10"
            fontFamily="JetBrains Mono, monospace"
          >
            {tick.label}
          </text>
        ))}

        {hoverIdx !== null && geometry.coords[hoverIdx] && (
          <line
            x1={geometry.coords[hoverIdx].x}
            y1={PAD_TOP}
            x2={geometry.coords[hoverIdx].x}
            y2={geometry.baseLineY}
            stroke="rgba(255,255,255,0.22)"
          />
        )}

        {geometry.coords.map((pt, idx) => {
          const isHovered = hoverIdx === idx;
          return (
            <g key={idx}>
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isHovered ? 4.5 : 2.2}
                fill={isHovered ? '#FFFFFF' : '#00F0FF'}
              />
              <rect
                x={pt.x - 10}
                y={PAD_TOP}
                width={20}
                height={geometry.baseLineY - PAD_TOP}
                fill="transparent"
                onMouseEnter={() => setHoverIdx(idx)}
                onMouseLeave={() => setHoverIdx(null)}
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
};
