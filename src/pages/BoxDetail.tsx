import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  createPart,
  deleteBoxContent,
  getBox,
  getBoxLocationLabel,
  getDrawer,
  getCabinet,
  listBoxContents,
  listParts,
  upsertBoxContent,
} from '../db/repos';
import type { Box, BoxContent, Cabinet, Drawer, Part } from '../db/schema';
import { formatDimensions, formatRelative } from '../lib/format';

export default function BoxDetail() {
  const { id = '' } = useParams();
  const [box, setBox] = useState<Box | undefined>();
  const [drawer, setDrawer] = useState<Drawer | undefined>();
  const [cab, setCab] = useState<Cabinet | undefined>();
  const [contents, setContents] = useState<BoxContent[]>([]);
  const [partIndex, setPartIndex] = useState<Record<string, Part>>({});
  const [location, setLocation] = useState('');

  const [partQuery, setPartQuery] = useState('');
  const [chosenPartId, setChosenPartId] = useState('');
  const [newPartName, setNewPartName] = useState('');
  const [qty, setQty] = useState('1');
  const [unitField, setUnitField] = useState('pcs');

  const refresh = async () => {
    const b = await getBox(id);
    setBox(b);
    if (b) {
      const d = await getDrawer(b.drawer_id);
      setDrawer(d);
      if (d) setCab(await getCabinet(d.cabinet_id));
      setLocation(await getBoxLocationLabel(b));
      const cs = await listBoxContents(b.id);
      setContents(cs);
      const allParts = await listParts();
      const idx: Record<string, Part> = {};
      allParts.forEach((p) => (idx[p.id] = p));
      setPartIndex(idx);
    }
  };

  useEffect(() => {
    refresh();
  }, [id]);

  const partList = Object.values(partIndex).sort((a, b) => a.name.localeCompare(b.name));
  const filtered = partQuery
    ? partList.filter((p) => p.name.toLowerCase().includes(partQuery.toLowerCase()))
    : partList;

  const addContent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!box) return;
    let part_id = chosenPartId;
    if (!part_id && newPartName.trim()) {
      const p = await createPart({ name: newPartName.trim() });
      part_id = p.id;
    }
    if (!part_id) return;
    await upsertBoxContent({
      box_id: box.id,
      part_id,
      quantity: Number(qty) || 0,
      unit: unitField || undefined,
    });
    setPartQuery('');
    setChosenPartId('');
    setNewPartName('');
    setQty('1');
    refresh();
  };

  const remove = async (cid: string) => {
    if (!confirm('Remove this part from the box?')) return;
    await deleteBoxContent(cid);
    refresh();
  };

  if (!box) return <div className="text-sm text-slate-500">Loading…</div>;

  return (
    <div className="space-y-4">
      <div className="text-xs text-slate-500">
        <Link to="/cabinets" className="underline">
          Cabinets
        </Link>
        {cab && (
          <>
            {' '}/{' '}
            <Link to={`/cabinets/${cab.id}`} className="underline">
              {cab.name}
            </Link>
          </>
        )}
        {drawer && (
          <>
            {' '}/{' '}
            <Link to={`/drawers/${drawer.id}`} className="underline">
              {drawer.name}
            </Link>
          </>
        )}{' '}
        / <span>{box.label}</span>
      </div>

      <div className="card p-4">
        <h1 className="text-lg font-semibold text-slate-800">{box.label}</h1>
        <div className="text-sm text-slate-600">{location}</div>
        <div className="text-xs text-slate-500 mt-1">
          {formatDimensions(box.width_mm, box.depth_mm, box.height_mm)} · QR:{' '}
          <span className="font-mono">{box.qr_token}</span>
        </div>
      </div>

      <form className="card p-3 space-y-2" onSubmit={addContent}>
        <div className="font-medium text-sm text-slate-800">Add / update part in box</div>
        <div>
          <label className="label">Existing part</label>
          <input
            className="input"
            placeholder="filter parts…"
            value={partQuery}
            onChange={(e) => setPartQuery(e.target.value)}
          />
          <select
            className="input mt-1"
            value={chosenPartId}
            onChange={(e) => setChosenPartId(e.target.value)}
          >
            <option value="">— select existing —</option>
            {filtered.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
                {p.mpn ? ` (${p.mpn})` : ''}
              </option>
            ))}
          </select>
        </div>
        <div className="text-xs text-slate-500">— or —</div>
        <div>
          <label className="label">Create new part</label>
          <input
            className="input"
            placeholder="part name"
            value={newPartName}
            onChange={(e) => setNewPartName(e.target.value)}
            disabled={!!chosenPartId}
          />
        </div>
        <div className="flex gap-2">
          <div className="flex-1">
            <label className="label">Quantity</label>
            <input
              className="input"
              type="number"
              step="any"
              min="0"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
            />
          </div>
          <div className="flex-1">
            <label className="label">Unit</label>
            <input
              className="input"
              value={unitField}
              onChange={(e) => setUnitField(e.target.value)}
              placeholder="pcs, g, m…"
            />
          </div>
        </div>
        <button className="btn-primary w-full">Save</button>
      </form>

      <div>
        <h2 className="text-sm font-semibold text-slate-700 mb-2">Contents</h2>
        {contents.length === 0 ? (
          <div className="text-sm text-slate-500 px-1">Box is empty.</div>
        ) : (
          <ul className="space-y-2">
            {contents.map((c) => {
              const p = partIndex[c.part_id];
              return (
                <li key={c.id} className="card p-3 flex items-center gap-3">
                  <Link to={`/parts/${c.part_id}`} className="flex-1 min-w-0">
                    <div className="font-medium text-slate-800 truncate">
                      {p?.name ?? '(deleted part)'}
                    </div>
                    <div className="text-xs text-slate-500">
                      {c.quantity}
                      {c.unit ? ` ${c.unit}` : ''} · last counted {formatRelative(c.last_counted_at)}
                    </div>
                  </Link>
                  <button className="btn-secondary text-xs" onClick={() => remove(c.id)}>
                    Remove
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
