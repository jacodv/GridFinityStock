import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  createBox,
  deleteBox,
  getCabinet,
  getDrawer,
  listBoxes,
} from '../db/repos';
import { GRIDFINITY_UNIT_MM } from '../db/schema';
import type { Box, Cabinet, Drawer } from '../db/schema';
import { formatDimensions } from '../lib/format';

export default function DrawerDetail() {
  const { id = '' } = useParams();
  const [drawer, setDrawer] = useState<Drawer | undefined>();
  const [cab, setCab] = useState<Cabinet | undefined>();
  const [boxes, setBoxes] = useState<Box[]>([]);

  const [label, setLabel] = useState('');
  const [width, setWidth] = useState('1');
  const [depth, setDepth] = useState('1');
  const [height, setHeight] = useState('');
  const [unit, setUnit] = useState<'U' | 'mm'>('U');
  const [pos, setPos] = useState('');

  const refresh = async () => {
    const d = await getDrawer(id);
    setDrawer(d);
    if (d) setCab(await getCabinet(d.cabinet_id));
    setBoxes(await listBoxes(id));
  };

  useEffect(() => {
    refresh();
  }, [id]);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim()) return;
    const w = Number(width);
    const dp = Number(depth);
    const h = height ? Number(height) : undefined;
    const width_mm = unit === 'U' ? w * GRIDFINITY_UNIT_MM : w;
    const depth_mm = unit === 'U' ? dp * GRIDFINITY_UNIT_MM : dp;
    await createBox({
      drawer_id: id,
      label: label.trim(),
      width_mm,
      depth_mm,
      height_mm: h,
      grid_position: pos.trim() || undefined,
    });
    setLabel('');
    setPos('');
    refresh();
  };

  const remove = async (boxId: string) => {
    if (!confirm('Delete this box and all its contents?')) return;
    await deleteBox(boxId);
    refresh();
  };

  if (!drawer) return <div className="text-sm text-slate-500">Loading…</div>;

  return (
    <div className="space-y-4">
      <div className="text-xs text-slate-500">
        <Link to="/cabinets" className="underline">
          Cabinets
        </Link>{' '}
        /{' '}
        {cab && (
          <Link to={`/cabinets/${cab.id}`} className="underline">
            {cab.name}
          </Link>
        )}{' '}
        / <span>{drawer.name}</span>
      </div>
      <h1 className="text-lg font-semibold text-slate-800">{drawer.name}</h1>

      <form className="card p-3 space-y-2" onSubmit={add}>
        <div className="font-medium text-sm text-slate-800">Add box</div>
        <div>
          <label className="label">Label</label>
          <input
            className="input"
            placeholder="e.g. Resistors 10kΩ"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            required
          />
        </div>
        <div className="flex gap-2 items-end">
          <div className="flex-1">
            <label className="label">Width</label>
            <input
              className="input"
              type="number"
              step="any"
              min="0"
              value={width}
              onChange={(e) => setWidth(e.target.value)}
              required
            />
          </div>
          <div className="flex-1">
            <label className="label">Depth</label>
            <input
              className="input"
              type="number"
              step="any"
              min="0"
              value={depth}
              onChange={(e) => setDepth(e.target.value)}
              required
            />
          </div>
          <div className="flex-1">
            <label className="label">Unit</label>
            <select
              className="input"
              value={unit}
              onChange={(e) => setUnit(e.target.value as 'U' | 'mm')}
            >
              <option value="U">U (42mm)</option>
              <option value="mm">mm</option>
            </select>
          </div>
        </div>
        <div className="flex gap-2">
          <div className="flex-1">
            <label className="label">Height (mm, optional)</label>
            <input
              className="input"
              type="number"
              step="any"
              min="0"
              value={height}
              onChange={(e) => setHeight(e.target.value)}
            />
          </div>
          <div className="flex-1">
            <label className="label">Grid position (optional)</label>
            <input
              className="input"
              placeholder="e.g. B3"
              value={pos}
              onChange={(e) => setPos(e.target.value)}
            />
          </div>
        </div>
        <button className="btn-primary w-full">Add box</button>
      </form>

      {boxes.length === 0 ? (
        <div className="text-sm text-slate-500 px-1">No boxes yet.</div>
      ) : (
        <ul className="space-y-2">
          {boxes.map((b) => (
            <li key={b.id} className="card p-3 flex items-center gap-3">
              <Link to={`/boxes/${b.id}`} className="flex-1 min-w-0">
                <div className="font-medium text-slate-800 truncate">{b.label}</div>
                <div className="text-xs text-slate-500 truncate">
                  {formatDimensions(b.width_mm, b.depth_mm, b.height_mm)}
                  {b.grid_position ? ` · ${b.grid_position}` : ''}
                </div>
              </Link>
              <button className="btn-secondary text-xs" onClick={() => remove(b.id)}>
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
