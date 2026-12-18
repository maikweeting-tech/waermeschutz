/* Prinzipskizzen für die i-Erklärungen und Live-Skizzen aus den Eingaben.
   Nur Schema, nicht maßstäblich, keine Tabellenwerte. */
'use strict';
const SK_W = 300, SK_H = 150;
// Jede Skizze bekommt eine eigene Marker-ID: Ein Marker in einem ausgeblendeten SVG würde sonst nicht gezeichnet.
let skNr = 0;
const skSvg = (inhalt, label, h = SK_H) => { const id = 'sk-pf' + (++skNr); return `<svg class="skizze" viewBox="0 0 ${SK_W} ${h}" role="img" aria-label="${label}">
  <defs><marker id="sk-pf" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="sk-pfspitze"/></marker></defs>${inhalt}</svg>`.replace(/#sk-pf\)/g, '#' + id + ')').replace('id="sk-pf"', `id="${id}"`); };
const skPfeil = (x1, y1, x2, y2, kl = 'sk-pfeil') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${kl}" marker-end="url(#sk-pf)"/>`;
const skMass = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="sk-mass" marker-start="url(#sk-pf)" marker-end="url(#sk-pf)"/>`;
const skT = (x, y, t, kl = '', anker = 'middle') => `<text x="${x}" y="${y}" class="sk-text ${kl}" text-anchor="${anker}">${t}</text>`;
const skDaemm = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="sk-daemm"/>`;
const skMauer = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="sk-mauer"/>`;

const SKIZZEN = {
  // Wärmestromrichtung: Wand (horizontal), Dach (aufwärts), Kellerdecke (abwärts)
  richtung: () => skSvg(
    skMauer(30, 35, 24, 80) + skPfeil(6, 75, 80, 75) + skT(42, 140, 'horizontal') + skT(42, 22, 'Wand') +
    `<rect x="115" y="70" width="80" height="14" class="sk-mauer"/>` + skPfeil(155, 118, 155, 36) + skT(155, 140, 'aufwärts') + skT(155, 22, 'Dach, Decke') +
    `<rect x="215" y="70" width="80" height="14" class="sk-mauer"/>` + skPfeil(255, 36, 255, 118) + skT(255, 140, 'abwärts') + skT(255, 22, 'Kellerdecke'),
    'Wärmestromrichtung horizontal, aufwärts, abwärts'),
  // Wärmeübergang innen und außen
  uebergang: () => skSvg(
    `<rect x="0" y="20" width="110" height="100" class="sk-innen"/><rect x="190" y="20" width="110" height="100" class="sk-aussen"/>` +
    skMauer(110, 20, 30, 100) + skDaemm(140, 20, 50, 100) +
    skT(55, 40, 'innen') + skT(245, 40, 'außen') + skT(85, 80, 'R_si', 'sk-fett') + skT(215, 80, 'R_se', 'sk-fett') +
    skPfeil(60, 100, 108, 100) + skPfeil(192, 100, 240, 100) + skT(150, 140, 'R_T = R_si + ΣR + R_se'),
    'Wärmeübergangswiderstände innen und außen'),
  // Luftspalte in der Dämmung
  luftspalt: () => skSvg(
    skMauer(40, 20, 40, 100) +
    [20, 52, 84].map(y => skDaemm(80, y, 60, 30)).join('') + [50, 82].map(y => `<rect x="80" y="${y}" width="60" height="2" class="sk-spalt"/>`).join('') +
    `<rect x="140" y="20" width="4" height="96" class="sk-spalt"/>` + skMauer(144, 20, 10, 100) +
    skPfeil(200, 60, 146, 52) + skT(205, 56, 'Spalt hinter', '', 'start') + skT(205, 70, 'der Dämmung', '', 'start') +
    skPfeil(200, 110, 128, 84) + skT(205, 114, 'Fuge zwischen', '', 'start') + skT(205, 128, 'Platten', '', 'start'),
    'Luftspalte und Fugen in der Dämmschicht'),
  // Befestigungselement durch die Dämmung, d0 und d1
  duebel: () => skSvg(
    skMauer(40, 35, 50, 90) + skDaemm(90, 35, 110, 90) +
    `<rect x="60" y="76" width="140" height="8" class="sk-stahl"/><rect x="196" y="66" width="6" height="28" class="sk-stahl"/>` +
    skMass(90, 134, 200, 134) + skT(145, 147, 'd₀ Dämmdicke') + skMass(90, 28, 200, 28) + skT(145, 18, 'd₁ Eindringtiefe in die Dämmung') +
    skT(65, 112, 'Wand') + skT(250, 84, 'Dübel / Anker', '', 'middle'),
    'Befestigungselement durchdringt die Dämmung'),
  // Umkehrdach
  umkehrdach: () => skSvg(
    `<rect x="20" y="30" width="260" height="10" class="sk-kies"/>` + skDaemm(20, 40, 260, 34) +
    `<rect x="20" y="74" width="260" height="4" class="sk-abdicht"/>` + skMauer(20, 78, 260, 34) +
    skT(150, 25, 'Kies / Auflast') + skT(150, 62, 'Dämmung (XPS) über der Abdichtung') + skT(150, 128, 'Abdichtung auf der Decke, Regenwasser läuft darunter') +
    skPfeil(30, 32, 30, 72, 'sk-wasser') + skPfeil(270, 32, 270, 72, 'sk-wasser'),
    'Umkehrdach mit Dämmung über der Abdichtung'),
  // Inhomogene Schicht (Prinzip)
  inhom: () => SKIZZEN.inhomLive(0.88, 0.12),
  inhomLive: (fa, fb) => {
    const ok = fa > 0 && fb > 0 && Math.abs(fa + fb - 1) < 0.005;
    const W = 260, x0 = 20, wB = ok ? Math.max(4, W / 2 * fb) : 20, wA = ok ? W / 2 - wB : W / 2 - 20;
    let g = '';
    for (let k = 0; k < 2; k++) { const x = x0 + k * W / 2; g += skDaemm(x, 40, wA, 60) + `<rect x="${x + wA}" y="40" width="${wB}" height="60" class="sk-holz"/>`; }
    g += skMass(x0, 118, x0 + W / 2, 118) + skT(x0 + W / 4, 134, 'Achsabstand = 1');
    g += skT(x0 + wA / 2, 30, 'A: f_a' + (ok ? ' = ' + fa.toFixed(2).replace('.', ',') : '')) + skT(x0 + wA + wB / 2, 112, 'B' + (ok ? ' ' + fb.toFixed(2).replace('.', ',') : ''), 'sk-klein');
    if (!ok) g += skT(150, 146, 'f_a + f_b muss 1 ergeben', 'sk-warn');
    return skSvg(g, 'Inhomogene Schicht mit Flächenanteilen');
  },
  // Himmelsrichtung des Fensters
  kompass: () => {
    const cx = 170, cy = 72, r = 50, R8 = ['N', 'NO', 'O', 'SO', 'S', 'SW', 'W', 'NW'];
    let g = `<circle cx="${cx}" cy="${cy}" r="${r}" class="sk-kreis"/>`;
    R8.forEach((t, i) => { const a = i * Math.PI / 4, x = cx + Math.sin(a) * (r + 12), y = cy - Math.cos(a) * (r + 12) + 4;
      g += `<line x1="${cx}" y1="${cy}" x2="${cx + Math.sin(a) * r}" y2="${cy - Math.cos(a) * r}" class="sk-duenn"/>` + skT(x, y, t, i % 2 ? 'sk-klein' : 'sk-fett'); });
    g += skPfeil(cx, cy, cx, cy + r - 6, 'sk-sonne') + skT(4, 130, 'Pfeil: Richtung, in die', '', 'start') + skT(4, 143, 'die Fensterfläche schaut', '', 'start');
    return skSvg(g, 'Himmelsrichtungen', 160);
  },
  // Fensterneigung gegen die Horizontale
  neigung: () => skSvg(
    `<line x1="20" y1="120" x2="280" y2="120" class="sk-duenn"/>` +
    `<line x1="60" y1="120" x2="60" y2="30" class="sk-glas"/>` + skT(60, 140, '90° senkrecht') +
    `<line x1="150" y1="120" x2="${150 + 80 * Math.cos(Math.PI / 4)}" y2="${120 - 80 * Math.sin(Math.PI / 4)}" class="sk-glas"/>` +
    `<path d="M180,120 A30,30 0 0 0 ${150 + 30 * Math.cos(Math.PI / 4)},${120 - 30 * Math.sin(Math.PI / 4)}" class="sk-duenn"/>` + skT(196, 112, 'α', 'sk-fett') + skT(170, 140, 'Dachfenster') +
    `<line x1="230" y1="118" x2="290" y2="118" class="sk-glas"/>` + skT(260, 140, '0° waagerecht'),
    'Neigung des Fensters gegen die Horizontale'),
  // Fenstermaß = lichtes Rohbaumaß (DIN 4108-2, Bild 2)
  rohbau: () => skSvg(
    skMauer(40, 15, 220, 25) + skMauer(40, 115, 220, 20) + skMauer(40, 40, 50, 75) + skMauer(210, 40, 50, 75) +
    `<rect x="94" y="44" width="112" height="67" class="sk-rahmen"/><rect x="102" y="52" width="96" height="51" class="sk-glasf"/>` +
    skMass(90, 30 + 0, 210, 30) + skT(150, 26, 'b (lichtes Rohbaumaß)') + skMass(275, 40, 275, 115) + skT(282, 80, 'h', 'sk-fett', 'start') +
    skT(150, 148, 'Maß von Rohbaukante zu Rohbaukante'),
    'Fenstermaß als lichtes Rohbaumaß'),
  // Bauliche Verschattung F_s
  verschattung: () => skSvg(
    skMauer(170, 20, 24, 110) + `<rect x="194" y="20" width="90" height="10" class="sk-mauer"/>` +
    `<rect x="170" y="60" width="24" height="50" class="sk-glasf"/>` +
    skPfeil(40, 10, 168, 70, 'sk-sonne') + skPfeil(40, 40, 168, 100, 'sk-sonne') +
    `<line x1="20" y1="20" x2="168" y2="58" class="sk-sonne-weg"/>` + skT(235, 46, 'Überstand') + skT(150, 145, 'Balkon, Dachüberstand, Laibung, Nachbarbau') +
    skT(12, 100, 'Sonne', 'sk-fett', 'start'),
    'Bauliche Verschattung durch Überstand'),
  // Raum für den Sommernachweis (Prinzip)
  grundriss: () => SKIZZEN.grundrissLive(6, 5, []),
  grundrissLive: (l, t, fenster, tAns) => {
    const ok = l > 0 && t > 0, Lm = ok ? l : 6, Tm = ok ? t : 5;
    const s = Math.min(150 / Lm, 105 / Tm), w = Lm * s, h = Tm * s, x0 = 60 + (150 - w) / 2, y0 = 22 + (105 - h) / 2;
    let g = `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" class="sk-raum"/>`;
    if (tAns > 0 && tAns < Tm) g += `<rect x="${x0}" y="${y0 + h - tAns * s}" width="${w}" height="${tAns * s}" class="sk-ag"/>` +
      skT(x0 + w / 2, y0 + h - tAns * s - 4, 't_ans = 3 · h', 'sk-klein');
    else g += `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" class="sk-ag"/>`;
    // Fenster nach Orientierung an die Wände legen (Süden unten, Norden oben)
    const seite = { N: 'o', NO: 'o', NW: 'o', S: 'u', SO: 'u', SW: 'u', O: 'r', W: 'l' }, belegt = { o: 0, u: 0, l: 0, r: 0 };
    const dach = [];
    (fenster || []).filter(f => f.b > 0 && f.h > 0 && f.anzahl > 0).forEach(f => {
      if (f.neigung <= 60) { dach.push(f); return; }
      const sd = seite[f.orient] || 'u', len = Math.min(f.b * f.anzahl * s, (sd === 'o' || sd === 'u' ? w : h) - 6);
      const pos = belegt[sd] + 4; belegt[sd] += len + 6;
      if (sd === 'u') g += `<rect x="${x0 + pos}" y="${y0 + h - 3}" width="${len}" height="6" class="sk-fenster"/>` + skT(x0 + pos + len / 2, y0 + h + 16, f.orient, 'sk-klein');
      if (sd === 'o') g += `<rect x="${x0 + pos}" y="${y0 - 3}" width="${len}" height="6" class="sk-fenster"/>` + skT(x0 + pos + len / 2, y0 - 7, f.orient, 'sk-klein');
      if (sd === 'l') g += `<rect x="${x0 - 3}" y="${y0 + pos}" width="6" height="${len}" class="sk-fenster"/>` + skT(x0 - 8, y0 + pos + len / 2 + 4, f.orient, 'sk-klein', 'end');
      if (sd === 'r') g += `<rect x="${x0 + w - 3}" y="${y0 + pos}" width="6" height="${len}" class="sk-fenster"/>` + skT(x0 + w + 8, y0 + pos + len / 2 + 4, f.orient, 'sk-klein', 'start');
    });
    dach.forEach((f, i) => { g += `<rect x="${x0 + w / 2 - 14 + i * 8}" y="${y0 + h / 2 - 10 + i * 8}" width="28" height="20" class="sk-dachf"/>`; });
    if (dach.length) g += skT(x0 + w / 2, y0 + h / 2 + 26 + dach.length * 8, 'Dachfenster', 'sk-klein');
    const f2 = v => v.toFixed(2).replace('.', ',');
    g += skT(x0 + w / 2, y0 + h / 2 + 4, ok ? `A_G = ${f2(Lm)} · ${f2(tAns > 0 ? Math.min(tAns, Tm) : Tm)}` : 'A_G = l · t', 'sk-fett');
    g += skMass(x0, y0 + h + 24, x0 + w, y0 + h + 24) + skT(x0 + w / 2, y0 + h + 37, ok ? `l = ${f2(Lm)} m` : 'l', 'sk-klein');
    g += skMass(x0 + w + 16, y0, x0 + w + 16, y0 + h) + skT(x0 + w + 22, y0 + h / 2 + 4, ok ? `t = ${f2(Tm)} m` : 't', 'sk-klein', 'start');
    g += skPfeil(30, 60, 30, 26) + skT(30, 20, 'N', 'sk-fett');
    return skSvg(g, 'Grundriss des kritischen Raums', 175);
  }
};
if (typeof module !== 'undefined') module.exports = { SKIZZEN };
