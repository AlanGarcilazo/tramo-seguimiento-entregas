import express from 'express';
import { ApiError, fail } from './errors.mjs';
import { addCourier, addShipment, board, detail, recordEvent, tracking } from './dispatch.mjs';
import { operatorSession } from './sessions.mjs';

export function createApp(db, { secure = false, buffered = false } = {}) {
  const app = express();
  app.disable('x-powered-by');
  const api = express.Router();
  api.use((req, res, next) => {
    res.set({
      'Cache-Control': 'private, no-store',
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
    });
    const origin = req.get('origin');
    if (origin && !['GET', 'HEAD'].includes(req.method)) {
      let host;
      try {
        host = new URL(origin).host;
      } catch {
        fail(403, 'Origen inválido.');
      }
      if (host !== req.get('host')) fail(403, 'El formulario debe enviarse desde Tramo.');
    }
    next();
  });
  // Netlify's Lambda adapter delivers a completed HTTP request with a byte buffer.
  // Local Express receives an open stream and uses its standard JSON parser.
  if (buffered) {
    api.use((req, _res, next) => {
      if (['POST', 'PATCH', 'PUT'].includes(req.method) && Buffer.isBuffer(req.body)) {
        if (req.body.length > 16384) fail(413, 'El formulario es demasiado grande.');
        try {
          req.body = JSON.parse(req.body.toString('utf8'));
        } catch {
          fail(400, 'El formulario no es JSON válido.');
        }
      }
      next();
    });
  } else {
    api.use(express.json({ limit: '16kb' }));
  }
  api.use((req, _res, next) => {
    if (
      ['POST', 'PATCH', 'PUT'].includes(req.method) &&
      (!req.body || typeof req.body !== 'object' || Array.isArray(req.body))
    )
      fail(400, 'El formulario no tiene el formato esperado.');
    next();
  });
  api.get('/health', async (_req, res) => {
    await db.query('SELECT 1');
    res.json({ service: 'tramo', status: 'ok', api: 'Express', database: db.engine });
  });
  api.get('/tracking/:token', async (req, res) => res.json(await tracking(db, req.params.token)));
  api.use(operatorSession(db, secure));
  api.get('/board', async (_req, res) => res.json(await board(db, res.locals.workspace)));
  api.get('/shipments/:id', async (req, res) =>
    res.json(await detail(db, res.locals.workspace, req.params.id)),
  );
  api.post('/shipments', async (req, res) =>
    res.status(201).json(await addShipment(db, res.locals.workspace, req.body)),
  );
  api.post('/shipments/:id/events', async (req, res) =>
    res.json(await recordEvent(db, res.locals.workspace, req.params.id, req.body)),
  );
  api.post('/couriers', async (req, res) =>
    res.status(201).json(await addCourier(db, res.locals.workspace, req.body)),
  );
  api.use((_req, res) => res.status(404).json({ message: 'La operación no existe.' }));
  api.use((error, _req, res, _next) => {
    if (error instanceof ApiError) return res.status(error.status).json({ message: error.message });
    if (error.type === 'entity.parse.failed')
      return res.status(400).json({ message: 'El formulario no es JSON válido.' });
    if (error.type === 'entity.too.large')
      return res.status(413).json({ message: 'El formulario es demasiado grande.' });
    console.error('Tramo: error de servicio', error.code || error.name);
    res.status(503).json({ message: 'No se pudo completar la operación. Volvé a intentar.' });
  });
  app.use('/api', api);
  return app;
}
