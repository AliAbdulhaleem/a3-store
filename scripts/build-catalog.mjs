import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const VALID_TYPES = new Set(['android', 'extension', 'program']);
const VALID_INSTALLS = new Set(['apk', 'unpacked', 'userscript', 'exe', 'zip']);
const ID_REGEX = /^[a-z0-9][a-z0-9-]*$/;
const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;
const SEMVER_REGEX = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+([0-9A-Za-z.-]+))?$/;
const IMAGE_EXTENSIONS = new Set(['.png', '.webp', '.jpg', '.jpeg']);

const INSTALL_EXTENSIONS = {
  apk: ['.apk'],
  unpacked: ['.zip'],
  userscript: ['.user.js', '.js'],
  exe: ['.exe', '.msi'],
  zip: ['.zip', '.tar.gz', '.7z'],
};

export function parseSemver(raw) {
  if (typeof raw !== 'string') return null;
  const match = raw.trim().match(SEMVER_REGEX);
  if (!match) return null;
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
    prerelease: match[4] ? match[4].split('.') : [],
    normalized: `${match[1]}.${match[2]}.${match[3]}${match[4] ? `-${match[4]}` : ''}`,
  };
}

export function compareSemverDesc(a, b) {
  if (a.major !== b.major) return b.major - a.major;
  if (a.minor !== b.minor) return b.minor - a.minor;
  if (a.patch !== b.patch) return b.patch - a.patch;

  // Release without prerelease takes precedence over prerelease
  if (a.prerelease.length === 0 && b.prerelease.length > 0) return -1;
  if (b.prerelease.length === 0 && a.prerelease.length > 0) return 1;

  const len = Math.max(a.prerelease.length, b.prerelease.length);
  for (let i = 0; i < len; i += 1) {
    const pa = a.prerelease[i];
    const pb = b.prerelease[i];
    if (pa === undefined) return 1;
    if (pb === undefined) return -1;
    if (pa === pb) continue;
    const na = /^\d+$/.test(pa) ? Number(pa) : null;
    const nb = /^\d+$/.test(pb) ? Number(pb) : null;
    if (na !== null && nb !== null) return nb - na;
    if (na !== null) return 1;
    if (nb !== null) return -1;
    return pb.localeCompare(pa);
  }
  return 0;
}

export function parseReleaseTag(tagName) {
  if (typeof tagName !== 'string') return null;
  const atIndex = tagName.indexOf('@');
  if (atIndex <= 0 || atIndex === tagName.length - 1) return null;
  const id = tagName.slice(0, atIndex).trim();
  const versionRaw = tagName.slice(atIndex + 1).trim();
  if (!ID_REGEX.test(id)) return null;
  const semver = parseSemver(versionRaw);
  if (!semver) return null;
  return { id, version: semver.normalized, semver };
}

export function validateAppManifest(raw, folderName) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error(`apps/${folderName}/app.json must be a JSON object`);
  }

  const requiredStrings = ['id', 'name', 'tagline', 'description', 'category'];
  for (const field of requiredStrings) {
    if (typeof raw[field] !== 'string' || raw[field].trim().length === 0) {
      throw new Error(`apps/${folderName}/app.json: "${field}" must be a non-empty string`);
    }
  }

  if (!ID_REGEX.test(raw.id)) {
    throw new Error(
      `apps/${folderName}/app.json: "id" must match ${ID_REGEX} (got "${raw.id}")`
    );
  }
  if (raw.id !== folderName) {
    throw new Error(
      `apps/${folderName}/app.json: "id" ("${raw.id}") must match folder name ("${folderName}")`
    );
  }
  if (!VALID_TYPES.has(raw.type)) {
    throw new Error(
      `apps/${folderName}/app.json: "type" must be android | extension | program (got "${raw.type}")`
    );
  }
  if (!VALID_INSTALLS.has(raw.install)) {
    throw new Error(
      `apps/${folderName}/app.json: "install" must be apk | unpacked | userscript | exe | zip (got "${raw.install}")`
    );
  }
  if (!Array.isArray(raw.platforms) || raw.platforms.length === 0) {
    throw new Error(`apps/${folderName}/app.json: "platforms" must be a non-empty string array`);
  }
  for (const p of raw.platforms) {
    if (typeof p !== 'string' || p.trim().length === 0) {
      throw new Error(`apps/${folderName}/app.json: every entry in "platforms" must be non-empty`);
    }
  }
  if (typeof raw.accent !== 'string' || !HEX_COLOR_REGEX.test(raw.accent)) {
    throw new Error(
      `apps/${folderName}/app.json: "accent" must be a 6-digit hex color like #5B5BFF`
    );
  }
  if (raw.featured !== undefined && typeof raw.featured !== 'boolean') {
    throw new Error(`apps/${folderName}/app.json: "featured" must be a boolean when provided`);
  }

  return {
    id: raw.id,
    name: raw.name.trim(),
    type: raw.type,
    tagline: raw.tagline.trim(),
    description: raw.description.trim(),
    category: raw.category.trim(),
    platforms: raw.platforms.map((p) => p.trim()),
    install: raw.install,
    accent: raw.accent.toUpperCase(),
    featured: Boolean(raw.featured),
  };
}

function parseNextLink(linkHeader) {
  if (!linkHeader) return null;
  const parts = linkHeader.split(',');
  for (const part of parts) {
    const match = part.match(/<([^>]+)>\s*;\s*rel="next"/i);
    if (match) return match[1];
  }
  return null;
}

export async function fetchAllReleases({
  apiBaseUrl = 'https://api.github.com',
  repository,
  token,
  fetchImpl = fetch,
}) {
  if (!repository || !repository.includes('/')) {
    throw new Error(
      `Missing or invalid GITHUB_REPOSITORY ("${repository ?? ''}"). Expected "owner/repo".`
    );
  }

  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'a3-store-catalog-builder',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const releases = [];
  let nextUrl = `${apiBaseUrl.replace(/\/$/, '')}/repos/${repository}/releases?per_page=100`;

  while (nextUrl) {
    const res = await fetchImpl(nextUrl, { headers });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(
        `GitHub Releases API failed (${res.status} ${res.statusText}) at ${nextUrl}: ${text}`
      );
    }
    const pageData = await res.json();
    if (!Array.isArray(pageData)) {
      throw new Error(`Expected array from GitHub Releases API at ${nextUrl}`);
    }
    releases.push(...pageData);
    nextUrl = parseNextLink(res.headers.get('link'));
  }

  return releases;
}

function selectPrimaryAsset(assets, installMethod) {
  if (!Array.isArray(assets) || assets.length === 0) return null;
  const preferredExts = INSTALL_EXTENSIONS[installMethod] ?? [];
  const preferred = assets.find((asset) => {
    const name = String(asset.name ?? '').toLowerCase();
    return preferredExts.some((ext) => name.endsWith(ext));
  });
  const chosen = preferred ?? assets[0];
  if (!chosen || typeof chosen.browser_download_url !== 'string') return null;

  return {
    name: String(chosen.name ?? ''),
    size: Number(chosen.size ?? 0),
    browser_download_url: chosen.browser_download_url,
    download_count: Number(chosen.download_count ?? 0),
    digest: typeof chosen.digest === 'string' && chosen.digest.length > 0 ? chosen.digest : null,
  };
}

function syncAppMedia(appsDir, publicAppsDir, appId) {
  const appSourceDir = path.join(appsDir, appId);
  const appDestDir = path.join(publicAppsDir, appId);

  let iconPath = null;
  for (const ext of ['.webp', '.png', '.jpg', '.jpeg']) {
    const candidate = path.join(appSourceDir, `icon${ext}`);
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      fs.mkdirSync(appDestDir, { recursive: true });
      fs.copyFileSync(candidate, path.join(appDestDir, `icon${ext}`));
      iconPath = `apps/${appId}/icon${ext}`;
      break;
    }
  }

  const screenshots = [];
  const shotsSourceDir = path.join(appSourceDir, 'screenshots');
  if (fs.existsSync(shotsSourceDir) && fs.statSync(shotsSourceDir).isDirectory()) {
    const entries = fs
      .readdirSync(shotsSourceDir, { withFileTypes: true })
      .filter((e) => e.isFile() && IMAGE_EXTENSIONS.has(path.extname(e.name).toLowerCase()))
      .sort((a, b) => a.name.localeCompare(b.name));

    if (entries.length > 0) {
      const shotsDestDir = path.join(appDestDir, 'screenshots');
      fs.mkdirSync(shotsDestDir, { recursive: true });
      for (const entry of entries) {
        fs.copyFileSync(
          path.join(shotsSourceDir, entry.name),
          path.join(shotsDestDir, entry.name)
        );
        screenshots.push(`apps/${appId}/screenshots/${entry.name}`);
      }
    }
  }

  return { icon: iconPath, screenshots };
}

export async function buildCatalog({
  rootDir = process.cwd(),
  repository = process.env.GITHUB_REPOSITORY || 'AliAbdulhaleem/a3-store',
  token = process.env.GH_TOKEN || process.env.GITHUB_TOKEN || '',
  apiBaseUrl = process.env.GITHUB_API_URL || 'https://api.github.com',
  fetchImpl = fetch,
  skipFetch = false,
} = {}) {
  const appsDir = path.join(rootDir, 'apps');
  const publicDir = path.join(rootDir, 'public');
  const publicAppsDir = path.join(publicDir, 'apps');
  const outPath = path.join(publicDir, 'catalog.json');

  // 1. Discover and validate every app.json first (fail loudly before touching output)
  const manifests = [];
  if (fs.existsSync(appsDir)) {
    const entries = fs
      .readdirSync(appsDir, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .sort((a, b) => a.name.localeCompare(b.name));

    for (const dir of entries) {
      const manifestPath = path.join(appsDir, dir.name, 'app.json');
      if (!fs.existsSync(manifestPath)) {
        throw new Error(`Missing app.json in apps/${dir.name}`);
      }
      let parsed;
      try {
        parsed = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      } catch (err) {
        throw new Error(`Invalid JSON in apps/${dir.name}/app.json: ${err.message}`);
      }
      manifests.push(validateAppManifest(parsed, dir.name));
    }
  }

  // 2. Fetch releases (with pagination) and match to app IDs
  const rawReleases = skipFetch
    ? []
    : await fetchAllReleases({ apiBaseUrl, repository, token, fetchImpl });

  const manifestsById = new Map(manifests.map((m) => [m.id, m]));
  const releasesByApp = new Map(manifests.map((m) => [m.id, []]));
  const warnings = [];

  for (const rel of rawReleases) {
    if (rel.draft || rel.prerelease) continue;

    const parsedTag = parseReleaseTag(rel.tag_name);
    if (!parsedTag) {
      const msg = `Skipping malformed release tag "${rel.tag_name ?? ''}" (expected "<app-id>@<semver>")`;
      warnings.push(msg);
      console.warn(`[build-catalog] ${msg}`);
      continue;
    }

    const appManifest = manifestsById.get(parsedTag.id);
    if (!appManifest) {
      const msg = `Skipping release "${rel.tag_name}": no matching apps/${parsedTag.id}/app.json`;
      warnings.push(msg);
      console.warn(`[build-catalog] ${msg}`);
      continue;
    }

    const asset = selectPrimaryAsset(rel.assets, appManifest.install);
    if (!asset) {
      const msg = `Skipping release "${rel.tag_name}": no downloadable asset attached`;
      warnings.push(msg);
      console.warn(`[build-catalog] ${msg}`);
      continue;
    }

    releasesByApp.get(parsedTag.id).push({
      version: parsedTag.version,
      semver: parsedTag.semver,
      tag: rel.tag_name,
      publishedAt: rel.published_at || rel.created_at || new Date(0).toISOString(),
      whatsNew: typeof rel.body === 'string' && rel.body.trim().length > 0
        ? rel.body.trim()
        : 'No release notes provided.',
      asset,
    });
  }

  // 3. Build catalog payload cleanly in memory before writing to disk
  const catalogApps = manifests.map((manifest) => {
    const matched = releasesByApp.get(manifest.id) ?? [];
    matched.sort((a, b) => compareSemverDesc(a.semver, b.semver));

    const cleanReleases = matched.map(({ semver: _s, ...rest }) => rest);
    const totalDownloads = cleanReleases.reduce(
      (sum, r) => sum + (r.asset?.download_count ?? 0),
      0
    );

    return {
      ...manifest,
      icon: null,
      screenshots: [],
      latestRelease: cleanReleases[0] ?? null,
      olderReleases: cleanReleases.slice(1),
      totalDownloads,
    };
  });

  // 4. Sync media assets and write catalog.json atomically
  fs.mkdirSync(publicDir, { recursive: true });
  fs.rmSync(publicAppsDir, { recursive: true, force: true });

  for (const app of catalogApps) {
    const media = syncAppMedia(appsDir, publicAppsDir, app.id);
    app.icon = media.icon;
    app.screenshots = media.screenshots;
  }

  const catalog = {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    repository,
    apps: catalogApps,
  };

  const tempPath = `${outPath}.tmp`;
  fs.writeFileSync(tempPath, `${JSON.stringify(catalog, null, 2)}\n`, 'utf8');
  fs.renameSync(tempPath, outPath);

  console.log(
    `[build-catalog] Wrote ${path.relative(rootDir, outPath)} (${catalogApps.length} apps)`
  );
  return { catalog, warnings };
}

const isMain =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMain) {
  const skipFetch = process.argv.includes('--skip-fetch');
  buildCatalog({ skipFetch }).catch((err) => {
    console.error(`[build-catalog] ERROR: ${err.message}`);
    process.exit(1);
  });
}
