/* Prüfungen des Rechenkerns – Sollwerte von Hand gerechnet. Aufruf: node tests.js */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
for (const f of ['data.js', 'calc.js', 'begriffe.js', 'skizzen.js']) vm.runInThisContext(fs.readFileSync(path.join(__dirname, f), 'utf8'), { filename: f });

let ok = 0, fehler = 0;
function pruefe(name, ist, soll) {
  if (ist === soll) { ok++; return; }
  fehler++; console.log(`✗ ${name}\n    ist: ${ist}\n   soll: ${soll}`);
}
const st = name => BAUSTOFFE.flatMap(g => g.stoffe).find(s => s.name === name);
const schicht = (name, dCm) => ({ typ: 'baustoff', name, d: dCm, lambda: st(name).lambda, mu: st(name).mu });
const summeR = (sch, ri) => sch.reduce((a, s) => a + schichtR(s, ri), 0);

// ── Außenwand KS + WDVS: Gipsputz 1,5 / KS 1800 17,5 / EPS 035 14 / KZ-Putz 1 ──
const wand = [schicht('Gipsputz (1400)', 1.5), schicht('Kalksandstein (1800)', 17.5), schicht('EPS (Styropor) 035', 14), schicht('Kalk-/Kalkzementputz (1800)', 1)];
pruefe('R Gipsputz = 0,015/0,51', fmtR(schichtR(wand[0], 'horizontal')), '0,029');
pruefe('R EPS = 0,14/λ_B 0,036', fmtR(schichtR(wand[2], 'horizontal')), '3,889');
const Rw = summeR(wand, 'horizontal');
pruefe('ΣR Außenwand = 0,029 + 0,177 + 3,889 + 0,010', fmtR(Rw), '4,105');
const RTw = RSI_RSE.horizontal.rsi + Rw + RSI_RSE.horizontal.rse;
pruefe('R_T Außenwand = 0,13 + ΣR + 0,04', fmtR(RTw), '4,275');
pruefe('U Außenwand', fmtU(1 / RTw), '0,23');

// Temperaturverlauf
const tv = temperaturverlauf(wand.map(s => ({ ...s, R: schichtR(s, 'horizontal') })), 0.13, 0.04, RTw, 20, -5);
pruefe('q = 25 / 4,275', fmtQ(tv.q), '5,85');
pruefe('θ_si = 20 − q·0,13', fmtT(tv.punkte[1].theta), '19,2');
pruefe('Kontrolle: letzter Punkt = θ_e', Math.abs(tv.punkte[tv.punkte.length - 1].theta - (-5)) < 1e-9, true);
pruefe('Punkte: θ_i, θ_si, 4 Schichten, θ_e', tv.punkte.length, 7);
pruefe('Letzte Schicht ist θ_se', tv.punkte[5].stelle.includes('θ_se'), true);

// Mindestwärmeschutz und Schimmel
const minW = pruefeMin('aussenwand', 'normal', Rw, '2013-02');
pruefe('R_min Außenwand normal = 1,20', fmtR(minW.rmin), '1,200');
pruefe('Außenwand erfüllt R_min', minW.ok, true);
const schW = pruefeSchimmel(Rw);
pruefe('f_Rsi Außenwand = 1 − 0,25/4,395', fmtR(schW.fRsi), '0,943');
pruefe('θ_si (Norm) Außenwand', fmtT(schW.thetaSi), '18,6');

// Korrekturwerte
const dg = deltaUg(1, wand, RTw, 'horizontal', 3);
pruefe('ΔU_g Stufe 1 = 0,01·(3,889/4,275)²', fmtDU(dg.wert), '0,0083');
pruefe('ΔU_g Stufe 0 = 0', deltaUg(0, wand, RTw, 'horizontal', 3).wert, 0);
// Tafel 4.6a: ΔU_f = 0,8·50·4·(π/4·0,006²)/0,14 · (3,889/4,275)² = 0,03231 · 0,8275 = 0,0267
const df = deltaUf({ nf: 4, durchmesser: 6, lambdaF: 50, daemmNr: 3, volleDurchdringung: true }, wand, 'horizontal', RTw);
pruefe('ΔU_f nach Tafel 4.6a (volle Durchdringung)', fmtDU(df.wert), '0,0267');
const dfHalb = deltaUf({ nf: 4, durchmesser: 6, lambdaF: 50, daemmNr: 3, volleDurchdringung: false, d1: 7 }, wand, 'horizontal', RTw);
pruefe('ΔU_f: halbe Eindringtiefe → α = 0,4 → halber Wert', fmtDU(dfHalb.wert), fmtDU(df.wert / 2));

// Tafel 4.6b: ΔU_r für Umkehrdächer
pruefe('ΔU_r: Anteil 5 % → 0,05', deltaUrTafel(0.2, 4).wert, 0.05);
pruefe('ΔU_r: Anteil 30 % → 0,03', deltaUrTafel(1.2, 4).wert, 0.03);
pruefe('ΔU_r: Anteil 60 % → 0', deltaUrTafel(2.4, 4).wert, 0);
pruefe('Decke gegen Außenluft ↑: R_min wie Dach (Zeile 3.1)', BAUTEILE.find(b => b.id === 'decke_aussen_oben').rminKey, 'dach');
pruefe('Decke gegen Außenluft ↑: Referenz-U wie Dach', BAUTEILE.find(b => b.id === 'decke_aussen_oben').refKey, 'dach');
pruefe('Glaser-Verdunstung als prüfbedürftig gekennzeichnet', GLASER.verdGeprueft, '');

// ── Altbau Vollziegel: Kalkputz 1,5 / Vollziegel 1800 24 / Kalkzementputz 2 ──
// Hand: R = 0,015/1,0 + 0,24/0,81 + 0,02/1,0 = 0,3313; f_Rsi = 1 − 0,25/0,6213 = 0,5976; θ_si = −5 + 0,5976·25 = 9,94
const alt = [schicht('Kalk-/Kalkzementputz (1800)', 1.5), schicht('Vollziegel (1800)', 24), schicht('Kalk-/Kalkzementputz (1800)', 2)];
const Ra = summeR(alt, 'horizontal');
pruefe('ΣR Altbau', fmtR(Ra), '0,331');
pruefe('Altbau verfehlt R_min', pruefeMin('aussenwand', 'normal', Ra, '2013-02').ok, false);
const schA = pruefeSchimmel(Ra);
pruefe('f_Rsi Altbau', fmtR(schA.fRsi), '0,598');
pruefe('Altbau: Schimmelnachweis nicht erfüllt', schA.ok, false);
pruefe('θ_si (Norm) Altbau', fmtT(schA.thetaSi), '9,9');
// Schimmelpilzschwelle (Schneider 26, S. 4.24): φ_i,O = 1,25·50 = 62,5 % → θ_si,min = 12,6 °C
pruefe('Taupunkt-Näherung 20 °C / 62,5 % = 12,6 °C', fmtT(taupunkt(20, 62.5)), '12,6');
pruefe('Taupunkt-Näherung 20 °C / 50 % = 9,3 °C (Tafel 4.24)', fmtT(taupunkt(20, 50)), '9,3');
pruefe('Taupunkt-Näherung 10 °C / 80 % = 6,7 °C (Tafel 4.24)', fmtT(taupunkt(10, 80)), '6,7');
pruefe('Schimmelpilzschwelle θ_si,min', pruefeSchimmel(1).thetaMin, 12.6);
// Tafel 4.4a: gegen Erdreich R_se = 0 → R_T = 0,25 + 1 = 1,25 → θ_si = 20 − 25·0,25/1,25 = 15,0 °C
pruefe('Schimmel gegen Erdreich: R_se = 0', [pruefeSchimmel(1, 'erdreich').rse, fmtT(pruefeSchimmel(1, 'erdreich').thetaSi)].join(), '0,15,0');
pruefe('Schimmel Außenluft: R_se = 0,04', pruefeSchimmel(1, 'luft').rse, 0.04);
// θ_si = 12,6 °C ↔ R_T = 0,25·25/7,4 = 0,8446 → R = 0,5546 (= erf R); θ_si = 12,5 °C ↔ R = 0,5433
pruefe('erf R = 0,25·25/7,4 − 0,29', fmtR(pruefeSchimmel(1).erfR), '0,555');
pruefe('θ_si = 12,6 °C → erfüllt', pruefeSchimmel(0.25 * 25 / 7.4 - 0.29).ok, true);
pruefe('θ_si = 12,5 °C (f_Rsi = 0,70) → nicht erfüllt', pruefeSchimmel(0.25 * 25 / 7.5 - 0.29).ok, false);

// ── Luftschichten ──
pruefe('Luft 25 mm horizontal', fmtR(luftR(25, 'horizontal')), '0,180');
pruefe('Luft 12 mm horizontal (interpoliert)', fmtR(luftR(12, 'horizontal')), '0,158');
pruefe('Luft 75 mm abwärts (interpoliert)', fmtR(luftR(75, 'abwaerts')), '0,215');
pruefe('Luft über 300 mm = Endwert', fmtR(luftR(400, 'abwaerts')), '0,230');
pruefe('Luftschicht-Schicht 2,5 cm aufwärts', fmtR(schichtR({ typ: 'luft_ruhend', d: 2.5 }, 'aufwaerts')), '0,160');

// ── Steildach inhomogen: GKB 1,25 / Luft 2,5 / MW 035 20 + KVH 12 % / WF 045 6 ──
const dach = [schicht('Gipskartonplatte (900)', 1.25), { typ: 'luft_ruhend', name: 'Luft', d: 2.5 },
  schicht('Mineralwolle (MW) 035', 20), schicht('Holzfaserdämmplatte (WF) 045', 6)];
const ih = inhomogenRT(dach, 0.10, 0.04, 'aufwaerts', { schichtNr: 3, lambdaB: 0.13, fa: 0.88, fb: 0.12 });
pruefe('Inhomogen: R_j,eq = 1/(0,88/5,556 + 0,12/1,538)', fmtR(ih.RjEq), '4,230');
pruefe("Inhomogen: unterer Grenzwert R''_T", fmtR(ih.RTUnten), '5,857');
pruefe("Inhomogen: oberer Grenzwert R'_T", fmtU(ih.RTOben), '6,23');
pruefe('Inhomogen: Verhältnis ≤ 1,5', ih.gueltig, true);
pruefe('Inhomogen: U Steildach', fmtU(1 / ih.RT), '0,17');

// ── Glaser (DIN 4108-3) ──
pruefe('p_sat(20 °C) = 2337 Pa', Math.round(psat(20)), 2337);
pruefe('p_sat(−5 °C) = 401 Pa', Math.round(psat(-5)), 401);
pruefe('p_sat(0 °C) = 610,5 Pa', psat(0), 610.5);
pruefe('p_sat(12 °C) = 1402 Pa', Math.round(psat(12)), 1402);

const gW = glaser(wand, 'horizontal', false);
pruefe('KS + WDVS: S_d = 4·0,015 + 15·0,175 + 20·0,14 + 15·0,01', fmtR(gW.Sd), '5,635');
pruefe('KS + WDVS: kein Tauwasser', gW.tauwasser, false);
pruefe('KS + WDVS: Nachweis erfüllt', gW.ok, true);

// Steildach ohne Dampfbremse (Gefach): Hand: θ_c = −0,45 °C, p_c = 588 Pa,
// WF außen mit dem ungünstigeren μ = 5. θ_c = 20 − 25·6,016/7,332 = −0,51 °C, p_c = 585 Pa;
// s_d innen = 4·0,0125 + 0,025 + 0,2 = 0,275 m, außen 5·0,06 = 0,3 m
// m_c = 2,0e-10·7 776 000·[(1168,5−585,3)/0,275 − (585,3−320,9)/0,3] = 1,93 kg/m²
dach[1].mu = 1;
dach[3].mu = 5;
const gD = glaser(dach, 'aufwaerts', true);
pruefe('Steildach ohne DB: eine Tauwasserebene', gD.ebenen.length, 1);
pruefe('Steildach ohne DB: Ebene zwischen MW und WF (Grenzfläche 3)', gD.ebenen[0].k, 3);
pruefe('Steildach ohne DB: θ_c', gD.ebenen[0].theta.toFixed(2), '-0.51');
pruefe('Steildach ohne DB: p_c', Math.round(gD.ebenen[0].p), 585);
pruefe('Steildach ohne DB: m_c', fmtU(gD.mc), '1,93');
pruefe('Steildach ohne DB: m_c > 1,0 → nicht zulässig', gD.ok, false);
// Verdunstung nach Tafel 4.29b: Dach p_s = 2000 Pa, p_i = p_e = 1200 Pa
// M_ev = 2,0e-10·7 776 000·(800/0,275 + 800/0,3) = 8,67 kg/m²
pruefe('Steildach ohne DB: M_ev (Dach, p_s 2000 Pa)', fmtU(gD.mev), '8,67');
pruefe('Steildach ohne DB: M_ev ≥ M_c', gD.okEv, true);

// μ-Wahl nach Tafel 4.29a: GKB innen 4/10 → 4, WF außen 3/5 → 5 → gleiches Ergebnis wie oben
const dachBereich = dach.map(s => s.name === 'Gipskartonplatte (900)' ? { ...s, mu: 4, muMin: 4, muMax: 10 }
  : s.name === 'Holzfaserdämmplatte (WF) 045' ? { ...s, mu: 3, muMin: 3, muMax: 5 } : s);
const gU = glaserUnguenstig(dachBereich, 'aufwaerts', true);
pruefe('Tafel 4.29a: μ vor Taupunkt min, dahinter max', gU.mus.join(), '4,1,1,5');
pruefe('Tafel 4.29a: M_c wie von Hand', fmtU(gU.mc), '1,93');
const nurMin = glaser(dachBereich.map(s => ({ ...s, mu: s.muMin ?? s.mu })), 'aufwaerts', true);
const nurMax = glaser(dachBereich.map(s => ({ ...s, mu: s.muMax ?? s.mu })), 'aufwaerts', true);
pruefe('Tafel 4.29a: M_c ≥ alle min und ≥ alle max', gU.mc >= nurMin.mc && gU.mc >= nurMax.mc, true);
pruefe('Massenbilanz: m_c = Summe der Ebenen', Math.abs(gD.mc - gD.ebenen.reduce((a, e) => a + e.mc, 0)) < 1e-12, true);

const mitDB = [dach[0], dach[1], schicht('PE-Folie 0,15 mm (s_d = 50 m)', 0.015), dach[2], dach[3]];
const gDB = glaser(mitDB, 'aufwaerts', true);
pruefe('PE-Folie 0,15 mm: s_d = 50 m (Tafel 4.33)', fmtR(gDB.sd[2]), '50,000');
pruefe('PE-Folie ohne λ: R = 0', schichtR(mitDB[2], 'aufwaerts'), 0);
pruefe('Steildach mit PE-Dampfbremse: kein Tauwasser', gDB.tauwasser, false);

// Innendämmung ohne Dampfbremse: Tauwasser hinter der Mineralwolle, Verdunstung reicht nicht
const innen = [schicht('Gipskartonplatte (900)', 1.25), schicht('Mineralwolle (MW) 035', 6), schicht('Vollziegel (1800)', 24), schicht('Kalk-/Kalkzementputz (1800)', 2)];
const gI = glaser(innen, 'horizontal', false);
pruefe('Innendämmung: Tauwasser zwischen MW und Ziegel', gI.ebenen.map(e => e.k).join(), '2');
pruefe('Innendämmung: nicht zulässig', gI.ok, false);
pruefe('Innendämmung: m_ev < m_c', gI.okEv, false);
// Wand p_s = 1700 Pa: M_ev = 2,0e-10·7 776 000·(500/0,11 + 500/1,5) = 7,59 kg/m²
pruefe('Innendämmung: M_ev (Wand, p_s 1700 Pa)', fmtU(gI.mev), '7,59');

// ── PFLICHT-TESTFALL: Beispiel nach DIN 4108-3, Schneider 26, S. 4.31 ──
// OSB 19 mm (μ 30/50) / Dampfbremse s_d 2,00 m / MW 040 160 mm (λ 0,040) / OSB 19 mm
// Buch: R_T = 4,582; θ 18,6 | 17,8 | 17,8 | −4,0 | −4,8; p_sat 2147 | 2042 | 2042 | 437 | 409;
// s_T = 3,68 m; M_c = 0,226 kg/m²; M_ev = 1,1 kg/m²; zul. M_c = 0,03·0,019·650 = 0,37 kg/m²
const osb = () => ({ typ: 'baustoff', name: 'OSB-Platte (650)', d: 1.9, lambda: 0.13, mu: 30, muMin: 30, muMax: 50, rho: 650, holz: 0.03 });
const bsp = [osb(), { typ: 'baustoff', name: 'Dampfbremse', d: 0.005, lambda: NaN, mu: 40000 },
  { typ: 'baustoff', name: 'MW 040', d: 16, lambda: 0.040, mu: 1 }, osb()];
const gB = glaserUnguenstig(bsp, 'horizontal', false);
pruefe('S. 4.31: μ automatisch innen 30, außen 50 (Tafel 4.29a)', [gB.mus[0], gB.mus[3]].join(), '30,50');
pruefe('S. 4.31: R_T = 4,582', fmtR(gB.RT), '4,582');
pruefe('S. 4.31: Temperaturen', gB.theta.map(fmtT).join(' | '), '18,6 | 17,8 | 17,8 | -4,0 | -4,8');
pruefe('S. 4.31: p_sat (±2 Pa)', gB.ps.map((p, i) => Math.abs(p - [2147, 2042, 2042, 437, 409][i]) <= 2).every(Boolean), true);
pruefe('S. 4.31: s_T = 3,68 m', fmtR(gB.Sd), '3,680');
pruefe('S. 4.31: eine Tauwasserebene zwischen MW und OSB außen', gB.ebenen.map(e => e.k).join(), '3');
pruefe('S. 4.31: M_c = 0,226 → 0,23 kg/m²', fmtU(gB.mc), '0,23');
pruefe('S. 4.31: M_ev = 1,1 kg/m²', fmtU(gB.mev), '1,10');
pruefe('S. 4.31: zul. M_c = 0,03·0,019·650 = 0,37 kg/m²', fmtU(gB.mcGrenze), '0,37');
pruefe('S. 4.31: Nachweis erfüllt', gB.ok, true);

// ── Tafel 4.30 Fall 3 (zwei Tauwasserebenen) ──
// s_d: Putz 0,15 | MW 0,08 | Beton 5,0 | MW 0,08 | Folie 100 → Ebenen bei 0,23 m und 5,31 m
// g_ev1 = 2e-10·500/0,23 = 4,348e-7; g_ev2 = 2e-10·500/100 = 1e-9; t_ev1 = M_c1/g_ev1 < t_ev2
// M_ev = M_c1 + g_ev2·t_ev1 + (2e-10·500/5,31 + g_ev2)·(t_ev − t_ev1) = 0,972 + 0,002 + 0,110 = 1,08
const L3 = (name, d, lambda, mu) => ({ typ: 'baustoff', name, d, lambda, mu });
const g3 = glaser([L3('Putz', 1.5, 0.7, 10), L3('MW', 8, 0.036, 1), L3('Beton', 5, 2.3, 100), L3('MW', 8, 0.036, 1), L3('Folie', 0.02, NaN, 500000)], 'horizontal', false);
pruefe('Fall 3: zwei Ebenen', g3.ebenen.map(e => e.k).join(), '2,4');
pruefe('Fall 3: Ebene 1 trocknet zuerst', g3.verd.variante, 't1');
pruefe('Fall 3: M_ev', fmtU(g3.mev), '1,08');

// ── Grenzwert 0,5 kg/m² an kapillar nicht wasseraufnahmefähiger Schicht (DIN 4108-3) ──
// Innenschicht 1,5 cm λ 0,7 μ 80 (s_d 1,20) | MW 12 cm λ 0,04 μ 1 (s_d 0,12) | Außenschicht 2 cm λ 0,2 μ 50 (s_d 1,00)
// R_T = 0,25 + 0,0214 + 3,000 + 0,100 + 0,04 = 3,411 m²K/W
// θ (MW/außen) = 20 − 25 · (0,25 + 0,0214 + 3,000) / 3,411 = −3,97 °C → p_sat = 610,5·e^(21,875·(−3,97)/261,53) = 438 Pa
// p_i = 0,5 · 2337 = 1168 Pa, p_e = 0,8 · 401 = 321 Pa; eine Ebene bei Σs_d = 1,32 m
// g_i = 2e-10 · (1168 − 438) / 1,32 = 1,107e-7; g_e = 2e-10 · (438 − 321) / 1,00 = 2,34e-8 kg/(m²s)
// M_c = (1,107e-7 − 2,34e-8) · 7,776e6 s = 0,861 − 0,182 = 0,68 kg/m²  (0,5 < 0,68 ≤ 1,0)
// M_ev = 2e-10 · (500/1,32 + 500/1,00) · 7,776e6 = 1,37 kg/m² ≥ M_c
const nkWand = nkMw => [L3('Innenschicht', 1.5, 0.7, 80), { ...L3('MW', 12, 0.04, 1), nk: nkMw }, L3('Außenschicht', 2, 0.2, 50)];
const gK0 = glaser(nkWand(false), 'horizontal', false), gK1 = glaser(nkWand(true), 'horizontal', false);
pruefe('n. k.: R_T', fmtR(gK0.RT), '3,411');
pruefe('n. k.: θ an Tauwasserebene', fmtT(gK0.ebenen[0].theta), '-4,0');
pruefe('n. k.: p_sat an Tauwasserebene', Math.round(gK0.ps[2]), 438);
pruefe('n. k.: eine Ebene, M_c = 0,68', `${gK0.ebenen.length}|${fmtU(gK0.mc)}`, '1|0,68');
pruefe('n. k.: M_ev = 1,37', fmtU(gK0.mev), '1,37');
pruefe('n. k.: ohne Haken zul. M_c = 1,0 → erfüllt', `${gK0.mcGrenze}|${gK0.ok}`, '1|true');
pruefe('n. k.: MW mit Haken zul. M_c = 0,5 → NICHT erfüllt', `${gK1.mcGrenze}|${gK1.okMc}|${gK1.ok}|${gK1.nk.map(h => h.nr).join()}`, '0.5|false|false|2');
const gK2 = glaser([{ ...L3('Innenschicht', 1.5, 0.7, 80), nk: true }, L3('MW', 12, 0.04, 1), L3('Außenschicht', 2, 0.2, 50)], 'horizontal', false);
pruefe('n. k.: Haken an nicht angrenzender Schicht wirkt nicht', `${gK2.mcGrenze}|${gK2.ok}`, '1|true');
pruefe('n. k.: Vorbelegung MW / PE-Folie / KS', [st('Mineralwolle (MW) 035').nk, st('PE-Folie 0,15 mm (s_d = 50 m)').nk, !!st('Kalksandstein (1800)').nk].join(), 'true,true,false');

// ── GModG (§ 36 / Anlage 7, Anlage 1) ──
pruefe('GModG: KS + WDVS U = 0,23 ≤ 0,24 (Nr. 1b)', pruefeGModG('bestand', 'aussenwand', '1b', 'normal', 1 / RTw).ok, true);
pruefe('GModG: Vorauswahl Außenwand ist Nr. 1b', pruefeGModG('bestand', 'aussenwand', '', 'normal', 0.3).zeile.id, '1b');
pruefe('GModG: Altbau U = 1,99 > 0,24', pruefeGModG('bestand', 'aussenwand', '1a', 'normal', 1.99).ok, false);
pruefe('GModG: Flachdach Nr. 5c U_max = 0,20', pruefeGModG('bestand', 'flachdach', '5c', 'normal', 0.2).umax, 0.20);
pruefe('GModG: Grenzfall 0,2449 → gerundet 0,24 ≤ 0,24', pruefeGModG('bestand', 'aussenwand', '1b', 'normal', 0.2449).ok, true);
// § 19 / Anlage 3 (Nichtwohngebäude): Ū_max 0,28 (≥ 19 °C) bzw. 0,50 (12 bis < 19 °C), Erdreich mit Faktor 0,5
const nwgWand = pruefeGModG('nwg', 'aussenwand', '', 'normal', 0.183, 1);
pruefe('NWG: Außenwand U 0,18 ≤ Ū_max 0,28', `${nwgWand.Uw}|${nwgWand.umax}|${nwgWand.ok}`, '0.18|0.28|true');
const nwgBp = pruefeGModG('nwg', 'kellerdecke', '', 'normal', 0.3245, 0.5);
pruefe('NWG: Bodenplatte U 0,32 · 0,5 = 0,16 ≤ 0,28', `${nwgBp.Uw}|${nwgBp.ok}|${nwgBp.nr}`, '0.16|true|1');
pruefe('NWG: Bodenplatte gegen Außenluft U 0,32 > 0,28', pruefeGModG('nwg', 'kellerdecke', '', 'normal', 0.3245, 1).ok, false);
pruefe('NWG: Zone 12–19 °C Ū_max 0,50', pruefeGModG('nwg', 'aussenwand', '', 'niedrig', 0.45, 1).umax, 0.5);
pruefe('NWG: Grenzfall 0,284 → gerundet 0,28 ≤ 0,28', pruefeGModG('nwg', 'aussenwand', '', 'normal', 0.284, 1).ok, true);
pruefe('NWG: unbekannter Faktor zählt voll (1,0)', pruefeGModG('nwg', 'aussenwand', '', 'normal', 0.3, undefined).faktor, 1);
pruefe('GModG: 0,2451 → gerundet 0,25 > 0,24', pruefeGModG('bestand', 'aussenwand', '1b', 'normal', 0.2451).ok, false);
pruefe('GModG: Zone 12–19 °C Außenwand U_max = 0,35', pruefeGModG('bestand', 'aussenwand', '1b', 'niedrig', 0.3).umax, 0.35);
pruefe('GModG: Kellerdecke Zone 12–19 °C → keine Anforderung', pruefeGModG('bestand', 'kellerdecke', '6b', 'niedrig', 2).keineAnforderung, true);
pruefe('GModG: Kellerdecke Nr. 6c (Fußbodenaufbau warm) U_max = 0,50', pruefeGModG('bestand', 'kellerdecke', '6c', 'normal', 0.4).umax, 0.50);
pruefe('GModG: fremde Zeile wird durch Vorauswahl ersetzt', pruefeGModG('bestand', 'steildach', '1a', 'normal', 0.2).zeile.id, '5b');
pruefe('GModG Neubau: Referenz Außenwand 0,28', pruefeGModG('neubau', 'aussenwand', '', 'normal', 0.23).umax, 0.28);
pruefe('GModG Neubau: Referenz Dach 0,20, U 0,16 besser', pruefeGModG('neubau', 'steildach', '', 'normal', 0.16).ok, true);
pruefe('GModG: keine Prüfung → null', pruefeGModG('keine', 'aussenwand', '', 'normal', 0.2), null);
pruefe('Jedes Bauteil hat gültige Anlage-7-Zeilen und Referenz',
  BAUTEILE.every(b => b.anl7.length && b.anl7.every(id => GMODG.anl7.some(z => z.id === id)) && GMODG.ref[b.refKey]), true);

// ── Daten ──
const namen = BAUSTOFFE.flatMap(g => g.stoffe.map(s => s.name));
pruefe('Baustoffnamen eindeutig', new Set(namen).size, namen.length);
pruefe('Alle λ > 0 (oder Folie mit s_d)', BAUSTOFFE.every(g => g.stoffe.every(s => s.lambda > 0 || (s.lambda === null && (s.sd > 0 || s.mu > 0)))), true);
pruefe('Alle μ > 0, μ ≤ μ_max (außer Herstellerangabe)', BAUSTOFFE.every(g => g.stoffe.every(s => s.herst ? s.mu === undefined : s.mu > 0 && (!s.muMax || s.mu <= s.muMax))), true);
pruefe('Taf. 4.33 Nr. 6.5: Bitumenbahn mit Einlage λ 0,17, μ 20 000', [st('Bitumenbahn mit Einlage (DIN EN 13707)').lambda, st('Bitumenbahn mit Einlage (DIN EN 13707)').mu].join(), '0.17,20000');
pruefe('Taf. 4.33: Wurzelschutz PE 0,50/100 000, PVC-P 0,14/100 000, EPDM 0,25/6000',
  ['Wurzelschutzbahn PE (hohe Rohdichte)', 'Wurzelschutzbahn PVC-P (weich)', 'Wurzelschutzbahn EPDM'].map(n => st(n).lambda + '/' + st(n).mu).join(' '),
  '0.5/100000 0.14/100000 0.25/6000');
pruefe('Taf. 4.33: Linoleum 0,17 / μ 800, PVC 0,25 / 10 000, Fliesen 1,3 dicht',
  [st('Linoleum (1200)').lambda + '/' + st('Linoleum (1200)').mu, st('Kunststoffbelag, z.B. PVC (1700)').lambda + '/' + st('Kunststoffbelag, z.B. PVC (1700)').mu,
   st('Fliesen, Keramik/Feinsteinzeug (2300)').lambda + '/' + st('Fliesen, Keramik/Feinsteinzeug (2300)').dicht].join(' '), '0.17/800 0.25/10000 1.3/true');
pruefe('Taf. 4.43: Trittschall EPS-T 045 → λ_B 0,046', st('Trittschalldämmung EPS-T 045').lambda, 0.046);
pruefe('Taf. 4.33 Nr. 7.7: Erdreich Sand/Kies λ 2,0, μ 50', [st('Erdreich naturfeucht: Sand und Kies').lambda, st('Erdreich naturfeucht: Sand und Kies').mu].join(), '2,50');
// Stichproben gegen Schneider 26, Tafel 4.33
pruefe('Taf. 4.33: Kalksandstein 1800 λ 0,99, μ 15/25', [st('Kalksandstein (1800)').lambda, st('Kalksandstein (1800)').mu, st('Kalksandstein (1800)').muMax].join(), '0.99,15,25');
pruefe('Taf. 4.33: Stahlbeton 1 % Stahl λ 2,3, μ 80/130', [st('Stahlbeton (2300, 1 % Stahl)').lambda, st('Stahlbeton (2300, 1 % Stahl)').mu, st('Stahlbeton (2300, 1 % Stahl)').muMax].join(), '2.3,80,130');
pruefe('Taf. 4.33: Gipskartonplatte 900 λ 0,25, μ 4/10', [st('Gipskartonplatte (900)').lambda, st('Gipskartonplatte (900)').mu, st('Gipskartonplatte (900)').muMax].join(), '0.25,4,10');
pruefe('Taf. 4.33: Porenbeton-Planstein 350 λ 0,11', st('Porenbeton-Planstein PP (350)').lambda, 0.11);
pruefe('Taf. 4.43: MW 035 → λ_B 0,036, μ 1', [st('Mineralwolle (MW) 035').lambda, st('Mineralwolle (MW) 035').mu].join(), '0.036,1');
pruefe('Taf. 4.43: WF 045 → λ_B 0,047, μ 3/5', [st('Holzfaserdämmplatte (WF) 045').lambda, st('Holzfaserdämmplatte (WF) 045').mu, st('Holzfaserdämmplatte (WF) 045').muMax].join(), '0.047,3,5');
pruefe('Taf. 4.43: XPS 035 → λ_B 0,036, μ 80/250', [st('XPS 035').lambda, st('XPS 035').mu, st('XPS 035').muMax].join(), '0.036,80,250');
pruefe('Dämmstoffe mit λ_D: λ_B > λ_D', BAUSTOFFE.flatMap(g => g.stoffe).filter(s => s.lambdaD).every(s => s.lambda > s.lambdaD), true);
pruefe('Taf. 4.33: Aluminiumfolie s_d = 1500 m', Math.round(st('Aluminiumfolie 0,05 mm (s_d = 1500 m)').mu * 0.005 / 100), 1500);
pruefe('Anlage 7: Fußnote 1 gilt für Nr. 1a, 1b, 5a–5c, 6a–6e', GMODG.anl7.every(z => z.fn.includes(1)), true);
pruefe('Beispiele nutzen nur vorhandene Baustoffe',
  BEISPIELE.every(b => b.s.every(([typ, stoff]) => typ === 'luft_ruhend' || stoff === '' || namen.includes(stoff))), true);
pruefe('Beispiele nutzen nur vorhandene Bauteile', BEISPIELE.every(b => BAUTEILE.some(x => x.id === b.f.bauteil)), true);

// ── Übergabe an die Heizlast-App ──
const hb = heizlastBauteil({ U: 0.23456, bauteilId: 'aussenwand', RT: 4.275, dU: 0,
  sR: [{ typ: 'baustoff', name: 'KS', d: 17.5, lambda: 0.99, R: 0.1768, quelle: 'Schneider 26, Taf. 4.33' }] }, 'AW Test', 'Außenwand', '2026-11-17T10:20:30.000Z');
pruefe('Übergabe: U auf 3 Stellen', hb.U, 0.235);
pruefe('Übergabe: Quelle nennt Bauteilnamen und Datum', hb.quelle.includes('„AW Test“') && hb.quelle.includes('17.11.2026'), true);
pruefe('Übergabe: Pflichtfelder vorhanden', ['id', 'name', 'art', 'U', 'quelle'].every(k => k in hb), true);
const l2 = bauteilListeErgaenzen(bauteilListeErgaenzen([], hb), { ...hb, U: 0.3 });
pruefe('Übergabe: gleicher Name ersetzt', l2.length + '|' + l2[0].U, '1|0.3');
pruefe('Übergabe: belegte Schicht nicht als ungeprüft gemeldet', hb.ungeprueft.length, 0);
const hb2 = heizlastBauteil({ U: 0.3, bauteilId: 'aussenwand', RT: 3, dU: 0, sR: [
  { typ: 'baustoff', name: 'KS', quelle: 'Schneider 26, Taf. 4.33', R: 0.1 },
  { typ: 'baustoff', name: 'Zellulose', quelle: 'ungeprüft', R: 1 },
  { typ: 'baustoff', name: 'Eigenbau', quelle: '', R: 1 },
  { typ: 'luft_ruhend', name: '', quelle: '', R: 0.18 }] }, 'X', 'Außenwand', '2026-11-17T10:20:30.000Z');
pruefe('Übergabe: ungeprüfte Schichten gemeldet', hb2.ungeprueft.join('|'), 'Zellulose|Eigenbau|Luftschicht (R aus Tabelle, ungeprüft)');
// Nachweise in der Übergabe
const hb3 = heizlastBauteil({ U: 0.2, bauteilId: 'aussenwand', RT: 5, dU: 0, ti: 20, te: -5, raum: 'normal', richtung: 'horizontal',
  minErg: { rmin: 1.2, Rvorh: 4.83, eta: 0.248, ok: true, zeile: '1', text: 'Außenwände', din: '2013-02' },
  gmodg: { fall: 'neubau', Ur: 0.2, umax: 0.28, ok: true, text: 'Außenwand' },
  schimmel: { thetaSi: 19.17, thetaMin: 12.6, fRsi: 0.967, ok: true },
  feuchte: { tauwasser: false, mc: 0, mev: 0, mcGrenze: 1, okMc: true, okEv: true, ok: true, ebenen: [] },
  sR: [{ typ: 'baustoff', name: 'KS', d: 17.5, lambda: 0.99, R: 0.177, quelle: 'Schneider' }] }, 'AW N', 'Außenwand', '2026-11-22T10:00:00.000Z');
pruefe('Übergabe: Nachweise enthalten', [hb3.nachweis.min.ok, hb3.nachweis.min.Rvorh, hb3.nachweis.gmodg.umax, hb3.nachweis.schimmel.thetaSi, hb3.nachweis.glaser.tauwasser].join('|'), 'true|4.83|0.28|19.17|false');
// Außenseite → R_se
pruefe('R_se Außenluft (abwärts) 0,04', uebergang('abwaerts', 'luft').rse, 0.04);
pruefe('R_se Erdreich 0', uebergang('abwaerts', 'erdreich').rse, 0);
pruefe('R_se Innenraum/Keller = R_si (abwärts 0,17)', uebergang('abwaerts', 'innen').rse, 0.17);
pruefe('R_si bleibt je Richtung', [uebergang('horizontal', 'erdreich').rsi, uebergang('aufwaerts', 'innen').rsi].join(), '0.13,0.1');
pruefe('Kellerdecke-Beispiele haben eine Außenseite', BEISPIELE.filter(b => b.f.bauteil === 'kellerdecke').every(b => AUSSENSEITE[b.f.aussenseite]), true);
// Fenster ohne Schichten
const fb = fensterBauteil('Fenster 3-fach', 'Fenster', 0.9, 'Herstellerdatenblatt X', '2026-11-22T10:00:00.000Z');
pruefe('Fenster: U_w, Art und Quelle übernommen', [fb.U, fb.art, fb.quelle, fb.schichten.length, fb.ungeprueft.length].join('|'), '0.9|Fenster|Herstellerdatenblatt X|0|0');
pruefe('Fenster: Auswahl U_w 0,6 bis 1,5 in 0,1-Schritten', FENSTER_UW.join(';'), '0.6;0.7;0.8;0.9;1;1.1;1.2;1.3;1.4;1.5');
pruefe('Vorlagen vorhanden (7)', BEISPIELE.filter(b => b.gruppe === 'Vorlagen').length, 7);

// ── Sommerlicher Wärmeschutz DIN 4108-2:2013-02, 8.3 – Sollwerte von Hand (Begleitskript Kap. 7, 8, 10) ──
const fen = (orient, neigung, b, h, fc, extra) => ({ orient, neigung, b, h, anzahl: 1, g: 0.50, verglasung: 'dreifach', fc, ...extra });
const raumBsp = { nutzung: 'wg', region: 'C', bauart: 'mittel', nacht: 'erhoeht', passiv: false, l: 6.00, t: 5.00, h: 2.60,
  fenster: [fen('S', 90, 3.20, 2.50, 'raffstore_45'), fen('W', 90, 1.25, 2.40, 'raffstore_45')] };
const sb = sommerNachweis(raumBsp);
pruefe('Sommer: t ≤ 3·h = 7,80 → keine Begrenzung', sb.tBegrenzt, false);
pruefe('Sommer: A_G = 6,00 · 5,00', fmtS(sb.AG), '30,0000');
pruefe('Sommer: ΣA_w = 8,00 + 3,00', fmtS(sb.Aw), '11,0000');
pruefe('Sommer: f_WG = 11/30', fmtS(sb.fWG), '0,3667');
pruefe('Sommer: Grenzwert Tab. 6 senkrecht S/W = 10 %', sb.grenz6, 0.10);
pruefe('Sommer: Verzicht a) nicht möglich', sb.verzichtA, false);
pruefe('Sommer: Ausnahme b) nicht anwendbar (36,7 % > 35 %)', sb.ausnB, false);
pruefe('Sommer: F_c Raffstore 45°, dreifach = 0,25', sb.fenster[0].Fc, 0.25);
pruefe('Sommer: S_vorh = 11 · 0,50 · 0,25 / 30', fmtS(sb.sVorh), '0,0458');
pruefe('Sommer: S1 WG, C, mittel, erhöht = 0,092', sb.s[0], 0.092);
pruefe('Sommer: S2 = 0,060 − 0,231 · 0,3667', fmtS(sb.s[1]), '-0,0247');
pruefe('Sommer: S3…S6 = 0', sb.s.slice(2).every(x => x === 0), true);
pruefe('Sommer: S_zul = 0,092 − 0,0247', fmtS(sb.sZul), '0,0673');
pruefe('Sommer: Nachweis erfüllt', sb.ok, true);
pruefe('Sommer: Ausnutzung 68,1 %', (sb.ausnutzung * 100).toFixed(1), '68.1');
pruefe('Sommer: F_c,erf = 0,0673 · 30 / 5,50', fmtS(sb.fcErf), '0,3671');
const vb = sommerVarianten(raumBsp, ['ohne', 'innen_hell', 'raffstore_45']);
pruefe('Sommer: Varianten S_vorh 0,1833 / 0,1467 / 0,0458', vb.map(v => fmtS(v.sVorh)).join(' / '), '0,1833 / 0,1467 / 0,0458');
pruefe('Sommer: Varianten S_zul unverändert', vb.every(v => fmtS(v.sZul) === '0,0673'), true);
pruefe('Sommer: Varianten Ergebnis', vb.map(v => v.ok).join(','), 'false,false,true');
const szulVon = (region, bauart) => fmtS(sommerNachweis({ ...raumBsp, region, bauart }).sZul);
pruefe('Sommer: Parameterstudie A leicht / B mittel / C schwer', [szulVon('A', 'leicht'), szulVon('B', 'mittel'), szulVon('C', 'schwer')].join(' / '), '0,0733 / 0,0783 / 0,0763');
pruefe('Sommer: Parameterstudie A schwer = 0,1003, C leicht = 0,0533', szulVon('A', 'schwer') + ' ' + szulVon('C', 'leicht'), '0,1003 0,0533');
// Übungsaufgabe Dachgeschoss (Kap. 10): 2 Dachfenster S 40° innen hell, Giebelfenster N ohne
const raumUeb = { nutzung: 'wg', region: 'C', bauart: 'leicht', nacht: 'erhoeht', passiv: false, l: 4.00, t: 4.00, h: 2.50,
  fenster: [fen('S', 40, 1.00, 1.20, 'innen_hell', { anzahl: 2 }), fen('N', 90, 1.00, 1.20, 'ohne')] };
const su = sommerNachweis(raumUeb);
pruefe('Übung: f_WG = 3,60 / 16,00', fmtS(su.fWG), '0,2250');
pruefe('Übung: Grenzwert Tab. 6 geneigt = 7 %', su.grenz6, 0.07);
pruefe('Übung: S_vorh = (0,960 + 0,600)/16', fmtS(su.sVorh), '0,0975');
pruefe('Übung: S2 = 0,060 − 0,231 · 0,225', fmtS(su.s[1]), '0,0080');
pruefe('Übung: S4 = −0,035 · 2,40/3,60', fmtS(su.s[3]), '-0,0233');
pruefe('Übung: S5 = 0,10 · 1,20/3,60', fmtS(su.s[4]), '0,0333');
pruefe('Übung: S_zul = 0,078 + 0,0080 − 0,0233 + 0,0333', fmtS(su.sZul), '0,0960');
pruefe('Übung: nicht erfüllt', su.ok, false);
const suM = sommerNachweis({ ...raumUeb, fenster: [fen('S', 40, 1.00, 1.20, 'markise_par', { anzahl: 2 }), raumUeb.fenster[1]] });
pruefe('Übung Maßnahme: S_vorh = 0,900/16 = 0,05625', Math.abs(suM.sVorh - 0.05625) < 1e-12, true);
pruefe('Übung Maßnahme: Ausnahme b) greift (Nordfenster nicht betroffen)', [suM.ausnB, suM.nachweisNoetig].join(','), 'true,false');
// Abgleich mit den Formeln der Excel-Mappe (Blatt „Berechnung“ mit seinen aktuellen Eingaben): NWG, B, schwer, ohne Nachtlüftung
const sx = sommerNachweis({ nutzung: 'nwg', region: 'B', bauart: 'schwer', nacht: 'ohne', passiv: false, l: 4.50, t: 6.27, h: 2.60,
  fenster: [{ orient: 'S', neigung: 90, b: 6.27, h: 2.60, anzahl: 1, g: 0.58, verglasung: 'dreifach', fc: 'ohne' }] });
pruefe('Excel-Abgleich: A_G 28,215 / S_vorh 0,3351 / S2 −0,0364 / S_zul −0,0184', [sx.AG.toFixed(3), fmtS(sx.sVorh), fmtS(sx.s[1]), fmtS(sx.sZul)].join(' / '), '28.215 / 0,3351 / -0,0364 / -0,0184');
pruefe('Excel-Abgleich: S_zul ≤ 0 wird gemeldet, F_c,erf entfällt', [sx.sZulNichtPositiv, isNaN(sx.fcErf)].join(','), 'true,true');
// Sonderfälle
const st1 = sommerNachweis({ ...raumBsp, l: 4.00, t: 9.00, h: 2.50 });
pruefe('Sommer: tiefer Raum t_ans = 3 · 2,50 = 7,50', [st1.tBegrenzt, fmtS(st1.tAns), fmtS(st1.AG)].join(' '), 'true 7,5000 30,0000');
const sg = sommerNachweis({ ...raumBsp, fenster: [fen('S', 90, 2.00, 2.00, 'raffstore_45', { g: 0.35, verglasung: 'zweifach' })] });
pruefe('Sommer: g ≤ 0,40 → Spalte Sonnenschutzglas, Raffstore F_c 0,30 (Tafel 10.11), S3 = 0,03', [sg.fenster[0].Fc, fmtS(sg.s[2])].join(' '), '0.3 0,0300');
pruefe('Tafel 10.11: Raffstore 45° bei g > 0,40 zweifach = 0,25', fcWert('raffstore_45', 0.60, 'zweifach'), 0.25);
pruefe('Tafel 10.11: innen dunkel – Schutzglas 0,90 / dreifach 0,90 / zweifach 0,85', [fcWert('innen_dunkel', 0.35, 'zweifach'), fcWert('innen_dunkel', 0.5, 'dreifach'), fcWert('innen_dunkel', 0.6, 'zweifach')].join('/'), '0.9/0.9/0.85');
pruefe('Tafel 10.11: Rollladen ¾ – Schutzglas 0,35 / dreifach 0,30 / zweifach 0,30', [fcWert('rollladen_34', 0.35, 'zweifach'), fcWert('rollladen_34', 0.5, 'dreifach'), fcWert('rollladen_34', 0.6, 'zweifach')].join('/'), '0.35/0.3/0.3');
pruefe('Tafel 10.12 Fn. 6: Nordfenster mit F_s 0,80 → S5 = 0', fmtS(sommerNachweis({ ...raumBsp, fenster: [fen('N', 90, 2.00, 2.00, 'ohne', { fs: 0.80 })] }).s[4]), '0,0000');
const sh = sommerNachweis({ ...raumBsp, fenster: [fen('S', 90, 2.00, 2.00, 'raffstore_45', { g: 0.60, gtot: 0.15 })] });
pruefe('Sommer: Herstellerwert g_tot 0,15 → S_vorh = 4 · 0,15 / 30 = 0,0200', [fmtS(sh.sVorh), sh.fenster[0].Fc.toFixed(2)].join(' '), '0,0200 0.25');
const sv = sommerNachweis({ ...raumBsp, fenster: [fen('O', 90, 2.00, 2.00, 'ohne', { verschattet: true }), fen('NO', 90, 2.00, 2.00, 'ohne')] });
pruefe('Sommer: S5 zählt NO und dauernd verschattet (f_nord = 1)', fmtS(sv.s[4]), '0,1000');
pruefe('Sommer: Tab. 6 NO senkrecht = 10 % (15 % nur N)', sv.grenz6, 0.10);
pruefe('Sommer: S6 passive Kühlung schwer = 0,06', sommerNachweis({ ...raumBsp, bauart: 'schwer', passiv: true }).s[5], 0.06);
pruefe('Sommer: S1 NWG, ohne, schwer, B = 0,018', sommerNachweis({ ...raumBsp, nutzung: 'nwg', nacht: 'ohne', bauart: 'schwer', region: 'B' }).s[0], 0.018);
pruefe('Sommer: Bauart aus C_wirk/A_G 49,9 / 90,7 / 130 / 130,1', [49.9, 90.7, 130, 130.1].map(bauartAusCwirk).join(','), 'leicht,mittel,mittel,schwer');
pruefe('Sommer: kleiner Raum f_WG < 10 % → kein Nachweis', sommerNachweis({ ...raumBsp, fenster: [fen('S', 90, 1.00, 2.00, 'ohne')] }).nachweisNoetig, false);
pruefe('Sommer: Tab. 7 – 10 Zeilen, 2 nur informativ', [SOMMER.fc.length, SOMMER.fc.filter(z => z.nurInfo).length].join(','), '10,2');
pruefe('Sommer: Tabellenwerte gegen Schneider S. 10.10–10.13 geprüft (18.12.2026)', SOMMER.geprueft, '18.12.2026');
pruefe('Glas: Tafel 10.46b geprüft (18.12.2026), F_s weiter ungeprüft', [GLAS_G.geprueft, SOMMER.fs.geprueft].join('|'), '18.12.2026|');

// ── Bauliche Verschattung F_s und Diagrammdaten ──
const raumFs = { ...raumBsp, fenster: [{ ...raumBsp.fenster[0], fs: 0.80 }, raumBsp.fenster[1]] };
const sfs = sommerNachweis(raumFs);
pruefe('F_s: g_tot F1 = 0,50 · 0,25 · 0,80 = 0,1000', fmtS(sfs.fenster[0].gtot), '0,1000');
pruefe('F_s: S_vorh = (8 · 0,100 + 3 · 0,125)/30 = 1,175/30', fmtS(sfs.sVorh), '0,0392');
pruefe('F_s: S_zul unverändert 0,0673', fmtS(sfs.sZul), '0,0673');
pruefe('F_s: F_c,erf = 0,0673 · 30 / (8 · 0,5 · 0,8 + 3 · 0,5) = 2,019/4,70', fmtS(sfs.fcErf), '0,4296');
pruefe('F_s: Standard ohne Eingabe = 1', sb.fenster[0].Fs, 1);
pruefe('F_s bleibt im Variantenvergleich: ohne = (3,20 + 1,50)/30', fmtS(sommerVarianten(raumFs, ['ohne'])[0].sVorh), '0,1567');
const shf = sommerNachweis({ ...raumBsp, fenster: [fen('S', 90, 2.00, 2.00, 'ohne', { g: 0.60, gtot: 0.15, fs: 0.50 })] });
pruefe('F_s mit Herstellerwert: 4 · 0,15 · 0,50 / 30 = 0,0100', fmtS(shf.sVorh), '0,0100');
pruefe('F_s: Quelle Schneider Tafel 10.12 Fn. 6 (Z), ungeprüft', [SOMMER.fs.q, SOMMER.fs.geprueft].join('|'), 'Z|');
const sdg = sommerDiagramm(vb, sb.sZul);
pruefe('Diagramm: y bis 0,1833 · 1,1 = 0,2017 → Teilung 0,05, Achse 0 … 0,25', [sdg.schritt, sdg.yMin, sdg.yMax, sdg.ticks.length].join('|'), '0.05|0|0.25|6');
pruefe('Diagramm: Säulen grün/rot nach S_vorh ≤ S_zul', sdg.saeulen.map(x => x.ok).join(','), 'false,false,true');
const dgn = sommerDiagramm([{ text: 'ohne', sVorh: sx.sVorh }], sx.sZul);
pruefe('Diagramm: S_zul −0,0184 → Achse −0,1 … 0,4 (Teilung 0,1)', [dgn.schritt, dgn.yMin, dgn.yMax].join('|'), '0.1|-0.1|0.4');

// ── Umschaltung Normausgabe ──
pruefe('Ausgabe: ohne Angabe = 2013-02', sb.ausgabe, '2013-02');
pruefe('Ausgabe: 2013-02 ausdrücklich = gleiches S_zul 0,0673', fmtS(sommerNachweis({ ...raumBsp, ausgabe: '2013-02' }).sZul), '0,0673');
pruefe('Ausgabe 2026-05: Werte fehlen → keine Rechnung', sommerNachweis({ ...raumBsp, ausgabe: '2026-05' }).werteFehlen, true);
pruefe('Ausgabe 2026-05: Variantenvergleich leer', sommerVarianten({ ...raumBsp, ausgabe: '2026-05' }, ['ohne']).length, 0);
pruefe('Ausgabe 2026-05: Datensatz bewusst leer (keine Werte aus dem Gedächtnis)', SOMMER_AUSGABEN['2026-05'], null);

// ── Glasarten Schneider Tafel 10.46b ──
pruefe('Tafel 10.46b: 16 Glasarten', GLAS_G.typen.length, 16);
pruefe('Tafel 10.46b: 3-fach WSG U_g 0,7 → g 0,50, Spalte dreifach', [glasAuswahl('glas:wsg3_07').g, glasAuswahl('glas:wsg3_07').verglasung].join('|'), '0.5|dreifach');
pruefe('Tafel 10.46b: 2-fach WSG U_g 1,1 → g 0,60, τ_e 0,52', [glasAuswahl('glas:wsg2_11').g, glasAuswahl('glas:wsg2_11').typ.tauE].join('|'), '0.6|0.52');
pruefe('Tafel 10.46b: Sonnenschutzglas 3-fach 0,7 → g 0,24 ≤ 0,40', glasAuswahl('glas:ssg3_07_24').g <= SOMMER.gSchutzglas, true);
pruefe('Glasauswahl „von Hand“ liefert kein g', [glasAuswahl('zweifach').g, glasAuswahl('zweifach').verglasung].join('|'), '|zweifach');
const sGlas = sommerNachweis({ ...raumBsp, fenster: [fen('S', 90, 2.00, 2.00, 'raffstore_45', { g: glasAuswahl('glas:ssg2_12_25').g, verglasung: 'zweifach' })] });
pruefe('Sonnenschutzglas 2-fach g 0,25 + Raffstore: F_c 0,30 (Spalte g ≤ 0,40), S_vorh = 4 · 0,25 · 0,30 / 30 = 0,0100', [sGlas.fenster[0].Fc, fmtS(sGlas.sVorh)].join(' '), '0.3 0,0100');

// ── Syntax aller Skripte der Oberfläche (app.js wird sonst nicht geladen) ──
for (const f of ['app.js', 'sommer.js', 'sw.js', 'skizzen.js']) {
  let fehlerText = '';
  try { new vm.Script(fs.readFileSync(path.join(__dirname, f), 'utf8'), { filename: f }); } catch (e) { fehlerText = e.message; }
  pruefe('Syntax ' + f, fehlerText, '');
}
// ── i-Erklärungen: jeder verwendete Schlüssel hat eine Erklärung ──
const quelltext = ['index.html', 'app.js', 'sommer.js'].map(f => fs.readFileSync(path.join(__dirname, f), 'utf8')).join('\n');
const schluessel = new Set([...quelltext.matchAll(/data-i="([A-Za-z_0-9]+)"|(?:info|iS)\('([A-Za-z_0-9]+)'\)/g)].map(m => m[1] || m[2]).filter(k => k !== 'k'));
pruefe('i-Erklärungen: alle Schlüssel vorhanden', [...schluessel].filter(k => !BEGRIFFE[k]).join(','), '');
pruefe('i-Erklärungen: mindestens 40 Stellen', schluessel.size >= 40, true);
pruefe('i-Erklärungen: jede mit Name und Text', Object.values(BEGRIFFE).every(b => b.n && b.t), true);

// ── Sommer: Wasserfalldiagramm S1 … S6 → S_zul (Begleitskript-Beispiel) ──
const wf = sommerWasserfall(sb.s, sb.sZul, sb.sVorh);
pruefe('Wasserfall: 8 Säulen (S1 … S6, S_zul, S_vorh)', wf.balken.map(b => b.name).join(','), 'S1,S2,S3,S4,S5,S6,S_zul,S_vorh');
pruefe('Wasserfall: S2 läuft von S1 = 0,0920 nach unten auf 0,0920 − 0,0247 = 0,0673', [fmtS(wf.balken[1].von), fmtS(wf.balken[1].bis)].join(' → '), '0,0920 → 0,0673');
pruefe('Wasserfall: Endstand ΣS_x = S_zul 0,0673', fmtS(wf.kontrolle), fmtS(sb.sZul));
pruefe('Wasserfall: S_vorh 0,0458 ≤ 0,0673 → grün', [fmtS(wf.balken[7].bis), wf.balken[7].ok].join(' '), '0,0458 true');
pruefe('Wasserfall: Achse 0 … 0,092 · 1,1 = 0,1012 → Teilung 0,02, bis 0,12', [wf.schritt, wf.yMin, wf.yMax].join('|'), '0.02|0|0.12');
const wfn = sommerWasserfall(sx.s, sx.sZul, sx.sVorh);
pruefe('Wasserfall: S_zul −0,0184 < 0 → Achse beginnt unter 0', wfn.yMin < 0 && wfn.yMin <= sx.sZul, true);
// ── Prinzipskizzen: jede verknüpfte Skizze existiert und liefert SVG ──
const skz = Object.entries(BEGRIFFE).filter(([, b]) => b.b);
pruefe('Skizzen: mindestens 15 Erklärungen mit Skizze', skz.length >= 15, true);
pruefe('Skizzen: alle verknüpften Skizzen vorhanden', skz.filter(([, b]) => typeof SKIZZEN[b.b] !== 'function').map(([k]) => k).join(','), '');
pruefe('Skizzen: jede liefert ein <svg>', Object.keys(SKIZZEN).filter(k => !/^<svg[\s\S]*<\/svg>$/.test(SKIZZEN[k](6, 5, []))).join(','), '');
pruefe('Skizzen: keine NaN in den Koordinaten', Object.keys(SKIZZEN).filter(k => /NaN|undefined/.test(SKIZZEN[k](6, 5, []))).join(','), '');
const gr = SKIZZEN.grundrissLive(6, 5, [{ orient: 'S', neigung: 90, b: 3.2, h: 2.5, anzahl: 1 }, { orient: 'W', neigung: 30, b: 1, h: 1, anzahl: 1 }]);
pruefe('Live-Grundriss: A_G = 6,00 · 5,00, ein Wandfenster, ein Dachfenster', [/A_G = 6,00 · 5,00/.test(gr), (gr.match(/sk-fenster/g) || []).length, (gr.match(/sk-dachf/g) || []).length].join(','), 'true,1,1');
pruefe('Live-Grundriss: tiefer Raum zeigt t_ans = 3 · 2,50 = 7,50', /A_G = 4,00 · 7,50/.test(SKIZZEN.grundrissLive(4, 9, [], 7.5)), true);
pruefe('Inhomogen-Skizze: f_a + f_b ≠ 1 → Warnung', /muss 1 ergeben/.test(SKIZZEN.inhomLive(0.8, 0.1)), true);
pruefe('Inhomogen-Skizze: 0,88 + 0,12 → keine Warnung', /muss 1 ergeben/.test(SKIZZEN.inhomLive(0.88, 0.12)), false);
pruefe('Sommer: i-Erklärungen im Abschnitt (mind. 25)', [...schluessel].filter(k => k.startsWith('so')).length >= 25, true);

console.log(`\n${ok} bestanden, ${fehler} fehlgeschlagen`);
process.exitCode = fehler ? 1 : 0;
