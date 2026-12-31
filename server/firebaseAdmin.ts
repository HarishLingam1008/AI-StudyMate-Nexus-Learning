import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { cert, getApps, initializeApp, applicationDefault, type App } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';

const currentFile = fileURLToPath(import.meta.url);
const currentDir = path.dirname(currentFile);

export interface AdminContext {
  app: App;
  auth: Auth;
  db: Firestore;
  projectId: string;
}

let cachedContext: AdminContext | null = null;
let lastInitError: string | null = null;

function resolveProjectId(): string {
  const envProjectId = (process.env.FIREBASE_PROJECT_ID || '').trim();
  if (envProjectId) return envProjectId;
  const candidates = [
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
    path.resolve(currentDir, 'firebase-applet-config.json'),
    path.resolve(currentDir, '..', 'firebase-applet-config.json'),
  ];
  for (const cfgPath of candidates) {
    try {
      if (fs.existsSync(cfgPath)) {
        const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf-8')) as { projectId?: string };
        if (cfg.projectId?.trim()) return cfg.projectId.trim();
      }
    } catch {
      // try next candidate
    }
  }
  return '';
}

function parseServiceAccountFromEnv(): Record<string, unknown> | null {
  const raw = (process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '').trim();
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    try {
      const decoded = Buffer.from(raw, 'base64').toString('utf-8');
      return JSON.parse(decoded) as Record<string, unknown>;
    } catch {
      return null;
    }
  }
}

export function isFirebaseAdminConfigured(): boolean {
  if (cachedContext) return true;
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim()) {
    return parseServiceAccountFromEnv() !== null;
  }
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS?.trim()) {
    return fs.existsSync(process.env.GOOGLE_APPLICATION_CREDENTIALS.trim());
  }
  return Boolean(process.env.K_SERVICE && process.env.GOOGLE_CLOUD_PROJECT);
}

export function getFirebaseAdmin(): AdminContext | null {
  if (cachedContext) return cachedContext;

  const projectId = resolveProjectId();
  const existingApps = getApps();
  if (existingApps.length > 0) {
    const app = existingApps[0];
    cachedContext = {
      app,
      auth: getAuth(app),
      db: getFirestore(app),
      projectId: projectId || app.options.projectId || '',
    };
    return cachedContext;
  }

  try {
    const serviceAccount = parseServiceAccountFromEnv();
    if (serviceAccount) {
      const saProjectId =
        typeof serviceAccount.project_id === 'string' && serviceAccount.project_id.trim()
          ? serviceAccount.project_id.trim()
          : projectId;
      const app = initializeApp({
        credential: cert(serviceAccount),
        projectId: saProjectId || undefined,
      });
      cachedContext = {
        app,
        auth: getAuth(app),
        db: getFirestore(app),
        projectId: saProjectId,
      };
      lastInitError = null;
      return cachedContext;
    }

    const credPath = (process.env.GOOGLE_APPLICATION_CREDENTIALS || '').trim();
    const hasAdc =
      (credPath && fs.existsSync(credPath)) ||
      Boolean(process.env.K_SERVICE && process.env.GOOGLE_CLOUD_PROJECT);

    if (hasAdc) {
      const app = initializeApp({
        credential: applicationDefault(),
        projectId: projectId || undefined,
      });
      cachedContext = {
        app,
        auth: getAuth(app),
        db: getFirestore(app),
        projectId,
      };
      lastInitError = null;
      return cachedContext;
    }

    lastInitError = 'Server Firebase Admin credentials are not configured.';
    return null;
  } catch (err) {
    lastInitError = err instanceof Error ? err.message : 'Firebase Admin initialization failed.';
    return null;
  }
}

export function getFirebaseAdminError(): string | null {
  return lastInitError;
}

export async function verifyAdminBearerToken(
  authHeader: string | undefined
): Promise<{ uid: string; email?: string } | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const idToken = authHeader.slice(7).trim();
  if (!idToken || idToken.length > 4096) return null;

  const admin = getFirebaseAdmin();
  if (!admin) return null;

  try {
    const decoded = await admin.auth.verifyIdToken(idToken, true);
    if (!decoded.uid) return null;
    return { uid: decoded.uid, email: decoded.email };
  } catch {
    return null;
  }
}
