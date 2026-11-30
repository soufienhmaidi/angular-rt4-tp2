import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { pathToFileURL } from 'node:url';
export function startDemoApi(port = 4001) {
  const tokens = new Set();
  let cvs = [
    {
      id: 1,
      name: 'Mansour',
      firstname: 'Inès',
      age: 26,
      cin: '00000001',
      job: 'Développeuse Angular',
      path: '',
    },
    {
      id: 2,
      name: 'Ben Ali',
      firstname: 'Sami',
      age: 29,
      cin: '00000002',
      job: 'Ingénieur réseaux',
      path: '',
    },
    {
      id: 3,
      name: 'Haddad',
      firstname: 'Nour',
      age: 24,
      cin: '00000003',
      job: 'Designer UI / UX',
      path: '',
    },
  ];
  const server = createServer(async (req, res) => {
    const url = new URL(req.url || '/', 'http://localhost');
    const send = (status, value) => {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(value === undefined ? undefined : JSON.stringify(value));
    };
    if (req.method === 'POST' && url.pathname === '/api/Users/login') {
      let body = '';
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 4096) {
          send(413, { error: 'Requête trop grande' });
          return;
        }
      }
      try {
        const credentials = JSON.parse(body);
        if (credentials.email !== 'equipe@cvtech.test' || credentials.password !== 'demo1234') {
          send(401, { error: { message: 'Identifiants incorrects' } });
          return;
        }
        const id = randomBytes(32).toString('hex');
        tokens.add(id);
        send(200, { id, ttl: 3600, created: new Date().toISOString(), userId: 1 });
      } catch {
        send(400, { error: 'JSON invalide' });
      }
      return;
    }
    if (
      req.method === 'GET' &&
      process.env.DEMO_FAIL_READS === '1' &&
      url.pathname.startsWith('/api/personnes')
    ) {
      send(503, { error: 'Indisponibilité simulée' });
      return;
    }
    if (req.method === 'GET' && url.pathname === '/api/personnes') {
      send(200, cvs);
      return;
    }
    const match = url.pathname.match(/^\/api\/personnes\/(\d+)$/);
    if (match) {
      const id = Number(match[1]);
      const cv = cvs.find((item) => item.id === id);
      if (req.method === 'DELETE') {
        if (!tokens.has(req.headers.authorization)) {
          send(401, { error: 'Connexion requise' });
          return;
        }
        if (!cv) {
          send(404, { error: 'CV introuvable' });
          return;
        }
        cvs = cvs.filter((item) => item.id !== id);
        send(204);
        return;
      }
      if (req.method === 'GET') {
        send(cv ? 200 : 404, cv || { error: 'CV introuvable' });
        return;
      }
    }
    send(404, { error: 'Route introuvable' });
  });
  server.listen(port, '127.0.0.1', () =>
    console.log(`API de démonstration locale : http://127.0.0.1:${port}`),
  );
  return server;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  startDemoApi(Number(process.env.DEMO_API_PORT || 4001));
