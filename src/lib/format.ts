import { GRIDFINITY_UNIT_MM } from '../db/schema';

export function formatDimensions(width_mm: number, depth_mm: number, height_mm?: number): string {
  const wU = width_mm / GRIDFINITY_UNIT_MM;
  const dU = depth_mm / GRIDFINITY_UNIT_MM;
  const isCleanU =
    Number.isInteger(wU) && Number.isInteger(dU) && wU > 0 && dU > 0;
  if (isCleanU) {
    return `${wU}×${dU}U` + (height_mm ? ` · ${height_mm}mm tall` : '');
  }
  return `${width_mm}×${depth_mm}mm` + (height_mm ? ` × ${height_mm}mm` : '');
}

export function formatRelative(timestamp: number): string {
  const diff = Date.now() - timestamp;
  const min = Math.floor(diff / 60000);
  if (min < 1) return 'just now';
  if (min < 60) return `${min} min ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} hr ago`;
  const d = Math.floor(hr / 24);
  if (d < 30) return `${d} day${d === 1 ? '' : 's'} ago`;
  return new Date(timestamp).toLocaleDateString();
}

export function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleString();
}
