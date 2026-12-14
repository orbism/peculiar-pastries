import { NextResponse } from 'next/server';
import { verifySession } from '@/lib/auth';
import { getStoredStores, saveStores, generateThumb } from '@/lib/cms/stores';

export async function POST(request: Request) {
  if (!(await verifySession())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (!process.env.GEOAPIFY_API) {
    return NextResponse.json({ error: 'GEOAPIFY_API env var not configured' }, { status: 500 });
  }

  const body = await request.json();
  const stores = await getStoredStores();

  // Single store
  if (body.storeId) {
    const store = stores.find((s) => s.id === body.storeId);
    if (!store) return NextResponse.json({ error: 'Store not found' }, { status: 404 });

    try {
      const url = await generateThumb(store);
      store.mapThumbUrl = url;
      await saveStores(stores);
      return NextResponse.json({ url, storeId: store.id });
    } catch (e) {
      return NextResponse.json({ error: e instanceof Error ? e.message : 'Failed' }, { status: 500 });
    }
  }

  // Batch
  if (body.all) {
    const force = body.force === true;
    const targets = force ? stores : stores.filter((s) => !s.mapThumbUrl);
    const skipped = stores.length - targets.length;
    let generated = 0;
    const errors: string[] = [];

    console.log(`[map-thumb] Batch: ${targets.length} to generate, ${skipped} already have thumbs`);

    for (const store of targets) {
      try {
        const url = await generateThumb(store);
        store.mapThumbUrl = url;
        generated++;
        console.log(`[map-thumb] ✓ ${generated}/${targets.length} — ${store.name}`);
      } catch (e) {
        const msg = e instanceof Error ? e.message : 'unknown';
        console.error(`[map-thumb] ✗ ${store.name}: ${msg}`);
        errors.push(`${store.name}: ${msg}`);
      }
    }

    console.log(`[map-thumb] Batch done — ${generated} generated, ${errors.length} errors. Saving stores.json...`);
    await saveStores(stores);
    console.log(`[map-thumb] stores.json saved.`);
    return NextResponse.json({ generated, skipped, errors });
  }

  return NextResponse.json({ error: 'Provide storeId or all:true' }, { status: 400 });
}
