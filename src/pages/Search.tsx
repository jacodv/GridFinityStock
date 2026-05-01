import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { db } from '../db/db';
import { searchParts } from '../db/repos';
import { seedSampleData } from '../db/seed';
import type { Part } from '../db/schema';

export default function Search() {
  const [q, setQ] = useState('');
  const [results, setResults] = useState<Part[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [totalParts, setTotalParts] = useState<number | null>(null);
  const [seeding, setSeeding] = useState(false);

  const refreshTotal = async () => setTotalParts(await db.parts.count());

  useEffect(() => {
    refreshTotal();
  }, []);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      const r = await searchParts(q);
      if (cancelled) return;
      setResults(r);
      const cs: Record<string, number> = {};
      for (const p of r) {
        cs[p.id] = await db.box_contents.where('part_id').equals(p.id).count();
      }
      if (!cancelled) setCounts(cs);
    };
    const t = setTimeout(run, 120);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [q]);

  const seed = async () => {
    setSeeding(true);
    try {
      await seedSampleData();
      await refreshTotal();
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <input
          autoFocus
          className="input text-base"
          placeholder="Search parts (name, MPN, barcode, tag)…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      {totalParts === 0 && !q && (
        <div className="card p-4 space-y-3 border-brand-200">
          <div>
            <div className="font-medium text-slate-800">Welcome 👋</div>
            <div className="text-sm text-slate-600 mt-1">
              Your database is empty. Seed a workshop cabinet with two drawers, four boxes
              and six parts to try every flow — or jump straight to{' '}
              <Link to="/cabinets" className="text-brand-600 underline">
                Browse
              </Link>{' '}
              to add your own.
            </div>
          </div>
          <div className="flex gap-2 flex-wrap">
            <button className="btn-primary" disabled={seeding} onClick={seed}>
              {seeding ? 'Seeding…' : 'Seed sample data'}
            </button>
            <Link to="/cabinets" className="btn-secondary">
              Add my own
            </Link>
          </div>
        </div>
      )}

      {totalParts !== 0 && !q && (
        <div className="card p-4 text-sm text-slate-600">
          <div className="font-medium text-slate-800 mb-1">Tips</div>
          Search a part to see which boxes it lives in. Tap{' '}
          <Link to="/cabinets" className="text-brand-600 underline">
            Browse
          </Link>{' '}
          to manage cabinets, drawers and boxes.
        </div>
      )}

      {q && results.length === 0 && (
        <div className="text-sm text-slate-500 px-1">No parts match “{q}”.</div>
      )}

      <ul className="space-y-2">
        {results.map((p) => (
          <li key={p.id}>
            <Link
              to={`/parts/${p.id}`}
              className="card p-3 flex items-start gap-3 hover:bg-slate-50"
            >
              <div className="flex-1 min-w-0">
                <div className="font-medium text-slate-800 truncate">{p.name}</div>
                <div className="text-xs text-slate-500 truncate">
                  {[p.manufacturer, p.mpn, p.barcode].filter(Boolean).join(' · ') ||
                    'No identifiers'}
                </div>
                {p.tags?.length ? (
                  <div className="mt-1 flex flex-wrap gap-1">
                    {p.tags.map((t) => (
                      <span key={t} className="pill">
                        {t}
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>
              <span className="pill">
                {counts[p.id] ?? 0} box{(counts[p.id] ?? 0) === 1 ? '' : 'es'}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
