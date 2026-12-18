'use strict';
/* Sommerlicher Wärmeschutz – Oberfläche (Rechenkern: sommerNachweis in calc.js, Werte: SOMMER in data.js) */
(() => {
  const $ = id => document.getElementById(id);
  const zahl = v => parseFloat(String(v).replace(',', '.'));
  const pz = v => (v * 100).toFixed(1).replace('.', ',') + ' %';
  const f2 = v => v.toFixed(2).replace('.', ',');
  const escS = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fcOpt = (nurNachweis) => SOMMER.fc.filter(z => !nurNachweis || !z.nurInfo)
    .map(z => `<option value="${z.id}">${escS(z.text)} (Z. ${z.zeile})</option>`).join('');
  const iS = k => (typeof info === 'function' ? info(k) : '');
  const glasOpt = GLAS_G.typen.map(t => `<option value="glas:${t.id}">${escS(t.text)} → g ${f2(t.g)}</option>`).join('');
  const orOpt = SOMMER.orient.map(o => `<option${o === 'S' ? ' selected' : ''}>${o}</option>`).join('');

  function zeile(f = {}) {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><select class="so-or">${orOpt}</select></td>
      <td><input type="number" class="so-neig" value="${f.neigung ?? 90}" step="any" min="0" max="90" style="width:62px"></td>
      <td><input type="number" class="so-b" value="${f.b ?? ''}" step="any" min="0" style="width:68px"></td>
      <td><input type="number" class="so-h" value="${f.h ?? ''}" step="any" min="0" style="width:68px"></td>
      <td><input type="number" class="so-n" value="${f.anzahl ?? 1}" step="1" min="0" style="width:52px"></td>
      <td><input type="number" class="so-g" value="${f.g ?? 0.50}" step="any" min="0" max="1" style="width:62px"></td>
      <td><select class="so-vg" style="min-width:110px;font-size:.82rem"><option value="dreifach">3-fach (g von Hand)</option><option value="zweifach">2-fach (g von Hand)</option><optgroup label="Tafel 10.46b – setzt g">${glasOpt}</optgroup></select></td>
      <td><select class="so-fc" style="min-width:180px;font-size:.82rem">${fcOpt(true)}</select></td>
      <td><input type="number" class="so-gtot" step="any" min="0" max="1" placeholder="–" style="width:62px"></td>
      <td><input type="number" class="so-fs" value="${f.fs ?? 1}" step="any" min="0" max="1" style="width:62px"></td>
      <td><input type="checkbox" class="so-vs"></td>
      <td><button type="button" class="btn so-weg" title="Zeile löschen">✕</button></td>`;
    if (f.orient) tr.querySelector('.so-or').value = f.orient;
    if (f.fc) tr.querySelector('.so-fc').value = f.fc;
    if (f.glas) tr.querySelector('.so-vg').value = f.glas;
    tr.querySelector('.so-vg').addEventListener('change', e => { const a = glasAuswahl(e.target.value); if (a.g !== null) tr.querySelector('.so-g').value = a.g; });
    tr.querySelector('.so-weg').addEventListener('click', () => { tr.remove(); skizze(); });
    $('so-fenster').appendChild(tr);
    skizze();
  }

  // Live-Grundriss aus Raummaßen und Fenstern (SKIZZEN.grundrissLive in skizzen.js)
  function skizze() {
    if (!$('so-skizze') || typeof SKIZZEN !== 'object') return;
    const e = lese(), tAns = e.l > 0 && e.t > 0 && e.h > 0 ? Math.min(e.t, SOMMER.tiefeFaktor * e.h) : 0;
    $('so-skizze').innerHTML = SKIZZEN.grundrissLive(e.l, e.t, e.fenster, tAns < e.t ? tAns : 0);
  }

  function lese() {
    const cw = zahl($('so-cwirk').value);
    const fenster = [...$('so-fenster').rows].map(tr => {
      const q = c => tr.querySelector(c);
      return { orient: q('.so-or').value, neigung: zahl(q('.so-neig').value), b: zahl(q('.so-b').value), h: zahl(q('.so-h').value),
        anzahl: zahl(q('.so-n').value), g: zahl(q('.so-g').value), verglasung: glasAuswahl(q('.so-vg').value).verglasung, fc: q('.so-fc').value,
        gtot: zahl(q('.so-gtot').value) || undefined, fs: zahl(q('.so-fs').value), verschattet: q('.so-vs').checked };
    });
    return { ausgabe: $('so-ausgabe').value, nutzung: $('so-nutzung').value, region: $('so-region').value, nacht: $('so-nacht').value, passiv: $('so-passiv').checked,
      bauart: cw > 0 ? bauartAusCwirk(cw, sommerDaten($('so-ausgabe').value) || SOMMER) : $('so-bauart').value, cwirk: cw > 0 ? cw : null,
      l: zahl($('so-l').value), t: zahl($('so-t').value), h: zahl($('so-hr').value), fenster };
  }

  function fehlt(e) {
    const m = [];
    if (!(e.l > 0) || !(e.t > 0) || !(e.h > 0)) m.push('Raummaße l, t und h angeben.');
    const gueltig = e.fenster.filter(f => f.b > 0 && f.h > 0 && f.anzahl > 0);
    if (!gueltig.length) m.push('Mindestens ein Fenster mit Breite und Höhe angeben.');
    if (gueltig.some(f => !(f.g > 0 && f.g <= 1) || !(f.neigung >= 0 && f.neigung <= 90))) m.push('g-Wert (0…1) und Neigung (0…90°) prüfen.');
    if (gueltig.some(f => f.gtot && f.gtot > f.g)) m.push('Herstellerwert g_tot darf nicht größer als g sein.');
    if (gueltig.some(f => !(f.fs > 0 && f.fs <= 1))) m.push('F_s muss zwischen 0 und 1 liegen (1 = keine bauliche Verschattung).');
    return m;
  }

  // Säulendiagramm S_vorh je Variante mit S_zul als waagerechter Linie (Werte: sommerDiagramm in calc.js)
  function diagramm(varianten, sZul) {
    const d = sommerDiagramm(varianten, sZul);
    const W = 640, H = 300, L = 56, R = 12, O = 14, U = 34, bw = (W - L - R) / d.saeulen.length;
    const y = v => O + (H - O - U) * (1 - (v - d.yMin) / (d.yMax - d.yMin));
    const KURZ = ['ohne', 'innen hell', 'Rollladen ¾', 'Raffstore 45°', 'Eingabe'];
    const kurz = (t, i) => KURZ[i] || (t.length > 14 ? t.slice(0, 13) + '…' : t);
    let g = d.ticks.map(t => `<line x1="${L}" x2="${W - R}" y1="${y(t)}" y2="${y(t)}" stroke="#ddd"/><text x="${L - 6}" y="${y(t) + 4}" text-anchor="end" font-size="11">${fmtS(t).replace(/0+$/, '').replace(/,$/, ',0')}</text>`).join('');
    g += d.saeulen.map((s, i) => { const x = L + i * bw + bw * 0.18, w = bw * 0.64, y0 = y(Math.max(0, d.yMin)), y1 = y(s.wert);
      return `<rect x="${x}" y="${Math.min(y0, y1)}" width="${w}" height="${Math.abs(y0 - y1)}" fill="${s.ok ? '#2F6F43' : '#A33232'}"><title>${escS(s.text)}: S_vorh = ${fmtS(s.wert)}</title></rect>
        <text x="${x + w / 2}" y="${Math.min(y0, y1) - 4}" text-anchor="middle" font-size="11">${fmtS(s.wert)}</text>
        <text x="${x + w / 2}" y="${H - U + 16}" text-anchor="middle" font-size="10">${escS(kurz(s.text, i))}</text>`; }).join('');
    if (sZul >= d.yMin && sZul <= d.yMax) g += `<line x1="${L}" x2="${W - R}" y1="${y(sZul)}" y2="${y(sZul)}" stroke="#C25B1F" stroke-width="2" stroke-dasharray="6 4"/>
      <text x="${W - R}" y="${y(sZul) - 5}" text-anchor="end" font-size="11" fill="#C25B1F">S_zul = ${fmtS(sZul)}</text>`;
    g += `<line x1="${L}" x2="${L}" y1="${O}" y2="${H - U}" stroke="#555"/><text x="14" y="${(O + H - U) / 2}" font-size="11" transform="rotate(-90 14 ${(O + H - U) / 2})" text-anchor="middle">S [–]</text>`;
    return `<div class="tabwrap"><svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px" role="img" aria-label="S_vorh je Variante mit S_zul">${g}</svg></div>`;
  }

  // Wasserfall S1 … S6 → S_zul, daneben S_vorh (Daten: sommerWasserfall in calc.js)
  function wasserfall(r) {
    const d = sommerWasserfall(r.s, r.sZul, r.sVorh);
    const W = 640, H = 300, L = 56, R = 12, O = 14, U = 34, bw = (W - L - R) / d.balken.length;
    const y = v => O + (H - O - U) * (1 - (v - d.yMin) / (d.yMax - d.yMin));
    let g = d.ticks.map(t => `<line x1="${L}" x2="${W - R}" y1="${y(t)}" y2="${y(t)}" stroke="${t === 0 ? '#888' : '#ddd'}"/><text x="${L - 6}" y="${y(t) + 4}" text-anchor="end" font-size="11">${fmtS(t).replace(/0+$/, '').replace(/,$/, ',0')}</text>`).join('');
    g += d.balken.map((b, i) => {
      const x = L + i * bw + bw * 0.18, w = bw * 0.64, y0 = y(b.von), y1 = y(b.bis), oben = Math.min(y0, y1);
      const farbe = b.vorh ? (b.ok ? '#2F6F43' : '#A33232') : b.summe ? '#C25B1F' : b.wert < 0 ? '#9A6B6B' : '#5B7FA6';
      const verb = i < d.balken.length - 1 && !b.summe && !b.vorh ? `<line x1="${x + w}" x2="${x + bw}" y1="${y1}" y2="${y1}" stroke="#999" stroke-dasharray="3 3"/>` : '';
      return `<rect x="${x}" y="${oben}" width="${w}" height="${Math.max(1, Math.abs(y0 - y1))}" fill="${farbe}"><title>${b.name} = ${fmtS(b.wert)}</title></rect>${verb}
        <text x="${x + w / 2}" y="${b.wert < 0 ? Math.max(y0, y1) + 13 : oben - 4}" text-anchor="middle" font-size="11">${fmtS(b.wert)}</text>
        <text x="${x + w / 2}" y="${H - U + 16}" text-anchor="middle" font-size="11">${b.name.replace('_', ' ')}</text>`; }).join('');
    g += `<line x1="${L}" x2="${L}" y1="${O}" y2="${H - U}" stroke="#555"/><text x="14" y="${(O + H - U) / 2}" font-size="11" transform="rotate(-90 14 ${(O + H - U) / 2})" text-anchor="middle">S [–]</text>`;
    return `<div class="tabwrap"><svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px" role="img" aria-label="Aufbau von S_zul aus S1 bis S6 und Vergleich mit S_vorh">${g}</svg></div>`;
  }

  function berechne() {
    const e = lese(), m = fehlt(e), out = $('so-ergebnis');
    out.hidden = false;
    if (m.length) { out.innerHTML = `<div class="hinweis-box">${m.map(escS).join('<br>')}</div>`; return; }
    const r = sommerNachweis(e);
    if (r.werteFehlen) { out.innerHTML = `<div class="hinweis-box">Für DIN 4108-2:${escS(e.ausgabe)} sind noch keine Tabellenwerte hinterlegt (Tab. 6–8 fehlen). Bitte die Werte aus der Norm liefern oder Ausgabe 2013-02 wählen.</div>`; return; }
    const reg = { A: 'A sommerkühl', B: 'B gemäßigt', C: 'C sommerheiß' }[e.region];
    const fz = r.fenster.map((f, i) => `<tr><td>${i + 1}</td><td>${f.orient}</td><td class="zahl">${f.neigung}</td>
      <td class="zahl">${f2(f.Aw)}</td><td class="zahl">${f2(f.g)}</td><td class="zahl">${f2(f.Fc)}${f.gtot && e.fenster[i] && e.fenster[i].gtot ? ' (Herst.)' : ''}</td>
      <td class="zahl">${f2(f.Fs)}</td><td class="zahl">${fmtS(f.gtot)}</td><td class="zahl">${fmtS(f.AwG)}</td><td class="zahl">${pz(f.grenz6)}</td></tr>`).join('');
    const sName = ['S1 Nachtlüftung, Bauart, Region', 'S2 Fensterflächenanteil', 'S3 Sonnenschutzglas', 'S4 Fensterneigung ≤ 60°', 'S5 Nord-/verschattete Fenster', 'S6 passive Kühlung'];
    const nachweisText = r.nachweisNoetig ? 'Nachweis nach 8.3 erforderlich'
      : r.verzichtA ? `Kein Nachweis erforderlich: f_WG = ${pz(r.fWG)} < ${pz(r.grenz6)} (8.2.2 a, Tab. 6)`
      : 'Kein Nachweis erforderlich: Ausnahme Wohngebäude 8.2.2 b) erfüllt';
    const varianten = sommerVarianten(e, ['ohne', 'innen_hell', 'rollladen_34', 'raffstore_45'])
      .concat([{ id: 'eingabe', text: 'eigene Eingabe (wie oben)', sVorh: r.sVorh, sZul: r.sZul, ok: r.ok, ausnutzung: r.ausnutzung }]);
    out.innerHTML = `
      <h3>Ergebnis sommerlicher Wärmeschutz (DIN 4108-2:${escS(r.ausgabe)})</h3>
      <p><span class="badge ${r.ok ? 'ok' : 'nok'}">${r.ok ? '✓ S_vorh ≤ S_zul – erfüllt' : '✗ S_vorh > S_zul – nicht erfüllt'}</span>
         &nbsp;${escS(nachweisText)}</p>
      ${r.sZulNichtPositiv ? '<div class="hinweis-box">S_zul ≤ 0: Mit diesen Randbedingungen kann das Tabellenverfahren nicht erfüllt werden. Fensterfläche, Nachtlüftung oder Bauart ändern oder thermische Simulation (8.4).</div>' : ''}
      ${r.nurInfoFc ? '<div class="hinweis-box">Gewählter F_c ist nach Tab. 7 Fußnote e nur informativ.</div>' : ''}
      <div class="tabwrap"><table class="tab">
        <tr><th>Größe</th><th class="zahl">Wert</th><th>Rechenweg</th></tr>
        <tr><td>anzusetzende Raumtiefe t</td><td class="zahl">${f2(r.tAns)} m</td><td>min(t; 3 · h)${r.tBegrenzt ? ' – begrenzt' : ''}</td></tr>
        <tr><td>Nettogrundfläche A_G ${iS('soAG')}</td><td class="zahl">${f2(r.AG)} m²</td><td>l · t = ${f2(e.l)} · ${f2(r.tAns)}</td></tr>
        <tr><td>Fensterfläche ΣA_w ${iS('soAw')}</td><td class="zahl">${f2(r.Aw)} m²</td><td>lichtes Rohbaumaß</td></tr>
        <tr><td>f_WG ${iS('soFwg')}</td><td class="zahl">${pz(r.fWG)}</td><td>ΣA_w / A_G; Grenzwert Tab. 6: ${pz(r.grenz6)}</td></tr>
        <tr><td>Bauart ${iS('soBauart')}</td><td class="zahl">${e.bauart}</td><td>${e.cwirk ? 'aus C_wirk/A_G = ' + f2(e.cwirk) + ' Wh/(m²K)' : 'gewählt'}</td></tr>
        <tr><td><b>S_vorh</b> ${iS('soSvorh')}</td><td class="zahl"><b>${fmtS(r.sVorh)}</b></td><td>Σ(A_w · g_tot) / A_G</td></tr>
        ${r.s.map((v, i) => `<tr><td>${sName[i]} ${i === 0 ? iS('soS') : ''}</td><td class="zahl">${fmtS(v)}</td><td>${i === 0 ? (e.nutzung === 'wg' ? 'Wohngeb.' : 'Nichtwohngeb.') + ', Region ' + reg : ''}</td></tr>`).join('')}
        <tr class="kontrolle"><td>S_zul = ΣS_x ${iS('soSzul')}</td><td class="zahl">${fmtS(r.sZul)}</td><td>Ausnutzung ${r.sZul > 0 ? pz(r.ausnutzung) : '–'}</td></tr>
        <tr><td>erforderlicher F_c (alle Fenster gleich) ${iS('soFcErf')}</td><td class="zahl">${isNaN(r.fcErf) ? '–' : f2(r.fcErf)}</td><td>S_zul · A_G / Σ(A_w · g)</td></tr>
      </table></div>
      <h3>Aufbau von S_zul ${iS('soWasserfall')}</h3>
      ${wasserfall(r)}
      <p class="hinweis">Wertetabelle zum Diagramm (Vorzeichen wie Tab. 8, negativ = Abzug):</p>
      <div class="tabwrap"><table class="tab">
        <tr><th>Säule</th><th class="zahl">Wert</th><th class="zahl">von</th><th class="zahl">bis</th></tr>
        ${sommerWasserfall(r.s, r.sZul, r.sVorh).balken.map(b => `<tr><td>${b.name}</td><td class="zahl">${fmtS(b.wert)}</td><td class="zahl">${fmtS(b.von)}</td><td class="zahl">${fmtS(b.bis)}</td></tr>`).join('')}
      </table></div>
      <h3>Fenster</h3>
      <div class="tabwrap"><table class="tab">
        <tr><th>Nr</th><th>Orient.</th><th class="zahl">Neig. °</th><th class="zahl">A_w m²</th><th class="zahl">g</th><th class="zahl">F_c</th><th class="zahl">F_s</th><th class="zahl">g_tot</th><th class="zahl">A_w·g_tot</th><th class="zahl">Tab. 6 ${iS('soGrenz6')}</th></tr>${fz}
      </table></div>
      <h3>Variantenvergleich Sonnenschutz (alle Fenster gleich, F_s je Fenster bleibt) ${iS('soVarianten')}</h3>
      ${diagramm(varianten, r.sZul)}
      <p class="hinweis">Wertetabelle zum Diagramm:</p>
      <div class="tabwrap"><table class="tab">
        <tr><th>Sonnenschutz (Tab. 7)</th><th class="zahl">S_vorh</th><th class="zahl">S_zul</th><th class="zahl">Ausnutzung</th><th>Ergebnis</th></tr>
        ${varianten.map(v => `<tr><td>${escS(v.text)}</td><td class="zahl">${fmtS(v.sVorh)}</td><td class="zahl">${fmtS(v.sZul)}</td><td class="zahl">${v.sZul > 0 ? pz(v.ausnutzung) : '–'}</td><td><span class="badge ${v.ok ? 'ok' : 'nok'}">${v.ok ? 'erfüllt' : 'nicht erfüllt'}</span></td></tr>`).join('')}
      </table></div>
      <p class="hinweis">Tabellenwerte nach ${escS(r.quelle)} – ${r.geprueft ? 'geprüft am ' + r.geprueft : '<b>noch nicht gegen Norm / Schneider geprüft</b>'}.
        F_s: direkte Eingabe, Quelle ${escS(SOMMER.fs.quelle)}. Nicht enthalten: thermische Simulation (8.4).</p>`;
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (!$('sec-sommer')) return;
    zeile({ orient: 'S', b: '', h: '' });
    $('so-plus').addEventListener('click', () => zeile());
    ['so-l', 'so-t', 'so-hr'].forEach(id => $(id).addEventListener('input', skizze));
    $('so-fenster').addEventListener('input', skizze);
    $('so-fenster').addEventListener('change', skizze);
    $('so-calc').addEventListener('click', berechne);
    $('so-beispiel').addEventListener('click', () => {
      Object.entries({ 'so-nutzung': 'wg', 'so-region': 'C', 'so-bauart': 'mittel', 'so-nacht': 'erhoeht', 'so-l': '6.00', 'so-t': '5.00', 'so-hr': '2.60', 'so-cwirk': '' })
        .forEach(([k, v]) => { $(k).value = v; });
      $('so-passiv').checked = false;
      $('so-fenster').innerHTML = '';
      zeile({ orient: 'S', neigung: 90, b: 3.20, h: 2.50, g: 0.50, fc: 'raffstore_45' });
      zeile({ orient: 'W', neigung: 90, b: 1.25, h: 2.40, g: 0.50, fc: 'raffstore_45' });
      skizze();
      berechne();
    });
  });
})();
