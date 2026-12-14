export type AppType = 'android' | 'extension' | 'program';
export type InstallMethod = 'apk' | 'unpacked' | 'userscript' | 'exe' | 'zip';

export interface CatalogAsset {
  name: string;
  size: number;
  browser_download_url: string;
  download_count: number;
  digest: string | null;
}

export interface CatalogRelease {
  version: string;
  tag: string;
  publishedAt: string;
  whatsNew: string;
  asset: CatalogAsset;
}

export interface StoreApp {
  id: string;
  name: string;
  type: AppType;
  tagline: string;
  description: string;
  category: string;
  platforms: string[];
  install: InstallMethod;
  accent: string;
  featured: boolean;
  icon: string | null;
  screenshots: string[];
  latestRelease: CatalogRelease | null;
  olderReleases: CatalogRelease[];
  totalDownloads: number;
}

export interface CatalogData {
  schemaVersion: number;
  generatedAt: string;
  repository: string;
  apps: StoreApp[];
}

const DOWNLOAD_STORAGE_PREFIX = 'a3_last_dl_';

export function assetUrl(relativePath: string): string {
  const clean = relativePath.replace(/^\/+/, '');
  return `${import.meta.env.BASE_URL}${clean}`;
}

export async function fetchCatalog(): Promise<CatalogData> {
  const url = `${import.meta.env.BASE_URL}catalog.json`;
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) {
    throw new Error(`Could not load catalog (${res.status} ${res.statusText})`);
  }
  const data = (await res.json()) as Partial<CatalogData>;
  if (!data || !Array.isArray(data.apps)) {
    throw new Error('Invalid catalog.json format');
  }
  return {
    schemaVersion: Number(data.schemaVersion ?? 1),
    generatedAt: String(data.generatedAt ?? ''),
    repository: String(data.repository ?? ''),
    apps: data.apps,
  };
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb >= 10 ? Math.round(mb) : mb.toFixed(1)} MB`;
  const gb = mb / 1024;
  return `${gb.toFixed(2)} GB`;
}

export function formatDigest(digest: string | null): string {
  if (!digest) return 'SHA-256 unavailable for this release';
  return digest.startsWith('sha256:')
    ? `SHA-256 ${digest.slice(7)}`
    : digest;
}

function compareVersions(a: string, b: string): number {
  const pa = a.split(/[.-]/).map((n) => (/^\d+$/.test(n) ? Number(n) : n));
  const pb = b.split(/[.-]/).map((n) => (/^\d+$/.test(n) ? Number(n) : n));
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i += 1) {
    const va = pa[i] ?? 0;
    const vb = pb[i] ?? 0;
    if (va === vb) continue;
    if (typeof va === 'number' && typeof vb === 'number') return va - vb;
    return String(va).localeCompare(String(vb));
  }
  return 0;
}

export function recordAppDownload(appId: string, version: string): void {
  try {
    localStorage.setItem(`${DOWNLOAD_STORAGE_PREFIX}${appId}`, version);
  } catch {
    // Ignore storage errors
  }
}

export function hasAppUpdate(app: StoreApp): boolean {
  if (!app.latestRelease) return false;
  try {
    const previous = localStorage.getItem(`${DOWNLOAD_STORAGE_PREFIX}${app.id}`);
    if (!previous) return false;
    return compareVersions(app.latestRelease.version, previous) > 0;
  } catch {
    return false;
  }
}
