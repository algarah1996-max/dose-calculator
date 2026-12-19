# PHC Pediatric Dose & Formulary

Offline-capable Pediatric Dosing Calculator PWA for Primary Healthcare (PHC) clinicians (Saudi Edition / Wasfaty formulary).

## Files
- `index.html` — Main PWA interface
- `dosing.js` — Pure clinical dosing engine (zero DOM dependencies)
- `app.js` — UI controller, concentration selector, favorites, and dose history
- `sw.js` — Network-first Service Worker with offline fallback
- `manifest.json`, `icon-192.png`, `icon-512.png` — PWA manifest & app icons
- `tests/dosing.test.js` — Automated clinical safety & edge-case tests

## Running Tests
```bash
node --test tests/dosing.test.js
```

> **Clinical Disclaimer:** For healthcare professionals only. Always verify doses, product strengths, maximum limits, and local clinical protocols before prescribing.
