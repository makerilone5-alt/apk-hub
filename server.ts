import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import {
  UPLOADS_APKS_DIR,
  UPLOADS_ICONS_DIR,
  bulkDeleteRequestRecords,
  computeDashboardStats,
  createApkRecord,
  createRequestRecord,
  createVersionRecord,
  deleteApkRecord,
  deleteRequestRecord,
  deleteVersionRecord,
  getApkDetail,
  incrementVersionDownload,
  listAllApks,
  listPublishedApks,
  listRequests,
  updateApkRecord,
  updateRequestStatusRecord,
  updateVersionRecord,
} from './server/store';
import { runHighThinkingAnalysis } from './server/ai';
import { validateApkRequestInput } from './src/utils/apkRules';

const PORT = 3000;
const SESSION_COOKIE = 'uakasha_admin_session';
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@uakasha.hub';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'uakasha-admin-2025';

interface SessionInfo {
  email: string;
  name?: string;
  provider: 'credentials' | 'google';
  expiresAt: number;
}

const activeSessions = new Map<string, SessionInfo>();

function parseCookies(req: Request): Record<string, string> {
  const header = req.headers.cookie;
  if (!header) return {};
  const result: Record<string, string> = {};
  for (const part of header.split(';')) {
    const eqIndex = part.indexOf('=');
    if (eqIndex > 0) {
      const key = part.slice(0, eqIndex).trim();
      const val = decodeURIComponent(part.slice(eqIndex + 1).trim());
      result[key] = val;
    }
  }
  return result;
}

function getSessionFromReq(req: Request): SessionInfo | null {
  const cookies = parseCookies(req);
  const token = cookies[SESSION_COOKIE];
  if (!token) return null;
  const session = activeSessions.get(token);
  if (!session) return null;
  if (Date.now() > session.expiresAt) {
    activeSessions.delete(token);
    return null;
  }
  return session;
}

function setSessionCookie(res: Response, session: SessionInfo): void {
  const token = crypto.randomBytes(24).toString('hex');
  activeSessions.set(token, session);
  const isProd = process.env.NODE_ENV === 'production';
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const session = getSessionFromReq(req);
  if (!session) {
    res.status(401).json({ error: 'Unauthorized. Please sign in as admin.' });
    return;
  }
  next();
}

const apkUploadStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdirSync(UPLOADS_APKS_DIR, { recursive: true });
    cb(null, UPLOADS_APKS_DIR);
  },
  filename: (_req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}_${safeName}`);
  },
});

const iconUploadStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdirSync(UPLOADS_ICONS_DIR, { recursive: true });
    cb(null, UPLOADS_ICONS_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || '.png';
    cb(null, `${Date.now()}_icon${ext}`);
  },
});

const uploadApkMiddleware = multer({
  storage: apkUploadStorage,
  limits: { fileSize: 500 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!file.originalname.toLowerCase().endsWith('.apk')) {
      cb(new Error('Only .apk files are accepted.'));
      return;
    }
    cb(null, true);
  },
});

const uploadIconMiddleware = multer({
  storage: iconUploadStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      cb(new Error('Only image files (PNG, JPG, WebP) are allowed for icons.'));
      return;
    }
    cb(null, true);
  },
});

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  // Public API routes
  app.get('/api/apks', (_req, res) => {
    res.json({ apks: listPublishedApks() });
  });

  app.get('/api/apks/:id', (req, res) => {
    const detail = getApkDetail(req.params.id);
    if (!detail) {
      res.status(404).json({ error: 'APK not found.' });
      return;
    }
    const session = getSessionFromReq(req);
    if (!detail.apk.is_published && !session) {
      res.status(404).json({ error: 'APK not found.' });
      return;
    }
    res.json(detail);
  });

  app.post('/api/versions/:id/download', (req, res) => {
    const result = incrementVersionDownload(req.params.id);
    if (!result) {
      res.status(404).json({ error: 'Version not found.' });
      return;
    }
    res.json(result);
  });

  app.get('/api/files/apks/:filename', (req, res) => {
    const safeName = path.basename(req.params.filename);
    const filePath = path.join(UPLOADS_APKS_DIR, safeName);
    if (fs.existsSync(filePath)) {
      res.download(filePath, safeName);
      return;
    }
    // Serve a clean placeholder APK archive header for seeded demo entries
    res.setHeader('Content-Type', 'application/vnd.android.package-archive');
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
    res.send(
      Buffer.from(
        `PK\x03\x04Uakasha APK Hub Distribution Package: ${safeName}\nVerify package integrity before installing.`,
      ),
    );
  });

  app.get('/api/files/icons/:filename', (req, res) => {
    const safeName = path.basename(req.params.filename);
    const filePath = path.join(UPLOADS_ICONS_DIR, safeName);
    if (!fs.existsSync(filePath)) {
      res.status(404).json({ error: 'Icon not found.' });
      return;
    }
    res.sendFile(filePath);
  });

  app.post('/api/requests', (req, res) => {
    const check = validateApkRequestInput(req.body);
    if (!check.valid) {
      res.status(400).json({ error: check.error });
      return;
    }
    const created = createRequestRecord(req.body);
    res.status(201).json({ request: created });
  });

  // High-thinking Gemini 4 Carbon analysis route
  app.post('/api/ai/analyze', async (req, res) => {
    const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
    const context = typeof req.body?.context === 'string' ? req.body.context : undefined;
    const mode = req.body?.mode === 'admin-triage' ? 'admin-triage' : 'public-advisor';

    if (!query) {
      res.status(400).json({ error: 'Please enter a question or prompt to analyze.' });
      return;
    }

    try {
      const result = await runHighThinkingAnalysis({ query, context, mode });
      res.json(result);
    } catch (err: unknown) {
      const errorObj = err as { statusCode?: number; status?: number; message?: string };
      const status = errorObj.statusCode || errorObj.status || 500;
      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: errorObj.message || 'Failed to run Gemini analysis.',
      });
    }
  });

  // Auth routes
  app.get('/api/auth/session', (req, res) => {
    const session = getSessionFromReq(req);
    if (!session) {
      res.json({ authenticated: false, user: null });
      return;
    }
    res.json({
      authenticated: true,
      user: {
        email: session.email,
        name: session.name,
        provider: session.provider,
      },
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    if (email !== ADMIN_EMAIL.toLowerCase() || password !== ADMIN_PASSWORD) {
      res.status(401).json({ error: 'Invalid credentials. Please try again.' });
      return;
    }

    const session: SessionInfo = {
      email: ADMIN_EMAIL,
      name: 'Uakasha Admin',
      provider: 'credentials',
      expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000,
    };
    setSessionCookie(res, session);
    res.json({
      authenticated: true,
      user: { email: session.email, name: session.name, provider: session.provider },
    });
  });

  app.post('/api/auth/google-session', async (req, res) => {
    const accessToken =
      typeof req.body?.accessToken === 'string' ? req.body.accessToken.trim() : '';
    if (!accessToken) {
      res.status(400).json({ error: 'Missing Google access token.' });
      return;
    }

    try {
      const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!userInfoRes.ok) {
        res.status(401).json({ error: 'Unable to verify Google account.' });
        return;
      }
      const info = (await userInfoRes.json()) as { email?: string; name?: string };
      if (!info.email) {
        res.status(401).json({ error: 'Google account email missing.' });
        return;
      }

      const session: SessionInfo = {
        email: info.email,
        name: info.name || info.email,
        provider: 'google',
        expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000,
      };
      setSessionCookie(res, session);
      res.json({
        authenticated: true,
        user: { email: session.email, name: session.name, provider: session.provider },
      });
    } catch {
      res.status(500).json({ error: 'Failed to verify Google session.' });
    }
  });

  app.post('/api/auth/logout', (req, res) => {
    const cookies = parseCookies(req);
    const token = cookies[SESSION_COOKIE];
    if (token) {
      activeSessions.delete(token);
    }
    res.clearCookie(SESSION_COOKIE, { path: '/' });
    res.json({ ok: true });
  });

  // Admin routes
  app.get('/api/admin/stats', requireAdmin, (_req, res) => {
    res.json({ stats: computeDashboardStats() });
  });

  app.get('/api/admin/apks', requireAdmin, (_req, res) => {
    res.json({ apks: listAllApks() });
  });

  app.post('/api/admin/apks', requireAdmin, (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    if (!name) {
      res.status(400).json({ error: 'App Name is required.' });
      return;
    }
    const created = createApkRecord(req.body);
    res.status(201).json({ apk: created });
  });

  app.patch('/api/admin/apks/:id', requireAdmin, (req, res) => {
    const updated = updateApkRecord(req.params.id, req.body);
    if (!updated) {
      res.status(404).json({ error: 'APK not found.' });
      return;
    }
    res.json({ apk: updated });
  });

  app.delete('/api/admin/apks/:id', requireAdmin, (req, res) => {
    const ok = deleteApkRecord(req.params.id);
    if (!ok) {
      res.status(404).json({ error: 'APK not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.post('/api/admin/apks/:id/versions', requireAdmin, (req, res) => {
    const versionNumber =
      typeof req.body?.version_number === 'string' ? req.body.version_number.trim() : '';
    if (!versionNumber) {
      res.status(400).json({ error: 'Version number is required.' });
      return;
    }
    const created = createVersionRecord({
      ...req.body,
      apk_id: req.params.id,
      version_number: versionNumber,
    });
    if (!created) {
      res.status(404).json({ error: 'APK not found.' });
      return;
    }
    res.status(201).json({ version: created });
  });

  app.patch('/api/admin/versions/:id', requireAdmin, (req, res) => {
    const updated = updateVersionRecord(req.params.id, req.body);
    if (!updated) {
      res.status(404).json({ error: 'Version not found.' });
      return;
    }
    res.json({ version: updated });
  });

  app.delete('/api/admin/versions/:id', requireAdmin, (req, res) => {
    const ok = deleteVersionRecord(req.params.id);
    if (!ok) {
      res.status(404).json({ error: 'Version not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.post('/api/admin/upload/apk', requireAdmin, (req, res) => {
    uploadApkMiddleware.single('file')(req, res, (err: unknown) => {
      if (err) {
        const msg = err instanceof Error ? err.message : 'Upload failed.';
        res.status(400).json({ error: msg });
        return;
      }
      if (!req.file) {
        res.status(400).json({ error: 'No APK file selected.' });
        return;
      }
      const sizeMb = Math.max(0.1, Number((req.file.size / (1024 * 1024)).toFixed(2)));
      res.json({
        file_url: `/api/files/apks/${encodeURIComponent(req.file.filename)}`,
        storage_path: req.file.filename,
        file_name: req.file.originalname,
        file_size_mb: sizeMb,
      });
    });
  });

  app.post('/api/admin/upload/icon', requireAdmin, (req, res) => {
    uploadIconMiddleware.single('file')(req, res, (err: unknown) => {
      if (err) {
        const msg = err instanceof Error ? err.message : 'Icon upload failed.';
        res.status(400).json({ error: msg });
        return;
      }
      if (!req.file) {
        res.status(400).json({ error: 'No icon image selected.' });
        return;
      }
      res.json({
        icon_url: `/api/files/icons/${encodeURIComponent(req.file.filename)}`,
        icon_storage_path: req.file.filename,
      });
    });
  });

  app.get('/api/admin/requests', requireAdmin, (_req, res) => {
    res.json({ requests: listRequests() });
  });

  app.patch('/api/admin/requests/:id', requireAdmin, (req, res) => {
    const status = req.body?.status === 'reviewed' ? 'reviewed' : 'new';
    const updated = updateRequestStatusRecord(req.params.id, status);
    if (!updated) {
      res.status(404).json({ error: 'Request not found.' });
      return;
    }
    res.json({ request: updated });
  });

  app.delete('/api/admin/requests/:id', requireAdmin, (req, res) => {
    const ok = deleteRequestRecord(req.params.id);
    if (!ok) {
      res.status(404).json({ error: 'Request not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.post('/api/admin/requests/bulk-delete', requireAdmin, (req, res) => {
    const ids = Array.isArray(req.body?.ids) ? (req.body.ids as string[]) : [];
    const deleted = bulkDeleteRequestRecords(ids);
    res.json({ deleted });
  });

  // Vite or static serving
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Uakasha APK Hub server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
