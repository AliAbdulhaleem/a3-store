export type AppType = 'android' | 'extension' | 'program';
export type InstallMethod = 'apk' | 'unpacked' | 'userscript' | 'exe' | 'zip';

export interface AppRelease {
  version: string;
  publishedAt: string;
  whatsNew: string;
  assetName: string;
  sizeBytes: number;
  downloadUrl: string;
  downloadCount: number;
  digest: string;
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
  featured?: boolean;
  latestRelease: AppRelease;
  olderReleases: AppRelease[];
}

export const SAMPLE_APPS: readonly StoreApp[] = [
  {
    id: 'sample-app',
    name: 'Sample App',
    type: 'android',
    tagline: 'Small tools, carefully made.',
    description:
      'A focused Android utility built for everyday speed, clean typography, and offline-first reliability.',
    category: 'Productivity',
    platforms: ['Android 8.0+'],
    install: 'apk',
    accent: '#5B5BFF',
    featured: true,
    latestRelease: {
      version: '1.4.0',
      publishedAt: '2026-12-14T08:00:00Z',
      whatsNew: 'Faster startup and a refined dark theme.',
      assetName: 'sample-app-1.4.0.apk',
      sizeBytes: 25165824,
      downloadUrl: '#sample-download',
      downloadCount: 42,
      digest: 'sha256:9f2c8b41e77d0a3c4b1e5f8d2209a1c4e8a7f03b6d5e19a41e',
    },
    olderReleases: [
      {
        version: '1.3.2',
        publishedAt: '2026-11-20T12:00:00Z',
        whatsNew: 'Improved keyboard navigation and bug fixes.',
        assetName: 'sample-app-1.3.2.apk',
        sizeBytes: 24117248,
        downloadUrl: '#sample-download-132',
        downloadCount: 19,
        digest: 'sha256:4a10f9d28c7b6e5a3d2c1b0f9e8d7c6b5a4f3e2d1c0b9a8f7e6d',
      },
    ],
  },
  {
    id: 'tab-helper',
    name: 'Tab Helper',
    type: 'extension',
    tagline: 'Group, suspend, and restore browser tabs cleanly.',
    description:
      'Lightweight Manifest V3 extension that keeps research tabs tidy without background tracking.',
    category: 'Utilities',
    platforms: ['Chrome', 'Brave'],
    install: 'unpacked',
    accent: '#0B7F96',
    latestRelease: {
      version: '1.2.0',
      publishedAt: '2026-12-12T16:30:00Z',
      whatsNew: 'Added keyboard shortcut to save current session locally.',
      assetName: 'tab-helper-1.2.0.zip',
      sizeBytes: 184320,
      downloadUrl: '#tab-helper-download',
      downloadCount: 31,
      digest: 'sha256:7d3e9a1c5b8f2046a1c3e5f7b9d0123456789abcdef012345678',
    },
    olderReleases: [],
  },
  {
    id: 'desk-tool',
    name: 'Desk Tool',
    type: 'program',
    tagline: 'Window snapping and quick launcher for Windows.',
    description:
      'Native desktop utility for snapping windows into custom grids and launching local workspaces fast.',
    category: 'Utilities',
    platforms: ['Windows 10+'],
    install: 'exe',
    accent: '#D13454',
    latestRelease: {
      version: '3.0.1',
      publishedAt: '2026-12-10T10:15:00Z',
      whatsNew: 'Reduced memory footprint and added high-DPI tray icon.',
      assetName: 'desk-tool-3.0.1.exe',
      sizeBytes: 65011712,
      downloadUrl: '#desk-tool-download',
      downloadCount: 27,
      digest: 'sha256:2b4d6f8a0c2e4f6a8b0d2e4f6a8c0e2a4c6e8a0c2e4a6c8e0a2c',
    },
    olderReleases: [],
  },
  {
    id: 'notes-kit',
    name: 'Notes Kit',
    type: 'android',
    tagline: 'Plain-text Markdown notes stored in your own folder.',
    description:
      'Fast local Markdown scratchpad with instant search and zero cloud lock-in.',
    category: 'Productivity',
    platforms: ['Android 9.0+'],
    install: 'apk',
    accent: '#5B5BFF',
    latestRelease: {
      version: '2.1.0',
      publishedAt: '2026-12-08T14:00:00Z',
      whatsNew: 'Added checklist toggle and faster folder indexing.',
      assetName: 'notes-kit-2.1.0.apk',
      sizeBytes: 14680064,
      downloadUrl: '#notes-kit-download',
      downloadCount: 18,
      digest: 'sha256:c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6',
    },
    olderReleases: [],
  },
  {
    id: 'focus-reader',
    name: 'Focus Reader',
    type: 'extension',
    tagline: 'Clean article view with customizable typography.',
    description:
      'Strips clutter from long-form web articles with adjustable measure and dark paper themes.',
    category: 'Reading',
    platforms: ['Chrome', 'Brave', 'Edge'],
    install: 'unpacked',
    accent: '#0B7F96',
    latestRelease: {
      version: '1.0.4',
      publishedAt: '2026-12-05T09:45:00Z',
      whatsNew: 'Improved code block readability and print stylesheet.',
      assetName: 'focus-reader-1.0.4.zip',
      sizeBytes: 245760,
      downloadUrl: '#focus-reader-download',
      downloadCount: 15,
      digest: 'sha256:e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0',
    },
    olderReleases: [],
  },
  {
    id: 'clip-vault',
    name: 'Clip Vault',
    type: 'program',
    tagline: 'Local clipboard history with instant snippet search.',
    description:
      'Offline-only clipboard manager that keeps recent text snippets encrypted on disk.',
    category: 'Developer',
    platforms: ['Windows 11'],
    install: 'zip',
    accent: '#D13454',
    latestRelease: {
      version: '1.5.0',
      publishedAt: '2026-12-02T19:20:00Z',
      whatsNew: 'Added plain-text paste shortcut and dark theme polish.',
      assetName: 'clip-vault-1.5.0.zip',
      sizeBytes: 18874368,
      downloadUrl: '#clip-vault-download',
      downloadCount: 22,
      digest: 'sha256:11223344556677889900aabbccddeeff00112233445566778899',
    },
    olderReleases: [],
  },
];

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  const mb = kb / 1024;
  return `${mb >= 10 ? Math.round(mb) : mb.toFixed(1)} MB`;
}
