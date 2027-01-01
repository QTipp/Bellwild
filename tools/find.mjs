// Finds a build tool: installed in this project, named in the environment (ESBUILD, PLAYWRIGHT), or installed globally.
import { execFileSync } from 'node:child_process'; import { createRequire } from 'node:module'; import path from 'node:path';
const req = createRequire(import.meta.url);
export function find(name) {
  const tries = [name]; if (process.env[name.toUpperCase()]) tries.push(process.env[name.toUpperCase()]); for (const t of tries) { try { return req(t); } catch { /* try the next place */ } }
  try { return req(path.join(execFileSync('npm', ['root', '-g'], { encoding: 'utf8', shell: process.platform === 'win32' }).trim(), name)); } catch { throw new Error(`${name} isn't installed. Run: npm install${name === 'playwright' ? ' -D playwright' : ''}`); }
}
