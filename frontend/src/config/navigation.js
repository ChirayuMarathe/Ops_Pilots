import {
  LayoutDashboard,
  FolderGit2,
  Rocket,
  PlayCircle,
  Settings,
  Box,
  Layers,
  Binary,
  BarChart2,
  LineChart,
  FileText,
  Flame,
  ShieldCheck,
} from 'lucide-react';

export const NAV_SECTIONS = [
  {
    title: 'Home',
    items: [
      {
        label: 'Overview',
        to: '/console',
        end: true,
        icon: LayoutDashboard,
        keywords: 'home dashboard subsystems probes',
      },
      {
        label: 'Projects',
        to: '/console/projects',
        icon: FolderGit2,
        keywords: 'repos apps services stack',
      },
      {
        label: 'Guided Deploy',
        to: '/console/deploy',
        icon: Rocket,
        keywords: 'coolify dokploy launch ship onboard',
      },
    ],
  },
  {
    title: 'Delivery',
    items: [
      {
        label: 'Pipelines',
        to: '/console/pipelines',
        icon: PlayCircle,
        keywords: 'ci cd github actions workflows',
      },
      {
        label: 'Integrations',
        to: '/console/integrations',
        icon: Settings,
        keywords: 'webhooks pat tokens github',
      },
    ],
  },
  {
    title: 'Infrastructure',
    items: [
      {
        label: 'Containers (Docker)',
        to: '/console/infrastructure/containers',
        icon: Box,
        keywords: 'docker daemon live containers',
      },
      {
        label: 'Kubernetes',
        to: '/console/infrastructure/kubernetes',
        icon: Layers,
        keywords: 'k8s pods deployments cluster',
      },
      {
        label: 'Terraform (IaC)',
        to: '/console/infrastructure/terraform',
        icon: Binary,
        keywords: 'hcl state apply plan approval',
      },
    ],
  },
  {
    title: 'Telemetry',
    items: [
      {
        label: 'Metrics (PromQL)',
        to: '/console/observability/metrics',
        icon: BarChart2,
        keywords: 'prometheus signoz charts golden signals',
      },
      {
        label: 'Dashboards (Grafana)',
        to: '/console/observability/dashboards',
        icon: LineChart,
        keywords: 'grafana iframe panels',
      },
      {
        label: 'Central Logs (Loki)',
        to: '/console/observability/logs',
        icon: FileText,
        keywords: 'logql stderr stream',
      },
    ],
  },
  {
    title: 'Security & Ops',
    items: [
      {
        label: 'Incidents War Room',
        to: '/console/incidents',
        icon: Flame,
        keywords: 'alerts threshold mttr outage',
      },
      {
        label: 'Security & Vault',
        to: '/console/security',
        icon: ShieldCheck,
        keywords: 'infisical env secrets trivy cve audit',
      },
    ],
  },
];

export const FLAT_NAV_ITEMS = NAV_SECTIONS.flatMap((section) =>
  section.items.map((item) => ({
    ...item,
    section: section.title,
  }))
);

export function resolveConsoleBreadcrumb(pathname) {
  if (!pathname || pathname === '/console' || pathname === '/console/') {
    return { section: 'Home', label: 'Overview', slug: null };
  }
  if (pathname.startsWith('/console/projects/')) {
    const slug = decodeURIComponent(pathname.replace('/console/projects/', '').split('/')[0] || '');
    return { section: 'Projects', label: slug || 'Project Trace', slug };
  }
  if (pathname.startsWith('/console/pipelines/') && pathname.endsWith('/history')) {
    return { section: 'Delivery', label: 'Pipeline Run History', slug: null };
  }
  const match = FLAT_NAV_ITEMS.find((item) => !item.end && pathname.startsWith(item.to));
  if (match) {
    return { section: match.section, label: match.label, slug: null };
  }
  return { section: 'Console', label: 'Workspace', slug: null };
}

export function formatRelativeTime(isoValue) {
  if (!isoValue) return 'Just now';
  const parsed = new Date(isoValue).getTime();
  if (Number.isNaN(parsed)) return 'Recently';
  const diffSec = Math.max(0, Math.floor((Date.now() - parsed) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}
