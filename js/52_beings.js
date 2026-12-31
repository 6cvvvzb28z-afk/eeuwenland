/* ------------------------------------------------------------------ a second look for every people: other hair, beard or hat, other cut of clothes.
   Same figure, so all poses fit. Names: p_<race>_<m|f>b_<pose> */
const ART_LOOK = {
  '0m': { head: ['....hh....', '..hsSSsh..', '.hsSSSSSh.', 'hjsSSSSSSj', 'hhjsSSSSsj', 'jhjsSSSSSs', 'jsd#SSS#Ss', '.sh#SSS#hh', '.hHhhShhHh', '..hHhHhHh.', '...hhhhh..', '....hh....'], body: ['...sdd...', '.MMcccnn.', 'mMMCcbnnn', 'mMMCcbnnn', 'mMMCcbnnn', '.MMCcbnn.', '.kkkkkkK.', '.MMCcbnn.', 'mMMCcbnnn', 'mmmCcbnnN'] },
  '0f': { head: ['..hh......', '.hHHhh....', '.hHhjhHhh.', '..jhHHHhhh', '.hHhhhhhhj', '.hhjsSSShj', '.hhsSSSSsj', '.jd#SSS#Ss', '.hd#SSS#ss', '..rdsrrsd.', '...ddssd..'], hy: -26, body: ['..sSSd..', '.CCSscb.', '.CCCcbb.', '.MCCcbn.', '..MCbn..', '..LLlk..', '.MCCcbn.', '.MCCcbnn', 'mMCCcbnn', 'mMCCcbnnn', 'MMCCcbbnn', 'MMCCccbnnn', 'nMmnmnmnnN'] },
  '1m': { head: ['....hHHh...', '...hHHHhhh.', '..hHHhhhhhj', 'S.hjhhhhhjj', 'sShjsSSSSsj', '.sSdsSSSSs.', '..dd#SSS#s.', '..Hd#SSS#S.', '.hHHdsSSss.', '.hH.ddssd..', '.hH........', '.cb........', '.hH........', '.hj........', '..j........'], body: ['..sdd..', '.BCCcb.', 'bCCcccb', 'CCCcccb', 'CCMmccb', '.CMmnb.', '.LLIlk.', '.MMmmn.', 'mMMmmnn', 'mMmNmnn', 'mm.N.nn'] },
  '1f': { head: ['....hHHh...', '...hHHHhhh.', '..hHHhhhhhj', 'S.hHhhjhhhj', 'sShhjsSSSsj', '.sSdsSSSSs.', '..dd#SSS#s.', '..hd#SSS#s.', '..hhdsrrs..', '...hh.dsd..', '...hHh.....', '....hHh....', '....chb....', '....hHj....', '.....hj....'], body: ['..sSd..', '.CsSsb.', '.CCscb.', '.MCcbn.', '..Mcn..', '..CIb..', '.MMmnn.', '.MMmmn.', '.MCcbnn', 'mMCcbnn', 'mMCcbnn', 'mMCccbnn', 'mMCccbnn', 'MMCccbnnn', 'MMCcccbnn', 'mMmmnnnnN'] },
  '2m': { head: ['..uiIIiiuu..', '.uiIIiiiuuu.', 'gGggggggfffF'.replace(/[gGfF]/g, 'l'), 'hhjsSSSSSSsj', 'hjHHHsSHHHsj', 'jds#SSSS#Ss.', 'jhdsSSSSSSSs', 'hHHHsSSsHHHj', 'hHHHHHHHHHhj', 'hHhHj.jHhHhj', '.HHhj.jHHhj.', '.hHhj.jHhhj.', '.cbcb.bcbbB.', '.hHhj..hHhj.', '..hj....hj..'], body: ['...ddddd....', '.CCCMmmnbbb.', 'CCMMMmmmnnbb', 'CMMMmmmmmnnb', 'MMMmmmmmmnnn', 'MMmmmmmmmnnn', 'kkkkkuukkkKK', 'KKKKuIIuKKKK', 'MMmmmmmmnnnN', 'mMmmmnmnnnnN'] },
  '2f': { head: ['...cCCCcb...', '.cCCCccccbb.', 'cCCccccccbbB', 'hhhjsSSSShjj', 'hhjsSSSSSShj', 'jds#SSSS#Ss.', '.ds#SSSS#SS.', '.drsSSSSrss.', '..ddsSrrsd..', '..hh.sssd...', '..hHj.......', '..Hhj.......', '..cbb.......', '..hHj.......', '...h........'], body: ['...dsssd....', '.MMmsssmnn..', 'MMMmmsmmnnn.', 'MMMmmmmmnnn.', 'MMMmmmmmnnn.', 'cCCCCCccbbbB', 'MMMmmmmmmnnn', 'MMMMmmmmmnnn', 'MMMmmmmmnnnn', 'cCcCcbcbbbbB'] },
  '3m': { head: ['...hHHHhj..', '..hHhhhhj..', '.hSshhsSs..', '.sSSSSSSss.', 'sSSSSSSSSSs', 'SSdddsSddds', 'sSdw#SSw#ds', 'sSsssSSsSss', '.dwsSSSswsd', '.dwhhhhdwd.', '..dhHHhjd..', '....hhj....'], body: ['....ssdd......', '.MMMMmmmnnn...', 'MMMMMmmmmnnnn.', 'SMMMmmmmmnnnd.', 'SMMMmmmmmnnndd', 'sMMMmmmmmnnndd', '.CCCCccccbbbd.', '.lLLIuuIllkk..', '..MMMmmmnnn...', '..MMMmmmnnn...', '.MMMmmmmnnnn..', '.cCcCcbcbcbB..'] },
  '3f': { head: ['...hHhh....', '..hHHhhj...', '.hHhhhhjj..', 'hhjsSSSSss.', 'hSSSSSSSSSs', 'hSdddsSddds', 'jIsw#SSw#s.', 'jSssssSSsss', '.d.dwsSSwd.', '...dddrrd..', '....dddd...'], hx: -4, body: ['...ssd....', '.MMMmmnnn.', 'SMMMmmmnnd', 'SMMMmmmnnd', '.MMMmmmnn.', '.CCCccbbb.', '.LLlIilkk.', '.MMMmmnnn.', '.MMMmmnnn.', 'MMMMmmmnnn', 'MMMmmmmnnn', 'cCcCcbcbbB'] },
  '4m': { head: ['..........', '....c.....', '...Cccb...', '...CCccb..', '..CCCccb..', '..CCccccb.', '.CCCcccbb.', '.CCccccbb.', 'BbbbbbbbbB', '.hs#SSS#Ss', 'hhdsSSSSSSs'.slice(0, 10), 'hsSrSSSrss', 'hHhHHHhHhh', '.hHHhhHHh.', '..jh..hj..'], body: ['...sdd...', '.MMmCcnn.', 'MMMmCcnnn', 'MMMmCcnnn', 'kkkuukkkK', 'MMmmCcnnn', 'cCcCcbcbB'] },
  '4f': { head: ['.....c....', '....Ccb...', '...CCcb...', '...CCccb..', '..CCCccb..', '..CCccccb.', '.CCCcccbb.', 'CCccccccbb', 'BbbbbbbbbB', '.hhjhhhhj.', 'hHs#SSS#sj', 'hHs#SSS#Sj', 'hHr.sSS.rh', '.hhjsrrjh.', '..hhhhhj..'], body: ['...sSd...', '.CCsScbb.', 'MCCCcbbnn', 'MMCCcbnnn', 'MMMcbmnnn', 'MMMmmmnnnn', 'cCcCcbcbbB'] },
};
function artLooks(add) { for (const k in ART_LOOK) { const F = { ...ART_FIG[k], ...ART_LOOK[k] }; for (const p of ART_POSES) { const c = artPerson(F, p); add(`p_${k[0]}_${k[1]}b_${p}`, c, c.ax, c.ay, c.meta); } } }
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
  '4m': { brim: 5, sh: 9, hip: 3, sx: [-4, 3], hw: [-2, 2], arm: 3, leg: 3, reach: 5.4, sleeve: 'Mmn', leg3: 'Llk', hand: ['Ss', 'sd'], boot: ['kKKK'], hy: -21, hx: -5, hc: 5, bx: -4,
    head: ['...c.......', '..Ccb......', '..CCcb.....', '..CCccb....', '.CCCccb....', '.CCcccbb...', 'CCCccccbb..', 'CCccccccbb.', 'BbbbbbbbbB.', '.hs#SSS#Ss.', 'hhdsSSSSSSs', 'hHHrSSSrHh.', 'hHHHHHHHHh.', '.HHhHHHhHj.', '.hHHhHhHhj.', '..hHHHhhj..', '...hHhj....', '....hj.....'],
    body: ['...sdd...', '.MMmmmnn.', 'MMMmmmmnn', 'MMMmmmmnn', 'LLlIIllkk', 'MMmmmmnnn', 'MMmmmnnnN'] },
  '4f': { brim: 5, sh: 9, hip: 3, sx: [-4, 3], hw: [-2, 1], arm: 2, leg: 2, reach: 5.4, sleeve: 'Mn', leg3: 'Lk', hand: ['Ss', 'sd'], boot: ['kKK'], hy: -21, hx: -5, hc: 5, dress: 1, bx: -4,
    head: ['..c........', '.CCb.......', '.CCcb......', '.CCccb.....', '..CCcb.....', '.CCcccb....', '.CCccccbb..', 'CCccccccbb.', 'BbbbbbbbbB.', 'hhjhhhhhjj.', 'hHs#SSS#sh.', 'hHs#SSS#Sj.', 'Hhr.sSS.rHh', 'hHdsSrrsdhj', 'Hhj.dsd..Hj', 'hHj......hj', 'cb.......b.'],
    body: ['...sSd...', '.MMsSmnn.', 'MMMCcbnnn', 'MMMCcbnnn', 'MMCCccbnn', 'MMCCccbnnn', 'nmbcbcbnnn'] },
};
/* children: big heads on small bodies */
const ART_KID = {
  0: { sh: 7, hip: 3, sx: [-3, 2], hw: [-1, 1], arm: 2, leg: 2, reach: 4.6, sleeve: 'Mn', leg3: 'Lk', hand: ['Ss'], boot: ['KKK'], hy: -16, hx: -4, hc: 4, bx: -3, head: ['..hHHhh..', '.hHHhhhh.', 'hHHhhhhhj', 'hHhjsSShj', 'hhjsSSSSj', 'jd#SSS#Ss', '.d#SSS#s.', '.rsSSSsr.', '..dssd...'], body: ['..sdd..', '.MMmmn.', 'MMmmmnn', 'MMmmmnn', 'CCcccbb', 'MMmmmnn'] },
  1: { sh: 8, hip: 4, sx: [-3, 2], hw: [-1, 1], arm: 2, leg: 2, reach: 5, sleeve: 'Mn', leg3: 'cb', hand: ['Ss'], boot: ['KKK'], hy: -17, hx: -5, hc: 5, bx: -3, head: ['...hHHhh..', '..hHHhhhh.', '.hHHhhhhhj', 'S.HhjsSShj', 'sSsjsSSSs.', '.sd#SSS#s.', '.hd#SSS#s.', '.hhrSSSr..', '.hj.dsd...', '..j.......'], body: ['..sdd..', '.MMmmn.', 'MMmmmnn', 'MMcccnn', 'MMmmmnn', 'cCcCcbb'] },
  2: { sh: 6, hip: 2, sx: [-3, 3], hw: [-2, 1], arm: 2, leg: 3, reach: 3.8, sleeve: 'Mn', leg3: 'Llk', hand: ['Ss'], boot: ['KKKK'], hy: -14, hx: -5, hc: 5, bx: -4, head: ['..h.hHhh..', '.hHHHhhhh.', 'hHHhhhhhhj', 'hHhsSSSShj', 'hjs#SSS#Ss', '.ds#SSS#SS', '.drsSSSsrs', '..ddsssd..'], body: ['..ssdd...', '.MMmmmnn.', 'MMMmmmnnn', 'LLlIIllkk', 'MMmmmmnnn'] },
  3: { sh: 7, hip: 3, sx: [-4, 3], hw: [-2, 1], arm: 2, leg: 2, reach: 4.8, sleeve: 'Sd', leg3: 'Sd', hand: ['Ss'], boot: ['KKK'], hy: -16, hx: -4, hc: 4, bx: -4, bare: 1, head: ['....hj...', '...hhj...', '.sSSSSss.', 'sSSSSSSSs', 'SsddsSdds', 'sSw#SSw#s', 'ssssSSsss', '.dwsSSwd.', '..ddrdd..'], body: ['..ssdd..', '.MMmmnn.', 'SMMmmnnd', '.MMmmnn.', '.LLIlkk.', '.CCccbb.', '.C.Cb.b.'] },
  4: { brim: 3, sh: 5, hip: 2, sx: [-3, 2], hw: [-1, 1], arm: 2, leg: 2, reach: 3.4, sleeve: 'Mn', leg3: 'Lk', hand: ['S'], boot: ['KKK'], hy: -14, hx: -4, hc: 3, bx: -3, head: ['..c......', '..Cb.....', '.CCcb....', '.CCccb...', 'CCccccb..', 'BbbbbbbB.', 'hs#SS#Ss.', 'hd#SS#SSs', '.rsSSSrs.', '..dssd...'], body: ['..sdd..', 'MMmmmnn', 'MMmmmnn', 'LLIllkk', 'MMmmnnn'] },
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
  const H = o.hand === 2 ? o.na[o.na.length - 1] : o.fa[o.fa.length - 1]; cv.meta = { head: [hx + F.hc, hy + (F.brim || 0)], hand: [Math.round(H[0]) + bx, by + Math.round(H[1]) + 1] }; cv.ax = X; cv.ay = G; return cv;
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
  hat_crown: [['g...g...g', 'Gg.gGg.gf', 'GggGrGgff', 'GgrgggbgF', 'fffffffFF'], 4, 2],
  hat_helm: [['...IiiU...', '..IIiiuU..', '.IIiiiuuU.', '.IiiiiuuU.', 'gGgggffffF', '.iu....uU.', '.iU.......'], 5, 3],
  hat_hood: [['...XXX....', '..VXXXx...', '.VXXXXXx..', 'VXXXXXXXx.', 'VXXx##xXx.', 'VXX....XXx', 'VXx.....Xx', '.XX.....x.', '.XXx......', '..Xx......'], 5, 2],
  hat_straw: [['....SSsa....', '...SSssaA...', '...ssssaA...', '...rrrttT...', 'SSSSsssssaaA', '.AaaaaaaAAA.'], 5, 2],
  hat_miner: [['...CCcd...', '..CCcccd..', '.CCccccdD.', '.CccGYccD.', 'CCccgYcddD', '.DDDDDDDD.'], 5, 3],
  hat_wreath: [['.lL.eL.lL.', 'lLPlkLwlkL', 'kl.K.k.K.k'], 5, 0],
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
  t_staf: [['..OOOo...', '.Oq..qo..', '.o....qo.', '.o.....o.', '.q....oq.', '.....oq..', '....oq...', '....o....', '....p....', '....o....', '....o....', '....o....', '....o....', '....o....', '....p....', '....o....', '....o....', '....o....', '....o....', '....o....', '....p....', '....o....', '....q....'], 4, 14],
  t_cane: [['.ooo..', 'oq.oq.', 'o..oq.', '...oq.', '...oq.', '...oq.', '...oq.', '...oq.', '...oq.', '...oq.', '...oq.', '...oq.', '...pQ.'], 3, 2],
  /* the flame comes from the game: it starts at 0.72 of the height above the hand, just inside the charred rag */
  t_torch: [['.xQ..', 'xtcQ.', 'xrtQ#', 'jhrt#', '.uUy.', '..o..', '..o..', '..p..', '..o..', '..o..', '..o..', '..p..', '..q..'], 2, 10],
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
/* ------------------------------------------------------------------ weapons for the armies of Olaf. Everything looks to the right; the anchor is where the hand holds it */
Object.assign(ART_THINGS, {
  /* crossbow seen a little from above: the stock, the bow across its front, the string drawn back to the nut, the head of the bolt */
  t_kruisboog: [['.......Oq..', '......W.Oq.', '.....W...Oq', '....W....oq', 'OooIoooooqI', 'pqQ.W....oq', '.....W...pq', '......W.pQ.', '.......pQ..'], 2, 5],
  /* lance of a rider: pennon under the point, a guard above the hand */
  t_lans: [['..I..', '.IIu.', '.IiU.', '..i..', 'rRg..', 'rRo..', 'tro..', '.to..', '..o..', '..o..', '..p..', '..o..', '..o..', '..o..', '..o..', '..p..', '..o..', '..o..', '..o..', '..o..', '..p..', '.IiU.', 'IiiuU', '..p..', '..q..', '..p..', '..o..', '..o..', '..p..', '..q..'], 2, 24],
  /* club with iron studs, the grip wound with leather */
  t_knots: [['..Oo..', '.OOop.', 'OOoIpq', 'OoopqQ', 'IoopqQ', '.OopIQ', '.oopqQ', '..opq.', '..opq.', '..oq..', '..oq..', '..pq..', '..hJ..', '..hJ..', '..qQ..'], 2, 12],
  /* sling: two cords up to the pouch with the stone in it */
  t_slinger: [['..MMm..', '.JMmzJ.', '.hJzJj.', '..hJj..', '..h.j..', '..h.j..', '..h.j..', '...hj..', '...hj..', '...hj..', '...h...', '...h...'], 3, 11],
  /* hay fork of the farmer who has to fight */
  t_vork: [['.I...I.', '.I.I.I.', '.i.I.i.', '.i.i.i.', '.u.i.u.', '.uiiiU.', '..uiU..', '...u...', '...o...', '...o...', '...p...', '...o...', '...o...', '...o...', '...o...', '...p...', '...o...', '...o...', '...o...', '...o...', '...p...', '...o...', '...o...', '...q...'], 3, 15],
  /* a hive of straw to throw, with an angry bee */
  t_korf: [['...SSs.G#', '..SSssa..', '.AaaaaaA.', '.SSsssaA.', 'AaaaaaaAA', 'SSss#saaA', 'SSs###aaA', 'AaaaaaaAA', '.AAAAAAA.'], 4, 8],
  /* war drum: hide on top, red sides laced with white cord */
  t_trom: [['..HHHHHh..', '.HHHHHHhh.', 'gHHHHHhhjf', 'rgggggggft', 'rRwrrwrrwt', 'rRrwrrwrtT', 'rRwrrwrrtT', 'fgggggggfF', '.fFFFFFFF.'], 5, 1],
});
/* helmets per people (iron grey: the game lays the colour of leather, bronze, iron, steel or gold over it) and the tall shield of the dwarves. Same rules as the hats above: the anchor is the crown of the head */
Object.assign(ART_THINGS, {
  hat_kap: [['...Iiiu...', '..IIiiiu..', '.IIiiiiuU.', '.IiiyiiuU.', 'uUuuuuuuUU', '.iu....uU.', '.iU.......'], 5, 3],
  hat_ketel: [['....IIiu....', '...IIiiuU...', '...IiiiuU...', '..gGggfffF..', 'IIIiiiiuuuUU', '.yUuuuuuUUy.'], 6, 3],
  hat_ridder: [['.RRr.......', 'RRrrt......', 'Rrt.rIiu...', '.t.IIiiuU..', '..IIiiiuuU.', '.IIiiiiuuU.', '.IgGGgggffF', '.Ii#######.', '.IiiuiiiuU.', '.Iiiu#i#uU.', '..IiiuuuU..', '...iuuUU...'], 5, 5],
  hat_elf: [['Ii.........', 'IIi...ii...', '.IIi.IiiuU.', '.iIiIiiiuuU', '..iIIiiiiuU', '..gGgGLGgff', '..iu.....uU'], 6, 3],
  hat_dwerg: [['....IiuU....', '..IIiGguUU..', '.IIiiGguuUU.', '.IiiiGguuuU.', 'gGGGGGgfffFF', 'Iiu..Iu..uUU', 'Iiu..Iu...uU', '.iu.......U.'], 6, 3],
  hat_ork: [['W..........w', 'wW........wW', '.wWIiiuU.wWv', '..wIiiiuUWv.', '..IiiiiuuU..', '.IiiIiiuuUU.', '.yUyUyUyUyU.'], 6, 3],
  hat_pan: [['...IIiiiiuU.', '...IiiiiiuU.', 'OoqIiiiiiuuU', '.qQIiiiiiuuU', '...uuuuuuUUU'], 7, 2],
});
/* the tall shield, in the colours of the realm: called by artThings */
const ART_SCHILD = ['.IIIIIiiu.', 'IMMMMCmnnu', 'IMMMCCmnnu', 'IMMMCCmnnu', 'IMCCCCccnu', 'ICCIIIiccu', 'ICCIuuicbu', 'ICCIuuicbu', 'ICCIIIiccu', 'IMCCCCccnu', 'IMMMCCmnnu', 'IMMMCCmnnu', 'IMMMCCmnnu', 'iMMMCCmnnu', '.iMMCCmnu.', '..iiiuuu..'];
{ const f = artThings; artThings = function (add) { f(add); const s = artThing(ART_SCHILD, 4, 8, { pal: ART_MPAL, rim: 0 }); artMOutline(s[0]); add('t_schild', s[0], s[1], s[2]); }; }
/* ------------------------------------------------------------------ what a battle leaves behind: a burial mound (v_heuvel_0 small, _1 large; _s under snow), a broken spear, a sword and an arrow in the ground, a torn banner in the colours of the realm */
Object.assign(ART_THINGS, {
  v_speer: [['......S.', '.....oS.', '.....o..', '....o...', '....o...', '...p....', '...o....', '..o.....', '..o.....', '.p......', '.o......', 'q.......'], 1, 11],
  v_zwaard: [['..Gf...', '..JJ...', '..hJ...', '..hJ...', 'GgffFF.', '..Iu...', '..iu...', '..Iu...', '..iU...', '..Iu...', '..iU...', '..uU...'], 3, 11],
  v_pijl: [['wR.....', 'tw.....', '.oq....', '..oq...', '...oq..', '....oq.', '.....q.'], 5, 6],
});
const ART_MOUND = ['#31472f #456339 #618646 #86ab55 #aecb69 #d0e186', '#6f86b4 #9ab0d4 #c3d4ea #e2ecf7 #f6fbff #ffffff'];
function artMound(big, snow) {
  const rx = big ? 33 : 23, ry = big ? 20 : 14, cv = new PxCanvas(rx * 2 + 18, ry + 34), cx = rx + 9, yb = ry + 24, R = artRamp(ART_MOUND[snow]), G1 = artRamp(ART_MOUND[0]), S1 = artRamp('#2d3044 #4a5064 #6b7384 #8f98a5 #b4bcc3 #d8dcdb'), W1 = artRamp('#4a3036 #6d4a3d #92694a #b78d60 #d8b685 #f0d9ae');
  for (let x = cx - rx; x < cx + rx; x++) {       /* a round back of grass, light from the upper left, blades drawn in short strokes */
    const u = (x + 0.5 - cx) / rx, k = Math.sqrt(1 - u * u), top = Math.round(yb - ry * Math.pow(k, 1.2)), bot = Math.round(yb + 4.5 * k); for (let y = top; y <= bot; y++) { const v = (bot - y) / (bot - top + 1), n = hash2(x * 5 + big, (y + (x & 1)) >> 1), l = 0.3 - u * 0.27 + v * 0.46 + (n - 0.5) * 0.2, bare = snow && v < 0.16 + n * 0.12; cv.set(x, y, (bare ? G1 : R)[clamp((bare ? 0.34 : l) * 6 | 0, 0, 5)]); }
  }
  for (let i = 0; i < (big ? 26 : 14); i++) { const u = hash2(i, 41 + big) * 1.7 - 0.85, k = Math.sqrt(1 - u * u), x = Math.round(cx + u * rx), y = Math.round(yb + 3 * k - hash2(i, 43) * ry * k * 0.9); if (!cv.get(x, y - 1) || snow) continue; cv.set(x, y, G1[1]); cv.set(x, y - 1, G1[2]); cv.set(x + 1, y - 1, G1[4]); }
  const pole = (x, y, dx, h) => { for (let i = 0; i <= h; i++) { const q = Math.round(x + dx * i / h); cv.set(q, y - i, i > h - 4 ? S1[i > h - 2 ? 5 : 4] : W1[3]); if (i === h - 3) { cv.set(q - 1, y - i, S1[3]); cv.set(q + 1, y - i, S1[2]); } } }; if (big) { pole(cx - 13, yb - ry + 7, -4, 17); pole(cx + 13, yb - ry + 7, 3, 14); } else pole(cx + 9, yb - ry + 5, 3, 13);
  const w = big ? 5 : 4, h = big ? 15 : 11, y1 = yb - ry + 5; for (let y = 0; y < h; y++) for (let x = -w; x <= w; x++) { const a = w - (y > h - 4 ? (y - h + 4) * 0.9 : 0) - (y < 2 ? 0 : 0.6 * hash2(y >> 1, 7 + big)); if (Math.abs(x + 0.2) > a) continue; const l = 0.55 - x / w * 0.3 + (hash2(x + 20, (y >> 1) + big * 9) - 0.5) * 0.22 + (y > h - 4 ? 0.16 : 0); cv.set(cx + x, y1 - y, S1[clamp(l * 6 | 0, 1, 5)]); }       /* the standing stone, with three carved strokes */
  for (const [a, b, n] of [[-2, 5, 3], [0, 4, 5], [2, 5, 3]]) for (let i = 0; i < n; i++) cv.set(cx + a, y1 - b - i, S1[1]); if (snow) for (let x = -w + 1; x < w; x++) { cv.set(cx + x, y1 - h + 1, R[4]); if (hash2(x + 9, 3) < 0.6) cv.set(cx + x, y1 - h + 2, R[3]); }
  const m = big ? 9 : 7; for (let i = 0; i < m; i++) { const a = Math.PI * (i + 0.5) / m, x = cx + Math.cos(a) * rx * 0.99, y = yb + 1 + Math.sin(a) * 5; artStone(cv, x, y + 1, 2.6 + hash2(i, 5) * 1.2, 2.3 + hash2(i, 6), S1, 60 + i + big * 11, { sides: 6, tops: 3 }); if (snow) { cv.set(x | 0, (y - 3) | 0, R[4]); cv.set((x | 0) + 1, (y - 3) | 0, R[3]); } }       /* stones around its foot */
  cv.outline(0.6, 0.42); artShade(cv, cx + 3, yb + 3, rx + 1, 5.5, 31 + big, 74); return [cv, cx, yb + 2];
}
const ART_VAAN = ['..oCc....C', '..oCCc.cCc', '..oMCCCCcb', '..oMMCCccb', '.oqMMcCcb.', '.oqnMc.cb.', '.oq.nc..b.', '.oq..b....', '.oq.......', 'oq........', 'oq........', 'oq........', 'oq........', 'pq........', 'pq........', 'q.........'];
{ const f = artThings; artThings = function (add) { f(add); for (const b of [0, 1]) { add('v_heuvel_' + b, ...artMound(b, 0)); add(`v_heuvel_${b}_s`, ...artMound(b, 1)); } const s = artThing(ART_VAAN, 0, 15, { pal: ART_MPAL, rim: 0 }); artMOutline(s[0]); add('v_vaan', s[0], s[1], s[2]); }; }
/* ------------------------------------------------------------------ the camp before a town: k_tent_0 round pavilion, _1 ridge tent (colours of the realm), k_ram_0/1 battering ram under a roof of hides, k_ladder, k_gang the mouth of a tunnel under the wall */
function artTent(v) {
  const cv = new PxCanvas(50, 50), g = 41, cx = 25, P = ART_MPAL, put = (x, y, str, sh) => cv.set(x, y, P[(str ? 'CCcbB' : 'MMmnN')[clamp(sh, 0, 4)]]);
  if (!v) {
    for (let x = -15; x <= 15; x++) { const u = x / 15.5, b = Math.round(3 * Math.sqrt(1 - u * u)), str = ((x + 48) / 6 | 0) & 1; for (let y = -10; y <= b; y++) put(cx + x, g + y, str, (u < -0.5 ? 1 : u < 0.1 ? 1 : u < 0.55 ? 2 : 3) + (y < -7 ? 1 : 0)); }
    for (let y = 0; y < 19; y++) { const h = 18 * Math.pow(1 - y / 19, 1.15); for (let x = Math.ceil(-h); x <= h; x++) { const u = h ? x / h : 0, str = ((u * 15.5 + 48) / 6 | 0) & 1; put(cx + x, g - 10 - y, str, u < -0.45 ? 0 : u < 0.1 ? 1 : u < 0.6 ? 2 : 3); } } for (let x = -17; x <= 17; x += 1) if (((x + 51) % 6) < 4) put(cx + x, g - 9, ((x + 51) / 6 | 0) & 1 ? 0 : 1, x < 0 ? 1 : 2);
    for (let y = -7; y <= 3; y++) for (let x = -3; x <= 3; x++) if (Math.abs(x) < 3.6 - (y < -3 ? (-3 - y) * 0.8 : 0)) cv.set(cx + x, g + y, P[Math.abs(x) > 2 ? '#' : 'x']); cv.set(cx, g - 30, P.O); cv.set(cx, g - 31, P.o); for (let i = 0; i < 6; i++) for (let j = 0; j < 3 - (i >> 1); j++) cv.set(cx + 1 + i, g - 33 + j + (i >> 2), P[j ? 'm' : 'M']); cv.set(cx, g - 32, P.o); cv.set(cx, g - 33, P.O);
  } else {
    for (let x = -17; x <= 17; x++) { const top = 17 - Math.abs(x) * 0.12 - (x > 12 ? (x - 12) * 0.6 : 0); for (let y = -2; y < top; y++) { const s = x + (17 - y) * 0.3; put(cx + Math.round(x * (1 - y * 0.012)), g - y, ((s + 60) / 9 | 0) & 1, y > top - 3 ? 0 : y > 9 ? 1 : y > 3 ? 2 : 3); } }
    for (let y = 0; y < 13; y++) for (let x = -Math.round((13 - y) * 0.42); x <= (13 - y) * 0.42; x++) cv.set(cx - 11 + x, g + 1 - y, P[Math.abs(x) >= Math.round((13 - y) * 0.42) ? 'b' : '#']); for (const [x, d] of [[-18, -1], [18, 1]]) for (let i = 0; i < 6; i++) cv.set(cx + x + d * (i >> 1), g - 4 + i, P.p);
  }
  artMOutline(cv); return [cv, cx, g];
}
function artRam(f) {
  const cv = new PxCanvas(78, 52), g = 43, x0 = 8, O = ARB.oak, T = ARB.timber, H = ARB.hide, I = ARB.iron, d = f ? 6 : 0, wheel = (x, y, r, k) => { cv.ell(x, y, r, r, (X, Y, u, v) => { const q = Math.hypot(u, v); return q > 0.74 ? I[clamp(3 - Math.round((u + v) * 1.2) - k, 0, 5)] : q < 0.26 ? I[4 - k] : Math.abs(u) < 0.2 || Math.abs(v) < 0.2 ? O[4 - k] : T[clamp(2 - k, 0, 5)]; }); };
  for (const x of [x0 + 13, x0 + 41]) wheel(x + 3, g - 7, 6, 1); for (const x of [x0 + 10, x0 + 46]) artLimb(cv, [[x, g - 6], [x, g - 27]], 3.4, 3.4, T, { hi: 3, lo: 0, thin: 0 });
  artLimb(cv, [[x0 + 2 + d, g - 16], [x0 + 54 + d, g - 16]], 7, 7, O, { hi: 4, lo: 1, thin: 0 }); for (const x of [14, 34, 48]) for (let y = -19; y < -12; y++) { cv.set(x0 + x + d, g + y, I[y < -17 ? 5 : 3]); cv.set(x0 + x + 1 + d, g + y, I[1]); } cv.ell(x0 + 57 + d, g - 16, 6.4, 5.2, (X, Y, u, v) => I[clamp(Math.round(3.5 - u * 1.1 - v * 1.5), 0, 5)]); for (const x of [18, 40]) cv.line(x0 + x, g - 27, x0 + x + d, g - 19, H[4]);
  cv.poly([[x0 - 1, g - 23], [x0 + 57, g - 23], [x0 + 49, g - 38], [x0 + 7, g - 38]], (x, y) => { const n = hash2(x >> 3, y >> 2), v = (g - 23 - y) / 15; return H[clamp(Math.round(1.7 + v * 2.4 + (n - 0.5) * 1.8 - (((x + (y >> 2) * 3) % 8) === 0 ? 1.4 : 0)), 0, 5)]; }); for (let x = x0 + 7; x < x0 + 50; x++) { cv.set(x, g - 38, O[4]); cv.set(x, g - 37, O[2]); }
  artLimb(cv, [[x0 + 1, g - 8], [x0 + 55, g - 8]], 5, 5, O, { hi: 4, lo: 1, thin: 0 }); for (const x of [x0 + 10, x0 + 46]) wheel(x, g - 5, 7, 0); cv.outline(0.6, 0.42); artShade(cv, x0 + 30, g + 1, 31, 4.5, 61 + f, 80); return [cv, x0 + 28, g];
}
function artLadders() { const cv = new PxCanvas(40, 58), g = 50, O = ARB.oak; for (const [x, dx] of [[8, 9], [21, 8]]) { for (const q of [0, 7]) artLimb(cv, [[x + q, g], [x + q + dx, g - 44]], 2.4, 2.4, O, { hi: 4, lo: 1, thin: 0 }); for (let y = 5; y < 43; y += 5) { const X = Math.round(x + dx * y / 44); cv.rect(X + 1, g - y, 7, 2, O[4]); cv.rect(X + 1, g - y + 1, 7, 1, O[1]); } } cv.outline(0.6, 0.42); return [cv, 18, g]; }
function artGang() {
  const cv = new PxCanvas(64, 44), g = 34, D = artRamp('#3a2430 #5a3a34 #7d5640 #a0764f #c0986a #dcbb8c'), O = ARB.oak; cv.ell(32, g - 5, 25, 13, (x, y, u, v) => v > 0.62 ? 0 : D[clamp(Math.round(2.9 - u * 1.3 - v * 1.7 + (hash2(x >> 1, y) - 0.5) * 1.5), 0, 5)]); for (let y = 0; y < 14; y++) for (let x = -7; x <= 7; x++) if (Math.abs(x) < 7 - (y > 10 ? y - 10 : 0)) cv.set(31 + x, g + 1 - y, pxHex(y > 8 ? '#20151f' : '#2c1d28'));
  for (const x of [23, 39]) artLimb(cv, [[x, g + 1], [x, g - 13]], 3.4, 3.4, O, { hi: 4, lo: 1, thin: 0 }); artLimb(cv, [[21, g - 13], [42, g - 13]], 4, 4, O, { hi: 5, lo: 1, thin: 0 }); for (let i = 0; i < 9; i++) artStone(cv, 8 + hash2(i, 3) * 48, g + 2 + hash2(i, 4) * 3, 2 + hash2(i, 5) * 1.6, 1.8 + hash2(i, 6), D, 80 + i, { sides: 6, tops: 3 }); cv.outline(0.6, 0.42); artShade(cv, 33, g + 2, 27, 5, 71, 76); return [cv, 32, g + 1];
}
{ const f = artThings; artThings = function (add) { f(add); for (const v of [0, 1]) { add('k_tent_' + v, ...artTent(v)); add('k_ram_' + v, ...artRam(v)); } add('k_ladder', ...artLadders()); add('k_gang', ...artGang()); }; }
/* Saskia's catapult (k_katapult_0 loaded, _1 throws, _2 on the move), kept inside a block: when her other machines come (artMachines), hers takes over and nothing clashes */
{
  function artWiel(cv, cx, cy, r, a = 0, o = {}) { const R = o.R || ARB.timber, I = ARB.iron, d = o.d || 0; for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) { const u = x + 0.5 - cx, v = y + 0.5 - cy, q = Math.hypot(u, v), k = ((Math.atan2(v, u) + a + 12.566) / 6.2832 * 6) % 1, s = (u + v) / r; if (q > r) continue; let c = 0; if (q > r - 1.1) c = I[clamp(Math.round(3.2 - s * 1.5 - d), 0, 5)]; else if (q > r - 2.9) c = R[clamp(Math.round(3.5 - s * 1.4 - d), 0, 5)]; else if (q < 1.9) c = I[clamp(Math.round(4 - s * 2 - d), 0, 5)]; else if (Math.abs(k - 0.5) * q * 1.05 < 0.72) c = ARB.oak[clamp(Math.round(4 - s - d), 0, 5)]; else if (o.vol) c = R[clamp(Math.round(2.6 - s - d), 0, 5)]; if (c) cv.set(x, y, c); } }
  const artBalk = (cv, x0, y0, x1, y1, w, R = ARB.oak, hi = 4, lo = 1) => artLimb(cv, [[x0, y0], [x1, y1]], w, w, R, { hi, lo, thin: 0 });
  const artKogel = (cv, x, y, r, R = ARB.stone) => cv.ell(x, y, r, r * 0.96, (X, Y, u, v) => artT(R, 3.3 - u * 1.5 - v * 1.4 + (hash2(X >> 1, Y >> 1) - 0.5) * 0.9 + (u * u + v * v > 0.86 && u + v > 0 ? -0.8 : 0)));
  const artStof = (cv, L) => { for (const [x, y, r] of L) cv.ell(x, y, r, r * 0.7, (X, Y) => cv.get(X, Y) ? undefined : pxAlpha(pxHex('#d9c7a4'), 150)); };
  /* humans: a catapult with an arm in a skein of rope */
  function artKatapult(f) {
    const cv = artSheet(124, 112, 60, 94), x = cv.cx, g = cv.gy, O = ARB.oak, T = ARB.timber, I = ARB.iron, M = cv.meta, a = f === 2 ? 0.52 : 0, los = f === 1; M.man = [[x - 24, g - 21], [x - 58, g - 3], [x + 39, g - 4]]; M.los = [x + 8, g - 76];
    for (const q of [-17, 21]) artWiel(cv, x + q, g - 15, 8.6, a, { d: 1 }); artBalk(cv, x - 29, g - 23, x + 31, g - 23, 5, T, 3, 0); for (const q of [-25, -9, 11, 27]) artBalk(cv, x + q, g - 23, x + q - 3, g - 11, 4, O, 4, 2);      // far side and the cross beams
    artBalk(cv, x + 13, g - 23, x + 13, g - 54, 5, T, 4, 1); artBalk(cv, x - 7, g - 23, x + 12, g - 45, 3.4, T, 4, 1); artBalk(cv, x + 28, g - 23, x + 15, g - 42, 3, T, 3, 0);
    if (los) artLimb(cv, [[x - 2, g - 17], [x + 4, g - 42], [x + 6, g - 68]], 5.4, 3.6, O, { hi: 5, lo: 2 });
    cv.ell(x - 2, g - 18, 7.4, 8, (X, Y, u, v) => ARB.hide[clamp(Math.round(3.7 - u * 1.2 - v + (((X + Y * 2) & 3) === 0 ? -1.7 : 0.3)), 0, 5)]);      // skein of rope
    if (!los) artLimb(cv, [[x - 1, g - 19], [x - 20, g - 23], [x - 38, g - 28]], 5.4, 3.6, O, { hi: 5, lo: 2 });
    if (!los) { cv.ell(x - 43, g - 28, 8.4, 4.4, (X, Y, u, v) => T[v < 0 ? 1 : 3]); artKogel(cv, x - 43, g - 34, 7.6); for (let i = -9; i < 9; i++) { const Y = g - 28 + Math.round(3.6 * Math.sqrt(1 - (i / 9.2) ** 2)); for (let k = 0; k < 3; k++) cv.set(x - 43 + i, Y - 1 + k, O[[5, 3, 1][k]]); } }
    else { cv.ell(x + 7, g - 73, 6, 7.4, (X, Y, u, v) => O[clamp(Math.round(3.4 - u * 1.3 - v), 1, 5)]); cv.ell(x + 8, g - 73, 3.8, 5.2, (X, Y, u) => T[u < -0.2 ? 0 : 1]); }
    /* near side: brace, post, the padded bar that stops the arm, beam with iron bands */
    for (let j = 0; j < 12; j++) for (let i = 0; i < 9; i++) { const X = x + 9 + i - Math.round(j * 0.3), Y = g - 56 + j; cv.set(X, Y, j % 4 === 3 ? ARB.hide[i < 4 ? 5 : 3] : ARB.red[clamp(4 - (i >> 1) + (j === 0 ? 1 : 0) + (i > 7 ? -1 : 0), 0, 5)]); }
    artBalk(cv, x - 13, g - 12, x + 9, g - 37, 4, O, 4, 1); artBalk(cv, x + 27, g - 12, x + 12, g - 34, 3.4, O, 4, 1); artBalk(cv, x + 10, g - 10, x + 10, g - 46, 5.6, O, 5, 1); artBalk(cv, x - 32, g - 11, x + 30, g - 11, 6.4, O, 4, 1);
    for (const q of [-30, 8, 26]) { cv.rect(x + q, g - 14, 4, 7, I[3]); cv.rect(x + q, g - 14, 4, 1, I[5]); cv.rect(x + q + 3, g - 14, 1, 7, I[1]); cv.set(x + q + 1, g - 11, I[5]); } for (const y of [-24, -40]) { cv.rect(x + 7, g + y, 6, 2, ARB.hide[5]); cv.rect(x + 7, g + y + 2, 6, 1, ARB.hide[2]); }
    /* winch at the back with the rope that holds the arm down */
    if (!los) { cv.line(x - 26, g - 19, x - 30, g - 26, ARB.hide[5]); cv.line(x - 25, g - 19, x - 29, g - 26, ARB.hide[3]); } else { cv.line(x - 26, g - 19, x - 34, g - 15, ARB.hide[5]); cv.line(x - 34, g - 15, x - 37, g - 5, ARB.hide[4]); } for (const [p, q] of [[1, -9], [8, 4], [-8, 4], [-1, 9]]) cv.line(x - 26, g - 16, x - 26 + p, g - 16 + q, O[4]); cv.ell(x - 26, g - 16, 4, 4, (X, Y, u, v) => T[clamp(Math.round(3.6 - u - v), 0, 5)]); cv.set(x - 26, g - 16, I[5]);
    for (const q of [-20, 18]) artWiel(cv, x + q, g - 6, 10, a); if (los) artStof(cv, [[x - 31, g + 2, 4], [x - 36, g, 3], [x + 29, g + 2, 4], [x + 35, g + 1, 3]]);
    return artDone(cv, 34, 1001 + f);
  }
  const f = artThings; artThings = function (add) { f(add); if (typeof artMachines !== 'function') for (let q = 0; q < 3; q++) { const cv = artKatapult(q); add('k_katapult_' + q, cv, cv.cx, cv.gy, cv.meta); } };
}
/* ------------------------------------------------------------------ animals: the colours they share and the poses
   letters a..f = coat from dark to light; the rest has fixed colours */
const ART_FUR = { '#': pxHex('#241824'), w: pxHex('#fbf5e6'), W: pxHex('#d9cdbb'), p: pxHex('#e89a94'), P: pxHex('#b9686a'), k: pxHex('#4a3a42'), K: pxHex('#33262f'), o: pxHex('#cdb48a'), O: pxHex('#f0dcb0'), q: pxHex('#8f7452'), h: pxHex('#3a2a30'), H: pxHex('#5d4a4a'), y: pxHex('#f2d27a'), n: pxHex('#241824') };
const ART_BPOSE = ['w0', 'w1', 'w2', 'w3', 'g0', 'z0'];
/* ------------------------------------------------------------------ more animals
   A four-legged animal is built from soft ovals (the coat), a drawn head on a neck, a tail and four legs that step.
   Everything is given from the point on the ground under the middle of the body; the animal looks to the right. */
const ART_ZP = { ...ART_FUR, r: pxHex('#d8433b'), R: pxHex('#8f2434'), t: pxHex('#f08a2c'), T: pxHex('#b0561e'), x: pxHex('#1c1620'), X: pxHex('#3a3140'), g: pxHex('#2f8f5a'), G: pxHex('#1c5a44'), u: pxHex('#8f9aa8'), U: pxHex('#5a6474'), i: pxHex('#f3ead0'), I: pxHex('#cbb994'), l: pxHex('#5a9ad8'), L: pxHex('#2f5fa8'), s: pxHex('#c9d3da'), S: pxHex('#8d98a6'), m: pxHex('#4a3636'), M: pxHex('#2e2228'), Y: pxHex('#c9982c'), v: pxHex('#7a5a3a'), V: pxHex('#523a2c') };
/* coat of overlapping ovals shaded as one body: light on the back, dark under the belly. part: [x, y, rx, ry, tone, ramp no., not counted for the light] */
const ART_COAT = new Map();
function artCoat(cv, parts, ramps, o = {}) {   // o.key with o.ox, o.oy: the same coat at another place is worked out once and kept
  const RS = Array.isArray(ramps[0]) || ramps[0] instanceof Uint32Array ? ramps : [ramps], ox = o.ox || 0, oy = o.oy || 0, n = RS[0].length - 1; let K = o.key ? ART_COAT.get(o.key) : null;
  if (!K) {
    const np = parts.length, PX = new Float64Array(np), PY = new Float64Array(np), IX = new Float64Array(np), IY = new Float64Array(np), DT = new Float64Array(np); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, a0 = 1e9, b0 = 1e9, a1 = -1e9, b1 = -1e9;
    parts.forEach((p, q) => { const x = p[0] - ox, y = p[1] - oy; PX[q] = x; PY[q] = y; IX[q] = 1 / p[2]; IY[q] = 1 / p[3]; DT[q] = p[4] || 0; a0 = Math.min(a0, x - p[2]); a1 = Math.max(a1, x + p[2]); b0 = Math.min(b0, y - p[3]); b1 = Math.max(b1, y + p[3]); if (p[6]) return; x0 = Math.min(x0, x - p[2]); x1 = Math.max(x1, x + p[2]); y0 = Math.min(y0, y - p[3]); y1 = Math.max(y1, y + p[3]); });
    const X0 = Math.floor(a0) - 3, Y0 = Math.floor(b0) - 3, w = Math.ceil(a1) - X0 + 4, h = Math.ceil(b1) - Y0 + 4, tn = new Int8Array(w * h).fill(-1), pr = new Uint8Array(w * h);
    const hi = o.hi === undefined ? 4.9 : o.hi, lo = o.lo === undefined ? 1.9 : o.lo, cu = o.curv === undefined ? 0.7 : o.curv, f = o.fur ? artField(o.fur[0], o.fur[1], 0.45, o.fur[3] || 93) : null, fa = f ? o.fur[2] : 0, rag = o.rag || 0, pw = o.pw || 0.9, sd = o.side === undefined ? 0.7 : o.side, iy = 1 / (y1 - y0), ix = 1 / (x1 - x0);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      let x = X0 + i + 0.5, y = Y0 + j + 0.5, k = 0; if (f) { const q = (((Y0 + j) % 96 + 96) % 96) * 96 + ((X0 + i) % 96 + 96) % 96; k = f.rr[q] - 0.5; if (rag) { const r2 = o.ragV ? rag * clamp((y - y0) * iy * 1.5 - 0.15, 0.12, 1) : rag; x += f.dx[q] * r2; y += f.dy[q] * r2; } }
      let hit = -1, z = 0; for (let q = np - 1; q >= 0; q--) { const u = (x - PX[q]) * IX[q]; if (u >= 1 || u <= -1) continue; const v = (y - PY[q]) * IY[q], s = u * u + v * v; if (s < 1) { hit = q; z = Math.sqrt(1 - s); break; } } if (hit < 0) continue;
      let V = (y - y0) * iy; V = V < 0 ? 0 : V > 1 ? 1 : V; const T = hi - (hi - lo) * Math.pow(V, pw) - ((x - x0) * ix - 0.4) * sd + (z - 0.6) * cu + DT[hit] + k * fa; tn[j * w + i] = T < 0 ? 0 : T > n ? n : Math.round(T); pr[j * w + i] = hit;
    }
    K = { X0, Y0, w, h, tn, pr }; if (o.key) ART_COAT.set(o.key, K);
  }
  const { X0, Y0, w, h, tn, pr } = K, rim = o.rim !== 0, pat = o.pat;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const q = j * w + i, t = tn[q]; if (t < 0) continue; const under = j + 1 >= h || tn[q + w] < 0, X = X0 + i + ox, Y = Y0 + j + oy, T = under && rim ? (t > 0 ? t - 1 : 0) : t, c = pat ? pat(X, Y, T, pr[q], RS) : 0; cv.set(X, Y, c || RS[parts[pr[q]][5] || 0][T]); }
}
/* one leg from the hip to the foot. C = colours [lit, middle, shade, foot]; ph: 0 forward, 1 under the body, 2 behind, 3 lifted, -1 standing */
function artLegQ(cv, x, yt, yg, w0, w1, C, o = {}) {
  const ph = o.ph === undefined ? -1 : o.ph, st = o.stride || 2, s = ph < 0 ? 0 : [st, 0, -st, st * 0.4][ph], up = ph === 3 ? (o.lift || 2) : 0, n = Math.max(1, yg - up - yt), bd = (o.bend || 0) * (ph === 3 ? 2.2 : 1), fh = o.fh || 1; let a = 0, b = 0;
  for (let i = 0; i <= n; i++) { const t = i / n, cx = x + s * t + Math.sin(t * Math.PI) * bd, w = w0 + (w1 - w0) * t; a = Math.round(cx - w / 2); b = Math.max(a + 1, Math.round(cx + w / 2)); const y = yt + i, foot = i > n - fh, K = o.sock && t >= o.sock[0] ? o.sock[1] : C, bd2 = o.bands && i % 3 === 1 && !foot; for (let X = a; X < b; X++) cv.set(X, y, bd2 ? o.bands : foot ? K[3] : X === a && b - a > 2 ? K[0] : X === b - 1 && b - a > 1 ? K[2] : K[1]); }
  if (o.paw) { cv.set(b, yg - up, C[o.paw > 1 ? 3 : 1]); if (o.paw > 2) cv.set(a - 1, yg - up, C[3]); }
}
/* blit a drawn part with a dark seam where it lies on what is there already */
function artStamp(cv, rows, pal, x, y, flip) { const hh = rows.length, ww = Math.max(...rows.map(r => r.length)), at = (i, j) => { const r = rows[j]; if (!r) return 0; const c = r[flip ? ww - 1 - i : i]; return c && c !== '.' && c !== ' ' ? pal[c] : 0; }, o = []; for (let j = -1; j <= hh; j++) for (let i = -1; i <= ww; i++) if (!at(i, j) && (at(i + 1, j) || at(i, j - 1) || at(i - 1, j) || at(i, j + 1))) { const c = cv.get(x + i, y + j); if (c >>> 24 === 255) o.push(x + i, y + j, pxMix(c, PX_INK, 0.4)); } for (let k = 0; k < o.length; k += 3) cv.set(o[k], o[k + 1], o[k + 2]); for (let j = 0; j < hh; j++) for (let i = 0; i < ww; i++) { const c = at(i, j); if (c) cv.set(x + i, y + j, c); } }

const ART_ZOO = {
  wolf: { cw: 64, ch: 44, ramp: '#2b2937 #474858 #6b6d7b #9395a0 #bfc0c5 #ebe8e2', coatR: '#83848f #a9aab1 #8f919b #717380 #555766 #6d7080', B: [[0, -12.8, 8.6, 3.7], [-6.4, -12.3, 4.2, 4.5], [5.4, -12.9, 4.8, 5], [-10.8, -11.6, 3.8, 2.2, 0.2, 0, 1], [-14, -9.2, 2.7, 2.9, 0, 0, 1], [-15.4, -6, 1.9, 2.4, -0.6, 0, 1]], fur: [2.2, 3, 0.9], rag: 0.5, leg: [8, 2.7, 1.7, 2.4, 2], lx: [-8, -5, 5, 8], lc: 'eddc', lf: 'cbbb', bend: [-1, 0.3], paw: 1,
    maneB: [[7, -15.4, 4.4, 5.2]], maneR: '#83848f #b4b5ba #a4a5ae #7d7f8b #5d5f6d #6d7080', neck: [7, -15, 5.6, 5], neckR: '#83848f #b4b5ba #a4a5ae #7d7f8b #5d5f6d #6d7080', na: [2, 5], head: ['..b..b......', '.bcb.bb.....', '.bkc.ckb....', '.bccccccb...', 'bccccccccb..', 'cddc#ydcccc.', 'deeedddcddnn', 'ffeeeeeeeenn', '.fffeefffff.', '..ffff......'], hx: 7, hy: -25, hg: [4, 14], hz: [3, 9] },
  tamwolf: { like: 'wolf', ramp: '#17151f #2c2a38 #46475a #686a78 #90929c #c2c2c4', coatR: '#54556a #75778a #5b5d6d #434555 #2e2f3e #4a4c5e', maneR: '#54556a #7e808f #6b6d7c #4c4e5e #34354a #4a4c5e', neckR: '#54556a #7e808f #6b6d7c #4c4e5e #34354a #4a4c5e', gear: [['..i.......i.', '..vVVVVVVVv.', '.VvvvvvvvvV.', '.RrrrrrrrrR.', '.RrriwwirrR.', '.RrrwxwxrrR.', '..RrriwirR..', '...r..r..r..'], -7, -18], spikes: 1, head: ['..b..b......', '.bcb.bb.....', '.bkc.ckb....', '.bccccccb...', 'bcccrrcccb..', 'cddc#rrcccc.', 'deeedddcddnn', 'ffeeeeeeeenn', '.fffeefffff.', '..ffff......'] },
  hinde: { cw: 64, ch: 58, rest: [1, 2], ramp: '#43262b #70402f #9f6238 #c58b4c #e0b379 #f5deb4', B: [[0, -16.4, 9, 4.2], [-7, -16.8, 4.6, 4.8], [6.6, -16.6, 4.4, 5.2]], dapple: 1, rump: [-10.4, -19, -13.4], belly: [-13.8, 0, 'O'], leg: [12, 2.3, 1.4, 2.4, 3], lx: [-8, -6, 6, 8], lc: 'dcbn', lf: 'cbbn', bend: [-1, 0.3],
    neck: [8, -18.5, 5, 3.4], na: [2, 5], head: ['e...e....', 'de.dde...', '.ddddd...', '.cdd#dd..', '.cdddddek', '..ccdddfk', '...ccff..'], hx: 9, hy: -31, hg: [5, 23], hz: [2, 12], tail: [[[-11, -19], [-12.6, -16]], 2.4, 1.8, 'w', 'W'] },
  hert: { like: 'hinde', dapple: 0, ch: 64, ramp: '#3b2028 #653830 #925638 #b97a43 #d8a769 #f0d3a2', B: [[0, -17.2, 9.8, 4.6], [-7.6, -17.6, 4.9, 5.3], [7.2, -17.8, 5.2, 6.2]], rump: [-11.4, -20, -14], belly: [-14, 0, 'O'], leg: [12, 2.7, 1.7, 2.4, 3], lx: [-9, -6, 6, 9], neck: [9, -20, 7.6, 5], na: [2, 5], mg: 0.3, maneB: [[9.4, -20.4, 4.6, 6.6]], maneR: '#33191f #4a2726 #63382b #7d4a32 #94603a #ad774a', neckR: '#33191f #4a2726 #63382b #7d4a32 #94603a #ad774a', hx: 11, hy: -33, hz: [2, 12], hg: [5, 24], tail: [[[-12, -20], [-13.6, -17]], 2.4, 1.8, 'w', 'W'],
    rack: [[[[12, -33], [10, -35], [7, -37], [5, -40], [5, -44]], [[7, -37], [3, -38]], [[5, -40], [1, -42]], [[5, -42], [8, -45]], [[10, -35], [9, -39]]], [[[14, -33], [16, -35], [19, -37], [21, -40], [21, -44]], [[19, -37], [20, -34], [22, -34]], [[21, -40], [24, -42]], [[21, -42], [18, -45]], [[16, -35], [15, -39]]]] },
  ezel: { cw: 64, ch: 54, rest: [0, 2], ramp: '#40353f #665960 #8b7e7e #aea299 #cdc3b4 #eae2d3', B: [[0, -14.8, 9.4, 4.7], [-6.8, -15.2, 4.8, 5.4], [6.6, -15, 4.6, 5.6]], belly: [-12.4, 0, 'f'], leg: [10, 2.8, 1.8, 2.3, 2], lx: [-8, -5, 5, 8], lc: 'dcbn', lf: 'cban', bend: [-0.8, 0.3],
    neck: [8, -17, 6, 4.2], na: [2, 6], mane: 'Mm', head: ['.b...b....', '.cb..cb...', '.dkb.dkb..', '.ddk.ddk..', '..dkc.dkc.', '..cdcccd..', '..cddddd..', '...cdd#dd.', '...cdddddf', '....cddfff', '.....cefff', '......cfk.'], hx: 8, hy: -32, hg: [5, 19], hz: [2, 10], tail: [[[-11, -18], [-13, -14], [-13, -9]], 1.6, 1.4, 'c', 'b'], tuft: 'm' },
  pakezel: { like: 'ezel', gear: [['....RrrtrrR.....', '...RrttrtrrRr...', '..VvVVVVVVvVV...', '.oOOoVRrRVoOOo..', 'oOOOooVrVoOOOoo.', 'oOOoooVtVoOOoooq', 'oOooooqVqoOooooq', 'ooooqq.V.ooooqq.', '.qqqq.....qqqq..'], -9, -22] },
  tamhinde: { like: 'hinde', dapple: 0, rump: 0, belly: 0, ramp: '#7f8498 #aab0c0 #d0d5de #e9edf1 #f8fafb #ffffff' },
  tamhert: { like: 'hert', rump: 0, belly: 0, ramp: '#7f8498 #aab0c0 #d0d5de #e9edf1 #f8fafb #ffffff', maneR: '#7f8498 #a3aabb #c4cad6 #dce1e8 #eef1f4 #ffffff', neckR: '#7f8498 #a3aabb #c4cad6 #dce1e8 #eef1f4 #ffffff', pal: { O: '#fff3b0', o: '#f2c94c', q: '#b98a2a' } },
  koe: { cw: 76, ch: 54, rest: [1, 3], ramp: '#2a161c #4e2a28 #774631 #a0673e #c48f58 #e5c48e', B: [[0, -15.6, 12.6, 6.6], [-9, -15.6, 5.8, 7], [8, -17, 7, 8], [6, -21.4, 5.4, 3.6, 0.2]], fur: [2.6, 4.2, 0.95], rag: 1, ragV: 1, leg: [9, 3.8, 3, 2.4, 2], lx: [-10, -7, 7, 10], lc: 'cbbn', lf: 'baan', bend: [-0.5, 0.2],
    neck: [11, -18, 10, 8], na: [2, 5], head: ['..abab......', '.ababcbb....', 'bcbbcbccc...', 'bccbb#dddc..', '.bcccdddddef', '.abccdddefff', '..abccddffnf', '...abbccfff.', '.....bbff...'], hx: 12, hy: -25, hg: [3, 13], hz: [2, 10], horn: [[[16, -23], [20, -24], [24, -28], [23, -33]], 2.6, 1.2, 'OOq'], hornD: [-4, -1], tail: [[[-14, -21], [-16, -15], [-16, -8]], 1.8, 1.6, 'c', 'b'], tuft: 'a' },
  paard: { rest: [1, 2], ramp: '#3d2a2c #6b4a36 #987043 #bf9657 #dcbc7c #f2dca8', B: [[0, -17, 11, 5.5], [-8, -17.6, 5.6, 6.3], [8, -17.2, 5, 6.4]], leg: [12, 3.4, 2, 2.6, 3], lx: [-9, -6, 7, 10], lc: 'cbax', lf: 'baax', sock: [0.45, 'mMMx'], bend: [-0.9, 0.3],
    neck: [9, -19, 7, 4.4], na: [2, 4], mane: 'Mm', head: ['.dc......', 'cddd.....', 'cdd#dd...', '.cdddddd.', '..ccdddee', '....ccdek', '......ckk'], hx: 13, hy: -32, hg: [5, 21], hz: [3, 12], tail: [[[-12, -21], [-16, -18], [-16, -8]], 3, 2.2, 'M', 'm'] },
  tampaard: { like: 'paard', ramp: '#2f1a22 #55302a #7e4a30 #a56a3c #c68d52 #e3b67c', sock: [0.55, 'wWSx'], head: ['.dc......', 'cddd.....', 'cdw#dd...', '.cdwwddd.', '..ccwwdee', '....ccwwk', '......ckk'], collar: 1 },
  vos: { cw: 56, ch: 40, ramp: '#4a2420 #7e3c22 #b05a26 #d87e30 #f0a54c #fbd08a', B: [[0, -8.4, 7, 3.3], [-5, -8.6, 3.6, 3.7], [5, -8.8, 3.6, 3.8], [-10, -8, 4.6, 2.7, -0.3, 0, 1], [-14.4, -6.6, 2.7, 2.2, 0, 1, 1]], R2: '#8a8f9c #b9bfc8 #dfe3e6 #ffffff #ffffff #ffffff', leg: [5, 2, 1.4, 1.8, 2], lx: [-6, -4, 4, 6], lc: 'XXxx', lf: 'xxxx', bend: [-0.5, 0.2],
    neck: [5, -10, 4, 3.4], na: [1, 4], head: ['c...c...', 'Xc.cX...', 'ceeedc..', 'cee#eee.', '.ceeeewn', '..wwwww.', '...ww...'], hx: 5, hy: -17, hg: [3, 9], hz: [2, 7] },
  poolvos: { like: 'vos', ramp: '#7a7f92 #a7adbb #cdd3da #e6eaee #f6f8fa #ffffff', lc: 'edcc', lf: 'dccb', head: ['c...c...', 'dc.cd...', 'ceeedc..', 'cee#eee.', '.ceeeefn', '..fffff.', '...ff...'] },
  geit: { rest: [1, 2], cw: 56, ch: 48, ramp: '#3a2e30 #5e4c44 #84705c #a69476 #c5b796 #e2d8ba', B: [[0, -11, 7.4, 4], [-5, -11.3, 4, 4.3], [4.6, -11.6, 4, 4.6]], leg: [7, 2.4, 1.6, 2, 2], lx: [-6, -4, 4, 6], lc: 'cbak', lf: 'baak', bend: [-0.6, 0.2], fur: [2, 3.4, 0.9],
    neck: [6, -13, 5, 3.6], na: [1, 3], head: ['.dc....', 'cddd...', 'cd#ddd.', '.cdddee', '..ccden', '...ee..', '...e...'], hx: 8, hy: -21, hg: [3, 13], hz: [1, 8], horn: [[[10, -20], [8, -25], [3, -27], [-1, -24]], 2.4, 1, 'oOq'], tail: [[[-9, -14], [-11, -16]], 2, 1.4, 'c', 'b'] },
  tamgeit: { like: 'geit', ramp: '#6f6672 #a59c9a #cfc7ba #e8e2d4 #f7f3e8 #ffffff', lc: 'edck', lf: 'dcbk', horn: [[[10, -20], [9, -23], [7, -24]], 1.6, 1, 'oOq'], udder: [-6, -7], bell: 1 },
  leeuwin: { cw: 72, ch: 48, ramp: '#4a2e26 #7a5232 #a67a40 #c99e54 #e2c078 #f4dea6', B: [[0, -14, 10.5, 4.9], [-8, -13.4, 5.2, 5.4], [7, -13.6, 5.6, 5.8]], leg: [8, 3, 2.4, 2.6, 2], lx: [-9, -6, 6, 9], lc: 'dcbb', lf: 'cbaa', bend: [-0.7, 0.3], paw: 1,
    neck: [8, -15, 7, 6], na: [1, 4], head: ['.cc......', 'cddcc....', 'cddddddd.', 'cdd#ddeee', 'cdddddeen', '.cddddee.', '..cddee..'], hx: 10, hy: -22, hg: [3, 10], hz: [2, 8], tail: [[[-12, -15], [-17, -11], [-20, -15], [-19, -20]], 1.7, 1.4, 'c', 'b'], tuft: 'M' },
  leeuw: { like: 'leeuwin', maneB: [[8.5, -16.5, 7, 8.2], [11, -21, 6, 6]], maneR: '#2e1a1e #4d2a22 #71402a #965a30 #b87a3e #d49c58', hy: -23, hx: 11 },
  tijger: { like: 'leeuwin', ramp: '#4a2418 #8a4420 #c26a24 #e8912e #f8b64e #fdd98a', B: [[0, -13.6, 12, 4.8], [-9, -13.2, 5.2, 5.2], [8, -13.4, 5.4, 5.6]], lx: [-10, -7, 7, 10], stripes: 1, head: ['.xc......', 'cddcx....', 'cdxddddd.', 'cdd#dxwww', 'cxddddwwn', '.cdxdwww.', '..cwwww..'], hx: 11, tail: [[[-13, -15], [-18, -11], [-22, -14], [-22, -19]], 1.8, 1.6, 'd', 'x'], tuft: 'x' },
  kameel: { rest: [0, 2], cw: 72, ch: 68, ramp: '#5a3a2c #8a6040 #b58a58 #d4ae76 #e9cf9c #f8ebc8', B: [[0, -21, 10.5, 5.6], [-8, -20.5, 5.4, 6.2], [8, -20.6, 4.8, 6.6], [-1, -27, 6.4, 5.2, 0.2]], leg: [15, 3, 2, 2.6, 3], lx: [-9, -6, 7, 10], lc: 'dcbv', lf: 'cbav', bend: [-0.5, 0.3], fh: 2, knee: 1,
    neck: [[[10, -21], [15, -21], [17, -28], [17, -35]], 5, 3.2], na: [1, 4], head: ['.dd.....', 'cddddd..', 'cd#dddde', '.cdddddn', '..ccdde.'], hx: 15, hy: -40, hg: [6, 30], hz: [4, 18], tail: [[[-12, -23], [-14, -18], [-13, -13]], 1.6, 1.4, 'c', 'b'] },
  zebra: { like: 'paard', ramp: '#6a6672 #9a96a0 #c8c5c8 #e6e4e2 #f7f6f2 #ffffff', zeb: 1, mane: 'xX', sock: null, lc: 'edcx', lf: 'dcbx', bands: 'x', head: ['.dx......', 'xddx.....', 'cxd#xd...', '.cdxdxdd.', '..xcdxdee', '....xcdXX', '......XXX'], tail: [[[-12, -21], [-15, -18], [-15, -10]], 2, 1.6, 'd', 'e'], tuft: 'x' },
  veulen: { rest: [0, 2], cw: 56, ch: 48, ramp: '#3d2a2c #6b4a36 #987043 #bf9657 #dcbc7c #f2dca8', B: [[0, -14, 7, 3.6], [-5, -14.4, 3.8, 4.2], [5, -14.2, 3.4, 4.3]], leg: [10, 2.2, 1.5, 2.2, 3], lx: [-6, -4, 4, 6], lc: 'cbax', lf: 'baax', bend: [-0.8, 0.3],
    neck: [5, -16, 4.6, 3.2], na: [1, 3], mane: 'Mm', head: ['.dc....', 'cddd...', 'cd#ddd.', '.ccddde', '...ccek'], hx: 8, hy: -25, hg: [3, 17], hz: [2, 10], tail: [[[-8, -16], [-10, -14], [-10, -10]], 2.4, 1.8, 'M', 'm'] },
  rendier: { rest: [1, 2], cw: 64, ch: 64, ramp: '#3a3034 #5c4c48 #80705e #a49478 #c6b898 #e4dcc0', R2: '#8a8f9c #b9bfc8 #dfe3e6 #f4f6f6 #ffffff #ffffff', B: [[0, -15, 9.5, 5], [-7, -15.4, 5, 5.6], [7, -15, 5, 6.4], [8.4, -13.4, 3.4, 4.6, 0, 1]], leg: [10, 2.6, 1.8, 2.2, 2], lx: [-8, -5, 6, 9], lc: 'cbak', lf: 'baak', sock: [0.6, 'edck'], bend: [-0.7, 0.3],
    neck: [8, -18, 6.4, 4.6], na: [1, 3], head: ['.dc.....', 'cddd....', 'cd#ddd..', '.cdddde.', '..ccdenn', '....ee..'], hx: 11, hy: -28, hg: [4, 19], hz: [2, 11], tail: [[[-10, -18], [-12, -17]], 2.4, 2, 'f', 'e'],
    antler: [[[13, -27], [10, -33], [12, -38], [17, -40]], [[11, -32], [7, -36]], [[11.6, -36], [10, -41]], [[14, -27], [18, -30], [20, -29]], [[15, -39], [16, -43]]] },
  ijsbeer: { cw: 72, ch: 48, ramp: '#8a8478 #b5b0a2 #d8d4c6 #eeebe0 #faf8f0 #ffffff', B: [[0, -14, 12, 6.4], [-9, -14.4, 6.6, 7.4], [8, -14, 6, 7]], leg: [8, 4.6, 4, 2.4, 2], lx: [-10, -6, 6, 10], lc: 'edcc', lf: 'dcbb', bend: [-0.5, 0.2], paw: 1,
    neck: [11, -15, 8, 6], na: [1, 3], head: ['.dd......', 'cdddd....', 'cdd#dddd.', 'cddddddfn', '.cddddff.', '..ccdd...'], hx: 14, hy: -20, hg: [2, 11], hz: [2, 9], tail: [[[-15, -15], [-17, -13]], 2.6, 2, 'd', 'c'] },
  antilope: { rest: [1, 2], cw: 56, ch: 56, ramp: '#4a2e22 #7a4e2e #a8743c #cf9a52 #e8c07c #f8e2b0', B: [[0, -14.6, 8, 3.8], [-6, -14.8, 4, 4.4], [6, -14.6, 3.8, 4.6]], belly: [-13.4, 'V'], leg: [11, 2, 1.3, 2.4, 3], lx: [-7, -5, 5, 7], lc: 'dcbx', lf: 'cbax', bend: [-0.8, 0.3],
    neck: [6, -17, 4.4, 3], na: [1, 3], head: ['.dc....', 'cddd...', 'cd#dde.', '.ccdden', '...ee..'], hx: 8, hy: -26, hg: [4, 19], hz: [2, 11], hornT: [[[10, -27], [10, -29], [9, -31], [9, -33], [10, -35], [11, -36]], [[8, -27], [7, -29], [7, -32], [8, -34], [8, -35]]], tail: [[[-9, -17], [-10, -13]], 1.4, 1.2, 'x', 'X'] },
  aap: { cw: 48, ch: 40, ramp: '#33241e #574030 #7c5e42 #a07e58 #c2a074 #dec196', B: [[0, -9, 6, 3.4], [-4.5, -9, 3.4, 3.8], [4, -9.6, 3.4, 4]], leg: [6, 2.2, 1.6, 2, 2], lx: [-5, -3, 3, 5], lc: 'cbab', lf: 'baaa', bend: [-0.6, 0.3], paw: 1,
    neck: [4, -11, 4, 3.6], na: [1, 3], head: ['.cdd..', 'cdddd.', 'cdooo.', 'cdo#oo', '.cooo.', '..oo..'], hx: 4, hy: -17, hg: [2, 7], hz: [1, 6], tail: [[[-7, -10], [-11, -12], [-13, -17], [-10, -20], [-8, -18]], 1.5, 1.3, 'c', 'b'] },
  krokodil: { cw: 80, ch: 28, ax: 38, ramp: '#1e2a22 #33442c #4e6236 #6c8242 #8ea256 #b4c276', B: [[-24, -4, 7, 1.7, 0, 0, 1], [-16, -4.8, 7, 2.7, 0, 0, 1], [-5, -5.6, 9, 3.6], [6, -5.6, 6, 3.4]], belly: [-3.6, 0, 'O'], ridge: [-28, 10], leg: [3, 2.6, 2.2, 1.6, 1], lx: [-9, -6, 5, 8], lc: 'cbab', lf: 'baaa', paw: 3, lie: 0, hi: 4.3, lo: 1.6,
    head: ['..cc........', '.cdddcc.....', 'cd#ddddddddc', '.wcwcwcwcwc.', '..bcccccccc.'], hx: 9, hy: -9, hg: [0, 1], hz: [0, 3] },
  beer: { cw: 72, ch: 48, ramp: '#2f1e26 #4c3030 #6b4538 #8a5e45 #a97b57 #cda37a', B: [[0, -14.4, 12, 6.6], [-9, -14.4, 6.6, 7.4], [6.5, -16, 7, 7.6], [2, -19, 5, 3.4]], leg: [8, 4.8, 4, 2.4, 2], lx: [-10, -6, 6, 10], lc: 'cbba', lf: 'baaa', bend: [-0.5, 0.2], paw: 1, fur: [2.6, 3, 1], rag: 0.4, ragV: 1,
    neck: [10, -16, 9, 7.4], na: [1, 4], head: ['.cb..cb...', 'cdcccdcb..', 'cdddddddc.', 'cddd#ddde..', 'cdddddeffnn', 'bcddddeeffn', '.bccddeee..', '...bccc....'], hx: 12, hy: -23, hg: [3, 13], hz: [2, 9], tail: [[[-15, -16], [-16, -14]], 2.8, 2.2, 'c', 'b'] },
  zwijn: { cw: 56, ch: 44, ramp: '#33262e #4e3a3b #6d5147 #8a6a55 #a98769 #c9a985', B: [[0, -11, 9.4, 5.2], [-6, -10.4, 4.8, 4.9], [5, -12, 6, 6.4]], leg: [6, 2.4, 1.8, 1.8, 2], lx: [-8, -6, 4, 6], lc: 'cbbn', lf: 'baan', bend: [-0.4, 0.2], fur: [2.2, 3, 1.2], rag: 0.5, ragV: 1, ridge: [-7, 8], ridgeT: 24,
    neck: [7, -13, 8, 6.6], na: [1, 4], head: ['.bb........', '.bccb......', 'bccccc.....', 'bcc#cccd...', 'bccccccdddp', 'abcccwcdddP', '.abbbwwbb..', '...bb......'], hx: 7, hy: -18, hg: [2, 8], hz: [1, 7], tail: [[[-10, -14], [-12, -11], [-12, -8]], 1.2, 1.2, 'b', 'a'], tuft: 'a' },
  tamzwijn: { like: 'zwijn', ramp: '#2a2430 #443a48 #5e5260 #7a6c78 #988a92 #bcb0b2', gear: [['..i.....i.', '.VvvvvvvvV', 'RrrrrrrrrR', 'RriririrrR', '.rR....Rr.', '..r....r..'], -6, -18], head: ['.bb........', '.bccb......', 'bccccc.....', 'bcc#cccd...', 'bccccccdddp', 'abycciwdddP', '.abbbiiwb..', '...bb.i....'] },
  varken: { cw: 56, ch: 40, ramp: '#7a4048 #a8606a #d08a8e #eeb0ac #fbd0c8 #ffe9e2', B: [[0, -10, 9, 5], [-6, -10, 5, 5.4], [6, -10, 5, 5.6]], leg: [5, 2.6, 2, 1.8, 2], lx: [-7, -5, 4, 6], lc: 'dcbK', lf: 'cbaK', bend: [-0.3, 0.1], side: 0.4,
    neck: [7, -11, 7, 6.4], na: [1, 3], head: ['..bc....', '.cdddd..', 'cddddddd', 'cdd#dddc', '.cddddcc', '..cddd..'], hx: 8, hy: -15, hg: [2, 7], hz: [1, 6], tail: [[[-9, -12], [-11, -14], [-12, -12], [-10.6, -11]], 1.2, 1.2, 'c', 'b'] },
  hond: { cw: 48, ch: 40, ramp: '#16121a #2a2430 #403a48 #5a5462 #7a7482 #a09aa6', R2: '#8a8f9c #b9bfc8 #dfe3e6 #f4f6f6 #ffffff #ffffff', B: [[0, -9.4, 6.4, 3.4], [-4.6, -9.6, 3.6, 3.8], [4.6, -9.8, 3.6, 4.2], [5.6, -8.4, 2.4, 3, 0, 1]], leg: [6, 2.2, 1.6, 2, 2], lx: [-5, -3, 4, 6], lc: 'dcbb', lf: 'cbaa', sock: [0.55, 'wWSW'], bend: [-0.5, 0.2], paw: 1,
    neck: [5, -11, 4.6, 3.8], na: [1, 4], head: ['.cc.....', 'cdddc...', 'ccd#dww.', '.ccdwwwn', '..wwwww.', '...ww...'], hx: 5, hy: -18, hg: [3, 9], hz: [2, 7], tail: [[[-7, -11], [-10, -14], [-9, -17]], 2.2, 1.5, 'c', 'd'], tuft: 'w' },
  kaalschaap: { rest: [1, 2], cw: 48, ch: 40, ramp: '#8a7a78 #b5a59c #d6c8ba #eadfd0 #f6efe4 #fffaf2', B: [[0, -10.6, 7.4, 4], [-5, -10.8, 4, 4.4], [5, -10.8, 3.8, 4.6]], shear: 1, leg: [6, 2.2, 1.6, 1.8, 2], lx: [-6, -4, 4, 6], lc: 'HHhn', lf: 'hhhn', bend: [-0.4, 0.2],
    neck: [5, -12, 5, 4], na: [1, 2], head: ['.HH.....', 'HHHHHH..', '.HHH#HH.', '..HHHHHh', '..hHHHh.', '...hh...'], hx: 6, hy: -17, hg: [2, 9], hz: [1, 7], tail: [[[-7, -12], [-9, -10]], 2, 1.6, 'd', 'c'] },
  schaap: { like: 'kaalschaap', ramp: '#7a6c78 #a99a96 #d2c6b4 #ece3cf #faf6e9 #ffffff', shear: 0, wool: 1, B: [[0, -12.2, 8.6, 5.9], [-4.6, -12, 5.4, 5.6], [4.6, -12.2, 5.2, 5.7]], fur: [2.3, 2.1, 2.1], rag: 0.55, hi: 4.5, lo: 1.5,
    neck: [6, -13, 7, 5.6], head: ['.fee....', 'feefHH..', 'HHfeHHH.', '.HHH#HHH', '..HHHHHh', '..hHHHh.', '...hhh..'], hx: 6, hy: -19, hg: [2, 10], tail: [[[-9, -13], [-11, -11]], 2.8, 2.4, 'e', 'd'] },
  geitje: { like: 'lam', wool: 0, ramp: '#6f6672 #a59c9a #cfc7ba #e8e2d4 #f7f3e8 #ffffff', fur: 0, rag: 0, lc: 'edck', lf: 'dcbk', head: ['d..d..', 'cdddd.', 'cd#dde', '.cdden', '..cd..'], neck: [3, -10, 3.4, 2.6], tail: [[[-5, -10], [-7, -12]], 1.4, 1.2, 'd', 'e'] },
  hertkalf: { cw: 48, ch: 44, ramp: '#4a2c2e #754636 #a2683f #c48a52 #dfb074 #f2d6a4', B: [[0, -13, 5.6, 3.1], [-4, -13.2, 3, 3.4], [4, -13, 2.8, 3.6]], fawn: 1, belly: [-11.4, 0, 'W'], leg: [10, 1.8, 1.3, 2, 3], lx: [-5, -3, 3, 5], lc: 'dcbn', lf: 'cban', bend: [-0.8, 0.3], rest: [0, 2],
    neck: [4, -15, 3.8, 2.8], na: [1, 3], head: ['e..e..', 'dd.dd.', '.cddd.', '.cd#de', '..cddn'], hx: 6, hy: -23, hg: [3, 16], hz: [2, 9], tail: [[[-7, -14], [-8, -12]], 1.8, 1.4, 'W', 'w'] },
  witkalf: { like: 'hertkalf', ramp: '#7f8498 #aab0c0 #d0d5de #e9edf1 #f8fafb #ffffff' },
  big: { cw: 40, ch: 28, ramp: '#8a4a52 #b8707a #dc9a9e #f4bcb8 #ffd8d0 #ffeee8', B: [[0, -6.4, 4.6, 2.9], [-3, -6.4, 2.6, 3], [3, -6.4, 2.6, 3.2]], leg: [3, 1.5, 1.3, 1.2, 1], lx: [-4, -2, 2, 4], lc: 'dcbK', lf: 'cbaK', bend: [-0.2, 0.1], side: 0.4,
    neck: [3, -7, 4, 3.8], na: [1, 2], head: ['.bc...', 'cdddd.', 'cd#ddc', '.cdddc', '..cd..'], hx: 3, hy: -10, hg: [1, 4], hz: [1, 3], tail: [[[-5, -8], [-6, -9]], 1, 1, 'c', 'b'] },
  frisling: { like: 'big', ramp: '#33262e #4e3a3b #6d5147 #8a6a55 #a98769 #c9a985', stripeL: 1, lc: 'cbbn', lf: 'baan', head: ['.bb...', 'bcccc.', 'bc#ccd', '.bccdp', '..bb..'], tail: [[[-5, -7], [-6, -5]], 1, 1, 'b', 'a'] },
  lam: { wool: 1, rest: [0, 2], cw: 40, ch: 32, ramp: '#8a7e86 #b3a9a6 #d6cec4 #ece6da #f8f5ec #ffffff', B: [[0, -8.4, 4.8, 3.3], [-3, -8.6, 3, 3.4], [3, -8.8, 3, 3.6]], fur: [2, 2, 1.2], rag: 0.5, leg: [5, 1.6, 1.3, 1.6, 2], lx: [-4, -2, 2, 4], lc: 'HHhn', lf: 'hhhn', bend: [-0.4, 0.2],
    neck: [3, -10, 4, 3.4], na: [1, 2], head: ['e..e..', 'HHHH..', 'HH#HH.', '.HHHHh', '..hh..'], hx: 3, hy: -15, hg: [2, 8], hz: [1, 6], tail: [[[-5, -9], [-6, -7]], 1.8, 1.4, 'e', 'd'] },
  kalf: { rest: [1, 2], cw: 56, ch: 44, ramp: '#6f6672 #a59c9a #cfc7ba #e8e2d4 #f7f3e8 #ffffff', B: [[0, -11.4, 7.6, 4.4], [-5.4, -11.6, 3.9, 4.8], [5.4, -11.4, 3.7, 5]], leg: [8, 2.4, 1.9, 2.2, 2], lx: [-6, -4, 4, 6], lc: 'edcx', lf: 'dcbx', bend: [-0.5, 0.2], patch: 1, side: 0.4, lo: 2.4, curv: 0.4,
    neck: [6, -13, 5.6, 4.6], na: [1, 3], head: ['.c.....', 'cXXdd..', 'XX#ddd.', 'cXdddpp', '.cddpP.', '..cdp..'], hx: 7, hy: -19, hg: [2, 11], hz: [1, 8], tail: [[[-8, -15], [-10, -11], [-10, -7]], 1.4, 1.2, 'd', 'c'], tuft: 'X' },
  tamkoe: { rest: [1, 3], cw: 72, ch: 52, ramp: '#6f6672 #a59c9a #cfc7ba #e8e2d4 #f7f3e8 #ffffff', B: [[0, -15, 12.5, 6.6], [-9, -15.4, 5.8, 7], [9, -15.2, 5.4, 7.4]], leg: [9, 3.2, 2.6, 2.4, 2], lx: [-10, -7, 7, 10], lc: 'edcx', lf: 'dcbx', bend: [-0.5, 0.2], patch: 1, udder: [-8, -9], side: 0.4, lo: 2.4, curv: 0.4,
    neck: [10, -17, 8, 6.5], na: [1, 4], head: ['.o.......', '..ddXX...', '.cXXXddd.', 'cdXX#dddd', 'cdXXdddpp', '.cddddpPp', '..cdddpp.'], hx: 12, hy: -23, hg: [3, 14], hz: [2, 10], tail: [[[-14, -20], [-16, -15], [-16, -8]], 1.6, 1.4, 'd', 'c'], tuft: 'X' },
};
const artZooGet = k => { const A = ART_ZOO[k]; return A.like ? { ...artZooGet(A.like), ...A, like: null } : A; };
function artAnimal(k, pose) {
  const A = artZooGet(k), cw = A.cw || 72, ch = A.ch || 60, cv = new PxCanvas(cw, ch), X = A.ax || (cw >> 1) - 2, G = ch - 7, R = artRamp(A.ramp), P = { ...ART_ZP }; 'abcdef'.split('').forEach((c, i) => { P[c] = R[i]; }); if (A.pal) for (const q in A.pal) P[q] = pxHex(A.pal[q]);
  const f = pose[0] === 'w' ? +pose[1] : -1, z = pose === 'z0', g = pose === 'g0', LH = A.leg[0], low = z ? LH - (A.lie === undefined ? 1 : A.lie) : 0, bob = f === 1 || f === 3 ? -1 : 0, by = G + low + bob, C1 = [...A.lc].map(c => P[c]), C2 = [...A.lf].map(c => P[c]), bn = A.bend || [0, 0];
  const leg = (i, far) => { const x = X + A.lx[i], hind = i < 2, ph = f < 0 ? -1 : (f + (hind === !!far ? 0 : 2)) & 3; if (z && A.rest) return; if (z) { const y = G - 1, w = Math.max(2, Math.round(A.leg[2] + 0.4)), n = hind ? 3 : 5, C = far ? C2 : C1; if (far) return; for (let q = 0; q < n; q++) for (let j = 0; j < w; j++) cv.set(x + (hind ? 2 : 0) + q, y - w + 1 + j, q === n - 1 ? C[3] : j === 0 ? C[0] : C[1]); return; }
    artLegQ(cv, x, G - LH - 1 + bob, G, A.leg[1], A.leg[2], far ? C2 : C1, { ph, stride: A.leg[3], lift: A.leg[4], bend: bn[hind ? 0 : 1], fh: A.fh, paw: A.paw, bands: A.bands ? P[A.bands] : 0, sock: A.sock ? [A.sock[0], [...A.sock[1]].map((c, q) => far && q < 3 ? pxMix(P[c], PX_INK, 0.25) : P[c])] : null }); if (A.knee) { const yk = G - (LH >> 1) + bob; cv.set(x + (ph === 0 ? 1 : ph === 2 ? -1 : 0), yk, (far ? C2 : C1)[0]); } };
  leg(1, 1); leg(3, 1);
  const lim = (T, dy) => { if (!T) return; const pts = T[0].map(p => [X + p[0], dy + p[1]]), c = [P[T[4]] || P[T[3]], P[T[3]], P[T[3]], P[T[3]]]; artLimb(cv, pts, T[1], T[2], [c[0], c[1], c[1], c[1]], { hi: 3, lo: 0, thin: 1 }); return pts[pts.length - 1]; };
  const te = lim(A.tail, by); if (te && A.tuft) { cv.set(Math.round(te[0]), Math.round(te[1]), P[A.tuft]); cv.set(Math.round(te[0]) - 1, Math.round(te[1]) - 1, P[A.tuft]); cv.set(Math.round(te[0]), Math.round(te[1]) - 1, P[A.tuft]); cv.set(Math.round(te[0]) - 1, Math.round(te[1]), P[A.tuft]); }
  leg(0, 0); leg(2, 0);
  /* the coat */
  const parts = A.B.map(p => [X + p[0], z && p[6] ? Math.min(by + p[1], G - p[3] + 0.6) : by + p[1], p[2], p[3], p[4] || 0, p[5] || 0, p[6] || 0]), RS = [A.coatR ? artRamp(A.coatR) : R, A.R2 ? artRamp(A.R2) : R]; let pat = null;
  if (A.stripes) { const D = P.x; pat = (x, y, T) => { const u = x - X, v = y - by, s = u + v * 0.25 + Math.sin(v * 0.55 + (u >> 2)) * 0.7; return v > -10.4 ? (T > 1 ? P.w : P.W) : ((s % 4) + 4) % 4 < 1.05 && v < -11.2 ? D : 0; }; }
  if (A.belly) { const C = A.belly[2] ? P[A.belly[2]] : 0, D = A.belly[1] ? P[A.belly[1]] : 0, v0 = A.belly[0]; pat = (x, y, T) => { const v = y - by; return v > v0 + 1 ? (C ? (T > 1 ? C : pxMix(C, PX_INK, 0.2)) : (T > 1 ? P.w : P.W)) : D && v > v0 - 0.2 ? D : 0; }; }
  if (A.rump) { const q = pat, [x1, y1, y2] = A.rump; pat = (x, y, T, p, S) => { const u = x - X, v = y - by; return u < x1 + (v > y2 - 2 ? -1 : 0) && v >= y1 && v <= y2 ? (T > 1 ? P.w : P.W) : A.dapple && T > 1 && v > -20 && v < -14 && u > -8 && u < 6 && (u + 40 + ((v + 40) >> 1)) % 4 === 0 && (v & 1) === 0 ? R[5] : q ? q(x, y, T, p, S) : 0; }; }
  if (A.zeb) { const D = P.x; pat = (x, y, T) => { const u = x - X, v = y - by, hq = u < -4, s = hq ? u * 0.55 + v * 0.95 + 40 : u + v * 0.22 + Math.sin(v * 0.6) * 0.5 + 40; return (s % 3.3) < 1.25 ? D : 0; }; }
  if (A.fawn) pat = (x, y, T) => { const u = x - X + 40, v = y - by + 40; return v < 27.6 && T > 1 && (u + (v >> 1)) % 3 === 0 && v % 2 === 0 && u > 34 && u < 45 ? R[5] : v > 28.6 ? (T > 1 ? P.w : P.W) : 0; };      // white spots of a fawn
  if (A.stripeL) pat = (x, y, T) => { const v = y - by; return v === -8 || v === -6 ? (T > 1 ? P.O : P.o) : 0; };                          // the pale stripes of a young boar
  if (A.shear) pat = (x, y, T, part, RS) => ((x - X + 99) % 3 === 0 && T > 1 && T < 5 ? RS[0][T - 1] : 0);
  if (A.patch) { const F = artField(7, 6, 0.42, 97), D = [P.x, P.X]; pat = (x, y, T) => { const q = (((y - by + 96) % 96 + 96) % 96) * 96 + ((x - X + 96) % 96 + 96) % 96; return hash2(F.id[q], 7) < 0.46 ? D[T > 3 ? 1 : 0] : 0; }; }
  artCoat(cv, parts, RS, { fur: A.fur, rag: A.rag, ragV: A.ragV, pat, hi: A.hi, lo: A.lo, side: A.side, curv: A.curv, key: z && A.B.some(p => p[6]) ? k + ':z' : k, ox: X, oy: by });
  /* hoofed animals lie with folded legs and the head up: a thigh, a shank with its hoof, a knee */
  if (z && A.rest) {
    const w = Math.max(2, Math.round(A.leg[2] + 0.2)), n = Math.round(LH * 0.5) + 2, K = A.sock ? [...A.sock[1]].map(c => P[c]) : C1, xh = X + A.lx[0] + 1, xf = X + A.lx[2] + 1, th = Math.round(A.B[1][3] * 1.5);
    if (!A.wool) for (let i = 0; i <= 14; i++) { const t = i / 14, x = Math.round(xh + 2 + Math.sin(t * 1.5) * n * 0.75), y = Math.round(G - w - 1 - th * (1 - t)), c = cv.get(x, y); if (c) cv.set(x, y, pxMix(c, PX_INK, 0.3)); }
    for (let q = 0; q < n + 1; q++) for (let j = 0; j < w; j++) cv.set(xh + q, G - w + j, q >= n - 1 ? C1[3] : (q < 2 ? C1 : K)[j === 0 ? 0 : 1]);
    for (let q = -1; q < n; q++) for (let j = 0; j < w; j++) if (q < n - 1 || j) cv.set(xf + q, G - w + j, (q > n - 4 ? C1 : K)[j === 0 ? 0 : 1]); cv.set(xf + n - 2, G - w - 1, C1[0]); cv.set(xf + n - 3, G - w - 1, C1[0]);
  }
  if (A.gear) cv.map(A.gear[0], P, X + A.gear[1], by + A.gear[2]);
  if (A.udder && !z) artStamp(cv, ['pp.', 'ppP', '.p.'], P, X + A.udder[0], by + A.udder[1]);
  /* neck, mane and head */
  const hx = X + A.hx + (g ? A.hg[0] : z ? (A.rest || A.hz)[0] : 0), hy = by - low + (z ? low : 0) + A.hy + (g ? A.hg[1] : z ? (A.rest || A.hz)[1] : f === 2 ? 1 : 0);
  if (A.maneB) { const lz = A.rest || A.hz, mg = A.mg || 0.6, mx = X + Math.round(g ? A.hg[0] * mg : z ? lz[0] * 0.6 : 0), my = by + Math.round(g ? A.hg[1] * mg : z ? lz[1] * 0.5 : 0); artCoat(cv, A.maneB.map(p => [mx + p[0], my + p[1], p[2], p[3]]), artRamp(A.maneR), { fur: [2.2, 3, 1.5], rag: 0.9, hi: 4, lo: 0.8, key: k + ':m', ox: mx, oy: my }); }
  if (A.neck) { const N = A.neck, e = [hx + A.na[0], hy + A.na[1]], pts = Array.isArray(N[0]) ? (g || (z && !A.rest) ? [[X + N[0][0][0], by + N[0][0][1]], [(X + N[0][0][0] + e[0]) / 2 + 2, (by + N[0][0][1] + e[1]) / 2 + (g ? 3 : 1)], e] : [...N[0].slice(0, -1).map(p => [X + p[0], by + p[1]]), e]) : [[X + N[0], by + N[1]], e], W = Array.isArray(N[0]) ? [N[1], N[2]] : [N[2], N[3]];
    const S = artLimb(cv, pts, W[0], W[1], A.neckR ? artRamp(A.neckR) : R, { hi: 4, lo: 2, ret: 1 }); if (A.spikes) { const q = S[S.length >> 1] || S[0]; for (let j = -4; j <= 4; j++) { const a = Math.round(q[0] + j * 0.5), b = Math.round(q[1] + j); if (cv.get(a, b)) { cv.set(a, b, P[j & 1 ? 'r' : 'R']); cv.set(a + 1, b, P[j & 1 ? 'i' : 'R']); } } } if (A.mane) for (let i = 1; i < S.length - 1; i++) { const dx = S[i + 1][0] - S[i - 1][0], dy = S[i + 1][1] - S[i - 1][1], l = Math.hypot(dx, dy) || 1, w = W[0] + (W[1] - W[0]) * i / S.length, nx = dy / l, ny = -dx / l, s = ny > 0 ? -1 : 1, x = Math.round(S[i][0] + nx * s * w * 0.5 - 0.5), y = Math.round(S[i][1] + ny * s * w * 0.5 - 0.5); cv.set(x, y, P[A.mane[0]]); cv.set(x, y + 1, P[A.mane[1]]); }
    if (A.zeb) for (let i = 2; i < S.length - 1; i += 4) { const dx = S[i + 1][0] - S[i - 1][0], dy = S[i + 1][1] - S[i - 1][1], l = Math.hypot(dx, dy) || 1, w = W[0] + (W[1] - W[0]) * i / S.length; for (let q = -w / 2; q <= w / 2; q += 0.5) { const x = Math.round(S[i][0] - dy / l * q - 0.5), y = Math.round(S[i][1] + dx / l * q - 0.5); if (cv.get(x, y)) cv.set(x, y, P.x); } }
    if (A.collar && !z) { const q = S[2] || S[0]; for (let j = -4; j <= 4; j++) { cv.set(Math.round(q[0] + j * 0.35), Math.round(q[1] + j), j === -4 ? P.y : P.V); cv.set(Math.round(q[0] + j * 0.35) + 1, Math.round(q[1] + j), P.v); } } }
  if (A.ridge) for (let x = A.ridge[0]; x < A.ridge[1]; x += 2) { for (let y = by - (A.ridgeT || 14); y < by; y++) if (cv.get(X + x, y)) { cv.set(X + x, y - 1, R[A.ridgeT ? 1 : 3]); cv.set(X + x, y, R[1]); break; } }
  if (A.antler) { const O = [P.q, P.o, P.O, P.O], Q = [P.q, P.q, P.o, P.o]; for (const d of [[-3, 1, Q], [0, 0, O]]) for (const T of A.antler) artLimb(cv, T.map(p => [hx - A.hx + p[0] + d[0], hy - A.hy + p[1] + d[1]]), 1.7, 1, d[2], { hi: 3, lo: 1, thin: 2 }); }
  if (A.horn) for (const d of [A.hornD ? [...A.hornD, 1] : [-2, 1, 1], [0, 0, 0]]) { const T = A.horn, c = [...T[3]].map(q => P[q]); artLimb(cv, T[0].map(p => [hx - X - A.hx + X + p[0] + d[0], hy - by - A.hy + by + p[1] + d[1]]), T[1], T[2], [c[2], c[d[2] ? 2 : 0], c[d[2] ? 2 : 1], c[1]], { hi: 3, lo: 1, thin: 1 }); }
  artStamp(cv, z ? A.head.map(r => r.replace(/#/g, 'b')) : A.head, P, hx, hy); if (A.bell && !z) { cv.set(hx + 1, hy + 7, P.y); cv.set(hx + 1, hy + 8, P.Y); }
  cv.outline(0.72, 0.58);
  /* open antlers: light lines with a dark edge on the right, drawn after the outline so that every tine stays clear */
  if (A.rack) for (let n = 1; n >= 0; n--) { const a = hx - A.hx, b = hy - A.hy, L = (T, dx, dy, c) => { for (let i = 0; i < T.length - 1; i++) cv.line(a + T[i][0] + dx, b + T[i][1] + dy, a + T[i + 1][0] + dx, b + T[i + 1][1] + dy, c); }; for (const T of A.rack[n]) { L(T, 1, 0, P.M); L(T, 0, 1, P.M); L(T, -1, 0, pxMix(P.q, P.M, 0.5)); } for (const T of A.rack[n]) L(T, 0, 0, n ? P.o : P.O); }
  /* slender horns: one pixel wide, drawn after the outline so they stay thin */
  if (A.hornT) for (let n = A.hornT.length - 1; n >= 0; n--) { const T = A.hornT[n], c = n ? P.m : P.M; for (let i = 0; i < T.length - 1; i++) cv.line(hx - A.hx + T[i][0], hy - A.hy + T[i][1], hx - A.hx + T[i + 1][0], hy - A.hy + T[i + 1][1], c); }
  return [cv, X, G];
}
const ART_ZOOK = ['hert', 'hinde', 'koe', 'wolf', 'tamhert', 'tamhinde', 'tamwolf', 'vos', 'poolvos', 'paard', 'tampaard', 'zebra', 'veulen', 'geit', 'tamgeit', 'rendier', 'ijsbeer', 'antilope', 'aap', 'krokodil', 'leeuw', 'leeuwin', 'tijger', 'kameel', 'tamkoe', 'kalf', 'varken', 'hond', 'kaalschaap', 'lam', 'schaap', 'geitje', 'hertkalf', 'witkalf', 'big', 'frisling', 'beer', 'zwijn', 'tamzwijn'];

/* ---- the giants: mammoth and elephant. Trunk, tusks and ears are drawn on a body of the same kind */
const ART_JUMBO = {
  mammoet: { ramp: '#2a1a1e #4a2c28 #6e4430 #94603c #b6824f #d4a870', B: [[-15, -26, 11, 12], [-3, -29, 14, 13.5], [6, -33, 12, 14], [23, -38, 8.5, 12], [15, -32, 8, 9]], fur: [2.4, 5, 1.7], rag: 1, LH: 14, lw: 7, lx: [-16, -9, 8, 15], hang: [-26, 26, 5], ear: [17, -37, 3, 4.6],
    eye: [26, -40], trunk: [[28, -33], [32, -24], [30, -13], [32, -6], [36, -7]], trunkG: [[28, -33], [33, -22], [35, -9], [39, -3], [43, -3]], trunkZ: [[28, -33], [33, -24], [37, -17], [43, -15]], tw: [6.6, 3], tusk: [[26, -27], [34, -17], [42, -15], [46, -22], [44, -29]], kw: [3.6, 1.3], tail: [[-26, -28], [-28, -19]], low: 11 },
  olifant: { ramp: '#33303a #524e58 #736e76 #958f93 #b8b1ae #d8d1c8', B: [[-14, -27, 11, 12], [-2, -28.5, 14, 12], [9, -28, 10, 12.6], [20, -32, 8, 9.6]], fur: [3, 2.2, 0.5], rag: 0, LH: 15, lw: 6.6, lx: [-15, -8, 7, 14], bigEar: [12, -31, 7.4, 10],
    eye: [23, -34], trunk: [[26, -30], [30, -22], [29, -12], [31, -5], [34, -6]], trunkG: [[26, -30], [31, -20], [33, -8], [36, -2], [40, -2]], trunkZ: [[26, -30], [31, -22], [35, -16], [40, -14]], tw: [6, 2.8], tusk: [[24, -25], [29, -19], [35, -18]], kw: [2.8, 1.1], tail: [[-25, -30], [-28, -22], [-27, -15]], low: 12 },
};
function artJumbo(k, pose) {
  const A = ART_JUMBO[k], cv = new PxCanvas(112, 76), X = 50, G = 68, R = artRamp(A.ramp), f = pose[0] === 'w' ? +pose[1] : -1, z = pose === 'z0', g = pose === 'g0', low = z ? A.low : 0, bob = f === 1 || f === 3 ? -1 : 0, by = G + low + bob, IV = [pxHex('#fff8e2'), pxHex('#e9dcb6'), pxHex('#b9a67e')];
  const leg = (i, far) => { const x = X + A.lx[i], hind = i < 2, ph = f < 0 ? -1 : (f + (hind === !!far ? 0 : 2)) & 3, C = far ? [R[1], R[1], R[0], R[0]] : [R[3], R[2], R[1], R[1]]; if (z) { if (far) return; for (let q = 0; q < 8; q++) for (let j = 0; j < 4; j++) cv.set(x + q - (hind ? 2 : 0), G - 4 + j, q === 7 ? R[1] : R[j === 0 ? 3 : 2]); return; }
    artLegQ(cv, x, G - A.LH - 2 + bob, G, A.lw, A.lw - 0.4, C, { ph, stride: 2.4, lift: 2, bend: hind ? -0.5 : 0.2 }); const up = ph === 3 ? 2 : 0, dx = ph < 0 ? 0 : [2.4, 0, -2.4, 1][ph]; if (!far) for (const a of [-1, 1]) cv.set(Math.round(x + dx + a + 1), G - up, IV[1]); };
  const tusk = (dx, dy, far) => artLimb(cv, A.tusk.map(p => [X + p[0] + dx, by + p[1] + dy]), A.kw[0], A.kw[1], far ? [IV[2], IV[2], IV[1], IV[1]] : [IV[2], IV[1], IV[0], IV[0]], { hi: 3, lo: 1, thin: far ? 1 : 2 });
  leg(1, 1); leg(3, 1); tusk(-4, -1, 1); artLimb(cv, A.tail.map(p => [X + p[0], by + p[1]]), 2.4, 1.6, R, { hi: 2, lo: 0 }); { const e = A.tail[A.tail.length - 1]; cv.rect(X + e[0] - 1, by + e[1], 2, 3, R[0]); } leg(0, 0); leg(2, 0);
  artCoat(cv, A.B.map(p => [X + p[0], by + p[1], p[2], p[3], p[4] || 0]), R, { fur: A.fur, rag: A.rag, ragV: 1, hi: 4.7, lo: 1.5, curv: 0.6, key: 'J' + k, ox: X, oy: by });
  if (A.hang) for (let x = A.hang[0]; x < A.hang[1]; x++) { let y = -1; for (let q = by - 6; q > by - 40; q--) if (cv.get(X + x, q)) { y = q; break; } if (y < 0) continue; const n = Math.round(hash2(x, 91) * A.hang[2] + (z ? -2 : 0)); for (let j = 1; j <= n; j++) if (y + j < G - 1) cv.set(X + x, y + j, R[hash2(x >> 1, j + 7) < 0.4 ? 2 : 1]); }
  if (A.ear) { const e = A.ear; cv.ell(X + e[0], by + e[1], e[2], e[3], (x, y, u, v) => R[u + v > 0.5 ? 0 : u + v < -0.6 ? 2 : 1]); }
  if (A.bigEar) { const e = A.bigEar; cv.ell(X + e[0], by + e[1], e[2], e[3], (x, y, u, v) => { const q = u * u + v * v; return R[q > 0.7 ? (u + v > -0.1 ? 0 : 4) : u + v > 0.4 ? 1 : 2]; }); }
  cv.set(X + A.eye[0], by + A.eye[1], PX_INK); cv.set(X + A.eye[0] - 1, by + A.eye[1] - 1, R[1]); cv.set(X + A.eye[0], by + A.eye[1] - 1, R[1]);
  const TP = z ? A.trunkZ.map((p, i) => [p[0], i < 2 ? p[1] : p[1] + (G - by)]) : g ? A.trunkG : A.trunk, sway = f < 0 ? 0 : [1, 0, -1, 0][f], S = artLimb(cv, TP.map((p, i) => [X + p[0] + (i > 2 ? sway : 0), (z && i > 1 ? G - 4 + (i - 2) : by + p[1])]), A.tw[0], A.tw[1], R, { hi: 3, lo: 1, thin: 2, ret: 1 });
  for (let i = 4; i < S.length - 2; i += 4) cv.set(Math.round(S[i][0] - 1), Math.round(S[i][1]), R[1]); tusk(0, 0, 0);
  cv.outline(0.72, 0.58); return [cv, X, G];
}
/* ---- small and odd ones are drawn pose by pose. Letters a..f are the coat */
const ART_SMALL = {
  zeehond: { ramp: '#30333f #4c5261 #6d7684 #909aa5 #b7c0c6 #dde3e2', ax: 11,
    w0: ['..............bcc.....', '.............cddddc...', '............cddd#dn...', '............cdddddd...', '......ccccccdddeee....', '...cccdddddddddeee....', '.bccdddddcdddddee.....', 'bbccdddcdddddeee.bb...', 'b.bbccccccccee...bbb..'],
    w1: ['...............bcc....', '..............cddddc..', '.............cddd#dn..', '.........cccccdddddd..', '......cccdddddddeee...', '....ccdddddcdddeee....', '..bccddddddddeee......', '.bbccdcdddddee..bb....', 'bb.bbcccccee....bbb...'],
    z0: ['.......ccccccccc......', '....cccdddddddddccc...', '..ccdddddcdddddddddc..', '.bccddddddddcdddbddn..', 'bbccccccceeeeeeeee....', 'b..bb.........bbb.....'], map: { w2: 'w0', w3: 'w1', g0: 'w1' } },
  eekhoorn: { ramp: '#4a2418 #7e3c20 #b05a28 #d68238 #f0aa58 #fbd698', ax: 6,
    w0: ['.ccd.......', 'cddee......', 'cdeed..c.c.', 'cdeed..ddd.', '.cded.dd#d.', '..cddddddn.', '...cdddww..', '...cdddw...', '...d..d....'],
    w1: ['ccd.........', 'cdee........', '.cdeed..c.c.', '..cdddddddd.', '...cdddd#dn.', '...dddwww...', '..d.....d...'],
    g0: ['.ccd.......', 'cddee..c.c.', 'cdeed..ddd.', 'cdeed.dd#d.', '.cdeddddn..', '..cddddwq..', '..cdddww...', '..cdddw....', '..dd.d.....'],
    z0: ['..cddc....', '.cdeedc.c.', 'cdeedddddd', 'cdeddddbdn', '.cddddww..'], map: { w2: 'w0', w3: 'w1' } },
  bever: { ramp: '#2a1c1e #4a3026 #6e4a30 #8e663e #ae8654 #cba874', ax: 8, pal: { U: '#3a2f33', u: '#5e4e4c' },
    w0: ['.......cdddc.....', '.....cdeeeeedc...', '....cdeeeeeeedcb.', 'uU.cddeeeeddddde.', 'UuUcdddddddddd#en', '.UUbcddddddddeeft', '...bbcccccccddd..', '...b.b.....b.b...'],
    w1: ['.......cdddc.....', '.....cdeeeeedc...', '....cdeeeeeeedcb.', 'uU.cddeeeeddddde.', 'UuUcdddddddddd#en', '.UUbcddddddddeeft', '...bbcccccccddd..', '....bb......bb...'],
    g0: ['.........cb.b....', '........cdeed....', '.......cdee#en...', '......cdeeeeftqq.', '.....cdeeeddqq...', 'uU..cddeeeddd....', 'UuUcddddddddd....', '.UUbccccccccd....', '....bb....bb.....'], map: { w2: 'w0', w3: 'w1', z0: 'w0' } },
  kip: { ramp: '#5a3222 #8a522c #b87a3c #d9a258 #f0c880 #fbe4b0', ax: 5,
    w0: ['.....rr...', '....ddd...', '....d#dy..', '.c..ddr...', 'ccddddd...', 'cdddded...', '.cdddee...', '..cdde....', '...t.t....', '..tt.tt...'],
    w1: ['.....rr...', '....ddd...', '....d#dy..', '.c..ddr...', 'ccddddd...', 'cdddded...', '.cdddee...', '..cdde....', '...tt.....', '..tt.t....'],
    g0: ['..........', '.c........', 'ccdddd....', 'cddddddr..', '.cddddddd.', '..cddeed#y', '...t.t..y.', '..tt.tt...'],
    z0: ['.....rr...', '....ddd...', '.c..d#dy..', 'ccddddr...', 'cdddded...', '.cdddee...', '..cdde....'], map: { w2: 'w0', w3: 'w1' } },
  haan: { ramp: '#4a1e1e #7e3222 #b0522a #d67a36 #eea24e #fbd08a', ax: 6,
    w0: ['.......rr...', '......rrr...', 'G.....ee....', 'GG....e#ey..', 'gGG...eer...', 'GgG..eeer...', '.Ggcdddd....', '..gcddde....', '..ccdde.....', '...cde......', '....t.t.....', '...tt.tt....'],
    w1: ['.......rr...', '......rrr...', 'G.....ee....', 'GG....e#ey..', 'gGG...eer...', 'GgG..eeer...', '.Ggcdddd....', '..gcddde....', '..ccdde.....', '...cde......', '....tt......', '...tt.t.....'],
    g0: ['G...........', 'GG..........', 'gGG.........', 'GgGcdddd....', '.Ggcddddrr..', '..ccddeeee..', '...cdee.e#y.', '....t.t..ry.', '...tt.tt....'], map: { w2: 'w0', w3: 'w1', z0: 'w0' } },
  kuiken: { ramp: '#8a6a1e #c49a2a #ecc944 #fbe58a #fff6c8 #ffffff', ax: 2, w0: ['.dd..', 'dd#t.', 'cddd.', '.cd..', '.t.t.'], w1: ['.dd..', 'dd#t.', 'cddd.', '.cd..', '..t..'], g0: ['.....', 'cdd..', 'cddd.', '.cd#t', '.t.t.'], map: { w2: 'w0', w3: 'w1', z0: 'w0' } },
};
function artSmall(k, pose) { const A = ART_SMALL[k], m = A[pose], R = artRamp(A.ramp), P = { ...ART_ZP }; 'abcdef'.split('').forEach((c, i) => { P[c] = R[i]; }); if (A.pal) for (const q in A.pal) P[q] = pxHex(A.pal[q]); const w = Math.max(...m.map(r => r.length)), cv = new PxCanvas(w + 8, m.length + 8); cv.map(m, P, 4, 4); cv.outline(0.72, 0.58); return [cv, 4 + A.ax, 3 + m.length]; }
/* rabbit and hare: every pose drawn by hand. The hare is leaner, with long black-tipped ears and a black and white tail */
const ART_RABBIT = {
  w0: ['......c.c...', '......dcdc..', '......cr.cr.', '......bcccc.', '..bccc.cdddd', '.bcdddccd#dd', 'bcddddddcddp', 'wcdddddddff.', 'wwcdddcdcee.', '.bccddfcbd..', '..ffff..ff..'],
  w1: ['..ccc.......', '...bcrcc....', '.....bccddd.', '..bccccdd#dd', '.bcddddddddp', 'wcdddddddff.', 'wwcddddddee.', '.bcddcc.bde.', 'bcdb.....bdf', 'ff..........'],
  w2: ['...ccc......', '....bcrcccd.', '..bcccccd#dd', 'wbcdddddddfp', 'wwcdddddddf.', '.bcddddccee.', 'bcdb.....bdd', 'bf........ff'],
  w3: ['....ccc.....', '.....bcrcc..', '..bcc.bcdddd', '.bcdddccd#dd', 'wcddddddddfp', 'wwddddddcff.', '.bcdddddcee.', '..bcdd.bcdb.', '..bff...cdf.', '.........ff.'],
  g0: ['......c..c..', '......dc.dc.', '......cr.cr.', '......bccbc.', '.......cdddd', '..bcc.cdd#dd', '.bcdddccdddp', 'bcddddddcffg', 'wcdddddddeeg', 'wwcdddcddfg.', '.bccddfcbd..', '..ffff..ff..'],
  z0: ['..bccc......', '.bcdddccccb.', 'bcdddddbrrcb', 'wcddddddcddd', 'wwcdddddcnnd', '.ffffffddffp'],
}, ART_HARE = {
  w0: ['.......x.....', '.......cb.x..', '.......cr.cb.', '.......dr.dr.', '.......cr.cr.', '........bccb.', '.......bcdddd', '..bcc.bcdd#dd', '.bcdddccddddp', 'bcdddddcdcff.', 'bcddddddccee.', 'wccdddddcbd..', 'xwbcddccb.cd.', '..bcdb...bd..', '..ffff...ff..'],
  w1: ['..xcccb......', '....xcrcb....', '.......bcddd.', '..bccccccd#dd', '.bcddddddddfp', 'xcddddddddff.', 'wwcddddddee..', '.bbcdd.bcd...', '...bcdbbd....', '....ffdff....'],
  w2: ['...xccb.......', '.....xcrccdd..', '..bccccccd#dd.', 'xbcdddddddddfp', 'wwcdddddddddf.', '.bcddddccccee.', 'bcdb.......bcd', 'cf...........f'],
  w3: ['...xcccb.....', '.....xcrcb...', '..bcc..bcddd.', '.bcdddccdd#dd', 'xcdddddddddfp', 'wwcddddddeff.', '.bccdddddee..', '..bcd..bcdb..', '.bcf....bcdf.', '.f........f..'],
  g0: ['.......x.....', '.......cb.x..', '.......cr.cb.', '.......dr.dr.', '.......cr.cr.', '........bccb.', '.......bcdddd', '..bcc.bcdd#dd', '.bcdddccddddp', 'bcdddddcdcffg', 'bcddddddcceeg', 'wccdddddcbdg.', 'xwbcddccb.cd.', '..bcdb...bd..', '..ffff...ff..'],
  z0: ['..bccccb.....', '.bcdddxccrcb.', 'bcdddddxccddd', 'xcdddddddcnnp', 'wwcddddddddf.', '.fffffffddff.'],
};
function artHop(M, ramp, pose) { const R = artRamp(ramp), p = { ...ART_FUR, r: pxHex('#e0a596'), x: pxHex('#1c1620'), g: pxHex('#6cae3e') }; 'abcdef'.split('').forEach((c, i) => { p[c] = R[i]; }); const m = M[pose], cv = new PxCanvas(26, 26); cv.map(m, p, 6, 22 - m.length - (pose === 'w2' ? 3 : pose === 'w1' ? 1 : 0)); cv.outline(0.72, 0.6); return [cv, 12, 21]; }
const artRabbit = pose => artHop(ART_RABBIT, '#5a4238 #86664e #ac8a68 #cdb08a #e8d5b4 #fbf1dc', pose), artHare = pose => artHop(ART_HARE, '#4a3c34 #705a46 #987f5e #bca47c #dcc9a2 #f3e8cc', pose);
/* snake: a body that waves, coils up to sleep and rears its head to strike */
function artSnake(pose) {
  const cv = new PxCanvas(40, 24), X = 20, G = 18, R = artRamp('#3a3222 #5e5230 #867a40 #ac9f56 #cfc47a'), f = pose[0] === 'w' ? +pose[1] : 0, D = pxHex('#3a2a22'), band = S => { for (let i = 3; i < S.length - 3; i += 5) { cv.set(Math.round(S[i][0]), Math.round(S[i][1] - 0.6), D); cv.set(Math.round(S[i][0]) + 1, Math.round(S[i][1] - 0.6), D); } };
  /* asleep: the body laid in three folds, head resting on top; the gaps between the folds are what makes it read as a snake */
  if (pose === 'z0') { const pts = [[-10, -1], [-4, -1], [6, -1], [8.6, -2.5], [6, -4], [-5, -4], [-7.6, -5.5], [-5, -7], [1, -7], [4, -7]].map(q => [X + q[0], G + q[1]]), S = artLimb(cv, pts, 1.3, 2.1, R, { hi: 3, lo: 1, thin: 2, ret: 1 }); band(S); const e = pts[pts.length - 1], hx = Math.round(e[0]), hy = Math.round(e[1]); cv.map(['.dd.', 'dd#d', 'cddd'], { c: R[2], d: R[3], '#': PX_INK }, hx - 1, hy - 2); cv.outline(0.72, 0.58); return [cv, X, G]; }
  const up = pose === 'g0', pts = []; for (let i = 0; i <= 8; i++) { const x = -11 + i * 2.5, t = i / 8; pts.push([X + x, G - 2 - Math.sin(x * 0.75 + f * Math.PI / 2) * 1.7 * (1 - t * 0.3) - (up ? Math.pow(Math.max(0, t - 0.55) / 0.45, 1.4) * 9 : 0)]); }
  const S = artLimb(cv, pts, 1.6, 3, R, { hi: 3, lo: 1, thin: 2, ret: 1 }); band(S); const e = pts[pts.length - 1], hx = Math.round(e[0]), hy = Math.round(e[1]); cv.map(['.dd.', 'dd#d', 'cddd'], { c: R[2], d: R[3], '#': PX_INK }, hx - 1, hy - 2); if (f === 1 || f === 3 || up) { cv.set(hx + 3, hy, ART_ZP.r); cv.set(hx + 4, hy - (up ? 1 : 0), ART_ZP.r); }
  cv.outline(0.72, 0.58); return [cv, X, G];
}
/* what a hunter leaves behind */
function artCarcass(v) { const m = v ? ['....ww..ww..ww.......', '...w..ww..ww..w......', '..wRrw.rw.rw.rww..ww.', '.wRrrrRrrRrrRrrwwwww#', 'wwRRrRRRrRRRrRRww.ww.', '.w.RRR.RRR.RRRw......'] : ['...w.w.w...', '..wrwrwrw.w', '.wRrRrRrww#', 'w.RRRRRRw..'], cv = new PxCanvas(m[0].length + 8, m.length + 8); cv.map(m, ART_ZP, 4, 4); cv.outline(0.7, 0.55); return [cv, 4 + (m[0].length >> 1), 3 + m.length]; }
/* farm cart on two wheels with shafts for a horse; f: wheel position, load: hay on it */
function artCart(f, load) {
  const cv = new PxCanvas(64, 44), X = 26, G = 36, O = ARB.oak, T = ARB.timber; for (let i = 0; i < 26; i++) for (let j = 0; j < 7; j++) cv.set(X - 13 + i, G - 15 + j, O[clamp((j === 0 ? 5 : j === 6 ? 1 : i % 5 === 4 ? 2 : 3) - (i > 18 ? 1 : 0), 0, 5)]); for (const a of [-13, 12]) { cv.rect(X + a, G - 20, 2, 6, T[3]); cv.rect(X + a, G - 20, 1, 6, T[4]); } cv.rect(X - 13, G - 20, 27, 1, T[4]);
  for (let i = 0; i < 17; i++) { const y = G - 10 - Math.round(i * 0.45); cv.set(X + 13 + i, y, T[4]); cv.set(X + 13 + i, y + 1, T[2]); }   // shafts
  if (load) { const m = artStraw(5, 3); cv.ell(X, G - 19, 13, 7.4, (x, y, u, v) => y > G - 16 ? 0 : ARB.thatch[clamp(Math.round(3.5 - u * 1.1 - v * 1.3 + m(x, y)), 0, 5)]); cv.line(X - 9, G - 16, X - 4, G - 26, T[1]); cv.line(X + 7, G - 16, X + 3, G - 26, T[1]); }
  cv.ell(X - 1, G - 6, 6.5, 6.5, (x, y, u, v) => { const q = Math.sqrt(u * u + v * v), a = Math.atan2(v, u) / Math.PI * 4 + (f ? 0.5 : 0); return q > 0.74 ? T[u + v < -0.2 ? 4 : 2] : q < 0.26 ? ARB.iron[3] : Math.abs(a - Math.round(a)) < 0.2 / Math.max(0.3, q) ? T[3] : 0; });
  cv.outline(0.7, 0.55); artShade(cv, X + 1, G, 13, 2.6, 940 + f, 72); return [cv, X, G];
}
/* ---- in the sea. What is under water is see-through, so the waves of the ground show through it */
const ART_SEA = { deep: pxHex('#16304e'), back: artRamp('#1c2638 #2c3c54 #43607c #6485a2 #8fb0c6'), foam: pxHex('#f4fbff'), mist: pxHex('#d8eef8') };
function artFishes(f) {   // a school: dark shapes that shift, and each time another one flashes silver
  const cv = new PxCanvas(44, 28), F = ['.xxx.x', 'xxxxxx', '.xxx.x'], P = [[6, 5], [20, 3], [31, 8], [12, 13], [25, 16], [4, 19], [34, 20], [17, 22]], D = pxAlpha(ART_SEA.deep, 150), Sv = pxAlpha(pxHex('#e4f6fb'), 235);
  P.forEach(([x, y], i) => { const dx = Math.round(Math.sin(f * 1.57 + i * 1.3) * 1.6), dy = Math.round(Math.cos(f * 1.57 + i * 2.1) * 0.8), fl = (i + f * 3) % 8 === 0; cv.map(F, { x: fl ? Sv : D }, x + dx, y + dy); if (fl) cv.set(x + dx + 2, y + dy, pxHex('#ffffff')); else if ((i + f) % 3 === 0) cv.set(x + dx + 1, y + dy + 1, pxAlpha(pxHex('#3a6a9a'), 170)); }); return [cv, 22, 14];
}
function artShark(f) {   // a fin that cuts the water, the long shadow of the fish under it
  const cv = new PxCanvas(52, 28), X = 28, G = 18; cv.ell(X - 2, G + 3, 19, 3.6, (x, y, u, v) => pxAlpha(ART_SEA.deep, u > 0.75 ? 70 : 120)); for (let i = 0; i < 7; i++) cv.set(X - 22 - (i >> 1), G + 3 + (i & 1 ? 1 : -1) * (1 + (i >> 2)), pxAlpha(ART_SEA.deep, 110));
  cv.map(['....u..', '...uU..', '...sU..', '..usU..', '..usUU.', '.uusUU.', '.ussUUU', 'uussUUU'], ART_ZP, X - 3, G - 8); cv.outline(0.7, 0.5);
  const W = ART_SEA.foam, n = 5 + (f & 1) * 2; for (let i = 0; i < n; i++) { cv.set(X - 5 - i * 2 + (f >> 1), G + (i >> 1), pxAlpha(W, 230 - i * 22)); cv.set(X + 5 - i + (f >> 1), G + 1 + (i >> 1), pxAlpha(W, 210 - i * 24)); } for (let i = -4; i < 5; i++) cv.set(X + i, G, pxAlpha(W, (i + f) & 1 ? 240 : 150)); return [cv, X, G];
}
function artWhale(f) {   // 0 the back, 1 it blows, 2 it rolls under, 3 the tail
  const cv = new PxCanvas(88, 56), X = 44, G = 44, B = ART_SEA.back, W = ART_SEA.foam; cv.ell(X, G + 4, 36, 6, (x, y, u, v) => pxAlpha(ART_SEA.deep, u * u + v * v > 0.6 ? 60 : 105));
  const foam = (x0, x1, k) => { for (let x = x0; x <= x1; x++) { const q = hash2(x, k + f); cv.set(x, G + (q > 0.7 ? 1 : 0), pxAlpha(W, q > 0.3 ? 235 : 140)); if (q > 0.82) cv.set(x, G - 1, pxAlpha(W, 200)); } };
  if (f < 3) { const rx = f === 2 ? 15 : 24, ry = f === 2 ? 4.6 : 7.4, cx = X + (f === 2 ? 3 : 0); for (let x = -rx; x < rx; x++) { const u = (x + 0.5) / rx, h = Math.round(Math.sqrt(1 - u * u) * ry); for (let j = 0; j < h; j++) cv.set(cx + x, G - 1 - j, B[clamp(Math.round(1.2 + (j / ry) * 2.6 - u * 0.8 + (hash2(x >> 2, j >> 1) - 0.5) * 0.7), 0, 4)]); }
    if (f === 2) cv.map(['.cc.', 'cddc', 'bcdd'], { b: B[1], c: B[2], d: B[3] }, cx - 8, G - 8); cv.outline(0.66, 0.5); foam(cx - rx - 2, cx + rx + 2, 3);
    if (f === 1) { const M = ART_SEA.mist; for (let j = 0; j < 15; j++) { const w = 1 + j * 0.34; for (let i = -Math.round(w); i <= Math.round(w); i++) if (hash2(i + 20, j) < 0.78 - j * 0.02) cv.set(X + 9 + i + (j > 9 ? 1 : 0), G - 8 - j, pxAlpha(j < 4 ? W : M, 240 - j * 11)); } } }
  else { const T = [[X - 2, G + 1], [X - 3, G - 8], [X - 1, G - 15]]; artLimb(cv, T, 7, 3.4, B, { hi: 3, lo: 1 }); for (const s of [-1, 1]) cv.poly([[X - 1, G - 14], [X - 1 + s * 13, G - 23], [X - 1 + s * 14, G - 19], [X - 1 + s * 6, G - 13], [X - 1, G - 11]], (x, y) => B[clamp(Math.round(2.6 - (y - G + 18) * 0.25 - (s > 0 ? 0.7 : 0)), 0, 4)]); cv.outline(0.66, 0.5); foam(X - 9, X + 6, 5); for (const [a, b] of [[-9, -13], [7, -15], [-4, -9], [5, -8]]) cv.set(X + a, G + b + 6, pxAlpha(W, 220)); }
  return [cv, X, G];
}
/* stork's nest of twigs for on a roof, with or without the bird */
function artNest(bird) { const cv = new PxCanvas(40, 44), cx = 20, yb = 38, T = artRamp('#3a2a2c #5c4336 #836248 #a98660 #c9aa82'); cv.ell(cx, yb - 3, 8.6, 3.6, (x, y, u, v) => T[clamp(Math.round(2.4 - v * 1.6 - u * 0.5 + (hash2(x, y >> 1) - 0.5) * 1.6), 0, 4)]); const r = artRng(77); for (let i = 0; i < 12; i++) { const x = cx - 9 + r() * 15, y = yb - 6 + r() * 4, a = (r() - 0.5) * 1.2; cv.line(Math.round(x), Math.round(y), Math.round(x + Math.cos(a) * 3), Math.round(y + Math.sin(a) * 1.5), T[1 + (r() * 3 | 0)]); }
  if (bird) { const A = ART_BIRD.ooievaar, P = { ...ART_ZP }; cv.map(A.sit.slice(0, 14), P, cx - 5, yb - 5 - 14); } for (let x = cx - 7; x < cx + 7; x++) if (hash2(x, 3) < 0.6) cv.set(x, yb - 6, T[3 + (hash2(x, 5) * 2 | 0)]); cv.outline(0.7, 0.55); return [cv, cx, yb]; }
function artFauna(add) { for (const k of ART_ZOOK) for (const p of ART_BPOSE) add(`a_${k}_${p}`, ...artAnimal(k, p)); for (const k in ART_JUMBO) for (const p of ART_BPOSE) add(`a_${k}_${p}`, ...artJumbo(k, p));
  for (const k in ART_SMALL) { const A = ART_SMALL[k]; for (const p of ART_BPOSE) if (A[p]) add(`a_${k}_${p}`, ...artSmall(k, p)); for (const p in A.map) add.alias(`a_${k}_${p}`, `a_${k}_${A.map[p]}`); } add('nest_ooievaar', ...artNest(1)); add('nest_ooievaar_leeg', ...artNest(0));
  for (const p of ART_BPOSE) { add('a_konijn_' + p, ...artRabbit(p)); add('a_haas_' + p, ...artHare(p)); add('a_slang_' + p, ...artSnake(p)); } add('carcass_0', ...artCarcass(0)); add('carcass_1', ...artCarcass(1)); for (let i = 0; i < 4; i++) add('cart_' + i, ...artCart(i & 1, i > 1));
  for (let f = 0; f < 4; f++) { add('a_vis_w' + f, ...artFishes(f)); add('a_haai_w' + f, ...artShark(f)); add('a_walvis_w' + f, ...artWhale(f)); } for (const k of ['vis', 'haai', 'walvis']) { add.alias(`a_${k}_g0`, `a_${k}_w0`); add.alias(`a_${k}_z0`, `a_${k}_w0`); } }
/* ------------------------------------------------------------------ birds
   On the wing they are seen from above at a slant: at the top of a beat the far wing looks long and the near one short,
   at the bottom the other way round. Sitting and swimming are small drawn pictures. */
const ART_BIRD = {
  eend: { L: 4.6, th: 2.6, span: 9, chord: 5, body: '#4a3a34 #6f5a48 #96806a #b8a488 #d6c6a8', wing: '#3a3238 #5c5048 #84766a #a89a88', tip: '#2e2830', bar: '#3f7fd0', head: '#1c5a44', neck: 2.4, beak: '#f0c43a', tail: 2,
    sit: ['......GG...', '.....GgGy..', '.....Gg.yy.', '.....ww....', '.bccddddd..', 'bccdllddde.', 'wccddddee..', '.wcdddee...', '...t..t....', '..tt.tt....'], swim: 8 },
  zwaan: { L: 7, th: 3.2, span: 17, chord: 6.5, body: '#8d8f9c #babdc6 #dfe1e6 #f6f7f9 #ffffff', wing: '#8d8f9c #babdc6 #dfe1e6 #f6f7f9', tip: '#dfe1e6', head: '#ffffff', neck: 6, beak: '#f08a2c', beakL: 2, legs: '#2a2430', tail: 1.6,
    sit: ['.......ww...', '......wwwtt.', '......ww#x..', '......ww....', '.....ww.....', '.....ww.....', '..wwwww.....', '.wwwwwwww...', 'wwwwwwwwW...', 'WwwwwwwW....', '.WWWWWW.....', '...x.x......', '..xx.xx.....'], swim: 11 },
  reiger: { L: 6, th: 2.6, span: 15, chord: 6.5, body: '#4a5262 #6f7a8a #98a4b0 #c0cad2 #e4eaee', wing: '#4a5262 #6f7a8a #98a4b0 #c0cad2', tipW: 0.42, tip: '#2f3644', head: '#f6f7f9', neck: 2, beak: '#e9b93a', beakL: 4, legs: '#b89a5a', tail: 1.4,
    sit: ['....ww.....', '...wxwyyy..', '...ww......', '...cc......', '..cc.......', '..cc.......', '..ccc......', '.cdddc.....', 'bcddddc....', 'bbcdddc....', '.bbcdd.....', '..bb.......', '...Y.Y.....', '...Y.Y.....', '...Y.Y.....', '...Y.Y.....', '..YY.YY....'] },
  meeuw: { L: 4.5, th: 2.2, span: 12, chord: 4.6, body: '#8d8f9c #babdc6 #dfe1e6 #f6f7f9 #ffffff', wing: '#6a7280 #8d98a6 #b0bac4 #ccd4da', tipW: 0.22, tip: '#221c26', head: '#ffffff', neck: 1, beak: '#f0c43a', tail: 1.6,
    sit: ['....ww...', '...ww#y..', '...www...', '.SSswww..', 'xSSssww..', '.xSssww..', '..www....', '...y.y...'], swim: 7 },
  kraai: { L: 4.4, th: 2.3, span: 10, chord: 5.6, body: '#16121a #2a2430 #3a3444 #4e4858 #646070', wing: '#16121a #2a2430 #3a3444 #4a4454', tip: '#16121a', head: '#2a2430', neck: 1, beak: '#5a5462', tail: 2,
    sit: ['....XX...', '...XX#u..', '...XXXu..', '.xXXXX...', 'xxXxXX...', '.xxXXX...', '..xXX....', '...u.u...'], step: ['....XX...', '...XX#u..', '...XXXu..', '.xXXXX...', 'xxXxXX...', '.xxXXX...', '..xXX....', '....uu...'], peck: ['.........', '.xXXX....', 'xxXxXXX..', '.xxXXXXX.', '..xXX.X#u', '...u.u..u'] },
  uil: { L: 4, th: 3, span: 10, chord: 6.4, body: '#3a2a22 #5e4630 #86683f #a98a54 #c9ad72', wing: '#3a2a22 #5e4630 #86683f #a98a54', tipW: 0.3, tip: '#3a2a22', head: '#86683f', hr: 2.4, neck: 0.4, beak: '#f0c43a', beakL: 1, tail: 1.4,
    sit: ['.c....c.', 'cddddddc', 'dy#dd#yd', 'dddttddd', 'cdededec', 'cededede', '.cdeded.', '.cddddc.', '..t..t..'] },
  sneeuwuil: { like: 'uil', body: '#8d8f9c #babdc6 #dfe1e6 #f6f7f9 #ffffff', wing: '#8d8f9c #babdc6 #dfe1e6 #f6f7f9', tip: '#babdc6', head: '#ffffff',
    sit: ['.e....e.', 'eeeeeeee', 'ey#ee#ye', 'eeexxeee', 'deeceeed', 'decedece', '.deeeed.', '.ddeedd.', '..e..e..'] },
  arend: { L: 5.6, th: 2.8, span: 17, chord: 7.4, body: '#2e2018 #4a3424 #6a4c30 #8a683e #a88650', wing: '#2e2018 #4a3424 #6a4c30 #8a683e', tipW: 0.2, tip: '#1c1418', head: '#f3ead0', hr: 1.9, neck: 0.8, beak: '#f0c43a', beakL: 2, hook: 1, tail: 2.6, tailC: '#f3ead0',
    sit: ['...www...', '..wwwwyy.', '..ww#wy..', '..cwww...', '.cddd....', 'cddddd...', 'cdddddd..', 'cddddd...', '.cdddd...', '.wcdd....', 'ww.y.y...'] },
  gier: { L: 5.8, th: 3, span: 19, chord: 8, body: '#241c20 #3a2e30 #544640 #6e5e50 #8a7a66', wing: '#241c20 #3a2e30 #544640 #6e5e50', tipW: 0.24, tip: '#16121a', head: '#e0a596', hr: 1.5, neck: 1.6, neckC: '#f3ead0', beak: '#5a5462', beakL: 2, hook: 1, tail: 2,
    sit: ['....pp...', '...pp#u..', '...pp.u..', '..www....', '.cddww...', 'cddddd...', 'cdddddd..', 'cddddd...', 'cdddd....', '.cddd....', '..u.u....'] },
  papegaai: { L: 4.4, th: 2.2, span: 11, chord: 5.4, body: '#7d2030 #b0303a #d8433b #ee6a4e #f99a78', wing: '#b0303a #d8433b #f0c43a #f0c43a', tipW: 0.46, tip: '#2f5fa8', head: '#d8433b', neck: 0.8, beak: '#f3ead0', beakL: 2, hook: 1, tail: 4, tailW: 0.12, tailC: '#b0303a',
    sit: ['..rrr...', '.rrrrw..', '.rr#wi..', '.rrr.I..', '.rrrr...', 'rryyr...', 'rylLr...', 'ryLLr...', '.rLL....', '.rL.t...', '..L.....', '..L.....', '..R.....'] },
  zwaluw: { L: 3, th: 1.4, span: 8.5, chord: 3, sweep: 2.5, body: '#1c2a52 #2f4a8a #f3ead0 #f3ead0 #ffffff', wing: '#16203e #1c2a52 #2f4a8a #2f4a8a', tip: '#16203e', head: '#1c2a52', neck: 0.4, beak: '#16121a', beakL: 1, tail: 3, fork: 1, tailC: '#1c2a52',
    sit: ['..LL..', '.LL#x.', '.Lrw..', 'LLww..', 'L.w...', 'L..u..'] },
  ooievaar: { L: 6.5, th: 2.8, span: 16, chord: 6, body: '#8d8f9c #babdc6 #dfe1e6 #f6f7f9 #ffffff', wing: '#8d8f9c #babdc6 #dfe1e6 #f6f7f9', tipW: 0.5, tip: '#221c26', head: '#f6f7f9', neck: 5, beak: '#d8433b', beakL: 4, legs: '#d8433b', tail: 1.6,
    sit: ['....ww......', '...wwwwrrr..', '...w#w..rr..', '....ww......', '....ww......', '...www......', '..wwwww.....', '.wwwwwww....', 'xxwwwwww....', 'xxxxwwww....', '.xxxxww.....', '..xxx.......', '....r.r.....', '....r.r.....', '....r.r.....', '....r.r.....', '....r.r.....', '...rr.rr....'] },
};
const artBirdGet = k => { const A = ART_BIRD[k]; return A.like ? { ...ART_BIRD[A.like], ...A } : A; };
function artBirdFly(k, f) {
  const A = artBirdGet(k), cv = new PxCanvas(64, 56), cx = 30, cy = 28, B = artRamp(A.body), Wg = artRamp(A.wing), tipC = pxHex(A.tip), S = A.span, near = [0.74, 1, 0.74, 0.4][f], far = [0.74, 0.42, 0.74, 1][f], sweep = [1.5, 3, 1.5, 0][f] + (A.sweep || 0), ch = A.chord, tw = A.tipW === undefined ? 0.28 : A.tipW;
  const wing = (dir, len, tone) => { const sx = cx + A.L * 0.25, ty = cy + dir * S * len, tx = sx - sweep - S * 0.12; cv.poly([[sx + ch * 0.5, cy], [tx + ch * 0.32, ty - dir * 0.5], [tx - ch * 0.2, ty], [sx - ch * 0.5, cy + dir * 1.2]], (x, y) => { const t = Math.abs(y - cy) / Math.max(1, Math.abs(ty - cy)), back = x < sx - ch * 0.12 - sweep * t; return t > 1 - tw || (back && t > 0.55 && A.tipW) ? tipC : Wg[clamp(Math.round(2.2 + tone - (back ? 1 : 0) + (t < 0.2 ? -0.5 : 0)), 0, Wg.length - 1)]; }); if (A.bar) { const t = 0.42, y = Math.round(cy + dir * S * len * t); cv.set(Math.round(sx - sweep * t - 1), y, pxHex(A.bar)); cv.set(Math.round(sx - sweep * t), y, pxHex(A.bar)); } };
  wing(-1, far, f === 3 ? 0.8 : f === 1 ? -0.4 : 0.3); if (A.legs) { for (let i = 0; i < A.L + 3; i++) cv.set(Math.round(cx - A.L - 1 - i), cy + (i > A.L ? 1 : 0), pxHex(A.legs)); }
  const tW = A.tailW === undefined ? 0.45 : A.tailW; for (let i = 0; i <= A.tail * 2; i++) for (let j = -Math.ceil(i * tW + 0.6); j <= Math.ceil(i * tW + 0.6); j++) if (!A.fork || Math.abs(j) >= Math.ceil(i * tW + 0.6) - 0.5 || i < 2) cv.set(Math.round(cx - A.L + 1 - i), cy + j, A.tailC ? pxHex(A.tailC) : B[clamp(2 - (j > 0 ? 1 : 0), 0, 4)]);
  wing(1, near, f === 1 ? 0.6 : f === 3 ? -0.6 : 0);
  cv.ell(cx, cy, A.L, A.th, (x, y, u, v) => B[clamp(Math.round(2.9 - v * 1.3 - u * 0.4), 0, B.length - 1)]); const hx = cx + A.L + A.neck, H = pxHex(A.head), nk = A.neckC ? pxHex(A.neckC) : H; for (let i = 0; i < A.neck + 1; i++) { cv.set(Math.round(cx + A.L - 1 + i), cy - 1, nk); cv.set(Math.round(cx + A.L - 1 + i), cy, pxMix(nk, PX_INK, 0.18)); }
  const hr = A.hr || 1.6; cv.ell(hx, cy - 0.5, hr, hr, (x, y, u, v) => v > 0.3 ? pxMix(H, PX_INK, 0.2) : H); cv.set(Math.round(hx), Math.round(cy - 1), PX_INK); for (let i = 0; i < (A.beakL || 2); i++) cv.set(Math.round(hx + hr + i), cy - (i > 2 ? 0 : 1) + (A.hook && i === (A.beakL || 2) - 1 ? 1 : 0), pxHex(A.beak));
  cv.outline(0.7, 0.55); return [cv, cx, cy];
}
function artBirdSit(k, mode) {   // mode 0 sitting or standing, 1 swimming, 2 pecking (head down), 3 second step
  const A = artBirdGet(k), m = A.sit, w = Math.max(...m.map(r => r.length)), cv = new PxCanvas(w + 12, m.length + 12), B = artRamp(A.body), P = { ...ART_ZP }; 'abcde'.split('').forEach((c, i) => { P[c] = B[i]; }); if (A.pal) for (const q in A.pal) P[q] = pxHex(A.pal[q]);
  const rows = mode === 1 ? m.slice(0, A.swim) : mode === 3 && A.step ? A.step : mode === 2 && A.peck ? A.peck : m, yb = 6 + rows.length; cv.map(rows, P, 6, 6); cv.outline(0.7, 0.55);
  if (mode === 1) { const y = yb, c = pxHex('#cfe8f4'), d = pxHex('#8fc0e0'); for (let i = -2; i < w + 2; i++) { const e = i < 1 || i > w - 2; if ((i + 20) % 5 !== 3) cv.set(6 + i, y - (e ? 1 : 0), pxAlpha(e ? d : c, e ? 150 : 215)); } for (const i of [1, w - 4]) cv.set(6 + i, y + 1, pxAlpha(d, 130)); }
  return [cv, 6 + (w >> 1), yb + (mode === 1 ? 0 : -1)];
}
function artBirds(add) {
  for (const k in ART_BIRD) { const A = artBirdGet(k); for (const f of [0, 1, 3]) add(`a_${k}_fly_${f}`, ...artBirdFly(k, f)); add.alias(`a_${k}_fly_2`, `a_${k}_fly_0`); add(`a_${k}_sit`, ...artBirdSit(k, 0)); if (A.swim) add(`a_${k}_swim`, ...artBirdSit(k, 1));
    if (A.step) { add(`a_${k}_w1`, ...artBirdSit(k, 3)); add.alias(`a_${k}_w0`, `a_${k}_sit`); add.alias(`a_${k}_w2`, `a_${k}_sit`); add.alias(`a_${k}_w3`, `a_${k}_w1`); } else for (let f = 0; f < 4; f++) add.alias(`a_${k}_w${f}`, `a_${k}_sit`);
    if (A.peck) add(`a_${k}_g0`, ...artBirdSit(k, 2)); else add.alias(`a_${k}_g0`, `a_${k}_sit`); add.alias(`a_${k}_z0`, `a_${k}_sit`); }
}
/* ------------------------------------------------------------------ the frost spirit of the Long Night
   Our own invention: a crooked branch from the far north on which the wind has threaded three upright ice floes, like a
   chime. In the top floe two holes have melted, never at the same height, and a cold light shines through them. The floes
   sway each at their own pace; under the lowest one snow whirls, it has no feet, and snow blows off it all the time. */
const ART_FROST = {
  /* s snow crust, w lit edge, f..b flat ice, b the thickness of the plate, K k the branch seen through the ice, H h the holes */
  head: ['..ss.....', '.swds....', '.wddsss..', 'swddbbbs.', 'wddebHHdb', 'fbbdbHHcb', 'bHHdbbhcb', 'bHHbddccb', 'bHHbdkcb.', 'fhHbdcKb.', '.ffddKb..', '...fKb...'],
  headG: ['..ss.....', '.swds....', '.wddbbbs.', 'swdbHHHbs', 'wddbHHHbb', 'bbbbHHHcb', 'bHHHbbhcb', 'bHHHbdccb', 'bHHHbdkcb', 'bHHHbcKb.', '.bbbddKb.', '...fKb...'],
  chest: ['.....sss..', '...sswdds.', '.ssswdKddb', 'swddddkKdb', 'wdeddddkKb', 'wddeddckKb', 'fdddeddkKb', '.fddddckcb', '..ffddeKcb', '....ffdkcb', '......ffb.'],
  low: ['s.........', 'wss.......', '.wddss....', '.fdddwss..', '.fddedkdb.', '..fdddkcb.', '..fddkKb..', '...fdkcb..', '...fdKb...', '....dkb...', '....fcb...', '.....cb...', '.....b....'],
};
const ART_FROSTPAL = { s: pxHex('#ffffff'), w: pxHex('#dff5fd'), f: pxHex('#a9d8ef'), e: pxHex('#86c0e2'), d: pxHex('#5c9bc9'), c: pxHex('#3d70a4'), b: pxHex('#204474'), K: pxHex('#1b2340'), k: pxHex('#33496f'), H: pxHex('#e9ffff'), h: pxHex('#7fe6f8') };
const ART_TWIG = [pxHex('#1f1728'), pxHex('#372a3e'), pxHex('#625b70'), pxHex('#dcecf6')];
/* a bare branch, pts from root to tip; the first `fat` pieces are two pixels thick; snow lies on it here and there */
function artTwig(cv, pts, o = {}) {
  const T = ART_TWIG, C = T[o.far ? 0 : 1]; for (let i = 0; i < pts.length - 1; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1]; if ((o.fat || 0) > i) cv.line(x0, y0 + 1, x1, y1 + 1, T[0]); cv.line(x0, y0, x1, y1, C); if (!o.far) cv.set(Math.round(x0 + (x1 - x0) * 0.4), Math.round(y0 + (y1 - y0) * 0.4), T[2]); }
  if (o.snow) for (const i of o.snow) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], x = Math.round((x0 + x1) / 2), y = Math.round((y0 + y1) / 2) - 1; if (!cv.get(x, y)) cv.set(x, y, T[3]); if (!cv.get(x - 1, y)) cv.set(x - 1, y, T[3]); }
}
/* loose snow: ribbons of specks that blow backwards from (x, y); f moves them on, four steps make a round */
function artDust(cv, x, y, L, f, o = {}) {
  const W = [pxHex('#ffffff'), pxHex('#cfe4f4'), pxHex('#93b9dc')], rows = o.rows || 3; for (let r = 0; r < rows; r++) for (let i = o.i0 || 0; i < L; i++) { const q = ((i - f * 3 - r * 5) % 12 + 12) % 12, t = i / L; if (q > 7 - r - t * 3) continue; const X = Math.round(x - i), Y = Math.round(y - r * (o.up || 2.2) - Math.sin(i * 0.3 + r * 1.7 - f * Math.PI / 2) * (o.amp || 1.2) - t * (o.lift || 2)); if (cv.get(X, Y) >>> 24 > 150) continue; cv.set(X, Y, pxAlpha(W[(q + r) % 3], Math.round((o.a || 190) * Math.pow(1 - t, 0.7)))); }
}
/* pose w0..w3, g0, z0 -> [canvas, foot x, ground y, null, canvas with only the light] */
function artFrostGhost(pose) {
  const N = () => new PxCanvas(100, 66), cv = N(), body = N(), back = N(), P = ART_FROSTPAL, X = 50, G = 58, f = pose[0] === 'w' ? +pose[1] : 0, S = v => [v, 0, -v, 0][f], C = v => [0, v, 0, -v][f], g = pose === 'g0', HM = g ? ART_FROST.headG : ART_FROST.head;
  const hx = X - 3 + (g ? 10 : 0) + C(1), hy = G - 39 + (g ? 6 : 0) + S(1), bx = X - 5 + (g ? 3 : 0), by = G - 26 + (g ? 1 : 0), lx = X - 5 - (g ? 1 : 0) - C(1), ly = G - 16 - (S(1) > 0 ? 1 : 0);
  const hand = (c, p, F, far) => { for (const [a, b, d, e] of F) artTwig(c, [p, [p[0] + a, p[1] + b], [p[0] + d, p[1] + e]], { far }); };
  // what is behind the ice: the far arm and the branch itself
  const far = g ? [[bx + 8, by + 2], [bx + 14, by - 4], [bx + 23, by - 7]] : [[bx + 2, by + 4], [bx - 2, by + 6], [bx - 5, by + 10], [bx - 6 + C(1), by + 15]]; artTwig(back, far, { far: 1, fat: 2 }); hand(back, far[far.length - 1], g ? [[4, -3, 8, -3], [5, 1, 10, 1], [3, 3, 7, 5]] : [[-3, 2, -4, 6], [-1, 4, 0, 7], [2, 2, 3, 5]], 1);
  artTwig(back, [[lx + 6, ly + 6], [bx + 7, by + 6], [bx + 6, by], [hx + 5, hy + 10], [hx + 3, hy + 2]], { fat: 4 });
  // the crown of twigs, blown backwards
  const s1 = S(1), c1 = C(1); artTwig(back, [[hx + 4, hy + 3], [hx + 2, hy - 2], [hx - 3, hy - 4], [hx - 9, hy - 4 + s1]], { fat: 1, snow: [2] }); artTwig(back, [[hx + 2, hy - 2], [hx + 4, hy - 4], [hx + 4, hy - 6 + c1]]); artTwig(back, [[hx - 3, hy - 4], [hx - 5, hy - 7 + s1]]); artTwig(back, [[hx - 6, hy - 4], [hx - 9, hy - 1 + s1]]);
  artTwig(back, [[bx + 5, by + 3], [bx, by - 2], [bx - 6, by - 5], [bx - 13, by - 5 - c1]], { fat: 1, snow: [1, 2] }); artTwig(back, [[bx - 3, by - 4], [bx - 5, by - 9], [bx - 8, by - 11 - c1]]); artTwig(back, [[bx - 8, by - 5], [bx - 12, by - 9 - c1]]); artTwig(back, [[bx - 7, by - 5], [bx - 11, by - 2 - c1]]);
  body.map(ART_FROST.low, P, lx, ly); body.map(ART_FROST.chest, P, bx, by); body.map(HM, P, hx, hy); body.outline(0.72, 0.5, pxHex('#1a3a74'));
  // the near arm lies over the ice
  const near = g ? [[bx + 6, by + 4], [bx + 13, by + 7], [bx + 21, by + 3]] : [[bx + 7, by + 3], [bx + 11, by + 4], [bx + 14, by + 9], [bx + 14 + C(1), by + 14]]; artTwig(body, near, { fat: 2, snow: [1] }); hand(body, near[near.length - 1], g ? [[5, -3, 10, -4], [6, 1, 12, 1], [4, 4, 9, 7]] : [[3, 2, 4, 6], [0, 4, 1, 8], [-3, 2, -3, 6]]);
  if (!g) for (const [a, b, n] of [[10, 5, 3], [13, 9, 2]]) for (let k = 0; k < n; k++) body.set(bx + a, by + b + k, k ? P.f : P.w);
  const ice = new Set([P.e, P.d, P.c, P.b, P.K, P.k]), edge = new Set([P.w, P.f]);
  artDust(cv, X + 6, G - 1, 44, f, { a: 230, rows: 4 }); cv.blit(back, 0, 0); for (let i = 0; i < body.d.length; i++) { const c = body.d[i]; if (!c) continue; const a = ice.has(c) ? 0.8 : edge.has(c) ? 0.92 : 1, o = cv.d[i]; cv.d[i] = a === 1 ? c : o >>> 24 > 200 ? pxMix(o, c, a) : pxAlpha(c, Math.round(a * 255)); }
  // snow blows off the crowns of the floes and whirls under the lowest one
  artDust(cv, hx + 3, hy + 6, 15, f + 1, { a: 170, rows: 1, i0: 3, lift: 3 }); artDust(cv, bx + 1, by + 4, 18, f + 2, { a: 180, rows: 2, i0: 2, lift: 3 });
  for (let i = 0; i < 26; i++) { const t = (i / 26 + f / 4) % 1, a = t * Math.PI * 2, y = i % 3, r = 4.5 + y * 1.8, x = Math.round(lx + 6 + Math.cos(a) * r), Y = Math.round(G - 1 - y * 2 + Math.sin(a) * 1.3); if (Math.sin(a) < 0 && cv.get(x, Y) >>> 24 > 200) continue; cv.set(x, Y, pxAlpha(i % 3 ? P.s : pxHex('#93b9dc'), 225 - y * 40)); }
  // the light
  const li = N(), L1 = pxHex('#7fe9ff'), eyes = []; for (let y = 0; y < HM.length; y++) for (let x = 0; x < HM[y].length; x++) { const c = HM[y][x]; if (c === 'H' || c === 'h') eyes.push([hx + x, hy + y, c]); }
  for (let y = hy - 6; y < hy + 20; y++) for (let x = hx - 6; x < hx + 17; x++) { let d = 99; for (const e of eyes) d = Math.min(d, Math.hypot(e[0] - x, (e[1] - y) * 1.1)); if (d < 4.6) li.set(x, y, pxAlpha(L1, d < 1.5 ? 118 : d < 2.6 ? 74 : d < 3.6 ? 40 : 20)); }
  for (const [x, y, c] of eyes) li.set(x, y, c === 'H' ? pxHex('#f1ffff') : pxHex('#93f1ff'));
  const gl = N(); artDust(gl, X + 5, G - 1, 40, f, { a: 130, rows: 4 }); for (let i = 0; i < gl.d.length; i++) { const c = gl.d[i]; if (c && !li.d[i] && !(body.d[i])) li.d[i] = pxAlpha(pxHex('#a8ecff'), (c >>> 24) * 0.8 | 0); } gl.free();
  back.free(); body.free(); return [cv, X, G, null, li];
}
/* the end: a puddle, the top floe going down in it with its lights nearly out, one hand of twigs still reaching up, a wisp of mist */
function artFrostMelt() {
  const cv = new PxCanvas(72, 64), ob = new PxCanvas(72, 64), li = new PxCanvas(72, 64), P = ART_FROSTPAL, X = 36, G = 54, W = artRamp('#1d3b66 #2c5486 #477fb0 #7fb8dc #c9ecf8'), N = pxHex('#1a3a74'), cy = G - 5;
  const pud = (x, y) => { const u = (x + 0.5 - X) / (18.5 + Math.sin(y * 1.9) * 1.6), v = (y + 0.5 - cy) / 5.4; return u * u + v * v; };
  for (let y = cy - 7; y < cy + 8; y++) for (let x = 8; x < 64; x++) { const q = pud(x, y); if (q > 1) continue; const e = pud(x, y - 1) > 1 || pud(x - 1, y) > 1, k = pud(x, y + 1) > 1; cv.set(x, y, pxAlpha(k ? W[4] : e ? W[0] : W[(y * 3 + x) % 17 < 5 && y % 2 ? 3 : q < 0.34 ? 1 : 2], 226)); }
  const m = ART_FROST.head.slice(2, 11).map((r, i) => i === 8 ? r.replace(/[^.]/g, 'f') : r.replace(/h/g, 'b').replace(/HH/g, 'hc')); ob.map(m, P, X - 5, cy - 9); ob.map(['..sss.', '.wddsb', 'wdedcb', 'ffffff'], P, X + 5, cy - 1); ob.map(['.ss..', 'wddb.', 'ffff.'], P, X - 15, cy + 1); ob.outline(0.72, 0.5, N);
  for (let i = 0; i < ob.d.length; i++) { const c = ob.d[i]; if (c) cv.d[i] = c; }
  // the branch lies in the water, a hand of twigs still sticks out
  artTwig(cv, [[X - 16, cy + 1], [X - 8, cy], [X - 2, cy + 2], [X + 8, cy + 1], [X + 14, cy - 3], [X + 16, cy - 9]], { fat: 4 }); for (const [a, b, c, d] of [[-3, -3, -4, -7], [1, -4, 0, -9], [3, -2, 6, -6]]) artTwig(cv, [[X + 16, cy - 9], [X + 16 + a, cy - 9 + b], [X + 16 + c, cy - 9 + d]]);
  artTwig(cv, [[X - 16, cy + 1], [X - 20, cy - 2], [X - 21, cy - 6]]); artTwig(cv, [[X - 9, cy], [X - 13, cy - 4], [X - 12, cy - 8]]);
  // the wisp of mist
  for (let i = 0; i < 26; i++) { const t = i / 26, x = X - 1 + Math.sin(i * 0.36) * (1.5 + t * 4) - t * 3, y = cy - 10 - i, r = 1.2 + Math.sin(t * Math.PI) * 1.9; for (let k = Math.round(x - r); k <= x + r; k++) if (!(cv.get(k, y) >>> 24)) cv.set(k, y, pxAlpha(k < x ? P.s : P.f, Math.round((k < x - r * 0.4 ? 92 : 64) * (1 - t * 0.75)))); }
  const L1 = pxHex('#7fe9ff'); for (let y = 0; y < cy - 9; y++) for (let x = 0; x < cv.w; x++) { const c = cv.get(x, y), a = c >>> 24; if (a && a < 100) li.set(x, y, pxAlpha(pxHex('#a8ecff'), a * 0.7 | 0)); }
  for (let y = 0; y < m.length; y++) for (let x = 0; x < m[y].length; x++) if (m[y][x] === 'h') { const a = X - 5 + x, b = cy - 9 + y; li.set(a, b, pxAlpha(pxHex('#d5fbff'), 200)); for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!li.get(a + u, b + v)) li.set(a + u, b + v, pxAlpha(L1, 60)); }
  for (const [x, y] of [[-6, 2], [-5, 2], [-3, 3], [2, 2], [3, 2]]) li.set(X + x, cy + y, pxAlpha(L1, 90)); ob.free(); return [cv, X, G, null, li];
}
function artFrost(add) { for (const p of ['w0', 'w1', 'w2', 'w3', 'g0']) add('a_vorstgeest_' + p, ...artFrostGhost(p)); add('a_vorstgeest_z0', ...artFrostMelt()); }
/* ------------------------------------------------------------------ ships: one kind for every people, bow to the right
   Layers with one anchor (middle of the ship, on the waterline), from the back to the front:
     schip_<r>_a       mast, far side, inside of the hull. M.crew = three places for feet, M.load = the same three a little higher, for goods, M.chim = chimney (dwarves)
     schip_<r>_z<f>    the sail in the colours of the realm (material codes like flags: 3 main, 4 second)
     (your own people or goods on M.crew)
     schip_<r>_<f>     near side; oars and paddle wheel move. _w = its lamps
     schip_<r>_golf_<f> foam; leave it out for a ship that lies still or on the beach */
const ART_SHIP_G = 84, ART_SHIP_X = 52, artShipCv = () => new PxCanvas(108, 100);
/* planks that follow the upper edge s(x); the ends lean in towards the water */
function artHullSide(cv, o) {
  const X = ART_SHIP_X, g = ART_SHIP_G; for (let x = o.a; x <= o.b; x++) { const t = Math.round(g - o.s(x)), H = g - t + 0.5; for (let y = t; y <= g; y++) {
    const j = y - t, v = j / H, L = o.a + (o.wa - o.a) * Math.pow(v, o.pa || 1), Q = o.b + (o.wb - o.b) * Math.pow(v, o.pb || 1); if (x < L - 0.5 || x > Q + 0.5) continue; const h = o.h || 3, i = Math.floor(j / h), f = j % h, u = (x - o.a) / (o.b - o.a); let T = (o.tone || 3.5) - v * 1.1 - (u - 0.4) * 0.8 + (o.skin ? o.skin(x, j, i, f) : (hash2(i * 3 + (((x + 60 + i * 11) / 27) | 0), o.sd || 5) - 0.5) * 0.7 + (f === 0 ? 0.6 : f === h - 1 ? -1.5 : 0) - ((x + 60 + i * 11) % 27 === 0 && f < h - 1 ? 0.7 : 0)) - (x > Q - 1.5 ? 0.8 : 0) + (x < L + 1.5 ? 0.4 : 0); if (y > g - 2) T -= 1; let R = o.R; if (o.band && i === o.band[0]) R = o.band[1]; cv.set(X + x, y, R[clamp(Math.round(T), 0, 5)]); } }
  for (let x = o.a - 1; x <= o.b + 1; x++) { const t = Math.round(g - o.s(clamp(x, o.a, o.b))); cv.set(X + x, t - 1, (o.rim || o.R)[5]); cv.set(X + x, t, (o.rim || o.R)[3]); }
}
/* the inside of the far side, seen over the near one */
function artHullIn(cv, o, d0 = 9) { const X = ART_SHIP_X, g = ART_SHIP_G, m = (o.a + o.b) / 2, w = (o.b - o.a) / 2; for (let x = o.a + 1; x < o.b; x++) { const t = Math.round(g - o.s(x)), d = Math.round(d0 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs((x - m) / w), 3)))); for (let y = t - d; y < t + 3; y++) { const j = y - t + d; cv.set(X + x, y, o.R[j === 0 ? 5 : j === 1 ? 3 : clamp(Math.round(1.9 - (j > d - 2 ? 0.9 : 0) + ((x + 60) % 7 === 0 ? 1.2 : 0) - (j === 2 ? 0.8 : 0)), 0, 5)]); } } }
/* a sail in material codes: edge(j) = [left, right] on row j of h, two(u, v) = in the second colour?, hole(u, v) */
function artSail(cv, y0, h, edge, two, f, o = {}) {
  const X = ART_SHIP_X; for (let j = 0; j < h; j++) { const [a, b] = edge(j / (h - 1), j); for (let i = Math.round(a); i <= Math.round(b); i++) { const u = (i - a) / (b - a || 1), v = j / (h - 1); if (o.hole && o.hole(u, v, i, j)) continue; let sh = 134 + Math.sin(u * Math.PI * 0.95 + 0.25) * 22 - u * 34 + Math.sin(u * 13 + v * 2 + f * 2.2) * (o.fold === undefined ? 8 : o.fold) - (j < 2 ? 20 : 0) - (j > h - 3 ? 22 : 0) + Math.sin(v * Math.PI) * 10; if (o.seam && j % o.seam === o.seam - 1) sh -= 14; const m = o.mat && o.mat(u, v, i, j) || (two(u, v, i, j) ? 4 : 3); cv.set(X + i, y0 + j, pxRGB(clamp(Math.round(m === 4 ? sh * 0.94 : sh), 60, 190), m * 16, 0)); } }
}
const artPennant = (cv, x, y, f, L = 12) => { for (let i = 0; i < L; i++) { const dy = Math.round(Math.sin(i * 0.7 + f * Math.PI) * 1.2), n = Math.max(1, Math.round(5 - i * 4.4 / L)); for (let j = 0; j < n; j++) cv.set(x + i, y + dy + j + (i >> 2), pxRGB(j === 0 ? 150 : 118 - i, 48, 0)); } };
const artRopeLine = (cv, x0, y0, x1, y1, c = ARB.hide[2]) => cv.line(ART_SHIP_X + x0, ART_SHIP_G + y0, ART_SHIP_X + x1, ART_SHIP_G + y1, c);
/* lamp on a ship; the light goes to the _w picture */
const ART_SHIPLAMP = ['.u.', 'uUu', 'YYY', 'YwY', 'YYY', 'uUu'];
function artShip(r, part, f = 0) {
  const cv = artShipCv(), X = ART_SHIP_X, g = ART_SHIP_G, meta = {}, P = (rows, x, yb) => cv.map(rows, ART_BPAL, X + x, g + yb - rows.length + 1), O = ARB.oak, T = ARB.timber, I = ARB.iron; let crew = null;
  const done = () => { cv.outline(0.66, 0.5); return [cv, X, g, meta]; };
  if (r === 0) {   // the cog: round, high, with a small castle at both ends
    const h = { a: -32, b: 32, wa: -22, wb: 23, s: x => 17 + 6 * Math.pow(Math.abs(x / 32), 2.4), R: ARB.brown, rim: O, tone: 3.5, sd: 5, band: [1, ARB.cream] }, dA = 27, dF = 28;
    if (part === 'a') {
      artHullIn(cv, h); for (const [x0, x1, y] of [[-34, -16, dA], [18, 34, dF]]) { for (let x = x0; x <= x1; x++) for (let j = 0; j < 12; j++) cv.set(X + x, g - y + j, j < 1 ? O[2] : ARB.brown[(x - x0) % 6 === 0 ? 2 : 1]); for (let x = x0 + 1; x < x1; x++) { for (let j = 0; j < 4; j++) cv.set(X + x, g - y - 4 + j, O[(x + 60) % 4 === 0 ? 2 : j ? 4 : 3]); for (let j = 0; j < 4; j++) cv.set(X + x, g - y - 8 + j, O[j === 0 ? 4 : 2]); } }
      for (let y = g - 71; y < g - 14; y++) for (let i = 0; i < 3; i++) cv.set(X - 1 + i, y, O[[5, 3, 2][i] - (y < g - 60 ? 0 : 0)]); for (const s of [-1, 1]) { artRopeLine(cv, 0, -59, s * 15, -20); artRopeLine(cv, 0, -59, s * 11, -19); for (let k = 1; k < 5; k++) artRopeLine(cv, s * (15 - 3 * k), -20 - 8 * k, s * (11 - 2.4 * k), -19 - 8 * k); artRopeLine(cv, 0, -69, s * 22, -62); }
      for (let i = -24; i <= 24; i++) { cv.set(X + i, g - 63, O[5]); cv.set(X + i, g - 62, O[2]); } for (let i = -5; i < 6; i++) for (let j = 0; j < 5; j++) cv.set(X + i, g - 70 + j, O[j === 0 ? 5 : (i + 60) % 3 === 0 ? 2 : 4 - (i > 2 ? 1 : 0)]); meta.crew = [[X - 11, g - 13], [X + 2, g - 12], [X + 14, g - 13]]; return done();
    }
    if (part === 'z') { artSail(cv, g - 61, 35, v => { const b = Math.sin(v * Math.PI * 0.9) * (4 + f * 1.4); return [-22 + b * 0.45, 21 + b]; }, u => Math.floor(u * 5) % 2 === 1, f, { seam: 9 }); artPennant(cv, X + 2, g - 76, f); artMOutline(cv); return [cv, X, g, null]; }
    artHullSide(cv, h); cv.line(X + 32, g - 25, X + 23, g, O[2]); cv.line(X + 33, g - 25, X + 24, g, O[4]);
    for (let j = 0; j < 17; j++) for (let i = 0; i < 4; i++) cv.set(X - 34 + Math.round(j * 0.55) + i, g - 16 + j, j % 7 === 3 ? I[3] : O[[4, 3, 3, 1][i]]);      // rudder
    for (const [x0, x1, y, n] of [[-35, -15, dA, 4], [17, 35, dF, 3]]) {
      for (const p of [x0 + 1, (x0 + x1) >> 1, x1 - 2]) for (let q = g - y + 2; q < g - h.s(clamp(p, -32, 32)); q++) { cv.set(X + p, q, O[4]); cv.set(X + p + 1, q, O[2]); } for (let x = x0; x <= x1; x++) { for (let j = 0; j < 3; j++) cv.set(X + x, g - y + j, O[[5, 3, 1][j]]); const mer = (x - x0) % 6 < 4; for (let j = 0; j < 8; j++) if (j > 2 || mer) cv.set(X + x, g - y - 8 + j, (j < 1 || j === 3 && !mer ? ARB.cream[4] : (x - x0) % 6 === 5 ? O[1] : ARB.brown[4 - (x > (x0 + x1) / 2 ? 1 : 0)])); } }
    for (const x of [-25, 25]) P(['.brb.', 'brGrb', 'rGgGr', 'brGrb', '.nbn.'].map(q => q.replace(/r/g, 'B')), x - 2, -dA - 1); P(['..u..', '.uUu.', '..u..', '..u..', 'u.u.u', 'uuuuU', '.uUU.'], 22, -7); P(ART_SHIPLAMP, -37, -dA - 6); cv.rect(X - 36, g - dA - 5, 1, 5, I[2]); return done();
  }
  if (r === 3) {   // the longship: low, dark, shields on the rail, oars, and the skull of something large
    const D = ARB.dark, bo = ARB.bone, h = { a: -36, b: 34, wa: -26, wb: 25, pa: 0.7, pb: 0.7, s: x => 11 + (x < 0 ? 11 * Math.pow(-x / 36, 3) : 12 * Math.pow(x / 34, 3)), R: D, rim: T, tone: 3.7, sd: 9, band: [0, ARB.rust] };
    if (part === 'a') {
      artHullIn(cv, h, 8); artLimb(cv, [[X - 34, g - 20], [X - 40, g - 27], [X - 39, g - 35], [X - 34, g - 37]], 4, 1.6, bo, { hi: 5, lo: 2, thin: 4 }); for (let y = g - 60; y < g - 8; y++) for (let i = 0; i < 3; i++) cv.set(X - 4 + i, y, T[[5, 3, 1][i]]);
      artLimb(cv, [[X - 27, g - 51], [X - 14, g - 54], [X + 10, g - 54], [X + 23, g - 50]], 3.4, 2.6, bo, { hi: 5, lo: 2, thin: 4 }); for (const [a, b] of [[-27, -14], [21, -13]]) { artRopeLine(cv, -3, -58, a * 0.9, b); } artRopeLine(cv, -3, -58, -13, -12); artRopeLine(cv, -3, -58, 9, -12); artSkull(cv, X - 3, g - 65, 2); meta.crew = [[X - 17, g - 8], [X + 5, g - 7], [X + 16, g - 8]]; return done();
    }
    if (part === 'z') {
      artSail(cv, g - 52, 33, v => { const b = Math.sin(v * Math.PI * 0.85) * (4 + f * 1.4); return [-24 + b * 0.5 + (hash2(Math.floor(v * 9), 3) < 0.3 ? 2 : 0), 19 + b - (hash2(Math.floor(v * 11), 4) < 0.35 ? 2 : 0)]; }, (u, v) => { const q = u + v * 0.42; return v > 0.16 && v < 0.8 && [0.36, 0.56, 0.76].some(c => Math.abs(q - c) < 0.052 * Math.sin((v - 0.12) / 0.7 * Math.PI)); }, f,
        { fold: 9, hole: (u, v, i, j) => j > 32 - (hash2((i + 60) >> 1, 7) * 7 | 0) - ((i + 60) % 9 < 2 ? 3 : 0) || Math.pow((u - 0.14) * 1.4, 2) + Math.pow(v - 0.72, 2) < 0.0035 || Math.pow((u - 0.88) * 1.3, 2) + Math.pow(v - 0.3, 2) < 0.003, mat: (u, v) => u > 0.03 && u < 0.2 && v > 0.28 && v < 0.5 || u > 0.7 && u < 0.86 && v > 0.62 && v < 0.8 ? 5 : 0 });
      artMOutline(cv); return [cv, X, g, null];
    }
    /* oars: back in one picture, forward in the other */
    artHullSide(cv, h); const w = f ? 5 : -7; for (let k = 0; k < 6; k++) { const x = -24 + k * 9, y0 = -5; cv.line(X + x, g + y0, X + x + w, g + 6, O[4]); cv.line(X + x + 1, g + y0, X + x + w + 1, g + 6, O[2]); cv.rect(X + x + w - 1, g + 6, 4, 4, O[3]); cv.rect(X + x + w - 1, g + 6, 1, 4, O[5]); for (const q of [-2, 3]) cv.set(X + x + w + q, g + 10, pxAlpha(pxHex('#e6f6fa'), 200)); }
    for (let k = 0; k < 6; k++) { const x = -25 + k * 9; artShieldP(cv, X + x, Math.round(g - h.s(x + 3)) - 2, [ARB.rust, ARB.hide, D][k % 3], bo); }
    /* the bow post with its skull in profile, horns swept back, a torch in the jaws */
    artLimb(cv, [[X + 27, g - 9], [X + 34, g - 19], [X + 34, g - 30], [X + 32, g - 38]], 5.6, 4, T, { hi: 4, lo: 1 }); artLimb(cv, [[X + 32, g - 41], [X + 27, g - 46], [X + 21, g - 44], [X + 18, g - 49]], 3.6, 1, bo, { hi: 5, lo: 3, thin: 5 }); cv.map(['...5555....', '.45555554..', '455500555..', '4550005555.', '34550055554', '.3455555555', '..3444.5.5.', '..344......', '...344544..', '....33333..'], { 0: pxHex('#3a2230'), 3: bo[2], 4: bo[3], 5: bo[4] }, X + 28, g - 45); cv.set(X + 33, g - 42, pxHex('#f2812c')); for (let k = 0; k < 3; k++) cv.rect(X + 32, g - 30 + k * 4, 5, 1, ARB.hide[k & 1 ? 5 : 3]); artRag(cv, X + 29, g - 27, 7, 9, 21); artTorch(cv, X - 38, g - 14, 8); return done();
  }
  if (r === 2) {   // the iron ship: plates with rivets, a wheel that beats the water, and a chimney
    const C = ARB.copper, plate = (x, j) => { const i = (j / 6) | 0, f = j % 6, k = (x + 60 + (i & 1 ? 5 : 0)) % 11; return (hash2(((x + 60 + (i & 1 ? 5 : 0)) / 11) | 0, i + 3) - 0.5) * 1 + (f === 0 ? 0.8 : f === 5 ? -1.3 : 0) - (k === 0 ? 1.2 : 0) + ((k === 2 || k === 9) && f === 2 ? 1.7 : (k === 2 || k === 9) && f === 3 ? -0.9 : 0); };
    const h = { a: -32, b: 33, wa: -28, wb: 30, s: x => 14 + (x > 18 ? Math.pow((x - 18) / 15, 2) * 5 : 0) + (x < -20 ? Math.pow((-20 - x) / 12, 2) * 2 : 0), R: I, rim: C, tone: 3.5, skin: plate };
    if (part === 'a') {
      artHullIn(cv, h, 8); for (let y = g - 55; y < g - 11; y++) for (let i = 0; i < 3; i++) cv.set(X - 5 + i, y, T[[5, 3, 1][i]]); for (const [a, b] of [[-19, -14], [9, -14]]) artRopeLine(cv, -4, -53, a, b); for (let i = -20; i <= 11; i++) { cv.set(X + i, g - 50, I[5]); cv.set(X + i, g - 49, I[2]); } for (const x of [-20, 10]) cv.rect(X + x, g - 51, 2, 4, C[4]);
      /* boiler and chimney */
      cv.ell(X + 21, g - 17, 7.5, 6, (x, y, u, v) => C[clamp(Math.round(3.6 - u * 1.3 - v * 1.4 - (Math.round(x) % 5 === 0 ? 0.8 : 0)), 0, 5)]); for (let y = g - 48; y < g - 20; y++) { const e = (g - 20 - y) % 9 === 8; for (let i = -3 - (e ? 1 : 0); i < 4 + (e ? 1 : 0); i++) cv.set(X + 21 + i, y, e ? I[i < 0 ? 5 : 3] : C[clamp(Math.round(3.9 - (i + 3) * 0.5), 1, 5)]); } for (let i = -5; i < 6; i++) { cv.set(X + 21 + i, g - 49, C[i < 0 ? 5 : 3]); cv.set(X + 21 + i, g - 48, C[1]); } cv.rect(X + 18, g - 50, 7, 1, C[0]); meta.chim = [X + 21, g - 51]; meta.crew = [[X - 15, g - 9], [X - 1, g - 9], [X + 11, g - 9]]; return done();
    }
    if (part === 'z') { artSail(cv, g - 48, 24, v => { const b = Math.sin(v * Math.PI * 0.85) * (3 + f * 1.2); return [-19 + b * 0.4, 10 + b]; }, (u, v) => u < 0.07 || u > 0.93 || v < 0.1 || (v > 0.5 && v < 0.84 && Math.abs(((u * 4.99) % 1) - 0.5) * 2 > (v - 0.5) / 0.34) || v >= 0.92, f, { fold: 5 }); artPennant(cv, X - 3, g - 59, f, 10); artMOutline(cv); return [cv, X, g, null]; }
    artHullSide(cv, h); for (let x = -31; x < 32; x++) { const t = Math.round(g - h.s(x)), k = Math.abs(((x + 60) % 8) - 4); for (let j = 1; j < 5; j++) cv.set(X + x, t + j, C[j - 1 === k ? 5 : j - 1 > k ? 3 : 1]); }
    cv.poly([[X + 29, g - 8], [X + 38, g - 1], [X + 29, g + 1]], (x, y) => C[y < g - 4 ? 5 : y < g - 1 ? 3 : 1]);
    /* the wheel: half a turn of one paddle between the two pictures */
    const wx = X - 7, wy = g - 4, R = 11, w0 = f * Math.PI / 8; for (let a = 0; a < 8; a++) { const t = w0 + a * Math.PI / 4, c = Math.cos(t), n = Math.sin(t); cv.line(wx, wy, Math.round(wx + c * R), Math.round(wy + n * R), T[n < 0 ? 4 : 2]); for (let k = -2; k <= 2; k++) for (let q = 0; q < 3; q++) cv.set(Math.round(wx + c * (R - q) - n * k), Math.round(wy + n * (R - q) + c * k), O[clamp(4 - q - (n > 0.3 ? 1 : 0), 0, 5)]); } for (let t = 0; t < 6.283; t += 0.05) { cv.set(Math.round(wx + Math.cos(t) * 8), Math.round(wy + Math.sin(t) * 8), I[Math.sin(t + 0.7) < 0 ? 5 : 2]); } cv.ell(wx + 0.5, wy + 0.5, 3, 3, (x, y, u, v) => C[clamp(Math.round(3.8 - u * 1.4 - v * 1.4), 1, 5)]); for (const [x, y] of [[-9, 8], [-3, 9], [5, 8], [10, 5]]) cv.set(wx + x, wy + y - f, pxAlpha(pxHex('#e6f6fa'), 220));
    /* cabin at the stern with a round lit window */
    for (let x = -34; x < -20; x++) for (let y = 0; y < 13; y++) cv.set(X + x, g - 28 + y, I[clamp(Math.round(3.7 - (x + 34) / 14 * 1.2 - (y === 0 ? 1.4 : 0) - ((x + 40) % 7 === 0 ? 1 : 0)), 0, 5)]); for (let x = -36; x < -18; x++) for (let j = 0; j < 5; j++) if (x + 36 >= 3 - j && -18 - x > 3 - j) cv.set(X + x, g - 33 + j, C[j === 0 ? 5 : j === 4 ? 1 : 4 - (x > -26 ? 1 : 0)]); cv.ell(X - 26.5, g - 21.5, 4, 4, (x, y, u, v) => u * u + v * v > 0.5 ? C[u + v < 0 ? 5 : 2] : ART_LAMP); P(['..CC.', '.CddC', 'CdGGd', '.CddC', '..CC.'], 25, -5); return done();
  }
  if (r === 1) {   // the swan: a hull of one pale curve, the bow bends up into neck and head
    const W = ARB.pale, SW = artRamp('#6f7d9a #a3b1c8 #cfd9e6 #eaf0f6 #ffffff #ffffff'), SV = ARB.silver, LF = ART_ELEAF, h = { a: -31, b: 28, wa: -21, wb: 19, pa: 0.8, pb: 0.8, s: x => 11 + (x < 0 ? 9 * Math.pow(-x / 31, 2.6) : 7 * Math.pow(x / 28, 2.4)), R: W, rim: SV, tone: 4, sd: 13 };
    if (part === 'a') { artHullIn(cv, h, 8); artLimb(cv, [[X - 4, g - 9], [X - 6, g - 30], [X - 2, g - 52], [X + 5, g - 67]], 3.4, 1.4, W, { hi: 5, lo: 2, thin: 4 }); artRopeLine(cv, 4, -66, 25, -18, W[1]); artRopeLine(cv, -3, -55, -27, -18, W[1]); artLimb(cv, [[X - 5, g - 21], [X + 6, g - 22], [X + 18, g - 20]], 1.8, 1.4, W, { hi: 5, lo: 2, thin: 4 }); meta.crew = [[X - 17, g - 8], [X - 3, g - 7], [X + 11, g - 8]]; return done(); }
    if (part === 'z') { artSail(cv, g - 65, 45, v => { const q = Math.pow(Math.sin(Math.pow(v, 0.72) * Math.PI * 0.965), 0.85), c = 4 - v * 9 + Math.sin(v * Math.PI) * -2, b = f * 1.6 * Math.sin(v * Math.PI); return [c - 13 * q - (v < 0.04 ? 0 : 1), c + 21 * q + b]; }, (u, v) => { const m = 0.38, d = Math.abs(u - m); return d < 0.035 + (1 - v) * 0.01 || ((v * 7.2 + d * 3.4) % 1) < 0.17 && d < 0.5; }, f, { fold: 3 }); artMOutline(cv); return [cv, X, g, null]; }
    artHullSide(cv, h);
    /* a folded wing along the side */
    for (let q = 0; q < 3; q++) for (let k = 0; k < 7 - q; k++) { const x = X - 9 + k * 5 + q * 3, y = g - 11 + q * 3; cv.map([['.544.', '5443.', '443..'], ['.554.', '5544.', '554..'], ['.543.', '5432.', '432..']][q], { 2: SW[1], 3: SW[2], 4: SW[3], 5: SW[4] }, x, y); }
    artLimb(cv, [[X + 21, g - 12], [X + 31, g - 17], [X + 36, g - 27], [X + 31, g - 38], [X + 27, g - 46], [X + 31, g - 53], [X + 35, g - 52]], 7, 4.4, SW, { hi: 4, lo: 1 }); cv.map(['..5554...', '.555544..', '5554#4oo.', '55544ooOo', '.5543#OO.', '..43.....'], { 3: SW[2], 4: SW[3], 5: SW[4], '#': PX_INK, o: pxHex('#f0a02c'), O: pxHex('#c86a1e') }, X + 29, g - 57); cv.map(['g.G.g', 'gGGgf'], ART_BPAL, X + 30, g - 59);
    artLimb(cv, [[X - 28, g - 17], [X - 37, g - 22], [X - 40, g - 32], [X - 34, g - 38], [X - 30, g - 34]], 4, 1.4, W, { hi: 5, lo: 2, thin: 4 }); for (const [x, y] of [[-41, -27], [-38, -36], [-36, -21]]) cv.map(['.4.', '453', '.3.'], { 3: LF[3], 4: LF[4], 5: LF[5] }, X + x, g + y); cv.set(X - 30, g - 33, SV[2]); P(ART_SHIPLAMP, -31, -27); return done();
  }
  if (r === 4) {   // half a walnut, a twig with a leaf left on it, a chequered tea towel, and a wooden spoon to steer with
    const N = artRamp('#3a2418 #623c22 #8e5c30 #b98248 #dcae72 #f3d6a2'), h = { a: -21, b: 21, wa: -12, wb: 12, pa: 1.7, pb: 1.7, s: x => 14 + 1.6 * Math.pow(Math.abs(x / 21), 3), R: N, rim: ARB.cream, tone: 3.4, skin: (x, j) => { const q = Math.sin(x * 0.62 + Math.sin(j * 0.55 + x * 0.1) * 1.5 + 0.6); return q > 0.72 ? 0.9 : q < -0.55 ? -1.2 : 0; } };
    if (part === 'a') { artHullIn(cv, h, 7); artLimb(cv, [[X - 1, g - 9], [X - 2, g - 28], [X, g - 49]], 2.6, 1.6, T, { hi: 5, lo: 2, thin: 4 }); artLimb(cv, [[X, g - 47], [X + 5, g - 51]], 1.2, 1, T, { thin: 3 }); cv.map(['...445.', '.44553.', '445533.', '45333..', '.33....'], { 3: ARB.leaf[2], 4: ARB.leaf[3], 5: ARB.leaf[4] }, X + 4, g - 56); artLimb(cv, [[X - 17, g - 44], [X, g - 45], [X + 16, g - 43]], 1.8, 1.4, T, { hi: 5, lo: 2, thin: 4 }); artRopeLine(cv, -1, -47, -18, -15); artRopeLine(cv, 0, -47, 18, -15); meta.crew = [[X - 12, g - 10], [X + 1, g - 9], [X + 13, g - 10]]; return done(); }
    if (part === 'z') { artSail(cv, g - 43, 25, v => { const b = Math.sin(v * Math.PI * 0.85) * (3 + f * 1.2); return [-16 + b * 0.4, 14 + b]; }, (u, v) => (Math.floor(u * 6) + Math.floor(v * 5)) % 2 === 1, f, { fold: 6, mat: (u, v) => { const a = u > 0.56 && u < 0.88 && v > 0.5 && v < 0.84; return a ? (u < 0.6 || u > 0.84 || v < 0.55 || v > 0.79 ? ((Math.round(u * 40) + Math.round(v * 30)) % 3 === 0 ? 5 : 7) : 7) : 0; } }); artMOutline(cv); return [cv, X, g, null]; }
    artHullSide(cv, h); artLimb(cv, [[X - 19, g - 20], [X - 22, g - 10], [X - 24, g - 1]], 2, 1.8, O, { hi: 5, lo: 2, thin: 4 }); cv.ell(X - 24.5, g + 1, 3.4, 4.2, (x, y, u, v) => O[clamp(Math.round(3.8 - u * 1.2 - v), 1, 5)]);
    artLimb(cv, [[X + 18, g - 14], [X + 22, g - 22], [X + 26, g - 23]], 1.6, 1, ARB.leaf, { hi: 4, lo: 2, thin: 3 }); P(['.UU.', 'uYYu', 'YwYY', 'uYYu', '.uu.'], 24, -18); cv.line(X + 12, g - 13, X + 15, g - 5, ARB.cream[2]); P(['...i', 'i..i', 'iu.i', '.iii'], 13, -1); return done();
  }
  return done();
}
function artShipFoam(r, f) { const cv = new PxCanvas(108, 24), X = ART_SHIP_X, g = 10, w = [[-23, 24], [-22, 20], [-29, 34], [-26, 26], [-13, 13]][r], F = a => pxAlpha(pxHex('#f2fbff'), a), B = a => pxAlpha(pxHex('#bfe3ee'), a); for (let x = w[0] - 6; x <= w[1] + 2; x++) { const y = g + Math.round(Math.sin(x * 0.55 + f * 2.4) * 0.9), q = hash2(x + 60, f + r * 3); if (q < 0.84) cv.set(X + x, y, F(235)); if (q < 0.5) cv.set(X + x, y + 1, B(190)); if (q > 0.6) cv.set(X + x, y + 2, B(110)); }
  for (let i = 0; i < 9; i++) { const a = i / 8, x = X + w[1] + 1 + Math.round(a * 6), y = g + 1 - Math.round(Math.sin(a * Math.PI) * (4 + f)); cv.set(x, y, F(240)); cv.set(x, y + 1, F(200)); if (i < 6) cv.set(x, y + 2, B(150)); } cv.set(X + w[1] + 8, g - 3 - f, F(210)); cv.set(X + w[1] + 5, g - 6 + f, F(190)); for (const [a, b, n] of [[-9, 0, 7], [-13, 2, 9], [-8, 4, 6], [-17, 3 - f, 5]]) for (let i = 0; i < n; i++) if (hash2(i + a + 40, f + 5) < 0.8) cv.set(X + w[0] + a - i + (f ? 2 : 0), g + b, B(200 - i * 14)); return [cv, X, g]; }
function artShips(add) {
  const lamps = cv => { const l = new PxCanvas(cv.w, cv.h); for (let i = 0; i < cv.d.length; i++) if (cv.d[i] === ART_LAMP) l.d[i] = ART_GLOWC[0]; return l; };
  for (const r of ART_SHIPS_DONE) { const [c, x, y, m] = artShip(r, 'a'); m.load = m.crew.map(q => [q[0], q[1] - 5]); add(`schip_${r}_a`, c, x, y, m); for (const f of [0, 1]) { const [n, nx, ny] = artShip(r, 'n', f); add(`schip_${r}_${f}`, n, nx, ny, null, lamps(n)); const [z, zx, zy] = artShip(r, 'z', f); add(`schip_${r}_z${f}`, z, zx, zy); add(`schip_${r}_golf_${f}`, ...artShipFoam(r, f)); } }
}
const ART_SHIPS_DONE = [0, 1, 2, 3, 4];
/* ------------------------------------------------------------------ small fishing boats, one for every people, bow to the right
   boot_<r>_a = far side and what stands in the boat (M.crew = one place, M.chim for the dwarves), boot_<r>_<f> = near side with its ripples, two pictures */
function artBootje(r, part, f = 0) {
  const cv = artShipCv(), X = ART_SHIP_X, g = ART_SHIP_G, meta = {}, O = ARB.oak, T = ARB.timber, I = ARB.iron, C = ARB.copper, bo = ARB.bone, LF = ART_ELEAF, P = (rows, x, yb) => cv.map(rows, ART_BPAL, X + x, g + yb - rows.length + 1), near = part !== 'a';
  const H = [
    { a: -17, b: 18, wa: -13, wb: 12, s: x => 8 + (x > 0 ? 4 * Math.pow(x / 18, 2.2) : 1.5 * Math.pow(-x / 17, 2)), R: O, tone: 3.6, sd: 3, band: [0, ARB.blue] },
    { a: -17, b: 18, wa: -11, wb: 10, pa: 0.8, pb: 0.8, s: x => 7 + 6 * Math.pow(Math.abs(x / 18), 2.4), R: LF, rim: LF, tone: 3.4, skin: (x, j) => ((x + 60 + j * 2) % 6 === 0 ? 1.1 : (x + 60 + j * 2) % 6 === 1 ? -0.5 : 0) },
    { a: -16, b: 17, wa: -14, wb: 15, s: x => 9 + (x > 8 ? (x - 8) * 0.25 : 0), R: I, rim: C, tone: 3.6, skin: (x, j) => (((x + 60) % 9 === 0 ? -1.2 : 0) + (j % 5 === 4 ? -1.1 : j % 5 === 0 ? 0.7 : 0) + ((x + 60) % 9 === 2 && j % 5 === 2 ? 1.7 : 0)) },
    { a: -16, b: 16, wa: -10, wb: 10, pa: 1.5, pb: 1.5, s: x => 9 + 2.4 * Math.pow(Math.abs(x / 16), 2.6), R: ARB.hide, rim: bo, tone: 3.3, skin: (x, j) => ((x + 60) % 8 === 0 ? -1.4 : (x + 60) % 8 === 1 ? 0.8 : (hash2(x >> 2, j >> 2) - 0.5) * 1.3) },
    { a: -15, b: 15, wa: -10, wb: 10, pa: 2, pb: 2, s: () => 10, R: O, rim: O, tone: 3.6, h: 4, sd: 21 },
  ][r];
  if (!near) {
    artHullIn(cv, H, r === 2 ? 6 : 5); let c = [5, 6];
    if (r === 0) { cv.rect(X - 7, g - 30, 2, 26, O[4]); cv.rect(X - 6, g - 30, 1, 26, O[2]); cv.poly([[X - 5, g - 28], [X + 9, g - 14], [X - 5, g - 11]], (x, y) => ARB.cream[clamp(Math.round(4.6 - (x - X + 5) * 0.06 - ((x + y) % 7 === 0 ? 0.9 : 0)), 2, 5)]); cv.rect(X - 5, g - 11, 13, 1, O[3]); artNet(cv, X - 15, g - 11, 7, 6, 3); c = [7, 6]; }
    if (r === 1) { artLimb(cv, [[X - 15, g - 11], [X - 21, g - 16], [X - 20, g - 23], [X - 15, g - 24]], 2.6, 1, LF, { hi: 5, lo: 2, thin: 4 }); artLimb(cv, [[X + 16, g - 11], [X + 22, g - 15], [X + 22, g - 21], [X + 18, g - 22]], 2.6, 1, LF, { hi: 5, lo: 2, thin: 4 }); c = [1, 5]; }
    if (r === 2) { for (let y = g - 26; y < g - 6; y++) for (let i = 0; i < 5; i++) cv.set(X - 11 + i, y, C[[5, 4, 3, 2, 1][i]]); for (let i = -1; i < 6; i++) { cv.set(X - 11 + i, g - 27, C[i < 2 ? 5 : 3]); cv.set(X - 11 + i, g - 19, I[i < 2 ? 5 : 3]); } meta.chim = [X - 9, g - 28]; c = [4, 6]; }
    if (r === 3) { for (const [a, b] of [[-13, -17], [-9, -8]]) { cv.line(X + a, g - 6, X + b, g - 27, O[4]); cv.map(['I.I.I', 'iIiIi', '..i..'], ART_BPAL, X + b - 2, g - 30); } c = [1, 6]; }
    if (r === 4) { artLimb(cv, [[X - 9, g - 6], [X - 10, g - 17], [X - 8, g - 28]], 1.8, 1.2, T, { hi: 5, lo: 2, thin: 4 }); cv.map(['....5544..', '..55444433', '.554544333', '5444544332', '4454443322', '.44443322.', '..333322..'], { 2: LF[1], 3: LF[2], 4: LF[3], 5: LF[4] }, X - 8, g - 28); c = [6, 7]; }
    meta.crew = [[X + c[0], g - c[1]]]; cv.outline(0.66, 0.5); return [cv, X, g, meta];
  }
  artHullSide(cv, H);
  if (r === 0) { cv.line(X + 18, g - 13, X + 12, g, O[1]); cv.line(X + 2, g - 9, X - 8, g + 2, ARB.pale[4]); cv.line(X + 2, g - 8, X - 8, g + 3, ARB.pale[2]); }
  if (r === 1) { for (let x = -13; x < 14; x++) cv.set(X + x, Math.round(g - H.s(x) * 0.5), LF[5]); P(ART_SHIPLAMP, 17, -11); }
  if (r === 2) { for (let x = -15; x < 17; x++) { const t = Math.round(g - H.s(x)), k = Math.abs(((x + 60) % 6) - 3); for (let j = 1; j < 4; j++) cv.set(X + x, t + j, C[j - 1 === k ? 5 : j - 1 > k ? 3 : 1]); } cv.ell(X + 9.5, g - 3, 2.6, 2.6, (x, y, u, v) => u * u + v * v > 0.4 ? C[4] : ART_LAMP); }
  if (r === 3) { for (const x of [-9, 0, 9]) artLimb(cv, [[X + x, g - 9], [X + x * 0.92, g - 4], [X + x * 0.7, g]], 1.8, 1.4, bo, { hi: 5, lo: 2, thin: 4 }); artSkull(cv, X + 18, g - 16, 1); }
  if (r === 4) { for (const x of [-9, 0, 8]) for (let y = g - 10; y <= g; y++) if (cv.get(X + x, y)) { cv.set(X + x, y, I[4]); cv.set(X + x + 1, y, I[2]); } cv.ell(X + 13, g - 6, 3, 4.4, (x, y, u, v) => O[u * u + v * v > 0.6 ? 2 : 4]); P(['.ll.', 'lLLk', '.kk.'], -14, -10); }
  cv.outline(0.66, 0.5); const F = a => pxAlpha(pxHex('#f2fbff'), a), B = a => pxAlpha(pxHex('#bfe3ee'), a); for (let x = H.wa - 4; x <= H.wb + 4; x++) { const y = g + Math.round(Math.sin(x * 0.6 + f * 2.6) * 0.8), q = hash2(x + 60, f + r * 5 + 30); if (q < 0.78) cv.set(X + x, y, F(230)); if (q < 0.4) cv.set(X + x, y + 1, B(170)); } for (const s of [-1, 1]) for (let i = 0; i < 5; i++) if (hash2(i + 9, f + s + 3) < 0.7) cv.set(X + (s < 0 ? H.wa - 6 - i : H.wb + 6 + i) + f * s, g + 1, B(150 - i * 20));
  return [cv, X, g, meta];
}
function artBootjes(add) { const lamps = cv => { const l = new PxCanvas(cv.w, cv.h); let n = 0; for (let i = 0; i < cv.d.length; i++) if (cv.d[i] === ART_LAMP) { l.d[i] = ART_GLOWC[0]; n++; } return n ? l : undefined; }; for (let r = 0; r < 5; r++) { const [c, x, y, m] = artBootje(r, 'a'); add(`boot_${r}_a`, c, x, y, m); for (const f of [0, 1]) { const [n, nx, ny] = artBootje(r, 'n', f); add(`boot_${r}_${f}`, n, nx, ny, null, lamps(n)); } } }
/* ------------------------------------------------------------------ pack donkey, boats */
const artDonkey = f => artAnimal('pakezel', 'w' + f);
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
  const f = artField(4.4, 6, 0.42, 71), ribs = [[wr, tips[0]], ...tips.slice(1).map(t => [wr, t]), [el, end]], nr = ribs.length, G = new Float64Array(nr * 5); ribs.forEach(([a, b], i) => { const ax = b[0] - a[0], ay = b[1] - a[1]; G.set([a[0], a[1], ax, ay, 1 / (ax * ax + ay * ay)], i * 5); });
  cv.poly(edge, (x, y) => { let near = 9999, sd = 0; for (let i = 0; i < nr * 5; i += 5) { const px = x - G[i], py = y - G[i + 1], ax = G[i + 2], ay = G[i + 3]; let t = (px * ax + py * ay) * G[i + 4]; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = px - ax * t, ey = py - ay * t, q = ex * ex + ey * ey; if (q < near) { near = q; sd = ex + ey * 0.6; } } near = Math.sqrt(near); const k = f.rr[(y % 96) * 96 + x % 96], hub = Math.sqrt((x - wr[0]) * (x - wr[0]) + (y - wr[1]) * (y - wr[1])); let T = 3.4 - d * 1.1 - Math.min(1.5, near * 0.13) + (sd < 0 ? 0.5 : -0.35) + (k - 0.5) * 0.9 - hub * 0.006; return K[clamp(Math.round(T), 0, 5)]; });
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
/* ------------------------------------------------------------------ for the long winter and the long night */
const ART_ICE = artRamp('#5f8fb8 #8fb8d6 #bfdcee #e3f2fa #f7fcff #ffffff');
/* a floe: a flat plate of ice with a thick edge towards you, to lay on water */
function artFloe(v) {
  const r = artRng(v * 31 + 5), rx = [13, 9, 16][v], ry = [6, 4.6, 7][v], cv = new PxCanvas(rx * 2 + 10, Math.ceil(ry * 2) + 12), cx = cv.w >> 1, cy = Math.round(ry) + 4, n = 7 + v, P = []; for (let i = 0; i < n; i++) { const a = (i + r() * 0.7) / n * Math.PI * 2; P.push([cx + Math.cos(a) * rx * (0.78 + r() * 0.22), cy + Math.sin(a) * ry * (0.78 + r() * 0.22)]); }
  cv.poly(P.map(p => [p[0], p[1] + 3]), (x, y) => ART_ICE[(x + y) % 5 === 0 ? 1 : 0]); cv.poly(P, (x, y) => ART_ICE[clamp(Math.round(4.2 - (x - cx) / rx * 0.7 - (y - cy) / ry * 0.6 + (hash2(x >> 1, y >> 1) - 0.5) * 0.9), 2, 5)]);
  for (let i = 0; i < 2 + v; i++) { let x = cx + (r() - 0.5) * rx, y = cy + (r() - 0.5) * ry; for (let k = 0; k < 4 + r() * 4; k++) { if (cv.get(Math.round(x), Math.round(y)) === 0) break; cv.set(Math.round(x), Math.round(y), ART_ICE[1]); x += 0.6 + r() * 0.8; y += (r() - 0.5) * 1.4; } }
  for (let y = 0; y < cv.h; y++) for (let x = 0; x < cv.w; x++) if (!cv.get(x, y) && (cv.get(x, y - 1) >>> 24) === 255 && ART_ICE.indexOf(cv.get(x, y - 1)) < 2) cv.set(x, y, pxAlpha(pxHex('#16304e'), 90)); return [cv, cx, cy + Math.round(ry) + 2];
}
/* a crack in the ice: a dark line with a light edge, flat on the ground */
function artCrack(v) { const cv = new PxCanvas(40, 24), r = artRng(v * 17 + 9), D = pxAlpha(pxHex('#3f6f9a'), 215), Lt = pxAlpha(pxHex('#f7fcff'), 170), walk = (x, y, a, n, br) => { for (let i = 0; i < n; i++) { const X = Math.round(x), Y = Math.round(y); cv.set(X, Y, D); if (!cv.get(X, Y + 1)) cv.set(X, Y + 1, Lt); a += (r() - 0.5) * 1.1; x += Math.cos(a) * 1.1; y += Math.sin(a) * 0.6; if (br && i > 4 && r() < 0.16) walk(x, y, a + (r() < 0.5 ? 1 : -1) * (0.7 + r() * 0.5), 4 + r() * 6 | 0, 0); } }; walk(4, 10 + v * 3, v ? -0.2 : 0.25, 30, 1); return [cv, 20, 12]; }
/* a hole cut for fishing: dark water, the thickness of the ice, chips around it */
function artIceHole() { const cv = new PxCanvas(28, 20), cx = 14, cy = 10; cv.ell(cx, cy, 9.4, 5.2, (x, y, u, v) => ART_ICE[hash2(x, y) < 0.3 ? 5 : 4]); cv.ell(cx, cy, 7, 3.6, (x, y, u, v) => v < -0.35 ? ART_ICE[u < 0 ? 1 : 0] : pxHex(u * u + v * v > 0.6 ? '#1d4268' : '#122c48')); cv.set(cx - 2, cy + 1, pxAlpha(pxHex('#8fc0e0'), 200)); cv.set(cx + 1, cy, pxAlpha(pxHex('#8fc0e0'), 160)); for (const [a, b] of [[-11, 2], [10, -1], [8, 4], [-9, -3], [3, 6]]) { cv.set(cx + a, cy + b, ART_ICE[5]); cv.set(cx + a + 1, cy + b, ART_ICE[2]); } return [cv, cx, cy + 5]; }
/* a three-legged stool to sit on at the hole; the seat is 5 px above the ice */
function artIceStool(cv, x, y) { const o = ARB.oak; cv.map(['.POOOoooq.', 'POOOOooooQ', '.QqqqqqQQ.', '.pq....qQ.', '.p......Q.', 'pq......qQ'], { P: o[5], O: o[5], o: o[4], p: o[3], q: o[2], Q: o[1] }, x, y); return cv; }
/* somebody fishes here: his stool, his rod in a forked stick with the line in the water, and what he caught */
function artIceCamp() {
  const cv = new PxCanvas(56, 40), q = new PxCanvas(56, 40), o = ARB.oak, W = pxHex('#f2f8fc'), h = artIceHole(), hx = 36, hy = 27; cv.blit(h[0], hx - h[1], hy - h[2]); h[0].free();
  artIceStool(q, 5, 20); q.line(18, 28, 18, 21, o[3]); q.set(17, 20, o[4]); q.set(19, 20, o[3]);                          // the forked stick
  q.line(11, 26, 18, 20, o[3]); q.line(18, 20, 33, 7, o[5]); q.line(11, 27, 14, 25, o[2]);
  q.map(['..BBBb...n', '.BWWBBb.nn', 'B#WWBBbbn.', '.BWWBBb.nn', '..bbbb...n'], { B: pxHex('#a9cfe4'), b: pxHex('#6d9cc0'), n: pxHex('#3f6c94'), W: pxHex('#eef6fb'), '#': PX_INK }, 19, 32);
  q.outline(0.66, 0.5); cv.blit(q, 0, 0); q.free(); for (let y = 8; y < 21; y++) cv.set(34, y, pxAlpha(W, y % 5 === 4 ? 150 : 225)); cv.set(34, 20, ARB.red[3]); cv.set(34, 21, pxHex('#ffffff'));
  for (const [x, y] of [[4, 29], [12, 31], [31, 35], [23, 28]]) { cv.set(x, y, ART_ICE[5]); cv.set(x + 1, y, ART_ICE[1]); }
  return [cv, hx, hy];
}
/* thick white smoke that climbs from a chimney in the cold */
function artPlume(v) { const cv = new PxCanvas(28, 36), R = artRamp('#b9c2d0 #d6dde6 #ebf0f4 #f9fbfc #ffffff'); for (const [x, y, r] of [[[11, 29, 4], [13, 22, 5], [16, 14, 6], [19, 7, 4.6]], [[12, 29, 4.4], [12, 21, 5.4], [15, 13, 6.4], [17, 6, 4]], [[11, 30, 3.6], [14, 23, 5], [15, 15, 6], [18, 8, 5.4]]][v]) artPuff(cv, x, y, r, R, 215); return [cv, 11, 33]; }
function artWinter(add) { for (let v = 0; v < 3; v++) { add('ice_floe_' + v, ...artFloe(v)); add('fx_plume_' + v, ...artPlume(v)); } for (let v = 0; v < 2; v++) add('ice_crack_' + v, ...artCrack(v)); add('ice_hole_0', ...artIceHole()); add('ice_hole_1', ...artIceCamp()); { const cv = new PxCanvas(14, 10); artIceStool(cv, 2, 2).outline(0.6, 0.5); add('ice_stool_0', cv, 7, 7); } }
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
  const st = (q, w, c, al) => { for (let i = 0; i + 1 < q.length; i++) { const [a, b] = q[i], [d, e] = q[i + 1], n = Math.ceil(Math.max(Math.abs(d - a), Math.abs(e - b)) / (w > 5 ? 6 : w > 3 ? 3 : 1)); for (let k = 0; k <= n; k++) { const X = a + (d - a) * k / n, Y = b + (e - b) * k / n; for (let j = -w; j <= w; j++) for (let m = -w; m <= w; m++) { if (j * j + m * m > w * w + 0.6) continue; const px = Math.round(X + j), py = Math.round(Y + m), o = cv.get(px, py); if (o >>> 24 < al || (al === 255 && w < 2)) cv.set(px, py, pxAlpha(c, al)); } } } };
  st(P, 7, pxHex('#8fb4ff'), 34); for (const q of br) st(q, 4, pxHex('#8fb4ff'), 30); st(P, 4, pxHex('#a9c8ff'), 90); for (const q of br) st(q, 2, pxHex('#a9c8ff'), 90); st(P, 2, pxHex('#ffe98f'), 255); for (const q of br) st(q, 1, pxHex('#ffe98f'), 255); st(P, 1, pxHex('#fffdf2'), 255); for (const q of br) st(q, 0, pxHex('#fffdf2'), 255); return [cv, 58, yb];
}
function artMeteor() { const cv = new PxCanvas(92, 92), cx = 22, cy = 70, f = artField(4, 3.4, 0.45, 83); for (let y = 0; y < 92; y++) for (let x = 0; x < 92; x++) { const q = (y % 96) * 96 + x % 96, X = x + f.dx[q] - cx, Y = y + f.dy[q] - cy, al = (X - Y) * 0.7071, ac = (X + Y) * 0.7071; if (al < -14 || al > 88) continue; const w = al < 0 ? Math.sqrt(Math.max(0, 1 - al * al / 196)) * 15 : 15 * (1 - al / 88) + Math.sin(al * 0.3) * 1.6, u = Math.abs(ac) / w; if (u > 1) continue; const T = 5.2 - u * 3 - Math.max(0, al) / 88 * 4 + (f.rr[q] - 0.5) * 1.6; if (T < -0.4) continue; cv.set(x, y, pxAlpha(ART_FIRE[clamp(Math.round(T), 0, 5)], al > 60 ? 150 : al > 40 ? 210 : 255)); } artStone(cv, cx, cy + 9, 11, 11, artRamp('#2a1a22 #45282c #6b3a34 #a05a40 #e08a4c #ffd08a'), 87, { sides: 8, tops: 4 }); for (const [a, b] of [[-3, -2], [3, 2], [-1, 5], [4, -4]]) { cv.set(cx + a, cy + b, ART_FIRE[4]); cv.set(cx + a + 1, cy + b, ART_FIRE[3]); } return [cv, cx, cy + 9]; }
function artTwister(f) { const cv = new PxCanvas(84, 118), R = artRamp('#4a4656 #6a6674 #8d8a94 #b0adb2 #d2cfcf'), g = artField(7, 2.4, 0.45, 85), yb = 112; for (let y = 4; y < yb; y++) { const t = (yb - y) / 108, w = 6 + 28 * Math.pow(t, 1.35), cx = 42 + Math.sin(t * 5 + f * Math.PI / 2) * 4 * (1 - t * 0.4) + t * 3; for (let x = Math.floor(cx - w - 2); x <= cx + w + 2; x++) { const u = (x + 0.5 - cx) / w, au = Math.abs(u); if (au > 1.06) continue; const s = Math.asin(clamp(u, -1, 1)) * w, q = ((y + Math.round(s * 0.22) + 96) % 96) * 96 + ((Math.round(s * 1.1) + f * 24 + 960) % 96), k = g.rr[q], band = Math.sin((y + s * 0.3) * 0.62 + f * 1.6), T = 2.4 - u * 1.5 + band * 0.8 + (k - 0.5) * 1.5; if (au > 0.92 && k < 0.5) continue; cv.set(x, y, pxAlpha(R[clamp(Math.round(T), 0, 4)], Math.round((au > 0.85 ? 130 : 225) * Math.min(1, (y - 2 + k * 6) / 16)))); } } const r = artRng(f * 5 + 3); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + f * 0.4, x = 42 + Math.cos(a) * (14 + r() * 10), y = yb - 3 + Math.sin(a) * 4; artPuff(cv, x, y, 3 + r() * 2.5, artRamp('#7a6a58 #93836c #ae9f86 #c7baa1 #ded4bf'), 190); } for (let i = 0; i < 9; i++) { const t = r(), y = yb - t * 90, x = 42 + (r() - 0.5) * (30 + t * 40); cv.set(x | 0, y | 0, ARB.timber[2]); cv.set((x | 0) + 1, y | 0, ARB.oak[3]); if (r() < 0.5) cv.set((x | 0) + 1, (y | 0) - 1, ARB.leaf[3]); } return [cv, 42, yb]; }
function artCloud(v) { const cv = new PxCanvas(168, 84), R = artRamp('#a9b6d0 #c5d0e2 #dde5ef #eff3f8 #ffffff'), B = [[[34, 52, 24, 14], [66, 56, 26, 14], [102, 56, 28, 14], [134, 54, 22, 12], [52, 38, 24, 18], [84, 30, 28, 21], [116, 40, 24, 17]], [[30, 54, 20, 12], [60, 56, 28, 14], [98, 56, 26, 13], [130, 56, 20, 10], [46, 42, 20, 14], [72, 36, 26, 18], [104, 44, 22, 15]], [[38, 54, 24, 12], [72, 56, 28, 13], [110, 55, 26, 13], [58, 40, 24, 16], [92, 34, 26, 20], [124, 44, 20, 13]]][v]; artFoliage(cv, B.map(b => [...b, 0]), R, { field: artField(6, 4.6, 0.45, 87), seed: v * 7, base: 2.5, kb: 1.5, kw: 1.6, kr: 0.7, rag: 0.12, hole: 0 }); cv.each(c => pxAlpha(c, 208)); const o = new PxCanvas(168, 84); for (let y = 0; y < 84; y++) for (let x = 0; x < 168; x++) { const c = cv.get(x, y); if (c && (!cv.get(x - 1, y) || !cv.get(x + 1, y) || !cv.get(x, y - 1) || !cv.get(x, y + 1))) o.set(x, y, 1); } for (let y = 0; y < 84; y++) for (let x = 0; x < 168; x++) if (o.get(x, y)) cv.set(x, y, pxAlpha(cv.get(x, y) === 0 ? R[2] : R[y < 40 ? 3 : 1], 120)); return [cv, 84, 42]; }
function artWave(f) {   // breaking front, rolls to the right and fits next to itself every 64 px
  const cv = new PxCanvas(72, 52), R = artRamp('#1f4f86 #2d6da8 #428fc4 #69b3da #a5dcee #e4f7fb'), W = pxHex('#ffffff'), g = artField(4, 3.4, 0.45, 89), yb = 46, s = f * 16; for (let i = 0; i < 64; i++) { const x = i + 4, a = (i + s) / 64 * Math.PI * 2, top = 10 + Math.sin(a) * 2.6 + Math.sin(a * 2 + 1) * 1.6, foam = 6 + Math.sin(a * 3) * 1.6; for (let y = Math.round(top); y <= yb; y++) { const q = (y % 96) * 96 + (i + s) % 64, k = g.rr[q], t = (y - top) / (yb - top); let c; if (y < top + foam * (0.6 + k * 0.8)) c = k > 0.72 ? R[4] : k > 0.3 ? R[5] : W; else { const st = Math.sin((i + s) * 0.62 + y * 0.16 + Math.sin(y * 0.3)) * 0.8, T = 3.4 - Math.sin(t * Math.PI) * 2.6 + st + (k - 0.5) * 0.9; c = R[clamp(Math.round(T), 0, 4)]; if (t > 0.8 + k * 0.14) c = k > 0.6 ? R[4] : k > 0.24 ? R[5] : W; } cv.set(x, y, c); } if (hash2(i + s, 4) > 0.72) cv.set(x, Math.round(top - 2 - hash2(i, 5) * 5), R[5]); if (hash2(i + s, 9) > 0.86) { cv.set(x, Math.round(top - 5), W); cv.set(x + 1, Math.round(top - 5), R[4]); } } return [cv, 36, yb]; }
/* the player's hand: thumb and finger pinch at the anchor */
function artHand() {
  const cv = new PxCanvas(64, 72), C = artRamp('#c9a684 #e3c8a2 #f6e3c0 #fff4da #fffdf3'), L = pxHex('#23409a'), cx = 24, yb = 62; const part = f => { const p = new PxCanvas(64, 72); f(p); const o = []; for (let y = 0; y < 72; y++) for (let x = 0; x < 64; x++) if (!p.get(x, y) && (p.get(x - 1, y) || p.get(x + 1, y) || p.get(x, y - 1) || p.get(x, y + 1))) o.push(x, y); for (let i = 0; i < o.length; i += 2) cv.set(o[i], o[i + 1], L); cv.blit(p, 0, 0); };
  const fing = (P, w0, w1) => part(p => { const S = artLimb(p, P, w0, w1, C, { hi: 4, lo: 2, thin: 3, ret: 1 }), e = S[S.length - 1], b = S[0]; p.ell(e[0], e[1], w1 / 2, w1 / 2, (x, y, u, v) => C[u + v < 0.3 ? 4 : u + v < 0.9 ? 3 : 2]); p.ell(b[0], b[1], w0 / 2, w0 / 2, () => C[3]); });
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
function artBeings(add) { return [() => artPeople(add), () => artLooks(add), () => artThings(add), () => artFauna(add), () => { artBirds(add); artFrost(add); }, () => { artTravel(add); artShips(add); artBootjes(add); }, () => { artEffects(add); artWinter(add); }]; }
