import { NextResponse } from 'next/server';
import { storagePutFile } from '@/lib/cms/storage';
import { verifySession } from '@/lib/auth';
import { getStoredStores, saveStores, parseStoreCsv, mergeStores } from '@/lib/cms/stores';

export async function GET() {
  const stores = await getStoredStores();
  return NextResponse.json(stores);
}

export async function POST(request: Request) {
  if (!(await verifySession())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const formData = await request.formData();
  const file = formData.get('file') as File;
  const replaceAll = formData.get('replaceAll') === 'true';

  if (!file || !file.name.endsWith('.csv')) {
    return NextResponse.json({ error: 'CSV file required' }, { status: 400 });
  }

  const text = await file.text();

  try {
    const { stores, added, updated } = mergeStores(await getStoredStores(), parseStoreCsv(text), replaceAll);
    await saveStores(stores);

    // Archive original CSV
    await storagePutFile(
      `uploads/csv/stores-${Date.now()}.csv`,
      new File([text], file.name, { type: 'text/csv' })
    );

    return NextResponse.json({ success: true, added, updated, count: stores.length });
  } catch (e) {
    console.error('CSV parse error:', e);
    return NextResponse.json({ error: 'Failed to parse CSV' }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  if (!(await verifySession())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const singleId = searchParams.get('id');

  let idsToDelete: string[];

  if (singleId) {
    idsToDelete = [singleId];
  } else {
    try {
      const body = await request.json();
      idsToDelete = body.ids ?? [];
    } catch {
      return NextResponse.json({ error: 'ID or ids required' }, { status: 400 });
    }
  }

  if (idsToDelete.length === 0) {
    return NextResponse.json({ error: 'No IDs provided' }, { status: 400 });
  }

  const idSet = new Set(idsToDelete);
  const stores = await getStoredStores();
  const filtered = stores.filter((s) => !idSet.has(s.id));
  await saveStores(filtered);

  return NextResponse.json({ success: true, removed: stores.length - filtered.length });
}
