import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  createDrawer,
  deleteDrawer,
  getCabinet,
  listDrawers,
} from '../db/repos';
import type { Cabinet, Drawer } from '../db/schema';

export default function CabinetDetail() {
  const { id = '' } = useParams();
  const [cab, setCab] = useState<Cabinet | undefined>();
  const [drawers, setDrawers] = useState<Drawer[]>([]);
  const [name, setName] = useState('');
  const [pos, setPos] = useState('');

  const refresh = async () => {
    setCab(await getCabinet(id));
    setDrawers(await listDrawers(id));
  };

  useEffect(() => {
    refresh();
  }, [id]);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await createDrawer({
      cabinet_id: id,
      name: name.trim(),
      position_in_cabinet: pos ? Number(pos) : undefined,
    });
    setName('');
    setPos('');
    refresh();
  };

  const remove = async (drawerId: string) => {
    if (!confirm('Delete this drawer and all its boxes/contents?')) return;
    await deleteDrawer(drawerId);
    refresh();
  };

  if (!cab) return <div className="text-sm text-slate-500">Loading…</div>;

  return (
    <div className="space-y-4">
      <div className="text-xs text-slate-500">
        <Link to="/cabinets" className="underline">
          Cabinets
        </Link>{' '}
        / <span>{cab.name}</span>
      </div>
      <h1 className="text-lg font-semibold text-slate-800">{cab.name}</h1>
      {cab.location && <div className="text-sm text-slate-500">{cab.location}</div>}

      <form className="card p-3 space-y-2" onSubmit={add}>
        <div className="font-medium text-sm text-slate-800">Add drawer</div>
        <div>
          <label className="label">Drawer name</label>
          <input
            className="input"
            placeholder="e.g. Drawer 2"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="label">Position (optional)</label>
          <input
            className="input"
            type="number"
            placeholder="ordering hint"
            value={pos}
            onChange={(e) => setPos(e.target.value)}
          />
        </div>
        <button className="btn-primary w-full">Add drawer</button>
      </form>

      {drawers.length === 0 ? (
        <div className="text-sm text-slate-500 px-1">No drawers yet.</div>
      ) : (
        <ul className="space-y-2">
          {drawers.map((d) => (
            <li key={d.id} className="card p-3 flex items-center gap-3">
              <Link to={`/drawers/${d.id}`} className="flex-1 min-w-0">
                <div className="font-medium text-slate-800 truncate">{d.name}</div>
                {d.position_in_cabinet != null && (
                  <div className="text-xs text-slate-500">Position {d.position_in_cabinet}</div>
                )}
              </Link>
              <button className="btn-secondary text-xs" onClick={() => remove(d.id)}>
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
