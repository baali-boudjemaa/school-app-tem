import { app, BrowserWindow, dialog, ipcMain } from 'electron';
import path from 'path';
import { createServer } from 'http';
import { execFile } from 'child_process';
import { startEmbeddedPostgres, stopEmbeddedPostgres, backupDatabase } from './postgres-manager';

const NEXT_PORT = 3210;
let mainWindow: BrowserWindow | null = null;
let splash: BrowserWindow | null = null;

function getAppResourcePath(...segments: string[]): string {
  const base = app.isPackaged
    ? path.join(process.resourcesPath, 'app')
    : path.join(__dirname, '..');
  return path.join(base, ...segments);
}

function runMigrations(databaseUrl: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const prismaCli = getAppResourcePath('node_modules', 'prisma', 'build', 'index.js');
    const schemaPath = getAppResourcePath('prisma', 'schema.prisma');

    execFile(
      process.execPath,
      [prismaCli, 'migrate', 'deploy', '--schema', schemaPath],
      {
        env: { ...process.env, DATABASE_URL: databaseUrl, ELECTRON_RUN_AS_NODE: '1' },
        cwd: getAppResourcePath(),
      },
      (err, stdout, stderr) => {
        if (err) {
          console.error('Prisma migrate deploy failed:', stderr || stdout);
          return reject(err);
        }
        resolve();
      },
    );
  });
}

async function startNextServer(): Promise<void> {
  const dev = !app.isPackaged;
  const dir = dev ? path.join(__dirname, '..') : getAppResourcePath();

  // في وضع dev نفترض أن `next dev` يعمل بالفعل على المنفذ نفسه (انظر npm run dev)
  if (dev) return;

  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const next = require('next');
  const nextApp = next({ dev: false, dir });
  const handle = nextApp.getRequestHandler();
  await nextApp.prepare();

  return new Promise<void>((resolve) => {
    createServer((req, res) => handle(req, res)).listen(NEXT_PORT, () => resolve());
  });
}

function createSplash() {
  splash = new BrowserWindow({
    width: 420,
    height: 260,
    frame: false,
    resizable: false,
    center: true,
    webPreferences: { contextIsolation: true },
  });
  splash.loadURL(
    'data:text/html;charset=utf-8,' +
      encodeURIComponent(`
      <html><body style="display:flex;align-items:center;justify-content:center;height:100%;margin:0;
        font-family:sans-serif;background:#0f172a;color:white;">
        <div style="text-align:center">
          <h2>School Management</h2>
          <p>جارِ تجهيز قاعدة البيانات...</p>
        </div>
      </body></html>`),
  );
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
    },
  });

  mainWindow.loadURL(`http://localhost:${NEXT_PORT}`);
  mainWindow.once('ready-to-show', () => {
    splash?.close();
    mainWindow?.show();
  });
}

app.whenReady().then(async () => {
  createSplash();

  try {
    const databaseUrl = await startEmbeddedPostgres();
    process.env.DATABASE_URL = databaseUrl;

    await runMigrations(databaseUrl);
    await startNextServer();

    createMainWindow();
  } catch (err) {
    console.error(err);
    dialog.showErrorBox(
      'خطأ في بدء التشغيل',
      'تعذر تشغيل قاعدة البيانات المحلية. يرجى إعادة تشغيل التطبيق أو التواصل مع الدعم الفني.\n\n' + String(err),
    );
    app.quit();
  }
});

ipcMain.handle('backup-database', async () => {
  const result = await dialog.showSaveDialog({
    title: 'حفظ نسخة احتياطية',
    defaultPath: `school-backup-${new Date().toISOString().slice(0, 10)}.sql`,
    filters: [{ name: 'SQL', extensions: ['sql'] }],
  });
  if (result.canceled || !result.filePath) return { ok: false };
  await backupDatabase(result.filePath);
  return { ok: true, path: result.filePath };
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('before-quit', async (e) => {
  e.preventDefault();
  await stopEmbeddedPostgres();
  app.exit(0);
});
