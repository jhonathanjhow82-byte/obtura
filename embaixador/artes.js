// Os modelos para divulgar. Um desenho só, no canvas: o que aparece na tela é o arquivo que a pessoa baixa (1080 x 1920 no
// story, 1080 x 1350 no feed). Tudo é medido em 270 de largura e aumentado.
'use strict';
const ARTE_L = 270, ALTURA = { story: 480, feed: 337.5 };
const imagens = new Map();
/** Uma imagem pronta para desenhar (guardada na memória), ou null se não abrir. */
const imagem = src => {
  if (!src) return Promise.resolve(null);
  if (!imagens.has(src)) imagens.set(src, new Promise(ok => {
    // (internet ruim no celular: tenta de novo antes de deixar o quadro sem foto)
    let n = 0; const tenta = () => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { if (++n < 5 && !/^(data|blob):/.test(src)) return setTimeout(tenta, 400 * n); imagens.delete(src); ok(null); }; i.src = src; }; tenta();
  }));
  return imagens.get(src);
};
const exemplo = f => `fotos/${f}.jpg`;
const claro = cor => { const n = parseInt(cor.slice(1), 16); return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 140; };
const TINTA = '#23201C', CREME = '#F7F2E9';

class Folha {
  constructor(ctx, H, o) { this.c = ctx; this.H = H; this.o = o; this.caixas = {}; }
  fundo(cor) { this.c.fillStyle = cor; this.c.fillRect(0, 0, ARTE_L, this.H); }
  /** A foto cobre a área toda; o dedo (fx, fy de -1 a 1) e o zoom escolhem o pedaço. */
  foto(img, x, y, w, h, p = {}) {
    if (!img) { this.c.fillStyle = '#CFC6B6'; this.c.fillRect(x, y, w, h); return; }
    const z = p.zoom || 1, iw = img.naturalWidth, ih = img.naturalHeight, e = Math.max(w / iw, h / ih) * z, sw = w / e, sh = h / e;
    const cx = (p.px ?? 50) / 100 - (p.fx || 0) / 2, cy = (p.py ?? 35) / 100 - (p.fy || 0) / 2, lim = (v, t) => Math.max(0, Math.min(t, v));
    this.c.drawImage(img, lim(cx * (iw - sw), iw - sw), lim(cy * (ih - sh), ih - sh), sw, sh, x, y, w, h);
  }
  dentro(caminho, f) { this.c.save(); this.c.beginPath(); caminho(this.c); this.c.clip(); f(); this.c.restore(); }
  caixaR(x, y, w, h, r, cor, traco) { this.c.beginPath(); this.c.roundRect(x, y, w, h, r); if (cor) { this.c.fillStyle = cor; this.c.fill(); } if (traco) { this.c.strokeStyle = traco[0]; this.c.lineWidth = traco[1]; this.c.stroke(); } }
  logo(y = 24, L = 30) { if (!this.o.logo || !this.o.img.logo) return; const i = this.o.img.logo; this.c.drawImage(i, (ARTE_L - L) / 2, y, L, L * i.naturalHeight / i.naturalWidth); }
  /** Quebra o texto em linhas equilibradas (a última nunca fica com uma palavra perdida, se der). */
  linhas(t, larg) {
    const out = [];
    for (const par of String(t).split('\n')) {
      const ps = par.split(/\s+/).filter(Boolean), faz = L => { const l = []; let a = ''; for (const p of ps) { const b = a ? a + ' ' + p : p; if (a && this.c.measureText(b).width > L) { l.push(a); a = p; } else a = b; } if (a) l.push(a); return l; };
      let l = faz(larg); const n = l.length;
      if (n > 1) for (let L = larg - 4; L > larg * .45; L -= 4) { const m = faz(L); if (m.length > n || m.some(x => this.c.measureText(x).width > larg)) break; l = m; }
      out.push(...(l.length ? l : ['']));
    }
    return out;
  }
  /** O título da arte, que a pessoa escreve. `y`: onde começa (ou, com `baixo`, onde termina). Encolhe para caber em `max`. */
  titulo({ y, max, tam = 31, cor = TINTA, baixo = false, larg = 226 }) {
    const { o, c } = this; let t = tam * (o.tam || 1), ls, lh; const fam = { Alice: 1, Raleway: .82, Inter: .78 }[o.fonte] || 1;
    for (;;) { c.font = `${o.fonte === 'Alice' ? 400 : 600} ${t * fam}px ${o.fonte}`; ls = this.linhas(o.texto, larg); lh = t * fam * (o.fonte === 'Alice' ? 1.12 : 1.2); if ((ls.length * lh <= max && ls.every(l => c.measureText(l).width <= larg + 1)) || t < 9) break; t -= .5; }
    const h = ls.length * lh, y0 = (baixo ? y - h : y) + (o.ty || 0), x = ARTE_L / 2 + (o.tx || 0);
    const w = Math.max(40, ...ls.map(l => c.measureText(l).width)); this.caixas.texto = { x: x - w / 2 - 8, y: y0 - 5, w: w + 16, h: h + 10 };
    // (o texto sai por último, por cima de tudo; tirado do lugar, fica claro ou escuro conforme o que está atrás)
    this.topo = y0 - (o.ty || 0); const letra = c.font, andou = Math.abs(o.tx || 0) + Math.abs(o.ty || 0) > 6, q = this.caixas.texto;
    this.fim = () => { c.font = letra; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = andou ? (this.brilho(q) > 125 ? TINTA : CREME) : cor; ls.forEach((l, i) => c.fillText(l, x, y0 + lh * (i + .78))); };
    return y0 + h;
  }
  /** A altura que o título vai ocupar, antes de ele ser posto (para o resto do desenho se ajeitar em volta). */
  mede(a) { return this.titulo({ ...a, y: 0, baixo: false }) - (this.o.ty || 0); }
  /** Quanto de luz há atrás de uma área (0 a 255). */
  brilho({ x, y, w, h }) {
    const z = this.o.escala, W = this.c.canvas.width, H = this.c.canvas.height, a = Math.max(0, Math.min(W - 2, Math.round(x * z))), b = Math.max(0, Math.min(H - 2, Math.round(y * z)));
    const d = this.c.getImageData(a, b, Math.max(1, Math.min(W - a, Math.round(w * z))), Math.max(1, Math.min(H - b, Math.round(h * z)))).data; let s = 0, n = 0;
    for (let i = 0; i < d.length; i += 4 * 37) { s += d[i] * .299 + d[i + 1] * .587 + d[i + 2] * .114; n++; } return n ? s / n : 255;
  }
  frase(t, y, tam, cor, peso = 500, fam = 'Raleway', larg = 246) { const c = this.c; do c.font = `${peso} ${tam}px ${fam}`; while (c.measureText(t).width > larg && (tam -= .5) > 7); c.fillStyle = cor; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText(t, ARTE_L / 2, y); }
  cupom(escuro, b = 24) {
    if (!this.o.cupom) return; const c = this.c, h = 45, y = this.H - b - h; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.font = '600 14px Inter'; const a = c.measureText(this.o.codigo).width; c.font = '500 10.5px Raleway'; const w = Math.min(238, Math.max(a, c.measureText(this.o.link).width) + 40);
    this.caixaR((ARTE_L - w) / 2, y, w, h, h / 2, escuro ? TINTA : CREME); c.fillStyle = escuro ? CREME : TINTA;
    c.font = '600 14px Inter'; c.fillText(this.o.codigo, ARTE_L / 2, y + 20.5); c.font = '500 10.5px Raleway'; c.fillText(this.o.link, ARTE_L / 2, y + 34.5);
  }
  retrato(x, y, d, borda = CREME) {
    if (!this.o.retrato || !this.o.img.retrato) return; const c = this.c; c.beginPath(); c.arc(x, y, d / 2 + 2.5, 0, 7); c.fillStyle = borda; c.fill();
    this.dentro(k => k.arc(x, y, d / 2, 0, 7), () => this.foto(this.o.img.retrato, x - d / 2, y - d / 2, d, d, { py: 14 }));
  }
  sombra(partes) { const g = this.c.createLinearGradient(0, 0, 0, this.H); for (const [p, cor] of partes) g.addColorStop(p, cor); this.c.fillStyle = g; this.c.fillRect(0, 0, ARTE_L, this.H); }
  etiqueta(t, x, y, escuro) { this.caixaR(x - 30, y, 60, 23, 11.5, escuro ? TINTA : CREME); const c = this.c; c.font = '600 11px Raleway'; c.fillStyle = escuro ? CREME : TINTA; c.textAlign = 'center'; c.fillText(t, x, y + 15.2); }
  /** Sem a foto de antes: a mesma foto apagada, só como exemplo na tela (baixar pede a de verdade). */
  apagada(img, x, y, w, h, p) { this.foto(img, x, y, w, h, p); const c = this.c; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.globalCompositeOperation = 'saturation'; c.globalAlpha = .6; c.fillStyle = '#808080'; c.fillRect(x, y, w, h); c.globalCompositeOperation = 'source-over'; c.globalAlpha = .2; c.fillStyle = '#B9B4AC'; c.fillRect(x, y, w, h); c.restore(); }
}

/** Os modelos. n: quantas fotos usa; `ex`: as fotos de exemplo; `p`: o pedaço da foto de exemplo; f: desenha. */
const MODELOS = {
  arco: { tipo: 'story', texto: 'Mais tempo com a câmera na mão', fundo: '#E9DFCF', n: 1, ex: ['fotografa'], p: [{ px: 60, py: 78 }], f(k, o) {
    const s = k.H > 400, t = s ? 184 : 138, e = claro(o.fundo); k.fundo(o.fundo); k.logo(s ? 24 : 18); k.titulo({ y: s ? 62 : 52, max: t - (s ? 72 : 60), tam: s ? 31 : 26, cor: e ? TINTA : CREME });
    k.dentro(c => c.roundRect(26, t, 218, k.H - t + 120, 109), () => k.foto(o.img.fotos[0], 26, t, 218, k.H - t, o.pos)); k.retrato(ARTE_L / 2, k.H - (o.cupom ? 104 : 50), 54); k.cupom(e); } },
  selecao: { tipo: 'story', texto: 'O Obtura separa.\nEu confirmo.', fundo: '#1F1C19', n: 6, ex: ['bai1', 'bai2', 'bai3', 'bai4', 'bai5', 'gestante'], f(k, o) {
    const s = k.H > 400, e = claro(o.fundo), h = s ? 108 : 72, y0 = s ? 156 : 118; k.fundo(o.fundo); k.logo(s ? 24 : 18); k.titulo({ y: s ? 66 : 54, max: y0 - (s ? 78 : 62), tam: s ? 27 : 23, cor: e ? TINTA : CREME, larg: 250 });
    for (let i = 0; i < 6; i++) { const x = 21 + (i % 3) * 78, y = y0 + (i > 2 ? h + 8 : 0), fica = i === 1 || i === 5, c = k.c;
      c.save(); c.globalAlpha = fica ? 1 : .34; k.dentro(q => q.roundRect(x, y, 72, h, 7), () => k.foto(o.img.fotos[i], x, y, 72, h)); c.restore();
      if (fica) { k.caixaR(x - 2.7, y - 2.7, 77.4, h + 5.4, 9, null, [e ? TINTA : '#E9DFCF', 2.5]); c.beginPath(); c.arc(x + 58.5, y + 14.5, 8.5, 0, 7); c.fillStyle = CREME; c.fill(); c.strokeStyle = TINTA; c.lineWidth = 1.4; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(x + 54.7, y + 14.8); c.lineTo(x + 57.4, y + 17.4); c.lineTo(x + 62.4, y + 11.8); c.stroke(); } }
    k.cupom(e, s ? 24 : 14); } },
  antes: { tipo: 'story', texto: 'O meu estilo, em todas as fotos', fundo: '#F7F2E9', n: 2, par: true, ex: ['casal', 'casal'], p: [{ px: 48, py: 0, zoom: 1.3 }], f: (k, o) => lado(k, o, k.H > 400 ? 150 : 118) },
  noite: { tipo: 'story', texto: 'Menos noite editando', fundo: '#14120F', n: 1, ex: ['fotografo2'], p: [{ px: 50, py: 20 }], f(k, o) {
    k.fundo('#14120F'); k.foto(o.img.fotos[0], 0, 0, ARTE_L, k.H, o.pos); k.sombra([[0, 'rgba(20,18,16,.25)'], [.3, 'rgba(20,18,16,0)'], [.72, 'rgba(20,18,16,.9)'], [1, 'rgba(20,18,16,.95)']]); k.logo();
    const b = o.cupom ? 84 : 34; k.frase(`${o.nome}, Embaixador Obtura`.length > 40 ? 'Embaixador Obtura' : `${o.nome}, Embaixador Obtura`, k.H - b, 12.5, '#DDD2C1'); k.titulo({ y: k.H - b - 20, baixo: true, max: k.H * .36, cor: CREME }); k.retrato(ARTE_L / 2, k.topo - 36, 54); k.cupom(false, 22); } },
  tela: { tipo: 'story', texto: 'Seleção e edição no mesmo lugar', fundo: '#E4DACA', n: 0, f(k, o) {
    const s = k.H > 400, e = claro(o.fundo); k.fundo(o.fundo); k.logo(s ? 24 : 16); k.titulo({ y: s ? 62 : 48, max: s ? 74 : 54, tam: s ? 31 : 24, cor: e ? TINTA : CREME });
    (s ? [['grade', 144], ['revelar', 271]] : [['grade', 110]]).forEach(([n, y]) => { const i = o.img[n]; if (!i) return; const L = s ? 190 : 214, h = L * i.naturalHeight / i.naturalWidth; k.caixaR((ARTE_L - L) / 2 - 3, y - 3, L + 6, h + 6, 8, '#1B1917'); k.dentro(c => c.roundRect((ARTE_L - L) / 2, y, L, h, 5), () => k.c.drawImage(i, (ARTE_L - L) / 2, y, L, h)); }); k.cupom(e, s ? 24 : 18); } },
  catorze: { tipo: 'story', texto: 'dias grátis para testar', fundo: '#F3EDE2', n: 1, ex: ['sunset'], p: [{ px: 55, py: 50 }], f(k, o) {
    const s = k.H > 400, e = claro(o.fundo), c = k.c, tam = s ? 236 : 170, base = s ? 270 : 178; k.fundo(o.fundo); k.logo(s ? 24 : 16);
    const q = document.createElement('canvas'), z = o.escala; q.width = ARTE_L * z; q.height = k.H * z; const d = q.getContext('2d'); d.scale(z, z); d.font = `700 ${tam}px Inter`; d.textBaseline = 'alphabetic'; const a = d.measureText('1').width, b = d.measureText('4').width, ap = tam * .05, x = (ARTE_L - (a + b - ap)) / 2;
    d.fillText('1', x, base); d.fillText('4', x + a - ap, base); d.globalCompositeOperation = 'source-in'; new Folha(d, k.H, o).foto(o.img.fotos[0], 0, base - tam * .8, ARTE_L, tam * .86, o.pos); c.drawImage(q, 0, 0, ARTE_L, k.H);
    k.titulo({ y: s ? 300 : 196, max: s ? 92 : 60, tam: s ? 34 : 25, cor: e ? TINTA : CREME }); k.cupom(e, s ? 24 : 18); } },
  colagem: { tipo: 'story', texto: 'Do primeiro ao último clique', fundo: '#EFE8DB', n: 3, ex: ['hands', 'bouquet', 'sunset'], f(k, o) {
    const s = k.H > 400, e = claro(o.fundo); k.fundo(o.fundo); if (o.fundo === '#EFE8DB' && o.img.papel) k.foto(o.img.papel, 0, 0, ARTE_L, k.H); k.logo(s ? 24 : 16); k.titulo({ y: s ? 62 : 48, max: s ? 88 : 58, tam: s ? 31 : 24, cor: e ? TINTA : CREME });
    const z = s ? 1 : .68; for (const [i, x, y, r] of s ? [[0, 80, 243, -6], [1, 190, 243, 6], [2, 135, 323, 0]] : [[0, 66, 172, -6], [1, 204, 172, 6], [2, 135, 190, 0]]) { const c = k.c; c.save(); c.translate(x, y); c.rotate(r * Math.PI / 180); c.scale(z, z); c.fillStyle = '#FFFDF8'; c.fillRect(-62, -71, 124, 142); c.strokeStyle = '#D8CDB9'; c.lineWidth = .8; c.strokeRect(-62, -71, 124, 142); k.foto(o.img.fotos[i], -55, -64, 110, 108, i === 0 ? { px: 36, py: 50, ...soMeu(o) } : { px: 72, py: 50 }); c.restore(); }
    k.cupom(e, s ? 24 : 16); } },
  cupom: { tipo: 'story', texto: 'Meu cupom do Obtura', fundo: '#4A4034', n: 0, semCupom: true, f(k, o) {
    const s = k.H > 400, e = claro(o.fundo), y = s ? 156 : 104, h = s ? 268 : 190, m = y + h * .627, c = k.c; k.fundo(o.fundo); k.logo(s ? 24 : 14); k.titulo({ y: s ? 62 : 44, max: s ? 82 : 52, tam: s ? 31 : 24, cor: e ? TINTA : CREME });
    c.beginPath(); c.roundRect(22, y, 226, h, 16); c.fillStyle = e ? '#FFFFFF' : '#F3EBDD'; c.fill(); c.fillStyle = o.fundo; for (const x of [22, 248]) { c.beginPath(); c.arc(x, m, 11, 0, 7); c.fill(); }
    const d = s ? 84 : 62, ry = y + (s ? 26 : 16) + d / 2; if (o.img.retrato) k.dentro(q => q.arc(135, ry, d / 2, 0, 7), () => k.foto(o.img.retrato, 135 - d / 2, ry - d / 2, d, d, { py: 14 })); else { c.beginPath(); c.arc(135, ry, d / 2, 0, 7); c.fillStyle = '#D6C6AC'; c.fill(); k.frase(o.iniciais, ry + 9, 25, TINTA, 600, 'Inter'); }
    k.frase(o.nome, ry + d / 2 + (s ? 26 : 19), 14, TINTA, 600, 'Raleway', 192); c.setLineDash([5, 4]); c.strokeStyle = '#BCA888'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(44, m); c.lineTo(226, m); c.stroke(); c.setLineDash([]);
    let t = 30; do { c.font = `600 ${t}px Inter`; t--; } while (c.measureText(o.codigo).width > 196 && t > 12); c.fillStyle = TINTA; c.fillText(o.codigo, 135, m + h * .2); k.frase('desconto para assinar', m + h * .2 + 21, 12.5, TINTA); k.frase(o.link, k.H - (s ? 26 : 18), 12.5, e ? TINTA : '#E9DFCF', 600, 'Inter'); } },
  capa: { tipo: 'feed', texto: '3 coisas que parei de fazer à mão', fundo: '#F3EDE2', n: 1, ex: ['fotografa'], p: [{ px: 50, py: 44 }], f(k, o) {
    const h = k.H * .52, e = claro(o.fundo); k.fundo(o.fundo); k.foto(o.img.fotos[0], 0, 0, ARTE_L, h, o.pos); k.retrato(ARTE_L / 2, h, 54, o.fundo); k.titulo({ y: h + (o.retrato ? 36 : 18), max: k.H - h - (o.cupom ? 78 : 30) - (o.retrato ? 22 : 0), tam: k.H > 400 ? 31 : 27, cor: e ? TINTA : CREME }); k.cupom(e, 16); } },
  programa: { tipo: 'feed', texto: 'O programa que eu uso todo dia', fundo: '#1F1C19', n: 0, f(k, o) {
    const s = k.H > 400, e = claro(o.fundo), i = o.img.grade, L = 200, h = i ? L * i.naturalHeight / i.naturalWidth : 120, y = s ? 196 : 124; k.fundo(o.fundo); k.logo(s ? 24 : 18); k.titulo({ y: s ? 66 : 52, max: y - (s ? 82 : 62), tam: s ? 31 : 25, cor: e ? TINTA : CREME });
    if (i) { k.caixaR(31, y - 4, 208, h + 8, 7, '#0F0E0C', e ? null : ['#3A352E', .8]); k.c.drawImage(i, 35, y, L, h); k.caixaR(21, y + h + 4, 228, 6, [0, 0, 6, 6], '#B9B1A4'); } k.cupom(e, s ? 40 : 14); } },
  dois: { tipo: 'feed', texto: '', fundo: '#F3EDE2', n: 2, par: true, ex: ['gestante', 'gestante'], p: [{ px: 44, py: 14, zoom: 1.5 }], f: (k, o) => lado(k, o, o.texto ? (k.H > 400 ? 150 : 124) : 92) },
  convite: { tipo: 'feed', texto: 'Quer testar o que eu uso?', fundo: '#231A12', n: 1, ex: ['parede2'], p: [{ px: 50, py: 50 }], f(k, o) {
    k.fundo('#231A12'); k.foto(o.img.fotos[0], 0, 0, ARTE_L, k.H, o.pos);
    // (com a foto da pessoa o texto desce: em cima costuma estar o rosto)
    if (o.propria) { k.sombra([[0, 'rgba(35,26,18,.2)'], [.4, 'rgba(35,26,18,0)'], [.74, 'rgba(35,26,18,.88)'], [1, 'rgba(35,26,18,.95)']]); k.logo(20); k.titulo({ y: k.H - (o.cupom ? 80 : 28), baixo: true, max: k.H * .34, tam: 27, cor: CREME }); k.retrato(ARTE_L / 2, k.topo - 36, 54); return k.cupom(false, 20); }
    k.sombra([[0, 'rgba(35,26,18,.84)'], [.62, 'rgba(35,26,18,.12)'], [1, 'rgba(35,26,18,.6)']]); k.logo(20); k.titulo({ y: 54, max: k.H * .34, tam: 27, cor: CREME }); k.retrato(ARTE_L / 2, k.H - (o.cupom ? 100 : 50), 54); k.cupom(false, 20); } },
  // (Daqui para baixo, 02/01/2027. O título é medido antes e a foto fica com o espaço que sobra: frase curta, foto maior.)
  polaroid: { tipo: 'story', texto: 'Editar não toma mais a minha noite', fundo: '#C9C5BE', n: 1, ex: ['casal'], p: [{ px: 50, py: 12 }], f(k, o) {
    const { s, e, m, r, ini, fim } = regua(k, o), L = s ? 222 : 206, b = s ? 11 : 9, x = (ARTE_L - L) / 2, t = { max: s ? 100 : 54, tam: s ? 27 : 21, larg: L - 26, cor: TINTA }, hT = k.mede(t), pe = hT + (s ? 32 : 22) + (r && r / 2 - 2), w = L - 2 * b, h = Math.min(fim - ini - b - pe, w * 1.3), y = ini + (fim - ini - b - h - pe) / 2;
    k.fundo(o.fundo); k.logo(m); k.caixaR(x, y, L, b + h + pe, 3, '#FFFDF8', ['#D8CDB9', .8]); k.foto(o.img.fotos[0], x + b, y + b, w, h, pedaco(o, 0, w, h, null, { ve: h - r / 2 })); k.retrato(ARTE_L / 2, y + b + h, r, '#FFFDF8');
    k.titulo({ ...t, y: y + b + h + (r && r / 2 - 2) + (s ? 16 : 11) }); k.cupom(e, m); } },
  circulo: { tipo: 'story', texto: 'Mais tempo com a câmera na mão', fundo: '#E9DFCF', n: 1, ex: ['fotografo'], p: [{ px: 50, py: 18 }], f(k, o) {
    const { s, e, m, r, cor, fio, ini, fim } = regua(k, o), v = (s ? 26 : 14) + r / 2, t = { max: s ? 104 : 54, tam: s ? 31 : 24, cor }, hT = k.mede(t), D = Math.min(224, fim - ini - hT - v - 5), y = ini + 5 + (fim - ini - 5 - D - v - hT) / 2, c = k.c;
    k.fundo(o.fundo); k.logo(m); k.dentro(q => q.arc(ARTE_L / 2, y + D / 2, D / 2, 0, 7), () => k.foto(o.img.fotos[0], (ARTE_L - D) / 2, y, D, D, pedaco(o, 0, D, D, null, { ve: D - r / 2 })));
    c.beginPath(); c.arc(ARTE_L / 2, y + D / 2, D / 2 + 6, 0, 7); c.strokeStyle = fio; c.lineWidth = .8; c.stroke(); k.retrato(ARTE_L / 2, y + D + 3, r, o.fundo); k.titulo({ ...t, y: y + D + v }); k.cupom(e, m); } },
  ficha: { tipo: 'story', texto: 'Quer testar o que eu uso?', fundo: '#FFFFFF', n: 1, ex: ['terno'], p: [{ px: 50, py: 0 }], f(k, o) {
    const { s, e, r, cor } = regua(k, o), x = s ? 16 : 14, v = s ? 18 : 12, pr = r && r / 2 - 4, l = o.logo ? 24 + (s ? 10 : 6) : 0, t = { max: s ? 100 : 50, tam: s ? 29 : 22, larg: 206, cor }, hT = k.mede(t), h = v + pr + l + hT + (o.cupom ? (s ? 16 : 10) + 45 : 0) + (s ? v : v + 1), y = k.H - x - h;
    k.foto(o.img.fotos[0], 0, 0, ARTE_L, k.H, pedaco(o, 0, ARTE_L, k.H, null, { ve: y - r / 2 })); k.caixaR(x, y, ARTE_L - 2 * x, h, 26, o.fundo); k.retrato(ARTE_L / 2, y, r, o.fundo); k.logo(y + v + pr); k.titulo({ ...t, y: y + v + pr + l }); k.cupom(e, x + v); } },
  fila: { tipo: 'story', texto: 'Dez fotos iguais. Qual fica?', fundo: '#1F1C19', n: 3, ex: ['bai3', 'bai1', 'bai5'], p: [{ px: 50, py: 40 }, { px: 30, py: 22, zoom: 1.6 }, { px: 96, py: 18, zoom: 1.6 }], f(k, o) {
    const { s, e, m, r, cor, ini, fim } = regua(k, o), v = s ? 24 : 14, t = { max: s ? 104 : 54, tam: s ? 31 : 24, cor }, hT = k.mede(t), w = s ? 158 : 126, h = Math.min(fim - r / 2 - ini - hT - v, w * 1.55), y0 = ini + (fim - r / 2 - ini - hT - v - h) / 2, y = y0 + hT + v;
    k.fundo(o.fundo); k.logo(m); k.titulo({ ...t, y: y0 });
    for (const [i, x, H] of [[1, (ARTE_L - w) / 2 - w - 10, h * .84], [2, (ARTE_L + w) / 2 + 10, h * .84], [0, (ARTE_L - w) / 2, h]]) { const Y = y + (h - H) / 2; k.dentro(q => q.roundRect(x, Y, w, H, 14), () => k.foto(o.img.fotos[i], x, Y, w, H, pedaco(o, i, w, H, this.p[i], i ? { mx: i === 1 ? .84 : .16, z: 1.5 } : { ve: h - r / 2 }))); }
    k.retrato(ARTE_L / 2, y + h, r, o.fundo); k.cupom(e, m); } },
  entre: { tipo: 'story', texto: 'Do primeiro ao último clique', fundo: '#F3EDE2', n: 2, ex: ['fotografa', 'sunset'], p: [{ px: 62, py: 25 }, { px: 50, py: 32 }], f(k, o) {
    const { s, e, r, cor } = regua(k, o), v = s ? 22 : 12, l = o.logo ? 24 + (s ? 12 : 6) : 0, t = { max: s ? 104 : 50, tam: s ? 31 : 23, cor }, hT = k.mede(t), pr = r && r * .8 - 6, meio = v + pr + l + hT + (o.cupom ? (s ? 18 : 10) + 45 : 0) + v, h = (k.H - meio) / 2, w = !s && o.img.fotos.some((q, i) => q && o.fotos?.[i] && q.naturalHeight > q.naturalWidth) ? 190 : ARTE_L, x = (ARTE_L - w) / 2;
    // (no feed as faixas são baixas: com foto em pé da pessoa elas ficam mais estreitas, para o rosto caber)
    k.fundo(o.fundo); k.foto(o.img.fotos[0], x, 0, w, h, pedaco(o, 0, w, h, null, { ve: h - r * .2 })); k.foto(o.img.fotos[1], x, k.H - h, w, h, pedaco(o, 1, w, h, this.p[1])); k.retrato(ARTE_L / 2, h + r * .3, r, o.fundo);
    k.logo(h + v + pr); k.titulo({ ...t, y: h + v + pr + l }); k.cupom(e, h + v); } },
  letras: { tipo: 'story', texto: 'Menos noite editando', fundo: '#5B4A37', n: 0, f(k, o) {
    const { s, e, m, cor, fio, ini, fim } = regua(k, o), d = o.retrato && o.img.retrato ? (s ? 84 : 54) : 0, v = s ? 20 : 12, pr = d && d + v, t = { max: fim - ini - pr - 2 * v - (s ? 30 : 20), tam: s ? 52 : 38, larg: 230, cor }, hT = k.mede(t), y = ini + (fim - ini - pr - hT - 2 * v - 10) / 2;
    k.fundo(o.fundo); k.logo(m); k.retrato(ARTE_L / 2, y + d / 2, d, cor); k.titulo({ ...t, y: y + pr }); k.c.fillStyle = fio; k.c.fillRect(ARTE_L / 2 - 14, y + pr + hT + v - .4, 28, .8); k.frase(o.nome, y + pr + hT + 2 * v + 9, 13, cor); k.cupom(e, m); } },
  tira: { tipo: 'story', texto: 'Você ainda separa foto na mão?', fundo: '#5B4A37', n: 3, ex: ['hands', 'gestante', 'bouquet'], p: [{ px: 36, py: 60, zoom: 1.2 }, { px: 42, py: 5, zoom: 1.5 }, { px: 78, py: 45, zoom: 1.25 }], f(k, o) {
    const { s, e, m, r, cor, fim } = regua(k, o), v = s ? 18 : 11, l = o.logo ? 24 + (s ? 12 : 7) : 0, t = { max: s ? 104 : 54, tam: s ? 29 : 23, cor }, hT = k.mede(t), pr = r && r * .8 - 6, b = fim - hT - l - v - pr; k.fundo(o.fundo);
    // (em pé, saindo do alto, no story; no feed não cabe em pé: deitada)
    const g = s ? 9 : 8, y = s ? 0 : 16, w = s ? 124 : 71, h = s ? (b - 4 * g) / 3 : b - y - 2 * g, L = s ? w + 2 * g : 3 * w + 4 * g, x = (ARTE_L - L) / 2;
    k.caixaR(x, s ? -4 : y, L, s ? b + 4 : b - y, 2, '#FFFDF8', e ? ['#D8CDB9', .8] : null);
    for (let i = 0; i < 3; i++) { const X = x + g + (s ? 0 : i * (w + g)), Y = y + g + (s ? i * (h + g) : 0); k.foto(o.img.fotos[i], X, Y, w, h, pedaco(o, i, w, h, this.p[i])); }
    k.retrato(ARTE_L / 2, b + r * .3, r, o.fundo); k.logo(b + v + pr); k.titulo({ ...t, y: b + v + pr + l }); k.cupom(e, m); } },
  uso: { tipo: 'story', texto: 'Olha ele separando sozinho', fundo: '#E9DFCF', n: 1, ex: ['fotografo2'], p: [{ px: 50, py: 29 }], f(k, o) {
    const { s, e, m, r, cor, fim } = regua(k, o), i = o.img.grade, v = s ? 20 : 12, l = o.logo ? 24 + (s ? 12 : 7) : 0, pr = r && r / 2 - 10, t = { max: s ? 104 : 50, tam: s ? 27.5 : 22, larg: s ? 236 : 210, cor }, hT = k.mede(t), b = fim - hT - l - v - pr, L = s ? 200 : 126, h = i ? L * i.naturalHeight / i.naturalWidth : L * .62, y = b - h - 3, H = y + h * .56, x = (ARTE_L - L) / 2;
    k.fundo(o.fundo); k.foto(o.img.fotos[0], 0, 0, ARTE_L, H, pedaco(o, 0, ARTE_L, H, null, { ve: y })); k.caixaR(x - 3, y - 3, L + 6, h + 6, 8, '#1B1917', ['#3A352E', .8]); if (i) k.dentro(c => c.roundRect(x, y, L, h, 5), () => k.c.drawImage(i, x, y, L, h));
    k.retrato(ARTE_L / 2, b - 8, r, o.fundo); k.logo(b + v + pr); k.titulo({ ...t, y: b + v + pr + l }); k.cupom(e, m); } },
  mosaico: { tipo: 'feed', texto: 'O meu estilo, em todas as fotos', fundo: '#F3EDE2', n: 4, ex: ['gestante', 'parede2', 'bai5', 'terno'], p: [{ px: 42, py: 5, zoom: 1.6 }, { px: 42, py: 75, zoom: 1.5 }, { px: 50, py: 8 }, { px: 50, py: 6, zoom: 1.7 }], f(k, o) {
    const { s, e, m, r, cor, fim } = regua(k, o), v = s ? 22 : 14, pr = r && r / 2 - 2, t = { max: s ? 104 : 54, tam: s ? 29.5 : 24, cor }, hT = k.mede(t), b = fim - hT - v - pr, w = 133.5, h = (b - 3) / 2; k.fundo(o.fundo);
    for (let i = 0; i < 4; i++) k.foto(o.img.fotos[i], (i % 2) * 136.5, i > 1 ? h + 3 : 0, w, h, pedaco(o, i, w, h, this.p[i]));
    if (o.logo) { const c = k.c; c.beginPath(); c.arc(ARTE_L / 2, b / 2, 23, 0, 7); c.fillStyle = o.fundo; c.fill(); k.logo(b / 2 - 10.4, 26); } k.retrato(ARTE_L / 2, b, r, o.fundo); k.titulo({ ...t, y: b + v + pr }); k.cupom(e, m); } },
  cinema: { tipo: 'feed', texto: 'O programa que eu uso todo dia', fundo: '#23201C', n: 1, ex: ['fotografa'], p: [{ px: 60, py: 28 }], f(k, o) {
    const { s, e, m, r, cor, ini } = regua(k, o), v = s ? 24 : 12, t = { max: s ? 110 : 54, tam: s ? 33 : 25, cor }, hT = k.mede(t), y = Math.max(ini + hT + v, s ? 150 : 0), pe = (o.cupom ? 45 : 14) + 2 * (s ? 34 : 16) + r / 2, h = Math.min(k.H - pe - y, s ? 226 : 160);
    k.fundo(o.fundo); k.logo(m); k.titulo({ ...t, y: ini + (y - v - ini - hT) / 2 }); k.foto(o.img.fotos[0], 0, y, ARTE_L, h, pedaco(o, 0, ARTE_L, h, null, { ve: h - r / 2 })); k.retrato(ARTE_L / 2, y + h, r, o.fundo);
    const livre = k.H - y - h - r / 2; if (o.cupom) k.cupom(e, (livre - 45) / 2); else k.frase(o.nome, y + h + r / 2 + livre / 2 + 4.5, 13, cor); } },
  quadro: { tipo: 'feed', texto: 'Entreguei antes do prazo', fundo: '#FFFFFF', n: 1, ex: ['parede2'], p: [{ px: 41, py: 60, zoom: 1.25 }], f(k, o) {
    const { s, e, m, r, cor, fio, ini, fim } = regua(k, o), d = s ? 12 : 9, v = s ? 22 : 15, pr = r && r / 2, t = { max: s ? 84 : 46, tam: s ? 29 : 22, larg: 210, cor }, hT = k.mede(t), I = ini + (s ? 12 : 8), F = fim - (s ? 10 : 5), w = s ? 190 : 196, h = F - I - hT - v - pr, x = (ARTE_L - w) / 2;
    k.fundo(o.fundo); k.caixaR(d, d, ARTE_L - 2 * d, k.H - 2 * d, 0, null, [fio, 1]); k.logo(m + (s ? 6 : 3)); k.caixaR(x - 5, I - 5, w + 10, h + 10, 0, null, [fio, 1]); k.foto(o.img.fotos[0], x, I, w, h, pedaco(o, 0, w, h, null, { ve: h - r / 2 })); k.retrato(ARTE_L / 2, I + h + 3, r, o.fundo); k.titulo({ ...t, y: I + h + v + pr }); k.cupom(e, m + (s ? 8 : 5)); } },
  capsulas: { tipo: 'feed', texto: 'Seleção e edição no mesmo lugar', fundo: '#C9C5BE', n: 3, ex: ['gestante', 'terno', 'bai4'], p: [{ px: 45, py: 10, zoom: 1.3 }, { px: 50, py: 10, zoom: 1.3 }, { px: 50, py: 50, zoom: 1.35 }], f(k, o) {
    const { s, e, m, r, cor, ini, fim } = regua(k, o), v = s ? 24 : 14, t = { max: s ? 104 : 54, tam: s ? 31 : 24, cor }, hT = k.mede(t), w = s ? 70 : 66, g = s ? 12 : 14, x = (ARTE_L - 3 * w - 2 * g) / 2, h = Math.min(fim - r / 2 - ini - hT - v, w * 3.6), y = ini + (fim - r / 2 - ini - hT - v - h) / 2;
    k.fundo(o.fundo); k.logo(m); k.titulo({ ...t, y }); for (let i = 0; i < 3; i++) { const X = x + i * (w + g), Y = y + hT + v; k.dentro(q => q.roundRect(X, Y, w, h, w / 2), () => k.foto(o.img.fotos[i], X, Y, w, h, pedaco(o, i, w, h, this.p[i], { ve: h * .8 }))); } k.retrato(ARTE_L / 2, y + hT + v + h, r, o.fundo); k.cupom(e, m); } },
};
const soMeu = o => ({ fx: o.pos.fx, fy: o.pos.fy, zoom: o.pos.zoom });
function lado(k, o, pe) {
  const h = k.H - pe, e = claro(o.fundo), a = o.img.fotos[1], d = o.img.fotos[0], c = k.c; k.fundo(o.fundo);
  const meio = (i, x, f) => k.dentro(q => q.rect(x, 0, 135, h), () => f.call(k, i, x, 0, 135, h, o.pos)); meio(a || d, 0, a ? k.foto : k.apagada); meio(d, 135, k.foto);
  c.fillStyle = o.fundo; c.fillRect(134, 0, 2, h); k.etiqueta('Antes', 67, h - 37, false); k.etiqueta('Depois', 203, h - 37, true);
  if (o.texto) k.titulo({ y: h + 14, max: pe - (o.cupom ? 78 : 28), tam: 25, cor: e ? TINTA : CREME }); k.cupom(e, o.texto ? 15 : 23);
}
/** As medidas que os modelos de baixo dividem. ini e fim: o espaço livre entre a logo e o cupom (sem eles, o desenho cresce);
 * r: o tamanho do retrato, ou 0; fio: a cor do traço fino. */
function regua(k, o) {
  const s = k.H > 400, e = claro(o.fundo), m = s ? 24 : 16;
  return { s, e, m, cor: e ? TINTA : CREME, fio: e ? 'rgba(35,32,28,.5)' : 'rgba(247,242,233,.55)', r: o.retrato && o.img.retrato ? (s ? 52 : 40) : 0, ini: o.logo ? (s ? 62 : 49) : s ? 34 : 22, fim: k.H - (o.cupom ? m + 45 + (s ? 20 : 12) : s ? 34 : 22) };
}
/** O pedaço da foto `i` numa janela w x h. Foto de exemplo: o que está em `p`. Foto da pessoa: o rosto (quase sempre no terço de
 * cima) fica no meio da parte que se vê, mesmo quando a janela é baixinha. `ve`: a altura que se vê, quando algo cobre o pé da
 * janela; `mx`: onde fica o meio da foto (0 a 1), quando a página corta a janela; `z`: zoom. O dedo só mexe na primeira foto. */
function pedaco(o, i, w, h, p, { ve = h, mx = .5, z = 1 } = {}) {
  const img = o.img.fotos[i], dedo = i ? { zoom: z } : soMeu(o); if (!img || !o.fotos?.[i]) return !i ? o.pos : (!o.ex && p) || {};
  const iw = img.naturalWidth, ih = img.naturalHeight, c = Math.max(w / iw, h / ih) * (dedo.zoom || 1), em = (t, j, a) => t * c - j > 1 ? Math.max(0, Math.min(1, a / (t * c - j))) * 100 : 50;
  return { px: em(iw, w, iw * c * .5 - w * mx), py: em(ih, h, ih * c * (ih > iw ? .24 : .36) - ve * .46), ...dedo };
}

/** Desenha um modelo num canvas. `meu`: o que a pessoa escolheu (texto, fotos, cor…; `ex` e `p` trocam as fotos de exemplo e o
 * pedaço delas, para o mesmo desenho aparecer com outra cara); `quem`: nome, cupom, link, retrato. */
async function desenhar(canvas, id, meu, quem, largura = 1080) {
  const m = MODELOS[id], tipo = meu.tipo || m.tipo, H = ALTURA[tipo], z = largura / ARTE_L;
  const ex = meu.ex || m.ex, srcs = [...Array(m.n)].map((_, i) => m.par ? (i === 0 ? meu.fotos?.[0] || exemplo(ex[0]) : meu.fotos?.[1] || '') : meu.fotos?.[i] || exemplo(ex[i % ex.length]));
  const [fotos, logo, grade, revelar, papel, retrato] = await Promise.all([Promise.all(srcs.map(imagem)), imagem('logo.png'), imagem(exemplo('app-grade')), imagem(exemplo('app-rev22')), imagem(exemplo('papel')), imagem(quem.retrato)]);
  await Promise.all(['400 20px Alice', '500 20px Raleway', '600 20px Raleway', '500 20px Inter', '600 20px Inter', '700 20px Inter'].map(f => document.fonts.load(f, 'Aãç').catch(() => 0)));
  canvas.width = Math.round(largura); canvas.height = Math.round(H * z);
  const ctx = canvas.getContext('2d'); ctx.setTransform(z, 0, 0, z, 0, 0); ctx.imageSmoothingQuality = 'high';
  const propria = !!meu.fotos?.[0], nome = quem.nome;
  const o = { fonte: 'Alice', tam: 1, tx: 0, ty: 0, cupom: true, logo: true, retrato: false, ...meu, texto: meu.texto ?? m.texto, fundo: meu.fundo || m.fundo, nome, iniciais: quem.iniciais, codigo: quem.codigo, link: quem.link, escala: z, propria,
    pos: { ...(propria ? { px: 50, py: 14 } : meu.p || m.p?.[0]), fx: meu.fx || 0, fy: meu.fy || 0, zoom: (propria ? 1 : (meu.p || m.p?.[0])?.zoom || 1) * (meu.zoom || 1) }, img: { fotos, logo, grade, revelar, papel, retrato } };
  const k = new Folha(ctx, H, o); m.f(k, o); k.fim?.(); canvas.caixas = k.caixas; return canvas;
}
/** O que falta para baixar: o "antes" tem que ser a foto de antes de verdade. */
const faltaNaArte = (id, meu) => MODELOS[id].par && (!meu.fotos?.[0] || !meu.fotos?.[1]) ? 'Escolha a foto de antes e a de depois.' : '';
