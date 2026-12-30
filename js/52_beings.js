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
/* ------------------------------------------------------------------ hats, tools, goods: ordinary colours, one letter per tone */
const ART_TPAL = {
  '#': pxHex('#2a1c30'), x: pxHex('#43303f'), w: pxHex('#fffaea'), W: pxHex('#d9d2c0'), v: pxHex('#a79f9a'),
  O: ARB.oak[5], o: ARB.oak[4], p: ARB.oak[3], q: ARB.oak[2], Q: ARB.oak[1], I: ARB.iron[5], i: ARB.iron[4], u: ARB.iron[3], U: ARB.iron[2], y: ARB.iron[1],
  G: ARB.gold[4], g: ARB.gold[3], f: ARB.gold[2], F: ARB.gold[1], R: ARB.red[4], r: ARB.red[3], t: ARB.red[2], T: ARB.red[1], B: ARB.blue[4], b: ARB.blue[3], n: ARB.blue[2], N: ARB.blue[1],
  L: ARB.leaf[4], l: ARB.leaf[3], k: ARB.leaf[2], K: ARB.leaf[1], S: ARB.thatch[5], s: ARB.thatch[4], a: ARB.thatch[3], A: ARB.thatch[2], H: ARB.hide[5], h: ARB.hide[4], j: ARB.hide[3], J: ARB.hide[2], C: ARB.copper[4], c: ARB.copper[3], d: ARB.copper[2], D: ARB.copper[1],
  P: pxHex('#f7b6c4'), e: pxHex('#e66f84'), E: pxHex('#a83a56'), M: ARB.stone[4], m: ARB.stone[3], z: ARB.stone[2], Z: ARB.stone[1], V: pxHex('#c9a5ec'), X: pxHex('#8a5fc0'), Y: ART_LAMP, 1: pxHex('#f3cba4'), 4: pxHex('#c98d63'),
};
/* [rows, anchor x, anchor y]; the anchor is a pixel of the map */
const ART_THINGS = {
  hat_crown: [['g...g...g', 'Gg.gGg.gf', 'GggGrGgff', 'GgrgggbgF', 'fffffffFF'], 4, 4],
  hat_helm: [['...IiiU...', '..IIiiuU..', '.IIiiiuuU.', '.IiiiiuuU.', 'gGgggffffF', '.iu....uU.', '.iU.......'], 5, 5],
  hat_hood: [['...XXX....', '..VXXXx...', '.VXXXXXx..', 'VXXXXXXXx.', 'VXXx##xXx.', 'VXX....XXx', 'VXx.....Xx', '.XX.....x.', '.XXx......', '..Xx......'], 5, 4],
  hat_straw: [['....SSsa....', '...SSssaA...', '...ssssaA...', '...rrrttT...', 'SSSSsssssaaA', '.AaaaaaaAAA.'], 5, 4],
  hat_miner: [['...CCcd...', '..CCcccd..', '.CCccccdD.', '.CccGYccD.', 'CCccgYcddD', '.DDDDDDDD.'], 5, 5],
  hat_wreath: [['.lL.eL.lL.', 'lLPlkLwlkL', 'kl.K.k.K.k'], 5, 1],
  t_axe: [['.iII..', 'iIIIo.', 'IIiuo.', 'IiuUp.', '.iUUo.', '....o.', '....o.', '....o.', '....p.', '....o.', '....o.', '....o.', '....o.', '....p.', '....q.'], 4, 11],
  t_pick: [['...IIiu...', '.IIiuuUUu.', 'Ii..oq..UU', 'I....o...U', '.....o....', '.....o....', '.....p....', '.....o....', '.....o....', '.....o....', '.....o....', '.....p....', '.....o....', '.....q....'], 5, 10],
  t_hammer: [['IIiiuU', 'IiiuuU', 'uuuUUy', '..oq..', '...o..', '...o..', '...o..', '...p..', '...o..', '...o..', '...o..', '...q..'], 3, 9],
  t_hoe: [['..oIi.', '..ouuU', '..o..U', '..o...', '..o...', '..p...', '..o...', '..o...', '..o...', '..o...', '..o...', '..p...', '..o...', '..o...', '..o...', '..q...'], 2, 11],
  t_sickle: [['..IIIi..', '.Ii..uU.', 'Ii....uU', 'I......U', '.......U', '......uU', '....uuU.', '....o...', '....p...', '....o...', '....q...'], 4, 9],
  t_sword: [['..I..', '.wIi.', '.wIi.', '.wIi.', '.wIi.', '.wIi.', '.wIi.', '.wIi.', '.wIi.', '.wIi.', 'gGgfF', '..q..', '..Q..', '..q..', '..g..'], 2, 12],
  t_spear: [['..I..', '.IIu.', '.IiU.', 'IIiuU', '.IiU.', '..g..', '..o..', '..o..', '..o..', '..o..', '..p..', '..o..', '..o..', '..o..', '..o..', '..o..', '..p..', '..o..', '..o..', '..o..', '..o..', '..p..', '..o..', '..q..'], 2, 15],
  t_bow: [['.ow...', '..ow..', '..owW.', '...oW.', '...oqW', '...oqW', '...oqW', '...oqW', '...ohW', '...hJW', '...ohW', '...oqW', '...oqW', '...oqW', '...oqW', '...oW.', '..owW.', '..ow..', '.ow...'], 3, 9],
  t_rod: [['........o', '........oW', '.......o..W', '.......o..W', '......o...W', '......p...W', '.....o....W', '.....o....W', '....o.....W', '....p.....W', '...o......W', '...o......r', '..o.......w', '..p........', '.o.........', '.h.........', '.J.........', 'q..........'], 1, 15],
  t_staff: [['..GGg..', '.G...g.', '.G.Y.f.', '.g...f.', '..gff..', '...o...', '...o...', '...o...', '...p...', '...o...', '...o...', '...o...', '...o...', '...p...', '...o...', '...o...', '...o...', '...o...', '...p...', '...o...', '...o...', '...o...', '...q...'], 3, 14],
  t_lute: [['..QQ...', '..oq...', '..oq...', '..oq...', '..oq...', '..oq...', '.OOop..', 'OOoopq.', 'Oo##opq', 'Oo##opq', 'OooopqQ', '.oopqQ.', '..pqQ..'], 3, 6],
  t_book: [['TrrrrrTT', 'rwwwwrtW', 'rrGrrrtW', 'rGgGrrtW', 'rrGrrrtW', 'rrrrrrtW', 'rwwwwrtW', 'TTTTTTTT', '.WWWWWWv'], 3, 5],
  t_cane: [['.ooo..', 'oq.oq.', 'o..oq.', '...oq.', '...oq.', '...oq.', '...oq.', '...oq.', '...oq.', '...oq.', '...oq.', '...oq.', '...pQ.'], 3, 2],
  t_mug: [['.wwww..', 'wWwwWW.', 'opopqII', 'opopq.I', 'uuuuU.I', 'opopqII', 'opopqU.', '.qqqQ..'], 2, 4],
  i_wood: [['....OoppQ...', '...OGoqppQ..', '...oogpqpQ..', '....qqppQQ..', '.OoppQOoppQ.', 'OGoqpOGoqppQ', 'oogpqoogpqpQ', '.qqpp.qqppQ.'], 6, 7],
  i_stone: [['...MMm....', '..MMmmz...', '.MMmmmzZ..', '.mmmmzzZMm', 'MMmzzzZMmz', 'MmmzZZMmzZ', 'zzzZZZzzZZ'], 5, 6],
  i_food: [['..o....q..', '.r.Lee.gg.', 'rRrlePegGg', 'rrtkeeegff', 'oOoOoOoOoq', 'qopqopqopQ', 'opqopqopqQ', '.QQQQQQQQ.'], 5, 7],
  i_fish: [['....BBb.....', '.BwwBBbbn.b.', 'B#wwBBbbbnbn', '.BWwwBBbn.n.', '...nBBn..bb.', '.Bw#BBBbbbn.', '..BWwwBbn.n.', '....nnn.....'], 5, 7],
  i_meat: [['......WW', '.....wWv', '..rRr.w.', '.rRRRrT.', 'rRPRrrtT', 'rRRrrttT', '.trrttT.', '..TTTT..'], 4, 7],
  i_iron: [['...cC.....', '..cCdz....', '.zmcddzZ..', 'mMmzzcCdZ.', 'mcCzzdDDZz', 'zdDZZZZzzZ', '.ZZZZZZZZ.'], 5, 6],
  i_gold: [['....G.....', '..GgGGg...', '.GwgfgGgF.', '.gGgFgwgF.', 'jgGgGgfgFJ', 'hjjjjjjjJJ', 'jjjjjjjJJ.', '.JJJJJJJ..'], 5, 7],
  i_tools: [['Ii..II...', 'IiU.IIo..', '.oq.uUp..', '..oqoq...', '...oqU...', 'oOoOoOoOq', 'qpqpqpqpQ', '.QQQQQQQ.'], 4, 7],
};
function artThing(rows, ax, ay, o = {}) { const w = Math.max(...rows.map(r => r.length)), cv = new PxCanvas(w + 4, rows.length + 4); cv.map(rows, o.pal || ART_TPAL, 2, 2); if (o.rim !== 0) cv.outline(o.k || 0.7, o.lit || 0.55); return [cv, ax + 2, ay + 2]; }

/* ------------------------------------------------------------------ speech balloons: icon of 12 x 10 inside a cream balloon */
const ART_BUB = {
  talk: ['............', '............', '............', '.##..##..##.', '.##..##..##.', '............', '............'],
  food: ['....QQQ.....', '..rRPRRrt...', '.rRPRRrrrt..', '.rRRRrrttt..', '..trrrttTv..', '...TttT.wWv.', '........vwWv', '.........vv.'],
  sleep: ['.....NNNNN..', '........N...', '.......N....', '......N.....', '.NNN.NNNNN..', '...N........', '..N.........', '.NNN........'],
  pray: ['.....gg.....', '.g...gg...g.', '..g......g..', '.....14.....', '....1144....', '....1144....', '...111444...', '..B111444n..', '..BB1144nn..', '..BBB..nnn..'],
  love: ['..ee...ee...', '.ePPe.eeeE..', '.ePeeeeeeE..', '.eeeeeeeeE..', '..eeeeeeE...', '...eeeeE....', '....eeE.....', '.....E......'],
  fight: ['.iu.....ui..', '.Iiu...uiI..', '..Iiu.uiI...', '...IiuiI....', '....IiI.....', '..gg.i.gg...', '...gq.qg....', '..qq...qq...', '.Q.......Q..'],
  build: ['..UuuuuuU...', '..uiiIIiu...', '..UuuuuuU...', '.....oq.....', '.....oq.....', '.....oq.....', '.....oq.....', '.....pQ.....'],
  wood: ['.....lL.....', '....lLLl....', '...klLLlk...', '..klllLLlk..', '..kklllllK..', '...KkkkkK...', '.....qQ.....', '.....qQ.....', '....qqQQ....'],
  coin: ['...FfffF....', '..fGGgggF...', '..fGgFggF...', '..fGgFggF...', '..fGgFggF...', '..fGgFggF...', '..fgggggF...', '...FFFFF....'],
  music: ['....XXXXX...', '....XXXXX...', '....X...X...', '....X...X...', '....X...X...', '..XXX.XXX...', '.XXXX.XXX...', '..XX..XX....'],
  sad: ['...gggggg...', '..GGgggggf..', '.GGggggggff.', '.Gg##gg##gf.', '.gggggggggf.', '.gggb##gggf.', '.ggb#gg#gff.', '..fbgggfff..', '...ffffff...'],
  idea: ['....GGGg....', '...GwGggf...', '...GGGggf...', '...GGgggf...', '....GggF....', '....uIiU....', '....uiuU....', '.....UU.....'],
  sick: ['...llllll...', '..LLlllllk..', '.LLllllllkk.', '.LlKllllKlk.', '.lKlKllKlKk.', '.llllllllkk.', '.lllKKKKlkk.', '..kKwwwwKk..', '...kkkkkk...'],
  crown: ['............', '.g...G...g..', '.Gg.GGg.gf..', '.GggGGgggf..', '.GrGgbggrf..', '.Ggggggggf..', '.FFFFFFFFF..'],
};
function artBubble(k) {
  const cv = new PxCanvas(20, 22), c = ARB.cream, f = [3, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 3];   // corner insets of the balloon
  for (let y = 0; y < 14; y++) for (let x = f[y]; x < 16 - f[y]; x++) cv.set(x + 2, y + 2, c[y > 11 ? 3 : x > 13 - f[y] ? 3 : 4]);
  cv.map(['4444', '444.', '43..', '3...'], { 3: c[3], 4: c[4] }, 6, 16); const I = ART_BUB[k]; cv.map(I, ART_TPAL, 4, 2 + Math.floor((14 - I.length) / 2)); cv.outline(1, 0.94, pxHex('#3a2a44')); return [cv, 6, 20];
}

/* ------------------------------------------------------------------ flags: pattern p, two frames of waving; codes 3 = main, 4 = second, 8 = pole */
function artFlagPix(p, u, v) {   // u,v in 0..1 -> second colour?
  if (p === 0) return v > 0.82; if (p === 1) return Math.abs(u - 0.4) < 0.11 || Math.abs(v - 0.5) < 0.15; if (p === 2) return ((v * 4.99) | 0) % 2 === 1; if (p === 3) return u + v > 0.72 && u + v < 1.22;
  if (p === 4) return Math.pow((u - 0.47) * 1.25, 2) + Math.pow(v - 0.5, 2) < 0.085; const q = u - Math.abs(v - 0.5) * 0.9; return (q > -0.02 && q < 0.2) || (q > 0.42 && q < 0.64);
}
function artFlag(p, f) {
  const cv = new PxCanvas(24, 34), X = 3, W = 16, H = 11; for (let y = 3; y <= 31; y++) { cv.set(X, y, ART_MPAL.O); cv.set(X + 1, y, ART_MPAL.p); } cv.set(X, 2, ART_MPAL.I); cv.set(X + 1, 2, ART_MPAL.i); cv.set(X, 1, ART_MPAL.i);
  for (let i = 0; i < W; i++) { const a = i / W * Math.PI * 2.1 + f * Math.PI, dy = Math.sin(a) * 1.5 * Math.min(1, i / 5) + i * 0.09, sl = Math.cos(a) * Math.min(1, i / 4); for (let j = 0; j < H; j++) { if (p === 5 && i > W - 4 && Math.abs(j - 5) < (i - W + 4) * 1.2) continue; const s2 = artFlagPix(p, i / (W - 1), j / (H - 1)), sh = 128 + sl * 34 - (j > H - 3 ? 18 : 0) + (j === 0 ? 14 : 0); cv.set(X + 2 + i, Math.round(4 + j + dy), pxRGB(clamp(sh, 60, 190) | 0, (s2 ? 4 : 3) * 16, 0)); } }
  artMOutline(cv); return [cv, X, 31];
}
function artBanner(p) {
  const cv = new PxCanvas(28, 48), X = 13; for (let y = 3; y <= 45; y++) { cv.set(X, y, ART_MPAL.O); cv.set(X + 1, y, ART_MPAL.p); } for (let x = 3; x < 25; x++) { cv.set(x, 6, ART_MPAL.O); cv.set(x, 7, ART_MPAL.p); } for (const [x, y] of [[2, 6], [25, 6], [13, 2], [14, 2]]) cv.set(x, y, ART_MPAL.I); cv.set(13, 1, ART_MPAL.i);
  for (let i = 0; i < 18; i++) { const n = 25 - Math.abs(((i + 3) % 6) - 3) * 1.6 | 0; for (let j = 0; j < n; j++) { const s2 = artFlagPix(p, i / 17, j / 25), e = i === 0 || i === 17 || j === 0, w = Math.sin(i * 0.75) * 16; cv.set(5 + i, 8 + j, pxRGB(clamp(136 - i * 2 + w - (j > n - 3 ? 26 : 0), 60, 190) | 0, (e ? !s2 : s2) ? 64 : 48, 0)); } }
  artMOutline(cv); return [cv, X, 45];
}
function artThings(add) {
  for (const k in ART_THINGS) { const [r, x, y] = ART_THINGS[k], a = artThing(r, x, y); add(k, a[0], a[1], a[2]); }
  const sh = artThing(['.IIIIiiu.', 'IMMCCcnnu', 'IMMCCcnnu', 'ICCCCcbbu', 'ICCCIibbu', 'ICCcIibbu', 'IMMCCcnnu', 'iMMCCcnnu', '.iMCCcnu.', '..iCCcu..', '...iiu...'], 4, 5, { pal: ART_MPAL, rim: 0 }); artMOutline(sh[0]); add('t_shield', sh[0], sh[1], sh[2]);
  for (const k in ART_BUB) add('bub_' + k, ...artBubble(k)); for (let p = 0; p < 6; p++) { for (let f = 0; f < 2; f++) add(`flag_${p}_${f}`, ...artFlag(p, f)); add('banner_' + p, ...artBanner(p)); }
}
/* ------------------------------------------------------------------ animals: drawn body and head, legs in a four-beat walk
   letters a..f = coat from dark to light; the rest has fixed colours */
const ART_FUR = { '#': pxHex('#241824'), w: pxHex('#fbf5e6'), W: pxHex('#d9cdbb'), p: pxHex('#e89a94'), P: pxHex('#b9686a'), k: pxHex('#4a3a42'), K: pxHex('#33262f'), o: pxHex('#cdb48a'), O: pxHex('#f0dcb0'), q: pxHex('#8f7452'), h: pxHex('#3a2a30'), H: pxHex('#5d4a4a'), y: pxHex('#f2d27a'), n: pxHex('#241824') };
const ART_BEAST = {
  schaap: { ramp: '#6d6070 #a3958f #cfc1ad #e9dfca #f8f3e4 #ffffff', bx: -11, by: -16, body: ['....deefeedd......', '..deefeefeeeddc...', '.deeefeeefeeeedc..', 'deefeeefeeefeeddc.', 'deeeefeeedeeeeedc.', 'ceedeeeeeeeedeedcb', 'cdeeeedeeeeeeeddcb', 'cddeeeeeedeeeddcb.', '.cdddeedddeeddccb.', '..ccdddccdddcccb..', '...bccccccccccb...'],
    head: ['..eef...', '.eeeeHH.', 'HHeHHHHH', '.HHHH#HH', '..HHHHHh', '..hHHHh.', '...hhh..'], hx: 4, hy: -16, graze: [1, 7], sleep: [1, 4], legs: [-7, -4, 2, 5], top: -6, lw: 2, leg: ['H', 'h'], hoof: 'n' },
  zwijn: { ramp: '#33262e #4e3a3b #6d5147 #8a6a55 #a98769 #c9a985', bx: -13, by: -17, body: ['.......cdeedcb..........', '.....bcdddeeedcb........', '...abcddddddeeddc.......', '..abcccddddddddddcb.....', '.abcccccddddddddccccb...', 'a.bccccccdddddccccccb...', 'a.bccccccccccccccccc....', 'a.abcccccccccccccccc....', '..abbcccccccccccbcb.....', '...abbbccccccccbbb......', '....abbbbbbbbbbb........'],
    head: ['.b.cb.....', 'bccdcb....', 'bcdddcc...', 'bcdd#dccb.', 'bccdddddcp', 'abcccddccP', '.abcwcccb.', '..abwbb...'], hx: 4, hy: -14, graze: [1, 5], sleep: [1, 4], legs: [-8, -5, 2, 5], top: -7, lw: 3, leg: ['b', 'a'], hoof: 'n' },
  hinde: { ramp: '#4a2c2e #754636 #a2683f #c48a52 #dfb074 #f2d6a4', bx: -13, by: -18, body: ['.cddeeedddddccb......', 'cddeefeefeedddccb....', 'wdeeeedeeeeeddddcc...', 'wcddefdeefdedddddcc..', 'wcdddddddddddddddcc..', '.bccdddddddddddccc...', '..bbccddddddddccb....', '...aabccccccccba.....', '.....abfffffba.......'],
    head: ['.e..e.....', 'ddd.dd....', '.bcddddd..', '..cdd#dddk', '..cddddffk', '..cddff...', '.bcdf.....', '.bcdf.....', 'bccdf.....', 'bccdd.....', 'bccdd.....'], hx: 3, hy: -26, headG: ['bccd......', 'bccdd.....', '.bccdd....', '..bccde...', '...bcddee.', '..edccdddd', '.dd.cdd#dd', '....ccdddk', '.....cdffk', '......cff.'], gx: 5, gy: -16, sleep: [0, 5], legs: [-10, -7, 2, 5], top: -11, lw: 2, leg: ['c', 'b'], hoof: 'n' },
  hert: { ramp: '#43262b #6b3f33 #95593a #b87845 #d59d62 #ecc890', bx: -14, by: -20, body: ['.cddeeeeddddddcb......', 'cddeeeedeeeeddddcb....', 'wdeeeeeeeeeedddddcc...', 'wcddeeeeeeeddddddccb..', 'wcddddddddddddddddcb..', '.bccdddddddddddddccb..', '.abbcccddddddddccbb...', '..aabbccccccccccb.....', '....aabfffffbba.......'],
    head: ['..O.......O..O.', '..o.O....Oo.O..', 'O.o.o..O.o.oo..', 'o.oo...o.ooo...', '.oqo...oqo.....', '..qoq.qoq......', '...qoqoq.......', '.e..bddb.......', '.dd.cdddd......', '..ddcdd#ddd....', '....cdddddfk...', '....bcdddffk...', '...bbcddff.....', '...bccddf......', '..bbccddf......', '..bbccddd......', '.bbbccddd......', '.bbcccddd......'], hx: 0, hy: -34, headG: ['bbccd..........', '.bbccdd........', '..bbccdd..O....', '...bbccddO..O..', '....bbcddqoo...', '.....bccddqo.O.', '....e.bcdddqoo.', '....dddcdddd...', '.......cdd#dd..', '.......bcdddfk.', '........bcdffk.', '..........cff..'], gx: 5, gy: -18, sleep: [-1, 6], legs: [-11, -8, 3, 6], top: -12, lw: 2, leg: ['c', 'b'], hoof: 'n' },
  koe: { ramp: '#3a2028 #5f3430 #874e36 #aa6e42 #c99257 #e6bf84', bx: -18, by: -22, body: ['.....cddeeedddddccb.......', '...cddeeeeedeeeddddcb.....', '..cddeeeddeeeeedddddccb...', '.bcddeddddddeddddddddccb..', '.bcdddddddddddddddcddccc..', 'bbcddddcddddddcddddcdcccb.', 'bbccdddcdddddccddddccccbb.', 'b.bccdcccddddccddcccccbbb.', 'b.bccccbccddcbccccbcccbb..', 'b..bcbcbbcccbbcbccbbcbbb..', 'b..bbabbabcbbabbcbabbbab..', 'a...ab.ab.ba.ab.ba.ab.ba..', 'aa...a..a..a..a..a..a..a..'],
    head: ['O............O', 'oO..........Oo', '.oOo..cd..oOo.', '..ooqdeeedqo..', '...cdeeeeed...', '.bbdeeeeedecb.', '..cddededede..', '..bcdd.dd.dc..', '..bcd#dd#ddd..', '..bcdcddcddd..', '...bcfffffc...', '...bffnffnf...', '....bfffff....'], hx: 4, hy: -24, graze: [2, 8], sleep: [0, 7], legs: [-14, -10, 1, 5], top: -9, lw: 4, leg: ['b', 'a'], hoof: 'n' },
  wolf: { ramp: '#33323f #50505f #737683 #979ba4 #bcc0c4 #dfe0dd', bx: -11, by: -16, body: ['..bccdddddccb.....', '.bcccdddddddccc...', 'bccccddddddddcccd.', 'bbccccdddddddddddd', '.bbcccccddddddddde', '..bbccccccccceeee.', '...abbccccceeee...', '.....abbbb........'],
    head: ['...b..b....', '..bcb.cb...', '..bccccc...', '.bccddcddc.', 'bccdd#ddddc', 'bccdddeeeen', 'bcddeeeeee.', '.cdeeee....', '..eeee.....'], hx: 4, hy: -20, graze: [1, 8], sleep: [0, 6], tail: ['bb......', 'bccb....', '.bccccb.', '..bcdddc', '...bcdde', '....bccd'], tx: -17, ty: -15, legs: [-8, -5, 3, 6], top: -9, lw: 2, leg: ['c', 'b'], hoof: 'b' },
  beer: { ramp: '#2f1e26 #4c3030 #6b4538 #8a5e45 #a97b57 #cda37a', bx: -18, by: -23, body: ['......bccddddccb..........', '....bccdddeeddddcb........', '..bccdddeeeeedddddcb......', '.bccddddeeeeeeddddddcb....', 'bbccdddddeeeeddddddddcc...', 'bbcccdddddddddddddddddcc..', 'bbccccdddddddddddddddccc..', 'abbccccdddddddddddddcccc..', 'abbcccccddddddddddcccccb..', 'aabbccccccddddddccccccbb..', '.aabbcccccccccccccccbbb...', '..aabbbcccccccccccbbbb....', '...aabbbbbbbbbbbbbbbb.....', '....aaabbbbbbbbbaaa.......'],
    head: ['.bb....bb....', 'bcdb..bcdb...', 'bcddccddcb...', '.cddddddddc..', 'bcddd#dddddc.', 'bcdddddeeeenn', 'bccddddeefeen', '.bccddeeefee.', '..bccdddeee..', '...bbcccc....'], hx: 5, hy: -22, graze: [2, 8], sleep: [1, 7], legs: [-13, -8, 3, 8], top: -9, lw: 5, leg: ['b', 'a'], hoof: 'a' },
};
const ART_RABBIT = {
  g0: ['......b.b...', '......dbdb..', '......rbrd..', '......dbdd..', '..bccccddd..', '.bcccccdddd.', 'bccccccd#dd.', 'wdccccccdddp', 'wbccccccddd.', '.bbccccbbd..', '..dddd..dd..'],
  w0: ['.....b.b....', '.....dbdb...', '.....rbrd...', '......dbdd..', '..bcccccddd.', '.bccccccd#dd', 'bcccccccdddp', 'wdcccccccdd.', 'wbccbccccd..', '.bbcc.bcd...', '..ddd..dd...'],
  w1: ['....bbbb....', '...bcccbbb..', '....bbddddd.', '.bccccccd#dd', 'bccccccccddp', 'wdccccccddd.', 'wbccccccccd.', 'bbccb...bccd', 'bdd.......dd'],
  w2: ['...bbbb.....', '..bcccbbb...', '...bbddddd..', 'bccccccd#dd.', 'wccccccccddp', 'wbcccccccdd.', '.bbcccccccc.', 'bccb....bccd', 'dd........dd'],
  w3: ['.....bbb....', '....bcccbb..', '.....bbdddd.', '..bccccd#dd.', '.bcccccccddp', 'bccccccccdd.', 'wdccccccccd.', 'wbbccccbccb.', '..bccb..bcd.', '..ddd....dd.'],
  z0: ['......bbbb..', '.....bcccb..', '..bcccccddd.', '.bccccccddde', 'bccccccdnndp', 'wdcccccccdd.', 'wbbcccccdd..', '.dddddddd...'],
};
function artBeast(k, pose) {
  const cv = new PxCanvas(64, 60), X = 31, G = 52;
  if (k === 'konijn') { const R = artRamp('#5a4238 #86664e #ac8a68 #cdb08a #e8d5b4 #fbf1dc'), p = { ...ART_FUR }; 'abcdef'.split('').forEach((c, i) => { p[c] = R[i]; }); p.r = pxHex('#e0a596'); const m = ART_RABBIT[pose]; cv.map(m, p, X - 6, G - m.length + 1 - (pose === 'w2' ? 3 : pose === 'w1' ? 1 : 0)); cv.outline(0.72, 0.6); return [cv, X, G]; }
  const B = ART_BEAST[k], R = artRamp(B.ramp), p = { ...ART_FUR }; 'abcdef'.split('').forEach((c, i) => { p[c] = R[i]; }); const f = pose[0] === 'w' ? +pose[1] : -1, z = pose === 'z0', g = pose === 'g0', low = z ? -B.top - 2 : 0, bob = f === 1 || f === 3 ? -1 : 0, col = c => p[c];
  const leg = (x, far, ph) => { const dx = f < 0 ? 0 : [2.4, 0, -2.4, 0][(f + ph) & 3], up = f >= 0 && ((f + ph) & 3) === 3 ? 2 : 0, c = col(B.leg[far ? 1 : 0]), h = -B.top, w = B.lw; const n = h * 2; for (let i = 0; i <= n; i++) { const t = i / n, xx = Math.round(X + x + dx * t * t + (up ? 1.4 * Math.sin(t * 3) : 0)), y = Math.round(G - h + bob + (h - bob - up) * t); for (let j = 0; j < w; j++) cv.set(xx + j, y, i >= n - 1 ? col(B.hoof) : j === w - 1 && w > 2 ? pxMix(c, PX_INK, 0.35) : c); } };
  if (!z) { leg(B.legs[1], 1, 2); leg(B.legs[3], 1, 0); } if (B.tail) cv.map(B.tail, p, X + B.tx, G + B.ty + low + bob + (z ? 1 : 0)); if (!z) { leg(B.legs[0], 0, 0); leg(B.legs[2], 0, 2); }
  cv.map(B.body, p, X + B.bx, G + B.by + low + bob); if (z) { for (const x of [B.legs[0], B.legs[2]]) { cv.rect(X + x, G - 1, B.lw + 4, 2, col(B.leg[0])); cv.rect(X + x + B.lw + 3, G - 1, 1, 2, col(B.hoof)); } }
  const H = g && B.headG ? B.headG : z ? B.head.map(r => r.replace(/#/g, 'b')) : B.head, hx = g && B.headG ? B.gx : B.hx + (g ? B.graze[0] : z ? B.sleep[0] : f === 0 || f === 2 ? 0 : 0), hy = g ? (B.headG ? B.gy : B.hy + B.graze[1]) : z ? B.hy + low - 0 + (B.sleep[1] >> 1) : B.hy + bob + (f === 2 ? 1 : 0);
  /* seam so the head stands clear of the body */
  const h = new PxCanvas(24, 24); h.map(H, p, 1, 1); const o = []; for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (!h.get(x, y)) { const c = cv.get(X + hx + x - 1, G + hy + y - 1); if (c && (h.get(x + 1, y) || h.get(x, y - 1))) o.push(X + hx + x - 1, G + hy + y - 1, pxMix(c, PX_INK, 0.42)); } for (let i = 0; i < o.length; i += 3) cv.set(o[i], o[i + 1], o[i + 2]); cv.blit(h, X + hx - 1, G + hy - 1);
  cv.outline(0.72, 0.58); return [cv, X, G];
}
const ART_BPOSE = ['w0', 'w1', 'w2', 'w3', 'g0', 'z0'];
function artBeasts(add) { for (const k of ['schaap', 'konijn', 'hert', 'hinde', 'zwijn', 'koe', 'wolf', 'beer']) for (const p of ART_BPOSE) add(`a_${k}_${p}`, ...artBeast(k, p)); }
/* ------------------------------------------------------------------ pack donkey, boats */
ART_BEAST.ezel = { ramp: '#473a42 #6e5f60 #93857e #b5a899 #d2c7b6 #ebe2d2', bx: -13, by: -20, body: ['.bccddddddddccb......', 'bccdddddddddddccb....', 'bccddddddddddddccb...', 'bcccdddddddddddccb...', 'bbccddddddddddcccb...', '.bbccccddddddcccb....', '..bbccccffffccbb.....', '...abbbfffffbba......'],
  head: ['...b..b....', '..bcb.cb...', '..bcb.cb...', '..bpc.pc...', '...bc.cb...', '..bcccdc...', '.abcdddddb.', 'abccdd#ddfe', 'abccdddfffe', 'abcc.ddfffn', 'abccc..eee.', 'abcccc.....', '.bcccc.....'], hx: 2, hy: -27, graze: [2, 6], sleep: [0, 5], tail: ['.c..', 'bc..', 'b...', 'b...', 'bb..', 'aa..', 'a...'], tx: -16, ty: -18, legs: [-10, -7, 2, 5], top: -13, lw: 2, leg: ['d', 'c'], hoof: 'n' };
function artDonkey(f) { const [cv, X, G] = artBeast('ezel', 'w' + f), b = f & 1 ? -1 : 0; artP(cv, ['...ooooooooo...', '..rRRrRRrRRrt..', '.hHHhrrrrhHHhj.', 'hHHHhjrtrhHHhjJ', 'hHHhhjrtrhHhhjJ', 'hhHhjjrttthhjjJ', 'jhhjjJ.t.jhjjJJ', '.JJJJ.....JJJJ.'], X - 10, G - 12 + b); cv.outline(0.7, 0.5); return [cv, X, G]; }
function artBoat(kind, f) {
  const cv = new PxCanvas(64, 72), X = 32, g = 60 + f, O = ARB.oak, T = ARB.timber; 
  if (!kind) { artP(cv, ['OO................................O', 'OoOO............................OOo', '.OoooOOOOOOOOOOOOOOOOOOOOOOOOOOooq.', '.QoppppppppppppppppppppppppppppppqQ', '..QbBBbBBbBBbBBbBBbBBbBBbBBbBBbnQ..', '..QnbbbbbbbbbbbbbbbbbbbbbbbbbbbnQ..', '...QQnnnnnnnnnnnnnnnnnnnnnnnnnQQ...', '....QQQQQQQQQQQQQQQQQQQQQQQQQQQ....'], X - 17, g); cv.rect(X + 3, g - 24, 1, 18, O[4]); cv.rect(X + 4, g - 24, 1, 18, O[2]); cv.poly([[X + 3, g - 24], [X + 3, g - 9], [X - 9 - f, g - 9]], (x, y) => ARB.cream[clamp(Math.round(4.3 - (y - g + 24) * 0.05 - ((x + y) % 6 === 0 ? 0.8 : 0)), 2, 5)]); artNet(cv, X + 6, g - 12, 11, 8, 3); artP(cv, ['.II.', 'Iiiu', '.uU.'], X - 13, g - 7); artP(cv, ['.uu.', 'opqQ', 'opqQ', '.QQ.'], X - 7, g - 6); }
  else {
    artP(cv, ['....................................OOO.', 'OOOO..............................OOopq.', 'OooqOOO........................OOOooppq.', 'QoppoooOOOOOOOOOOOOOOOOOOOOOOOOoooopppQ.', '.QppppppppppppppppppppppppppppppppppqQ..', '.QrRrRrRrRrRrRrRrRrRrRrRrRrRrRrRrRrtQ...', '..QpqqqqqqpqqqqqqpqqqqqqpqqqqqqpqqqQ....', '..QqpppppqqppppppqqppppppqqppppqqqQ.....', '...QqqqqqqqqqqqqqqqqqqqqqqqqqqqqqQ......', '....QQqqqqqqqqqqqqqqqqqqqqqqqqqQQ.......', '......QQQQQQQQQQQQQQQQQQQQQQQQQ.........'], X - 20, g); cv.rect(X - 1, g - 52, 2, 44, O[4]); cv.rect(X, g - 52, 1, 44, O[2]); cv.rect(X - 15, g - 46, 30, 2, O[4]); cv.rect(X - 15, g - 45, 30, 1, O[2]);
    for (let j = 0; j < 27; j++) { const bl = Math.sin(j / 26 * Math.PI) * (3 + f), a = -14 + Math.round(bl * 0.4), b = 13 + Math.round(bl); for (let i = a; i <= b; i++) { const k = Math.floor((i + 14) / 5.6) & 1, u = (i - a) / (b - a); cv.set(X + i, g - 44 + j, (k ? ARB.red : ARB.cream)[clamp(Math.round((k ? 3.3 : 4.2) - u * 1.3 + (j < 2 ? -0.8 : 0) - (j > 24 ? 1 : 0) + Math.sin(u * 5) * 0.4), 0, 5)]); } } cv.map(['.gg.gg.', 'gGGgGgg', '.gGGgf.', '..ggf..', '...f...'], ART_BPAL, X - 4, g - 34); cv.line(X, g - 51, X - 18, g - 10, ARB.hide[2]); cv.line(X, g - 51, X + 17, g - 10, ARB.hide[2]); for (let i = 0; i < 9; i++) for (let j = 0; j < 5 - (i >> 2); j++) cv.set(X + 1 + i, g - 54 + j + (i > 4 && f ? 1 : 0), ARB.blue[i < 4 ? 4 : 3]); artCrate(cv, X - 14, g - 8); artBarrel(cv, X + 4, g - 7); artSack(cv, X + 10, g - 7);
  }
  cv.outline(0.66, 0.5); const w = kind ? 20 : 17, r = artRng(kind * 3 + f + 9); for (let i = -w; i <= w; i++) { const y = g + Math.round(Math.sin(i * 0.5 + f * 2) * 0.8); if (r() < 0.8) cv.set(X + i, y, pxHex('#e6f6fa')); if (r() < 0.45) cv.set(X + i, y + 1, pxAlpha(pxHex('#bfe3ee'), 200)); } return [cv, X, 60];
}

/* ------------------------------------------------------------------ the dragon */
const ART_DRG = { red: artRamp('#2c1224 #5a1c2c #8f2b30 #c24434 #e97348 #ffb070'), belly: artRamp('#5b2f33 #94593f #c98c4e #ecbd69 #fbe09a #fff4c8'), skin: artRamp('#2a1026 #4a1730 #742238 #9e3440 #c95249 #f08a5c') };
/* thick curve with light from above left and pale belly plates below */
function artTube(cv, P, wf, o = {}) {
  const S = [], R = ART_DRG.red, B = ART_DRG.belly; for (let i = 0; i + 1 < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)], n = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) * 1.6); for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t, q = j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3); S.push([q(0), q(1)]); } }
  const N = S.length, sc = artScale(4, 3.4, { s: 12, v: 0.7 }); let len = 0; for (let i = 0; i < N; i++) { const p = S[Math.max(0, i - 2)], q = S[Math.min(N - 1, i + 2)], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, w = wf(i / (N - 1)); if (i) len += Math.hypot(S[i][0] - S[i - 1][0], S[i][1] - S[i - 1][1]);
    for (let s = -w / 2; s <= w / 2; s += 0.45) { const e = s / (w / 2), ex = nx * e, ey = ny * e, bel = ex * 0.25 + ey > 0.42 && w > 4, T = 2.5 + 2.1 * (-0.5 * ex - 0.7 * ey) + 0.5 * Math.sqrt(1 - Math.min(1, e * e)); cv.set(Math.round(S[i][0] + nx * s), Math.round(S[i][1] + ny * s), bel ? B[clamp(Math.round(T + 1.5 - ((len % 4.4) < 1 ? 1.6 : 0)), 0, 5)] : R[clamp(Math.round(T + sc(len + 100, s + 60) * 0.55), 0, 5)]); } }
  if (o.spikes) for (let i = 5; i < N - 3; i += o.spikes) { const p = S[Math.max(0, i - 3)], q = S[Math.min(N - 1, i + 3)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, tx = (q[0] - p[0]) / l, ty = (q[1] - p[1]) / l; let nx = ty, ny = -tx; if (ny > 0) { nx = -nx; ny = -ny; } const w = wf(i / (N - 1)) / 2, h = Math.min(8, 2.4 + w * 0.75), bk = tx > 0 ? -1 : 1, x = S[i][0] + nx * (w - 1), y = S[i][1] + ny * (w - 1), g = Math.min(2.6, 1 + w * 0.22); cv.poly([[x + tx * g, y + ty * g], [x - tx * g, y - ty * g], [x + nx * h + tx * bk * 2.6, y + ny * h + ty * bk * 2.6]], (X, Y) => ARB.bone[X + 0.5 < x + nx * h * 0.4 ? 4 : 2]); } return S;
}
/* wing: shoulder, elbow, wrist, finger tips; the skin sags between the fingers and ends on the flank */
function artWing(cv, sh, el, wr, tips, end, dark) {
  const K = ART_DRG.skin, R = ART_DRG.red, d = dark ? 1 : 0, edge = [sh, el, wr]; const pts = [...tips, end]; for (let i = 0; i < pts.length; i++) { if (i === 0) { edge.push(pts[0]); continue; } const a = pts[i - 1], b = pts[i], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], hub = i === pts.length - 1 ? sh : wr; for (const [t, k] of [[0.25, 0.16], [0.5, 0.22], [0.75, 0.16]]) { const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; edge.push([x + (hub[0] - m[0]) * k, y + (hub[1] - m[1]) * k]); } edge.push(b); }
  const f = artField(4.4, 6, 0.42, 71), ribs = [[wr, tips[0]], ...tips.slice(1).map(t => [wr, t]), [el, end]]; cv.poly(edge, (x, y) => { let near = 99, sd = 0; for (const [a, b] of ribs) { const ax = b[0] - a[0], ay = b[1] - a[1], t = clamp(((x - a[0]) * ax + (y - a[1]) * ay) / (ax * ax + ay * ay), 0, 1), ex = x - a[0] - ax * t, ey = y - a[1] - ay * t, q = Math.hypot(ex, ey); if (q < near) { near = q; sd = ex + ey * 0.6; } } const k = f.rr[(y % 96) * 96 + x % 96], hub = Math.hypot(x - wr[0], y - wr[1]); let T = 3.4 - d * 1.1 - Math.min(1.5, near * 0.13) + (sd < 0 ? 0.5 : -0.35) + (k - 0.5) * 0.9 - hub * 0.006; return K[clamp(Math.round(T), 0, 5)]; });
  for (const [a, b] of ribs) artLimb(cv, [a, [(a[0] + b[0]) / 2 + (b[1] - a[1]) * 0.05, (a[1] + b[1]) / 2 - (b[0] - a[0]) * 0.05], b], 2.6, 1, R, { hi: 4 - d, lo: 2 - d, thin: 3 - d }); artLimb(cv, [sh, el], 6, 5, R, { hi: 5 - d, lo: 1 }); artLimb(cv, [el, wr], 5, 3.4, R, { hi: 5 - d, lo: 1 }); for (const [a, b, c] of [[0, -1, 5], [1, -2, 5], [2, -3, 5], [3, -3, 4]]) cv.set(Math.round(wr[0]) + a, Math.round(wr[1]) + b, ARB.bone[c]);
}
const ART_DHEAD = ['OO........................', '.oOO......................', '..ooOO....OO..............', '...qooOO...oOO............', '....qqooO...qoO...........', 'OO....qqcccddqo...........', '.oOO..bcdddddddcc.........', '..qooccddeedddddddcc......', '....bcddeeYYKdddeeeddcc...', '...bccddddYKKddddeeeeKdd..', '...bbcdddddddddddddeeeddc.', '..abbccddddddddddddddddcc.', '..abbbccdccccWcWcWcWcWcc..', '...abbbccbaKKKKKKKKKKWb...', '....abbbccbaaKKKKKKKK.....', '.....abbccccWaWaWaa.......', '......abffffcccccca.......', '........abfffffba.........'];
const ART_WINGP = [   // near wing [elbow, wrist, tips..., end], then the far wing
  [[[80, 46], [96, 18], [54, 4], [26, 16], [18, 40], [34, 62], [64, 82]], [[118, 42], [138, 16], [104, 0], [82, 6], [72, 24], [78, 46], [92, 66]]],
  [[[74, 56], [70, 30], [26, 14], [6, 34], [8, 58], [30, 74], [62, 86]], [[122, 52], [146, 34], [122, 8], [98, 8], [82, 24], [84, 46], [94, 66]]],
  [[[70, 74], [48, 72], [10, 60], [2, 84], [16, 104], [40, 104], [66, 90]], [[120, 62], [148, 62], [152, 36], [128, 28], [106, 34], [98, 48], [96, 64]]],
  [[[86, 86], [78, 106], [26, 88], [6, 106], [14, 130], [46, 138], [60, 86]], [[116, 82], [134, 100], [172, 78], [176, 100], [160, 122], [134, 126], [96, 78]]],
];
function artDragon(f) {
  const cv = new PxCanvas(196, 152), dy = [6, 2, -2, 1][f] + 8, m = p => [p[0] + 6, p[1] + dy], [N, F] = ART_WINGP[f]; const wing = (sh, W, dark) => artWing(cv, m(sh), m(W[0]), m(W[1]), W.slice(2, -1).map(m), m(W[W.length - 1]), dark);
  wing([102, 66], F, 1); const legs = (dk, x) => { const R = ART_DRG.red, h = dk ? 2 : 4, l = dk ? 0 : 1; artLimb(cv, [m([76 + x, 84]), m([66 + x, 97]), m([76 + x, 106])], 8, 4, R, { hi: h, lo: l }); artLimb(cv, [m([104 + x, 82]), m([108 + x, 93]), m([102 + x, 101])], 6, 3.4, R, { hi: h, lo: l }); for (const [a, b] of [[76, 106], [102, 101]]) for (const k of [-3, 0, 3]) { const q = m([a + x + k, b + 2]); cv.set(q[0], q[1], ARB.bone[4]); cv.set(q[0] + 1, q[1] + 1, ARB.bone[5]); cv.set(q[0], q[1] - 1, R[dk ? 1 : 3]); } }; legs(1, 7);
  const tl = [[64, 80], [46, 90 - f], [26, 86 + f * 2], [10, 70 + f * 3], [4, 56 + f * 4]].map(m); artTube(cv, tl, t => 15 * Math.pow(1 - t, 0.8) + 2, { spikes: 12 }); const e = tl[4]; artP(cv, ['...c...', '..dcb..', '.ddcbb.', 'dedccba', '..ccb..', '...c...'].map(r => r.replace(/[a-e]/g, c => ({ a: 'T', b: 'T', c: 't', d: 'r', e: 'R' }[c]))), Math.round(e[0]) - 4, Math.round(e[1]) + 2);
  artTube(cv, [[62, 80], [76, 76], [92, 72], [110, 68]].map(m), t => 15 + Math.sin(t * Math.PI * 0.86) * 12, { spikes: 13 }); legs(0, 0); const nb = f === 1 ? -1 : f === 3 ? 1 : 0; const neck = [[106, 66], [120, 60], [130, 46 + nb], [142, 42 + nb], [152, 47 + nb]].map(m); artTube(cv, neck, t => 17 - t * 7, { spikes: 11 });
  const p = { ...ART_FUR, Y: pxHex('#ffd84a') }; 'abcdef'.split('').forEach((c, i) => { p[c] = ART_DRG.red[i]; }); p.f = ART_DRG.belly[3]; p.O = ARB.bone[5]; p.o = ARB.bone[3]; p.q = ARB.bone[2]; p.W = ARB.bone[5]; const H = m([143, 34 + nb]); artPartN(cv, ART_DHEAD, p, H[0], H[1]);
  wing([92, 66], N, 0); cv.outline(0.7, 0.5); return [cv, 6 + 92, dy + 76];
}
/* put a pixel map over a picture with a dark seam round it */
function artPartN(cv, rows, pal, X, Y) { const h = new PxCanvas(40, 40); h.map(rows, pal, 1, 1); const o = []; for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) if (!h.get(x, y)) { const c = cv.get(X + x - 1, Y + y - 1); if (c && (h.get(x + 1, y) || h.get(x - 1, y) || h.get(x, y - 1) || h.get(x, y + 1))) o.push(X + x - 1, Y + y - 1, pxMix(c, PX_INK, 0.5)); } for (let i = 0; i < o.length; i += 3) cv.set(o[i], o[i + 1], o[i + 2]); cv.blit(h, X - 1, Y - 1); }
function artTravel(add) { for (let i = 0; i < 4; i++) { add('donkey_' + i, ...artDonkey(i)); add('draak_' + i, ...artDragon(i)); } for (let i = 0; i < 2; i++) { add('boat_fish_' + i, ...artBoat(0, i)); add('boat_trade_' + i, ...artBoat(1, i)); } }
/* ------------------------------------------------------------------ effects. These may be see-through */
const ART_FIRE = artRamp('#8a1f2a #cf3a26 #f2702a #ffae3b #ffe27a #fffbe0');
function artFlame(f) {
  const cv = new PxCanvas(24, 34), yb = 30, cx = 12, H = [22, 25, 23, 24][f]; const tongue = (x0, h, w, ph, k0) => { for (let j = 0; j < h; j++) { const t = j / h, W = w * Math.pow(Math.sin(Math.PI * Math.pow(1 - t, 0.62) * 0.94 + 0.06), 0.9) * (1 - t * 0.35), c = x0 + Math.sin(t * 4.2 + ph) * 2.3 * t; for (let i = Math.floor(c - W); i <= c + W; i++) { const u = Math.abs(i + 0.5 - c) / W; if (u > 1) continue; const T = k0 + 3.2 - u * 2.7 - t * 2.4 + (hash2(i + f * 7, (j >> 1) + 3) - 0.5) * 0.7; cv.set(i, yb - j, ART_FIRE[clamp(Math.round(T), 0, 5)]); } } };
  tongue(cx - 4.4, H * 0.6, 3.8, f * 1.7 + 1, 0); tongue(cx + 4.6, H * 0.66, 3.6, f * 1.7 + 3.4, 0); tongue(cx, H, 6.8, f * Math.PI / 2, 1.1); tongue(cx + (f & 1 ? 0.6 : -0.6), H * 0.56, 4.2, f * 2, 2.6); const r = artRng(f + 5); for (let i = 0; i < 4; i++) cv.set(cx - 7 + r() * 15 | 0, yb - H * (0.55 + r() * 0.5) | 0, ART_FIRE[3 + (r() * 2 | 0)]); return [cv, cx, yb];
}
/* soft puff: solid heart, thinner rim */
function artPuff(cv, x, y, r, R, a0 = 215, o = {}) { const f = artField(3.6, 3.2, 0.45, 81); for (let Y = Math.max(0, Math.floor(y - r - 3)); Y <= Math.min(cv.h - 1, y + r + 3); Y++) for (let X = Math.max(0, Math.floor(x - r - 3)); X <= Math.min(cv.w - 1, x + r + 3); X++) { const q = (Y % 96) * 96 + X % 96, u = (X + 0.5 + f.dx[q] - x) / r, v = (Y + 0.5 + f.dy[q] - y) / (r * (o.flat || 1)), s = u * u + v * v; if (s > 1) continue; const T = 2.6 - u * 1.1 - v * 1.5 + (f.rr[q] - 0.5) * 0.9, a = s > 0.8 ? a0 * 0.4 : s > 0.6 ? a0 * 0.7 : a0, old = cv.get(X, Y); if (old >>> 24 > a && !o.over) continue; cv.set(X, Y, pxAlpha(R[clamp(Math.round(T), 0, R.length - 1)], Math.max(old >>> 24, a) | 0)); } }
const ART_SMOKE = artRamp('#8d8a99 #aba8b2 #c8c6cb #e1dfdf #f5f3ef'), ART_ASHR = artRamp('#231d26 #37303a #4d464f #675f66 #857c80');
function artBolt(v) {
  const cv = new PxCanvas(116, 268), r = artRng(v * 31 + 7), yb = 262, P = [[46 + v * 6, 2]]; let x = P[0][0]; for (let y = 18; y < yb; y += 12 + r() * 16) { x += (r() - 0.5) * 30 + (58 - x) * 0.22; P.push([clamp(x, 34, 82), y]); } P.push([58, yb]); const br = []; for (let i = 3; i < P.length - 2; i += 2 + (r() * 2 | 0)) { const s = r() < 0.5 ? -1 : 1, q = [P[i]]; let a = P[i][0], b = P[i][1]; for (let k = 0; k < 3; k++) { a += s * (6 + r() * 7); b += 9 + r() * 10; q.push([clamp(a, 9, 106), b]); } br.push(q); }
  const st = (q, w, c, al) => { for (let i = 0; i + 1 < q.length; i++) { const [a, b] = q[i], [d, e] = q[i + 1], n = Math.ceil(Math.max(Math.abs(d - a), Math.abs(e - b)) / (w > 3 ? 2 : 1)); for (let k = 0; k <= n; k++) { const X = a + (d - a) * k / n, Y = b + (e - b) * k / n; for (let j = -w; j <= w; j++) for (let m = -w; m <= w; m++) { if (j * j + m * m > w * w + 0.6) continue; const px = Math.round(X + j), py = Math.round(Y + m), o = cv.get(px, py); if (o >>> 24 < al || (al === 255 && w < 2)) cv.set(px, py, pxAlpha(c, al)); } } } };
  st(P, 7, pxHex('#8fb4ff'), 34); for (const q of br) st(q, 4, pxHex('#8fb4ff'), 30); st(P, 4, pxHex('#a9c8ff'), 90); for (const q of br) st(q, 2, pxHex('#a9c8ff'), 90); st(P, 2, pxHex('#ffe98f'), 255); for (const q of br) st(q, 1, pxHex('#ffe98f'), 255); st(P, 1, pxHex('#fffdf2'), 255); for (const q of br) st(q, 0, pxHex('#fffdf2'), 255); return [cv, 58, yb];
}
function artMeteor() { const cv = new PxCanvas(92, 92), cx = 22, cy = 70, f = artField(4, 3.4, 0.45, 83); for (let y = 0; y < 92; y++) for (let x = 0; x < 92; x++) { const q = (y % 96) * 96 + x % 96, X = x + f.dx[q] - cx, Y = y + f.dy[q] - cy, al = (X - Y) * 0.7071, ac = (X + Y) * 0.7071; if (al < -14 || al > 88) continue; const w = al < 0 ? Math.sqrt(Math.max(0, 1 - al * al / 196)) * 15 : 15 * (1 - al / 88) + Math.sin(al * 0.3) * 1.6, u = Math.abs(ac) / w; if (u > 1) continue; const T = 5.2 - u * 3 - Math.max(0, al) / 88 * 4 + (f.rr[q] - 0.5) * 1.6; if (T < -0.4) continue; cv.set(x, y, pxAlpha(ART_FIRE[clamp(Math.round(T), 0, 5)], al > 60 ? 150 : al > 40 ? 210 : 255)); } artStone(cv, cx, cy + 9, 11, 11, artRamp('#2a1a22 #45282c #6b3a34 #a05a40 #e08a4c #ffd08a'), 87, { sides: 8, tops: 4 }); for (const [a, b] of [[-3, -2], [3, 2], [-1, 5], [4, -4]]) { cv.set(cx + a, cy + b, ART_FIRE[4]); cv.set(cx + a + 1, cy + b, ART_FIRE[3]); } return [cv, cx, cy + 9]; }
function artTwister(f) { const cv = new PxCanvas(84, 118), R = artRamp('#4a4656 #6a6674 #8d8a94 #b0adb2 #d2cfcf'), g = artField(7, 2.4, 0.45, 85), yb = 112; for (let y = 4; y < yb; y++) { const t = (yb - y) / 108, w = 6 + 28 * Math.pow(t, 1.35), cx = 42 + Math.sin(t * 5 + f * Math.PI / 2) * 4 * (1 - t * 0.4) + t * 3; for (let x = Math.floor(cx - w - 2); x <= cx + w + 2; x++) { const u = (x + 0.5 - cx) / w, au = Math.abs(u); if (au > 1.06) continue; const s = Math.asin(clamp(u, -1, 1)) * w, q = ((y + Math.round(s * 0.22) + 96) % 96) * 96 + ((Math.round(s * 1.1) + f * 24 + 960) % 96), k = g.rr[q], band = Math.sin((y + s * 0.3) * 0.62 + f * 1.6), T = 2.4 - u * 1.5 + band * 0.8 + (k - 0.5) * 1.5; if (au > 0.92 && k < 0.5) continue; cv.set(x, y, pxAlpha(R[clamp(Math.round(T), 0, 4)], Math.round((au > 0.85 ? 130 : 225) * Math.min(1, (y - 2 + k * 6) / 16)))); } } const r = artRng(f * 5 + 3); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + f * 0.4, x = 42 + Math.cos(a) * (14 + r() * 10), y = yb - 3 + Math.sin(a) * 4; artPuff(cv, x, y, 3 + r() * 2.5, artRamp('#7a6a58 #93836c #ae9f86 #c7baa1 #ded4bf'), 190); } for (let i = 0; i < 9; i++) { const t = r(), y = yb - t * 90, x = 42 + (r() - 0.5) * (30 + t * 40); cv.set(x | 0, y | 0, ARB.timber[2]); cv.set((x | 0) + 1, y | 0, ARB.oak[3]); if (r() < 0.5) cv.set((x | 0) + 1, (y | 0) - 1, ARB.leaf[3]); } return [cv, 42, yb]; }
function artCloud(v) { const cv = new PxCanvas(168, 84), R = artRamp('#a9b6d0 #c5d0e2 #dde5ef #eff3f8 #ffffff'), B = [[[34, 52, 24, 14], [66, 56, 26, 14], [102, 56, 28, 14], [134, 54, 22, 12], [52, 38, 24, 18], [84, 30, 28, 21], [116, 40, 24, 17]], [[30, 54, 20, 12], [60, 56, 28, 14], [98, 56, 26, 13], [130, 56, 20, 10], [46, 42, 20, 14], [72, 36, 26, 18], [104, 44, 22, 15]], [[38, 54, 24, 12], [72, 56, 28, 13], [110, 55, 26, 13], [58, 40, 24, 16], [92, 34, 26, 20], [124, 44, 20, 13]]][v]; artFoliage(cv, B.map(b => [...b, 0]), R, { field: artField(6, 4.6, 0.45, 87), seed: v * 7, base: 2.5, kb: 1.5, kw: 1.6, kr: 0.7, rag: 0.12 }); cv.each(c => pxAlpha(c, 208)); const o = new PxCanvas(168, 84); for (let y = 0; y < 84; y++) for (let x = 0; x < 168; x++) { const c = cv.get(x, y); if (c && (!cv.get(x - 1, y) || !cv.get(x + 1, y) || !cv.get(x, y - 1) || !cv.get(x, y + 1))) o.set(x, y, 1); } for (let y = 0; y < 84; y++) for (let x = 0; x < 168; x++) if (o.get(x, y)) cv.set(x, y, pxAlpha(cv.get(x, y) === 0 ? R[2] : R[y < 40 ? 3 : 1], 120)); return [cv, 84, 42]; }
function artWave(f) {   // breaking front, rolls to the right and fits next to itself every 64 px
  const cv = new PxCanvas(72, 52), R = artRamp('#1f4f86 #2d6da8 #428fc4 #69b3da #a5dcee #e4f7fb'), W = pxHex('#ffffff'), g = artField(4, 3.4, 0.45, 89), yb = 46, s = f * 16; for (let i = 0; i < 64; i++) { const x = i + 4, a = (i + s) / 64 * Math.PI * 2, top = 10 + Math.sin(a) * 2.6 + Math.sin(a * 2 + 1) * 1.6, foam = 6 + Math.sin(a * 3) * 1.6; for (let y = Math.round(top); y <= yb; y++) { const q = (y % 96) * 96 + (i + s) % 64, k = g.rr[q], t = (y - top) / (yb - top); let c; if (y < top + foam * (0.6 + k * 0.8)) c = k > 0.72 ? R[4] : k > 0.3 ? R[5] : W; else { const st = Math.sin((i + s) * 0.62 + y * 0.16 + Math.sin(y * 0.3)) * 0.8, T = 3.4 - Math.sin(t * Math.PI) * 2.6 + st + (k - 0.5) * 0.9; c = R[clamp(Math.round(T), 0, 4)]; if (t > 0.8 + k * 0.14) c = k > 0.6 ? R[4] : k > 0.24 ? R[5] : W; } cv.set(x, y, c); } if (hash2(i + s, 4) > 0.72) cv.set(x, Math.round(top - 2 - hash2(i, 5) * 5), R[5]); if (hash2(i + s, 9) > 0.86) { cv.set(x, Math.round(top - 5), W); cv.set(x + 1, Math.round(top - 5), R[4]); } } return [cv, 36, yb]; }
/* the player's hand: thumb and finger pinch at the anchor */
function artHand() {
  const cv = new PxCanvas(64, 72), C = artRamp('#c9a684 #e3c8a2 #f6e3c0 #fff4da #fffdf3'), L = pxHex('#23409a'), cx = 24, yb = 62; const part = f => { const p = new PxCanvas(64, 72); f(p); const o = []; for (let y = 0; y < 72; y++) for (let x = 0; x < 64; x++) if (!p.get(x, y) && (p.get(x - 1, y) || p.get(x + 1, y) || p.get(x, y - 1) || p.get(x, y + 1))) o.push(x, y); for (let i = 0; i < o.length; i += 2) cv.set(o[i], o[i + 1], L); cv.blit(p, 0, 0); };
  const fing = (P, w0, w1) => part(p => { const S = artLimb(p, P, w0, w1, C, { hi: 4, lo: 2, thin: 3 }), e = S[S.length - 1], b = S[0]; p.ell(e[0], e[1], w1 / 2, w1 / 2, (x, y, u, v) => C[u + v < 0.3 ? 4 : u + v < 0.9 ? 3 : 2]); p.ell(b[0], b[1], w0 / 2, w0 / 2, () => C[3]); });
  fing([[37, 18], [24, 9], [13, 10], [8, 16]], 7, 5.4); fing([[36, 22], [22, 16], [11, 19], [8, 26]], 7.4, 5.6); part(p => { p.poly([[38, 2], [55, 8], [50, 24], [34, 17]], (x, y) => ARB.blue[clamp(Math.round(4.4 - (x - 36) / 10 + (y & 3 ? 0 : -0.6)), 1, 5)]); }); part(p => p.ell(38, 25, 12, 12, (x, y, u, v) => C[clamp(Math.round(3.4 - u * 0.9 - v * 1.1), 1, 4)]));
  fing([[42, 30], [38, 42], [32, 51], [26, 58]], 8, 6); fing([[31, 22], [18, 28], [16, 41], [21, 57]], 8, 5.8); for (const [x, y] of [[20, 55], [21, 55], [20, 56], [27, 55], [28, 55]]) cv.set(x, y, C[1]); part(p => { p.poly([[34, 0], [58, 8], [55, 14], [32, 6]], (x, y) => ARB.gold[clamp(Math.round(4 - (x - 34) / 12), 1, 5)]); }); return [cv, cx, yb];
}
function artEclipse() { const cv = new PxCanvas(100, 100), c = 50, r = 27; for (let y = 0; y < 100; y++) for (let x = 0; x < 100; x++) { const X = x + 0.5 - c, Y = y + 0.5 - c, d = Math.hypot(X, Y), a = Math.atan2(Y, X), ray = 0.5 + 0.5 * Math.sin(a * 9 + Math.sin(a * 4) * 1.4) * Math.cos(a * 5 + 1), k = (d - r) / (46 - r); if (d < r - 1.5) cv.set(x, y, d > r - 4 && X + Y < -14 ? pxHex('#2c2440') : pxHex('#120d1c')); else if (d < r + 1) cv.set(x, y, pxHex(X + Y < 0 ? '#fffbe6' : '#ffe9a8')); else if (k < 1) { const v = (1 - k) * (0.55 + ray * 0.75) - k * 0.18; if (v > 0.12) cv.set(x, y, pxAlpha(pxHex(v > 0.72 ? '#fff6d0' : v > 0.45 ? '#ffe08a' : '#f5b254'), v > 0.72 ? 235 : v > 0.45 ? 170 : v > 0.26 ? 105 : 55)); } } return [cv, c, c]; }
const ART_FX = {
  fx_spark: ['...w...', '...G...', '..GwG..', 'wGwwwGw', '..GwG..', '...G...', '...w...'], fx_heart: ['.ee.ee.', 'ePeeeeE', 'ePeeeeE', '.eeeeE.', '..eeE..', '...E...'], fx_note: ['..XXXXXX', '..XXXXXX', '..X....X', '..X....X', '..X....X', '.XX...XX', 'XXX..XXX', '.X....X.'], fx_zzz: ['.....wwww', '........w', '......ww.', '.....wwww', '..www....', '....w....', '...w.....', '..www....'], fx_coin: ['..GGg..', '.GwggF.', 'GwgFggF', 'GggFggF', 'gggFggF', '.gggfF.', '..fFF..'],
  fx_star: ['.....w.....', '.....G.....', '....GwG....', '....GwG....', 'wGGGwwwGGGg', '.GwwwwwwgG.', '..GwwwwgG..', '..GwwwwgG..', '.GwwGgGwgG.', '.GGG...gGg.', 'G.........g'], fx_skull: ['..wwwwW..', '.wwwwwwW.', 'wwwwwwwWv', 'w##ww##Wv', 'w##ww##Wv', '.www#wWv.', '..wwwWv..', '..w#w#v..'], fx_drop: ['...B...', '...B...', '..BBb..', '.BwBbb.', '.BBBbn.', '.BBbbn.', '..bbn..'], fx_leaf: ['.....LL', '..LLLl.', '.LlllL.', 'LlLlk..', '.lkk...', 'q......'], fx_flake: ['...w...', '.w.w.w.', '..www..', 'wwwwwww', '..www..', '.w.w.w.', '...w...'], fx_arrow: ['.........I..', 'wW.......II.', 'opoopoopoIIi', 'wW.......iu.', '.........u..'],
  fx_halo: ['...GGwwGGg...', '.GwG....gGgf.', 'Gw........gGf', 'GG........ggF', '.gGg....ggfF.', '...gggffFF...'], fx_cupid: ['..................', 'ew..........ee.ee.', 'Pew........ePeeeeE', 'opooopooopooePeeeE', 'Eew.........eeeeE.', 'ew...........eeE..', '..............E...'],
  bird_0: ['ww.......ww', '.wwW...Www.', '..wwWwWww..', '....wWwy...', '.....W.....'], bird_1: ['....www....', '..wwWwWww..', '.ww..W.wyy.', 'ww...W..ww.', '...........'], bfly_0: ['GG.gg', 'GfUfg', '.fUf.', '.GUg.', 'G...g'], bfly_1: ['.GUg.', '.GUg.', '.fUf.', '..U..', '.....'],
};
const ART_FXPAL = { ...ART_TPAL, X: pxHex('#4a57b8'), V: pxHex('#7f8be0') };
function artEffects(add) {
  for (let i = 0; i < 4; i++) { add('fx_flame_' + i, ...artFlame(i)); add('fx_twister_' + i, ...artTwister(i)); add('fx_wave_' + i, ...artWave(i)); }
  for (let i = 0; i < 3; i++) { let c = new PxCanvas(32, 32); const q = [[[16, 17, 8]], [[13, 18, 7], [20, 15, 7.4]], [[12, 19, 6], [21, 19, 6], [16, 13, 8]]][i]; for (const [x, y, r] of q) artPuff(c, x, y, r, ART_SMOKE, 205); add('fx_smoke_' + i, c, 16, 16); c = new PxCanvas(60, 54); for (const [x, y, r] of [[[18, 32, 11], [38, 32, 12], [28, 22, 13], [30, 36, 10]], [[16, 28, 10], [30, 34, 12], [42, 27, 11], [28, 20, 12]], [[20, 34, 12], [36, 22, 13], [42, 36, 9], [22, 21, 10]]][i]) artPuff(c, x, y, r, ART_ASHR, 225); add('fx_ash_' + i, c, 30, 28); add('fx_bolt_' + i, ...artBolt(i)); add('fx_cloud_' + i, ...artCloud(i));
    const [w, h] = [[16, 7], [32, 13], [64, 24]][i]; c = new PxCanvas(w + 4, h + 4); c.ell((w + 4) / 2, (h + 4) / 2, w / 2, h / 2, (x, y, u, v) => pxAlpha(PX_SHADE, Math.round(118 * Math.min(1, (1 - Math.sqrt(u * u + v * v)) * 2.6) + 4))); add('shadow_' + i, c, (w + 4) >> 1, (h + 4) >> 1); }
  let c = new PxCanvas(8, 8); c.rect(2, 2, 4, 4, 0xffffffff); add('fx_dot', c, 4, 4); c = new PxCanvas(128, 128); c.ell(64, 64, 64, 64, (x, y, u, v) => { const q = 1 - Math.sqrt(u * u + v * v); return pxAlpha(0xffffffff, Math.max(1, Math.round(255 * q * q * (1.6 - 0.6 * q)))); }); add('fx_glow', c, 64, 64);
  c = new PxCanvas(48, 28); for (let y = 0; y < 28; y++) for (let x = 0; x < 48; x++) { const u = (x + 0.5 - 24) / 22, v = (y + 0.5 - 14) / 12, q = Math.sqrt(u * u + v * v), w = 0.085; if (q <= 1 && q > 1 - w * 1.25) c.set(x, y, 0xffffffff); else if (q <= 1.06 && q > 1 - w * 2.4) c.set(x, y, pxAlpha(0xffffffff, 90)); } add('fx_ring', c, 24, 14); add('fx_meteor', ...artMeteor()); add('fx_hand', ...artHand()); add('fx_eclipse', ...artEclipse());
  for (let i = 0; i < 2; i++) { c = new PxCanvas(20, 20); artStone(c, 10, 14, 5.4, 5.6, artRamp('#5a1c22 #a53224 #e8602a #ffa23c #ffdf74 #fffbd8'), 91 + i * 3, { sides: 6, tops: 3 }); c.outline(0.35, 0.2, pxHex('#7a1f22')); const r = artRng(i + 3); for (let k = 0; k < 5; k++) c.set(5 + r() * 11 | 0, 3 + r() * 5 | 0, ART_FIRE[3]); add('fx_lavaball_' + i, c, 10, 10); }
  for (const k in ART_FX) { const m = ART_FX[k], w = Math.max(...m.map(r => r.length)), solid = /spark|star|flake|halo/.test(k), a = artThing(m, w >> 1, m.length >> 1, { pal: ART_FXPAL, k: solid ? 0.35 : 0.72, lit: solid ? 0.2 : 0.6, rim: /bfly|flake/.test(k) ? 0 : 1 }); add(k, a[0], a[1], a[2]); }
}
function artBeings(add) { artPeople(add); artThings(add); artBeasts(add); artTravel(add); if (typeof artEffects === 'function') artEffects(add); }
