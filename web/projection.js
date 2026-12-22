/* IOTA Analyzer — Real-World TX & Gas-Burn Projection Engine (2027–2028)
 * Scientifically transparent 3-layer bottom-up scenario calculator:
 *   Layer 1: Verified On-Chain Monthly History (complete 24h UTC days only)
 *   Layer 2: Pure Trailing Historical Baseline Run-Rate (30D / 90D / 180D)
 *   Layer 3: 24-Month Catalyst Scenarios (Conservative / Base / Ambitious / Custom)
 * Zero-build static IIFE — works over HTTP, Cloudflare Pages, direct file:///, and Node.
 * Hard Invariant: Strictly whole/decimal IOTA everywhere (zero forbidden unit prefixes).
 */
(function (global) {
  'use strict';

  var MONTH_SHORT_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var MONTH_SHORT_DE = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];

  var CONFIG = {
    version: '1.0.0',
    horizon_months: 24,
    history_max_months: 12,
    default_baseline_window: '90d',
    baseline_windows: ['30d', '90d', '180d'],
    default_preset: 'base',
    presets_meta: {
      conservative: {
        id: 'conservative',
        label_en: 'Conservative',
        label_de: 'Konservativ',
        desc_en: 'Slow enterprise onboarding, flat TuringCerts plateau, cautious EU DPP capture.',
        desc_de: 'Langsamer Unternehmens-Ausbau, stabiles TuringCerts-Plateau, vorsichtiger EU-DPP-Anteil.'
      },
      base: {
        id: 'base',
        label_en: 'Base',
        label_de: 'Basis',
        desc_en: 'Measured multi-sector rollout across JUMBO BLOCK, TWIN/ADAPT, Trade Finance, EU DPP & Public ID.',
        desc_de: 'Solider branchenübergreifender Ausbau über JUMBO BLOCK, TWIN/ADAPT, Trade Finance, EU-DPP & Behörden-ID.'
      },
      ambitious: {
        id: 'ambitious',
        label_en: 'Ambitious',
        label_de: 'Ambitioniert',
        desc_en: 'Strong 2027–2028 institutional & regulatory catalyst scaling across trade corridors and EU battery passports.',
        desc_de: 'Starke Katalysator-Skalierung 2027–2028 bei Handelskorridoren, Trade Finance und EU-Batteriepässen.'
      },
      custom: {
        id: 'custom',
        label_en: 'Custom',
        label_de: 'Eigene Werte',
        desc_en: 'User-adjusted driver assumptions overriding preset targets.',
        desc_de: 'Benutzerdefinierte Treiber-Annahmen außerhalb der Standard-Szenarien.'
      }
    },
    unit_economics: {
      reference_gas_price_iota: 0.000001,
      default_rw_gas_iota_per_tx: 0.0010,
      hft_avg_gas_iota_per_tx: 0.0020,
      jumbo_block_anchors_per_day_per_plant: 48,
      jumbo_block_annual_tx_per_plant: 17520,
      jumbo_block_annual_gas_iota_per_plant: 17.52,
      twin_tx_per_shipment: 25,
      trade_finance_tx_per_trade: 50,
      trade_finance_avg_ticket_usd: 65000,
      eu_dpp_tx_per_passport: 4,
      public_id_tx_per_workflow: 3,
      fallback_daily_issuance_iota: 767000,
      move_capacity_reference_tps: 1000
    },
    fee_modes: {
      observed: {
        id: 'observed',
        label_en: 'Observed RW Fees (0.001–0.0025 IOTA)',
        label_de: 'Beobachtete RW-Gebühren (0,001–0,0025 IOTA)',
        override_iota: null
      },
      blended_002: {
        id: 'blended_002',
        label_en: 'Blended PTB (0.002 IOTA/TX)',
        label_de: 'Gemischte PTB (0,002 IOTA/TX)',
        override_iota: 0.002
      },
      complex_005: {
        id: 'complex_005',
        label_en: 'Complex / Stress (0.005 IOTA/TX)',
        label_de: 'Komplex / Stresstest (0,005 IOTA/TX)',
        override_iota: 0.005
      }
    },
    milestones: [
      {
        month_offset: 2,
        date_hint: '2027-02',
        short_en: "FEB '27 EU DPP",
        short_de: "FEB '27 EU-DPP",
        label_en: 'EU BATTERY DPP MANDATE (FEB 18, 2027)',
        label_de: 'EU-BATTERIEPASS PFLICHT (18. FEB 2027)'
      },
      {
        month_offset: 3,
        date_hint: '2027-03',
        short_en: "MAR '27 TRADE FIN.",
        short_de: "MRZ '27 TRADE FIN.",
        label_en: 'TRADE FINANCE PUBLIC LAUNCH',
        label_de: 'TRADE FINANCE START'
      },
      {
        month_offset: 9,
        date_hint: '2027-09',
        short_en: "Q4 '27 ADAPT",
        short_de: "Q4 '27 ADAPT",
        label_en: 'ADAPT CORRIDOR SCALE-UP',
        label_de: 'ADAPT-KORRIDOR-AUSBAU'
      }
    ],
    drivers: [
      {
        id: 'jumbo_block',
        alias_id: 'jumbo_block',
        entity_ids: ['jumbo-block'],
        name_en: 'JUMBO BLOCK IoT Plants (JB-ANCHOR-V1)',
        name_de: 'JUMBO BLOCK IoT-Anlagen (JB-ANCHOR-V1)',
        short_en: 'JUMBO BLOCK IoT',
        short_de: 'JUMBO BLOCK IoT',
        description_en: 'Stormwater & KRITIS industrial plants anchoring RFC 6962 sensor Merkle roots every 30 minutes via stateless Move events (0 IOTA storage lock).',
        description_de: 'Regenwasser- & KRITIS-Industrieanlagen, die alle 30 Minuten Sensor-Merkle-Roots als zustandslose Move-Events verankern (0 IOTA Speicherbindung).',
        formula_en: 'Plants × 48 anchors/day × 365 days = Plants × 17,520 TX/yr',
        formula_de: 'Anlagen × 48 Anker/Tag × 365 Tage = Anlagen × 17.520 TX/Jahr',
        storage_note_en: 'Stateless Move events · 0 IOTA Storage Fund deposit',
        storage_note_de: 'Zustandslose Move-Events · 0 IOTA Speicherfonds-Kaution',
        color: '#15803D',
        confidence: 'high_cadence',
        confidence_en: 'HIGH (TX/plant) · MEDIUM (rollout)',
        confidence_de: 'HOCH (TX/Anlage) · MITTEL (Rollout)',
        t_start_month: 0,
        t_ramp_months: 24,
        base_gas_iota_per_tx: 0.0010,
        storage_model: 'stateless_events',
        unit_tx_multiplier: 17520,
        live_override: 'jumbo_block_plants',
        controls: [
          {
            key: 'jb_plants',
            label_en: 'Active Plants (End-2028)',
            label_de: 'Aktive Anlagen (Ende 2028)',
            min: 1,
            max: 500,
            step: 1,
            unit_en: 'plants',
            unit_de: 'Anlagen',
            scale: 'linear'
          }
        ],
        presets: {
          conservative: { jb_plants: 10 },
          base: { jb_plants: 50 },
          ambitious: { jb_plants: 250 }
        },
        source: {
          label: 'JUMBO BLOCK JB-ANCHOR-V1 (Nov 2026)',
          label_en: 'JUMBO BLOCK JB-ANCHOR-V1 Technical Spec (Nov 2026)',
          label_de: 'JUMBO BLOCK JB-ANCHOR-V1 Technik-Beitrag (Nov 2026)',
          date: '2026-11',
          url: 'https://jumboblock.de/de/blog/jb-anchor-v1-iota-verankerung/'
        }
      },
      {
        id: 'twin_tlip_adapt',
        alias_id: 'twin_corridors',
        entity_ids: ['twin-immutable-proof', 'tlip'],
        name_en: 'TWIN / TLIP & ADAPT Trade Corridors',
        name_de: 'TWIN / TLIP & ADAPT Handelskorridore',
        short_en: 'TWIN / ADAPT Trade',
        short_de: 'TWIN / ADAPT Handel',
        description_en: 'Cross-border digital trade corridors (Kenya, Morocco, Nigeria ADAPT pioneers + UK/EU horticultural trade) anchoring customs, phytosanitary, and eBL proofs on shared rails.',
        description_de: 'Grenzüberschreitende Handelskorridore (Kenia, Marokko, Nigeria ADAPT-Pioniere + UK/EU-Handel) für Zoll-, Pflanzenschutz- und eBL-Nachweise über Shared Rails.',
        formula_en: 'Corridors × Shipments/mo × 12 × 25 TX/shipment',
        formula_de: 'Korridore × Sendungen/Mon. × 12 × 25 TX/Sendung',
        storage_note_en: 'Shared-rail Notarization & Identity objects (refundable deposit)',
        storage_note_de: 'Shared-Rail Notarization- & Identity-Objekte (rückerstattbare Kaution)',
        color: '#1E40AF',
        confidence: 'medium',
        confidence_en: 'MEDIUM (sovereign onboarding pace)',
        confidence_de: 'MITTEL (Behörden-Anbindungstempo)',
        t_start_month: 2,
        t_ramp_months: 22,
        base_gas_iota_per_tx: 0.0010,
        storage_model: 'shared_rail_objects',
        tx_per_shipment: 25,
        controls: [
          {
            key: 'twin_corridors',
            label_en: 'Active Corridors',
            label_de: 'Aktive Korridore',
            min: 1,
            max: 30,
            step: 1,
            unit_en: 'corridors',
            unit_de: 'Korridore',
            scale: 'linear'
          },
          {
            key: 'twin_ship_mo',
            label_en: 'Shipments / Corridor / Mo',
            label_de: 'Sendungen / Korridor / Mon.',
            min: 50,
            max: 6000,
            step: 50,
            unit_en: '/mo',
            unit_de: '/Mon.',
            scale: 'linear'
          }
        ],
        presets: {
          conservative: { twin_corridors: 3, twin_ship_mo: 300 },
          base: { twin_corridors: 8, twin_ship_mo: 1500 },
          ambitious: { twin_corridors: 20, twin_ship_mo: 4000 }
        },
        source: {
          label: 'TWIN Foundation & ADAPT (May 2025 – May 2026)',
          label_en: 'TWIN Foundation & ADAPT Pioneer Corridors (2025–2026)',
          label_de: 'TWIN Foundation & ADAPT Pionier-Korridore (2025–2026)',
          date: '2026-05-19',
          url: 'https://blog.iota.org/adapt-building-africas-digital-trade-future/'
        }
      },
      {
        id: 'trade_finance_salus',
        alias_id: 'trade_finance',
        entity_ids: ['iota-trade-finance', 'salus-platform'],
        name_en: 'IOTA Trade Finance & Salus v2',
        name_de: 'IOTA Trade Finance & Salus v2',
        short_en: 'Trade Finance & Salus',
        short_de: 'Trade Finance & Salus',
        description_en: 'On-chain commodity financing (coffee pilot + Salus critical minerals) with Tokenized Title NFTs, partner liquidity vaults, and USDT0/VUSD settlement.',
        description_de: 'Rohstofffinanzierung auf der Chain (Kaffee-Pilot + Salus kritische Mineralien) mit tokenisierten Eigentumstiteln, Partner-Vaults und USDT0/VUSD-Abwicklung.',
        formula_en: 'Financed Trades/mo × 12 × 50 TX/trade (~$65K avg ticket)',
        formula_de: 'Finanzierte Trades/Mon. × 12 × 50 TX/Trade (~65.000 $ Ø-Volumen)',
        storage_note_en: 'Title NFTs, vault states & blind W3C notarization proofs',
        storage_note_de: 'Eigentums-NFTs, Vault-Zustände & blinde W3C-Notarisierungen',
        color: '#0F766E',
        confidence: 'medium',
        confidence_en: 'MEDIUM (early-2027 public launch)',
        confidence_de: 'MITTEL (Start Anfang 2027)',
        t_start_month: 3,
        t_ramp_months: 21,
        base_gas_iota_per_tx: 0.0025,
        storage_model: 'title_nft_and_vaults',
        tx_per_trade: 50,
        avg_trade_ticket_usd: 65000,
        controls: [
          {
            key: 'tf_trades_mo',
            label_en: 'Financed Trades / Month',
            label_de: 'Finanzierte Trades / Monat',
            min: 0,
            max: 4000,
            step: 10,
            unit_en: 'trades/mo',
            unit_de: 'Trades/Mon.',
            scale: 'linear'
          }
        ],
        presets: {
          conservative: { tf_trades_mo: 50 },
          base: { tf_trades_mo: 350 },
          ambitious: { tf_trades_mo: 2000 }
        },
        source: {
          label: 'IOTA in 2027 Trade Finance Blog (2026-12-15)',
          label_en: 'IOTA in 2027: Bringing Trade Finance Onchain (2026-12-15)',
          label_de: 'IOTA 2027: Trade Finance On-Chain (15.12.2026)',
          date: '2026-12-15',
          url: 'https://blog.iota.org/iota-in-2027-how-were-bringing-trade-finance-onchain/'
        }
      },
      {
        id: 'eu_dpp_aas',
        alias_id: 'eu_dpp',
        entity_ids: ['orobo', 'siemens-sirius-dpp', 'objectid'],
        name_en: 'EU Digital Product Passports & Industrial AAS',
        name_de: 'EU-Produktpässe (DPP) & Industrie-AAS',
        short_en: 'EU DPP & Industrial AAS',
        short_de: 'EU-DPP & Industrie-AAS',
        description_en: 'EU Battery Passport legal mandate (Art. 77 Reg. 2023/1542, mandatory Feb 18, 2027) & ESPR industrial Asset Administration Shells (Orobo, Siemens/ifak TrustPass, ObjectID).',
        description_de: 'Gesetzliche EU-Batteriepass-Pflicht (Art. 77 VO 2023/1542, ab 18. Feb 2027) & industrielle Verwaltungsschalen nach ESPR (Orobo, Siemens/ifak TrustPass, ObjectID).',
        formula_en: 'Annual Passports Issued × 4 lifecycle TX/passport',
        formula_de: 'Jährl. Produktpässe × 4 Lebenszyklus-TX/Pass',
        storage_note_en: 'DPP registry & IOTA Audit Trails objects (refundable deposit)',
        storage_note_de: 'DPP-Register- & IOTA-Audit-Trails-Objekte (rückerstattbare Kaution)',
        color: '#4338CA',
        confidence: 'low_medium',
        confidence_en: 'LOW–MEDIUM (fixed EU law, open market share)',
        confidence_de: 'NIEDRIG–MITTEL (festes EU-Gesetz, offener Marktanteil)',
        t_start_month: 2,
        t_ramp_months: 22,
        base_gas_iota_per_tx: 0.0015,
        storage_model: 'dpp_and_audit_objects',
        tx_per_passport: 4,
        controls: [
          {
            key: 'dpp_passports_k',
            label_en: 'Annual Passports (Thousands)',
            label_de: 'Pässe / Jahr (Tausend)',
            min: 0,
            max: 5000,
            step: 5,
            unit_en: 'K/yr',
            unit_de: 'Tsd./Jahr',
            scale: 'linear'
          }
        ],
        presets: {
          conservative: { dpp_passports_k: 25 },
          base: { dpp_passports_k: 250 },
          ambitious: { dpp_passports_k: 2500 }
        },
        source: {
          label: 'EU Reg 2023/1542 (Feb 2027) & Orobo / Audit Trails',
          label_en: 'EU Batteries Reg. 2023/1542 (Feb 18, 2027) & Orobo / Audit Trails (2026-04)',
          label_de: 'EU-Batterieverordnung 2023/1542 (18.02.2027) & Orobo / Audit Trails (04/2026)',
          date: '2027-02-18',
          url: 'https://blog.iota.org/orobo-trusted-product-data/'
        }
      },
      {
        id: 'turingcerts',
        alias_id: 'turingcerts',
        entity_ids: ['turingcerts'],
        name_en: 'TuringCerts Verifiable Credentials',
        name_de: 'TuringCerts Nachweise & Zertifikate',
        short_en: 'TuringCerts Credentials',
        short_de: 'TuringCerts Zertifikate',
        description_en: 'Flagship live credential issuer across 500+ institutions in Taiwan, Japan, and globally (dedicated package + v2 SD-JWT anchoring on Notarization & Identity).',
        description_de: 'Größter aktiver Zertifikats-Aussteller bei 500+ Institutionen in Taiwan, Japan und weltweit (eigenes Paket + v2-SD-JWT-Verankerung über Notarization & Identity).',
        formula_en: 'Live Trailing Run-Rate × Growth Factor (0.5× contraction to 5.0×)',
        formula_de: 'Aktuelle Run-Rate × Wachstumsfaktor (0,5× Rückgang bis 5,0×)',
        storage_note_en: 'Hybrid dedicated package + shared-rail Notarization/Identity',
        storage_note_de: 'Hybrid aus eigenem Paket + Shared-Rail Notarization/Identity',
        color: '#B45309',
        confidence: 'high',
        confidence_en: 'HIGH (already scaled live; downside testable)',
        confidence_de: 'HOCH (bereits skaliert live; Rückgang testbar)',
        t_start_month: 0,
        t_ramp_months: 24,
        base_gas_iota_per_tx: 0.0010,
        storage_model: 'hybrid_pkg_and_shared_rail',
        is_turingcerts: true,
        controls: [
          {
            key: 'tc_mult',
            label_en: '24M Growth Factor',
            label_de: '24M-Wachstumsfaktor',
            min: 0.5,
            max: 5.0,
            step: 0.1,
            unit_en: '×',
            unit_de: '×',
            scale: 'linear'
          }
        ],
        presets: {
          conservative: { tc_mult: 1.0 },
          base: { tc_mult: 1.8 },
          ambitious: { tc_mult: 3.5 }
        },
        source: {
          label: 'Turing Space / IOTA Showcase (500+ Institutions)',
          label_en: 'Turing Space / IOTA Showcase (500+ Institutions, 2026)',
          label_de: 'Turing Space / IOTA Showcase (500+ Institutionen, 2026)',
          date: '2026',
          url: 'https://www.iota.org/learn/showcases/turing-space'
        }
      },
      {
        id: 'public_id_vlei',
        alias_id: 'public_identity',
        entity_ids: ['incucai-id', 'gleif-vlei', 'wot-id'],
        name_en: 'Public Sector ID & Trust Federations (IncucaiID, vLEI)',
        name_de: 'Behörden-ID & Vertrauensnetze (IncucaiID, vLEI)',
        short_en: 'Public ID & vLEI',
        short_de: 'Behörden-ID & vLEI',
        description_en: 'National healthcare trust federations (Argentina INCUCAI 24-province SINTRA rollout), WoT-ID decentralized web-of-trust, and GLEIF corporate vLEI credentials.',
        description_de: 'Staatliche Gesundheits-Vertrauensnetze (Argentinien INCUCAI 24 Provinzen), dezentrales WoT-ID und GLEIF-Unternehmens-vLEI.',
        formula_en: 'Verified Workflows/mo × 12 × 3 TX/workflow',
        formula_de: 'Verifizierte Vorgänge/Mon. × 12 × 3 TX/Vorgang',
        storage_note_en: 'IOTA Identity, Hierarchies & Notarization shared rails',
        storage_note_de: 'IOTA Identity, Hierarchies & Notarization Shared Rails',
        color: '#334155',
        confidence: 'medium',
        confidence_en: 'MEDIUM (IncucaiID live; vLEI ramping)',
        confidence_de: 'MITTEL (IncucaiID live; vLEI im Aufbau)',
        t_start_month: 3,
        t_ramp_months: 21,
        base_gas_iota_per_tx: 0.0010,
        storage_model: 'shared_rail_objects',
        tx_per_workflow: 3,
        controls: [
          {
            key: 'id_wf_mo',
            label_en: 'Verified Workflows / Month',
            label_de: 'Verifizierte Vorgänge / Mon.',
            min: 0,
            max: 100000,
            step: 500,
            unit_en: '/mo',
            unit_de: '/Mon.',
            scale: 'linear'
          }
        ],
        presets: {
          conservative: { id_wf_mo: 1000 },
          base: { id_wf_mo: 10000 },
          ambitious: { id_wf_mo: 60000 }
        },
        source: {
          label: 'INCUCAI × Extrimian (2026-07-30) & GLEIF vLEI',
          label_en: 'INCUCAI × Extrimian National Health ID (2026-07-30) & GLEIF vLEI',
          label_de: 'INCUCAI × Extrimian Gesundheits-ID (30.07.2026) & GLEIF vLEI',
          date: '2026-07-30',
          url: 'https://blog.iota.org/extrimian-incucai-iota/'
        }
      }
    ]
  };

  /* ------------------------------------------------------------------------
     Pure Helpers
     ------------------------------------------------------------------------ */
  function normalizeBaselineWindow(win) {
    if (win === 30 || win === '30' || win === '30d' || win === '30D') return '30d';
    if (win === 180 || win === '180' || win === '180d' || win === '180D') return '180d';
    return '90d';
  }

  function daysInCalendarMonth(year, month1To12) {
    return new Date(Date.UTC(year, month1To12, 0)).getUTCDate();
  }

  function addCalendarMonths(baseYear, baseMonth1To12, offset) {
    var total = (baseYear * 12 + (baseMonth1To12 - 1)) + offset;
    var y = Math.floor(total / 12);
    var m = (total % 12) + 1;
    return {
      year: y,
      month: m,
      ym: y + '-' + String(m).padStart(2, '0'),
      label_en: MONTH_SHORT_EN[m - 1] + " '" + String(y).slice(-2),
      label_de: MONTH_SHORT_DE[m - 1] + " '" + String(y).slice(-2)
    };
  }

  function formatYmShort(ym, lang) {
    if (!ym || String(ym).length < 7) return String(ym || '');
    var y = String(ym).slice(2, 4);
    var m = parseInt(String(ym).slice(5, 7), 10) - 1;
    var arr = lang === 'de' ? MONTH_SHORT_DE : MONTH_SHORT_EN;
    return (arr[m] || String(ym).slice(5, 7)) + " '" + y;
  }

  function smoothstep(t, tStart, tRamp) {
    if (t <= tStart) return 0;
    if (tRamp <= 0) return 1;
    var u = Math.max(0, Math.min(1, (t - tStart) / tRamp));
    return u * u * (3 - 2 * u);
  }

  function getControlMap(config) {
    var cfg = config || CONFIG;
    var map = {};
    (cfg.drivers || []).forEach(function (d) {
      (d.controls || []).forEach(function (c) {
        map[c.key] = c;
      });
    });
    return map;
  }

  function clampControlValue(ctrl, raw) {
    var n = Number(raw);
    if (!Number.isFinite(n)) return null;
    if (ctrl.min != null && n < ctrl.min) n = ctrl.min;
    if (ctrl.max != null && n > ctrl.max) n = ctrl.max;
    if (ctrl.step && ctrl.step > 0) {
      var decimals = String(ctrl.step).indexOf('.') !== -1 ? String(ctrl.step).split('.')[1].length : 0;
      n = Math.round(n / ctrl.step) * ctrl.step;
      if (decimals > 0) n = Number(n.toFixed(decimals));
      if (ctrl.min != null && n < ctrl.min) n = ctrl.min;
      if (ctrl.max != null && n > ctrl.max) n = ctrl.max;
    }
    return n;
  }

  function getPresetInputs(presetKey, config) {
    var cfg = config || CONFIG;
    var key = (presetKey === 'conservative' || presetKey === 'base' || presetKey === 'ambitious')
      ? presetKey
      : cfg.default_preset;
    var out = {};
    (cfg.drivers || []).forEach(function (d) {
      var p = (d.presets && d.presets[key]) || {};
      Object.keys(p).forEach(function (k) {
        out[k] = p[k];
      });
    });
    return out;
  }

  function sanitizeInputs(rawInputs, fallbackPreset, config) {
    var cfg = config || CONFIG;
    var base = getPresetInputs(fallbackPreset || cfg.default_preset, cfg);
    var ctrlMap = getControlMap(cfg);
    if (!rawInputs || typeof rawInputs !== 'object') return base;
    Object.keys(ctrlMap).forEach(function (k) {
      if (rawInputs[k] !== undefined && rawInputs[k] !== null && rawInputs[k] !== '') {
        var clamped = clampControlValue(ctrlMap[k], rawInputs[k]);
        if (clamped !== null) base[k] = clamped;
      }
    });
    return base;
  }

  function detectPreset(inputs, config) {
    var cfg = config || CONFIG;
    var ctrlKeys = Object.keys(getControlMap(cfg));
    var presets = ['conservative', 'base', 'ambitious'];
    for (var i = 0; i < presets.length; i++) {
      var pKey = presets[i];
      var pVals = getPresetInputs(pKey, cfg);
      var allMatch = true;
      for (var j = 0; j < ctrlKeys.length; j++) {
        var k = ctrlKeys[j];
        if (Math.abs(Number(inputs[k]) - Number(pVals[k])) > 1e-6) {
          allMatch = false;
          break;
        }
      }
      if (allMatch) return pKey;
    }
    return 'custom';
  }

  function getDefaultState(config) {
    var cfg = config || CONFIG;
    return {
      preset: cfg.default_preset,
      baselineWindow: cfg.default_baseline_window,
      includeTuringCerts: true,
      excludeTuringCerts: false,
      feeMode: 'observed',
      inputs: getPresetInputs(cfg.default_preset, cfg)
    };
  }

  function computeDriverTargetAnnualTx(driver, inputs, liveAnnualTx) {
    var id = driver && (driver.id || driver.alias_id);
    var inp = inputs || {};
    switch (id) {
      case 'jumbo_block':
        return Math.max(0, Number(inp.jb_plants || 0)) * (driver.unit_tx_multiplier || 17520);
      case 'twin_tlip_adapt':
      case 'twin_corridors':
        return Math.max(0, Number(inp.twin_corridors || 0)) * Math.max(0, Number(inp.twin_ship_mo || 0)) * 12 * (driver.tx_per_shipment || 25);
      case 'trade_finance_salus':
      case 'trade_finance':
        return Math.max(0, Number(inp.tf_trades_mo || 0)) * 12 * (driver.tx_per_trade || 50);
      case 'eu_dpp_aas':
      case 'eu_dpp':
        return Math.max(0, Number(inp.dpp_passports_k || 0)) * 1000 * (driver.tx_per_passport || 4);
      case 'turingcerts':
        return Math.max(0, Number(liveAnnualTx || 0)) * Math.max(0, Number(inp.tc_mult != null ? inp.tc_mult : 1.0));
      case 'public_id_vlei':
      case 'public_identity':
        return Math.max(0, Number(inp.id_wf_mo || 0)) * 12 * (driver.tx_per_workflow || 3);
      default:
        return Math.max(0, Number(liveAnnualTx || 0));
    }
  }

  /* ------------------------------------------------------------------------
     Layer 1: Verified On-Chain Monthly History (Strictly Complete UTC Days)
     ------------------------------------------------------------------------ */
  function buildVerifiedMonthlyHistory(snapshot, exclTc, maxMonths) {
    var sh = (snapshot && snapshot.sentio_historical) || {};
    var ea = sh.entity_attribution || {};
    var partialDay = (sh.partial_today_utc && sh.partial_today_utc.date_utc) || ea.partial_today_excluded_utc || '';
    var dailyAll = (sh.daily_activity_all || []).filter(function (r) {
      return r && r.d && (!partialDay || r.d !== partialDay);
    }).slice().sort(function (a, b) {
      return a.d < b.d ? -1 : a.d > b.d ? 1 : 0;
    });

    if (!dailyAll.length) return [];

    // Build TuringCerts daily lookup over available entity daily_series_dates_utc (180 complete UTC days)
    var tcMap = null;
    if (exclTc) {
      var dates180 = ea.daily_series_dates_utc || [];
      var tcEntity = (ea.real_world_projects || []).find(function (e) { return e && e.id === 'turingcerts'; });
      if (dates180.length && tcEntity && Array.isArray(tcEntity.daily_series)) {
        tcMap = {};
        var len = Math.min(dates180.length, tcEntity.daily_series.length);
        for (var i = 0; i < len; i++) {
          var day = dates180[i];
          if (!partialDay || day !== partialDay) {
            tcMap[day] = Number(tcEntity.daily_series[i] || 0);
          }
        }
      }
    }

    var monthMap = {};
    var monthOrder = [];
    dailyAll.forEach(function (r) {
      if (exclTc && tcMap && !(r.d in tcMap)) return;
      var ym = String(r.d).slice(0, 7);
      if (!monthMap[ym]) {
        monthMap[ym] = {
          ym: ym,
          complete_days: 0,
          observed_tx: 0,
          observed_gas_iota: 0,
          first_day_utc: r.d,
          last_day_utc: r.d
        };
        monthOrder.push(ym);
      }
      var rawDayTx = Number(r.rwp || 0) + Number(r.fw || 0);
      var rawDayGas = Number(r.rwp_g || 0) + Number(r.fw_g || 0);
      var dayTx = rawDayTx;
      var dayGas = rawDayGas;
      if (exclTc && tcMap) {
        var tcTx = Number(tcMap[r.d] || 0);
        dayTx = Math.max(0, rawDayTx - tcTx);
        // Scale gas proportionally when subtracting TuringCerts (~0.0010 IOTA/TX observed)
        dayGas = rawDayTx > 0 ? Math.max(0, rawDayGas - tcTx * 0.0010) : 0;
      }
      var bucket = monthMap[ym];
      bucket.complete_days += 1;
      bucket.observed_tx += dayTx;
      bucket.observed_gas_iota += dayGas;
      if (r.d < bucket.first_day_utc) bucket.first_day_utc = r.d;
      if (r.d > bucket.last_day_utc) bucket.last_day_utc = r.d;
    });

    // Drop clipped edge starting month if it has fewer than 15 days (e.g., 6-day tail of 180D series)
    if (monthOrder.length > 2 && monthMap[monthOrder[0]].complete_days < 15) {
      monthOrder.shift();
    }

    var limit = Math.max(3, Number(maxMonths || CONFIG.history_max_months || 12));
    if (monthOrder.length > limit) {
      monthOrder = monthOrder.slice(-limit);
    }

    return monthOrder.map(function (ym) {
      var b = monthMap[ym];
      var yr = parseInt(ym.slice(0, 4), 10);
      var mo = parseInt(ym.slice(5, 7), 10);
      var totalDaysInMo = daysInCalendarMonth(yr, mo);
      var dailyAvg = b.complete_days > 0 ? b.observed_tx / b.complete_days : 0;
      var dailyGasAvg = b.complete_days > 0 ? b.observed_gas_iota / b.complete_days : 0;
      var annualizedTx = dailyAvg * 365;
      var annualizedGas = dailyGasAvg * 365;
      return {
        ym: ym,
        label_en: formatYmShort(ym, 'en'),
        label_de: formatYmShort(ym, 'de'),
        label_short: formatYmShort(ym, 'en'),
        complete_days: b.complete_days,
        days_in_month: totalDaysInMo,
        is_partial_month: b.complete_days < totalDaysInMo,
        first_day_utc: b.first_day_utc,
        last_day_utc: b.last_day_utc,
        observed_tx: b.observed_tx,
        monthly_tx: annualizedTx / 12,
        daily_tx: dailyAvg,
        annualized_tx: annualizedTx,
        observed_gas_iota: b.observed_gas_iota,
        monthly_gas_iota: annualizedGas / 12,
        annualized_gas_iota: annualizedGas,
        daily_gas_iota: dailyGasAvg,
        is_verified: true
      };
    });
  }

  /* ------------------------------------------------------------------------
     Main 3-Layer Projection Model Calculator
     Supports BOTH:
       computeProjectionModel(snapshot, state)
       computeProjectionModel(snapshot, config, opts)
     ------------------------------------------------------------------------ */
  function computeProjectionModel(snapshot, stateOrConfig, maybeOpts) {
    var config = CONFIG;
    var state = {};
    if (stateOrConfig && Array.isArray(stateOrConfig.drivers)) {
      config = stateOrConfig;
      state = maybeOpts || {};
    } else if (stateOrConfig && typeof stateOrConfig === 'object') {
      state = stateOrConfig;
    }

    var snap = snapshot || {};
    var sh = snap.sentio_historical || {};
    var ea = sh.entity_attribution || {};
    var windows = sh.activity_windows || {};

    var winKey = normalizeBaselineWindow(state.baselineWindow != null ? state.baselineWindow : config.default_baseline_window);
    var win = windows[winKey] || windows['90d'] || windows['30d'] || { days_covered: 90, date_range_utc: ['', ''], real_world_projects_tx: 0, iota_frameworks_tx: 0 };
    var winDays = Math.max(1, Number(win.days_covered || parseInt(winKey, 10) || 90));
    var txField = 'tx_' + winKey;

    var exclTc = false;
    if (state.includeTuringCerts !== undefined) {
      exclTc = !Boolean(state.includeTuringCerts);
    } else if (state.excludeTuringCerts !== undefined) {
      exclTc = Boolean(state.excludeTuringCerts);
    }
    var inclTc = !exclTc;

    var feeModeKey = (state.feeMode && config.fee_modes[state.feeMode]) ? state.feeMode : 'observed';
    var feeMode = config.fee_modes[feeModeKey] || config.fee_modes.observed;
    var defaultGasPerTx = (config.unit_economics && config.unit_economics.default_rw_gas_iota_per_tx) || 0.0010;
    var residualGasPerTx = feeMode.override_iota != null ? feeMode.override_iota : defaultGasPerTx;

    // Resolve active preset + sanitized slider inputs
    var requestedPreset = state.preset;
    var rawInputs = state.inputs || state.activeInputs || state.sliders || null;
    var activeInputs;
    var activePreset;
    if (requestedPreset === 'conservative' || requestedPreset === 'base' || requestedPreset === 'ambitious') {
      if (rawInputs && state.useInputsOverride) {
        activeInputs = sanitizeInputs(rawInputs, requestedPreset, config);
        activePreset = detectPreset(activeInputs, config);
      } else {
        activeInputs = getPresetInputs(requestedPreset, config);
        activePreset = requestedPreset;
      }
    } else if (rawInputs) {
      activeInputs = sanitizeInputs(rawInputs, config.default_preset, config);
      activePreset = requestedPreset === 'custom' ? 'custom' : detectPreset(activeInputs, config);
    } else {
      activePreset = config.default_preset;
      activeInputs = getPresetInputs(activePreset, config);
    }
    var isCustom = activePreset === 'custom';

    // Determine exact complete UTC day cutoff
    var partialDay = (sh.partial_today_utc && sh.partial_today_utc.date_utc) || ea.partial_today_excluded_utc || '';
    var completeDaily = (sh.daily_activity_all || []).filter(function (r) {
      return r && r.d && (!partialDay || r.d !== partialDay);
    });
    var lastDailyDay = completeDaily.length ? completeDaily[completeDaily.length - 1].d : '';
    var asOfCutoff = sh.complete_utc_day_cutoff || ea.as_of_complete_utc_day || (win.date_range_utc && win.date_range_utc[1]) || lastDailyDay || '2026-12-21';
    var cutoffYear = parseInt(String(asOfCutoff).slice(0, 4), 10) || 2026;
    var cutoffMonth = parseInt(String(asOfCutoff).slice(5, 7), 10) || 12;

    // Live Monetary & Spot Price constants
    var drc = (snap.network_and_monetary && snap.network_and_monetary.deflation_reality_check) || {};
    var dailyIssuanceIota = Number(drc.avg_epoch_rewards_iota) || (config.unit_economics && config.unit_economics.fallback_daily_issuance_iota) || 767000;
    var currentNetworkDailyBurnIota = Number(drc.avg_epoch_burn_iota) || 0;
    var spotPriceUsd = Number(snap.market_and_derivatives && snap.market_and_derivatives.spot_reference_price_usd) || 0;
    var capacityRefTps = (config.unit_economics && config.unit_economics.move_capacity_reference_tps) || 1000;

    // Index all live Real-World & Framework entities
    var entById = {};
    (ea.real_world_projects || []).concat(ea.iota_frameworks || []).forEach(function (e) {
      if (e && e.id) entById[e.id] = e;
    });

    // Layer 1: Verified On-Chain Monthly History
    var historyMonths = buildVerifiedMonthlyHistory(snap, exclTc, state.historyMaxMonths || config.history_max_months || 12);

    // Layer 2: Live per-driver baseline + zero-double-counting residual baseline
    var rawMappedSumAnn = 0;
    var liveByDriver = {};
    var rawByDriver = {};
    var jbActiveVerifiedPlants = 0;

    (config.drivers || []).forEach(function (d) {
      var rawSumWin = 0;
      (d.entity_ids || []).forEach(function (id) {
        if (entById[id]) rawSumWin += Number(entById[id][txField] || 0);
      });
      var rawAnn = (rawSumWin / winDays) * 365;
      rawMappedSumAnn += rawAnn;
      rawByDriver[d.id] = rawAnn;

      if (d.is_turingcerts && exclTc) {
        liveByDriver[d.id] = 0;
      } else if (d.live_override === 'jumbo_block_plants') {
        var jb = entById['jumbo-block'] || {};
        var activePlants = (jb.anchor_telemetry && jb.anchor_telemetry.active_verified_plants != null)
          ? Number(jb.anchor_telemetry.active_verified_plants)
          : (Number(jb.tx_30d || 0) > 0 ? 1 : 0);
        jbActiveVerifiedPlants = activePlants;
        liveByDriver[d.id] = activePlants > 0
          ? activePlants * (d.unit_tx_multiplier || 17520)
          : rawAnn;
      } else {
        liveByDriver[d.id] = rawAnn;
      }
    });

    var rawMacroWinTx = Number(win.real_world_projects_tx || 0) + Number(win.iota_frameworks_tx || 0);
    var rawMacroAnn = (rawMacroWinTx / winDays) * 365;
    var residualAnn = Math.max(0, rawMacroAnn - rawMappedSumAnn);

    var baselineAnnualTx = residualAnn;
    var baselineAnnualGas = residualAnn * residualGasPerTx;
    (config.drivers || []).forEach(function (d) {
      var liveAnn = liveByDriver[d.id] || 0;
      var gasPerTx = feeMode.override_iota != null ? feeMode.override_iota : d.base_gas_iota_per_tx;
      baselineAnnualTx += liveAnn;
      baselineAnnualGas += liveAnn * gasPerTx;
    });
    var baselineMonthlyTx = baselineAnnualTx / 12;
    var baselineDailyTx = baselineAnnualTx / 365;
    var baselineDailyGas = baselineAnnualGas / 365;
    var baselineTps = baselineAnnualTx / (365 * 86400);

    // Precompute calendar dates for forecast months 1..H
    var H = Number(config.horizon_months || 24);
    var forecastCalendar = [];
    for (var fi = 1; fi <= H; fi++) {
      forecastCalendar.push(addCalendarMonths(cutoffYear, cutoffMonth, fi));
    }

    // Layer 3 evaluator
    function evaluateScenario(inputMap, presetTag) {
      var months = [];
      var cum24mTx = 0;
      var cum24mGasIota = 0;

      for (var m = 1; m <= H; m++) {
        var cal = forecastCalendar[m - 1];
        var annTx = residualAnn;
        var annGas = residualAnn * residualGasPerTx;
        var breakdownMonthly = { residual: residualAnn / 12 };
        var breakdownAnnual = { residual: residualAnn };
        var driverMonthRows = [];

        (config.drivers || []).forEach(function (d) {
          if (d.is_turingcerts && exclTc) {
            breakdownMonthly[d.id] = 0;
            breakdownAnnual[d.id] = 0;
            return;
          }
          var liveAnn = liveByDriver[d.id] || 0;
          var targetAnn = computeDriverTargetAnnualTx(d, inputMap, liveAnn);
          var s = smoothstep(m, d.t_start_month, d.t_ramp_months);
          var curAnn = liveAnn + (targetAnn - liveAnn) * s;
          if (curAnn < 0) curAnn = 0;
          var gasPerTx = feeMode.override_iota != null ? feeMode.override_iota : d.base_gas_iota_per_tx;
          annTx += curAnn;
          annGas += curAnn * gasPerTx;
          breakdownMonthly[d.id] = curAnn / 12;
          breakdownAnnual[d.id] = curAnn;
          driverMonthRows.push({
            id: d.id,
            name_en: d.short_en || d.name_en,
            name_de: d.short_de || d.name_de,
            color: d.color,
            monthly_tx: curAnn / 12,
            annualized_tx: curAnn
          });
        });

        driverMonthRows.sort(function (a, b) { return b.monthly_tx - a.monthly_tx; });
        var monthlyTx = annTx / 12;
        var monthlyGas = annGas / 12;
        var dailyGas = annGas / 365;
        driverMonthRows.forEach(function (row) {
          row.share_pct = annTx > 0 ? (row.annualized_tx / annTx) * 100 : 0;
        });

        cum24mTx += monthlyTx;
        cum24mGasIota += monthlyGas;

        months.push({
          month_index: m,
          ym: cal.ym,
          label_en: cal.label_en,
          label_de: cal.label_de,
          label_short: cal.label_en,
          monthly_tx: monthlyTx,
          annualized_tx: annTx,
          daily_tx: annTx / 365,
          tps: annTx / (365 * 86400),
          monthly_gas_iota: monthlyGas,
          annualized_gas_iota: annGas,
          daily_gas_iota: dailyGas,
          issuance_offset_pct: dailyIssuanceIota > 0 ? (dailyGas / dailyIssuanceIota) * 100 : 0,
          breakdown_monthly: breakdownMonthly,
          breakdown_annual: breakdownAnnual,
          top_drivers: driverMonthRows.slice(0, 3),
          is_verified: false
        });
      }

      var endMonth = months[months.length - 1];
      var endAnnTx = endMonth.annualized_tx;
      var endAnnGas = endMonth.annualized_gas_iota;
      var endDailyGas = endAnnGas / 365;
      var endTps = endAnnTx / (365 * 86400);
      var tfDriver = (config.drivers || []).find(function (d) { return d.id === 'trade_finance_salus'; });
      var avgTicket = (tfDriver && tfDriver.avg_trade_ticket_usd) || 65000;
      var impliedTfGmvUsd = Math.max(0, Number(inputMap.tf_trades_mo || 0)) * 12 * avgTicket;

      var driverAttribution = (config.drivers || []).map(function (d) {
        var disabled = Boolean(d.is_turingcerts && exclTc);
        var liveAnn = liveByDriver[d.id] || 0;
        var targetAnn = disabled ? 0 : computeDriverTargetAnnualTx(d, inputMap, liveAnn);
        var endDriverAnn = disabled ? 0 : (endMonth.breakdown_annual[d.id] || 0);
        var gasPerTx = feeMode.override_iota != null ? feeMode.override_iota : d.base_gas_iota_per_tx;
        var endDriverGasAnn = endDriverAnn * gasPerTx;
        return {
          id: d.id,
          alias_id: d.alias_id || d.id,
          name_en: d.name_en,
          name_de: d.name_de,
          short_en: d.short_en || d.name_en,
          short_de: d.short_de || d.name_de,
          color: d.color,
          disabled: disabled,
          live_annual_tx: liveAnn,
          live_monthly_tx: liveAnn / 12,
          target_annual_tx: targetAnn,
          end_annual_tx: endDriverAnn,
          end_monthly_tx: endDriverAnn / 12,
          end_daily_tx: endDriverAnn / 365,
          share_of_total_pct: endAnnTx > 0 ? (endDriverAnn / endAnnTx) * 100 : 0,
          gas_per_tx_iota: gasPerTx,
          end_annual_gas_iota: endDriverGasAnn,
          end_daily_gas_iota: endDriverGasAnn / 365,
          cost_per_1000_tx_iota: gasPerTx * 1000,
          cost_per_1000_tx_usd: spotPriceUsd > 0 ? gasPerTx * 1000 * spotPriceUsd : null,
          implied_gmv_usd: d.id === 'trade_finance_salus' ? impliedTfGmvUsd : null,
          formula_en: d.formula_en,
          formula_de: d.formula_de,
          storage_model: d.storage_model,
          storage_note_en: d.storage_note_en,
          storage_note_de: d.storage_note_de,
          source: d.source
        };
      });

      var residualObj = {
        live_annual_tx: residualAnn,
        end_annual_tx: residualAnn,
        end_monthly_tx: residualAnn / 12,
        end_daily_tx: residualAnn / 365,
        share_of_total_pct: endAnnTx > 0 ? (residualAnn / endAnnTx) * 100 : 0,
        gas_per_tx_iota: residualGasPerTx,
        end_annual_gas_iota: residualAnn * residualGasPerTx,
        end_daily_gas_iota: (residualAnn * residualGasPerTx) / 365
      };

      return {
        preset: presetTag,
        is_custom: presetTag === 'custom',
        inputs: Object.assign({}, inputMap),
        months: months,
        end_annual_tx: endAnnTx,
        end_monthly_tx: endMonth.monthly_tx,
        end_daily_tx: endMonth.daily_tx,
        end_tps: endTps,
        end_capacity_pct: capacityRefTps > 0 ? (endTps / capacityRefTps) * 100 : 0,
        growth_multiple_vs_baseline: baselineAnnualTx > 0 ? (endAnnTx / baselineAnnualTx) : 0,
        end_annual_gas_iota: endAnnGas,
        end_monthly_gas_iota: endAnnGas / 12,
        end_daily_gas_iota: endDailyGas,
        end_issuance_offset_pct: dailyIssuanceIota > 0 ? (endDailyGas / dailyIssuanceIota) * 100 : 0,
        implied_tf_gmv_usd: impliedTfGmvUsd,
        cum_24m_tx: cum24mTx,
        cum_24m_gas_iota: cum24mGasIota,
        drivers: driverAttribution,
        residual: residualObj
      };
    }

    var scenConservative = evaluateScenario(getPresetInputs('conservative', config), 'conservative');
    var scenBase = evaluateScenario(getPresetInputs('base', config), 'base');
    var scenAmbitious = evaluateScenario(getPresetInputs('ambitious', config), 'ambitious');
    var scenActive = activePreset === 'conservative'
      ? scenConservative
      : activePreset === 'base'
        ? scenBase
        : activePreset === 'ambitious'
          ? scenAmbitious
          : evaluateScenario(activeInputs, 'custom');

    // Resolve catalyst milestones onto forecast month indices (prefer exact date_hint match)
    var resolvedMilestones = (config.milestones || []).map(function (ms) {
      var idx = ms.month_offset;
      if (ms.date_hint) {
        for (var k = 0; k < forecastCalendar.length; k++) {
          if (forecastCalendar[k].ym === ms.date_hint) {
            idx = k + 1;
            break;
          }
        }
      }
      var cal = forecastCalendar[idx - 1] || null;
      return {
        month_index: idx,
        ym: cal ? cal.ym : (ms.date_hint || ''),
        short_en: ms.short_en || ms.label_en,
        short_de: ms.short_de || ms.label_de,
        label_en: ms.label_en,
        label_de: ms.label_de
      };
    }).filter(function (ms) {
      return ms.month_index >= 1 && ms.month_index <= H;
    });

    var jbAnnualTxPerPlant = (config.unit_economics && config.unit_economics.jumbo_block_annual_tx_per_plant) || 17520;
    var jbAnnualGasPerPlant = jbAnnualTxPerPlant * defaultGasPerTx;

    return {
      meta: {
        version: config.version,
        as_of_complete_utc_day: asOfCutoff,
        partial_today_excluded_utc: partialDay || null,
        baseline_window: winKey,
        baseline_days: winDays,
        baseline_date_range_utc: win.date_range_utc || ['', ''],
        include_turingcerts: inclTc,
        exclude_turingcerts: exclTc,
        fee_mode: feeModeKey,
        preset: activePreset,
        is_custom: isCustom,
        horizon_months: H,
        forecast_start_month: forecastCalendar[0].ym,
        forecast_end_month: forecastCalendar[H - 1].ym,
        spot_price_usd: spotPriceUsd,
        daily_issuance_iota: dailyIssuanceIota,
        current_network_daily_burn_iota: currentNetworkDailyBurnIota,
        jumbo_block_active_verified_plants: jbActiveVerifiedPlants
      },
      window_key: winKey,
      include_turingcerts: inclTc,
      exclude_turingcerts: exclTc,
      active_preset: activePreset,
      is_custom: isCustom,
      active_inputs: Object.assign({}, activeInputs),
      history_months: historyMonths,
      baseline: {
        window_key: winKey,
        days_covered: winDays,
        date_range_utc: win.date_range_utc || ['', ''],
        raw_window_tx: rawMacroWinTx,
        annual_tx: baselineAnnualTx,
        monthly_tx: baselineMonthlyTx,
        daily_tx: baselineDailyTx,
        tps: baselineTps,
        annual_gas_iota: baselineAnnualGas,
        daily_gas_iota: baselineDailyGas,
        issuance_offset_pct: dailyIssuanceIota > 0 ? (baselineDailyGas / dailyIssuanceIota) * 100 : 0,
        residual_annual_tx: residualAnn,
        residual_monthly_tx: residualAnn / 12,
        residual_annual_gas_iota: residualAnn * residualGasPerTx,
        live_by_driver: Object.assign({}, liveByDriver),
        raw_by_driver: Object.assign({}, rawByDriver)
      },
      baseline_annual_tx: baselineAnnualTx,
      baseline_monthly_tx: baselineMonthlyTx,
      baseline_daily_tx: baselineDailyTx,
      residual_annual_tx: residualAnn,
      live_by_driver: Object.assign({}, liveByDriver),
      scenarios: {
        conservative: scenConservative,
        base: scenBase,
        ambitious: scenAmbitious,
        active: scenActive
      },
      unit_economics: {
        spot_price_usd: spotPriceUsd,
        avg_rw_gas_iota: defaultGasPerTx,
        cost_per_1000_proofs_iota: defaultGasPerTx * 1000,
        cost_per_1000_proofs_usd: spotPriceUsd > 0 ? defaultGasPerTx * 1000 * spotPriceUsd : null,
        jumbo_plant_annual_tx: jbAnnualTxPerPlant,
        jumbo_plant_annual_gas_iota: jbAnnualGasPerPlant,
        jumbo_plant_annual_cost_usd: spotPriceUsd > 0 ? jbAnnualGasPerPlant * spotPriceUsd : null,
        daily_issuance_iota: dailyIssuanceIota,
        current_rw_tps: baselineTps,
        active_end_tps: scenActive.end_tps,
        capacity_reference_tps: capacityRefTps,
        active_capacity_pct: scenActive.end_capacity_pct
      },
      milestones: resolvedMilestones
    };
  }

  /* ------------------------------------------------------------------------
     URL-Hash State Codec (Shareable Deep-Link Scenarios)
     ------------------------------------------------------------------------ */
  function encodeScenarioParams(state) {
    var st = state || {};
    var winKey = normalizeBaselineWindow(st.baselineWindow != null ? st.baselineWindow : CONFIG.default_baseline_window);
    var inclTc = st.includeTuringCerts !== undefined
      ? Boolean(st.includeTuringCerts)
      : (st.excludeTuringCerts !== undefined ? !Boolean(st.excludeTuringCerts) : true);
    var feeMode = (st.feeMode && CONFIG.fee_modes[st.feeMode]) ? st.feeMode : 'observed';

    var rawInputs = st.inputs || st.activeInputs || null;
    var preset = st.preset;
    var effectiveInputs;
    if (preset === 'conservative' || preset === 'base' || preset === 'ambitious') {
      effectiveInputs = getPresetInputs(preset, CONFIG);
    } else if (rawInputs) {
      effectiveInputs = sanitizeInputs(rawInputs, CONFIG.default_preset, CONFIG);
      preset = preset === 'custom' ? 'custom' : detectPreset(effectiveInputs, CONFIG);
    } else {
      preset = CONFIG.default_preset;
      effectiveInputs = getPresetInputs(preset, CONFIG);
    }

    var parts = [
      'preset=' + encodeURIComponent(preset),
      'win=' + encodeURIComponent(winKey),
      'tc=' + (inclTc ? '1' : '0')
    ];
    if (feeMode !== 'observed') {
      parts.push('fee=' + encodeURIComponent(feeMode));
    }
    if (preset === 'custom') {
      var ctrlMap = getControlMap(CONFIG);
      Object.keys(ctrlMap).forEach(function (k) {
        parts.push(encodeURIComponent(k) + '=' + encodeURIComponent(String(effectiveInputs[k])));
      });
    }
    return parts.join('&');
  }

  function encodeScenarioHash(state) {
    return '#realworld/outlook?' + encodeScenarioParams(state);
  }

  function decodeScenarioParams(hashStr) {
    if (!hashStr || typeof hashStr !== 'string') return null;
    var str = hashStr.trim();
    var qIdx = str.indexOf('?');
    var query = qIdx !== -1
      ? str.slice(qIdx + 1)
      : (str.indexOf('=') !== -1 ? str.replace(/^#/, '') : '');
    if (!query) return null;

    var raw = {};
    var recognized = false;
    var ctrlMap = getControlMap(CONFIG);
    var validControlKeys = Object.keys(ctrlMap);
    var metaKeys = { preset: 1, win: 1, tc: 1, exTc: 1, extc: 1, fee: 1 };

    query.split('&').forEach(function (pair) {
      if (!pair) return;
      var eq = pair.indexOf('=');
      var k = eq === -1 ? pair : pair.slice(0, eq);
      var v = eq === -1 ? '' : pair.slice(eq + 1);
      try {
        k = decodeURIComponent(k);
        v = decodeURIComponent(v);
      } catch (e) {
        return;
      }
      if (metaKeys[k] || ctrlMap[k]) {
        recognized = true;
        raw[k] = v;
      }
    });

    if (!recognized) return null;

    var preset = (raw.preset === 'conservative' || raw.preset === 'base' || raw.preset === 'ambitious' || raw.preset === 'custom')
      ? raw.preset
      : CONFIG.default_preset;
    var baselineWindow = normalizeBaselineWindow(raw.win || CONFIG.default_baseline_window);
    var includeTuringCerts = true;
    if (raw.tc !== undefined) {
      includeTuringCerts = !(raw.tc === '0' || raw.tc === 'false');
    } else if (raw.exTc !== undefined || raw.extc !== undefined) {
      var exVal = raw.exTc !== undefined ? raw.exTc : raw.extc;
      includeTuringCerts = !(exVal === '1' || exVal === 'true');
    }
    var feeMode = (raw.fee && CONFIG.fee_modes[raw.fee]) ? raw.fee : 'observed';

    var hasCustomSliders = false;
    var sliderOverrides = {};
    validControlKeys.forEach(function (k) {
      if (raw[k] !== undefined && raw[k] !== '') {
        var clamped = clampControlValue(ctrlMap[k], raw[k]);
        if (clamped !== null) {
          sliderOverrides[k] = clamped;
          hasCustomSliders = true;
        }
      }
    });

    var inputs;
    if (preset === 'custom' || hasCustomSliders) {
      inputs = sanitizeInputs(sliderOverrides, preset === 'custom' ? CONFIG.default_preset : preset, CONFIG);
      if (hasCustomSliders && preset !== 'custom') {
        preset = detectPreset(inputs, CONFIG);
      }
    } else {
      inputs = getPresetInputs(preset, CONFIG);
    }

    return {
      preset: preset,
      baselineWindow: baselineWindow,
      includeTuringCerts: includeTuringCerts,
      excludeTuringCerts: !includeTuringCerts,
      feeMode: feeMode,
      inputs: inputs
    };
  }

  /* ------------------------------------------------------------------------
     Optional CSV Export Helper for Projection Trajectory
     ------------------------------------------------------------------------ */
  function toCsv(model, lang) {
    if (!model || !model.scenarios || !model.scenarios.active) return '';
    var isDe = lang === 'de';
    var headers = isDe
      ? ['Monat', 'Zone', 'Monats-TX', 'Annualisierte TX/Jahr', 'Tages-TX', 'Geschaetzter Gas-Burn (IOTA/Jahr)', 'Basislinie (TX/Monat)', 'Konservativ (TX/Monat)', 'Ambitioniert (TX/Monat)']
      : ['Month', 'Zone', 'Monthly TX', 'Annualized TX/yr', 'Daily TX', 'Est Gas Burn (IOTA/yr)', 'Historical Baseline (TX/mo)', 'Conservative (TX/mo)', 'Ambitious (TX/mo)'];
    var lines = [headers.join(',')];

    (model.history_months || []).forEach(function (h) {
      lines.push([
        h.ym,
        isDe ? 'VERIFIZIERT ON-CHAIN' : 'VERIFIED ON-CHAIN',
        Math.round(h.monthly_tx),
        Math.round(h.annualized_tx),
        Math.round(h.daily_tx),
        Number(h.annualized_gas_iota || 0).toFixed(2),
        '',
        '',
        ''
      ].join(','));
    });

    var actMonths = model.scenarios.active.months || [];
    var consMonths = (model.scenarios.conservative && model.scenarios.conservative.months) || [];
    var ambMonths = (model.scenarios.ambitious && model.scenarios.ambitious.months) || [];
    var baseMo = Math.round(model.baseline_monthly_tx || 0);

    actMonths.forEach(function (m, i) {
      var cm = consMonths[i];
      var am = ambMonths[i];
      lines.push([
        m.ym,
        (isDe ? 'MODELL-PROJEKTION (' : 'MODELED PROJECTION (') + String(model.active_preset || 'base').toUpperCase() + ')',
        Math.round(m.monthly_tx),
        Math.round(m.annualized_tx),
        Math.round(m.daily_tx),
        Number(m.annualized_gas_iota || 0).toFixed(2),
        baseMo,
        cm ? Math.round(cm.monthly_tx) : '',
        am ? Math.round(am.monthly_tx) : ''
      ].join(','));
    });

    return lines.join('\n');
  }

  global.IOTA_PROJECTION_CONFIG = CONFIG;
  global.IOTA_PROJECTION = {
    smoothstep: smoothstep,
    getPresetInputs: getPresetInputs,
    getDefaultState: getDefaultState,
    detectPreset: detectPreset,
    computeDriverTargetAnnualTx: computeDriverTargetAnnualTx,
    computeProjectionModel: computeProjectionModel,
    encodeScenarioParams: encodeScenarioParams,
    encodeScenarioHash: encodeScenarioHash,
    decodeScenarioParams: decodeScenarioParams,
    toCsv: toCsv
  };
})(typeof window !== 'undefined' ? window : globalThis);
