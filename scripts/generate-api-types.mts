import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { inspectRoutes } from 'hono/dev';
import openapiTS, { astToString, COMMENT_HEADER, type OpenAPI3 } from 'openapi-typescript';
import { createApp, OPENAPI_DOC } from '../apps/api/src/app.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outputPath = path.join(root, 'apps', 'web', 'src', 'shared', 'api', 'schema.d.ts');
const checkOnly = process.argv.includes('--check');
const OPENAPI_INTERNAL_ROUTES = new Set(['GET /openapi.json']);
const OPENAPI_SKIP_PREFIXES = ['/api/auth/'];

const app = createApp();
const document = app.getOpenAPI31Document(OPENAPI_DOC) as unknown as OpenAPI3;
const documentedPaths = document.paths ?? {};

const undocumentedRoutes = [
  ...new Set(
    inspectRoutes(app)
      .filter((route) => !(route.isMiddleware && route.method === 'ALL'))
      .filter((route) => !OPENAPI_INTERNAL_ROUTES.has(`${route.method} ${route.path}`))
      .filter((route) => !OPENAPI_SKIP_PREFIXES.some((prefix) => route.path.startsWith(prefix)))
      .filter((route) => {
        const openApiPath = route.path.replace(/:([^/{}]+)(?:\{[^}]+\})?/g, '{$1}');
        const pathItem = documentedPaths[openApiPath];
        return !(pathItem && route.method.toLowerCase() in pathItem);
      })
      .map((route) => `${route.method} ${route.path}`),
  ),
];

if (undocumentedRoutes.length > 0) {
  console.error(
    `API routes missing from OpenAPI schema (define them with createRoute() + .openapi()):\n${undocumentedRoutes.map((route) => `  - ${route}`).join('\n')}`,
  );
  process.exit(1);
}

const ast = await openapiTS(document);
const content = `${COMMENT_HEADER}${astToString(ast)}`;

if (checkOnly) {
  let current = '';
  try {
    current = readFileSync(outputPath, 'utf8');
  } catch {
    /* Missing file will fail the comparison below. */
  }
  if (current !== content) {
    console.error(
      'API contract types are out of date. Run "npm run api:types" to update apps/web/src/shared/api/schema.d.ts.',
    );
    process.exit(1);
  }
} else {
  writeFileSync(outputPath, content, 'utf8');
}
