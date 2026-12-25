import type { Group, Ref, StickyNote, Table } from '@erdy/core/schema/model'
import { edgeEnds } from './edges'
import { HEADER, ROW, sizeOf, edgePath, endLabels, badges, typeLabel, defaultLabel, groupBoxes, tableTitle, noteId, noteLines, noteSize, NOTE_LINE } from './geometry'
import type { Positions } from './positions'

export interface SvgImage {
  svg: string
  width: number
  height: number
}

const esc = (s: unknown) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

export function toSvg(tables: Table[], refs: Ref[], positions: Positions, groups: Group[] = [], notes: StickyNote[] = []): SvgImage {
  const frames = groupBoxes(groups, tables, positions)
  const boxes = Object.fromEntries(tables.map((t) => [t.name, { ...positions[t.name], ...sizeOf(t), table: t }]))
  const list = Object.values(boxes)
  const stickies = notes.filter((n) => positions[noteId(n.name)]).map((note) => ({ ...positions[noteId(note.name)], ...noteSize(note), note }))
  const drawn = [...list, ...frames, ...stickies]
  const all = drawn.length ? drawn : [{ x: 0, y: 0, width: 0, height: 0 }]
  const pad = 48
  const x = Math.min(...all.map((b) => b.x)) - pad
  const y = Math.min(...all.map((b) => b.y)) - pad
  const w = Math.ceil(Math.max(...all.map((b) => b.x + b.width)) + pad - x)
  const h = Math.ceil(Math.max(...all.map((b) => b.y + b.height)) + pad - y)
  const edges = refs.map((r) => {
    const p = edgeEnds(r, boxes[r.from.table], boxes[r.to.table])
    const labels = endLabels(r.op, p)
      .map((l) => `<text x="${l.x}" y="${l.y}" text-anchor="middle" fill="#475569">${l.text}</text>`).join('')
    return `<path d="${edgePath(p)}" fill="none" stroke="#64748b" stroke-width="1.5"/>${labels}`
  }).join('')

  const nodes = list.map((b) => {
    const rows = b.table.columns.map((c, i) => {
      const cy = b.y + HEADER + ROW * i + ROW / 2 + 4
      return `<text x="${b.x + 12}" y="${cy}" fill="#0f172a"${c.pk ? ' font-weight="bold"' : ''}>${esc(c.name)} <tspan fill="#b45309" font-size="10">${badges(c)}</tspan></text>` +
        `<text x="${b.x + b.width - 12}" y="${cy}" text-anchor="end" fill="#64748b">${esc(typeLabel(c))}<tspan fill="#15803d" xml:space="preserve">${esc(defaultLabel(c))}</tspan></text>`
    }).join('')
    const color = b.table.color || '#4f46e5'
    return `<rect x="${b.x}" y="${b.y}" width="${b.width}" height="${b.height}" rx="8" fill="#fff" stroke="#cbd5e1"/>` +
      `<path d="M${b.x} ${b.y + HEADER - 1}h${b.width}" stroke="${color}" stroke-width="2"/>` +
      `<text x="${b.x + 12}" y="${b.y + 22}" fill="#161a23" font-size="13" font-weight="bold">${esc(tableTitle(b.table))}</text>${rows}`
  }).join('')

  const background = frames.map((g) =>
    `<rect x="${g.x}" y="${g.y}" width="${g.width}" height="${g.height}" rx="10" fill="${g.color}" fill-opacity=".08" stroke="${g.color}"/>` +
    `<text x="${g.x + 12}" y="${g.y + 17}" fill="${g.color}" font-weight="bold">${esc(g.name)}</text>`).join('')

  const yellow = stickies.map((s) =>
    `<rect x="${s.x}" y="${s.y}" width="${s.width}" height="${s.height}" rx="6" fill="#fef9c3" stroke="#eab308"/>` +
    `<text x="${s.x + 12}" y="${s.y + 20}" fill="#422006" font-weight="bold">${esc(s.note.name)}</text>` +
    noteLines(s.note.text).map((line, i) => `<text x="${s.x + 12}" y="${s.y + 38 + NOTE_LINE * i}" fill="#422006" xml:space="preserve">${esc(line)}</text>`).join('')).join('')

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}" font-family="ui-monospace, Menlo, Consolas, monospace" font-size="12"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#f8fafc"/>${background}${edges}${nodes}${yellow}</svg>`
  return { svg, width: w, height: h }
}
