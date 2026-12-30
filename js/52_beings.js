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
function artBeings(add) { artPeople(add); artThings(add); artBeasts(add); }
