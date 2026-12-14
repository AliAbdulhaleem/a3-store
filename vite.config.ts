import crypto from 'node:crypto';
import { defineConfig, type Plugin } from 'vite';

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

export default defineConfig({
  base: '/a3-store/',
  plugins: [cspHashPlugin()],
});
