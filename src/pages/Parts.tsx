import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { createPart, deletePart, listParts } from '../db/repos';
import type { Part } from '../db/schema';

export default function Parts() {
  const [items, setItems] = useState<Part[]>([]);
  const [name, setName] = useState('');
  const [mpn, setMpn] = useState('');
  const [tags, setTags] = useState('');

  const refresh = async () => setItems(await listParts());

  useEffect(() => {
    refresh();
  }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await createPart({
      name: name.trim(),
      mpn: mpn.trim() || undefined,
      tags: tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    });
    setName('');
    setMpn('');
    setTags('');
    refresh();
  };

  const remove = async (id: string) => {
    if (!confirm('Delete this part and remove it from all boxes?')) return;
    await deletePart(id);
    refresh();
  };

  return (
    <div className="space-y-4">
      <h1 className="text-lg font-semibold text-slate-800">Parts catalogue</h1>

      <form className="card p-3 space-y-2" onSubmit={add}>
        <div>
          <label className="label">Name</label>
          <input
            className="input"
            placeholder="e.g. M3 × 12 socket-head screw"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>
        <div className="flex gap-2">
          <div className="flex-1">
            <label className="label">MPN</label>
            <input
              className="input"
              value={mpn}
              onChange={(e) => setMpn(e.target.value)}
            />
          </div>
          <div className="flex-1">
            <label className="label">Tags (comma)</label>
            <input
              className="input"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="metric, m3, screw"
            />
          </div>
        </div>
        <button className="btn-primary w-full">Add part</button>
      </form>

      {items.length === 0 ? (
        <div className="text-sm text-slate-500 px-1">No parts yet.</div>
      ) : (
        <ul className="space-y-2">
          {items.map((p) => (
            <li key={p.id} className="card p-3 flex items-center gap-3">
              <Link to={`/parts/${p.id}`} className="flex-1 min-w-0">
                <div className="font-medium text-slate-800 truncate">{p.name}</div>
                <div className="text-xs text-slate-500 truncate">
                  {[p.mpn, p.barcode, ...(p.tags ?? [])].filter(Boolean).join(' · ')}
                </div>
              </Link>
              <button className="btn-secondary text-xs" onClick={() => remove(p.id)}>
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
