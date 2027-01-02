// Builds dist/web (installable, cached for offline play) and dist/bellwild-offline.html (everything in one file).
// Usage: node tools/build.mjs [--dev]
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { find } from './find.mjs';
import path from 'node:path';
import { crate } from '../src/render/crates.ts';

const root = path.resolve(import.meta.dirname, '..'), out = path.join(root, 'dist'), web = path.join(out, 'web'), dev = process.argv.includes('--dev'); process.chdir(root);
/* the packed creatures are made from art/bestiary, so a copy of the project can travel without them */ if (!existsSync('assets/bestiary')) execFileSync(process.execPath, ['tools/bestiary.ts'], { stdio: 'inherit' });
const es = find('esbuild');
const walk = (d, b = d) => readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(path.join(d, e.name), b) : [path.relative(b, path.join(d, e.name)).split(path.sep).join('/')])).sort();
const T0 = Date.now(); rmSync(web, { recursive: true, force: true }); mkdirSync(web, { recursive: true });
const opts = { bundle: true, format: 'iife', target: ['es2022', 'safari16'], charset: 'utf8', legalComments: 'none', minify: !dev, write: false, logLevel: 'warning', define: { __DEV__: String(dev), module: 'undefined' /* the supplied player checks for this before it attaches itself */ } };
const js = (await es.build({ ...opts, entryPoints: ['src/main.ts'], sourcemap: dev ? 'inline' : false })).outputFiles[0].text, cssSrc = readFileSync('src/ui/style.css', 'utf8'), css = dev ? cssSrc : (await es.transform(cssSrc, { loader: 'css', minify: true })).code;
const html = readFileSync('src/index.html', 'utf8'), put = (f, d) => { mkdirSync(path.dirname(path.join(web, f)), { recursive: true }); writeFileSync(path.join(web, f), d); };

// the installable site
// orchard and quay extras ship only if a room places one, so nobody downloads art they can't see
const rooms = readdirSync('src/data').filter(f => /^(rooms\d|fill)/.test(f)).map(f => readFileSync(`src/data/${f}`, 'utf8')).join(''), idle = f => { const m = f.match(/^sprites\/scene-(\w+)\./); return m && !rooms.includes(`"${m[1]}/`); };
const assets = walk('assets').filter(f => /^(sprites|ui|audio|map)\//.test(f) && !idle(f)); for (const f of assets) { mkdirSync(path.dirname(path.join(web, 'assets', f)), { recursive: true }); cpSync(path.join('assets', f), path.join(web, 'assets', f)); } // character sheets go in exactly as supplied, under their own paths
const cast = walk('art/animations').filter(f => f.endsWith('.png')).map(f => [f, `art/animations/${f}`]).concat(walk('art/bestiary').filter(f => f.endsWith('.png') && !crate(f)).map(f => [f, `art/bestiary/${f}`]), /* the rest of the bestiary travels one file to a creature */ walk('assets/bestiary').map(f => [f, `assets/bestiary/${f}`])).concat(walk('art/footwork').filter(f => f.endsWith('.png')).map(f => [f, `art/footwork/${f}`])); for (const [f, from] of cast) { mkdirSync(path.dirname(path.join(web, 'assets/animations', f)), { recursive: true }); cpSync(from, path.join(web, 'assets/animations', f)); }
const fonts = walk('assets/fonts'); for (const f of fonts) { mkdirSync(path.join(web, 'fonts'), { recursive: true }); cpSync(path.join('assets/fonts', f), path.join(web, 'fonts', f)); }
put('app.js', js); put('style.css', css);
put('manifest.webmanifest', JSON.stringify({ name: 'Bellwild', short_name: 'Bellwild', description: 'A small action RPG about a bell, a table and somebody who should have been sitting at it.', start_url: './index.html', scope: './', display: 'fullscreen', display_override: ['fullscreen', 'standalone'], orientation: 'landscape', background_color: '#08181c', theme_color: '#08181c', categories: ['games'], icons: [{ src: 'assets/ui/home-192.png', sizes: '192x192', type: 'image/png' }, { src: 'assets/ui/home-512.png', sizes: '512x512', type: 'image/png' }, { src: 'assets/ui/home-round-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] }, null, 1));
const begin = dev ? readFileSync('src/begin.js', 'utf8') : (await es.transform(readFileSync('src/begin.js', 'utf8'), { minify: true, target: 'es2019' })).code.trim();
put('index.html', html.replace('<!--LINKS-->', '<link rel="manifest" href="manifest.webmanifest"><link rel="icon" type="image/png" sizes="192x192" href="assets/ui/home-192.png"><link rel="apple-touch-icon" sizes="180x180" href="assets/ui/home-180.png">').replace('<!--STYLE-->', '<link rel="stylesheet" href="style.css">').replace('<!--SCRIPT-->', () => `<script>${begin}</script>`));
const files = walk(web), hash = createHash('sha256'), own = {}; for (const f of files) { const b = readFileSync(path.join(web, f)); hash.update(f).update(b); own[f] = createHash('sha256').update(b).digest('hex').slice(0, 12); } const version = hash.digest('hex').slice(0, 12); put('sw.js', readFileSync('src/sw.js', 'utf8').replace('__FILES__', () => JSON.stringify(own)));

// the single file
const mime = { mp3:'audio/mpeg', wav:'audio/wav', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', woff: 'font/woff', json: 'application/json' }, uri = f => `data:${mime[f.split('.').pop()]};base64,${readFileSync(f).toString('base64')}`; const map = Object.fromEntries(assets.filter(f => !/icon-(512|180)/.test(f)).map(f => [f, f.endsWith('.json') ? readFileSync(path.join('assets', f), 'utf8') : uri(path.join('assets', f))])); for (const [f, from] of cast) map[`animations/${f}`] = uri(from); const safe = s => s.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');
const one = html.replace('<!--LINKS-->', () => `<link rel="icon" href="${map['ui/home-192.png']}">`).replace('<!--STYLE-->', () => `<style>${css.replace(/url\(fonts\/([\w-]+\.woff)\)/g, (_, f) => `url(${uri('assets/fonts/' + f)})`)}</style>`).replace('<!--SCRIPT-->', () => `<script>window.__BW=${safe(JSON.stringify(map))}</script>\n<script>${safe(js)}</script>`); writeFileSync(path.join(out, 'bellwild-offline.html'), one);
const size = f => (statSync(f).size / 1048576).toFixed(2) + ' MB', total = files.reduce((s, f) => s + statSync(path.join(web, f)).size, 0); writeFileSync(path.join(out, 'build.json'), JSON.stringify({ version, files: files.length + 1, webBytes: total, singleFileBytes: Buffer.byteLength(one), appBytes: Buffer.byteLength(js) }, null, 1)); void existsSync;
console.log(`build ${version}: web ${(total / 1048576).toFixed(2)} MB in ${files.length + 1} files, app.js ${size(path.join(web, 'app.js'))}, single file ${size(path.join(out, 'bellwild-offline.html'))}, ${Date.now() - T0} ms`);
