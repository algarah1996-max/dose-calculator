'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../dosing.js');

function medById(id) {
  const m = D.MEDS.find(x => x.id === id);
  assert.ok(m, `Medication ${id} must exist`);
  return m;
}

test('Input validation rejects out-of-range and malformed values', () => {
  assert.equal(D.validateInputs(6, 0, 20).valid, true);
  assert.equal(D.validateInputs(6, 0, 0).valid, false);
  assert.equal(D.validateInputs(6, 0, -5).valid, false);
  assert.equal(D.validateInputs(6, 0, 200).valid, false);
  assert.equal(D.validateInputs(6, 12, 20).valid, false);
  assert.equal(D.validateInputs(-1, 0, 20).valid, false);
  assert.equal(D.validateInputs(19, 0, 60).valid, false);
  assert.equal(D.validateInputs(18, 1, 60).valid, false);

  const neo = D.validateInputs(0, 0, 3.5);
  assert.equal(neo.valid, true);
  assert.equal(neo.isNeonate, true);
  assert.ok(neo.warnings.some(w => w.includes('Neonate')));

  const heavy = D.validateInputs(16, 0, 80);
  assert.equal(heavy.valid, true);
  assert.ok(heavy.warnings.some(w => w.includes('50 kg')));
});

test('Neonate (<1 month) blocks routine oral drugs but allows Saline, Vitamin D, and precision Epinephrine IM', () => {
  for (const id of ['p120', 'p160', 'ps100', 'ps125', 'amx', 'aug', 'met', 'pred', 'fed', 'fep']) {
    const res = D.calcDose(medById(id), 0, 3.5);
    assert.equal(res.status, 'bad', `${id} must be blocked in neonates`);
    assert.match(res.badge, /Neonate/i);
  }

  assert.equal(D.calcDose(medById('sal'), 0, 3.5).status, 'warn');
  assert.equal(D.calcDose(medById('vdd'), 0, 3.5).status, 'ok');

  const epi = D.calcDose(medById('epi'), 0, 3.5);
  assert.equal(epi.status, 'warn');
  assert.match(epi.regimens[0].doseText, /0\.04 mg IM/);
  const epiMl = D.computeRegimenMl(epi.regimens[0], medById('epi').conc[0]);
  assert.equal(epiMl.mlText, '0.04 mL');
});

test('Epinephrine IM maintains 0.01 mL/kg 2-decimal precision and proper 0.30 / 0.50 mg caps', () => {
  const epiMed = medById('epi');
  const conc = epiMed.conc[0];
  const cases = [
    { w: 4, mg: '0.04 mg IM', ml: '0.04 mL' },
    { w: 6, mg: '0.06 mg IM', ml: '0.06 mL' },
    { w: 10, mg: '0.10 mg IM', ml: '0.10 mL' },
    { w: 15, mg: '0.15 mg IM', ml: '0.15 mL' },
    { w: 20, mg: '0.20 mg IM', ml: '0.20 mL' },
    { w: 29, mg: '0.29 mg IM', ml: '0.29 mL' },
    { w: 30, mg: '0.30 mg IM', ml: '0.30 mL' },
    { w: 50, mg: '0.50 mg IM', ml: '0.50 mL' },
    { w: 80, mg: '0.50 mg IM (max)', ml: '0.50 mL' }
  ];
  for (const c of cases) {
    const res = D.calcDose(epiMed, 72, c.w);
    assert.equal(res.regimens[0].doseText, c.mg, `Epi mg mismatch at ${c.w} kg`);
    const ml = D.computeRegimenMl(res.regimens[0], conc);
    assert.equal(ml.mlText, c.ml, `Epi mL mismatch at ${c.w} kg`);
  }
});

test('Paracetamol & Ibuprofen enforce max single and daily caps in heavy adolescents', () => {
  const p120 = medById('p120');
  const resP80 = D.calcDose(p120, 192, 80);
  assert.equal(resP80.regimens[0].mgLow, 800);
  assert.equal(resP80.regimens[0].mgHigh, 1000);
  assert.match(resP80.dailyMaxText, /4000 mg\/day/);

  const resP110 = D.calcDose(p120, 204, 110);
  assert.equal(resP110.regimens[0].mgLow, 1000);
  assert.equal(resP110.regimens[0].mgHigh, 1000);

  const ibs = medById('ibs');
  const resI80 = D.calcDose(ibs, 192, 80);
  assert.equal(resI80.regimens[0].mgLow, 400);
  assert.equal(resI80.regimens[0].mgHigh, 400);
  assert.match(resI80.dailyMaxText, /1200 mg\/day/);
});

test('Suppositories do NOT force overdose in small infants and cap high weights', () => {
  // 5 kg infant with 125 mg supp -> 25 mg/kg (>20 mg/kg) MUST be blocked
  const ps125 = medById('ps125');
  assert.equal(D.calcDose(ps125, 3, 5).status, 'bad');
  // 10 kg infant -> 100-150 mg -> 1 supp (125 mg) OK
  const res10 = D.calcDose(ps125, 12, 10);
  assert.equal(res10.status, 'ok');
  assert.match(res10.regimens[0].doseText, /1 supp \(125 mg\)/);

  // Diclofenac blocked <1y and blocked <10 kg
  const dic = medById('dic');
  assert.equal(D.calcDose(dic, 8, 9).status, 'bad');
  assert.equal(D.calcDose(dic, 14, 8).status, 'bad');
  // 80 kg teen -> capped at 50 mg/dose (4 supp) and 150 mg/day (12 supp)
  const dic80 = D.calcDose(dic, 192, 80);
  assert.match(dic80.dailyMaxText, /12 supp\/day \(150 mg\/day\)/);
});

test('Ondansetron <8 kg calculates exact mg and mL (fixes 0.25 mL regex bug)', () => {
  const ond = medById('ond');
  const res = D.calcDose(ond, 8, 7);
  assert.equal(res.status, 'warn');
  assert.equal(res.regimens[0].mgLow, 1.1);
  const ml = D.computeRegimenMl(res.regimens[0], ond.conc[0]);
  assert.equal(ml.mlText, '1.4 mL'); // 1.1 / 0.8 = 1.375 -> 1.4 mL
  assert.notEqual(ml.mlText, '0.25 mL');
});

test('Salbutamol Nebulizer outputs single consistent mL per concentration', () => {
  const salb = medById('salb_n');
  const res = D.calcDose(salb, 72, 20); // 0.15 * 20 = 3.0 mg
  assert.equal(res.regimens[0].mgLow, 3);
  const ml5 = D.computeRegimenMl(res.regimens[0], salb.conc[0]); // 5 mg/mL
  assert.equal(ml5.mlText, '0.6 mL');
  const mlNeb = D.computeRegimenMl(res.regimens[0], salb.conc[1]); // 1 mg/mL
  assert.equal(mlNeb.mlText, '3.0 mL');
});

test('Prednisolone supports selectable 15 mg/5mL vs 5 mg/5mL and age-appropriate cap', () => {
  const pred = medById('pred');
  const res20 = D.calcDose(pred, 72, 20);
  assert.equal(D.computeRegimenMl(res20.regimens[0], pred.conc[0]).mlText, '6.5 mL'); // 20 / 3 = 6.67 -> 6.5 mL
  assert.equal(D.computeRegimenMl(res20.regimens[0], pred.conc[1]).mlText, '20 mL');  // 20 / 1 = 20 mL

  // Max 40 mg <12y, max 50 mg >=12y
  assert.equal(D.calcDose(pred, 120, 60).regimens[0].mgLow, 40);
  assert.equal(D.calcDose(pred, 168, 60).regimens[0].mgLow, 50);
});

test('Co-amoxiclav separates 4:1 standard (q8h) from 7:1/14:1 high-dose (q12h)', () => {
  const aug = medById('aug');
  const res = D.calcDose(aug, 72, 20);
  assert.equal(res.regimens.length, 2);
  const std = res.regimens[0];
  const high = res.regimens[1];

  assert.equal(std.concGroup, 'standard');
  assert.match(std.doseText, /q8h/);
  assert.equal(high.concGroup, 'high');
  assert.match(high.doseText, /q12h/);
  assert.equal(high.mgLow, 875); // 90*20/2 = 900 -> capped at 875 mg q12h

  const stdConc = aug.conc.find(c => c.id === '156_4to1');
  const highConc = aug.conc.find(c => c.id === '457_7to1');
  assert.equal(D.computeRegimenMl(std, stdConc).mlText, '10.5 mL'); // 266.7 / 25 = 10.67 -> 10.5 mL
  assert.equal(D.computeRegimenMl(high, highConc).mlText, '11 mL');  // 875 / 80 = 10.94 -> 11 mL
});

test('Fenistil enforces strict SmPC age caps even in heavy children', () => {
  const fen = medById('fen');
  // 8 months, 18 kg -> capped at 10 drops TID
  assert.match(D.calcDose(fen, 8, 18).regimens[0].doseText, /10 drops TID/);
  // 2 years (24m), 30 kg -> capped at 15 drops TID
  assert.match(D.calcDose(fen, 24, 30).regimens[0].doseText, /15 drops TID/);
  // 11 years (132m), 50 kg -> capped at 20 drops TID
  assert.match(D.calcDose(fen, 132, 50).regimens[0].doseText, /20 drops TID/);
});

test('Metoclopramide IM is contraindicated <1y, uses 0.1-0.15 mg/kg with 2-decimal mL and strict caps', () => {
  const metoc = medById('metoc_im');
  const conc = metoc.conc[0]; // 5 mg/mL (10 mg/2mL)

  // Strictly blocked <1 year
  assert.equal(D.calcDose(metoc, 0, 3.5).status, 'bad');
  assert.equal(D.calcDose(metoc, 11, 9).status, 'bad');

  // 10 kg (1y): 1.0–1.5 mg = 0.20–0.30 mL; max daily 5.0 mg/day
  const res10 = D.calcDose(metoc, 12, 10);
  assert.equal(res10.status, 'warn');
  assert.equal(res10.regimens[0].mgLow, 1);
  assert.equal(res10.regimens[0].mgHigh, 1.5);
  assert.equal(D.computeRegimenMl(res10.regimens[0], conc).mlText, '0.20–0.30 mL');
  assert.match(res10.dailyMaxText, /5\.0 mg\/day/);

  // 20 kg (6y): 2.0–3.0 mg = 0.40–0.60 mL; max daily 10.0 mg/day
  const res20 = D.calcDose(metoc, 72, 20);
  assert.equal(D.computeRegimenMl(res20.regimens[0], conc).mlText, '0.40–0.60 mL');
  assert.match(res20.dailyMaxText, /10\.0 mg\/day/);

  // 80 kg (16y): capped at 10 mg/dose (1.60–2.00 mL) and 30.0 mg/day
  const res80 = D.calcDose(metoc, 192, 80);
  assert.equal(res80.regimens[0].mgLow, 8);
  assert.equal(res80.regimens[0].mgHigh, 10);
  assert.equal(D.computeRegimenMl(res80.regimens[0], conc).mlText, '1.60–2.00 mL');
  assert.match(res80.dailyMaxText, /30\.0 mg\/day/);
});

test('Domperidone is strictly restricted to >=12y AND >=35 kg', () => {
  const dom = medById('dom');
  assert.equal(D.calcDose(dom, 120, 40).status, 'bad'); // <12y
  assert.equal(D.calcDose(dom, 144, 32).status, 'bad'); // >=12y but <35 kg
  const ok = D.calcDose(dom, 156, 45);
  assert.equal(ok.status, 'warn');
  assert.equal(ok.regimens[0].mgLow, 10);
});

test('Metronidazole Giardia uses 5 mg/kg q8h (15 mg/kg/d) and both regimens yield mL', () => {
  const met = medById('met');
  const res = D.calcDose(met, 72, 20);
  assert.equal(res.regimens[0].mgLow, 100); // 5 * 20 = 100 mg q8h
  assert.equal(res.regimens[1].mgLow, 150); // 7.5 * 20 = 150 mg q8h
  assert.equal(res.regimens[1].mgHigh, 200); // 10 * 20 = 200 mg q8h
  assert.equal(D.computeRegimenMl(res.regimens[0], met.conc[0]).mlText, '4 mL');
  assert.equal(D.computeRegimenMl(res.regimens[1], met.conc[0]).mlText, '6–8 mL');
});

test('Iron caps daily elemental iron and computes mL for both Treatment & Prevention', () => {
  const fed = medById('fed');
  const res80 = D.calcDose(fed, 192, 80);
  assert.equal(res80.regimens[0].mgHigh, 150); // Treatment capped at 150 mg/day
  assert.equal(res80.regimens[1].mgHigh, 30);  // Prevention capped at 30 mg/day

  const res6 = D.calcDose(fed, 6, 6);
  // Treatment: 18-36 mg / 25 = 0.72-1.44 -> 0.7-1.4 mL
  assert.equal(D.computeRegimenMl(res6.regimens[0], fed.conc[0]).mlText, '0.7–1.4 mL');
  // Prevention: 6-12 mg / 25 = 0.24-0.48 -> 0.2-0.5 mL
  assert.equal(D.computeRegimenMl(res6.regimens[1], fed.conc[0]).mlText, '0.2–0.5 mL');
});

test('Age boundary at exactly 12y (144 mo) matches 6-12y for Chlorpheniramine and Hyoscine', () => {
  assert.equal(D.calcDose(medById('chl'), 144, 40).regimens[0].mgLow, 2);
  assert.equal(D.calcDose(medById('chl'), 145, 40).regimens[0].mgLow, 4);
  assert.equal(D.calcDose(medById('hyo'), 144, 40).regimens[0].mgLow, 5);
  assert.equal(D.calcDose(medById('hyo'), 145, 40).regimens[0].mgLow, 10);
});

test('Exhaustive sweep: all medications produce valid non-NaN output across 10 clinical profiles', () => {
  const profiles = [
    { am: 0, w: 3.5 },
    { am: 4, w: 6 },
    { am: 8, w: 7 },
    { am: 12, w: 10 },
    { am: 36, w: 15 },
    { am: 72, w: 20 },
    { am: 108, w: 30 },
    { am: 132, w: 45 },
    { am: 144, w: 32 },
    { am: 192, w: 80 }
  ];
  for (const p of profiles) {
    for (const med of D.MEDS) {
      const res = D.calcDose(med, p.am, p.w);
      assert.ok(['ok', 'warn', 'bad'].includes(res.status), `Invalid status for ${med.id}`);
      assert.ok(res.regimens && res.regimens.length > 0, `No regimens for ${med.id}`);
      for (const reg of res.regimens) {
        assert.ok(reg.doseText && !reg.doseText.includes('NaN') && !reg.doseText.includes('undefined'),
          `Bad doseText for ${med.id} at ${p.am}m/${p.w}kg: ${reg.doseText}`);
        if (med.conc && med.conc.length && res.status !== 'bad' && reg.mlMode !== 'none') {
          const pool = reg.concGroup ? med.conc.filter(c => c.group === reg.concGroup) : med.conc;
          for (const c of pool) {
            const ml = D.computeRegimenMl(reg, c);
            if (ml) {
              assert.ok(!ml.mlText.includes('NaN') && !ml.mlText.includes('undefined') && ml.mlText !== '0 mL',
                `Bad mL for ${med.id} (${c.l}) at ${p.am}m/${p.w}kg: ${ml.mlText}`);
            }
          }
        }
      }
    }
  }
});
