import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';

const BASE_PATH = '/a3-store/';

function extractInlineScripts(html: string): string[] {
  const scripts: string[] = [];
  const scriptRegex = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let match: RegExpExecArray | null;
  while ((match = scriptRegex.exec(html)) !== null) {
    const attrs = match[1] ?? '';
    const body = match[2] ?? '';
    if (!/\bsrc\s*=/i.test(attrs)) {
      scripts.push(body);
    }
  }
  return scripts;
}

function sha256Base64(content: string): string {
  return crypto.createHash('sha256').update(content, 'utf8').digest('base64');
}

function cspHashPlugin(): Plugin {
  const placeholder = '<!-- CSP_META -->';

  return {
    name: 'a3-csp-hash',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        if (!html.includes(placeholder)) {
          throw new Error('Build failed: missing <!-- CSP_META --> placeholder in index.html');
        }

        const inlineScripts = extractInlineScripts(html);
        if (inlineScripts.length !== 1) {
          throw new Error(
            `Build failed: expected exactly 1 inline script for CSP hashing, found ${inlineScripts.length}`
          );
        }

        const scriptBody = inlineScripts[0];
        const expectedHash = sha256Base64(scriptBody);
        const cspContent = [
          "default-src 'self'",
          `script-src 'self' 'sha256-${expectedHash}'`,
          "style-src 'self'",
          "img-src 'self' data: blob:",
          "connect-src 'self'",
          "worker-src 'self'",
          "manifest-src 'self'",
          "object-src 'none'",
          "base-uri 'self'",
          "form-action 'none'",
        ].join('; ');

        const metaTag = `<meta http-equiv="Content-Security-Policy" content="${cspContent}">`;
        const outputHtml = html.replace(placeholder, metaTag);

        // Verify the final emitted HTML contains a matching CSP hash for its inline script
        const verifiedScripts = extractInlineScripts(outputHtml);
        if (verifiedScripts.length !== 1) {
          throw new Error('CSP verification failed: inline script count changed after injection');
        }
        const verifiedHash = sha256Base64(verifiedScripts[0]);
        const metaMatch = outputHtml.match(
          /<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]+)"\s*\/?>/i
        );
        if (!metaMatch) {
          throw new Error('CSP verification failed: CSP meta tag not found in built HTML');
        }
        if (!metaMatch[1].includes(`'sha256-${verifiedHash}'`)) {
          throw new Error(
            `CSP verification failed: script hash sha256-${verifiedHash} does not match CSP header`
          );
        }

        console.log(`[a3-csp-hash] Verified inline script CSP hash: sha256-${verifiedHash}`);
        return outputHtml;
      },
    },
  };
}

function collectShellFiles(dir: string, rootDir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const results: string[] = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
    a.name.localeCompare(b.name)
  );
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectShellFiles(full, rootDir));
    } else if (entry.isFile() && !entry.name.endsWith('.map')) {
      results.push(path.relative(rootDir, full).split(path.sep).join('/'));
    }
  }
  return results;
}

function swPrecachePlugin(): Plugin {
  let outDir = 'dist';

  return {
    name: 'a3-sw-precache',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const swPath = path.join(outDir, 'sw.js');
      if (!fs.existsSync(swPath)) {
        throw new Error('Build failed: dist/sw.js was not emitted');
      }

      const shellRelFiles = [
        'index.html',
        'manifest.webmanifest',
        ...collectShellFiles(path.join(outDir, 'assets'), outDir),
        ...collectShellFiles(path.join(outDir, 'icons'), outDir),
      ].filter((rel) => fs.existsSync(path.join(outDir, rel)));

      const hash = crypto.createHash('sha256');
      for (const rel of shellRelFiles) {
        hash.update(rel);
        hash.update(fs.readFileSync(path.join(outDir, rel)));
      }
      const buildId = hash.digest('hex').slice(0, 8);

      const precacheUrls = [
        BASE_PATH,
        ...shellRelFiles.map((rel) => `${BASE_PATH}${rel}`),
      ];

      let swSource = fs.readFileSync(swPath, 'utf8');
      if (!swSource.includes('__A3_BUILD_ID__') || !swSource.includes('/* __A3_PRECACHE_ASSETS__ */ null')) {
        throw new Error('Build failed: sw.js is missing precache placeholders');
      }

      swSource = swSource
        .replace('__A3_BUILD_ID__', buildId)
        .replace('/* __A3_PRECACHE_ASSETS__ */ null', JSON.stringify(precacheUrls, null, 2));

      fs.writeFileSync(swPath, swSource, 'utf8');
      console.log(`[a3-sw-precache] Injected ${precacheUrls.length} shell URLs (build ${buildId})`);
    },
  };
}

export default defineConfig({
  base: BASE_PATH,
  plugins: [cspHashPlugin(), swPrecachePlugin()],
});
