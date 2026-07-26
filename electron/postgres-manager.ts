import EmbeddedPostgres from 'embedded-postgres';
import { app } from 'electron';
import path from 'path';
import fs from 'fs';

const DB_NAME = 'school_db';
const DB_USER = 'school_admin';
const DB_PASSWORD = 'local-only-not-network-exposed'; // never leaves localhost, no network binding
const DB_PORT = 5433; // non-default port to avoid clashing with any system Postgres

let pg: EmbeddedPostgres | null = null;

export function isFirstRun(): boolean {
  const dataDir = path.join(app.getPath('userData'), 'pgdata');
  return !fs.existsSync(dataDir);
}

export async function startEmbeddedPostgres(): Promise<string> {
  const dataDir = path.join(app.getPath('userData'), 'pgdata');
  const firstRun = isFirstRun();

  pg = new EmbeddedPostgres({
    databaseDir: dataDir,
    user: DB_USER,
    password: DB_PASSWORD,
    port: DB_PORT,
    persistent: true,
  });

  if (firstRun) {
    await pg.initialise();
  }

  await pg.start();

  if (firstRun) {
    await pg.createDatabase(DB_NAME);
  }

  return `postgresql://${DB_USER}:${DB_PASSWORD}@localhost:${DB_PORT}/${DB_NAME}?schema=public`;
}

export async function stopEmbeddedPostgres(): Promise<void> {
  if (pg) {
    await pg.stop();
    pg = null;
  }
}

// يُستخدم من زر "نسخ احتياطي" في الواجهة — يُنتج ملف .sql يمكن للمدرسة حفظه خارجياً
export async function backupDatabase(outputFile: string): Promise<void> {
  if (!pg) throw new Error('Postgres is not running');
  // embedded-postgres bundles pg_dump alongside the server binaries
  const binDir = (pg as any).getBinDir ? (pg as any).getBinDir() : undefined;
  const { execFile } = await import('child_process');
  const pgDumpPath = binDir ? path.join(binDir, 'pg_dump') : 'pg_dump';

  return new Promise((resolve, reject) => {
    execFile(
      pgDumpPath,
      [
        '-h', 'localhost',
        '-p', String(DB_PORT),
        '-U', DB_USER,
        '-F', 'p',
        '-f', outputFile,
        DB_NAME,
      ],
      { env: { ...process.env, PGPASSWORD: DB_PASSWORD } },
      (err) => (err ? reject(err) : resolve()),
    );
  });
}
