// SPDX-License-Identifier: GPL-3.0-or-later
// Điểm vào server. Biến môi trường:
//   POS_DATA_DIR  thư mục dữ liệu (mặc định %LOCALAPPDATA%\PosHoloAI\data)
//   POS_PORT      cổng (mặc định 47820; bận thì tự tìm cổng kế tiếp)
//   POS_WEB_DIR   thư mục giao diện đã build
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { Db } from './db/database.ts';
import { AppContext } from './core/context.ts';
import { randomToken } from './core/ids.ts';
import { buildApp } from './http/app.ts';
import { isSetupDone } from './application/auth.ts';
import { createBackup } from './application/backup.ts';
import { writeLauncherConfig } from './application/system.ts';
import { reconcileStock } from './application/inventory.ts';

declare const __APP_VERSION__: string;
const VERSION = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '0.0.0-dev';

function defaultDataDir(): string {
  const base = process.env.LOCALAPPDATA ?? path.join(os.homedir(), '.local', 'share');
  return path.join(base, 'PosHoloAI', 'data');
}

async function portFree(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const s = net.createServer();
    s.once('error', () => resolve(false));
    s.once('listening', () => s.close(() => resolve(true)));
    s.listen(port, '127.0.0.1');
  });
}

async function main(): Promise<void> {
  const dataDir = path.resolve(process.env.POS_DATA_DIR ?? defaultDataDir());
  fs.mkdirSync(path.join(dataDir, 'logs'), { recursive: true });
  const webDir = process.env.POS_WEB_DIR ? path.resolve(process.env.POS_WEB_DIR) : path.join(path.dirname(process.argv[1] ?? '.'), '..', 'web');

  // Khóa: chỉ một server cho một thư mục dữ liệu
  const lockFile = path.join(dataDir, 'server.lock');
  try {
    const old = JSON.parse(fs.readFileSync(lockFile, 'utf8')) as { pid: number; port: number };
    try {
      process.kill(old.pid, 0);
      console.error(`Server đã chạy (pid ${old.pid}, cổng ${old.port})`);
      process.exit(3);
    } catch {
      /* tiến trình cũ không còn */
    }
  } catch {
    /* chưa có lock */
  }

  // dọn log cũ (giữ 14 file)
  const logs = fs.readdirSync(path.join(dataDir, 'logs')).filter((f) => f.endsWith('.log')).sort();
  for (const f of logs.slice(0, Math.max(0, logs.length - 14))) fs.rmSync(path.join(dataDir, 'logs', f), { force: true });
  const day = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const logFile = path.join(dataDir, 'logs', `server-${day}.log`);

  const dbPath = path.join(dataDir, 'pos.db');
  const isNew = !fs.existsSync(dbPath);
  // Sao lưu file DB trước khi chạy migration mới (khi nâng cấp phần mềm)
  const db0 = new Db(dbPath);
  const pending = (() => {
    db0.exec('CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at INTEGER NOT NULL)');
    const n = db0.get<{ c: number }>('SELECT COUNT(*) AS c FROM schema_migrations')!.c;
    return n;
  })();
  const launcherToken = randomToken();
  const ctx = new AppContext(db0, { dataDir, version: VERSION, webDir, launcherToken });
  if (!isNew && pending > 0 && isSetupDone(ctx)) {
    const { MIGRATIONS } = await import('./db/migrations.ts');
    if (pending < MIGRATIONS.length) {
      await createBackup(ctx, 'truoc-nang-cap', null);
    }
  }
  const applied = db0.migrate();
  const quick = db0.quickCheck(false);
  if (isSetupDone(ctx)) ctx.setMeta('last_integrity_check', JSON.stringify({ at: Date.now(), kind: 'quick', result: quick }));

  let port = Number(process.env.POS_PORT ?? 47820);
  for (let i = 0; i < 20 && !(await portFree(port)); i++) port++;

  const app = await buildApp(ctx, { logger: { file: logFile }, port });
  if (applied.length) app.log.info({ applied }, 'migrations applied');
  if (quick !== 'ok') app.log.error({ quick }, 'integrity quick_check failed');

  await app.listen({ host: '127.0.0.1', port });
  fs.writeFileSync(lockFile, JSON.stringify({ pid: process.pid, port }));
  fs.writeFileSync(path.join(dataDir, 'launcher.token'), launcherToken, { mode: 0o600 });
  fs.writeFileSync(path.join(dataDir, 'server.port'), String(port));
  writeLauncherConfig(ctx);
  console.log(`POS HoloAI ${VERSION} đang chạy tại http://127.0.0.1:${port} (dữ liệu: ${dataDir})`);

  // Tác vụ định kỳ: sao lưu hằng ngày, kiểm tra toàn vẹn hằng tuần
  const timer = setInterval(() => {
    if (!isSetupDone(ctx)) return;
    const last = Number(ctx.getMeta('last_backup_at') ?? 0);
    if (Date.now() - last > 24 * 3600_000) {
      createBackup(ctx, 'hang-ngay', null).catch((e) => app.log.error(e, 'daily backup failed'));
    }
    const lastCheck = JSON.parse(ctx.getMeta('last_integrity_check') ?? '{"at":0,"kind":"quick"}') as { at: number; kind: string };
    const lastFull = Number(ctx.getMeta('last_full_integrity_at') ?? 0);
    if (Date.now() - lastFull > 7 * 24 * 3600_000) {
      const r = ctx.db.quickCheck(true);
      const mismatch = reconcileStock(ctx);
      ctx.setMeta('last_full_integrity_at', String(Date.now()));
      ctx.setMeta('last_integrity_check', JSON.stringify({ at: Date.now(), kind: 'full', result: r, stockMismatch: mismatch.length }));
      if (r !== 'ok' || mismatch.length) app.log.error({ r, mismatch }, 'integrity check found problems');
    }
    void lastCheck;
  }, 15 * 60_000);
  timer.unref();

  const shutdown = async () => {
    clearInterval(timer);
    try {
      await app.close();
    } finally {
      ctx.db.close();
      fs.rmSync(lockFile, { force: true });
      process.exit(0);
    }
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
  process.on('exit', () => {
    try {
      fs.rmSync(lockFile, { force: true });
    } catch {
      /* ignore */
    }
  });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
