// 개발용 정적 서버: node tools/serve.mjs [포트]  →  http://localhost:5173
import { createServer } from 'node:http';
import { readFile, writeFile, rename } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.css': 'text/css', '.woff2': 'font/woff2', '.jpg': 'image/jpeg' };
const port = +(process.argv[2] || 5173);
// 모션 에디터 저장: POST /api/motions → assets/anim/motions.json (이 파일 하나만, 이 PC 에서만)
async function saveMotions(req, res) {
  let body = ''; for await (const c of req) { body += c; if (body.length > 2e6) { res.writeHead(413); return res.end(); } }
  let j; try { j = JSON.parse(body); if (!j || typeof j.chars !== 'object') throw 0; } catch { res.writeHead(400); return res.end('bad json'); }
  const f = join(root, 'assets', 'anim', 'motions.json'); await writeFile(f + '.tmp', JSON.stringify(j, null, 1)); await rename(f + '.tmp', f);
  res.writeHead(200, { 'content-type': 'application/json' }); res.end('{"ok":true}');
}
createServer(async (req, res) => {
  if (req.method === 'POST') { if (req.url === '/api/motions') return saveMotions(req, res); res.writeHead(405); return res.end(); }
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([/\\])+/, '');
  const file = join(root, path || 'index.html');
  if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
  try { const data = await readFile(file); res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(data); }
  catch { res.writeHead(404); res.end('not found'); }
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`));
