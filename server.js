import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve, extname, sep } from 'node:path';

const root = fileURLToPath(new URL('./public/', import.meta.url));
const port = Number(process.env.PORT || 8020);
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json; charset=utf-8' };

export function createServer() {
  return http.createServer(async (req, res) => {
    const headers = {
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'Cache-Control': 'no-store',
      'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    };
    if (!['GET', 'HEAD'].includes(req.method)) {
      res.writeHead(405, { ...headers, Allow: 'GET, HEAD' }).end();
      return;
    }
    let path;
    try {
      const pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
      path = resolve(root, `.${pathname === '/' ? '/index.html' : pathname}`);
    } catch {
      res.writeHead(400, headers).end('Solicitação inválida.');
      return;
    }
    if (!path.startsWith(root.endsWith(sep) ? root : root + sep)) {
      res.writeHead(403, headers).end('Acesso não permitido.');
      return;
    }
    try {
      const body = await readFile(path);
      res.writeHead(200, { ...headers, 'Content-Type': types[extname(path)] || 'application/octet-stream' });
      res.end(req.method === 'HEAD' ? undefined : body);
    } catch (error) {
      if (['ENOENT', 'EISDIR', 'ENOTDIR'].includes(error.code)) {
        res.writeHead(404, headers).end('Página não encontrada.');
      } else {
        console.error('Falha ao servir arquivo:', error);
        res.writeHead(500, headers).end('Não foi possível abrir a página.');
      }
    }
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const server = createServer();
  server.on('error', (error) => { console.error('Não foi possível iniciar o servidor:', error.message); process.exitCode = 1; });
  server.listen(port, '127.0.0.1', () => console.log(`Trabalha BR disponível em http://127.0.0.1:${port}`));
}
