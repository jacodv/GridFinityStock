import { useRef, useState } from 'react';
import { db } from '../db/db';
import { exportAllAsJson, importFromJson } from '../db/repos';
import { seedSampleData } from '../db/seed';

export default function Settings() {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const doExport = async () => {
    setBusy(true);
    try {
      const json = await exportAllAsJson();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `gridfinity-stock-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setMsg('Exported.');
    } finally {
      setBusy(false);
    }
  };

  const doImport = async (file: File) => {
    setBusy(true);
    try {
      const text = await file.text();
      await importFromJson(text);
      setMsg('Imported.');
    } catch (e) {
      setMsg(`Import failed: ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  const doSeed = async () => {
    setBusy(true);
    try {
      await seedSampleData();
      setMsg('Sample data seeded. Browse cabinets to see it.');
    } finally {
      setBusy(false);
    }
  };

  const doWipe = async () => {
    if (!confirm('Delete EVERYTHING in the local database?')) return;
    setBusy(true);
    try {
      await db.transaction(
        'rw',
        [db.cabinets, db.drawers, db.boxes, db.parts, db.box_contents],
        async () => {
          await db.cabinets.clear();
          await db.drawers.clear();
          await db.boxes.clear();
          await db.parts.clear();
          await db.box_contents.clear();
        },
      );
      setMsg('Database cleared.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-lg font-semibold text-slate-800">Settings</h1>

      <div className="card p-4 space-y-3">
        <div>
          <div className="font-medium text-sm text-slate-800">Backup / restore</div>
          <div className="text-xs text-slate-500">
            All data lives in your browser's IndexedDB. Export to JSON to back up or move
            between devices.
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="btn-secondary" disabled={busy} onClick={doExport}>
            Export JSON
          </button>
          <button className="btn-secondary" disabled={busy} onClick={() => fileRef.current?.click()}>
            Import JSON
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) doImport(f);
              e.target.value = '';
            }}
          />
        </div>
      </div>

      <div className="card p-4 space-y-3">
        <div>
          <div className="font-medium text-sm text-slate-800">Sample data</div>
          <div className="text-xs text-slate-500">
            Seed a couple of cabinets, drawers, boxes and parts so you can try the app.
          </div>
        </div>
        <button className="btn-primary" disabled={busy} onClick={doSeed}>
          Seed sample data
        </button>
      </div>

      <div className="card p-4 space-y-3 border-red-200">
        <div>
          <div className="font-medium text-sm text-red-700">Danger zone</div>
          <div className="text-xs text-slate-500">Erase all local data. Cannot be undone.</div>
        </div>
        <button className="btn-danger" disabled={busy} onClick={doWipe}>
          Wipe database
        </button>
      </div>

      {msg && <div className="text-sm text-slate-600">{msg}</div>}
    </div>
  );
}
