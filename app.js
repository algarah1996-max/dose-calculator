/* PHC Pediatric Dose & Formulary — UI Controller */
(function () {
  'use strict';

  const D = window.PHCDosing;
  if (!D) {
    console.error('PHCDosing engine not loaded.');
    return;
  }

  function $(sel) { return document.querySelector(sel); }

  function esc(str) {
    return String(str === null || str === undefined ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeJsonParse(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  let hist = safeJsonParse('phc_hist', []);
  let favs = safeJsonParse('phc_favs', safeJsonParse('favs', []));
  let expC = safeJsonParse('phc_expC', safeJsonParse('expC', ['Emergency', 'Pain/Fever']));
  let concPrefs = safeJsonParse('phc_concPrefs', {});

  function saveState(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (_) {}
  }

  function badgeHtml(status, label) {
    const cls = status === 'ok' ? 'b-ok' : status === 'bad' ? 'b-bad' : 'b-warn';
    return `<span class="badge ${cls}">${esc(label)}</span>`;
  }

  function getSelectedConc(med, group) {
    if (!med.conc || !med.conc.length) return null;
    const pool = group ? med.conc.filter(c => c.group === group) : med.conc;
    if (!pool.length) return null;
    const prefKey = group ? `${med.id}:${group}` : med.id;
    const savedId = concPrefs[prefKey];
    return pool.find(c => c.id === savedId) || pool[0];
  }

  function renderRegimensHtml(med, res) {
    const isBad = res.status === 'bad';
    return res.regimens.map(reg => {
      const conc = getSelectedConc(med, reg.concGroup);
      const mlObj = D.computeRegimenMl(reg, conc);
      const lblHtml = reg.label ? `<div class="reg-lbl">${esc(reg.label)}</div>` : '';
      const mlHtml = mlObj
        ? `<div class="reg-ml">📏 ${esc(mlObj.mlText)} <small>(${esc(mlObj.concLabel)})</small></div>`
        : '';
      return `<div class="reg-item${isBad ? ' bad' : ''}">${lblHtml}<div class="reg-dose">${esc(reg.doseText)}</div>${mlHtml}</div>`;
    }).join('');
  }

  function buildPlainSummary(med, res, state) {
    const lines = [
      `${med.nm} — Age: ${state.ageYears}y ${state.ageRemMonths}m (${state.ageMonths} mo), Weight: ${state.weightKg} kg`
    ];
    res.regimens.forEach(reg => {
      const conc = getSelectedConc(med, reg.concGroup);
      const mlObj = D.computeRegimenMl(reg, conc);
      const prefix = reg.label ? `${reg.label}: ` : '';
      const vol = mlObj ? ` | ${mlObj.mlText} [${mlObj.concLabel}]` : '';
      lines.push(`${prefix}${reg.doseText}${vol}`);
    });
    if (med.frq) lines.push(`Freq: ${med.frq}`);
    if (res.dailyMaxText) lines.push(res.dailyMaxText);
    return lines.join('\n');
  }

  function logHistory(med, res, state) {
    const summaryParts = res.regimens.map(reg => {
      const conc = getSelectedConc(med, reg.concGroup);
      const mlObj = D.computeRegimenMl(reg, conc);
      const prefix = reg.label ? `${reg.label}: ` : '';
      return `${prefix}${reg.doseText}${mlObj ? ` (${mlObj.mlText} of ${mlObj.concLabel})` : ''}`;
    });
    hist.unshift({
      med: med.sn || med.nm,
      dose: summaryParts.join(' | '),
      wt: state.weightKg,
      age: `${state.ageYears}y ${state.ageRemMonths}m`,
      ts: new Date().toLocaleString()
    });
    if (hist.length > 50) hist = hist.slice(0, 50);
    saveState('phc_hist', hist);
  }

  function renderConcPickers(med) {
    if (!med.conc || med.conc.length <= 1) return '';
    const groups = [...new Set(med.conc.map(c => c.group || ''))];
    return groups.map(grp => {
      const pool = grp ? med.conc.filter(c => c.group === grp) : med.conc;
      if (pool.length <= 1) return '';
      const sel = getSelectedConc(med, grp || undefined);
      const prefKey = grp ? `${med.id}:${grp}` : med.id;
      const lbl = grp === 'standard'
        ? 'Standard (4:1) strength:'
        : grp === 'high'
          ? 'High-dose (7:1/14:1) strength:'
          : 'Concentration:';
      const opts = pool.map(c =>
        `<option value="${esc(c.id)}"${sel && sel.id === c.id ? ' selected' : ''}>${esc(c.l)}</option>`
      ).join('');
      return `<div class="conc-row"><label>${esc(lbl)}</label><select class="conc-sel" data-pref="${esc(prefKey)}">${opts}</select></div>`;
    }).join('');
  }

  function render() {
    const yEl = $('#ageY');
    const mEl = $('#ageM');
    const wEl = $('#wt');

    const state = D.validateInputs(yEl.value, mEl.value, wEl.value);

    // Highlight invalid fields
    const yNum = Number(yEl.value || 0);
    const mNum = Number(mEl.value || 0);
    const wNum = Number(wEl.value);
    yEl.classList.toggle('invalid', isNaN(yNum) || yNum < 0 || yNum > 18 || !Number.isInteger(yNum));
    mEl.classList.toggle('invalid', isNaN(mNum) || mNum < 0 || mNum > 11 || !Number.isInteger(mNum));
    wEl.classList.toggle('invalid', !wEl.value || isNaN(wNum) || wNum <= 0 || wNum > 150);

    const sb = $('#sumBox');
    if (state.valid) {
      sb.className = 'sum';
      sb.textContent = `${state.ageYears}y ${state.ageRemMonths}m (${state.ageMonths} months) • ${state.weightKg} kg`;
    } else {
      sb.className = 'sum err';
      sb.textContent = state.errors[0] || 'Check patient age and weight inputs.';
    }

    // Alerts & clinical warnings
    const ab = $('#alertBox');
    let alertsHtml = '';
    state.errors.forEach(err => {
      alertsHtml += `<div class="alert-box"><span style="font-size:20px">🚫</span><div><strong>Input Error:</strong> ${esc(err)}</div></div>`;
    });
    state.warnings.forEach(w => {
      const cls = state.isNeonate ? 'alert-box' : 'warn-box';
      const ico = state.isNeonate ? '🍼' : '⚠️';
      alertsHtml += `<div class="${cls}"><span style="font-size:20px">${ico}</span><div>${esc(w)}</div></div>`;
    });
    ab.innerHTML = alertsHtml;

    const q = ($('#srcBox').value || '').trim().toLowerCase();
    const box = $('#catBox');
    box.innerHTML = '';

    if (!state.valid) {
      box.innerHTML = '<div class="card empty">Enter a valid pediatric age (0–18y, 0–11m) and weight (0.1–150 kg) to calculate doses.</div>';
      return;
    }

    let totalMatches = 0;

    D.CATS.forEach(cat => {
      let ms = D.MEDS.filter(m => m.cat === cat);
      if (q) {
        ms = ms.filter(m =>
          [m.nm, m.sn, m.cat, m.ind || '', m.note || ''].join(' ').toLowerCase().includes(q)
        );
      }
      if (!ms.length) return;
      totalMatches += ms.length;

      const isOpen = q.length > 0 || expC.includes(cat);
      const sec = document.createElement('div');
      sec.className = 'cat';

      const hdr = document.createElement('div');
      hdr.className = 'cat-hdr' + (isOpen ? ' exp' : '');
      hdr.innerHTML = `<div class="cat-ttl"><div class="cat-ico">${D.ICOS[cat] || '💊'}</div><span>${esc(cat)}</span><span class="cat-cnt">${ms.length}</span></div><span class="cat-arr">▼</span>`;
      hdr.addEventListener('click', () => {
        const idx = expC.indexOf(cat);
        if (idx > -1) expC.splice(idx, 1);
        else expC.push(cat);
        saveState('phc_expC', expC);
        render();
      });

      const body = document.createElement('div');
      body.className = 'cat-body' + (isOpen ? ' exp' : '');

      ms.forEach(med => {
        const res = D.calcDose(med, state.ageMonths, state.weightKg);
        const isFav = favs.includes(med.id);
        const ws = med.was ? '<span class="badge b-was">Wasfaty</span>' : '';
        const regHtml = renderRegimensHtml(med, res);
        const dailyHtml = res.dailyMaxText ? `<div class="daily-max">${esc(res.dailyMaxText)}</div>` : '';
        const warnHtml = res.warning ? `<div class="inline-warn">${esc(res.warning)}</div>` : '';
        const concHtml = res.status !== 'bad' ? renderConcPickers(med) : '';

        const card = document.createElement('div');
        card.className = 'med';
        card.innerHTML = `
          <div class="med-c">
            <div class="med-hdr">
              <div class="med-nm">${esc(med.sn || med.nm)}</div>
              <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
                ${badgeHtml(res.status, res.badge)}${ws}
                <span class="fav" data-id="${esc(med.id)}" title="Toggle favorite">${isFav ? '⭐' : '☆'}</span>
              </div>
            </div>
            <div class="reg-list">${regHtml}</div>
            ${dailyHtml}
            ${warnHtml}
            <div class="freq-c">${esc(med.frq || '')}</div>
            <div class="hint">Tap for details, strength selector &amp; notes ▼</div>
          </div>
          <div class="med-e">
            <div class="med-nmf">${esc(med.nm)}</div>
            <div style="display:flex;gap:6px;align-items:center;margin-bottom:10px;flex-wrap:wrap">
              ${badgeHtml(res.status, res.badge)}${ws}
              <span class="fav" data-id="${esc(med.id)}" title="Toggle favorite">${isFav ? '⭐' : '☆'}</span>
            </div>
            ${concHtml}
            <div class="reg-list">${regHtml}</div>
            ${dailyHtml}
            ${warnHtml}
            <div class="freq-e">${esc(med.frq || '')}</div>
            ${med.tips ? `<div class="info-box"><b style="color:#e3f2ff">💡</b> ${esc(med.tips)}</div>` : ''}
            <div class="det">
              <div class="det-h"><span>📋 Indication &amp; Contraindications</span><span class="det-ico">▼</span></div>
              <div class="det-b"><div class="det-in"><div class="note"><b>Indication:</b><br>${med.ind || '—'}<br><br><b>Contraindications:</b><br>${esc(med.ci || '—')}</div></div></div>
            </div>
            ${med.note ? `<div class="det"><div class="det-h"><span>📝 Dosing Notes</span><span class="det-ico">▼</span></div><div class="det-b"><div class="det-in"><div class="note">${med.note}</div></div></div></div>` : ''}
            ${med.se ? `<div class="det"><div class="det-h"><span>⚠️ Side Effects</span><span class="det-ico">▼</span></div><div class="det-b"><div class="det-in"><div class="note">${esc(med.se)}</div></div></div></div>` : ''}
            <div class="card-btns">
              <button class="btn btn-ok log-btn" type="button">📋 Save &amp; Copy Dose</button>
              <button class="btn coll" type="button">▲ Collapse</button>
            </div>
          </div>`;

        card.addEventListener('click', e => {
          if (e.target.closest('.fav') || e.target.closest('.coll') || e.target.closest('.det-h') || e.target.closest('.conc-sel') || e.target.closest('.log-btn')) {
            return;
          }
          if (!card.classList.contains('exp')) card.classList.add('exp');
        });

        card.querySelector('.coll')?.addEventListener('click', e => {
          e.stopPropagation();
          card.classList.remove('exp');
        });

        card.querySelector('.log-btn')?.addEventListener('click', e => {
          e.stopPropagation();
          logHistory(med, res, state);
          const txt = buildPlainSummary(med, res, state);
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(txt).catch(() => {});
          }
          const btn = e.currentTarget;
          btn.textContent = '✓ Saved & Copied';
          setTimeout(() => { btn.textContent = '📋 Save & Copy Dose'; }, 1400);
        });

        card.querySelectorAll('.conc-sel').forEach(sel => {
          sel.addEventListener('click', e => e.stopPropagation());
          sel.addEventListener('change', e => {
            e.stopPropagation();
            concPrefs[sel.dataset.pref] = sel.value;
            saveState('phc_concPrefs', concPrefs);
            // Re-render card regimens in place without collapsing
            const newRegHtml = renderRegimensHtml(med, res);
            card.querySelectorAll('.reg-list').forEach(rl => { rl.innerHTML = newRegHtml; });
          });
        });

        card.querySelectorAll('.fav').forEach(b => {
          b.addEventListener('click', e => {
            e.stopPropagation();
            const id = b.dataset.id;
            const i = favs.indexOf(id);
            if (i > -1) favs.splice(i, 1);
            else favs.push(id);
            saveState('phc_favs', favs);
            render();
          });
        });

        card.querySelectorAll('.det-h').forEach(dh => {
          dh.addEventListener('click', e => {
            e.stopPropagation();
            dh.classList.toggle('open');
            dh.nextElementSibling.classList.toggle('open');
          });
        });

        body.appendChild(card);
      });

      sec.appendChild(hdr);
      sec.appendChild(body);
      box.appendChild(sec);
    });

    if (totalMatches === 0) {
      box.innerHTML = '<div class="card empty">No medications matched your search.</div>';
    }
  }

  /* -------------------- Event Listeners -------------------- */

  $('#ageY').addEventListener('input', render);
  $('#ageM').addEventListener('input', render);
  $('#wt').addEventListener('input', render);
  $('#srcBox').addEventListener('input', render);

  $('#expAllBtn').addEventListener('click', () => {
    expC = D.CATS.slice();
    saveState('phc_expC', expC);
    render();
  });

  $('#colAllBtn').addEventListener('click', () => {
    expC = [];
    saveState('phc_expC', expC);
    render();
  });

  $('#histBtn').addEventListener('click', () => {
    $('#histModal').classList.add('active');
    const hl = $('#histList');
    if (!hist.length) {
      hl.innerHTML = '<p class="empty">No saved doses yet. Open any medication card and tap "Save &amp; Copy Dose".</p>';
      return;
    }
    hl.innerHTML = hist.map(h =>
      `<div class="hist"><b>${esc(h.med)}</b><br>${esc(h.dose)}<div class="hist-meta">${esc(h.age)} • ${esc(h.wt)} kg • ${esc(h.ts || '')}</div></div>`
    ).join('');
  });

  $('#histX').addEventListener('click', () => $('#histModal').classList.remove('active'));
  $('#histClr').addEventListener('click', () => {
    hist = [];
    saveState('phc_hist', hist);
    $('#histList').innerHTML = '<p class="empty">History cleared.</p>';
  });

  $('#favBtn').addEventListener('click', () => {
    $('#favModal').classList.add('active');
    const fl = $('#favList');
    const fm = D.MEDS.filter(m => favs.includes(m.id));
    fl.innerHTML = '';
    if (!fm.length) {
      fl.innerHTML = '<p class="empty">No favorites yet. Tap ☆ on any medication to add it.</p>';
      return;
    }
    fm.forEach(m => {
      const div = document.createElement('div');
      div.className = 'hist';
      div.style.cursor = 'pointer';
      div.innerHTML = `<b>${esc(m.sn || m.nm)}</b> — ${esc(m.cat)}`;
      div.addEventListener('click', () => {
        $('#srcBox').value = m.sn || m.nm;
        $('#favModal').classList.remove('active');
        render();
      });
      fl.appendChild(div);
    });
  });

  $('#favX').addEventListener('click', () => $('#favModal').classList.remove('active'));

  document.querySelectorAll('.modal').forEach(mod => {
    mod.addEventListener('click', e => {
      if (e.target === mod) mod.classList.remove('active');
    });
  });

  const verEl = $('#verInfo');
  if (verEl) {
    verEl.textContent = `v${D.APP_VERSION} (Reviewed ${D.APP_REVIEW_DATE}) • BNFC • Lexicomp Pediatric • Wasfaty`;
  }

  render();
})();
