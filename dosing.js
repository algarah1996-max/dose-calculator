/* PHC Pediatric Dose & Formulary — Pure Clinical Dosing Engine
   Version: 2.0 (2026-12-19)
   References: BNFC, Lexicomp Pediatric, Saudi PHC / Wasfaty Formulary
   Zero DOM dependencies — shared by browser UI and Node unit tests. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.PHCDosing = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const APP_VERSION = '2.1.0';
  const APP_REVIEW_DATE = '2026-12-19';

  const CATS = [
    'Emergency',
    'Asthma',
    'Antihistamines',
    'Cough & Cold',
    'ENT',
    'GI',
    'Antibiotics',
    'Pain/Fever',
    'Vitamins'
  ];

  const ICOS = {
    'Emergency': '🚨',
    'Asthma': '💨',
    'Antihistamines': '🤧',
    'Cough & Cold': '🤒',
    'ENT': '👂',
    'GI': '🏥',
    'Antibiotics': '💊',
    'Pain/Fever': '🌡️',
    'Vitamins': '🧴'
  };

  const MEDS = [
    {
      id: 'epi',
      cat: 'Emergency',
      nm: 'Epinephrine IM (1 mg/mL, 1:1000)',
      sn: 'Epinephrine IM',
      was: false,
      ind: 'Anaphylaxis',
      ci: 'None in life-threatening anaphylaxis',
      mth: 'epi',
      minM: 0,
      maxM: 216,
      frq: 'q5–15 min PRN',
      note: '0.01 mg/kg IM (0.01 mL/kg of 1 mg/mL [1:1000]). Max 0.3 mg (<30 kg) or 0.5 mg (≥30 kg). Draw in 1 mL syringe.',
      tips: '⚠️ IM anterolateral thigh ONLY (NEVER IV bolus). Observe 4–6h.',
      se: 'Tachycardia, tremor, pallor, anxiety',
      conc: [{ id: '1mgml', l: '1 mg/mL (1:1000)', c: 1 }]
    },
    {
      id: 'dex',
      cat: 'Emergency',
      nm: 'Dexamethasone (Croup)',
      sn: 'Dexamethasone',
      was: false,
      ind: 'Croup (laryngotracheobronchitis)',
      ci: 'Systemic fungal infection, live vaccines',
      mth: 'dex',
      minM: 3,
      maxM: 144,
      frq: 'Single dose',
      note: 'Mild–Mod: 0.15 mg/kg (max 10 mg) | Severe: 0.6 mg/kg (max 10 mg; some protocols allow up to 16 mg).',
      tips: 'PO preferred. Verify concentration carefully (oral elixir vs IV ampoule given PO). Effect lasts 24–72h.',
      se: 'Transient irritability, GI upset',
      conc: [
        { id: '2mg5ml', l: '2 mg/5mL oral solution', c: 0.4 },
        { id: '4mgml', l: '4 mg/mL (IV ampoule PO)', c: 4 }
      ]
    },
    {
      id: 'salb_n',
      cat: 'Asthma',
      nm: 'Salbutamol Nebulizer',
      sn: 'Salbutamol Neb',
      was: true,
      ind: 'Acute asthma, bronchospasm',
      ci: 'Hypersensitivity',
      mth: 'salb_n',
      minM: 1,
      maxM: 216,
      frq: 'q20min ×3, then q1–4h PRN',
      note: '0.15 mg/kg/dose (min 2.5 mg, max 5 mg). Standard practice: <5y 2.5 mg, ≥5y 2.5–5 mg. Dilute respirator solution to 3–4 mL with NS.',
      tips: '⚠️ Monitor HR. Use oxygen-driven nebulizer in severe asthma. Rarely effective in bronchiolitis <1y.',
      se: 'Tachycardia, tremor, hypokalemia',
      conc: [
        { id: '5mgml', l: '5 mg/mL respirator soln', c: 5 },
        { id: '2.5neb', l: '2.5 mg/2.5mL nebule (1 mg/mL)', c: 1 },
        { id: '5neb', l: '5 mg/2.5mL nebule (2 mg/mL)', c: 2 }
      ]
    },
    {
      id: 'salb_m',
      cat: 'Asthma',
      nm: 'Salbutamol MDI (100 mcg/puff)',
      sn: 'Salbutamol MDI',
      was: true,
      ind: 'Mild–moderate acute asthma / PRN reliever',
      ci: 'Hypersensitivity',
      mth: 'salb_m',
      minM: 1,
      maxM: 216,
      frq: 'q4–6h PRN (acute: q20min ×3)',
      note: '100 mcg/puff. ALWAYS use spacer (with mask if <4y). Acute mild–moderate: 2–10 puffs depending on age/severity.',
      tips: '✓ Spacer + MDI is as effective as nebulizer for mild–moderate exacerbations.',
      se: 'Tachycardia, tremor'
    },
    {
      id: 'ipra',
      cat: 'Asthma',
      nm: 'Ipratropium Nebulizer',
      sn: 'Ipratropium Neb',
      was: false,
      ind: 'Moderate–severe acute asthma (add-on to salbutamol)',
      ci: 'Atropine/ipratropium allergy',
      mth: 'ipra',
      minM: 1,
      maxM: 216,
      frq: 'q20min ×3 (first hour only)',
      note: '<6y: 250 mcg | ≥6y: 500 mcg. Mix with salbutamol in nebulizer chamber.',
      tips: 'First 3 doses only; no proven benefit from routine continued dosing after initial resuscitation.',
      se: 'Dry mouth, blurred vision if mist enters eyes'
    },
    {
      id: 'pred',
      cat: 'Asthma',
      nm: 'Prednisolone Oral',
      sn: 'Prednisolone',
      was: true,
      ind: 'Acute asthma exacerbation, croup, severe allergic reactions',
      ci: 'Systemic fungal infection, active varicella',
      mth: 'pred',
      minM: 1,
      maxM: 216,
      frq: 'Once daily × 3–5 days',
      note: '1–2 mg/kg/day (calculated at 1 mg/kg/day; max 40 mg/day <12y, max 50 mg/day ≥12y).',
      tips: '⚠️ Double-check syrup strength (15 mg/5mL vs 5 mg/5mL)! Give in morning with food. No taper needed if ≤7 days.',
      se: 'Hyperactivity, mood changes, increased appetite, GI upset',
      conc: [
        { id: '15mg5ml', l: '15 mg/5mL (3 mg/mL)', c: 3 },
        { id: '5mg5ml', l: '5 mg/5mL (1 mg/mL)', c: 1 }
      ]
    },
    {
      id: 'mont',
      cat: 'Asthma',
      nm: 'Montelukast',
      sn: 'Montelukast',
      was: true,
      ind: 'Asthma controller, allergic rhinitis',
      ci: 'Hypersensitivity',
      mth: 'mont',
      minM: 6,
      maxM: 216,
      frq: 'Once daily (evening)',
      note: '6mo–5y: 4 mg granules/chewable | 6–14y: 5 mg chewable | ≥15y: 10 mg tablet.',
      tips: '⚠️ FDA Boxed Warning: neuropsychiatric events (agitation, sleep disturbance, mood changes). NOT for acute attacks.',
      se: 'Headache, abdominal pain, neuropsychiatric effects'
    },
    {
      id: 'bud_f',
      cat: 'Asthma',
      nm: 'Budesonide/Formoterol 160/4.5 mcg',
      sn: 'Symbicort MART',
      was: true,
      ind: 'Asthma MART/AIR therapy (≥6y per GINA)',
      ci: '<6y',
      mth: 'fix',
      minM: 72,
      maxM: 216,
      frq: 'BID + PRN (MART)',
      fix: '6–11y: 1 puff BID + PRN (use 80/4.5 mcg preferred; max 8 puffs/day) | ≥12y: 1–2 puffs BID + PRN (max 12 puffs/day)',
      tips: '✓ Controller + reliever. Rinse mouth and spit after maintenance doses.'
    },
    {
      id: 'flut_s',
      cat: 'Asthma',
      nm: 'Fluticasone/Salmeterol 125/25 mcg',
      sn: 'Seretide',
      was: true,
      ind: 'Asthma maintenance (≥6y)',
      ci: '<6y, acute bronchospasm',
      mth: 'fix',
      minM: 72,
      maxM: 216,
      frq: 'BID',
      fix: '1 puff BID via spacer. Must carry separate SABA reliever.',
      tips: '⚠️ NOT for acute relief. Rinse mouth after use.'
    },
    {
      id: 'cet',
      cat: 'Antihistamines',
      nm: 'Cetirizine',
      sn: 'Cetirizine',
      was: false,
      ind: 'Allergic rhinitis, urticaria',
      ci: '<2y (per local PHC protocol; FDA allows ≥6mo 2.5 mg)',
      mth: 'cet',
      minM: 24,
      maxM: 216,
      frq: 'Once daily',
      note: '2–5y: 2.5–5 mg daily | ≥6y: 5–10 mg daily.',
      tips: '⚠️ Not enabled <2y in this PHC protocol (verify local guideline or use Fenistil if essential).',
      se: 'Mild drowsiness, dry mouth',
      conc: [{ id: '5mg5ml', l: '5 mg/5mL (1 mg/mL)', c: 1 }]
    },
    {
      id: 'lor',
      cat: 'Antihistamines',
      nm: 'Loratadine',
      sn: 'Loratadine',
      was: false,
      ind: 'Allergic rhinitis, urticaria',
      ci: '<2y',
      mth: 'lor',
      minM: 24,
      maxM: 216,
      frq: 'Once daily',
      note: '2–5y (or <30 kg): 5 mg daily | ≥6y (and ≥30 kg): 10 mg daily.',
      tips: 'Non-sedating 2nd-generation antihistamine.',
      se: 'Headache, rare fatigue',
      conc: [{ id: '5mg5ml', l: '5 mg/5mL (1 mg/mL)', c: 1 }]
    },
    {
      id: 'chl',
      cat: 'Antihistamines',
      nm: 'Chlorpheniramine',
      sn: 'Chlorpheniramine',
      was: true,
      ind: 'Allergic reactions, pruritus (short-term)',
      ci: '<1y, MAOIs',
      mth: 'chl',
      minM: 12,
      maxM: 216,
      frq: 'q4–6h PRN (1–2y: BID only)',
      note: '1–2y: 1 mg BID (max 2 mg/day) | 2–5y: 1 mg q4–6h (max 6 mg/day) | 6–12y: 2 mg q4–6h (max 12 mg/day) | >12y: 4 mg q4–6h (max 24 mg/day).',
      tips: '⚠️ SEDATING (1st generation). Prefer 2nd-generation antihistamine where appropriate. May cause paradoxical excitation.',
      se: 'Sedation, dry mouth, paradoxical agitation',
      conc: [{ id: '2mg5ml', l: '2 mg/5mL (0.4 mg/mL)', c: 0.4 }]
    },
    {
      id: 'fen',
      cat: 'Antihistamines',
      nm: 'Fenistil (Dimethindene Drops 1 mg/mL)',
      sn: 'Fenistil Drops',
      was: false,
      ind: 'Pruritus / allergic conditions (≥1 month)',
      ci: '<1 month, premature infants',
      mth: 'fen',
      minM: 1,
      maxM: 144,
      frq: 'TID (divided into 3 doses)',
      note: '2 drops/kg/day ÷ TID (1 drop = 0.05 mg). Strict SmPC max caps: 1–11mo max 10 drops TID (30/d); 1–3y max 15 drops TID (45/d); 3–12y max 20 drops TID (60/d). Max 14 days.',
      tips: '⚠️ <1y: SLEEP APNEA risk — use ONLY if clinically essential. Do not heat drops.',
      se: 'Drowsiness, fatigue, dry mouth'
    },
    {
      id: 'dph',
      cat: 'Cough & Cold',
      nm: 'Diphenhydramine + Menthol Syrup',
      sn: 'Diphenhydramine Cough',
      was: true,
      ind: 'Dry cough (⚠️ NOT recommended <6y)',
      ci: '<6y, acute asthma, productive cough',
      mth: 'dph',
      minM: 72,
      maxM: 216,
      frq: 'q6–8h PRN',
      note: 'Diphenhydramine 1.4 mg/mL + Menthol. Honey (≥1y) & fluids preferred for acute viral cough.',
      tips: '⚠️ SEDATING. Contraindicated/not recommended <6y. Limited evidence in viral cough.',
      se: 'Sedation, anticholinergic effects'
    },
    {
      id: 'tri',
      cat: 'Cough & Cold',
      nm: 'Triprolidine / DM / Pseudoephedrine',
      sn: 'Triprolidine Combo',
      was: true,
      ind: 'Cough + congestion (⚠️ NOT recommended <6y)',
      ci: '<6y, MAOIs, hypertension, cardiac disease',
      mth: 'tri',
      minM: 72,
      maxM: 216,
      frq: 'q6–8h PRN (max 4/day)',
      note: 'Triprolidine 0.25 mg/mL + DM 2 mg/mL + Pseudoephedrine 6 mg/mL. Not recommended <6y.',
      tips: '⚠️ Contains sympathomimetic decongestant + sedating antihistamine. Avoid <6y.',
      se: 'Sedation, tachycardia, irritability'
    },
    {
      id: 'dxm',
      cat: 'Cough & Cold',
      nm: 'Dextromethorphan (3 mg/mL)',
      sn: 'Dextromethorphan',
      was: true,
      ind: 'Dry cough (⚠️ NOT recommended <6y)',
      ci: '<6y, MAOIs, SSRIs (serotonin risk), productive cough',
      mth: 'dxm',
      minM: 72,
      maxM: 216,
      frq: 'q6–8h PRN',
      note: '3 mg/mL syrup. Limited clinical efficacy in pediatric acute cough.',
      tips: '⚠️ NOT for <6y. Not for productive cough.',
      se: 'Dizziness, drowsiness'
    },
    {
      id: 'mom',
      cat: 'ENT',
      nm: 'Mometasone Nasal Spray 0.05% (50 mcg)',
      sn: 'Mometasone Nasal',
      was: true,
      ind: 'Allergic rhinitis',
      ci: 'Untreated localized nasal infection, <2y',
      mth: 'fix',
      minM: 24,
      maxM: 216,
      frq: 'Once daily',
      fix: '2–11y: 1 spray/nostril daily | ≥12y: 2 sprays/nostril daily',
      tips: '✓ Aim nozzle laterally away from nasal septum. Full effect takes 1–2 weeks.'
    },
    {
      id: 'flu_n',
      cat: 'ENT',
      nm: 'Fluticasone Propionate Nasal 0.05% (50 mcg)',
      sn: 'Fluticasone Nasal',
      was: true,
      ind: 'Allergic rhinitis',
      ci: 'Untreated nasal infection, <4y',
      mth: 'fix',
      minM: 48,
      maxM: 216,
      frq: 'Once daily',
      fix: '4–11y: 1 spray/nostril daily | ≥12y: 1–2 sprays/nostril daily',
      tips: 'Shake gently before use. Aim away from septum.'
    },
    {
      id: 'bud_n',
      cat: 'ENT',
      nm: 'Budesonide Nasal 64 mcg',
      sn: 'Budesonide Nasal',
      was: true,
      ind: 'Allergic rhinitis',
      ci: 'Untreated nasal infection, <6y',
      mth: 'fix',
      minM: 72,
      maxM: 216,
      frq: 'Daily–BID',
      fix: '≥6y: 1–2 sprays/nostril daily (or 1 spray/nostril BID)',
      tips: 'Prime bottle before first use.'
    },
    {
      id: 'sal',
      cat: 'ENT',
      nm: 'Saline Nasal Drops/Spray (0.9%)',
      sn: 'Saline Nasal',
      was: true,
      ind: 'Nasal congestion — SAFE all ages (including neonates)',
      ci: 'None',
      mth: 'fix',
      minM: 0,
      maxM: 216,
      frq: 'PRN',
      fix: '1–2 drops/sprays per nostril PRN',
      tips: '✓ First-line for infants & neonates, especially before feeds and sleep.'
    },
    {
      id: 'xyl',
      cat: 'ENT',
      nm: 'Xylometazoline 0.05% Pediatric',
      sn: 'Xylometazoline',
      was: true,
      ind: 'Short-term nasal congestion (MAX 3–5 days)',
      ci: '<2y (many guidelines restrict <6y), prolonged use',
      mth: 'fix',
      minM: 24,
      maxM: 216,
      frq: 'BID–TID (MAX 5 DAYS)',
      fix: '2–6y: 1–2 drops/nostril BID (max 3–5d) | >6y: 2–3 drops/nostril BID–TID (max 5d)',
      tips: '⚠️ MAX 5 DAYS to prevent rebound congestion (rhinitis medicamentosa). Prefer saline.'
    },
    {
      id: 'ond',
      cat: 'GI',
      nm: 'Ondansetron',
      sn: 'Ondansetron',
      was: false,
      ind: 'Acute gastroenteritis vomiting (to facilitate ORS)',
      ci: 'Congenital long QT, concomitant QT-prolonging drugs, <6mo',
      mth: 'ond',
      minM: 6,
      maxM: 216,
      frq: 'Single dose (max q8h if persistent)',
      note: '<8 kg: 0.15 mg/kg | 8–15 kg: 2 mg | >15–30 kg: 4 mg | >30 kg: 8 mg (max single dose 8 mg).',
      tips: '✓ ODT dissolves on tongue. Wait 15–30 min then start small frequent ORS sips.',
      se: 'Headache, transient diarrhea or constipation, QT prolongation',
      conc: [{ id: '4mg5ml', l: '4 mg/5mL (0.8 mg/mL)', c: 0.8 }]
    },
    {
      id: 'lac',
      cat: 'GI',
      nm: 'Lactulose Oral Solution (3.3g/5mL)',
      sn: 'Lactulose',
      was: true,
      ind: 'Functional constipation',
      ci: 'Galactosemia, bowel obstruction',
      mth: 'lac',
      minM: 1,
      maxM: 216,
      frq: 'Daily–BID',
      note: '1–11mo: 2.5 mL BID | 1–4y: 2.5–10 mL BID | 5–17y: 5–20 mL BID. Titrate to 1–2 soft stools/day.',
      tips: 'Onset 24–48h. Encourage fluids and dietary fiber.',
      se: 'Flatulence, abdominal cramping'
    },
    {
      id: 'metoc_im',
      cat: 'GI',
      nm: 'Metoclopramide IM (10 mg/2mL)',
      sn: 'Metoclopramide IM',
      was: false,
      ind: '⚠️ 2nd-line ONLY (established PONV / delayed CINV; NOT routine AGE vomiting — prefer ORS + Ondansetron)',
      ci: '<1 year (STRICTLY CONTRAINDICATED), GI obstruction/perforation/hemorrhage, pheochromocytoma, epilepsy, history of tardive dyskinesia',
      mth: 'metoc_im',
      minM: 12,
      maxM: 216,
      frq: 'q8h PRN (min 6h interval, max 3 doses/day) • MAX 5 days',
      note: '1–18y: 0.1–0.15 mg/kg/dose IM (max 10 mg/dose). Max daily: 0.5 mg/kg/day (max 30 mg/day). Min 6h between doses even if vomited. Draw <1 mL doses with 1 mL syringe.',
      tips: '⚠️ HIGH RISK of acute dystonic reactions / oculogyric crisis in children & young adults. Reserve as 2nd-line; keep diphenhydramine/anticholinergic available. (If IV given instead, inject slowly over ≥3 min.)',
      se: 'Acute dystonia (EPS), oculogyric crisis, drowsiness, restlessness, methemoglobinemia (infants)',
      conc: [{ id: '5mgml', l: '10 mg/2mL ampoule (5 mg/mL)', c: 5 }]
    },
    {
      id: 'dom',
      cat: 'GI',
      nm: 'Domperidone',
      sn: 'Domperidone',
      was: true,
      ind: 'Nausea/vomiting — RESTRICTED to ≥12y AND ≥35 kg ONLY',
      ci: '<12y, <35 kg, cardiac disease, QT prolongation, hepatic impairment, CYP3A4 inhibitors',
      mth: 'dom',
      minM: 144,
      maxM: 216,
      frq: 'TID before meals (MAX 1 WEEK)',
      note: '≥12y AND ≥35 kg ONLY: 10 mg TID (max 30 mg/day, max duration 7 days). Removed from pediatric <12y / <35 kg indications by EMA/MHRA/BNFC due to QT prolongation.',
      tips: '⚠️ CARDIAC/QT RISK. Do NOT use in <12y or <35 kg. Consider ORS + single-dose Ondansetron for AGE vomiting.',
      se: 'QT prolongation, arrhythmia, extrapyramidal symptoms',
      conc: [{ id: '1mgml', l: '1 mg/mL suspension', c: 1 }]
    },
    {
      id: 'hyo',
      cat: 'GI',
      nm: 'Hyoscine Butylbromide (Buscopan)',
      sn: 'Hyoscine',
      was: true,
      ind: 'Abdominal cramps / GI spasm',
      ci: '<6y, glaucoma, paralytic ileus, myasthenia gravis',
      mth: 'hyo',
      minM: 72,
      maxM: 216,
      frq: 'TID PRN',
      note: '6–12y: 5–10 mg TID | >12y: 10–20 mg TID.',
      tips: 'Rule out surgical abdomen (appendicitis/intussusception) before giving antispasmodics.',
      se: 'Dry mouth, tachycardia, constipation',
      conc: [{ id: '5mg5ml', l: '5 mg/5mL (1 mg/mL)', c: 1 }]
    },
    {
      id: 'amx',
      cat: 'Antibiotics',
      nm: 'Amoxicillin Suspension',
      sn: 'Amoxicillin',
      was: true,
      ind: '<b>Standard (45 mg/kg/d):</b> GAS pharyngitis (or 50 mg/kg OD max 1g), mild CAP<br><b>High (90 mg/kg/d):</b> AOM, bacterial sinusitis, severe CAP',
      ci: 'Penicillin allergy, infectious mononucleosis (EBV rash)',
      mth: 'amx',
      minM: 1,
      maxM: 216,
      frq: 'q8h (or q12h for high-dose AOM)',
      note: 'Standard: 45 mg/kg/day ÷ q8h (max 500 mg q8h) | High: 90 mg/kg/day ÷ q8h (max 1000 mg q8h; or 45 mg/kg q12h).',
      tips: '✓ Shake well before each dose. Refrigerate reconstituted bottle. Complete full course.',
      se: 'Diarrhea, rash',
      conc: [
        { id: '250mg5ml', l: '250 mg/5mL (50 mg/mL)', c: 50 },
        { id: '125mg5ml', l: '125 mg/5mL (25 mg/mL)', c: 25 }
      ]
    },
    {
      id: 'aug',
      cat: 'Antibiotics',
      nm: 'Co-amoxiclav (Augmentin)',
      sn: 'Co-amoxiclav',
      was: true,
      ind: '<b>Standard (4:1 ratio, q8h):</b> Animal bites, mild skin/soft tissue<br><b>High (7:1 or 14:1 ratio, q12h):</b> Resistant AOM, severe sinusitis, CAP',
      ci: 'Penicillin allergy, previous co-amoxiclav cholestatic jaundice',
      mth: 'aug',
      minM: 1,
      maxM: 216,
      frq: 'Standard: q8h | High dose: q12h',
      note: 'Dosed on AMOXICILLIN component. Standard: 40 mg/kg/day ÷ q8h (max 500 mg q8h) using 4:1 syrup. High dose: 90 mg/kg/day ÷ q12h (max 875 mg q12h) using 7:1 or 14:1 syrup ONLY to keep clavulanate <10 mg/kg/day.',
      tips: '⚠️ NEVER use 4:1 syrup (156/312) for 90 mg/kg/day (causes clavulanate diarrhea). Give WITH FOOD.',
      se: 'Diarrhea, diaper rash, nausea',
      conc: [
        { id: '156_4to1', l: '156 mg/5mL (125 amox, 4:1)', c: 25, group: 'standard' },
        { id: '312_4to1', l: '312 mg/5mL (250 amox, 4:1)', c: 50, group: 'standard' },
        { id: '457_7to1', l: '457 mg/5mL (400 amox, 7:1)', c: 80, group: 'high' },
        { id: '600_14to1', l: 'ES-600/42.9 per 5mL (14:1)', c: 120, group: 'high' }
      ]
    },
    {
      id: 'azi',
      cat: 'Antibiotics',
      nm: 'Azithromycin 200 mg/5mL',
      sn: 'Azithromycin',
      was: true,
      ind: '<b>10 mg/kg × 3d:</b> Atypical CAP, pertussis (or 5d: 10 mg/kg D1 then 5 mg/kg D2–5)<br><b>12 mg/kg × 5d:</b> GAS pharyngitis (severe PCN allergy)',
      ci: 'Macrolide allergy, QT prolongation',
      mth: 'azi',
      minM: 6,
      maxM: 216,
      frq: 'Once daily × 3 days (GAS: × 5 days)',
      note: 'Standard: 10 mg/kg/day (max 500 mg) × 3 days | GAS pharyngitis: 12 mg/kg/day (max 500 mg) × 5 days.',
      tips: '⚠️ QT risk. Not first-line for AOM or GAS unless true penicillin allergy.',
      se: 'Abdominal cramps, diarrhea, nausea',
      conc: [{ id: '200mg5ml', l: '200 mg/5mL (40 mg/mL)', c: 40 }]
    },
    {
      id: 'cef',
      cat: 'Antibiotics',
      nm: 'Cefuroxime Axetil',
      sn: 'Cefuroxime',
      was: true,
      ind: 'AOM (2nd line), bacterial sinusitis, UTI, pharyngitis',
      ci: 'Cephalosporin anaphylaxis, <3mo',
      mth: 'cef',
      minM: 3,
      maxM: 216,
      frq: 'q12h',
      note: '20–30 mg/kg/day ÷ q12h (10–15 mg/kg q12h). Max 250 mg q12h (mild/pharyngitis/UTI) or 500 mg q12h (AOM/sinusitis).',
      tips: 'Give WITH FOOD to improve absorption. Very bitter taste.',
      se: 'Diarrhea, nausea, rash',
      conc: [
        { id: '125mg5ml', l: '125 mg/5mL (25 mg/mL)', c: 25 },
        { id: '250mg5ml', l: '250 mg/5mL (50 mg/mL)', c: 50 }
      ]
    },
    {
      id: 'tmp',
      cat: 'Antibiotics',
      nm: 'TMP-SMX (Co-trimoxazole)',
      sn: 'TMP-SMX',
      was: true,
      ind: 'UTI, MRSA skin/soft-tissue infections (NOT for GAS strep)',
      ci: 'Sulfonamide allergy, G6PD deficiency, <2 months',
      mth: 'tmp',
      minM: 2,
      maxM: 216,
      frq: 'q12h',
      note: '6–12 mg TMP/kg/day ÷ q12h (3–6 mg TMP/kg q12h; max 160 mg TMP q12h = 1 DS tablet).',
      tips: '⚠️ Check G6PD history in Saudi population. Maintain good hydration; photosensitivity risk.',
      se: 'Rash, GI upset, hyperkalemia, hemolysis in G6PD',
      conc: [{ id: '40tmp5ml', l: '40 mg TMP / 5mL (8 mg/mL)', c: 8 }]
    },
    {
      id: 'met',
      cat: 'Antibiotics',
      nm: 'Metronidazole Suspension',
      sn: 'Metronidazole',
      was: true,
      ind: 'Giardiasis, amoebiasis, C. difficile, anaerobic infections',
      ci: 'First trimester pregnancy (adolescents), alcohol',
      mth: 'met',
      minM: 1,
      maxM: 216,
      frq: 'q8h',
      note: 'Giardia: 15 mg/kg/day ÷ q8h (5 mg/kg q8h, max 250 mg q8h) × 5–7d | Anaerobic / C. diff: 22.5–30 mg/kg/day ÷ q8h (7.5–10 mg/kg q8h, max 500 mg q8h).',
      tips: '⚠️ Metallic taste; dark urine benign. Avoid alcohol during and 48h after.',
      se: 'Metallic taste, nausea, dark urine',
      conc: [
        { id: '125mg5ml', l: '125 mg/5mL (25 mg/mL)', c: 25 },
        { id: '200mg5ml', l: '200 mg/5mL (40 mg/mL)', c: 40 }
      ]
    },
    {
      id: 'p120',
      cat: 'Pain/Fever',
      nm: 'Paracetamol 120 mg/5mL',
      sn: 'Paracetamol 120',
      was: true,
      ind: 'Fever, mild–moderate pain',
      ci: 'Severe hepatic impairment, <1mo (use neonatal protocol)',
      mth: 'para',
      minM: 1,
      maxM: 216,
      frq: 'q4–6h PRN (max 4 doses/day)',
      note: '10–15 mg/kg/dose (max 1000 mg/dose). Max daily: 60 mg/kg/day (1–3mo) or 75 mg/kg/day (≥3mo), never >4000 mg/day.',
      tips: '⚠️ Check all other OTC syrups for hidden paracetamol. Verify bottle strength (120 vs 160 vs 250 mg/5mL).',
      se: 'Hepatotoxicity in overdose',
      conc: [{ id: '120mg5ml', l: '120 mg/5mL (24 mg/mL)', c: 24 }]
    },
    {
      id: 'p160',
      cat: 'Pain/Fever',
      nm: 'Paracetamol 160 mg/5mL SF',
      sn: 'Paracetamol 160 SF',
      was: true,
      ind: 'Fever, mild–moderate pain (sugar-free)',
      ci: 'Severe hepatic impairment, <1mo (use neonatal protocol)',
      mth: 'para',
      minM: 1,
      maxM: 216,
      frq: 'q4–6h PRN (max 4 doses/day)',
      note: '10–15 mg/kg/dose (max 1000 mg/dose). Max daily: 60 mg/kg/day (1–3mo) or 75 mg/kg/day (≥3mo), never >4000 mg/day.',
      tips: '✓ Sugar-free. Higher concentration than 120 mg/5mL — double-check volume.',
      se: 'Hepatotoxicity in overdose',
      conc: [{ id: '160mg5ml', l: '160 mg/5mL (32 mg/mL)', c: 32 }]
    },
    {
      id: 'ps100',
      cat: 'Pain/Fever',
      nm: 'Paracetamol Supp 100 mg',
      sn: 'Paracetamol Supp 100',
      was: true,
      ind: 'Fever / pain when unable to tolerate oral',
      ci: 'Rectal pathology, severe hepatic impairment, <1mo',
      mth: 'paras',
      suppMg: 100,
      minM: 1,
      maxM: 216,
      frq: 'q4–6h PRN (max 4 doses/day)',
      note: '10–15 mg/kg/dose (max 1000 mg/dose). Do NOT split suppositories; use oral syrup if 1 suppository exceeds safe mg/kg.',
      tips: '✓ Moisten tip with water before insertion. Prefer oral route whenever tolerated.'
    },
    {
      id: 'ps125',
      cat: 'Pain/Fever',
      nm: 'Paracetamol Supp 125 mg',
      sn: 'Paracetamol Supp 125',
      was: true,
      ind: 'Fever / pain when unable to tolerate oral',
      ci: 'Rectal pathology, severe hepatic impairment, <1mo',
      mth: 'paras',
      suppMg: 125,
      minM: 1,
      maxM: 216,
      frq: 'q4–6h PRN (max 4 doses/day)',
      note: '10–15 mg/kg/dose (max 1000 mg/dose). Do NOT give to infants where 125 mg exceeds 20 mg/kg (<6.3 kg).',
      tips: '✓ Store cool / refrigerate if needed. Prefer oral route whenever tolerated.'
    },
    {
      id: 'ibs',
      cat: 'Pain/Fever',
      nm: 'Ibuprofen 100 mg/5mL Syrup',
      sn: 'Ibuprofen Syrup',
      was: true,
      ind: 'Fever, pain, inflammation',
      ci: '<6 months, dehydration, renal impairment, GI bleeding, varicella',
      mth: 'ibu',
      minM: 6,
      maxM: 216,
      frq: 'q6–8h PRN (max 3–4 doses/day)',
      note: '5–10 mg/kg/dose (max 400 mg/dose for fever/pain). Max daily: 40 mg/kg/day (max 1200 mg/day OTC / 2400 mg/day Rx).',
      tips: '✓ Give with food. Avoid in dehydrated or vomiting children (AKI risk).',
      se: 'GI irritation, AKI if dehydrated',
      conc: [{ id: '100mg5ml', l: '100 mg/5mL (20 mg/mL)', c: 20 }]
    },
    {
      id: 'ibt',
      cat: 'Pain/Fever',
      nm: 'Ibuprofen 400 mg Tablet',
      sn: 'Ibuprofen 400 Tab',
      was: true,
      ind: 'Fever, pain (≥12y)',
      ci: '<12y, GI bleeding, dehydration, renal disease',
      mth: 'fix',
      minM: 144,
      maxM: 216,
      frq: 'q6–8h PRN',
      fix: '200–400 mg q6–8h PRN (max 1200 mg/day OTC)',
      tips: '✓ Give with food.'
    },
    {
      id: 'dic',
      cat: 'Pain/Fever',
      nm: 'Diclofenac Supp 12.5 mg',
      sn: 'Diclofenac Supp',
      was: true,
      ind: 'Moderate–severe inflammatory/post-op pain (≥1y; NOT routine fever)',
      ci: '<1 year, <10 kg (for 12.5 mg supp), GI bleeding, dehydration, renal disease, asthma (NSAID-sensitive)',
      mth: 'dic',
      suppMg: 12.5,
      minM: 12,
      maxM: 216,
      frq: 'BID–TID (MAX 3 days)',
      note: '0.5–1 mg/kg/dose (max 50 mg/dose). Max daily: 3 mg/kg/day (max 150 mg/day). Reserve for moderate–severe pain; NOT first-line antipyretic.',
      tips: '⚠️ Reserve for moderate–severe pain only. MAX 3 days. Avoid in dehydration.',
      se: 'GI bleeding, AKI, rectal irritation'
    },
    {
      id: 'vdd',
      cat: 'Vitamins',
      nm: 'Vitamin D3 Drops 2800 IU/mL',
      sn: 'Vitamin D Drops',
      was: true,
      ind: '<b>Prevention (4 drops = 400 IU):</b> All breastfed infants & formula <1 L/day<br><b>Treatment:</b> By 25-OH-D level',
      ci: 'Hypercalcemia, hypervitaminosis D',
      mth: 'vitd',
      minM: 0,
      maxM: 216,
      frq: 'Once daily',
      note: '<b>Each drop ≈ 100 IU</b><br><b>Prevention:</b> 400 IU (4 drops) daily (<1y); 400–600 IU (≥1y)<br><b>Treatment (by level):</b><br>• 20–29 ng/mL: 1000–2000 IU/day<br>• 10–19 ng/mL: 2000–4000 IU/day<br>• <10 ng/mL: 50,000 IU/wk × 6–8 wk (verify age protocol)',
      tips: '✓ Give with a fatty meal. Recheck 25-OH-D in 3 months after treatment.'
    },
    {
      id: 'vdc',
      cat: 'Vitamins',
      nm: 'Vitamin D3 Capsules',
      sn: 'Vitamin D Caps',
      was: true,
      ind: 'Treatment of documented deficiency (≥6y)',
      ci: 'Hypercalcemia, <6y',
      mth: 'fix',
      minM: 72,
      maxM: 216,
      frq: 'As directed',
      fix: '20–29 ng/mL: 1000–2000 IU daily | 10–19: 50,000 IU weekly × 6 wk | <10: 50,000 IU weekly × 8 wk | Maint: 600–1000 IU daily',
      tips: '⚠️ 50,000 IU weekly is for documented deficiency treatment ONLY.'
    },
    {
      id: 'fed',
      cat: 'Vitamins',
      nm: 'Ferrous Sulfate Drops 25 mg Fe/mL',
      sn: 'Iron Drops (25 mg/mL)',
      was: true,
      ind: '<b>Treatment:</b> Iron deficiency anemia<br><b>Prevention:</b> Preterm, LBW, exclusively breastfed >4mo',
      ci: 'Hemochromatosis, hemolytic anemia (e.g. thalassemia without proven IDA)',
      mth: 'fe',
      minM: 1,
      maxM: 216,
      frq: 'Once daily or ÷ BID',
      note: 'Dosed as ELEMENTAL IRON. Treatment: 3–6 mg Fe/kg/day (max 150 mg/day) | Prevention: 1–2 mg Fe/kg/day (max 15 mg/day infants / 30 mg/day older).',
      tips: '💡 Give with vitamin C (enhances absorption); avoid milk/tea. Dark stools normal. Stains teeth — rinse/wipe.',
      se: 'Constipation, dark stools, teeth staining, GI upset',
      conc: [{ id: '25fe', l: '25 mg Fe/mL drops', c: 25 }]
    },
    {
      id: 'fep',
      cat: 'Vitamins',
      nm: 'Iron Polymaltose 10 mg Fe/mL',
      sn: 'Iron Polymaltose',
      was: true,
      ind: 'Iron deficiency anemia / prevention (better GI tolerability)',
      ci: 'Hemochromatosis, iron overload',
      mth: 'fe',
      minM: 1,
      maxM: 216,
      frq: 'Once daily or ÷ BID',
      note: 'Dosed as ELEMENTAL IRON. Treatment: 3–6 mg Fe/kg/day (max 150 mg/day) | Prevention: 1–2 mg Fe/kg/day (max 15 mg/day infants / 30 mg/day older).',
      tips: '✓ Better GI tolerance and less teeth staining; can be taken with meals.',
      se: 'Mild GI upset, dark stools',
      conc: [{ id: '10fe', l: '10 mg Fe/mL syrup', c: 10 }]
    }
  ];

  /* -------------------- Validation -------------------- */

  function validateInputs(rawAgeY, rawAgeM, rawWt) {
    const errors = [];
    const warnings = [];

    const y = rawAgeY === '' || rawAgeY === null || rawAgeY === undefined ? 0 : Number(rawAgeY);
    const m = rawAgeM === '' || rawAgeM === null || rawAgeM === undefined ? 0 : Number(rawAgeM);
    const w = rawWt === '' || rawWt === null || rawWt === undefined ? NaN : Number(rawWt);

    if (isNaN(y) || y < 0 || y > 18 || !Number.isInteger(y)) {
      errors.push('Age (years) must be a whole number between 0 and 18.');
    }
    if (isNaN(m) || m < 0 || m > 11 || !Number.isInteger(m)) {
      errors.push('Months must be a whole number between 0 and 11.');
    }

    const ageMonths = (!isNaN(y) && !isNaN(m)) ? (y * 12 + m) : NaN;
    if (!isNaN(ageMonths) && ageMonths > 216) {
      errors.push('Total age cannot exceed 18 years (216 months).');
    }

    if (isNaN(w) || w <= 0) {
      errors.push('Enter a valid weight greater than 0 kg.');
    } else if (w > 150) {
      errors.push('Weight exceeds 150 kg — verify pediatric weight input.');
    }

    const isNeonate = errors.length === 0 && ageMonths < 1;
    if (isNeonate) {
      warnings.push('Neonate (<1 month): Standard pediatric doses do NOT apply to neonates. Routine oral drugs are blocked — consult NICU / BNFC Neonatal formulary.');
    }

    if (errors.length === 0 && w >= 50) {
      warnings.push('Weight ≥50 kg: Adult maximum dose caps are enforced. In obesity, verify whether IBW/AdjBW applies for narrow-therapeutic drugs.');
    } else if (errors.length === 0 && ageMonths >= 1 && ageMonths <= 12 && w > 16) {
      warnings.push('Entered weight seems unusually high for an infant ≤12 months — please double-check weight in kg.');
    } else if (errors.length === 0 && ageMonths >= 60 && w < 10) {
      warnings.push('Entered weight seems unusually low for age ≥5 years — please double-check weight in kg.');
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
      ageYears: y,
      ageRemMonths: m,
      ageMonths: errors.length === 0 ? ageMonths : null,
      weightKg: errors.length === 0 ? w : null,
      isNeonate
    };
  }

  /* -------------------- Number Formatting -------------------- */

  function fmtMg(x, decimals) {
    if (x === null || x === undefined || isNaN(x)) return '';
    if (decimals === 2) return (Math.round(x * 100) / 100).toFixed(2);
    if (decimals === 1) return (Math.round(x * 10) / 10).toFixed(1);
    const n = Math.round(x * 10) / 10;
    if (n >= 10) return Number.isInteger(n) ? String(n) : String(Math.round(n));
    return Number.isInteger(n) ? String(n) : n.toFixed(1);
  }

  function fmtMlNum(ml, mode) {
    if (ml === null || ml === undefined || isNaN(ml) || ml <= 0) return '';
    if (mode === 'exact2') {
      return (Math.round(ml * 100) / 100).toFixed(2);
    }
    if (mode === 'exact1') {
      const v = Math.max(0.1, Math.round(ml * 10) / 10);
      return v.toFixed(1);
    }
    // Standard oral liquid syringe rounding:
    // <1 mL: 0.1 mL steps (never rounds down to 0)
    // 1 to 15 mL: 0.5 mL steps
    // >15 mL: nearest 1 mL
    if (ml < 1) {
      const v = Math.max(0.1, Math.round(ml * 10) / 10);
      return v.toFixed(1);
    }
    if (ml <= 15) {
      const v = Math.round(ml * 2) / 2;
      return Number.isInteger(v) ? String(v) : v.toFixed(1);
    }
    return String(Math.round(ml));
  }

  function computeRegimenMl(reg, conc) {
    if (!reg || reg.mlMode === 'none' || !conc || !conc.c) return null;
    if (reg.mgLow === undefined || reg.mgLow === null) return null;
    const mode = reg.mlMode || 'oral';
    const loMl = fmtMlNum(reg.mgLow / conc.c, mode);
    const hiVal = (reg.mgHigh !== undefined && reg.mgHigh !== null) ? reg.mgHigh : reg.mgLow;
    const hiMl = fmtMlNum(hiVal / conc.c, mode);
    const mlText = loMl === hiMl ? `${loMl} mL` : `${loMl}–${hiMl} mL`;
    return {
      mlText,
      concLabel: conc.l
    };
  }

  function fmtRangeMg(lo, hi, unit, decimals) {
    const a = fmtMg(lo, decimals);
    const b = fmtMg(hi, decimals);
    return a === b ? `${a} ${unit}` : `${a}–${b} ${unit}`;
  }

  /* -------------------- Core Calculation Engine -------------------- */

  function calcDose(med, ageMonths, weightKg) {
    if (weightKg === null || weightKg === undefined || isNaN(weightKg) || weightKg <= 0 || weightKg > 150) {
      return {
        status: 'bad',
        badge: 'Invalid wt',
        regimens: [{ doseText: 'Enter valid weight (0.1–150 kg)', mlMode: 'none' }]
      };
    }
    if (ageMonths === null || ageMonths === undefined || isNaN(ageMonths) || ageMonths < 0 || ageMonths > 216) {
      return {
        status: 'bad',
        badge: 'Invalid age',
        regimens: [{ doseText: 'Enter valid age (0–18 years)', mlMode: 'none' }]
      };
    }

    if (ageMonths < med.minM) {
      if (ageMonths < 1 && med.minM === 1) {
        return {
          status: 'bad',
          badge: 'Neonate (<1m)',
          regimens: [{ doseText: 'Not for neonates — use NICU / BNFC Neonatal formulary', mlMode: 'none' }]
        };
      }
      const minLabel = med.minM >= 12
        ? `${med.minM / 12} year${med.minM === 12 ? '' : 's'}`
        : `${med.minM} month${med.minM === 1 ? '' : 's'}`;
      return {
        status: 'bad',
        badge: `<${med.minM >= 12 ? (med.minM / 12) + 'y' : med.minM + 'm'}`,
        regimens: [{ doseText: `Not indicated under ${minLabel}`, mlMode: 'none' }]
      };
    }

    if (ageMonths > med.maxM) {
      return {
        status: 'bad',
        badge: 'Age limit',
        regimens: [{ doseText: `Above age limit (${med.maxM / 12}y)`, mlMode: 'none' }]
      };
    }

    const m = med.mth;
    const w = weightKg;
    const am = ageMonths;

    if (m === 'fix') {
      return {
        status: 'warn',
        badge: 'Ref',
        regimens: [{ doseText: med.fix || 'See notes', mlMode: 'none' }]
      };
    }

    if (m === 'epi') {
      const cap = w < 30 ? 0.3 : 0.5;
      const raw = 0.01 * w;
      const mg = Math.min(raw, cap);
      const capped = raw > cap;
      return {
        status: am < 1 ? 'warn' : 'ok',
        badge: am < 1 ? 'Neonate IM' : (capped ? 'Max cap' : '✓'),
        regimens: [{
          doseText: `${fmtMg(mg, 2)} mg IM${capped ? ' (max)' : ''}`,
          mgLow: mg,
          mgHigh: mg,
          capped,
          mlMode: 'exact2'
        }],
        warning: am < 1 ? 'Neonate: verify exact weight & draw with 1 mL syringe.' : ''
      };
    }

    if (m === 'dex') {
      const mildRaw = 0.15 * w;
      const sevRaw = 0.6 * w;
      const mild = Math.min(mildRaw, 10);
      const sev = Math.min(sevRaw, 10);
      return {
        status: 'ok',
        badge: (mildRaw > 10 || sevRaw > 10) ? 'Max cap' : '✓',
        regimens: [
          {
            label: 'Mild–Mod (0.15 mg/kg)',
            doseText: `${fmtMg(mild, mild < 10 ? 1 : 0)} mg${mildRaw > 10 ? ' (max)' : ''}`,
            mgLow: mild,
            mgHigh: mild,
            capped: mildRaw > 10,
            mlMode: 'exact1'
          },
          {
            label: 'Severe (0.6 mg/kg)',
            doseText: `${fmtMg(sev, sev < 10 ? 1 : 0)} mg${sevRaw > 10 ? ' (max)' : ''}`,
            mgLow: sev,
            mgHigh: sev,
            capped: sevRaw > 10,
            mlMode: 'exact1'
          }
        ]
      };
    }

    if (m === 'salb_n') {
      const raw = 0.15 * w;
      const mg = Math.max(2.5, Math.min(raw, 5));
      const capped = raw > 5;
      return {
        status: am < 12 ? 'warn' : 'ok',
        badge: am < 12 ? '<1y Care' : (capped ? 'Max cap' : '✓'),
        regimens: [{
          doseText: `${fmtMg(mg, 1)} mg nebulized${capped ? ' (max)' : ''}`,
          mgLow: mg,
          mgHigh: mg,
          capped,
          mlMode: 'exact1'
        }],
        warning: am < 12 ? 'Infants <1y: bronchiolitis rarely responds to bronchodilators.' : ''
      };
    }

    if (m === 'salb_m') {
      const txt = am < 24 ? '2–4 puffs via spacer + mask' : am < 72 ? '4–6 puffs via spacer' : '6–10 puffs via spacer';
      return {
        status: 'warn',
        badge: 'Ref',
        regimens: [{ doseText: txt, mlMode: 'none' }]
      };
    }

    if (m === 'ipra') {
      return {
        status: 'warn',
        badge: 'Ref',
        regimens: [{ doseText: am < 72 ? '250 mcg nebulized' : '500 mcg nebulized', mlMode: 'none' }]
      };
    }

    if (m === 'pred') {
      const cap = am < 144 ? 40 : 50;
      const mg = Math.min(w, cap);
      const capped = w > cap;
      return {
        status: 'ok',
        badge: capped ? 'Max cap' : '✓',
        regimens: [{
          doseText: `${fmtMg(mg)} mg once daily (1 mg/kg)${capped ? ' [max]' : ''}`,
          mgLow: mg,
          mgHigh: mg,
          capped,
          mlMode: 'oral'
        }]
      };
    }

    if (m === 'mont') {
      const txt = am < 72 ? '4 mg granules / chewable' : am < 180 ? '5 mg chewable' : '10 mg tablet';
      return {
        status: 'ok',
        badge: '✓',
        regimens: [{ doseText: `${txt} once daily (evening)`, mlMode: 'none' }]
      };
    }

    if (m === 'cet') {
      const lo = am < 72 ? 2.5 : 5;
      const hi = am < 72 ? 5 : 10;
      return {
        status: 'ok',
        badge: '✓',
        regimens: [{
          doseText: `${lo}–${hi} mg once daily`,
          mgLow: lo,
          mgHigh: hi,
          mlMode: 'oral'
        }]
      };
    }

    if (m === 'lor') {
      const mg = (am < 72 || w < 30) ? 5 : 10;
      return {
        status: 'ok',
        badge: '✓',
        regimens: [{
          doseText: `${mg} mg once daily`,
          mgLow: mg,
          mgHigh: mg,
          mlMode: 'oral'
        }]
      };
    }

    if (m === 'chl') {
      if (am < 24) {
        return {
          status: 'warn',
          badge: 'Caution',
          regimens: [{ doseText: '1 mg BID (max 2 mg/day)', mgLow: 1, mgHigh: 1, mlMode: 'oral' }]
        };
      }
      if (am < 72) {
        return {
          status: 'ok',
          badge: '✓',
          regimens: [{ doseText: '1 mg q4–6h PRN (max 6 mg/day)', mgLow: 1, mgHigh: 1, mlMode: 'oral' }]
        };
      }
      if (am <= 144) {
        return {
          status: 'ok',
          badge: '✓',
          regimens: [{ doseText: '2 mg q4–6h PRN (max 12 mg/day)', mgLow: 2, mgHigh: 2, mlMode: 'oral' }]
        };
      }
      return {
        status: 'ok',
        badge: '✓',
        regimens: [{ doseText: '4 mg q4–6h PRN (max 24 mg/day)', mgLow: 4, mgHigh: 4, mlMode: 'oral' }]
      };
    }

    if (m === 'fen') {
      // Fenistil SmPC: 2 drops/kg/day ÷ TID with strict age caps
      const maxPerDose = am < 12 ? 10 : am < 36 ? 15 : 20;
      const minPerDose = am < 12 ? 3 : 0;
      const rawPerDose = Math.round((2 * w) / 3);
      const perDose = Math.max(minPerDose, Math.min(rawPerDose, maxPerDose));
      const capped = rawPerDose > maxPerDose;
      return {
        status: am < 12 ? 'warn' : 'ok',
        badge: am < 12 ? '<1y Care' : (capped ? 'Max cap' : '✓'),
        regimens: [{
          doseText: `${perDose} drops TID (${perDose * 3} drops/day)${capped ? ' [age max]' : ''}`,
          mlMode: 'none'
        }],
        warning: am < 12 ? '⚠️ Sleep apnea risk in infants <1y — use only if essential.' : ''
      };
    }

    if (m === 'dph' || m === 'dxm') {
      const txt = am < 144 ? '5–10 mL q6–8h PRN' : '10–20 mL q6–8h PRN';
      return {
        status: am < 144 ? 'warn' : 'ok',
        badge: am < 144 ? 'Caution' : '✓',
        regimens: [{ doseText: txt, mlMode: 'none' }]
      };
    }

    if (m === 'tri') {
      const txt = am < 144 ? '5 mL q6–8h PRN (max 4/day)' : '10 mL q6–8h PRN (max 4/day)';
      return {
        status: am < 144 ? 'warn' : 'ok',
        badge: am < 144 ? 'Caution' : '✓',
        regimens: [{ doseText: txt, mlMode: 'none' }]
      };
    }

    if (m === 'ond') {
      if (w < 8) {
        const mg = Math.round(0.15 * w * 10) / 10;
        return {
          status: 'warn',
          badge: '<8 kg',
          regimens: [{
            doseText: `${fmtMg(mg, 1)} mg single dose (0.15 mg/kg)`,
            mgLow: mg,
            mgHigh: mg,
            mlMode: 'exact1'
          }]
        };
      }
      const mg = w <= 15 ? 2 : w <= 30 ? 4 : 8;
      return {
        status: 'ok',
        badge: '✓',
        regimens: [{
          doseText: `${mg} mg single dose`,
          mgLow: mg,
          mgHigh: mg,
          mlMode: 'oral'
        }]
      };
    }

    if (m === 'lac') {
      const txt = am < 12
        ? '2.5 mL BID'
        : am < 60
          ? '2.5–10 mL BID'
          : '5–20 mL BID';
      return {
        status: 'warn',
        badge: 'Ref',
        regimens: [{ doseText: `${txt} (titrate to soft stool)`, mlMode: 'none' }]
      };
    }

    if (m === 'metoc_im') {
      const loRaw = 0.1 * w;
      const hiRaw = 0.15 * w;
      const lo = Math.min(loRaw, 10);
      const hi = Math.min(hiRaw, 10);
      const maxDaily = Math.min(0.5 * w, 30);
      const capped = hiRaw > 10;
      const doseStr = fmtRangeMg(lo, hi, 'mg IM', 1);
      return {
        status: 'warn',
        badge: capped ? '⚠️ Max cap' : '⚠️ 2nd-line / EPS',
        regimens: [{
          label: '2nd-line IM (0.1–0.15 mg/kg)',
          doseText: `${doseStr}${capped ? ' (max 10 mg)' : ''}`,
          mgLow: lo,
          mgHigh: hi,
          capped,
          mlMode: 'exact2'
        }],
        dailyMaxText: `Max daily: ${fmtMg(maxDaily, 1)} mg/day (0.5 mg/kg/d; max 30 mg/d) • Min 6h interval`,
        warning: '⚠️ High EPS / acute dystonia risk in children. Strictly 2nd-line (prefer ORS + Ondansetron for AGE). Draw <1 mL in a 1 mL syringe.'
      };
    }

    if (m === 'dom') {
      if (w < 35) {
        return {
          status: 'bad',
          badge: '<35 kg',
          regimens: [{ doseText: 'Not recommended <35 kg (QT/cardiac risk — EMA/MHRA/BNFC)', mlMode: 'none' }]
        };
      }
      return {
        status: 'warn',
        badge: '⚠️ QT Risk',
        regimens: [{
          doseText: '10 mg TID (max 30 mg/day, MAX 1 WEEK)',
          mgLow: 10,
          mgHigh: 10,
          mlMode: 'oral'
        }]
      };
    }

    if (m === 'hyo') {
      const lo = am <= 144 ? 5 : 10;
      const hi = am <= 144 ? 10 : 20;
      return {
        status: 'ok',
        badge: '✓',
        regimens: [{
          doseText: `${lo}–${hi} mg TID PRN`,
          mgLow: lo,
          mgHigh: hi,
          mlMode: 'oral'
        }]
      };
    }

    if (m === 'amx') {
      const stdRaw = (45 * w) / 3;
      const highRaw = (90 * w) / 3;
      const std = Math.min(stdRaw, 500);
      const high = Math.min(highRaw, 1000);
      return {
        status: 'ok',
        badge: (stdRaw > 500 || highRaw > 1000) ? 'Max cap' : '✓',
        regimens: [
          {
            label: 'Standard (45 mg/kg/d ÷ q8h)',
            doseText: `${fmtMg(std)} mg q8h${stdRaw > 500 ? ' (max)' : ''}`,
            mgLow: std,
            mgHigh: std,
            capped: stdRaw > 500,
            mlMode: 'oral'
          },
          {
            label: 'High dose (90 mg/kg/d ÷ q8h)',
            doseText: `${fmtMg(high)} mg q8h${highRaw > 1000 ? ' (max)' : ''}`,
            mgLow: high,
            mgHigh: high,
            capped: highRaw > 1000,
            mlMode: 'oral'
          }
        ]
      };
    }

    if (m === 'aug') {
      const stdRaw = (40 * w) / 3;
      const highRaw = (90 * w) / 2; // BID for high-dose 7:1 / 14:1
      const std = Math.min(stdRaw, 500);
      const high = Math.min(highRaw, 875);
      return {
        status: 'ok',
        badge: (stdRaw > 500 || highRaw > 875) ? 'Max cap' : '✓',
        regimens: [
          {
            label: 'Standard 4:1 (40 mg/kg/d ÷ q8h)',
            doseText: `${fmtMg(std)} mg amox q8h${stdRaw > 500 ? ' (max)' : ''}`,
            mgLow: std,
            mgHigh: std,
            capped: stdRaw > 500,
            mlMode: 'oral',
            concGroup: 'standard'
          },
          {
            label: 'High 7:1 / 14:1 ONLY (90 mg/kg/d ÷ q12h)',
            doseText: `${fmtMg(high)} mg amox q12h${highRaw > 875 ? ' (max)' : ''}`,
            mgLow: high,
            mgHigh: high,
            capped: highRaw > 875,
            mlMode: 'oral',
            concGroup: 'high'
          }
        ]
      };
    }

    if (m === 'azi') {
      const stdRaw = 10 * w;
      const gasRaw = 12 * w;
      const std = Math.min(stdRaw, 500);
      const gas = Math.min(gasRaw, 500);
      return {
        status: 'ok',
        badge: (stdRaw > 500 || gasRaw > 500) ? 'Max cap' : '✓',
        regimens: [
          {
            label: 'Standard (10 mg/kg × 3d)',
            doseText: `${fmtMg(std)} mg once daily × 3d${stdRaw > 500 ? ' (max)' : ''}`,
            mgLow: std,
            mgHigh: std,
            capped: stdRaw > 500,
            mlMode: 'oral'
          },
          {
            label: 'GAS pharyngitis (12 mg/kg × 5d)',
            doseText: `${fmtMg(gas)} mg once daily × 5d${gasRaw > 500 ? ' (max)' : ''}`,
            mgLow: gas,
            mgHigh: gas,
            capped: gasRaw > 500,
            mlMode: 'oral'
          }
        ]
      };
    }

    if (m === 'cef') {
      const loRaw = 10 * w;
      const hiRaw = 15 * w;
      const lo = Math.min(loRaw, 250);
      const hi = Math.min(hiRaw, 500);
      return {
        status: 'ok',
        badge: hiRaw > 500 ? 'Max cap' : '✓',
        regimens: [{
          label: '20–30 mg/kg/d ÷ q12h',
          doseText: `${fmtRangeMg(lo, hi, 'mg')} q12h${hiRaw > 500 ? ' (max)' : ''}`,
          mgLow: lo,
          mgHigh: hi,
          capped: hiRaw > 500,
          mlMode: 'oral'
        }]
      };
    }

    if (m === 'tmp') {
      const loRaw = 3 * w;
      const hiRaw = 6 * w;
      const lo = Math.min(loRaw, 160);
      const hi = Math.min(hiRaw, 160);
      return {
        status: 'ok',
        badge: hiRaw > 160 ? 'Max cap' : '✓',
        regimens: [{
          label: '6–12 mg TMP/kg/d ÷ q12h',
          doseText: `${fmtRangeMg(lo, hi, 'mg TMP')} q12h${hiRaw > 160 ? ' (max 160)' : ''}`,
          mgLow: lo,
          mgHigh: hi,
          capped: hiRaw > 160,
          mlMode: 'oral'
        }]
      };
    }

    if (m === 'met') {
      // Giardia: 15 mg/kg/day ÷ 3 = 5 mg/kg q8h (max 250 mg q8h)
      // Anaerobic: 22.5–30 mg/kg/day ÷ 3 = 7.5–10 mg/kg q8h (max 500 mg q8h)
      const gRaw = 5 * w;
      const g = Math.min(gRaw, 250);
      const aLoRaw = 7.5 * w;
      const aHiRaw = 10 * w;
      const aLo = Math.min(aLoRaw, 500);
      const aHi = Math.min(aHiRaw, 500);
      return {
        status: 'ok',
        badge: (gRaw > 250 || aHiRaw > 500) ? 'Max cap' : '✓',
        regimens: [
          {
            label: 'Giardia (15 mg/kg/d ÷ q8h)',
            doseText: `${fmtMg(g)} mg q8h${gRaw > 250 ? ' (max)' : ''}`,
            mgLow: g,
            mgHigh: g,
            capped: gRaw > 250,
            mlMode: 'oral'
          },
          {
            label: 'Anaerobic (22.5–30 mg/kg/d ÷ q8h)',
            doseText: `${fmtRangeMg(aLo, aHi, 'mg')} q8h${aHiRaw > 500 ? ' (max)' : ''}`,
            mgLow: aLo,
            mgHigh: aHi,
            capped: aHiRaw > 500,
            mlMode: 'oral'
          }
        ]
      };
    }

    if (m === 'para') {
      const loRaw = 10 * w;
      const hiRaw = 15 * w;
      const lo = Math.min(loRaw, 1000);
      const hi = Math.min(hiRaw, 1000);
      const dailyRate = am < 3 ? 60 : 75;
      const maxDaily = Math.min(Math.round(dailyRate * w), 4000);
      return {
        status: 'ok',
        badge: hiRaw > 1000 ? 'Max cap' : '✓',
        regimens: [{
          doseText: `${fmtRangeMg(lo, hi, 'mg/dose')}${hiRaw > 1000 ? ' (max 1000 mg)' : ''}`,
          mgLow: lo,
          mgHigh: hi,
          capped: hiRaw > 1000,
          mlMode: 'oral'
        }],
        dailyMaxText: `Max daily: ${maxDaily} mg/day (${dailyRate} mg/kg/d; max 4 doses/day)`
      };
    }

    if (m === 'paras') {
      const suppMg = med.suppMg || 125;
      const lo = Math.min(10 * w, 1000);
      const hi = Math.min(15 * w, 1000);
      // Safety check: if even 1 suppository exceeds 20 mg/kg, do NOT force 1 supp
      if (suppMg / w > 20) {
        return {
          status: 'bad',
          badge: 'Too strong',
          regimens: [{
            doseText: `1 supp (${suppMg} mg) = ${fmtMg(suppMg / w, 1)} mg/kg — exceeds safe dose for ${w} kg. Use oral syrup or lower strength.`,
            mlMode: 'none'
          }]
        };
      }
      let nLo = Math.round(lo / suppMg);
      let nHi = Math.round(hi / suppMg);
      if (nLo < 1) nLo = 1;
      if (nHi < 1) nHi = 1;
      // Ensure neither exceeds 1000 mg
      while (nHi * suppMg > 1000 && nHi > 1) nHi--;
      while (nLo > nHi) nLo = nHi;
      const txt = nLo === nHi
        ? `${nLo} supp (${nLo * suppMg} mg)`
        : `${nLo}–${nHi} supp (${nLo * suppMg}–${nHi * suppMg} mg)`;
      return {
        status: nHi > 2 ? 'warn' : 'ok',
        badge: nHi > 2 ? 'Use oral/higher' : '✓',
        regimens: [{ doseText: txt, mlMode: 'none' }],
        warning: nHi > 2 ? 'Multiple suppositories impractical — use oral tablet/syrup or higher-strength suppository.' : ''
      };
    }

    if (m === 'ibu') {
      const loRaw = 5 * w;
      const hiRaw = 10 * w;
      const lo = Math.min(loRaw, 400);
      const hi = Math.min(hiRaw, 400);
      const maxDaily = Math.min(Math.round(40 * w), 1200);
      return {
        status: 'ok',
        badge: hiRaw > 400 ? 'Max cap' : '✓',
        regimens: [{
          doseText: `${fmtRangeMg(lo, hi, 'mg/dose')}${hiRaw > 400 ? ' (max 400 mg)' : ''}`,
          mgLow: lo,
          mgHigh: hi,
          capped: hiRaw > 400,
          mlMode: 'oral'
        }],
        dailyMaxText: `Max daily: ${maxDaily} mg/day (40 mg/kg/d; max 1200 mg OTC)`
      };
    }

    if (m === 'dic') {
      const suppMg = med.suppMg || 12.5;
      // If 1 supp (12.5 mg) > 1.25 mg/kg (<10 kg), too strong
      if (suppMg / w > 1.25) {
        return {
          status: 'bad',
          badge: 'Too strong',
          regimens: [{
            doseText: `1 supp (${suppMg} mg) = ${fmtMg(suppMg / w, 2)} mg/kg — exceeds 1 mg/kg for ${w} kg.`,
            mlMode: 'none'
          }]
        };
      }
      const lo = Math.min(0.5 * w, 50);
      const hi = Math.min(1.0 * w, 50);
      let nLo = Math.max(1, Math.round(lo / suppMg));
      let nHi = Math.max(1, Math.round(hi / suppMg));
      while (nHi * suppMg > 50 && nHi > 1) nHi--;
      if (nLo > nHi) nLo = nHi;
      const maxDailyMg = Math.min(3 * w, 150);
      const maxSuppDay = Math.floor(maxDailyMg / suppMg);
      const txt = nLo === nHi
        ? `${nLo} supp (${fmtMg(nLo * suppMg, 1)} mg) BID–TID`
        : `${nLo}–${nHi} supp (${fmtMg(nLo * suppMg, 1)}–${fmtMg(nHi * suppMg, 1)} mg) BID–TID`;
      return {
        status: 'warn',
        badge: '⚠️ Reserve',
        regimens: [{ doseText: txt, mlMode: 'none' }],
        dailyMaxText: `Max ${maxSuppDay} supp/day (${fmtMg(maxDailyMg)} mg/day) • MAX 3 days`,
        warning: nHi > 2 ? 'Consider higher-strength suppository (25/50 mg) or oral NSAID.' : ''
      };
    }

    if (m === 'vitd') {
      const prev = am < 12 ? '4 drops (400 IU) daily' : '4–6 drops (400–600 IU) daily';
      return {
        status: 'ok',
        badge: '✓',
        regimens: [{
          label: 'Prevention',
          doseText: prev,
          mlMode: 'none'
        }]
      };
    }

    if (m === 'fe') {
      const trLo = Math.min(3 * w, 150);
      const trHi = Math.min(6 * w, 150);
      const prevCap = am < 12 ? 15 : 30;
      const prLo = Math.min(1 * w, prevCap);
      const prHi = Math.min(2 * w, prevCap);
      const mlMode = med.id === 'fed' ? 'exact1' : 'oral';
      return {
        status: 'ok',
        badge: (6 * w > 150) ? 'Max cap' : '✓',
        regimens: [
          {
            label: 'Treatment (3–6 mg Fe/kg/d)',
            doseText: `${fmtRangeMg(trLo, trHi, 'mg Fe/day')}${6 * w > 150 ? ' (max 150)' : ''}`,
            mgLow: trLo,
            mgHigh: trHi,
            capped: 6 * w > 150,
            mlMode
          },
          {
            label: 'Prevention (1–2 mg Fe/kg/d)',
            doseText: `${fmtRangeMg(prLo, prHi, 'mg Fe/day')}${2 * w > prevCap ? ` (max ${prevCap})` : ''}`,
            mgLow: prLo,
            mgHigh: prHi,
            capped: 2 * w > prevCap,
            mlMode
          }
        ]
      };
    }

    return {
      status: 'warn',
      badge: 'Ref',
      regimens: [{ doseText: med.note || 'See notes', mlMode: 'none' }]
    };
  }

  return {
    APP_VERSION,
    APP_REVIEW_DATE,
    CATS,
    ICOS,
    MEDS,
    validateInputs,
    fmtMg,
    fmtMlNum,
    computeRegimenMl,
    calcDose
  };
}));
