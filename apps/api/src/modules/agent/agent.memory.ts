import { readFileSync, readdirSync } from 'node:fs';
import type { FileData } from 'deepagents';

export const memoryPath = '/memories/USER.md';
function markdown(content: string): FileData {
  const now = new Date().toISOString();
  return { content, mimeType: 'text/markdown', created_at: now, modified_at: now };
}

export function loadSkills() {
  const root = new URL('./skills/', import.meta.url);
  const files: Record<string, FileData> = {};
  for (const dir of readdirSync(root, { withFileTypes: true })) {
    if (!dir.isDirectory()) continue;
    const path = dir.name + '/SKILL.md';
    files['/skills/' + path] = markdown(readFileSync(new URL(path, root), 'utf8'));
  }
  return files;
}

export function memoryFiles(content: string): Record<string, FileData> {
  return content ? { [memoryPath]: markdown(content) } : {};
}

export function readMemory(file: FileData | null | undefined) {
  if (!file) return '';
  if (Array.isArray(file.content)) return file.content.join('\n');
  if (typeof file.content !== 'string' || ('encoding' in file && file.encoding === 'base64'))
    throw new Error('Agent memory must be plain text');
  return file.content;
}
