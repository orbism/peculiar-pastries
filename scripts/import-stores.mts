// Import a store CSV straight into CMS storage (live Vercel Blob unless CMS_STORAGE=local).
// Usage: npm run import-stores -- <file.csv> [--dry-run] [--replace] [--no-thumbs]
import { readFile, writeFile, mkdir } from 'fs/promises';
import path from 'path';
import { storagePutFile, isLocalStorage } from '../lib/cms/storage.ts';
import {
  getStoredStores, saveStores, parseStoreCsv, mergeStores, geocode, generateThumb, storeAddressText,
} from '../lib/cms/stores.ts';

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith('--'));
const dryRun = args.includes('--dry-run');
const replaceAll = args.includes('--replace');
const thumbs = !args.includes('--no-thumbs');

if (!file) {
  console.error('Usage: npm run import-stores -- <file.csv> [--dry-run] [--replace] [--no-thumbs]');
  process.exit(1);
}
if (!isLocalStorage() && !process.env.BLOB_READ_WRITE_TOKEN) {
  console.error('BLOB_READ_WRITE_TOKEN not set (or set CMS_STORAGE=local).');
  process.exit(1);
}
const geo = Boolean(process.env.GEOAPIFY_API);
if (!geo) console.warn('GEOAPIFY_API not set: skipping city fill + map thumbs.');

console.log(`Target: ${isLocalStorage() ? 'LOCAL .cms-data' : 'LIVE Vercel Blob'}${dryRun ? ' (dry run)' : ''}`);

const text = await readFile(file, 'utf-8');
const existing = await getStoredStores();
const before = new Map(existing.map((s) => [s.id, JSON.stringify(s)]));

// Back up current list before touching anything
const ts = Date.now();
const backupDir = path.join(process.cwd(), '.cms-backups');
await mkdir(backupDir, { recursive: true });
const backupPath = path.join(backupDir, `stores-${ts}.json`);
await writeFile(backupPath, JSON.stringify(existing, null, 2));
console.log(`Backup: ${backupPath} (${existing.length} stores)`);

const { stores, added, updated } = mergeStores(existing, parseStoreCsv(text), replaceAll);

if (geo) {
  for (const s of stores.filter((s) => !s.city)) {
    try {
      s.city = (await geocode(storeAddressText(s))).city ?? '';
      console.log(`  city: ${s.name} → ${s.city || '(none found)'}`);
    } catch (e) {
      console.warn(`  city: ${s.name} ✗ ${(e as Error).message}`);
    }
  }
}

for (const s of stores) {
  const tag = !before.has(s.id) ? '+' : before.get(s.id) !== JSON.stringify(s) ? '~' : ' ';
  if (tag !== ' ') console.log(`${tag} ${s.name} | ${storeAddressText(s)}${s.website ? ` | ${s.website}` : ''}`);
}
console.log(`\nAdded ${added}, updated ${updated}, removed ${existing.length + added - stores.length}, total ${stores.length}`);

if (dryRun) process.exit(0);

await saveStores(stores);
await storagePutFile(`uploads/csv/stores-${ts}.csv`, new File([text], path.basename(file), { type: 'text/csv' }));
console.log('Saved stores.json + archived CSV.');

const missing = stores.filter((s) => !s.mapThumbUrl);
if (thumbs && geo && missing.length) {
  console.log(`\nGenerating ${missing.length} map thumbs…`);
  let done = 0;
  for (const s of missing) {
    try {
      s.mapThumbUrl = await generateThumb(s);
      console.log(`  ✓ ${++done}/${missing.length} ${s.name}`);
    } catch (e) {
      console.warn(`  ✗ ${s.name}: ${(e as Error).message}`);
    }
  }
  await saveStores(stores);
  console.log(`Thumbs: ${done} generated, ${missing.length - done} failed. Saved.`);
}
