/* ============================================================================
 * IOTA Analyzer — Unified Visual Proof Card Engine (Wave 8B)
 * Owned by: ux-flow-designer
 *
 * Exposes on window.IotaSw2:
 *   openProofCard(cardData, triggerEl)
 *   closeProofCard()
 *   renderProofCardGrid(cards, opts)
 *   bindProofCards(rootEl, cardMap)
 *   proofEmblemSvg(kind, optsOrLabel)
 *
 * Visual & UX Contract (Refined Swiss Gallery 2.0 + Wave-9 Mobile Gates G1-G7):
 *   - Pure #FFFFFF surface, 0px sharp corners, open #EAEAEA hairlines,
 *     1.5px #111111 architectural ink frame on Desktop modal (max-w 540px).
 *   - Mobile (vw <= 640px): thumb-zone Bottom Sheet (max-h 86dvh, sticky
 *     header, 44x44px close button, safe-area inset bottom padding).
 *   - Scroll-safe touch tap gate (|dx| < 8px && |dy| < 8px) + 350ms synthetic
 *     click guard so touch taps never self-dismiss the sheet.
 *   - Mutual exclusion with Glossary (auto-calls closeGlossary() on open) and
 *     closes cleanly on Escape, backdrop tap, hashchange, or chart scrub.
 *   - Inline SVG emblems/silhouettes work 100% offline (file:///) with 0 ms
 *     load time, zero broken images, and Gate G2 effectiveFontSize >= 10.5px.
 *   - Strictly whole IOTA units and plain accessible English.
 * ============================================================================ */
(function () {
  'use strict';

  var Sw2 = (window.IotaSw2 = window.IotaSw2 || {});

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeUrl(url) {
    if (!url) return '';
    var s = String(url).trim();
    if (/^(https?:\/\/|#|\/)/i.test(s)) return s;
    return '';
  }

  function normalizeImageUrl(url) {
    if (!url) return '';
    var s = String(url).trim();
    if (!s) return '';
    if (/^ipfs:\/\//i.test(s)) {
      var cid = s.replace(/^ipfs:\/\//i, '').replace(/^ipfs\//i, '');
      return 'https://gateway.pinata.cloud/ipfs/' + cid;
    }
    var mPath = s.match(/^https?:\/\/(?:ipfs\.io|dweb\.link|w3s\.link|cloudflare-ipfs\.com)\/ipfs\/(.+)$/i);
    if (mPath) {
      return 'https://gateway.pinata.cloud/ipfs/' + mPath[1];
    }
    var mW3s = s.match(/^https?:\/\/([a-z0-9]+)\.ipfs\.(?:w3s\.link|dweb\.link|nftstorage\.link)(\/.*)?$/i);
    if (mW3s) {
      return 'https://gateway.pinata.cloud/ipfs/' + mW3s[1] + (mW3s[2] || '');
    }
    if (/^https?:\/\//i.test(s)) return s;
    return '';
  }

  /* ---- Architectural Swiss Emblem & Technical Silhouette Library ----
   * All geometric icons are 100% pure vector strokes (zero <text>, Gate G2 safe
   * at any size). Monogram & periodic element tiles use viewBox 0 0 44 44 with
   * rendered size >= 40px and font-size >= 12 -> effectiveFontSize >= 10.9px! */
  var AUTO_MARQUES = {
    MERCEDES: 'MB',
    'MERCEDES-BENZ': 'MB',
    PEUGEOT: 'PEU',
    RENAULT: 'REN',
    CITROEN: 'CIT',
    'CITROËN': 'CIT',
    BMW: 'BMW',
    KIA: 'KIA',
    MINI: 'MINI',
    FIAT: 'FIAT',
    FORD: 'FORD',
    PORSCHE: 'POR',
    DACIA: 'DAC',
    OPEL: 'OPEL',
    NISSAN: 'NIS',
    LUCID: 'LUC',
    TESLA: 'TSL',
    VOLKSWAGEN: 'VW',
    AUDI: 'AUD',
    TOYOTA: 'TOY',
    VOLVO: 'VOL',
    HYUNDAI: 'HYU',
    SEAT: 'SEAT',
    SKODA: 'SKO',
    DS: 'DS',
    ALFA: 'ALFA',
    JEEP: 'JEEP',
    SUZUKI: 'SUZ',
    MAZDA: 'MAZ',
    HONDA: 'HON',
  };

  function resolveMarqueCode(label) {
    if (!label) return 'CAR';
    var up = String(label).trim().toUpperCase();
    if (AUTO_MARQUES[up]) return AUTO_MARQUES[up];
    for (var k in AUTO_MARQUES) {
      if (Object.prototype.hasOwnProperty.call(AUTO_MARQUES, k) && up.indexOf(k) === 0) {
        return AUTO_MARQUES[k];
      }
    }
    var letters = up.replace(/[^A-Z0-9]/g, '');
    return letters.slice(0, 3) || 'CAR';
  }

  function resolveAccent(kind, custom) {
    if (custom) return custom;
    var k = String(kind || '').toLowerCase();
    if (k.indexOf('ta') === 0 || k === 'mineral_ta' || k === 'element_ta' || k === 'tantalum' || k === 'ceramic_tile' || k === 'alba') {
      return '#B45309';
    }
    if (
      k === 'mineral_me' || k === 'element_me' || k === 'concentrate' ||
      k === 'ev_battery' || k === 'battery' || k === 'glc' || k === 'eyewear' ||
      k === 'insurance_cert' || k === 'hospital_cross' || k === 'incucai' ||
      k === 'tax_doc' || k === 'dlt_green' || k === 'concrete_iot'
    ) {
      return '#15803D';
    }
    return '#1E40AF';
  }

  function renderMonogramSvg(text, accent, shape, size) {
    var s = Math.max(40, Number(size) || 44);
    var txt = String(text || 'IO').trim().slice(0, 4).toUpperCase();
    var fs = txt.length <= 2 ? 16 : txt.length === 3 ? 13.5 : 12;
    var stroke = esc(accent || '#1E40AF');
    var frame =
      shape === 'circle'
        ? '<circle cx="22" cy="22" r="19" fill="#FFFFFF" stroke="' + stroke + '" stroke-width="1.6"/>' +
          '<circle cx="22" cy="22" r="15.5" fill="none" stroke="#EAEAEA" stroke-width="1"/>'
        : shape === 'hex'
        ? '<polygon points="22,2 40,12 40,32 22,42 4,32 4,12" fill="#FFFFFF" stroke="' + stroke + '" stroke-width="1.6"/>'
        : '<rect x="2" y="2" width="40" height="40" fill="#FFFFFF" stroke="' + stroke + '" stroke-width="1.6"/>' +
          '<rect x="2" y="2" width="40" height="4" fill="' + stroke + '"/>';

    return (
      '<svg class="sw2-pc-svg" viewBox="0 0 44 44" width="' + s + '" height="' + s + '" aria-hidden="true" focusable="false">' +
        frame +
        '<text x="22" y="' + (shape === 'square' ? '28' : '27') + '" text-anchor="middle" ' +
          'font-family="IBM Plex Mono, ui-monospace, monospace" font-size="' + fs + '" font-weight="600" fill="#111111">' +
          esc(txt) +
        '</text>' +
      '</svg>'
    );
  }

  function renderCarSilhouetteSvg(variant, accent, width, height) {
    var w = Number(width) || 120;
    var h = Number(height) || 64;
    var c = esc(accent || '#1E40AF');
    var body = '';
    if (variant === 'car_van') {
      body =
        '<path d="M14 44 H22 M38 44 H82 M98 44 H108 V30 L96 17 H22 V44" fill="#FFFFFF" stroke="#111111" stroke-width="1.8" stroke-linejoin="miter"/>' +
        '<path d="M74 20 H93 L102 29 H74 Z" fill="#EFF6FF" stroke="' + c + '" stroke-width="1.4"/>' +
        '<rect x="26" y="21" width="42" height="10" fill="none" stroke="#CBD5E1" stroke-width="1.2"/>' +
        '<line x1="22" y1="35" x2="108" y2="35" stroke="#EAEAEA" stroke-width="1.1"/>';
    } else if (variant === 'car_suv') {
      body =
        '<path d="M14 44 H22 M38 44 H82 M98 44 H108 V31 L93 27 L80 16 H34 L21 27 L14 31 Z" fill="#FFFFFF" stroke="#111111" stroke-width="1.8" stroke-linejoin="miter"/>' +
        '<path d="M36 20 H77 L87 28 H27 Z" fill="#EFF6FF" stroke="' + c + '" stroke-width="1.4"/>' +
        '<line x1="56" y1="20" x2="56" y2="28" stroke="' + c + '" stroke-width="1.3"/>';
    } else if (variant === 'car_compact') {
      body =
        '<path d="M22 44 H28 M44 44 H76 M92 44 H99 V32 L86 28 L76 18 H40 L27 28 L22 33 Z" fill="#FFFFFF" stroke="#111111" stroke-width="1.8" stroke-linejoin="miter"/>' +
        '<path d="M42 22 H73 L81 29 H33 Z" fill="#EFF6FF" stroke="' + c + '" stroke-width="1.4"/>' +
        '<line x1="57" y1="22" x2="57" y2="29" stroke="' + c + '" stroke-width="1.3"/>';
    } else {
      body =
        '<path d="M12 44 H22 M38 44 H82 M98 44 H109 V33 L91 28 L76 18 H41 L27 28 L12 33 Z" fill="#FFFFFF" stroke="#111111" stroke-width="1.8" stroke-linejoin="miter"/>' +
        '<path d="M43 21 H73 L85 28 H33 Z" fill="#EFF6FF" stroke="' + c + '" stroke-width="1.4"/>' +
        '<line x1="58" y1="21" x2="58" y2="28" stroke="' + c + '" stroke-width="1.3"/>';
    }
    var wheels =
      variant === 'car_compact'
        ? '<circle cx="36" cy="44" r="8" fill="#FFFFFF" stroke="#111111" stroke-width="1.8"/><circle cx="36" cy="44" r="3" fill="' + c + '"/>' +
          '<circle cx="84" cy="44" r="8" fill="#FFFFFF" stroke="#111111" stroke-width="1.8"/><circle cx="84" cy="44" r="3" fill="' + c + '"/>'
        : '<circle cx="30" cy="44" r="8" fill="#FFFFFF" stroke="#111111" stroke-width="1.8"/><circle cx="30" cy="44" r="3" fill="' + c + '"/>' +
          '<circle cx="90" cy="44" r="8" fill="#FFFFFF" stroke="#111111" stroke-width="1.8"/><circle cx="90" cy="44" r="3" fill="' + c + '"/>';

    return (
      '<svg class="sw2-pc-svg sw2-pc-svg--wide" viewBox="0 0 120 64" width="' + w + '" height="' + h + '" aria-hidden="true" focusable="false">' +
        '<line x1="6" y1="53" x2="114" y2="53" stroke="#D4D4D8" stroke-width="1.2"/>' +
        body +
        wheels +
      '</svg>'
    );
  }

  function proofEmblemSvg(kind, optsOrLabel) {
    var opts =
      typeof optsOrLabel === 'string'
        ? { monogram: optsOrLabel }
        : (optsOrLabel && typeof optsOrLabel === 'object' ? optsOrLabel : {});
    var k = String(kind || 'proof').trim().toLowerCase().replace(/[\s-]+/g, '_');
    var accent = resolveAccent(k, opts.accent || opts.color);
    var size = Number(opts.size || opts.width) || 44;
    var mono = opts.monogram || opts.label || '';

    // Vehicle silhouettes (wide architectural line art)
    if (k === 'car_sedan' || k === 'car' || k === 'sedan' || k === 'auto' || k === 'vehicle' || k === 'otomorph') {
      return renderCarSilhouetteSvg('car_sedan', accent, opts.width || 116, opts.height || 62);
    }
    if (k === 'car_suv' || k === 'suv' || k === 'crossover' || k === '4x4') {
      return renderCarSilhouetteSvg('car_suv', accent, opts.width || 116, opts.height || 62);
    }
    if (k === 'car_van' || k === 'van' || k === 'fourgon' || k === 'truck' || k === 'utility') {
      return renderCarSilhouetteSvg('car_van', accent, opts.width || 116, opts.height || 62);
    }
    if (k === 'car_compact' || k === 'compact' || k === 'hatchback' || k === 'city') {
      return renderCarSilhouetteSvg('car_compact', accent, opts.width || 116, opts.height || 62);
    }

    // Marque & periodic element typographic badges (Gate G2 safe >= 10.9px effective)
    if (k === 'auto_marque' || k === 'marque' || k === 'brand') {
      return renderMonogramSvg(resolveMarqueCode(mono), accent, 'circle', size);
    }
    if (k === 'monogram') {
      return renderMonogramSvg(mono || 'IO', accent, 'square', size);
    }
    if (k === 'mineral_ta' || k === 'element_ta' || k === 'tantalum' || k === 'ta') {
      return renderMonogramSvg(mono || 'Ta', opts.accent || '#B45309', 'square', size);
    }
    if (k === 'mineral_me' || k === 'element_me' || k === 'concentrate' || k === 'me') {
      return renderMonogramSvg(mono || 'Me', opts.accent || '#15803D', 'square', size);
    }
    if (k === 'mineral_ore' || k === 'element_ore' || k === 'ore') {
      return renderMonogramSvg(mono || 'Ore', opts.accent || '#1E40AF', 'square', size);
    }
    if (k === 'mineral_sn' || k === 'sn') {
      return renderMonogramSvg(mono || 'Sn', opts.accent || '#1E40AF', 'square', size);
    }
    if (k === 'mineral_w' || k === 'w') {
      return renderMonogramSvg(mono || 'W', opts.accent || '#B45309', 'square', size);
    }
    if (k === 'mineral' || k === 'salus') {
      return renderMonogramSvg(mono || 'Me', accent, 'square', size);
    }

    // Pure-vector crisp architectural Swiss icons (0 <text>, Gate G2 immune!)
    var c = esc(accent);
    var inner = '';

    if (k === 'ev_bus' || k === 'bus' || k === 'vdl') {
      inner =
        '<rect x="5" y="10" width="34" height="22" fill="#FFFFFF" stroke="#111111" stroke-width="1.6"/>' +
        '<rect x="8" y="13" width="9" height="8" fill="#EFF6FF" stroke="' + c + '" stroke-width="1.2"/>' +
        '<rect x="19" y="13" width="9" height="8" fill="#EFF6FF" stroke="' + c + '" stroke-width="1.2"/>' +
        '<rect x="30" y="13" width="6" height="11" fill="#EFF6FF" stroke="' + c + '" stroke-width="1.2"/>' +
        '<path d="M12 26 H25" stroke="' + c + '" stroke-width="1.6"/>' +
        '<circle cx="13" cy="34" r="3.5" fill="#FFFFFF" stroke="#111111" stroke-width="1.6"/>' +
        '<circle cx="31" cy="34" r="3.5" fill="#FFFFFF" stroke="#111111" stroke-width="1.6"/>' +
        '<path d="M22 4 L19 8 H23 L20 11" fill="none" stroke="' + c + '" stroke-width="1.5"/>';
    } else if (k === 'mobile_crane' || k === 'crane' || k === 'spierings') {
      inner =
        '<path d="M6 34 H38" stroke="#111111" stroke-width="1.6"/>' +
        '<rect x="8" y="25" width="24" height="9" fill="#FFFFFF" stroke="#111111" stroke-width="1.6"/>' +
        '<path d="M16 25 V9 H37" fill="none" stroke="' + c + '" stroke-width="1.8"/>' +
        '<path d="M16 15 L25 9 M16 21 L29 9" stroke="' + c + '" stroke-width="1.1"/>' +
        '<line x1="34" y1="9" x2="34" y2="20" stroke="#111111" stroke-width="1.4"/>' +
        '<path d="M32 20 A2 2 0 1 0 36 20" fill="none" stroke="#111111" stroke-width="1.4"/>' +
        '<circle cx="13" cy="36" r="3" fill="#FFFFFF" stroke="#111111" stroke-width="1.5"/>' +
        '<circle cx="27" cy="36" r="3" fill="#FFFFFF" stroke="#111111" stroke-width="1.5"/>';
    } else if (k === 'ev_battery' || k === 'battery' || k === 'battery_pack' || k === 'durapower' || k === 'glc' || k === 'dpp') {
      inner =
        '<rect x="6" y="12" width="32" height="22" fill="#FFFFFF" stroke="#111111" stroke-width="1.6"/>' +
        '<rect x="12" y="8" width="6" height="4" fill="' + c + '"/>' +
        '<rect x="26" y="8" width="6" height="4" fill="#111111"/>' +
        '<rect x="10" y="16" width="5" height="14" fill="#ECFDF5" stroke="' + c + '" stroke-width="1.2"/>' +
        '<rect x="17" y="16" width="5" height="14" fill="#ECFDF5" stroke="' + c + '" stroke-width="1.2"/>' +
        '<rect x="24" y="16" width="5" height="14" fill="#ECFDF5" stroke="' + c + '" stroke-width="1.2"/>' +
        '<path d="M33 17 L30.5 23 H34 L31.5 29" fill="none" stroke="' + c + '" stroke-width="1.5"/>';
    } else if (k === 'eyewear' || k === 'sunglasses' || k === 'moovwave') {
      inner =
        '<path d="M4 20 H40" stroke="#111111" stroke-width="1.8"/>' +
        '<path d="M6 20 H19 L17 30 H9 Z" fill="#ECFDF5" stroke="#111111" stroke-width="1.6"/>' +
        '<path d="M25 20 H38 L35 30 H27 Z" fill="#ECFDF5" stroke="#111111" stroke-width="1.6"/>' +
        '<path d="M19 22 C20.5 20.5 23.5 20.5 25 22" fill="none" stroke="' + c + '" stroke-width="1.6"/>' +
        '<line x1="9" y1="24" x2="14" y2="24" stroke="' + c + '" stroke-width="1.3"/>' +
        '<line x1="28" y1="24" x2="33" y2="24" stroke="' + c + '" stroke-width="1.3"/>';
    } else if (k === 'ceramic_tile' || k === 'tile' || k === 'alba' || k === 'construction') {
      inner =
        '<rect x="6" y="6" width="32" height="32" fill="#FFFFFF" stroke="#111111" stroke-width="1.6"/>' +
        '<line x1="22" y1="6" x2="22" y2="38" stroke="#D4D4D8" stroke-width="1.2"/>' +
        '<line x1="6" y1="22" x2="38" y2="22" stroke="#D4D4D8" stroke-width="1.2"/>' +
        '<polygon points="22,10 34,22 22,34 10,22" fill="#FFFBEB" stroke="' + c + '" stroke-width="1.5"/>' +
        '<rect x="19" y="19" width="6" height="6" fill="' + c + '"/>';
    } else if (k === 'tax_doc' || k === 'tax' || k === 'dlt_green' || k === 'document' || k === 'receipt') {
      inner =
        '<path d="M10 6 H28 L34 12 V38 H10 Z" fill="#FFFFFF" stroke="#111111" stroke-width="1.6"/>' +
        '<path d="M28 6 V12 H34" fill="none" stroke="#111111" stroke-width="1.4"/>' +
        '<line x1="14" y1="18" x2="30" y2="18" stroke="#94A3B8" stroke-width="1.3"/>' +
        '<line x1="14" y1="23" x2="26" y2="23" stroke="#94A3B8" stroke-width="1.3"/>' +
        '<path d="M14 31 L18 34.5 L26 27" fill="none" stroke="' + c + '" stroke-width="1.8"/>';
    } else if (k === 'medical_plate' || k === 'medical' || k === 'lizard' || k === 'postura' || k === 'force_plate') {
      inner =
        '<rect x="6" y="10" width="32" height="24" fill="#FFFFFF" stroke="#111111" stroke-width="1.6"/>' +
        '<line x1="22" y1="10" x2="22" y2="34" stroke="#CBD5E1" stroke-width="1.2"/>' +
        '<circle cx="14" cy="22" r="4.5" fill="#EFF6FF" stroke="' + c + '" stroke-width="1.4"/>' +
        '<circle cx="30" cy="22" r="4.5" fill="#EFF6FF" stroke="' + c + '" stroke-width="1.4"/>' +
        '<path d="M10 38 H34" stroke="' + c + '" stroke-width="1.8"/>';
    } else if (k === 'forklift' || k === 'itway' || k === 'icoy' || k === 'warehouse') {
      inner =
        '<rect x="8" y="20" width="16" height="12" fill="#FFFFFF" stroke="#111111" stroke-width="1.6"/>' +
        '<path d="M12 20 V11 H22 L24 20" fill="none" stroke="#111111" stroke-width="1.5"/>' +
        '<line x1="28" y1="9" x2="28" y2="33" stroke="' + c + '" stroke-width="2"/>' +
        '<path d="M28 30 H38" stroke="' + c + '" stroke-width="2"/>' +
        '<circle cx="13" cy="34" r="3.2" fill="#FFFFFF" stroke="#111111" stroke-width="1.6"/>' +
        '<circle cx="22" cy="34" r="3.2" fill="#FFFFFF" stroke="#111111" stroke-width="1.6"/>';
    } else if (k === 'twin_node' || k === 'twin' || k === 'consignment' || k === 'container' || k === 'cargo' || k === 'nxc' || k === 'trade' || k === 'trade_finance') {
      inner =
        '<polygon points="22,6 37,14 37,30 22,38 7,30 7,14" fill="#FFFFFF" stroke="#111111" stroke-width="1.6"/>' +
        '<polyline points="7,14 22,22 37,14" fill="none" stroke="' + c + '" stroke-width="1.5"/>' +
        '<line x1="22" y1="22" x2="22" y2="38" stroke="' + c + '" stroke-width="1.5"/>' +
        '<circle cx="22" cy="22" r="2.6" fill="' + c + '"/>';
    } else if (k === 'pq_vault' || k === 'vault' || k === 'wot' || k === 'wot_id' || k === 'pqc' || k === 'lock') {
      inner =
        '<rect x="9" y="19" width="26" height="18" fill="#FFFFFF" stroke="#111111" stroke-width="1.6"/>' +
        '<path d="M15 19 V13 A7 7 0 0 1 29 13 V19" fill="none" stroke="' + c + '" stroke-width="1.8"/>' +
        '<rect x="19" y="25" width="6" height="6" fill="' + c + '"/>' +
        '<line x1="13" y1="28" x2="17" y2="28" stroke="#CBD5E1" stroke-width="1.2"/>' +
        '<line x1="27" y1="28" x2="31" y2="28" stroke="#CBD5E1" stroke-width="1.2"/>';
    } else if (k === 'insurance_cert' || k === 'shield' || k === 'fubon' || k === 'insurance' || k === 'cert' || k === 'certificate' || k === 'turing') {
      inner =
        '<path d="M22 6 L36 11 V23 C36 31 29 36 22 39 C15 36 8 31 8 23 V11 Z" fill="#FFFFFF" stroke="#111111" stroke-width="1.6"/>' +
        '<path d="M16 22 L20.5 26.5 L29 17.5" fill="none" stroke="' + c + '" stroke-width="2"/>';
    } else if (k === 'pet_receipt' || k === 'pet' || k === 'petscare' || k === 'petlinker') {
      inner =
        '<rect x="7" y="7" width="30" height="30" fill="#FFFFFF" stroke="#111111" stroke-width="1.6"/>' +
        '<circle cx="16" cy="17" r="2.2" fill="' + c + '"/>' +
        '<circle cx="22" cy="14.5" r="2.2" fill="' + c + '"/>' +
        '<circle cx="28" cy="17" r="2.2" fill="' + c + '"/>' +
        '<path d="M16 27 C16 22 28 22 28 27 C28 30 16 30 16 27 Z" fill="#EFF6FF" stroke="#111111" stroke-width="1.4"/>';
    } else if (k === 'ticket' || k === 'hospitality' || k === 'pass' || k === 'turing_hospitality') {
      inner =
        '<path d="M6 13 H38 V19 A3 3 0 0 0 38 25 V31 H6 V25 A3 3 0 0 0 6 19 Z" fill="#FFFFFF" stroke="#111111" stroke-width="1.6"/>' +
        '<line x1="27" y1="13" x2="27" y2="31" stroke="' + c + '" stroke-width="1.4" stroke-dasharray="2.5 2.5"/>' +
        '<line x1="11" y1="20" x2="22" y2="20" stroke="' + c + '" stroke-width="1.6"/>' +
        '<line x1="11" y1="25" x2="19" y2="25" stroke="#94A3B8" stroke-width="1.3"/>';
    } else if (k === 'hospital_cross' || k === 'incucai' || k === 'health' || k === 'healthcare' || k === 'clinical') {
      inner =
        '<rect x="6" y="6" width="32" height="32" fill="#FFFFFF" stroke="#111111" stroke-width="1.6"/>' +
        '<path d="M19 12 H25 V19 H32 V25 H25 V32 H19 V25 H12 V19 H19 Z" fill="#ECFDF5" stroke="' + c + '" stroke-width="1.6"/>';
    } else if (k === 'industrial_aas' || k === 'siemens' || k === 'sirius' || k === 'aas' || k === 'plc') {
      inner =
        '<rect x="8" y="6" width="28" height="32" fill="#FFFFFF" stroke="#111111" stroke-width="1.6"/>' +
        '<rect x="13" y="11" width="18" height="9" fill="#EFF6FF" stroke="' + c + '" stroke-width="1.4"/>' +
        '<circle cx="15" cy="28" r="2.2" fill="#111111"/>' +
        '<circle cx="22" cy="28" r="2.2" fill="' + c + '"/>' +
        '<circle cx="29" cy="28" r="2.2" fill="#111111"/>' +
        '<line x1="12" y1="34" x2="32" y2="34" stroke="#CBD5E1" stroke-width="1.2"/>';
    } else if (k === 'concrete_iot' || k === 'jumbo' || k === 'jumbo_block' || k === 'iot' || k === 'sensor') {
      inner =
        '<rect x="7" y="23" width="30" height="14" fill="#FFFFFF" stroke="#111111" stroke-width="1.6"/>' +
        '<line x1="15" y1="23" x2="15" y2="37" stroke="#CBD5E1" stroke-width="1.2"/>' +
        '<line x1="29" y1="23" x2="29" y2="37" stroke="#CBD5E1" stroke-width="1.2"/>' +
        '<path d="M16 17 A8 8 0 0 1 28 17" fill="none" stroke="' + c + '" stroke-width="1.6"/>' +
        '<path d="M12 13 A13 13 0 0 1 32 13" fill="none" stroke="' + c + '" stroke-width="1.4"/>' +
        '<circle cx="22" cy="20" r="2" fill="' + c + '"/>';
    } else if (k === 'did_anchor' || k === 'did' || k === 'identity' || k === 'anchor' || k === 'gas_station' || k === 'funding') {
      inner =
        '<circle cx="16" cy="22" r="8" fill="#FFFFFF" stroke="#111111" stroke-width="1.6"/>' +
        '<circle cx="16" cy="22" r="3" fill="' + c + '"/>' +
        '<path d="M24 22 H38 M33 22 V28 M38 22 V26" fill="none" stroke="' + c + '" stroke-width="1.8"/>';
    } else {
      inner =
        '<rect x="6" y="6" width="32" height="32" fill="#FFFFFF" stroke="#111111" stroke-width="1.6"/>' +
        '<rect x="13" y="13" width="18" height="18" fill="#EFF6FF" stroke="' + c + '" stroke-width="1.5"/>' +
        '<path d="M17 22 L20.5 25.5 L27 18.5" fill="none" stroke="#111111" stroke-width="1.6"/>';
    }

    return (
      '<svg class="sw2-pc-svg" viewBox="0 0 44 44" width="' + size + '" height="' + size + '" aria-hidden="true" focusable="false">' +
        inner +
      '</svg>'
    );
  }

  /* ---- Card Normalization & Global/Scoped Registry ---- */
  var cardRegistry = Object.create(null);
  var autoIdSeq = 0;

  function normalizeCard(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var id = raw.id ? String(raw.id) : 'sw2-pc-' + (++autoIdSeq);
    var isDemo = Boolean(raw.isDemo || raw.is_demo || raw.provenanceTier === 'demo');
    var tier = raw.provenanceTier || (isDemo ? 'demo' : 'tier1_onchain');

    var emblem =
      typeof raw.emblem === 'string'
        ? { kind: raw.emblem, monogram: raw.monogram || '', accent: raw.accent || '' }
        : (raw.emblem && typeof raw.emblem === 'object' ? raw.emblem : { kind: raw.emblemKind || raw.icon || 'proof', monogram: raw.monogram || '', accent: raw.accent || '' });

    var media = raw.media && typeof raw.media === 'object'
      ? {
          imageUrl: normalizeImageUrl(raw.media.imageUrl || raw.media.url || ''),
          fallbackKind: raw.media.fallbackKind || emblem.kind || 'proof',
          alt: raw.media.alt || raw.title || 'Verified on-chain record',
          tags: Array.isArray(raw.media.tags) ? raw.media.tags : [],
        }
      : null;

    var fields = [];
    if (Array.isArray(raw.fields)) {
      for (var i = 0; i < raw.fields.length; i++) {
        var f = raw.fields[i];
        if (!f || f.value == null || f.value === '') continue;
        fields.push({
          label: String(f.label || f.k || ''),
          value: String(f.value),
          fullValue: f.fullValue != null ? String(f.fullValue) : String(f.value),
          mono: Boolean(f.mono || f.copyable),
          copyable: Boolean(f.copyable),
          accent: f.accent || '',
        });
      }
    }

    var links = [];
    if (Array.isArray(raw.links)) {
      for (var j = 0; j < raw.links.length; j++) {
        var lk = raw.links[j];
        var href = lk && safeUrl(lk.url || lk.href);
        if (!href) continue;
        links.push({
          label: String(lk.label || 'Verify Link'),
          url: href,
          primary: Boolean(lk.primary || j === 0),
        });
      }
    } else {
      if (raw.explorerUrl && safeUrl(raw.explorerUrl)) {
        links.push({ label: 'Verify on IOTA Explorer', url: safeUrl(raw.explorerUrl), primary: true });
      }
      if (raw.verifyUrl && safeUrl(raw.verifyUrl)) {
        links.push({ label: raw.verifyLabel || 'Open External Verifier', url: safeUrl(raw.verifyUrl), primary: !links.length });
      }
    }

    return {
      id: id,
      projectId: raw.projectId || '',
      projectName: raw.projectName || '',
      categoryBadge: raw.categoryBadge || raw.category || raw.kicker || raw.projectName || 'VERIFIED ON-CHAIN PROOF',
      provenanceTier: tier,
      provenanceLabel: raw.provenanceLabel || (isDemo ? 'CUSTOMER DEMO' : 'VERIFIED ON-CHAIN'),
      isDemo: isDemo,
      title: String(raw.title || 'On-Chain Record'),
      subtitle: raw.subtitle ? String(raw.subtitle) : '',
      emblem: emblem,
      media: media,
      heroStat: raw.heroStat && raw.heroStat.value != null ? raw.heroStat : null,
      timestampUtc: raw.timestampUtc || raw.timestamp || '',
      fields: fields,
      privacyNote: raw.privacyNote || raw.whatStaysPrivate || '',
      demoNotice: raw.demoNotice || raw.guardrail || '',
      links: links,
      tileMeta: raw.tileMeta || '',
      ctaLabel: raw.ctaLabel || 'Inspect Proof →',
    };
  }

  function registerCards(cardsOrMap) {
    if (!cardsOrMap) return;
    if (Array.isArray(cardsOrMap)) {
      for (var i = 0; i < cardsOrMap.length; i++) {
        var c = normalizeCard(cardsOrMap[i]);
        if (c) cardRegistry[c.id] = c;
      }
      return;
    }
    if (typeof cardsOrMap === 'object') {
      for (var k in cardsOrMap) {
        if (!Object.prototype.hasOwnProperty.call(cardsOrMap, k)) continue;
        var item = cardsOrMap[k];
        if (item && typeof item === 'object') {
          if (!item.id) item = Object.assign({ id: k }, item);
          var norm = normalizeCard(item);
          if (norm) {
            cardRegistry[k] = norm;
            cardRegistry[norm.id] = norm;
          }
        }
      }
    }
  }

  /* ---- Singleton Modal / Bottom-Sheet Surface ---- */
  var state = {
    scrim: null,
    modal: null,
    activeCard: null,
    lastTrigger: null,
    openedAt: 0,
    prevBodyOverflow: '',
    globalBound: false,
    copyTimers: [],
  };

  function copyTextToClipboard(text, btn) {
    var done = function () {
      if (!btn) return;
      var orig = btn.getAttribute('data-orig-label') || 'Copy';
      btn.setAttribute('data-orig-label', orig);
      btn.textContent = 'Copied ✓';
      btn.classList.add('is-copied');
      var t = setTimeout(function () {
        btn.textContent = orig;
        btn.classList.remove('is-copied');
      }, 1500);
      state.copyTimers.push(t);
    };
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text).then(done, function () {
        fallbackCopy(text, done);
      });
    } else {
      fallbackCopy(text, done);
    }
  }

  function fallbackCopy(text, cb) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      if (cb) cb();
    } catch (_) {}
  }

  function ensureModalDom() {
    if (state.scrim && state.modal) return;

    var scrim = document.createElement('div');
    scrim.id = 'sw2-proof-card-scrim';
    scrim.className = 'sw2-pc-scrim';
    scrim.setAttribute('role', 'presentation');

    var modal = document.createElement('div');
    modal.id = 'sw2-proof-card-modal';
    modal.className = 'sw2-pc-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'sw2-pc-dialog-title');

    scrim.appendChild(modal);

    var downOnBackdrop = false;
    scrim.addEventListener('pointerdown', function (ev) {
      downOnBackdrop = ev.target === scrim;
    });
    scrim.addEventListener('click', function (ev) {
      if (Date.now() - state.openedAt < 350) return;
      if (ev.target === scrim && downOnBackdrop) closeProofCard();
      downOnBackdrop = false;
    });

    document.body.appendChild(scrim);
    state.scrim = scrim;
    state.modal = modal;
  }

  function renderEmblemHtml(emblem, size) {
    var emb = emblem || { kind: 'proof' };
    return proofEmblemSvg(emb.kind || 'proof', {
      monogram: emb.monogram || emb.label || '',
      accent: emb.accent || '',
      size: size || 44,
    });
  }

  function renderModalHtml(card) {
    var badgeCls = card.isDemo
      ? 'sw2-badge sw2-badge--warn'
      : card.provenanceTier === 'tier1_onchain'
      ? 'sw2-badge sw2-badge--verified'
      : 'sw2-badge';

    var mediaHtml = '';
    if (card.media && (card.media.imageUrl || card.media.fallbackKind)) {
      var fbSvg = proofEmblemSvg(card.media.fallbackKind || card.emblem.kind || 'car_sedan', {
        monogram: card.emblem.monogram || '',
        accent: card.emblem.accent || '',
        width: 148,
        height: 78,
        size: 48,
      });
      if (card.media.imageUrl) {
        mediaHtml =
          '<div class="sw2-pc-media-stage">' +
            '<img class="sw2-pc-media-img" src="' + esc(card.media.imageUrl) + '" alt="' + esc(card.media.alt || card.title) + '" loading="lazy" decoding="async" referrerpolicy="no-referrer" />' +
            '<div class="sw2-pc-media-fallback" hidden>' + fbSvg + '</div>' +
          '</div>';
      }
    }

    var demoHtml = '';
    if (card.isDemo || card.demoNotice) {
      demoHtml =
        '<div class="sw2-pc-demo-banner">' +
          '<span class="sw2-badge sw2-badge--warn">' + esc(card.isDemo ? 'Demo / Sample Guardrail' : 'Provenance Note') + '</span>' +
          '<div>' + esc(card.demoNotice || 'Flagged transparently as a customer demo or test fixture rather than a production shipment.') + '</div>' +
        '</div>';
    }

    var heroHtml = '';
    if (card.heroStat || card.timestampUtc) {
      heroHtml =
        '<div class="sw2-pc-hero-band">' +
          (card.heroStat
            ? '<div class="sw2-pc-hero-stat">' +
                '<div class="sw2-pc-hero-lbl">' + esc(card.heroStat.label || 'VERIFIED METRIC') + '</div>' +
                '<div class="sw2-pc-hero-val sw2-mono">' + esc(card.heroStat.value) + '</div>' +
                (card.heroStat.sub ? '<div class="sw2-pc-hero-sub">' + esc(card.heroStat.sub) + '</div>' : '') +
              '</div>'
            : '') +
          (card.timestampUtc
            ? '<div class="sw2-pc-hero-ts">' +
                '<div class="sw2-pc-hero-lbl">ON-CHAIN TIMESTAMP</div>' +
                '<div class="sw2-pc-ts-val sw2-mono">' + esc(card.timestampUtc) + '</div>' +
              '</div>'
            : '') +
        '</div>';
    }

    var fieldsHtml = '';
    if (card.fields.length) {
      fieldsHtml =
        '<div class="sw2-pc-fields">' +
          card.fields.map(function (f, idx) {
            var valCls = 'sw2-pc-field-val' + (f.mono ? ' sw2-mono' : '');
            var accentStyle = f.accent ? ' style="color:' + esc(f.accent) + ';"' : '';
            var copyBtn = f.copyable
              ? '<button type="button" class="sw2-pc-copy-btn" data-copy-idx="' + idx + '" aria-label="Copy ' + esc(f.label) + '">Copy</button>'
              : '';
            return (
              '<div class="sw2-pc-field">' +
                '<div class="sw2-pc-field-top">' +
                  '<span class="sw2-pc-field-lbl">' + esc(f.label) + '</span>' +
                  copyBtn +
                '</div>' +
                '<div class="' + valCls + '"' + accentStyle + '>' + esc(f.value) + '</div>' +
              '</div>'
            );
          }).join('') +
        '</div>';
    }

    var privacyHtml = '';
    if (card.privacyNote) {
      privacyHtml =
        '<div class="sw2-pc-privacy">' +
          '<div class="sw2-pc-privacy-kicker">What Stays Private / Off-Chain</div>' +
          '<div class="sw2-pc-privacy-body">' + esc(card.privacyNote) + '</div>' +
        '</div>';
    }

    var footHtml = '';
    if (card.links.length) {
      footHtml =
        '<div class="sw2-pc-foot">' +
          card.links.map(function (lk, i) {
            var cls = lk.primary || i === 0 ? 'sw2-pc-btn sw2-pc-btn--primary' : 'sw2-pc-btn sw2-pc-btn--secondary';
            var lbl = lk.label.indexOf('↗') >= 0 ? lk.label : lk.label + ' ↗';
            return (
              '<a class="' + cls + '" href="' + esc(lk.url) + '" target="_blank" rel="noopener noreferrer">' +
                esc(lbl) +
              '</a>'
            );
          }).join('') +
        '</div>';
    }

    return (
      '<div class="sw2-pc-head">' +
        '<div class="sw2-pc-head-main">' +
          '<div class="sw2-pc-emblem">' + renderEmblemHtml(card.emblem, 44) + '</div>' +
          '<div class="sw2-pc-head-text">' +
            '<div class="sw2-pc-head-badges">' +
              '<span class="sw2-pc-kicker">' + esc(card.categoryBadge) + '</span>' +
              '<span class="' + badgeCls + '">' + esc(card.provenanceLabel) + '</span>' +
            '</div>' +
            '<h3 id="sw2-pc-dialog-title" class="sw2-pc-title">' + esc(card.title) + '</h3>' +
            (card.subtitle ? '<div class="sw2-pc-subtitle">' + esc(card.subtitle) + '</div>' : '') +
          '</div>' +
        '</div>' +
        '<button type="button" class="sw2-pc-close" aria-label="Close proof card">×</button>' +
      '</div>' +
      '<div class="sw2-pc-body">' +
        mediaHtml +
        demoHtml +
        heroHtml +
        fieldsHtml +
        privacyHtml +
      '</div>' +
      footHtml
    );
  }

  function wireMediaFallbacks(root) {
    if (!root) return;
    var imgs = root.querySelectorAll('img.sw2-pc-media-img, img.sw2-pc-tile-img');
    for (var i = 0; i < imgs.length; i++) {
      (function (img) {
        if (img.getAttribute('data-fb-bound') === '1') return;
        img.setAttribute('data-fb-bound', '1');
        var showFallback = function () {
          img.hidden = true;
          img.style.display = 'none';
          var fb = img.nextElementSibling;
          if (fb && (fb.classList.contains('sw2-pc-media-fallback') || fb.classList.contains('sw2-pc-tile-fallback'))) {
            fb.hidden = false;
            fb.style.display = 'flex';
          }
        };
        img.addEventListener('error', showFallback);
        if (img.complete && img.naturalWidth === 0) {
          showFallback();
        }
      })(imgs[i]);
    }
  }

  function closeProofCard() {
    for (var i = 0; i < state.copyTimers.length; i++) clearTimeout(state.copyTimers[i]);
    state.copyTimers = [];
    if (state.scrim && state.scrim.classList.contains('is-open')) {
      state.scrim.classList.remove('is-open');
      document.body.style.overflow = state.prevBodyOverflow || '';
    }
    var trig = state.lastTrigger;
    state.activeCard = null;
    state.lastTrigger = null;
    if (trig && typeof trig.focus === 'function' && document.body.contains(trig)) {
      try { trig.focus({ preventScroll: true }); } catch (_) {}
    }
  }

  function openProofCard(cardData, triggerEl) {
    var card = typeof cardData === 'string' ? cardRegistry[cardData] : normalizeCard(cardData);
    if (!card) return false;

    if (typeof Sw2.closeGlossary === 'function') {
      Sw2.closeGlossary();
    }
    ensureGlobalListeners();
    ensureModalDom();

    state.lastTrigger = triggerEl || document.activeElement || null;
    state.activeCard = card;
    state.openedAt = Date.now();

    if (!state.scrim.classList.contains('is-open')) {
      state.prevBodyOverflow = document.body.style.overflow || '';
      document.body.style.overflow = 'hidden';
    }

    state.modal.className =
      'sw2-pc-modal' +
      (card.isDemo
        ? ' sw2-pc-modal--demo'
        : card.provenanceTier === 'tier1_onchain'
        ? ' sw2-pc-modal--tier1'
        : '');
    state.modal.setAttribute('data-active-proof-id', card.id);
    state.modal.innerHTML = renderModalHtml(card);

    var closeBtn = state.modal.querySelector('.sw2-pc-close');
    if (closeBtn) closeBtn.addEventListener('click', closeProofCard);

    var copyBtns = state.modal.querySelectorAll('.sw2-pc-copy-btn[data-copy-idx]');
    for (var i = 0; i < copyBtns.length; i++) {
      copyBtns[i].addEventListener('click', function (ev) {
        ev.stopPropagation();
        var idx = Number(this.getAttribute('data-copy-idx'));
        var f = card.fields[idx];
        if (f) copyTextToClipboard(f.fullValue || f.value, this);
      });
    }

    wireMediaFallbacks(state.modal);
    state.scrim.classList.add('is-open');

    if (closeBtn && typeof closeBtn.focus === 'function') {
      try { closeBtn.focus({ preventScroll: true }); } catch (_) {}
    }

    try {
      document.dispatchEvent(new CustomEvent('sw2:proof-card-open', { detail: { id: card.id } }));
    } catch (_) {}
    return true;
  }

  /* ---- Reusable Clickable Visual Proof Card Grid ---- */
  function renderProofCardGrid(cards, opts) {
    ensureGlobalListeners();
    var list = Array.isArray(cards) ? cards : [];
    var o = opts || {};
    var cols = Number(o.cols) || (list.length === 2 ? 2 : 3);
    var compact = Boolean(o.compact);
    var showMedia = Boolean(o.showMedia);
    var gridCls =
      'sw2-pc-grid sw2-pc-grid--' + cols + (compact ? ' sw2-pc-grid--compact' : '');

    var tilesHtml = list.map(function (raw) {
      var card = normalizeCard(raw);
      if (!card) return '';
      cardRegistry[card.id] = card;

      var tierCls = card.isDemo
        ? ' sw2-pc-tile--demo'
        : card.provenanceTier === 'tier1_onchain'
        ? ' sw2-pc-tile--tier1'
        : ' sw2-pc-tile--standard';

      var mediaStrip = '';
      if (showMedia && card.media) {
        var tagsHtml = (card.media.tags || []).map(function (tg) {
          var tone = tg && tg.tone ? ' sw2-pc-media-tag--' + esc(tg.tone) : '';
          var lbl = typeof tg === 'string' ? tg : (tg && tg.label ? tg.label : '');
          return lbl ? '<span class="sw2-pc-media-tag' + tone + '">' + esc(lbl) + '</span>' : '';
        }).join('');
        var fbSvg = proofEmblemSvg(card.media.fallbackKind || card.emblem.kind || 'car_sedan', {
          monogram: card.emblem.monogram || '',
          accent: card.emblem.accent || '',
          width: 120,
          height: 64,
          size: 44,
        });
        mediaStrip =
          '<div class="sw2-pc-tile-media">' +
            (card.media.imageUrl
              ? '<img class="sw2-pc-tile-img" src="' + esc(card.media.imageUrl) + '" alt="' + esc(card.media.alt || card.title) + '" loading="lazy" decoding="async" referrerpolicy="no-referrer" />' +
                '<div class="sw2-pc-tile-fallback" hidden>' + fbSvg + '</div>'
              : '<div class="sw2-pc-tile-fallback" style="display:flex;">' + fbSvg + '</div>') +
            (tagsHtml ? '<div class="sw2-pc-media-tags">' + tagsHtml + '</div>' : '') +
          '</div>';
      }

      var badgeCls = card.isDemo
        ? 'sw2-badge sw2-badge--warn'
        : card.provenanceTier === 'tier1_onchain'
        ? 'sw2-badge sw2-badge--verified'
        : 'sw2-badge';

      return (
        '<article class="sw2-pc-tile' + tierCls + '" role="button" tabindex="0" data-proof-card-id="' + esc(card.id) + '" aria-label="' + esc('Inspect proof: ' + card.title) + '">' +
          mediaStrip +
          '<div class="sw2-pc-tile-inner">' +
            '<div class="sw2-pc-tile-head">' +
              (!mediaStrip ? '<div class="sw2-pc-emblem">' + renderEmblemHtml(card.emblem, 44) + '</div>' : '') +
              '<div class="sw2-pc-tile-meta">' +
                '<div class="sw2-pc-tile-kicker">' + esc(card.categoryBadge) + '</div>' +
                '<div class="sw2-pc-tile-title">' + esc(card.title) + '</div>' +
              '</div>' +
            '</div>' +
            (card.subtitle ? '<div class="sw2-pc-tile-sub">' + esc(card.subtitle) + '</div>' : '') +
            (card.heroStat
              ? '<div class="sw2-pc-tile-stat">' +
                  '<span class="sw2-mono sw2-pc-tile-stat-val">' + esc(card.heroStat.value) + '</span>' +
                  (card.heroStat.sub ? '<span class="sw2-pc-tile-stat-sub">' + esc(card.heroStat.sub) + '</span>' : '') +
                '</div>'
              : '') +
            '<div class="sw2-pc-tile-foot">' +
              '<span class="' + badgeCls + '">' + esc(card.isDemo ? 'Demo' : (card.tileMeta || card.provenanceLabel)) + '</span>' +
              '<span class="sw2-pc-cta">' + esc(card.ctaLabel) + '</span>' +
            '</div>' +
          '</div>' +
        '</article>'
      );
    }).join('');

    return (
      '<div class="' + gridCls + '"' +
      (o.ariaLabel ? ' aria-label="' + esc(o.ariaLabel) + '"' : '') +
      '>' +
        tilesHtml +
      '</div>'
    );
  }

  /* ---- Scroll-Safe Global + Root-Scoped Proof Card Delegation ---- */
  function findProofTrigger(target) {
    if (!target || typeof target.closest !== 'function') return null;
    if (target.closest('a[href], button.sw2-term, button.sw2-help-btn, .sw2-pc-copy-btn')) return null;
    return target.closest('[data-proof-card-id]');
  }

  function ensureGlobalListeners() {
    if (state.globalBound) return;
    state.globalBound = true;

    var touchStart = null;
    var lastPointerOpenTs = 0;

    document.addEventListener('pointerdown', function (ev) {
      var el = findProofTrigger(ev.target);
      if (!el) {
        touchStart = null;
        return;
      }
      touchStart = {
        x: ev.clientX,
        y: ev.clientY,
        el: el,
        pointerType: ev.pointerType || 'mouse',
      };
    });

    document.addEventListener('pointerup', function (ev) {
      if (!touchStart) return;
      var st = touchStart;
      touchStart = null;
      if (st.pointerType !== 'touch') return;
      var el = findProofTrigger(ev.target);
      if (!el || el !== st.el) return;
      if (Math.abs(ev.clientX - st.x) >= 8 || Math.abs(ev.clientY - st.y) >= 8) return; // User scrolled
      var id = el.getAttribute('data-proof-card-id');
      if (id && cardRegistry[id]) {
        ev.preventDefault();
        lastPointerOpenTs = Date.now();
        openProofCard(cardRegistry[id], el);
      }
    });

    document.addEventListener('click', function (ev) {
      if (Date.now() - lastPointerOpenTs < 400) return;
      var el = findProofTrigger(ev.target);
      if (!el) return;
      var id = el.getAttribute('data-proof-card-id');
      if (id && cardRegistry[id]) {
        ev.stopPropagation();
        openProofCard(cardRegistry[id], el);
      }
    });

    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') {
        if (state.activeCard) closeProofCard();
        return;
      }
      if (ev.key !== 'Enter' && ev.key !== ' ') return;
      var el = findProofTrigger(ev.target);
      if (!el) return;
      var id = el.getAttribute('data-proof-card-id');
      if (id && cardRegistry[id]) {
        ev.preventDefault();
        openProofCard(cardRegistry[id], el);
      }
    });

    window.addEventListener('hashchange', closeProofCard);
    document.addEventListener('sw2:chart-scrub-start', closeProofCard);
  }

  function bindProofCards(rootEl, cardMap) {
    ensureGlobalListeners();
    if (cardMap) registerCards(cardMap);
    if (rootEl) wireMediaFallbacks(rootEl);
  }

  /* ---- Export Public API on window.IotaSw2 ---- */
  Sw2.openProofCard = openProofCard;
  Sw2.closeProofCard = closeProofCard;
  Sw2.renderProofCardGrid = renderProofCardGrid;
  Sw2.bindProofCards = bindProofCards;
  Sw2.proofEmblemSvg = proofEmblemSvg;
  Sw2.registerProofCards = registerCards;
  Sw2._proofCardRegistry = cardRegistry;
})();
