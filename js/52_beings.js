'use strict';
/* Eeuwenland – art part 3: people, animals, tools, effects, flags.
   People are colour-coded: a pixel is [shade, material*16, 0, 255]; the shader fills in each person's own colours.
   Heads and bodies are drawn by hand as pixel maps, arms and legs are posed joint by joint. Everyone faces right. */

/* ------------------------------------------------------------------ code letters: material + shade */
const ART_MAT = {
  S: [1, 139], s: [1, 123], d: [1, 98], e: [1, 72], r: [1, 108], H: [2, 160], h: [2, 128], j: [2, 86], J: [2, 58], M: [3, 164], m: [3, 128], n: [3, 92], N: [3, 64], C: [4, 164], c: [4, 128], b: [4, 92], B: [4, 64],
  L: [5, 164], l: [5, 128], k: [5, 90], K: [5, 62], I: [6, 190], i: [6, 138], u: [6, 90], w: [7, 132], v: [7, 100], O: [8, 160], o: [8, 124], p: [8, 84], '#': [0, 128], x: [0, 100],
};
const ART_MPAL = (() => { const p = {}; for (const k in ART_MAT) p[k] = pxRGB(ART_MAT[k][1], ART_MAT[k][0] * 16, 0); return p; })();
const artShadeOf = (c, f) => pxRGB(clamp((c & 255) * f, 0, 255) | 0, c >> 8 & 255, 0);
/* put a part over the figure; where it covers something, a dark seam of the lower material stays visible */
function artPart(cv, part, X, Y, seam = 0.62) {
  if (seam) { const o = []; for (let y = -1; y <= part.h; y++) for (let x = -1; x <= part.w; x++) { if (part.get(x, y)) continue; const c = cv.get(X + x, Y + y); if (c && (part.get(x - 1, y) || part.get(x + 1, y) || part.get(x, y - 1) || part.get(x, y + 1))) o.push(X + x, Y + y, artShadeOf(c, seam)); } for (let i = 0; i < o.length; i += 3) cv.set(o[i], o[i + 1], o[i + 2]); }
  cv.blit(part, X, Y);
}
const artMapPart = rows => { const c = new PxCanvas(Math.max(...rows.map(r => r.length)), rows.length); c.map(rows, ART_MPAL); return c; };
/* a limb of w pixels thick through a few joints; keys = letters from light to dark; end = map for hand or foot */
function artMLimb(cv, pts, w, keys, end, ex = 0, ey = 0, seam = 0.62) {
  const p = new PxCanvas(48, 48), pal = [...keys].map(k => ART_MPAL[k]), N = pal.length;
  for (let i = 0; i + 1 < pts.length; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))), flat = Math.abs(x1 - x0) > Math.abs(y1 - y0) * 1.2; for (let k = 0; k <= n; k++) { const x = x0 + (x1 - x0) * k / n, y = y0 + (y1 - y0) * k / n, a = -(w >> 1); for (let j = 0; j < w; j++) { const c = pal[j === 0 ? 0 : j === w - 1 ? N - 1 : Math.min(N - 1, 1)]; flat ? p.set(Math.round(x), Math.round(y) + a + j, c) : p.set(Math.round(x) + a + j, Math.round(y), c); } } }
  if (end) { const [x, y] = pts[pts.length - 1]; p.map(end, ART_MPAL, Math.round(x) + ex, Math.round(y) + ey); } artPart(cv, p, 0, 0, seam);
}
/* closed line round the figure in a dark tone of whatever it touches */
function artMOutline(cv) { const o = []; for (let y = 0; y < cv.h; y++) for (let x = 0; x < cv.w; x++) { if (cv.get(x, y)) continue; const u = cv.get(x, y - 1), l = cv.get(x - 1, y), d = cv.get(x, y + 1), r = cv.get(x + 1, y), c = u || l || d || r; if (c) { const m = c >> 8 & 255; o.push(x, y, m === 0 ? c : pxRGB(m === 112 ? 58 : m === 96 ? 52 : u || l ? 38 : 50, m, 0)); } } for (let i = 0; i < o.length; i += 3) cv.set(o[i], o[i + 1], o[i + 2]); }

/* ------------------------------------------------------------------ the figures
   head: map with its place hx,hy from the ground centre (hc = middle of the crown); body: map from the shoulders down, no arms;
   all without outline. sh = shoulder height, sx = [near, far] shoulder x, hip = hip height, hw = [near, far] hip x */
const ART_FIG = {
  '0m': { sh: 15, hip: 7, sx: [-4, 3], hw: [-2, 2], arm: 3, leg: 3, reach: 8, sleeve: 'Mmn', leg3: 'Llk', hand: ['Ss', 'sd'], boot: ['kKK.', 'kKKK'], hy: -25, hx: -5, hc: 5,
    head: ['...hHHhh..', '.hHHHHhhh.', 'hHHHhhhhhj', 'hHhhhhhhhj', 'hhhjsSSSsj', 'jhjsSSSSSs', 'jsd#SSS#Ss', '.sd#SSS#sS', '..dsSSSss.', '...dssdd..'],
    body: ['...sdd...', '.CCcccbb.', 'mMCCcbmnn', 'mMMMmmmnn', 'mMMmmmmnn', '.MMmmmnn.', '.LLlIilk.', '.MMmmmnn.', 'mMMmmmmnn', 'cCcCcbcbB'] },
  '0f': { sh: 14, hip: 7, sx: [-3, 2], hw: [-1, 2], arm: 2, leg: 2, reach: 8, sleeve: 'Mn', leg3: 'sd', hand: ['Ss', 'sd'], boot: ['kK.', 'kKK'], hy: -25, hx: -5, hc: 5, dress: 1, bx: -4,
    head: ['...hHHhh..', '.hHHHHhhh.', 'hHHHhhhhhj', 'hHhhjhhhhj', 'hHhjsSSShj', 'hhhsSSSSsj', 'hhd#SSS#Ss', 'hhd#SSS#ss', 'hHhdsrrsd.', 'hHh.dssd..', 'hhj.......', 'hHh.......', 'chb.......', '.hj.......', '.j........'],
    body: ['..sSSd..', '.MsSsdn.', '.MMSsnn.', '.MMmmnn.', '..MMmn..', '..CCcb..', '.MMmmnn.', '.MMMmmnn', 'mMMmmmnn', 'mMMmmmnnn', 'MMMmmnmnn', 'MMmmmnmmnn', 'cCcCcbcbcb'] },
  '1m': { sh: 18, hip: 9, sx: [-3, 2], hw: [-1, 2], arm: 2, leg: 2, reach: 9.5, sleeve: 'Mn', leg3: 'cb', hand: ['Ss', 'sd'], boot: ['kK.', 'kK.', 'kKK'], hy: -28, hx: -6, hc: 6,
    head: ['....hHHh...', '...hHHHhhh.', '..hHHhhhhhj', 'S.hHhhjhhhj', 'sSshjsSSSsj', '.sSdsSSSSs.', '..dd#SSS#s.', '..hd#SSS#S.', '..hHdsSSss.', '..hHhdssd..', '..hHh......', '..hhj......', '...hj......'],
    body: ['..sdd..', '.CCscbb', 'mMCcbnn', 'mMMcmnn', 'mMMmmnn', '.MMmmn.', '.CCIcb.', '.MMmmn.', 'mMMmmnn', 'mMmbmnn', 'cC.b.cb'] },
  '1f': { sh: 17, hip: 9, sx: [-3, 2], hw: [-1, 1], arm: 2, leg: 2, reach: 9.5, sleeve: 'Cb', leg3: 'sd', hand: ['Ss', 'sd'], boot: ['cb.', 'cbB'], hy: -28, hx: -6, hc: 6, dress: 1, bx: -4,
    head: ['....hHHh...', '...hHHHhhh.', '..hHHhhhhhj', 'S.hCcccbbbj', 'sSshjsSSSsj', '.sSdsSSSSs.', '..dd#SSS#s.', '..hd#SSS#s.', '.hHhdsrrs..', '.hHh.dsd...', '.hHh.......', '.hHhh......', '.hHhj......', '..hHj......', '..hhj......', '...hj......', '...j.......'],
    body: ['..sSd..', '.MsSsn.', '.MMsmn.', '.MMmnn.', '..Mmn..', '..CIb..', '.MMmnn.', '.MMmmn.', '.MMmmnn', 'mMMmmnn', 'mMMmmnn', 'mMMmmmnn', 'mMMmnmnn', 'MMMmnmnnn', 'MMmmnmmnn', 'cCcCcbcbb'] },
  '2m': { sh: 12, hip: 4, sx: [-5, 5], hw: [-3, 2], arm: 4, leg: 4, reach: 6.6, sleeve: 'Mmn', leg3: 'Llk', hand: ['Sss', 'Ssd', '.d.'], boot: ['kkKK.', 'kKKKK'], hy: -20, hx: -6, hc: 6, bx: -6,
    head: ['...hHHHhh...', '.hHHHHhhhhj.', 'hHHhhhhhhhhj', 'hhjsSSSSSSsj', 'hjHHHsSHHHsj', 'jds#SSSS#Ss.', 'jhdsSSSSSSSs', 'hHHHsSSsHHHj', 'hHHHHHHHHHhj', 'hHhHHhHHhHhj', '.HHhHHhHHhj.', '.hHhHHhHhhj.', '..hHhHhHhj..', '...hHIhhj...', '....hhjj....'],
    body: ['...ddddd....', '.MMMMmmmnnn.', 'MMMMmmmmmnnn', 'MMMmmmmmmnnn', 'MMMmmmmmmnnn', 'MMmmmmmmmnnn', 'LLLlIIIillkK', 'lllkIuIikkKK', 'MMmmmmmmnnnN', 'cCcCccbcbcbB'] },
  '2f': { sh: 11, hip: 4, sx: [-5, 4], hw: [-2, 2], arm: 3, leg: 3, reach: 6.2, sleeve: 'Mmn', leg3: 'Llk', hand: ['Ss', 'sd'], boot: ['kKK.', 'kKKK'], hy: -20, hx: -6, hc: 6, dress: 1, bx: -6,
    head: ['...hHHHhh...', '.hHHHhhhhhj.', 'hHHhhjhhhhhj', 'hHhjsSSSShhj', 'hhjsSSSSSShj', 'jds#SSSS#Ss.', '.ds#SSSS#SS.', 'chrsSSSSrssb', 'HhddsSrrsdhj', 'hHj.dsssdjHh', 'Hhj......hHj', 'hHj......Hhj', 'cbb......cbb', '.h........h.'],
    body: ['...dsssd....', '.MMssssmnn..', 'MMMCcccbnnn.', 'MMMCcccbnnn.', 'MMMCcccbbnn.', 'lLLLLIIlllkk', 'MMCCccccbnnn', 'MMCCccccbnnn', 'MMCCccccbbnn', 'nmbcbcbcbnnN'] },
  '3m': { sh: 17, hip: 8, sx: [-6, 4], hw: [-3, 2], arm: 4, leg: 4, reach: 10, sleeve: 'Ssd', leg3: 'Llk', hand: ['Sss.', 'Ssdd', '.dd.'], boot: ['kkKK.', 'kKKKK'], hy: -27, hx: -4, hc: 5, bx: -7, bare: 1,
    head: ['...hHj.....', '...hhj.....', '..shhjs....', '.sSSSSSss..', 'sSSSSSSSSs.', 'SSdddsSddd.', 'sSdw#SSw#ds', 'sSsssSSsSss', '.dwsSSSswsd', '.dwddddswd.', '..dssssddd.'],
    body: ['....ssdd......', '.kSSSSSsssdd..', 'SkkSSSsssddkd.', 'SSMkSSssddkmdd', 'SSMMkIIskkmmdd', 'sSMMmkkmmmnndd', '.dMMMmmmmnnnd.', '..MMmmmmmnnn..', '..lLLIuIllkk..', '..CCCcccbbb...', '.CCCccccbbbb..', '.CC.Ccc.bbb...'] },
  '3f': { sh: 16, hip: 8, sx: [-5, 3], hw: [-2, 2], arm: 3, leg: 3, reach: 9.4, sleeve: 'Ssd', leg3: 'Ssd', hand: ['Ss', 'sd'], boot: ['kKK.', 'kKKK', 'kKKK'], hy: -27, hx: -5, hc: 6, bx: -5, bare: 1,
    head: ['.hHhj......', 'hHHhhjj....', 'hHjhhhhhj..', 'hhjsSSSSss.', 'hHSSSSSSSs.', 'hhSjjsSjjs.', 'hhIsw#SSw#s', 'hHssssSSsss', 'hH.dwsSSwd.', 'hh.ddrrrd..', 'jh..dddd...', '.hj........', '.hj........', '..j........'],
    body: ['...ssd....', '.SSSSsddd.', 'SkSSSssdkd', 'SMMMmmmnnd', '.MMMmmmnn.', '.dSSSssdd.', '..SSSssd..', '.LLlIilkk.', '.CCCccbbb.', 'CCCcccbbbb', 'CCcCccbcbb', 'C.cC.cb.b.'] },
  '4m': { sh: 9, hip: 3, sx: [-4, 3], hw: [-2, 2], arm: 3, leg: 3, reach: 5.4, sleeve: 'Mmn', leg3: 'Llk', hand: ['Ss', 'sd'], boot: ['kKKK'], hy: -21, hx: -5, hc: 4, bx: -4,
    head: ['...c.......', '..Ccb......', '..CCcb.....', '..CCccb....', '.CCCccb....', '.CCcccbb...', 'CCCccccbb..', 'CCccccccbb.', 'BbbbbbbbbB.', '.hs#SSS#Ss.', 'hhdsSSSSSSs', 'hHHrSSSrHh.', 'hHHHHHHHHh.', '.HHhHHHhHj.', '.hHHhHhHhj.', '..hHHHhhj..', '...hHhj....', '....hj.....'],
    body: ['...sdd...', '.MMmmmnn.', 'MMMmmmmnn', 'MMMmmmmnn', 'LLlIIllkk', 'MMmmmmnnn', 'MMmmmnnnN'] },
  '4f': { sh: 9, hip: 3, sx: [-4, 3], hw: [-2, 1], arm: 2, leg: 2, reach: 5.4, sleeve: 'Mn', leg3: 'Lk', hand: ['Ss', 'sd'], boot: ['kKK'], hy: -21, hx: -5, hc: 4, dress: 1, bx: -4,
    head: ['..c........', '.CCb.......', '.CCcb......', '.CCccb.....', '..CCcb.....', '.CCcccb....', '.CCccccbb..', 'CCccccccbb.', 'BbbbbbbbbB.', 'hhjhhhhhjj.', 'hHs#SSS#sh.', 'hHs#SSS#Sj.', 'Hhr.sSS.rHh', 'hHdsSrrsdhj', 'Hhj.dsd..Hj', 'hHj......hj', 'cb.......b.'],
    body: ['...sSd...', '.MMsSmnn.', 'MMMCcbnnn', 'MMMCcbnnn', 'MMCCccbnn', 'MMCCccbnnn', 'nmbcbcbnnn'] },
};
/* children: big heads on small bodies */
const ART_KID = {
  0: { sh: 7, hip: 3, sx: [-3, 2], hw: [-1, 1], arm: 2, leg: 2, reach: 4.6, sleeve: 'Mn', leg3: 'Lk', hand: ['Ss'], boot: ['KKK'], hy: -16, hx: -4, hc: 4, bx: -3, head: ['..hHHhh..', '.hHHhhhh.', 'hHHhhhhhj', 'hHhjsSShj', 'hhjsSSSSj', 'jd#SSS#Ss', '.d#SSS#s.', '.rsSSSsr.', '..dssd...'], body: ['..sdd..', '.MMmmn.', 'MMmmmnn', 'MMmmmnn', 'CCcccbb', 'MMmmmnn'] },
  1: { sh: 8, hip: 4, sx: [-3, 2], hw: [-1, 1], arm: 2, leg: 2, reach: 5, sleeve: 'Mn', leg3: 'cb', hand: ['Ss'], boot: ['KKK'], hy: -17, hx: -5, hc: 5, bx: -3, head: ['...hHHhh..', '..hHHhhhh.', '.hHHhhhhhj', 'S.HhjsSShj', 'sSsjsSSSs.', '.sd#SSS#s.', '.hd#SSS#s.', '.hhrSSSr..', '.hj.dsd...', '..j.......'], body: ['..sdd..', '.MMmmn.', 'MMmmmnn', 'MMcccnn', 'MMmmmnn', 'cCcCcbb'] },
  2: { sh: 6, hip: 2, sx: [-3, 3], hw: [-2, 1], arm: 2, leg: 3, reach: 3.8, sleeve: 'Mn', leg3: 'Llk', hand: ['Ss'], boot: ['KKKK'], hy: -14, hx: -5, hc: 5, bx: -4, head: ['..h.hHhh..', '.hHHHhhhh.', 'hHHhhhhhhj', 'hHhsSSSShj', 'hjs#SSS#Ss', '.ds#SSS#SS', '.drsSSSsrs', '..ddsssd..'], body: ['..ssdd...', '.MMmmmnn.', 'MMMmmmnnn', 'LLlIIllkk', 'MMmmmmnnn'] },
  3: { sh: 7, hip: 3, sx: [-4, 3], hw: [-2, 1], arm: 2, leg: 2, reach: 4.8, sleeve: 'Sd', leg3: 'Sd', hand: ['Ss'], boot: ['KKK'], hy: -16, hx: -4, hc: 4, bx: -4, bare: 1, head: ['....hj...', '...hhj...', '.sSSSSss.', 'sSSSSSSSs', 'SsddsSdds', 'sSw#SSw#s', 'ssssSSsss', '.dwsSSwd.', '..ddrdd..'], body: ['..ssdd..', '.kSSsdd.', 'SSkSsdkd', '.SSkkdd.', '.LLIlkk.', '.CCccbb.', '.C.Cb.b.'] },
  4: { sh: 5, hip: 2, sx: [-3, 2], hw: [-1, 1], arm: 2, leg: 2, reach: 3.4, sleeve: 'Mn', leg3: 'Lk', hand: ['S'], boot: ['KKK'], hy: -14, hx: -4, hc: 3, bx: -3, head: ['..c......', '..Cb.....', '.CCcb....', '.CCccb...', 'CCccccb..', 'BbbbbbbB.', 'hs#SS#Ss.', 'hd#SS#SSs', '.rsSSSrs.', '..dssd...'], body: ['..sdd..', 'MMmmmnn', 'MMmmmnn', 'LLIllkk', 'MMmmnnn'] },
};
/* poses: near arm [elbow, hand], far arm, near leg [knee, foot], far leg (from the ground centre), body shift */
function artPose(F, p) {
  const s = F.sh, h = F.hip, [na, fa] = F.sx, [nl, fl] = F.hw, r = F.reach / 8, q = Math.min(1, h / 7), o = { dx: 0, dy: 0, hx: 0, hy: 0, hand: 1 };
  o.nl = [[nl, -h / 2], [nl, -1]]; o.fl = [[fl, -h / 2], [fl, -1]]; o.na = [[na - 0.6, -s + 4 * r], [na - 0.4, -s + 7 * r]]; o.fa = [[fa + 1.4, -s + 4 * r], [fa + 1.6, -s + 7 * r]];
  if (p === 'w0') { o.nl = [[nl + 2 * q, -h / 2], [nl + 4 * q, -1]]; o.fl = [[fl - 2 * q, -h / 2], [fl - 5 * q, -1 - q]]; o.na = [[na - 2 * r, -s + 4 * r], [na - 3.4 * r, -s + 6 * r]]; o.fa = [[fa + 2 * r, -s + 4 * r], [fa + 4 * r, -s + 6 * r]]; }
  if (p === 'w1') { o.dy = -1; o.nl = [[nl + 1, -h / 2], [nl + 1, -1]]; o.fl = [[fl, -h / 2], [fl - 3 * q, -1 - 2 * q]]; }
  if (p === 'w2') { o.nl = [[nl, -h / 2], [nl - 3 * q, -1 - q]]; o.fl = [[fl + 1, -h / 2], [fl + 3 * q, -1]]; o.na = [[na + 1, -s + 4 * r], [na + 4 * r, -s + 6 * r]]; o.fa = [[fa + 0.6, -s + 4 * r], [fa - 1, -s + 6 * r]]; }
  if (p === 'w3') { o.dy = -1; o.nl = [[nl + 1, -h / 2], [nl - 2 * q, -1 - 2 * q]]; o.fl = [[fl - 1, -h / 2], [fl - 1, -1]]; }
  if (p === 'k0') { const e = F.hx + F.head[5].length + 1; o.dx = -1; o.nl = [[nl - 1, -h / 2], [nl - 2, -1]]; o.fl = [[fl + 1, -h / 2], [fl + 2, -1]]; o.na = [[(na + e) / 2, -s + 2.4 * r], [e - 0.5, -s + 1 * r], [e + 1.5, -s - 4.6 * r]]; o.fa = [[e, -s + 1], [e + 1.5, -s - 3 * r]]; o.hand = 2; }
  if (p === 'k1') { o.dx = 1; o.hy = 1; o.nl = [[nl - 1, -h / 2], [nl - 3 * q, -1]]; o.fl = [[fl + 1, -h / 2], [fl + 2, -1]]; o.na = [[na + 3 * r, -s + 4 * r], [na + 9 * r, -s + 5.4 * r]]; o.fa = [[fa + 3 * r, -s + 4 * r], [fa + 5 * r, -s + 5.6 * r]]; o.hand = 2; }
  if (p === 'd0') { const L = F.hx - 1.4, R = F.hx + F.head[4].length + 1; o.dy = -1; o.nl = [[nl - 1, -h / 2], [nl - 2, -1]]; o.fl = [[fl + 1, -h / 2], [fl + 2, -2]]; o.na = [[L, -s - 1], [L - 0.4, -s - 7 * r]]; o.fa = [[R, -s - 1], [R + 0.4, -s - 7 * r]]; }
  if (p === 's0') { o.dy = Math.max(1, h - 2); o.sit = 1; o.nl = [[nl + 5 * q, -3 - q], [nl + 5 + 3 * q, -1]]; o.fl = [[fl + 4 * q, -3 - q], [fl + 4 + 2 * q, -1]]; o.na = [[na, -s + 4 * r], [na + 5 * r, -s + 6 * r]]; o.fa = [[fa + 2, -s + 4 * r], [fa + 3, -s + 6 * r]]; }
  if (p === 'r0') { o.dy = Math.max(1, h - 3); o.kneel = 1; o.hy = 1; o.hx = 1; o.nl = [[nl + 4 * q, -2], [nl - 3, -1]]; o.fl = [[fl + 3 * q, -2], [fl - 2, -1]]; const e = F.hx + F.head[5].length - 1; o.na = [[na + 1, -s + 4.4 * r], [e - 1, -s + 3 * r]]; o.fa = [[fa + 2, -s + 4 * r], [e, -s + 2 * r]]; o.eyes = 1; }
  return o;
}
const artShutEyes = F => F.head.map((r, i) => { const next = F.head[i + 1] && F.head[i + 1].includes('#'); return r.replace(/w#/g, 'ee').replace(/#/g, next ? 's' : 'e'); });
function artPerson(F, p) {
  if (p === 'z0') return artSleeper(F);
  const cv = new PxCanvas(52, 48), X = 23, G = 43, o = artPose(F, p), bx = X + o.dx, by = G + o.dy, low = o.sit || o.kneel, k3 = F.dress && low ? F.dress && F.sleeve[0] === 'C' ? 'Mmn' : 'Mmn' : F.leg3;
  const leg = (hx, L, far) => { const w = F.dress && low ? 4 : F.leg, keys = far ? k3.slice(1) + k3[k3.length - 1] : k3, pts = low ? [[hx + X, by - F.hip + 2]] : [[hx + bx, by - F.hip]]; for (const q of L) pts.push([q[0] + X, G + q[1]]); artMLimb(cv, pts, w, keys, F.boot, -(F.leg >> 1), -F.boot.length + 1, 0.7); };
  const arm = (sx, A, far) => { const k = F.sleeve, pts = [[sx + bx, by - F.sh + 1]]; for (const q of A) pts.push([q[0] + bx, by + q[1]]); artMLimb(cv, pts, F.arm, far ? k.slice(1) + k[k.length - 1] : k, F.hand, -(F.hand[0].length >> 1), 0, far ? 0 : 0.6); };
  arm(F.sx[1], o.fa, 1); if (!F.dress || !low) { leg(F.hw[1], o.fl, 1); leg(F.hw[0], o.nl, 0); }
  const body = low ? F.body.slice(0, Math.min(F.body.length, F.sh - F.hip + 1)) : F.body; artPart(cv, artMapPart(body), bx + (F.bx === undefined ? -(F.body[2].length >> 1) : F.bx), by - F.sh - 1, 0); if (F.dress && low) { leg(F.hw[1], o.fl, 1); leg(F.hw[0], o.nl, 0); }
  const hd = o.eyes ? artShutEyes(F) : F.head, hx = bx + F.hx + o.hx, hy = by + F.hy + o.hy; artPart(cv, artMapPart(hd), hx, hy, 0.7); arm(F.sx[0], o.na, 0); artMOutline(cv);
  const H = o.hand === 2 ? o.na[o.na.length - 1] : o.fa[o.fa.length - 1]; cv.meta = { head: [hx + F.hc, hy], hand: [Math.round(H[0]) + bx, by + Math.round(H[1]) + 1] }; cv.ax = X; cv.ay = G; return cv;
}
/* asleep: lying on the back, head on a bundle, a blanket with the body showing through and one arm on top */
function artSleeper(F) {
  const cv = new PxCanvas(52, 48), G = 43, all = artShutEyes(F), hd = all.slice(0, Math.min(all.length, 13)), h = hd.length, w = Math.max(...hd.map(r => r.length)), turned = []; for (let y = 0; y < w; y++) { let s = ''; for (let x = 0; x < h; x++) s += (hd[x][w - 1 - y] || '.'); turned.push(s); }   // quarter turn: face up, crown to the left
  const L = Math.round(F.sh * 1.05 + 4), x0 = 9, th = F.sh > 9 ? F.arm + F.leg + 1 : 5, n0 = Math.min(h, 11) - 1; cv.map(['..LLll..', '.LLlllk.', 'llllkkkK'], ART_MPAL, x0 - 2, G - 2); cv.blit(artMapPart(turned), x0, G - w);
  const bl = new PxCanvas(52, 48); for (let i = 0; i < L; i++) {   // chest, slope of the legs, toes, round end
    const t = i / (L - 1), end = L - 1 - i, hh = Math.max(1, Math.round(th * (1 - 0.3 * smooth(0.3, 0.75, t)) + (t > 0.8 && end > 1 ? 1.3 : 0) - (end < 3 ? [th * 0.55, 1.6, 0.4][end] : 0) - (i === 0 ? 1 : 0)));
    for (let j = 0; j < hh; j++) { const v = (j + 0.5) / hh, f = (i + j * 1.7) % 8; bl.set(x0 + n0 + i, G - j, ART_MPAL[j === hh - 1 && i ? 'C' : i < 2 ? 'C' : j === 0 ? 'b' : f < 1.2 && v < 0.8 ? 'b' : v > 0.7 ? 'C' : 'c']); }
  }
  artPart(cv, bl, 0, 0, 0.6); const y = G - th + 1; artMLimb(cv, [[x0 + n0 + 1, y], [x0 + n0 + 3 + F.sh * 0.3, y]], Math.min(3, F.arm), F.sleeve, ['Ss', 'sd'], 1, -1, 0.7); artMOutline(cv); cv.meta = { head: [x0, G - w], hand: [x0 + h + 2, G - 3] }; cv.ax = x0 + ((h + L) >> 1) - 1; cv.ay = G; return cv;
}
const ART_POSES = ['a0', 'w0', 'w1', 'w2', 'w3', 'k0', 'k1', 's0', 'z0', 'd0', 'r0'], ART_KPOSES = ['a0', 'w0', 'w1', 'w2', 'w3', 'z0', 'd0', 's0'];
function artPeople(add) {
  for (const k in ART_FIG) for (const p of ART_POSES) { const c = artPerson(ART_FIG[k], p); add(`p_${k[0]}_${k[1]}_${p}`, c, c.ax, c.ay, c.meta); }
  for (const k in ART_KID) for (const p of ART_KPOSES) { const c = artPerson(ART_KID[k], p); add(`c_${k}_${p}`, c, c.ax, c.ay, c.meta); }
}
function artBeings(add) { artPeople(add); }
