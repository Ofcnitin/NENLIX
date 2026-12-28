import { readFile, access } from 'node:fs/promises';
import vm from 'node:vm';
const required = ['index.html','src/app.js','src/subtitles.js','src/styles.css','backend/go.mod','backend/Dockerfile','backend/cmd/aniraku-server/main.go','backend/internal/api/v1/proxy.go','docker-compose.yml','render.yaml','supabase/migrations/0001_nami_user_data.sql','README.md','docs/STREAMING.md'];
for (const file of required) await access(new URL(`../${file}`, import.meta.url));
const js = await readFile(new URL('../src/app.js', import.meta.url), 'utf8');
new vm.Script(js, { filename: 'src/app.js' });
const sub = await readFile(new URL('../src/subtitles.js', import.meta.url), 'utf8');
if (!/export function toWebVTT/.test(sub) || !/export function cleanCueText/.test(sub)) throw new Error('Subtitle normaliser is missing its exports.');
const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
if (!html.includes('id="app"') || !html.includes('src/app.js')) throw new Error('App shell is missing its mount point or entry script.');
const goMod = await readFile(new URL('../backend/go.mod', import.meta.url), 'utf8');
if (!/^go 1\.27\.4/m.test(goMod)) throw new Error('Backend Go toolchain version does not match the pinned Docker builder.');
const dockerfile = await readFile(new URL('../backend/Dockerfile', import.meta.url), 'utf8');
if (!dockerfile.includes('golang:1.27.4-alpine')) throw new Error('Backend Docker builder does not match go.mod.');
console.log(`Nami build check passed (${required.length} project files, frontend syntax valid, backend packaging verified).`);

// Static hosting bundle: only public files, never env files or backend source.
const { cp, rm, mkdir } = await import('node:fs/promises');
const out = new URL('../dist/', import.meta.url);
await rm(out, { recursive: true, force: true });
await mkdir(out);
for (const f of ['index.html','config.js','src','public','_headers','_redirects']) await cp(new URL(`../${f}`, import.meta.url), new URL(f, out), { recursive: true });
console.log('Static site written to dist/');
