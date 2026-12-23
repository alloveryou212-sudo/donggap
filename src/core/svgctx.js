// A Canvas 2D look-alike that writes SVG. The screens are drawn once through this at build time,
// so the first HTML holds every word as real text: each run is one <text> element whose glyphs carry
// their own x, y and rotate, computed here. The browser does no path layout, so the type sits exactly
// where the canvas version puts it, in any engine.
const f2 = (n) => { const v = Math.round(n * 100) / 100; return Object.is(v, -0) ? '0' : String(v); };
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escAttr = (s) => esc(String(s)).replace(/"/g, '&quot;');
const FACE_OF = { 'DG Gothic': 'p', Pretendard: 'p', 'DG Serif': 's', 'Noto Serif KR': 's', 'DG Digits': 'n', 'Sofia Sans Extra Condensed': 'n' };
const FACE_CLASS = { 'p|900': 'pk', 'p|700': 'pb', 'p|600': 'ps', 'p|500': 'pm', 's|900': 'sb', 'n|900': 'n9', 'n|800': 'n8' };
export const FACE_CSS = `.pk{font-family:"DG Gothic",sans-serif;font-weight:900}.pb{font-family:"DG Gothic",sans-serif;font-weight:700}.ps{font-family:"DG Gothic",sans-serif;font-weight:600}.pm{font-family:"DG Gothic",sans-serif;font-weight:500}.sb{font-family:"DG Serif",serif;font-weight:900}.n9{font-family:"DG Digits",sans-serif;font-weight:900}.n8{font-family:"DG Digits",sans-serif;font-weight:800}`;
function parseFont(font) {
  const m = /^(\d+)\s+([\d.]+)px\s+(.+)$/.exec(font); if (!m) throw new Error('font shorthand ' + font);
  const fam = m[3].replace(/"/g, '').replace(/ \d{3}$/, ''), cls = FACE_CLASS[FACE_OF[fam] + '|' + m[1]]; if (!cls) throw new Error('unknown face ' + font);
  return { cls, size: parseFloat(m[2]) };
}

export class SvgCtx {
  constructor(measure) {
    this._measure = measure; this.m = [1, 0, 0, 1, 0, 0]; this.stack = []; this.out = []; this.path = []; this.run = null; this.dash = null;
    this.fillStyle = '#000'; this.strokeStyle = '#000'; this.lineWidth = 1; this.lineCap = 'butt'; this.font = '500 10px Pretendard'; this.textBaseline = 'alphabetic'; this.textAlign = 'left';
  }
  // ----- state
  save() { this.stack.push({ m: this.m.slice(), fillStyle: this.fillStyle, strokeStyle: this.strokeStyle, lineWidth: this.lineWidth, lineCap: this.lineCap, font: this.font, dash: this.dash }); }
  restore() { const s = this.stack.pop(); if (!s) return; this.m = s.m; this.fillStyle = s.fillStyle; this.strokeStyle = s.strokeStyle; this.lineWidth = s.lineWidth; this.lineCap = s.lineCap; this.font = s.font; this.dash = s.dash; }
  translate(x, y) { const [a, b, c, d, e, f] = this.m; this.m = [a, b, c, d, e + a * x + c * y, f + b * x + d * y]; }
  rotate(t) { const [a, b, c, d, e, f] = this.m, co = Math.cos(t), si = Math.sin(t); this.m = [a * co + c * si, b * co + d * si, -a * si + c * co, -b * si + d * co, e, f]; }
  scale(sx, sy = sx) { const [a, b, c, d, e, f] = this.m; this.m = [a * sx, b * sx, c * sy, d * sy, e, f]; }
  setTransform(a, b, c, d, e, f) { this.m = [a, b, c, d, e, f]; }
  setLineDash(a) { this.dash = a && a.length ? a.slice() : null; }
  measureText(s) { this._measure.font = this.font; return this._measure.measureText(s); }
  get identity() { const [a, b, c, d, e, f] = this.m; return Math.abs(a - 1) < 1e-9 && Math.abs(d - 1) < 1e-9 && Math.abs(b) < 1e-9 && Math.abs(c) < 1e-9 && Math.abs(e) < 1e-9 && Math.abs(f) < 1e-9; }
  get tf() { return this.identity ? '' : ` transform="matrix(${this.m.map((v, i) => (i < 4 ? String(Math.round(v * 1e5) / 1e5) : f2(v))).join(' ')})"`; }
  // ----- paths
  beginPath() { this.path = []; }
  moveTo(x, y) { this.path.push(['M', x, y]); }
  lineTo(x, y) { this.path.push(['L', x, y]); }
  arc(cx, cy, r, a0, a1, ccw = false) { this.path.push(['A', cx, cy, r, a0, a1, ccw]); }
  closePath() { this.path.push(['Z']); }
  _d() {
    let d = '', open = false;
    for (const c of this.path) {
      if (c[0] === 'M') { d += `M${f2(c[1])} ${f2(c[2])}`; open = true; }
      else if (c[0] === 'L') { d += `${open ? 'L' : 'M'}${f2(c[1])} ${f2(c[2])}`; open = true; }
      else if (c[0] === 'Z') d += 'Z';
      else {
        const [, cx, cy, r, a0, a1, ccw] = c, x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
        let delta = ccw ? a0 - a1 : a1 - a0; const full = Math.abs(a1 - a0) >= Math.PI * 2 - 1e-9;
        delta = ((delta % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        d += `${open ? 'L' : 'M'}${f2(x0)} ${f2(y0)}`; open = true;
        const sw = ccw ? 0 : 1;
        if (full) { const xm = cx + r * Math.cos(a0 + Math.PI), ym = cy + r * Math.sin(a0 + Math.PI); d += `A${f2(r)} ${f2(r)} 0 1 ${sw} ${f2(xm)} ${f2(ym)}A${f2(r)} ${f2(r)} 0 1 ${sw} ${f2(x0)} ${f2(y0)}`; }
        else { const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1); d += `A${f2(r)} ${f2(r)} 0 ${delta > Math.PI ? 1 : 0} ${sw} ${f2(x1)} ${f2(y1)}`; }
      }
    }
    return d;
  }
  _circle() { if (this.path.length !== 1 || this.path[0][0] !== 'A') return null; const [, cx, cy, r, a0, a1] = this.path[0]; return Math.abs(a1 - a0) >= Math.PI * 2 - 1e-9 ? { cx, cy, r } : null; }
  _strokeAttrs() { return ` fill="none" stroke="${this.strokeStyle}" stroke-width="${f2(this.lineWidth)}"${this.lineCap !== 'butt' ? ` stroke-linecap="${this.lineCap}"` : ''}${this.dash ? ` stroke-dasharray="${this.dash.map(f2).join(' ')}"` : ''}`; }
  fill() { const c = this._circle(); this.out.push(c ? `<circle cx="${f2(c.cx)}" cy="${f2(c.cy)}" r="${f2(c.r)}" fill="${this.fillStyle}"${this.tf}/>` : `<path d="${this._d()}" fill="${this.fillStyle}"${this.tf}/>`); }
  stroke() { const c = this._circle(); this.out.push(c ? `<circle cx="${f2(c.cx)}" cy="${f2(c.cy)}" r="${f2(c.r)}"${this._strokeAttrs()}${this.tf}/>` : `<path d="${this._d()}"${this._strokeAttrs()}${this.tf}/>`); }
  fillRect(x, y, w, h) { this.out.push(`<rect x="${f2(x)}" y="${f2(y)}" width="${f2(w)}" height="${f2(h)}" fill="${this.fillStyle}"${this.tf}/>`); }
  clip() {}
  // ----- text
  beginRun() { if (!this.run) this.run = { glyphs: [], depth: 1 }; else this.run.depth++; }
  endRun() { if (!this.run) return; if (--this.run.depth > 0) return; const g = this.run.glyphs; this.run = null; this._emitText(g); }
  fillText(ch, x, y) {
    const [a, b, c, d, e, f] = this.m, { cls, size } = parseFont(this.font), sc = Math.hypot(a, b);
    const g = { ch, x: a * x + c * y + e, y: b * x + d * y + f, rot: Math.atan2(b, a) * 180 / Math.PI, cls, size: size * sc, fill: this.fillStyle };
    if (this.run) this.run.glyphs.push(g); else this._emitText([g]);
  }
  _emitText(all) {
    // White space: engines disagree about leading, trailing and doubled spaces in SVG text, and every glyph here carries its own
    // position, so a lost space would shift everything after it. Only single spaces inside a run are written; they survive everywhere.
    const glyphs = []; for (const g of all) { if (g.ch === ' ' && (!glyphs.length || glyphs[glyphs.length - 1].ch === ' ')) continue; glyphs.push(g); }
    while (glyphs.length && glyphs[glyphs.length - 1].ch === ' ') glyphs.pop();
    if (!glyphs.length) return;
    const spans = []; let cur = null;
    for (const g of glyphs) { const size = f2(g.size); if (!cur || cur.cls !== g.cls || cur.size !== size || cur.fill !== g.fill) { cur = { cls: g.cls, size, fill: g.fill, gs: [] }; spans.push(cur); } cur.gs.push(g); }
    const attrs = (s) => {
      const xs = [], ys = [], rs = []; let str = '';
      for (const g of s.gs) { const n = g.ch.length; str += g.ch; for (let i = 0; i < n; i++) { xs.push(f2(g.x)); ys.push(f2(g.y)); rs.push(f2(g.rot)); } }   // one entry per UTF-16 unit
      const flat = rs.every((r) => r === rs[0]);
      return { a: ` class="${s.cls}" font-size="${s.size}" x="${xs.join(' ')}" y="${ys.join(' ')}"${flat ? (rs[0] === '0' ? '' : ` rotate="${rs[0]}"`) : ` rotate="${rs.join(' ')}"`}`, str: esc(str) };
    };
    const fill = spans[0].fill, oneFill = spans.every((s) => s.fill === fill);
    if (spans.length === 1) { const { a, str } = attrs(spans[0]); this.out.push(`<text${a} fill="${fill}">${str}</text>`); return; }
    this.out.push(`<text${oneFill ? ` fill="${fill}"` : ''}>` + spans.map((s) => { const { a, str } = attrs(s); return `<tspan${a}${oneFill ? '' : ` fill="${s.fill}"`}>${str}</tspan>`; }).join('') + '</text>');
  }
  // ----- structure
  beginGroup(cls, attrs = '') { this.out.push(`<g${cls ? ` class="${cls}"` : ''}${attrs}>`); }
  endGroup() { this.out.push('</g>'); }
  // quiet: a link for the pointer only (one of very many, like the rings of the whole tree): the Tab key and screen readers pass it by; title: what the pointer is told
  beginLink(href, a = {}) { this.out.push(`<a href="${escAttr(href)}"${a.label ? ` aria-label="${escAttr(a.label)}"` : ''}${a.ext ? ' target="_blank" rel="noopener"' : ''}${a.id ? ` id="${escAttr(a.id)}"` : ''}${a.cls ? ` class="${escAttr(a.cls)}"` : ''}${a.download ? ` download="${escAttr(a.download)}"` : ''}${a.quiet ? ' tabindex="-1" aria-hidden="true"' : ''}>${a.title ? `<title>${esc(a.title)}</title>` : ''}`); }
  endLink() { this.out.push('</a>'); }
  hit(cx, cy, r, a0, a1, h) {   // a0, a1: angles from the vertical, as everywhere in the kit
    const p = (a) => [cx + r * Math.sin(a), cy - r * Math.cos(a)], [x0, y0] = p(a0), [x1, y1] = p(a1);
    this.out.push(`<path class="hit" d="M${f2(x0)} ${f2(y0)}A${f2(r)} ${f2(r)} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${f2(x1)} ${f2(y1)}" fill="none" stroke="#000" stroke-opacity="0" stroke-width="${f2(h)}" pointer-events="stroke"${this.tf}/>`);
  }
  // a rounded box, outlined: a slot of a field. Written as a <rect>, so the page's style can find it.
  rrect(x, y, w, h, r) { this.out.push(`<rect x="${f2(x)}" y="${f2(y)}" width="${f2(w)}" height="${f2(h)}" rx="${f2(r)}"${this._strokeAttrs()}${this.tf}/>`); }
  raw(s) { this.out.push(s); }
  toString() { return this.out.join(''); }
}
