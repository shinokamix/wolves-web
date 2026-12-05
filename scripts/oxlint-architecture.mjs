import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const webRoot = path.join(repoRoot, 'apps', 'web', 'src');
const apiRoot = path.join(repoRoot, 'apps', 'api', 'src');

const WEB_RANK = new Map([
  ['shared', 0],
  ['features', 1],
  ['pages', 2],
  ['app', 3],
]);
const FEATURE_SEGMENTS = new Set(['api', 'model', 'ui']);
const SHARED_ALLOWED = new Map([
  ['api', ['config', 'lib']],
  ['config', ['lib']],
  ['ui', ['lib']],
  ['lib', []],
]);
const API_ENTRY = new Set(['app', 'index']);

const isRelative = (specifier) => /^\.\.?(\/|$)/.test(specifier);
const splitPath = (rel) => rel.replace(/(?:\.d)?\.(?:tsx?|jsx?|mjs|cjs|mts|cts)$/, '').split('/');
const stripTest = (segment) => segment.replace(/\.test$/, '');
const isPublicEntry = (parts) => parts.length === 2 || (parts.length === 3 && parts[2] === 'index');

function validateWebLocation(parts) {
  const [layer, slice, segment] = parts;
  if (parts.length === 1) {
    return stripTest(layer) === 'index'
      ? null
      : `Invalid web file location "${parts.join('/')}". Place files under app/, pages/, features/<name>/, or shared/<segment>/.`;
  }
  if (!WEB_RANK.has(layer)) {
    return `Invalid web layer "${layer}". Allowed top-level directories in apps/web/src: app/, pages/, features/, shared/.`;
  }
  if (layer === 'features') {
    if (parts.length < 3) {
      return `Feature files must live inside features/<name>/ (got "${parts.join('/')}").`;
    }
    const isIndex = parts.length === 3 && stripTest(segment) === 'index';
    if (!isIndex && (parts.length < 4 || !FEATURE_SEGMENTS.has(segment))) {
      return `Invalid feature segment "${segment}" in features/${slice}/. Allowed: index.ts, api/, model/, ui/.`;
    }
  }
  if (layer === 'shared') {
    if (parts.length < 3 || !SHARED_ALLOWED.has(slice)) {
      return `Invalid shared segment "${slice ?? ''}". Allowed segments in apps/web/src/shared/: api/, config/, ui/, lib/.`;
    }
  }
  return null;
}

function validateApiLocation(parts) {
  const [layer] = parts;
  if (parts.length === 1) {
    return API_ENTRY.has(stripTest(layer))
      ? null
      : `Invalid API root file "${parts.join('/')}". Only app.ts and index.ts belong at apps/api/src root; use core/ or modules/<name>/.`;
  }
  if (layer === 'core') {
    return null;
  }
  if (layer === 'modules') {
    return parts.length >= 3
      ? null
      : `API module files must live inside modules/<name>/ (got "${parts.join('/')}").`;
  }
  return `Invalid API layer "${layer}". Allowed top-level directories in apps/api/src: core/, modules/.`;
}

function relativeInside(root, filePath) {
  const rel = path.relative(root, filePath);
  if (!rel || rel === '..' || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel)) {
    return null;
  }
  return rel.split(path.sep).join('/');
}

function checkWeb(fromParts, filename, specifier) {
  const [fromLayer, fromSlice, fromSegment] = fromParts;

  if (specifier === '@brojs/cli' || specifier.startsWith('@brojs/')) {
    return fromLayer === 'shared' && fromSlice === 'config'
      ? null
      : '@brojs/cli may only be imported inside apps/web/src/shared/config/.';
  }

  let resolved;
  if (specifier.startsWith('@/')) {
    resolved = path.resolve(webRoot, specifier.slice(2));
  } else if (isRelative(specifier)) {
    resolved = path.resolve(path.dirname(filename), specifier);
  } else {
    return null;
  }

  const toRel = relativeInside(webRoot, resolved);
  if (!toRel) {
    return 'Local imports in apps/web/src must stay inside apps/web/src.';
  }

  const toParts = splitPath(toRel);
  const [toLayer, toSlice, toSegment] = toParts;

  if (
    toParts.length === 1 &&
    toLayer === 'index' &&
    !(fromParts.length === 1 && stripTest(fromLayer) === 'index')
  ) {
    return 'Source modules must not import apps/web/src/index.tsx.';
  }

  if (fromParts.length === 1 && fromLayer === 'index' && toLayer !== 'app') {
    return 'apps/web/src/index.tsx may only import from app/.';
  }

  if (WEB_RANK.get(fromLayer) < WEB_RANK.get(toLayer)) {
    return `Layer "${fromLayer}" cannot import from higher layer "${toLayer}". Imports must flow app -> pages -> features -> shared.`;
  }

  if (toLayer === 'features' && toSlice) {
    const sameFeature = fromLayer === 'features' && fromSlice === toSlice;
    if (fromLayer === 'features' && !sameFeature) {
      return `Feature "${fromSlice}" cannot import from feature "${toSlice}". Compose features in pages/ or move shared code to shared/.`;
    }
    if (!sameFeature && !isPublicEntry(toParts)) {
      return `Import feature "${toSlice}" only via its Public API (@/features/${toSlice}), not internal path "${toRel}".`;
    }
    if (sameFeature && (fromSegment === 'api' || fromSegment === 'model') && toSegment === 'ui') {
      return `Feature segment "${fromSegment}/" cannot import from "ui/".`;
    }
  }

  if (fromLayer === 'shared' && toLayer === 'shared' && fromSlice !== toSlice) {
    const allowed = SHARED_ALLOWED.get(fromSlice);
    if (allowed && SHARED_ALLOWED.has(toSlice) && !allowed.includes(toSlice)) {
      return `Shared segment "shared/${fromSlice}/" cannot import from "shared/${toSlice}/".`;
    }
  }

  return null;
}

function checkApi(fromParts, filename, specifier) {
  if (!isRelative(specifier)) {
    return null;
  }

  const toRel = relativeInside(apiRoot, path.resolve(path.dirname(filename), specifier));
  if (!toRel) {
    return 'Local imports in apps/api/src must stay inside apps/api/src.';
  }

  const toParts = splitPath(toRel);
  const [fromLayer, fromSlice] = fromParts;
  const [toLayer, toSlice] = toParts;
  const toIsEntry = toParts.length === 1 && API_ENTRY.has(toLayer);

  if (fromLayer === 'core' && (toLayer === 'modules' || toIsEntry)) {
    return 'API core/ cannot import from modules/, app.ts, or index.ts. Imports must flow app/index -> modules/* -> core.';
  }

  if (fromLayer === 'modules' && toIsEntry) {
    return `API module "${fromSlice ?? ''}" cannot import "${toLayer}". Pass dependencies via createApp(deps) or module factories instead.`;
  }

  if (
    fromLayer === 'modules' &&
    toLayer === 'modules' &&
    fromSlice &&
    toSlice &&
    fromSlice !== toSlice &&
    !isPublicEntry(toParts)
  ) {
    return `API module "${fromSlice}" cannot import internals of module "${toSlice}" ("${toRel}"). Import from its index.js instead.`;
  }

  return null;
}

export default {
  meta: { name: 'architecture' },
  rules: {
    boundaries: {
      meta: { type: 'problem' },
      create(context) {
        const filename = path.resolve(context.filename);
        const webRel = relativeInside(webRoot, filename);
        const apiRel = webRel ? null : relativeInside(apiRoot, filename);
        if (!webRel && !apiRel) return {};

        const fromParts = splitPath(webRel ?? apiRel);
        const checkImport = webRel ? checkWeb : checkApi;
        const validateLocation = webRel ? validateWebLocation : validateApiLocation;

        function check(node, specifier) {
          if (typeof specifier !== 'string' || !specifier) return;
          const message = checkImport(fromParts, filename, specifier);
          if (message) context.report({ node, message });
        }

        return {
          Program(node) {
            const locationMessage = validateLocation(fromParts);
            if (locationMessage) {
              context.report({ node, message: locationMessage });
            }
            if (webRel) {
              for (const comment of context.sourceCode.getAllComments()) {
                if (/@jsxImportSource\b/.test(comment.value)) {
                  context.report({
                    node: comment,
                    message:
                      'Do not use @jsxImportSource in apps/web/src; BroJS uses classic React JSX runtime (style with @emotion/styled).',
                  });
                }
              }
            }
          },
          ImportDeclaration: (node) => check(node.source, node.source?.value),
          ExportNamedDeclaration: (node) => node.source && check(node.source, node.source.value),
          ExportAllDeclaration: (node) => check(node.source, node.source?.value),
          ImportExpression: (node) =>
            node.source?.type === 'Literal' && check(node.source, node.source.value),
          TSImportType: (node) =>
            node.argument?.type === 'TSLiteralType' &&
            check(node.argument, node.argument.literal?.value),
        };
      },
    },
  },
};
