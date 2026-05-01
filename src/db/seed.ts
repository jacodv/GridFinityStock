import {
  createBox,
  createCabinet,
  createDrawer,
  createPart,
  upsertBoxContent,
} from './repos';

export async function seedSampleData() {
  const cab = await createCabinet({
    name: 'Workshop bench',
    location: 'Garage',
    description: 'Main electronics & fasteners cabinet',
  });

  const d1 = await createDrawer({
    cabinet_id: cab.id,
    name: 'Drawer 1 — Fasteners',
    position_in_cabinet: 1,
  });
  const d2 = await createDrawer({
    cabinet_id: cab.id,
    name: 'Drawer 2 — Electronics',
    position_in_cabinet: 2,
  });

  const m3box = await createBox({
    drawer_id: d1.id,
    label: 'M3 screws',
    width_mm: 84,
    depth_mm: 42,
    height_mm: 30,
    grid_position: 'A1',
  });
  const m4box = await createBox({
    drawer_id: d1.id,
    label: 'M4 screws',
    width_mm: 84,
    depth_mm: 42,
    height_mm: 30,
    grid_position: 'A2',
  });
  const resistorBox = await createBox({
    drawer_id: d2.id,
    label: 'Resistors 1/4W',
    width_mm: 126,
    depth_mm: 42,
    height_mm: 30,
    grid_position: 'B1',
  });
  const capBox = await createBox({
    drawer_id: d2.id,
    label: 'Caps electrolytic',
    width_mm: 84,
    depth_mm: 84,
    height_mm: 30,
    grid_position: 'B2',
  });

  const m3_12 = await createPart({
    name: 'M3 × 12 socket-head screw',
    mpn: 'M3-12-SHCS',
    tags: ['metric', 'm3', 'screw', 'fastener'],
  });
  const m3_16 = await createPart({
    name: 'M3 × 16 socket-head screw',
    mpn: 'M3-16-SHCS',
    tags: ['metric', 'm3', 'screw', 'fastener'],
  });
  const m4_20 = await createPart({
    name: 'M4 × 20 socket-head screw',
    mpn: 'M4-20-SHCS',
    tags: ['metric', 'm4', 'screw', 'fastener'],
  });
  const r10k = await createPart({
    name: 'Resistor 10kΩ 1/4W',
    mpn: 'CFR-25JB-52-10K',
    barcode: '4029700172025',
    tags: ['resistor', 'through-hole', '10k'],
  });
  const r1k = await createPart({
    name: 'Resistor 1kΩ 1/4W',
    mpn: 'CFR-25JB-52-1K',
    tags: ['resistor', 'through-hole', '1k'],
  });
  const cap100uf = await createPart({
    name: 'Capacitor 100µF 25V electrolytic',
    tags: ['capacitor', 'electrolytic', '100uf'],
  });

  await upsertBoxContent({ box_id: m3box.id, part_id: m3_12.id, quantity: 200, unit: 'pcs' });
  await upsertBoxContent({ box_id: m3box.id, part_id: m3_16.id, quantity: 75, unit: 'pcs' });
  await upsertBoxContent({ box_id: m4box.id, part_id: m4_20.id, quantity: 50, unit: 'pcs' });
  await upsertBoxContent({ box_id: resistorBox.id, part_id: r10k.id, quantity: 120, unit: 'pcs' });
  await upsertBoxContent({ box_id: resistorBox.id, part_id: r1k.id, quantity: 90, unit: 'pcs' });
  await upsertBoxContent({ box_id: capBox.id, part_id: cap100uf.id, quantity: 40, unit: 'pcs' });
}
