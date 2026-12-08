const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

function loadEnv() {
  const envPath = path.resolve(__dirname, '..', '.env');
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, 'utf-8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = val;
  }
}

async function main() {
  loadEnv();
  const dbUrl = process.env.DATABASE_URL || 'postgresql://postgres:postgres@127.0.0.1:5432/lemon_code_db';
  const parsed = new URL(dbUrl);
  const targetDb = parsed.pathname.replace(/^\//, '') || 'lemon_code_db';

  const adminUrl = new URL(dbUrl);
  adminUrl.pathname = '/postgres';

  const adminClient = new Client({ connectionString: adminUrl.toString() });
  try {
    await adminClient.connect();
    const existsRes = await adminClient.query('SELECT 1 FROM pg_database WHERE datname = $1', [targetDb]);
    if (existsRes.rowCount === 0) {
      if (!/^[a-zA-Z0-9_]+$/.test(targetDb)) {
        throw new Error(`Unsafe database name: ${targetDb}`);
      }
      await adminClient.query(`CREATE DATABASE "${targetDb}"`);
      console.log(`Created database "${targetDb}".`);
    } else {
      console.log(`Database "${targetDb}" already exists.`);
    }
  } finally {
    await adminClient.end().catch(() => {});
  }

  const sqlPath = path.resolve(__dirname, '..', 'db', 'init.sql');
  const ddl = fs.readFileSync(sqlPath, 'utf-8');
  const appClient = new Client({ connectionString: dbUrl });
  try {
    await appClient.connect();
    await appClient.query(ddl);
    console.log(`Applied schema from ${sqlPath} to "${targetDb}".`);
  } finally {
    await appClient.end().catch(() => {});
  }
}

main().catch((err) => {
  console.error('Failed to initialize PostgreSQL database:', err.message);
  process.exit(1);
});
