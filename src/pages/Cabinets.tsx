import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  createCabinet,
  deleteCabinet,
  listCabinets,
} from '../db/repos';
import type { Cabinet } from '../db/schema';

export default function Cabinets() {
  const [items, setItems] = useState<Cabinet[]>([]);
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');

  const refresh = async () => setItems(await listCabinets());

  useEffect(() => {
    refresh();
  }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await createCabinet({ name: name.trim(), location: location.trim() || undefined });
    setName('');
    setLocation('');
    refresh();
  };

  const remove = async (id: string) => {
    if (!confirm('Delete this cabinet and all its drawers/boxes/contents?')) return;
    await deleteCabinet(id);
    refresh();
  };

  return (
    <div className="space-y-4">
      <h1 className="text-lg font-semibold text-slate-800">Cabinets</h1>

      <form className="card p-3 space-y-2" onSubmit={add}>
        <div>
          <label className="label">Cabinet name</label>
          <input
            className="input"
            placeholder="e.g. Workshop bench"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="label">Location (optional)</label>
          <input
            className="input"
            placeholder="e.g. Garage"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          />
        </div>
        <button className="btn-primary w-full">Add cabinet</button>
      </form>

      {items.length === 0 ? (
        <div className="text-sm text-slate-500 px-1">No cabinets yet.</div>
      ) : (
        <ul className="space-y-2">
          {items.map((c) => (
            <li key={c.id} className="card p-3 flex items-center gap-3">
              <Link to={`/cabinets/${c.id}`} className="flex-1 min-w-0">
                <div className="font-medium text-slate-800 truncate">{c.name}</div>
                {c.location && (
                  <div className="text-xs text-slate-500 truncate">{c.location}</div>
                )}
              </Link>
              <button className="btn-secondary text-xs" onClick={() => remove(c.id)}>
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
