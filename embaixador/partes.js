// Peças das telas: ícones, dinheiro, datas e o gráfico.
'use strict';
const P = {
  sino: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 21h4"/>', baixar: '<path d="M12 4v11M7.5 11 12 15.5 16.5 11M5 20h14"/>',
  subir: '<path d="M12 16V5M7.5 9 12 4.500 16.500 9M5 20h14"/>', celular: '<rect x="7" y="3" width="10" height="18" rx="2.500"/><path d="M11 18h2"/>', pessoa: '<circle cx="12" cy="8.500" r="3.500"/><path d="M5 20c.8-4 3.500-6 7-6s6.200 2 7 6"/>',
  elo: '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1"/><path d="M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>', ok: '<path d="M5 12.500 10 17 19 7.500"/>',
  relogio: '<circle cx="12" cy="12" r="8"/><path d="M12 7.500V12l3 2"/>', dinheiro: '<rect x="3.500" y="6.500" width="17" height="11" rx="2"/><circle cx="12" cy="12" r="2.500"/>',
  story: '<rect x="7" y="3.500" width="10" height="17" rx="2.500"/><path d="M12 9v6M9 12h6"/>', video: '<rect x="3.500" y="6.500" width="12" height="11" rx="2"/><path d="m15.500 11 5-3v8l-5-3"/>',
  esq: '<path d="m14 7-5 5 5 5"/>', dir: '<path d="m10 7 5 5-5 5"/>', seta: '<path d="M4 12h15M14 7l5 5-5 5"/>',
  casa: '<path d="M4 11.500 12 5l8 6.500V20H4z"/>', estrela: '<path d="m12 4 2.400 5 5.600.7-4.100 3.800 1.100 5.500-5-2.800-5 2.800 1.100-5.500L4 9.700 9.600 9z"/>',
  carteira: '<rect x="3.500" y="6" width="17" height="13" rx="2.500"/><path d="M20.500 10.500H16a2 2 0 0 0 0 4h4.500M6 6l9-2.500V6"/>', menu: '<path d="M5 8h14M5 12h14M5 16h14"/>',
  cadeado: '<rect x="5.500" y="10.500" width="13" height="9" rx="2"/><path d="M8.500 10.500V8a3.500 3.500 0 0 1 7 0v2.500"/>', papel: '<path d="M6 3h9l4 4v14H6z"/><path d="M9 11h7M9 15h7"/>', lapis: '<path d="m5 19 1-4L16 5l3 3L9 18z"/>', mais: '<path d="M12 6v12M6 12h12"/>',
  foto: '<rect x="4" y="5" width="16" height="14" rx="2.500"/><circle cx="9" cy="10" r="1.500"/><path d="m5 17 5-4 3 2.500 3-3 4 4"/>', texto: '<path d="M6 7V5h12v2M12 5v14M9.500 19h5"/>',
  cor: '<path d="M12 4c3 4 5 6.500 5 9.500a5 5 0 0 1-10 0C7 10.500 9 8 12 4z"/>', ticket: '<path d="M4 8h16v2.500a1.500 1.500 0 0 0 0 3V16H4v-2.500a1.500 1.500 0 0 0 0-3z"/><path d="M14 8v8" stroke-dasharray="1.500 2"/>',
  agenda: '<rect x="4" y="5.500" width="16" height="14" rx="2.500"/><path d="M4 10h16M8.500 3.500v4M15.500 3.500v4"/>', grafico: '<path d="M4 17c4 0 5-4 8-5s4-5 8-6M4 20.500h16"/>', sair: '<path d="M14 5H6v14h8M11 12h9M17 9l3 3-3 3"/>', tesoura: '<path d="M5 7h14M5 12h9M5 17h6"/>',
  tirar: '<path d="M7 7l10 10M17 7 7 17"/>',
};
const I = (n, t = 20) => `<svg width="${t}" height="${t}" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
/** Centavos em reais: 12345 é "R$ 123,45". */
const R = c => (c < 0 ? '− ' : '') + 'R$ ' + (Math.abs(c) / 100).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d),?)/g, (m, g, i, t) => i < t.indexOf(',') ? '.' : '');
const G = c => { const [a, b] = R(c).replace('− ', '').slice(3).split(','); return `<span class="pq">${c < 0 ? '− ' : ''}R$</span>${a}<span class="pq">,${b}</span>`; };
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const maius = t => t[0].toUpperCase() + t.slice(1), z2 = n => String(n).padStart(2, '0');
// (o dia é sempre o de Brasília, onde quer que a pessoa esteja)
const dia = at => new Date(new Date(at).getTime() - 3 * 3600e3).toISOString().slice(0, 10), hora = at => { const t = new Date(new Date(at).getTime() - 3 * 3600e3); return `${t.getUTCHours()}:${z2(t.getUTCMinutes())}`; };
const dm = d => `${d.slice(8, 10)}/${d.slice(5, 7)}`, dmy = d => `${dm(d)}/${d.slice(0, 4)}`, extenso = d => `${+d.slice(8, 10)} de ${MESES[+d.slice(5, 7) - 1]}`, nomeMes = d => MESES[+d.slice(5, 7) - 1];
const mais = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10), entre = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5), semanaDe = d => new Date(d + 'T12:00:00Z').getUTCDay();
const PLANO = { monthly: 'Pro mensal', yearly: 'Pro anual', ultra_monthly: 'Ultra mensal', ultra_yearly: 'Ultra anual' }, CHEIO = { monthly: 2990, yearly: 29900, ultra_monthly: 7990, ultra_yearly: 86290 };
const mono = p => { const n = p.length, h = [], m = [], t = []; for (let i = 0; i < n - 1; i++) { h[i] = p[i + 1][0] - p[i][0]; m[i] = (p[i + 1][1] - p[i][1]) / h[i]; }
  t[0] = m[0]; t[n - 1] = m[n - 2]; for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : 3 * (h[i - 1] + h[i]) / ((2 * h[i] + h[i - 1]) / m[i - 1] + (h[i] + 2 * h[i - 1]) / m[i]);
  let d = `M${p[0]}`; for (let i = 0; i < n - 1; i++) { const a = h[i] / 3; d += ` C${p[i][0] + a} ${p[i][1] + t[i] * a} ${p[i + 1][0] - a} ${p[i + 1][1] - t[i + 1] * a} ${p[i + 1]}`; } return d; };
let gid = 0;
/** O gráfico. v: valores; x: [índice, texto]; vals: o valor escrito em cada ponto; marca: [índice, valor, texto, forte]. */
const area = ({ v, W, H, x = [], vals = null, lado = 0, fs = 13, topoY = 30, marca = [], ponta = true }) => {
  if (v.length < 2) v = [0, ...v, ...(v.length ? [] : [0])];
  const g = 'g' + ++gid, base = H - (x.length ? 30 : 4), M = Math.max(1, ...v), X = i => lado + i * (W - 2 * lado) / (v.length - 1), Y = a => base - Math.max(0, a) / M * (base - topoY), ult = v.length - 1;
  const pts = v.map((a, i) => [X(i), Y(a)]), d = mono(pts), u = pts[ult], pt = (i, a, t, f) => `<circle cx="${X(i)}" cy="${Y(a)}" r="${f ? 7 : 4.5}" fill="${f ? 'var(--btn)' : '#fff'}" stroke="${f ? 'var(--btn)' : 'var(--ac)'}" stroke-width="2"/><text x="${X(i)}" y="${Y(a) - 15}" text-anchor="middle" class="${f ? 'f' : ''}" style="font-size:${fs + (f ? 2 : 0)}px">${t}</text>`;
  return `<svg class="area" viewBox="0 0 ${W} ${H}" style="height:${H}px" role="img"><defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--ac)" stop-opacity=".42"/><stop offset="1" stop-color="var(--ac)" stop-opacity=".04"/></linearGradient></defs>
<path d="${d} L${u[0]} ${base} L${pts[0][0]} ${base}Z" fill="url(#${g})"/><path d="${d}" stroke="var(--ac)" stroke-width="3" fill="none"/><path d="M0 ${base}H${W}" stroke="var(--line)" fill="none"/>
${x.map(([i, t]) => `<text x="${X(i)}" y="${H - 7}" text-anchor="middle" style="font-size:${fs}px" class="${i === ult && ponta ? 'f' : ''}">${t}</text>`).join('')}
${vals ? v.map((a, i) => pt(i, a, vals[i], i === ult)).join('') : marca.length || !ponta ? '' : `<circle cx="${u[0]}" cy="${u[1]}" r="6" fill="var(--btn)" stroke="#fff" stroke-width="2"/>`}${marca.map(m => pt(...m)).join('')}</svg>`; };
// ---- o que fica guardado neste aparelho: as fotos e as artes da pessoa
// (cada embaixador tem o seu lugar: duas contas no mesmo computador nunca misturam as fotos)
const guarda = { db: null, dono: '', de(codigo) { if (codigo !== this.dono) { this.db?.then(d => d.close(), () => 0); this.db = null; this.dono = codigo; } }, abre() { return this.db ??= new Promise((ok, no) => { const r = indexedDB.open(`painel-${this.dono}`, 1); r.onupgradeneeded = () => { r.result.createObjectStore('fotos', { keyPath: 'id', autoIncrement: true }); r.result.createObjectStore('artes', { keyPath: 'id', autoIncrement: true }); }; r.onsuccess = () => ok(r.result); r.onerror = () => { this.db = null; no(r.error); }; }); },
  async faz(loja, modo, f) { const d = await this.abre(); return new Promise((ok, no) => { const t = d.transaction(loja, modo), r = f(t.objectStore(loja)); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); },
  todas(l) { return this.faz(l, 'readonly', s => s.getAll()).catch(() => []); }, poe(l, v) { return this.faz(l, 'readwrite', s => s.put(v)); }, tira(l, id) { return this.faz(l, 'readwrite', s => s.delete(id)); } };
/** Uma foto do aparelho, menor e em JPEG (em pé como a câmera mandou). */
const encolher = async (arq, lado, q = .9, quadrada = false) => { const u = URL.createObjectURL(arq); try { const i = new Image(); i.src = u; await i.decode(); const w = i.naturalWidth, h = i.naturalHeight; if (!w || !h) throw new Error('vazia'); const c = document.createElement('canvas'), e = Math.min(1, lado / (quadrada ? Math.min(w, h) : Math.max(w, h)));
  c.width = Math.round((quadrada ? Math.min(w, h) : w) * e); c.height = Math.round((quadrada ? Math.min(w, h) : h) * e); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(i, quadrada ? -(w * e - c.width) / 2 : 0, quadrada ? -(h * e - c.height) * .2 : 0, w * e, h * e); return c.toDataURL('image/jpeg', q); } finally { URL.revokeObjectURL(u); } };
