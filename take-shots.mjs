// Render screenshots/ from the game's own ?shot= setups with headless
// Chromium (Playwright cache build) at 1280x800, encoded as JPEG.
// Usage: node take-shots.mjs
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const gameRoot = resolve(join(here, 'game'));
const shots = JSON.parse(readFileSync(join(here, 'shots.json'), 'utf8'));

function findChromium() {
  const cache = join(process.env.HOME, '.cache', 'ms-playwright');
  if (existsSync(cache)) {
    for (const dir of readdirSync(cache).sort().reverse()) {
      for (const rel of [
        join(dir, 'chrome-linux64', 'chrome'),
        join(dir, 'chrome-linux', 'chrome'),
        join(dir, 'chrome-headless-shell-linux64', 'chrome-headless-shell'),
      ]) {
        const candidate = join(cache, rel);
        if (existsSync(candidate)) return candidate;
      }
    }
  }
  for (const name of ['chromium', 'chromium-browser', 'google-chrome', 'google-chrome-stable']) {
    try {
      return execFileSync('which', [name], { encoding: 'utf8' }).trim();
    } catch { /* keep looking */ }
  }
  throw new Error('no Chromium found (checked Playwright cache and PATH)');
}

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const server = createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  let pathname = decodeURIComponent(url.pathname);
  if (pathname === '/') pathname = '/index.html';
  const filePath = normalize(join(gameRoot, pathname));
  if (!filePath.startsWith(gameRoot + sep) && filePath !== gameRoot) {
    res.writeHead(403).end();
    return;
  }
  try {
    const body = readFileSync(filePath);
    res.writeHead(200, { 'content-type': MIME[extname(filePath)] ?? 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404).end();
  }
});

await new Promise((resolveListen) => server.listen(0, '127.0.0.1', resolveListen));
const { port } = server.address();
const chromium = findChromium();
mkdirSync(join(here, 'screenshots'), { recursive: true });
mkdirSync('/tmp/twin-lanterns-shots', { recursive: true });

for (const shot of shots) {
  const png = join('/tmp/twin-lanterns-shots', shot.name.replace(/\.jpg$/, '.png'));
  const url = `http://127.0.0.1:${port}/${shot.query}`;
  await new Promise((resolveRun, reject) => {
    const proc = spawn(chromium, [
      '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
      '--force-device-scale-factor=1', '--window-size=1280,800',
      '--virtual-time-budget=4000', `--screenshot=${png}`, url,
    ], { stdio: ['ignore', 'ignore', 'pipe'] });
    let err = '';
    proc.stderr.on('data', (d) => { err += d; });
    proc.on('error', reject);
    proc.on('close', (code) => (code === 0 ? resolveRun() : reject(new Error(`chromium ${code}: ${err}`))));
  });
  const jpg = join(here, 'screenshots', shot.name);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', png, '-q:v', '4', jpg]);
  const size = statSync(jpg).size;
  console.log(`${shot.name}: ${size} bytes${size > 262144 ? '  OVER 256 KiB!' : ''}`);
}
server.close();
