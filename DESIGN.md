# OpsPilot Design System

## Direction
Stark Black, Pure White, and Electric Neon control-room aesthetic for student builders and platform engineers.

## Colors
- `--bg-canvas`: `#050507` | `--bg-surface`: `#0C0D12` | `--bg-elevated`: `#14161F` | `--bg-hover`: `#1C1F2B`
- `--border-subtle`: `rgba(255,255,255,0.09)` | `--border-strong`: `rgba(255,255,255,0.18)`
- `--text-primary`: `#FFFFFF` | `--text-secondary`: `#B4BDC9` | `--text-muted`: `#8B95A7`
- `--accent-primary`: `#00F0FF` (CTAs, focus rings; `#050507` ink on fill) | `--accent-lime`: `#A3E635`
- Telemetry: Healthy `#10B981` · Warning/Sandbox `#F59E0B` · Critical/Offline `#F43F5E`

## Typography
Self-hosted `.woff2` bundles in `frontend/src/assets/fonts/`:
- Display: `Archivo` (500-700, `-0.025em` tracking)
- Body: `IBM Plex Sans` (400-600)
- Code & Telemetry: `JetBrains Mono` (400-600, `tabular-nums`)

## Motion & Layout
- `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)` (`150ms-180ms`), `active:scale-[0.98]`, `prefers-reduced-motion: reduce`.
- Zero scroll-reveal fades, continuous pulses, or numeric count-ups.

## Components
Shared primitives in `frontend/src/components/ui/`: `ModalDialog` & `ConfirmDialog` (`<dialog>`), `StatusPill`, `TabPanel`, `CodeBlock`, `MetricTile`, `WorkflowExplainer`. Zero emojis, gradient text, eyebrow kickers, or spoofed `ONLINE` badges.
