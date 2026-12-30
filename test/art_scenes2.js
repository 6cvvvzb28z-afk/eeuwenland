// extra scenes, added to art_scene.js
module.exports = ({ scenes, add, flush, ground, L, n2, season }) => {
  scenes.range = () => { const im = L.image(900, 560); ground(im, (x, y) => x > 600 ? 11 : y < 200 ? 16 : 15); const c0 = x => x > 600 ? 2 : 0; const pts = [];
    for (let y = 2; y < 17; y++) for (let x = 0; x < 28; x++) { const m = Math.abs((y - 7) + Math.sin(x * 0.5) * 2.2), h = n2(x, y); if (m < 1.2 && h < 0.34) pts.push([2, x, y]); else if (m < 3 && h < 0.3) pts.push([1, x, y]); else if (m < 5.5 && h < 0.17) pts.push([0, x, y]); }
    for (const [z, x, y] of pts) { const X = x * 32 + 16 + (n2(y, x) - 0.5) * 12, Y = y * 32 + (n2(x + 3, y) - 0.5) * 10, c = c0(X); add(`mount_${z}_${n2(x + 1, y + 2) * 3 | 0}_${c || (z === 2 && y < 9 ? 1 : 0)}`, X, Y); }
    for (let i = 0; i < 90; i++) { const x = n2(i, 3) * 900, y = 300 + n2(i, 4) * 250; if (x > 590) { if (i % 3 === 0) add(`tree_cactus_${i % 3}_0`, x, y); } else add(`tree_den_${i % 3}_${season}`, x, y); }
    flush(im); return im; };
};
