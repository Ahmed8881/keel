'use strict';
// Horizontal (grouped) bar chart as a standalone SVG string. No dependencies, so README
// charts are regenerated from benchmark data with plain `node`.

const COLORS = ['#8b949e', '#2da44e', '#2f81f7', '#bf8700'];
const WIDTH = 760;
const LABEL_W = 170;
const VALUE_W = 90;
const BAR_H = 16;
const GAP = 6;
const ROW_GAP = 14;

function escapeXml(s) {
  return String(s).replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]));
}

function barChart({ title, subtitle = '', series, rows, colors = COLORS, format = (v) => v.toLocaleString('en-US') }) {
  if (!rows.length) throw new Error('barChart needs at least one row');
  const max = Math.max(...rows.flatMap((r) => r.values), 0) || 1;
  const plotW = WIDTH - LABEL_W - VALUE_W - 20;
  const rowH = series.length * (BAR_H + GAP) - GAP + ROW_GAP;
  const top = 78;
  const height = top + rows.length * rowH + 10;

  const legend = series.map((name, i) => {
    const x = LABEL_W + i * 190;
    return `<rect x="${x}" y="50" width="12" height="12" rx="2" fill="${colors[i % colors.length]}"/>`
      + `<text x="${x + 18}" y="60" class="small">${escapeXml(name)}</text>`;
  });

  const bars = rows.map((row, r) => {
    const y0 = top + r * rowH;
    const groupMid = y0 + (series.length * (BAR_H + GAP) - GAP) / 2;
    const parts = [`<text x="${LABEL_W - 10}" y="${groupMid + 4}" text-anchor="end">${escapeXml(row.label)}</text>`];
    row.values.forEach((v, i) => {
      const y = y0 + i * (BAR_H + GAP);
      const w = v > 0 ? Math.max(2, Math.round((v / max) * plotW)) : 0;
      parts.push(`<rect x="${LABEL_W}" y="${y}" width="${w}" height="${BAR_H}" rx="3" fill="${colors[i % colors.length]}"><title>${escapeXml(`${series[i]}: ${format(v)}`)}</title></rect>`);
      parts.push(`<text x="${LABEL_W + w + 6}" y="${y + BAR_H - 4}" class="small">${escapeXml(format(v))}</text>`);
    });
    return parts.join('');
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${height}" viewBox="0 0 ${WIDTH} ${height}" role="img" aria-label="${escapeXml(title)}">
<style>text{font:13px -apple-system,Segoe UI,Helvetica,Arial,sans-serif;fill:#1f2328}.title{font-size:16px;font-weight:600}.small{font-size:12px}.sub{font-size:12px;fill:#656d76}.bg{fill:#ffffff;stroke:#d0d7de}@media (prefers-color-scheme:dark){text{fill:#e6edf3}.sub{fill:#9198a1}.bg{fill:#0d1117;stroke:#30363d}}</style>
<rect class="bg" x="0.5" y="0.5" width="${WIDTH - 1}" height="${height - 1}" rx="8"/>
<text x="20" y="24" class="title">${escapeXml(title)}</text>
<text x="20" y="42" class="sub">${escapeXml(subtitle)}</text>
${legend.join('\n')}
${bars.join('\n')}
</svg>
`;
}

module.exports = { barChart, escapeXml };
