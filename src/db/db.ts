import Dexie, { type Table } from 'dexie';
import type {
  Cabinet,
  Drawer,
  Box,
  Part,
  BoxContent,
} from './schema';

export class GridFinityDB extends Dexie {
  cabinets!: Table<Cabinet, string>;
  drawers!: Table<Drawer, string>;
  boxes!: Table<Box, string>;
  parts!: Table<Part, string>;
  box_contents!: Table<BoxContent, string>;

  constructor() {
    super('gridfinity_stock');
    this.version(1).stores({
      cabinets: 'id, name, updated_at',
      drawers: 'id, cabinet_id, name, updated_at',
      boxes: 'id, drawer_id, label, qr_token, updated_at',
      parts: 'id, name, barcode, mpn, category, *tags, updated_at',
      box_contents:
        'id, box_id, part_id, [box_id+part_id], last_counted_at, updated_at',
    });
  }
}

export const db = new GridFinityDB();
