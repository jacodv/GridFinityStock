import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  getPart,
  getBox,
  getBoxLocationLabel,
  listBoxesContainingPart,
} from '../db/repos';
import type { Box, BoxContent, Part } from '../db/schema';
import { formatRelative } from '../lib/format';

interface Row {
  content: BoxContent;
  box: Box;
  location: string;
}

export default function PartDetail() {
  const { id = '' } = useParams();
  const [part, setPart] = useState<Part | undefined>();
  const [rows, setRows] = useState<Row[]>([]);

  useEffect(() => {
    (async () => {
      setPart(await getPart(id));
      const cs = await listBoxesContainingPart(id);
      const built: Row[] = [];
      for (const c of cs) {
        const b = await getBox(c.box_id);
        if (!b) continue;
        const loc = await getBoxLocationLabel(b);
        built.push({ content: c, box: b, location: loc });
      }
      built.sort((a, b) => a.location.localeCompare(b.location));
      setRows(built);
    })();
  }, [id]);

  if (!part) return <div className="text-sm text-slate-500">Loading…</div>;

  return (
    <div className="space-y-4">
      <div className="text-xs text-slate-500">
        <Link to="/parts" className="underline">
          Parts
        </Link>{' '}
        / <span>{part.name}</span>
      </div>

      <div className="card p-4">
        <h1 className="text-lg font-semibold text-slate-800">{part.name}</h1>
        <div className="text-xs text-slate-500 mt-1">
          {[part.manufacturer, part.mpn, part.barcode].filter(Boolean).join(' · ') ||
            'No identifiers'}
        </div>
        {part.tags?.length ? (
          <div className="mt-2 flex flex-wrap gap-1">
            {part.tags.map((t) => (
              <span key={t} className="pill">
                {t}
              </span>
            ))}
          </div>
        ) : null}
      </div>

      <div>
        <h2 className="text-sm font-semibold text-slate-700 mb-2">
          In {rows.length} box{rows.length === 1 ? '' : 'es'}
        </h2>
        {rows.length === 0 ? (
          <div className="text-sm text-slate-500 px-1">
            This part isn't stocked in any box yet.
          </div>
        ) : (
          <ul className="space-y-2">
            {rows.map(({ content, box, location }) => (
              <li key={content.id}>
                <Link to={`/boxes/${box.id}`} className="card p-3 block hover:bg-slate-50">
                  <div className="font-medium text-slate-800">{box.label}</div>
                  <div className="text-xs text-slate-500">{location}</div>
                  <div className="text-sm text-slate-700 mt-1">
                    <span className="font-semibold">{content.quantity}</span>
                    {content.unit ? ` ${content.unit}` : ''} ·{' '}
                    <span className="text-slate-500">
                      last counted {formatRelative(content.last_counted_at)}
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
