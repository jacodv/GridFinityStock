import { v4 as uuid } from 'uuid';
import { db } from './db';
import type {
  Cabinet,
  Drawer,
  Box,
  Part,
  BoxContent,
} from './schema';

const now = () => Date.now();

// ─── Cabinets ────────────────────────────────────────────────────────
export async function listCabinets(): Promise<Cabinet[]> {
  return db.cabinets.orderBy('name').toArray();
}

export async function getCabinet(id: string) {
  return db.cabinets.get(id);
}

export async function createCabinet(
  data: Omit<Cabinet, 'id' | 'created_at' | 'updated_at'>,
): Promise<Cabinet> {
  const cab: Cabinet = { ...data, id: uuid(), created_at: now(), updated_at: now() };
  await db.cabinets.put(cab);
  return cab;
}

export async function updateCabinet(id: string, patch: Partial<Cabinet>) {
  await db.cabinets.update(id, { ...patch, updated_at: now() });
}

export async function deleteCabinet(id: string) {
  await db.transaction('rw', [db.cabinets, db.drawers, db.boxes, db.box_contents], async () => {
    const drawers = await db.drawers.where('cabinet_id').equals(id).toArray();
    for (const d of drawers) await deleteDrawer(d.id);
    await db.cabinets.delete(id);
  });
}

// ─── Drawers ─────────────────────────────────────────────────────────
export async function listDrawers(cabinet_id: string): Promise<Drawer[]> {
  const rows = await db.drawers.where('cabinet_id').equals(cabinet_id).toArray();
  return rows.sort(
    (a, b) =>
      (a.position_in_cabinet ?? 999) - (b.position_in_cabinet ?? 999) ||
      a.name.localeCompare(b.name),
  );
}

export async function getDrawer(id: string) {
  return db.drawers.get(id);
}

export async function createDrawer(
  data: Omit<Drawer, 'id' | 'created_at' | 'updated_at'>,
): Promise<Drawer> {
  const d: Drawer = { ...data, id: uuid(), created_at: now(), updated_at: now() };
  await db.drawers.put(d);
  return d;
}

export async function updateDrawer(id: string, patch: Partial<Drawer>) {
  await db.drawers.update(id, { ...patch, updated_at: now() });
}

export async function deleteDrawer(id: string) {
  await db.transaction('rw', [db.drawers, db.boxes, db.box_contents], async () => {
    const boxes = await db.boxes.where('drawer_id').equals(id).toArray();
    for (const b of boxes) await deleteBox(b.id);
    await db.drawers.delete(id);
  });
}

// ─── Boxes ───────────────────────────────────────────────────────────
export async function listBoxes(drawer_id: string): Promise<Box[]> {
  const rows = await db.boxes.where('drawer_id').equals(drawer_id).toArray();
  return rows.sort((a, b) => a.label.localeCompare(b.label));
}

export async function getBox(id: string) {
  return db.boxes.get(id);
}

export async function getBoxByQrToken(token: string) {
  return db.boxes.where('qr_token').equals(token).first();
}

export async function createBox(
  data: Omit<Box, 'id' | 'qr_token' | 'created_at' | 'updated_at'> &
    Partial<Pick<Box, 'qr_token'>>,
): Promise<Box> {
  const b: Box = {
    ...data,
    id: uuid(),
    qr_token: data.qr_token ?? uuid().slice(0, 8),
    created_at: now(),
    updated_at: now(),
  };
  await db.boxes.put(b);
  return b;
}

export async function updateBox(id: string, patch: Partial<Box>) {
  await db.boxes.update(id, { ...patch, updated_at: now() });
}

export async function deleteBox(id: string) {
  await db.transaction('rw', [db.boxes, db.box_contents], async () => {
    await db.box_contents.where('box_id').equals(id).delete();
    await db.boxes.delete(id);
  });
}

// ─── Parts ───────────────────────────────────────────────────────────
export async function listParts(): Promise<Part[]> {
  return db.parts.orderBy('name').toArray();
}

export async function getPart(id: string) {
  return db.parts.get(id);
}

export async function findPartByBarcode(barcode: string) {
  return db.parts.where('barcode').equals(barcode).first();
}

export async function searchParts(query: string): Promise<Part[]> {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const all = await db.parts.toArray();
  return all
    .filter((p) => {
      const haystack = [
        p.name,
        p.manufacturer,
        p.mpn,
        p.barcode,
        p.category,
        ...(p.tags ?? []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function createPart(
  data: Omit<Part, 'id' | 'created_at' | 'updated_at'>,
): Promise<Part> {
  const p: Part = { ...data, id: uuid(), created_at: now(), updated_at: now() };
  await db.parts.put(p);
  return p;
}

export async function updatePart(id: string, patch: Partial<Part>) {
  await db.parts.update(id, { ...patch, updated_at: now() });
}

export async function deletePart(id: string) {
  await db.transaction('rw', [db.parts, db.box_contents], async () => {
    await db.box_contents.where('part_id').equals(id).delete();
    await db.parts.delete(id);
  });
}

// ─── BoxContent ──────────────────────────────────────────────────────
export async function listBoxContents(box_id: string): Promise<BoxContent[]> {
  return db.box_contents.where('box_id').equals(box_id).toArray();
}

export async function listBoxesContainingPart(part_id: string): Promise<BoxContent[]> {
  return db.box_contents.where('part_id').equals(part_id).toArray();
}

export async function upsertBoxContent(
  data: Omit<BoxContent, 'id' | 'created_at' | 'updated_at' | 'last_counted_at'> & {
    last_counted_at?: number;
  },
): Promise<BoxContent> {
  const existing = await db.box_contents
    .where('[box_id+part_id]')
    .equals([data.box_id, data.part_id])
    .first();
  const t = now();
  if (existing) {
    const updated: BoxContent = {
      ...existing,
      quantity: data.quantity,
      unit: data.unit ?? existing.unit,
      notes: data.notes ?? existing.notes,
      last_counted_at: data.last_counted_at ?? t,
      updated_at: t,
    };
    await db.box_contents.put(updated);
    return updated;
  }
  const created: BoxContent = {
    ...data,
    id: uuid(),
    last_counted_at: data.last_counted_at ?? t,
    created_at: t,
    updated_at: t,
  };
  await db.box_contents.put(created);
  return created;
}

export async function deleteBoxContent(id: string) {
  await db.box_contents.delete(id);
}

// ─── Helpers ─────────────────────────────────────────────────────────
export async function getBoxLocationLabel(box: Box): Promise<string> {
  const drawer = await db.drawers.get(box.drawer_id);
  if (!drawer) return '(orphan)';
  const cab = await db.cabinets.get(drawer.cabinet_id);
  return [cab?.name ?? '?', drawer.name, box.grid_position].filter(Boolean).join(' › ');
}

export async function exportAllAsJson(): Promise<string> {
  const [cabinets, drawers, boxes, parts, box_contents] = await Promise.all([
    db.cabinets.toArray(),
    db.drawers.toArray(),
    db.boxes.toArray(),
    db.parts.toArray(),
    db.box_contents.toArray(),
  ]);
  return JSON.stringify(
    { schema_version: 1, exported_at: now(), cabinets, drawers, boxes, parts, box_contents },
    null,
    2,
  );
}

export async function importFromJson(json: string) {
  const data = JSON.parse(json);
  await db.transaction(
    'rw',
    [db.cabinets, db.drawers, db.boxes, db.parts, db.box_contents],
    async () => {
      if (data.cabinets) await db.cabinets.bulkPut(data.cabinets);
      if (data.drawers) await db.drawers.bulkPut(data.drawers);
      if (data.boxes) await db.boxes.bulkPut(data.boxes);
      if (data.parts) await db.parts.bulkPut(data.parts);
      if (data.box_contents) await db.box_contents.bulkPut(data.box_contents);
    },
  );
}
