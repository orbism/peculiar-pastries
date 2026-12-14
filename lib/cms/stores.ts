// Store directory logic shared by the API routes and scripts/import-stores.mts.
// Relative .ts imports so it also runs under Node's native TypeScript support.
import { parse } from 'csv-parse/sync';
import { storageGetJson, storagePutJson, storagePut } from './storage.ts';
import type { StoreLocation } from './types.ts';

export const STORES_KEY = 'content/stores.json';

type StoreFields = Omit<StoreLocation, 'id' | 'mapThumbUrl'>;

export async function getStoredStores(): Promise<StoreLocation[]> {
  return (await storageGetJson<StoreLocation[]>(STORES_KEY)) ?? [];
}

export async function saveStores(stores: StoreLocation[]) {
  await storagePutJson(STORES_KEY, stores);
}

// "81 W Ramapo Rd., Haverstraw, NY 10923" → street / city / state / zip
function splitAddress(full: string) {
  const parts = full.split(',').map((p) => p.trim()).filter(Boolean);
  const stateZip = parts.at(-1)?.match(/^([A-Za-z]{2})\s+(\d{5})/);
  if (!stateZip) return { address: full.trim(), city: '', state: 'NY', zip: '' };
  const rest = parts.slice(0, -1);
  const city = rest.length > 1 ? rest.pop()! : '';
  return {
    address: rest.join(', '),
    city: city.toLowerCase() === 'unknown' ? '' : city,
    state: stateZip[1].toUpperCase(),
    zip: stateZip[2],
  };
}

// Supports both CSV layouts:
//  - split columns: Dispensary Name, Street Address, City, State, ZIP, phone, Website, License #, Google Maps Link
//  - combined:      Store Name, Store Address ("street, city, ST zip"; one per line), Website Address
export function parseStoreCsv(text: string): StoreFields[] {
  const rows = parse(text, { columns: true, skip_empty_lines: true, trim: true, bom: true }) as Record<string, string>[];

  return rows.flatMap((row, i) => {
    const base = {
      name: row['Dispensary Name'] || row['Store Name'] || `Store ${i + 1}`,
      phone: row['phone'] || row['Phone'] || undefined,
      website: row['Website'] || row['Website Address'] || undefined,
      licenseNumber: row['License #'] || undefined,
      googleMapsLink: row['Google Maps Link'] || undefined,
    };

    if (row['Store Address'] !== undefined) {
      return row['Store Address']
        .split(/\r?\n/)
        .filter((a) => a.trim())
        .map((a) => ({ ...base, ...splitAddress(a) }));
    }

    return [{
      ...base,
      address: row['Street Address'] || '',
      city: row['City'] || '',
      state: row['State'] || 'NY',
      zip: row['ZIP'] || '',
    }];
  });
}

const norm = (s = '') => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const addrKey = (s: Pick<StoreLocation, 'address' | 'zip'>) => `addr:${norm(s.address)}|${s.zip}`;
const licKey = (s: Pick<StoreLocation, 'licenseNumber'>) =>
  s.licenseNumber ? `lic:${s.licenseNumber.trim().toUpperCase()}` : undefined;

// Match on license #, else street + zip. Matched stores keep id/thumb and any field the CSV leaves blank.
export function mergeStores(existing: StoreLocation[], incoming: StoreFields[], replaceAll = false) {
  const index = new Map<string, StoreLocation>();
  const register = (s: StoreLocation) => {
    index.set(addrKey(s), s);
    const lk = licKey(s);
    if (lk) index.set(lk, s);
  };
  existing.forEach(register);

  const touched = new Set<StoreLocation>();
  let added = 0;
  let updated = 0;

  for (const fields of incoming) {
    const lk = licKey(fields);
    const match = (lk && index.get(lk)) || index.get(addrKey(fields));
    const defined = Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined && v !== ''));

    if (match) {
      const moved = addrKey(match) !== addrKey(fields);
      Object.assign(match, defined);
      if (moved) delete match.mapThumbUrl;
      if (!touched.has(match) && existing.includes(match)) updated++;
      touched.add(match);
      register(match);
    } else {
      const store = { id: crypto.randomUUID(), ...fields } as StoreLocation;
      touched.add(store);
      register(store);
      added++;
    }
  }

  const stores = replaceAll ? [...touched] : [...existing, ...[...touched].filter((s) => !existing.includes(s))];
  return { stores, added, updated };
}

export async function geocode(text: string) {
  const res = await fetch(
    `https://api.geoapify.com/v1/geocode/search?text=${encodeURIComponent(text)}&filter=countrycode:us&apiKey=${process.env.GEOAPIFY_API}`
  );
  if (!res.ok) throw new Error(`Geocode request failed: ${res.status}`);
  const feature = (await res.json()).features?.[0];
  if (!feature) throw new Error(`No geocode result for: ${text}`);
  const { lat, lon, city, suburb } = feature.properties as { lat: number; lon: number; city?: string; suburb?: string };
  // NYC geocodes to city "New York"; use the borough instead (e.g. "Queens", "Brooklyn")
  const place = city === 'New York' && suburb ? suburb.replace(/^The /, '') : city ?? suburb;
  return { lat, lon, city: place };
}

export const storeAddressText = (s: StoreFields) =>
  [s.address, s.city, `${s.state} ${s.zip}`.trim()].filter(Boolean).join(', ');

// Geocode + render a static map, store it, return its URL.
export async function generateThumb(store: StoreLocation): Promise<string> {
  const { lat, lon } = await geocode(storeAddressText(store));
  const res = await fetch(`https://maps.geoapify.com/v1/staticmap?apiKey=${process.env.GEOAPIFY_API}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      style: 'positron-blue',
      width: 400,
      height: 240,
      center: { lon, lat },
      zoom: 15,
      markers: [{ lat, lon, type: 'awesome', color: '#7C2F1F', size: 'medium' }],
    }),
  });
  if (!res.ok) throw new Error(`Static map fetch failed: ${res.status} — ${await res.text()}`);
  return storagePut(`map-thumbs/${store.id}.png`, Buffer.from(await res.arrayBuffer()));
}
