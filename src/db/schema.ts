// Domain types — mirrored 1:1 in Dexie tables.
export interface Cabinet {
  id: string;
  name: string;
  description?: string;
  location?: string;
  created_at: number;
  updated_at: number;
}

export interface Drawer {
  id: string;
  cabinet_id: string;
  name: string;
  position_in_cabinet?: number;
  inner_width_mm?: number;
  inner_depth_mm?: number;
  notes?: string;
  created_at: number;
  updated_at: number;
}

export interface Box {
  id: string;
  drawer_id: string;
  label: string;
  width_mm: number;
  depth_mm: number;
  height_mm?: number;
  grid_position?: string; // e.g. "B3" or "row,col"
  qr_token: string;
  notes?: string;
  created_at: number;
  updated_at: number;
}

export interface Part {
  id: string;
  name: string;
  manufacturer?: string;
  mpn?: string;
  barcode?: string;
  category?: string;
  tags?: string[];
  datasheet_url?: string;
  notes?: string;
  created_at: number;
  updated_at: number;
}

export interface BoxContent {
  id: string;
  box_id: string;
  part_id: string;
  quantity: number;
  unit?: string;
  notes?: string;
  last_counted_at: number;
  created_at: number;
  updated_at: number;
}

export const GRIDFINITY_UNIT_MM = 42; // 1U = 42mm
