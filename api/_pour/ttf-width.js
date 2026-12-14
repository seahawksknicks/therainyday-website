// Minimal TrueType advance-width reader (glyf fonts, cmap format 4), so the share card can size the place
// name to the width it has. Returns null if the font is not a format this reader understands, and the caller
// then falls back to an estimate.

export function makeMeasurer(buf) {
  try {
    const dv = new DataView(buf);
    const numTables = dv.getUint16(4);
    const tables = {};
    for (let i = 0; i < numTables; i++) {
      const o = 12 + i * 16;
      const tag = String.fromCharCode(dv.getUint8(o), dv.getUint8(o + 1), dv.getUint8(o + 2), dv.getUint8(o + 3));
      tables[tag] = dv.getUint32(o + 8);
    }
    if (tables.head === undefined || tables.hhea === undefined || tables.hmtx === undefined || tables.cmap === undefined) return null;
    const upm = dv.getUint16(tables.head + 18);
    const numH = dv.getUint16(tables.hhea + 34);
    const cmapOff = tables.cmap;
    const n = dv.getUint16(cmapOff + 2);
    let sub = null;
    for (let i = 0; i < n; i++) {
      const p = cmapOff + 4 + i * 8;
      const plat = dv.getUint16(p), enc = dv.getUint16(p + 2), off = cmapOff + dv.getUint32(p + 4);
      if (dv.getUint16(off) === 4 && (plat === 3 || plat === 0)) sub = off;
    }
    if (sub === null || !upm || !numH) return null;
    const segX2 = dv.getUint16(sub + 6), seg = segX2 / 2;
    const endO = sub + 14, startO = endO + segX2 + 2, deltaO = startO + segX2, rangeO = deltaO + segX2;
    const glyph = (c) => {
      for (let i = 0; i < seg; i++) {
        const end = dv.getUint16(endO + i * 2);
        if (c <= end) {
          const start = dv.getUint16(startO + i * 2);
          if (c < start) return 0;
          const delta = dv.getInt16(deltaO + i * 2);
          const ro = dv.getUint16(rangeO + i * 2);
          if (ro === 0) return (c + delta) & 0xffff;
          const gi = dv.getUint16(rangeO + i * 2 + ro + (c - start) * 2);
          return gi === 0 ? 0 : (gi + delta) & 0xffff;
        }
      }
      return 0;
    };
    const adv = (g) => dv.getUint16(tables.hmtx + Math.min(g, numH - 1) * 4);
    return (text, size) => {
      let w = 0;
      for (const ch of text) w += adv(glyph(ch.codePointAt(0)));
      return (w / upm) * size;
    };
  } catch (e) {
    return null;
  }
}
