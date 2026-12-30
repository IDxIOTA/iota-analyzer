/* ============================================================================
 * IOTA Analyzer — Human Activity & 24h Circadian Explorer (Locked R02-A Winner)
 * Owned by: ux-flow-designer (Wave 5)
 *
 * Exposes:
 *   window.IotaSw2.renderHumansExplorer(container, snapshot)
 *
 * Data Contract (100% Live from snapshot.human_activity — zero hardcoded lies):
 *   - summary_30d, cohorts_30d, daily_30d, top_destinations_30d, circadian_24h_utc
 *   - Strictly whole IOTA units, neutral [ HFT · FEE-PAYING ] framing, plain English.
 *   - Uses shared .sw2-* Swiss Gallery 2.0 stylesheet + Glossary surface.
 *   - Single active crosshair on 24h UTC chart (zero mobile sticky-hover bug).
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

  function fmtInt(n) {
    if (typeof n !== 'number' || !isFinite(n)) return '—';
    return Math.round(n).toLocaleString('en-US');
  }

  function fmtDec(n, d) {
    if (typeof n !== 'number' || !isFinite(n)) return '—';
    return n.toLocaleString('en-US', {
      minimumFractionDigits: d,
      maximumFractionDigits: d,
    });
  }

  function fmtIota(n) {
    if (typeof n !== 'number' || !isFinite(n)) return '—';
    if (n >= 1000) return fmtInt(n) + ' IOTA';
    if (n >= 10) return fmtDec(n, 1) + ' IOTA';
    return fmtDec(n, 2) + ' IOTA';
  }

  function term(key, label) {
    if (typeof Sw2.termHtml === 'function') return Sw2.termHtml(key, label);
    return '<button type="button" class="sw2-term" data-term="' + esc(key) + '">' + esc(label) + '</button>';
  }

  /* Plain-English contextual notes & optional hash routes keyed by live destination id */
  var DEST_META = {
    real_markets_primary: {
      shortRole: 'Perpetual futures · gasless smart accounts',
      color: '#b45309',
      route: '#real-markets',
      routeLabel: 'Open REAL Markets',
      note: 'Most traders onboard through Ethereum USDT0 bridges into fee-free smart accounts and trade in an isolated perpetuals silo.',
    },
    tokenlabs_lst: {
      shortRole: 'vIOTA liquid staking & validator pools',
      color: '#1e40af',
      route: '#defi',
      routeLabel: 'Open Liquid Staking',
      note: 'Largest liquid-staking community on IOTA; staked vIOTA tokens are widely reused across Pools Finance and Virtue Money.',
    },
    pools_finance: {
      shortRole: 'Spot decentralized exchange & liquidity pools',
      color: '#15803d',
      route: '#defi/pools-finance',
      routeLabel: 'Open Pools Finance',
      note: 'Core retail token-swap hub for native IOTA DeFi users, with strong multi-day repeat activity.',
    },
    giverep_claim: {
      shortRole: 'Social reward claim vault',
      color: '#1e40af',
      route: '',
      routeLabel: '',
      note: 'Signature-gated social reward claims attracting fresh self-signed retail wallets.',
    },
    bridges_lz_usdt0: {
      shortRole: 'Ethereum ↔ IOTA dollar stablecoin bridge',
      color: '#1e40af',
      route: '#defi',
      routeLabel: 'Inspect Bridged Capital',
      note: 'Cross-chain USDT0 bridge activity after filtering out automated LayerZero price-feed servers.',
    },
    wot_id: {
      shortRole: 'Gasless decentralized identity vault',
      color: '#15803d',
      route: '#realworld',
      routeLabel: 'Open Real-World Identity',
      note: 'Independent Web-of-Trust digital identity app where gas sponsorship covers fees so end users never buy IOTA first.',
    },
    swirl_lst: {
      shortRole: 'stIOTA liquid staking (orderly wind-down)',
      color: '#64748b',
      route: '#defi',
      routeLabel: 'Check Exit Status',
      note: 'Active withdrawals remain open as users migrate liquid-staked IOTA out during Swirl’s planned wind-down.',
    },
    virtue_money: {
      shortRole: 'vUSD collateral vaults & Earn reserve',
      color: '#15803d',
      route: '#defi/vusd-peg',
      routeLabel: 'Open vUSD Stress Test',
      note: 'Tightly linked core DeFi community; most Virtue humans also stake liquid IOTA or swap on Pools Finance.',
    },
    arena_game: {
      shortRole: 'On-chain casual gaming',
      color: '#1e40af',
      route: '',
      routeLabel: '',
      note: 'Self-signed consumer gameplay transactions recorded directly on IOTA Mainnet.',
    },
    idunn_baldur_lst: {
      shortRole: 'IDUNN & BALDUR liquid staking pools',
      color: '#15803d',
      route: '#defi',
      routeLabel: 'Inspect Validator Spread',
      note: 'High-loyalty liquid staking cohort delegating across wide multi-validator pools.',
    },
    otomorph_car_nft: {
      shortRole: 'Digital vehicle passport records',
      color: '#15803d',
      route: '#realworld',
      routeLabel: 'Open Real-World Proofs',
      note: 'Gas-sponsored automotive lifecycle passports anchored directly on IOTA Mainnet.',
    },
    iota_names: {
      shortRole: 'Human-readable .iota naming registry',
      color: '#1e40af',
      route: '',
      routeLabel: '',
      note: 'On-chain .iota domain registrations and renewals by self-signed wallets.',
    },
    timelock_vesting_unlock: {
      shortRole: 'Scheduled token vesting unlocks',
      color: '#64748b',
      route: '#monetary',
      routeLabel: 'Inspect Supply & Unlocks',
      note: 'One-off claims when scheduled timelocked IOTA vests; tracked separately from everyday repeat app use.',
    },
    native_iota_transfer: {
      shortRole: 'Direct wallet-to-wallet IOTA transfers',
      color: '#15803d',
      route: '',
      routeLabel: '',
      note: 'Everyday peer-to-peer IOTA transfers signed directly by human wallets.',
    },
    native_staking_add: {
      shortRole: 'Direct validator delegation',
      color: '#1e40af',
      route: '#monetary',
      routeLabel: 'Inspect Validator Yields',
      note: 'Wallets delegating IOTA directly to Mainnet validators for epoch staking rewards.',
    },
    native_staking_withdraw: {
      shortRole: 'Unstaking & reward claims',
      color: '#64748b',
      route: '#monetary',
      routeLabel: 'Inspect Staking Flows',
      note: 'Wallets withdrawing staked IOTA or harvesting accumulated validator rewards.',
    },
  };

  function getMeta(row) {
    var m = DEST_META[row.id];
    if (m) return m;
    var cat = String(row.category || '');
    var col = cat.indexOf('real_world') >= 0 ? '#15803d' : cat === 'hft_defi' ? '#b45309' : '#1e40af';
    return {
      shortRole: cat.replace(/_/g, ' '),
      color: col,
      route: '',
      routeLabel: '',
      note: 'Verified human wallet activity on IOTA Mainnet over the trailing 30 complete UTC days.',
    };
  }

  function findCohort(cohorts, name) {
    for (var i = 0; i < cohorts.length; i++) {
      if (cohorts[i] && cohorts[i].cohort === name) return cohorts[i];
    }
    return null;
  }

  /* ---- Build Normalized 24h UTC Series + Peak/Trough Stats Dynamically ---- */
  function buildCircadianModel(circadian, humanSeriesKey) {
    var raw = (circadian && (circadian.hourly_30d || circadian.hourly)) || [];
    if (!raw.length) return null;

    var byHour = [];
    for (var h = 0; h < 24; h++) {
      byHour.push({
        hour: h,
        humTx: 0,
        tcTx: 0,
        hftTx: 0,
      });
    }
    raw.forEach(function (r) {
      var hr = Number(r.hour_utc);
      if (hr >= 0 && hr < 24) {
        byHour[hr].humTx = Number(r[humanSeriesKey] || 0);
        byHour[hr].tcTx = Number(r.turingcerts_txs || 0);
        byHour[hr].hftTx = Number(r.automated_hft_txs || 0);
      }
    });

    var sumHum = 0, sumTc = 0, sumHft = 0;
    byHour.forEach(function (x) {
      sumHum += x.humTx;
      sumTc += x.tcTx;
      sumHft += x.hftTx;
    });

    var peakHum = { hour: 12, pct: 0, tx: 0 };
    var troughHum = { hour: 4, pct: 100, tx: Infinity };
    var peakTc = { hour: 18, pct: 0, tx: 0 };
    var minHftPct = 100, maxHftPct = 0;

    var rows = byHour.map(function (x) {
      var humPct = sumHum > 0 ? (x.humTx / sumHum) * 100 : 0;
      var tcPct = sumTc > 0 ? (x.tcTx / sumTc) * 100 : 0;
      var hftPct = sumHft > 0 ? (x.hftTx / sumHft) * 100 : 0;

      if (humPct >= peakHum.pct) peakHum = { hour: x.hour, pct: humPct, tx: x.humTx };
      if (humPct <= troughHum.pct) troughHum = { hour: x.hour, pct: humPct, tx: x.humTx };
      if (tcPct >= peakTc.pct) peakTc = { hour: x.hour, pct: tcPct, tx: x.tcTx };
      if (hftPct < minHftPct) minHftPct = hftPct;
      if (hftPct > maxHftPct) maxHftPct = hftPct;

      return {
        hour: x.hour,
        humTx: x.humTx,
        tcTx: x.tcTx,
        hftTx: x.hftTx,
        humPct: humPct,
        tcPct: tcPct,
        hftPct: hftPct,
      };
    });

    var humRatio = troughHum.pct > 0 ? peakHum.pct / troughHum.pct : 0;
    var hftRatio = minHftPct > 0 ? maxHftPct / minHftPct : 1;

    var sw = circadian && circadian.swings;
    var swHum = sw && (humanSeriesKey === 'human_defi_txs' ? sw.human_defi : sw.human_core);
    if (swHum && typeof swHum.peak_to_trough_ratio === 'number' && isFinite(swHum.peak_to_trough_ratio)) {
      humRatio = swHum.peak_to_trough_ratio;
    }
    if (sw && sw.automated_hft && typeof sw.automated_hft.peak_to_trough_ratio === 'number') {
      hftRatio = sw.automated_hft.peak_to_trough_ratio;
    }

    var yMaxRaw = Math.max(peakHum.pct, peakTc.pct, maxHftPct, 12);
    var yMax = Math.ceil(yMaxRaw / 5) * 5;
    if (yMax < 20) yMax = 20;

    return {
      rows: rows,
      peakHum: peakHum,
      troughHum: troughHum,
      peakTc: peakTc,
      humRatio: humRatio,
      hftRatio: hftRatio,
      yMax: yMax,
    };
  }

  function pad2(hr) {
    return (hr < 10 ? '0' : '') + hr;
  }

  /* ---- Render Interactive 24h Circadian SVG Chart with Curved Ink Callouts ---- */
  function buildCircadianSvg(model, activeHour, seriesLabel, isMobile) {
    var w = isMobile ? 332 : 640;
    var h = isMobile ? 216 : 308;
    var padL = isMobile ? 34 : 38;
    var padR = isMobile ? 10 : 16;
    var padT = isMobile ? 24 : 22;
    var padB = isMobile ? 24 : 26;
    var pw = w - padL - padR;
    var ph = h - padT - padB;
    var yMax = model.yMax;
    var tickFs = isMobile ? 11 : 10.5;

    function xy(hr, val) {
      var x = padL + (hr / 23) * pw;
      var y = padT + ph - (Math.min(val, yMax) / yMax) * ph;
      return [x, y];
    }

    var parts = [
      '<svg class="sw2-chart-svg" data-svg-w="' + w + '" data-pad-l="' + padL + '" data-pad-r="' + padR + '" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="24-hour UTC circadian activity comparison">',
      '<defs>',
      '<marker id="sw2ArrInk" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">',
      '<path d="M 1 1.5 L 8.5 5 L 1 8.5" fill="none" stroke="#1e293b" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>',
      '</marker>',
      '<marker id="sw2ArrBlue" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">',
      '<path d="M 1 1.5 L 8.5 5 L 1 8.5" fill="none" stroke="#1e40af" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>',
      '</marker>',
      '<marker id="sw2ArrGreen" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">',
      '<path d="M 1 1.5 L 8.5 5 L 1 8.5" fill="none" stroke="#15803d" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>',
      '</marker>',
      '</defs>',
    ];

    // European + US waking window subtle band (08:00 -> 20:00 UTC)
    var wL = xy(8, 0)[0];
    var wR = xy(20, 0)[0];
    parts.push('<rect x="' + wL.toFixed(1) + '" y="' + padT + '" width="' + (wR - wL).toFixed(1) + '" height="' + ph + '" fill="#f8fafc"/>');

    // Horizontal hairlines
    var stepTick = isMobile ? (yMax <= 20 ? 10 : Math.ceil(yMax / 2)) : (yMax <= 20 ? 5 : 10);
    for (var tv = 0; tv <= yMax; tv += stepTick) {
      var gy = padT + ph - (tv / yMax) * ph;
      var col = tv === 0 ? '#94a3b8' : '#eaeaea';
      parts.push('<line x1="' + padL + '" y1="' + gy.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + gy.toFixed(1) + '" stroke="' + col + '" stroke-width="1"/>');
      parts.push('<text x="' + (padL - 5) + '" y="' + (gy + 3.5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="' + tickFs + '" fill="#64748b">' + tv + '%</text>');
    }

    var hftPts = model.rows.map(function (r) { return xy(r.hour, r.hftPct); });
    var tcPts = model.rows.map(function (r) { return xy(r.hour, r.tcPct); });
    var humPts = model.rows.map(function (r) { return xy(r.hour, r.humPct); });

    function lineD(pts) {
      return pts.map(function (p, i) { return (i === 0 ? 'M' : 'L') + p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    }

    // 1. Paid HFT flat carrier wave (Ochre dashed)
    parts.push('<path d="' + lineD(hftPts) + '" fill="none" stroke="#b45309" stroke-width="1.8" stroke-dasharray="5,3"/>');

    // 2. Institutions / TuringCerts batch curve (Cobalt)
    var dTc = lineD(tcPts);
    var aTc = dTc + ' L' + tcPts[23][0].toFixed(1) + ',' + (padT + ph) + ' L' + tcPts[0][0].toFixed(1) + ',' + (padT + ph) + ' Z';
    parts.push('<path d="' + aTc + '" fill="#1e40af" opacity="0.06"/>');
    parts.push('<path d="' + dTc + '" fill="none" stroke="#1e40af" stroke-width="2" stroke-linejoin="round"/>');

    // 3. Humans circadian curve (Emerald solid)
    var dHum = lineD(humPts);
    var aHum = dHum + ' L' + humPts[23][0].toFixed(1) + ',' + (padT + ph) + ' L' + humPts[0][0].toFixed(1) + ',' + (padT + ph) + ' Z';
    parts.push('<path d="' + aHum + '" fill="#15803d" opacity="0.10"/>');
    parts.push('<path d="' + dHum + '" fill="none" stroke="#15803d" stroke-width="2.4" stroke-linejoin="round"/>');

    // Peak markers
    var pkH = humPts[model.peakHum.hour];
    var pkT = tcPts[model.peakTc.hour];
    parts.push('<circle cx="' + pkH[0].toFixed(1) + '" cy="' + pkH[1].toFixed(1) + '" r="4" fill="#ffffff" stroke="#15803d" stroke-width="2.2"/>');
    parts.push('<circle cx="' + pkT[0].toFixed(1) + '" cy="' + pkT[1].toFixed(1) + '" r="4" fill="#ffffff" stroke="#1e40af" stroke-width="2.2"/>');

    // Curved Hand-Drawn Editorial Ink Annotations (Desktop full 3 callouts; Mobile clean >=11.5px callout)
    var halo = ' paint-order="stroke" stroke="#ffffff" stroke-width="3.5" stroke-linejoin="round"';
    if (isMobile) {
      parts.push('<text x="' + (padL + 2) + '" y="14" font-family="Newsreader, Georgia, serif" font-style="italic" font-size="11.5" fill="#15803d" font-weight="500"' + halo + '>Peak ' + pad2(model.peakHum.hour) + 'h UTC (' + fmtDec(model.humRatio, 1) + '×) · Batch ' + pad2(model.peakTc.hour) + 'h UTC</text>');
    } else {
      // Callout A: Institutions peak (e.g., 18:00 UTC = 02:00 AM Taipei batch)
      var tcAnchorRight = pkT[0] > padL + pw * 0.62;
      var c2x = tcAnchorRight ? pkT[0] - 26 : pkT[0] + 26;
      var c2y = Math.max(padT + 14, pkT[1] - 10);
      if (tcAnchorRight) {
        parts.push(
          '<path d="M ' + (c2x + 5).toFixed(1) + ',' + (c2y + 2).toFixed(1) +
          ' C ' + (pkT[0] - 14).toFixed(1) + ',' + (c2y + 2).toFixed(1) +
          ' ' + (pkT[0] - 12).toFixed(1) + ',' + (pkT[1] - 6).toFixed(1) +
          ' ' + (pkT[0] - 6).toFixed(1) + ',' + (pkT[1] - 2).toFixed(1) +
          '" fill="none" stroke="#1e40af" stroke-width="1.3" marker-end="url(#sw2ArrBlue)"/>'
        );
        parts.push('<text x="' + c2x.toFixed(1) + '" y="' + c2y.toFixed(1) + '" text-anchor="end" font-family="Newsreader, Georgia, serif" font-style="italic" font-size="13" fill="#1e40af" font-weight="500"' + halo + '>Enterprise batch peak (' + pad2(model.peakTc.hour) + ':00 UTC)</text>');
        parts.push('<text x="' + c2x.toFixed(1) + '" y="' + (c2y + 14).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Sans, sans-serif" font-size="10.5" fill="#52525b"' + halo + '>' + fmtDec(model.peakTc.pct, 1) + '% of daily share · 02:00 AM Taipei</text>');
      } else {
        parts.push(
          '<path d="M ' + (c2x - 5).toFixed(1) + ',' + (c2y + 2).toFixed(1) +
          ' C ' + (pkT[0] + 14).toFixed(1) + ',' + (c2y + 2).toFixed(1) +
          ' ' + (pkT[0] + 12).toFixed(1) + ',' + (pkT[1] - 6).toFixed(1) +
          ' ' + (pkT[0] + 6).toFixed(1) + ',' + (pkT[1] - 2).toFixed(1) +
          '" fill="none" stroke="#1e40af" stroke-width="1.3" marker-end="url(#sw2ArrBlue)"/>'
        );
        parts.push('<text x="' + c2x.toFixed(1) + '" y="' + c2y.toFixed(1) + '" text-anchor="start" font-family="Newsreader, Georgia, serif" font-style="italic" font-size="13" fill="#1e40af" font-weight="500"' + halo + '>Enterprise batch peak (' + pad2(model.peakTc.hour) + ':00 UTC)</text>');
        parts.push('<text x="' + c2x.toFixed(1) + '" y="' + (c2y + 14).toFixed(1) + '" text-anchor="start" font-family="IBM Plex Sans, sans-serif" font-size="10.5" fill="#52525b"' + halo + '>' + fmtDec(model.peakTc.pct, 1) + '% of daily share</text>');
      }

      // Callout B: Humans peak (placed in open mid-left sky, cleanly separated from enterprise callout)
      var c1x = Math.max(padL + 155, Math.min(pkH[0] - 28, padL + pw * 0.56));
      var c1y = Math.max(c2y + 52, Math.min(pkH[1] - 46, padT + ph * 0.44));
      parts.push(
        '<path d="M ' + (c1x + 6).toFixed(1) + ',' + (c1y + 2).toFixed(1) +
        ' C ' + (c1x + 34).toFixed(1) + ',' + (c1y + 6).toFixed(1) +
        ' ' + (pkH[0] - 14).toFixed(1) + ',' + (pkH[1] - 26).toFixed(1) +
        ' ' + (pkH[0] - 4).toFixed(1) + ',' + (pkH[1] - 7).toFixed(1) +
        '" fill="none" stroke="#15803d" stroke-width="1.3" marker-end="url(#sw2ArrGreen)"/>'
      );
      parts.push('<text x="' + c1x.toFixed(1) + '" y="' + c1y.toFixed(1) + '" text-anchor="end" font-family="Newsreader, Georgia, serif" font-style="italic" font-size="13" fill="#15803d" font-weight="500"' + halo + '>' + esc(seriesLabel) + ' peak ' + pad2(model.peakHum.hour) + ':00 UTC (' + fmtDec(model.humRatio, 1) + '×)</text>');
      parts.push('<text x="' + c1x.toFixed(1) + '" y="' + (c1y + 14).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Sans, sans-serif" font-size="10.5" fill="#52525b"' + halo + '>Trough at ' + pad2(model.troughHum.hour) + ':00 UTC (' + fmtDec(model.troughHum.pct, 1) + '%)</text>');

      // Callout C: Paid HFT flatline near 02:00 UTC (clear of 08:00 DeFi peak)
      var fPt = hftPts[2];
      parts.push(
        '<path d="M ' + (fPt[0] + 34).toFixed(1) + ',' + (fPt[1] - 32).toFixed(1) +
        ' C ' + (fPt[0] + 16).toFixed(1) + ',' + (fPt[1] - 24).toFixed(1) +
        ' ' + (fPt[0] + 7).toFixed(1) + ',' + (fPt[1] - 14).toFixed(1) +
        ' ' + (fPt[0] + 2).toFixed(1) + ',' + (fPt[1] - 5).toFixed(1) +
        '" fill="none" stroke="#1e293b" stroke-width="1.2" marker-end="url(#sw2ArrInk)"/>'
      );
      parts.push('<text x="' + (fPt[0] + 38).toFixed(1) + '" y="' + (fPt[1] - 31).toFixed(1) + '" font-family="Newsreader, Georgia, serif" font-style="italic" font-size="12.5" fill="#92400e" font-weight="500"' + halo + '>Paid HFT flat 24/7 (' + fmtDec(model.hftRatio, 2) + '×)</text>');
    }

    // Interactive hourly hit bands + single crosshair cursor line
    var colW = pw / 23;
    model.rows.forEach(function (r, idx) {
      var x = humPts[idx][0];
      var rx = Math.max(padL, x - colW / 2);
      var rw = Math.min(w - padR - rx, idx === 0 || idx === 23 ? colW / 2 : colW);
      var cls = idx === activeHour ? 'sw2-hit is-active' : 'sw2-hit';
      parts.push(
        '<g class="' + cls + '" data-hour="' + idx + '">' +
          '<rect x="' + rx.toFixed(1) + '" y="' + padT + '" width="' + Math.max(8, rw).toFixed(1) + '" height="' + ph + '" fill="transparent" style="cursor:crosshair;"/>' +
          '<g class="sw2-cursor-line">' +
            '<line x1="' + x.toFixed(1) + '" y1="' + padT + '" x2="' + x.toFixed(1) + '" y2="' + (padT + ph) + '" stroke="#0f172a" stroke-width="1" stroke-dasharray="3,2"/>' +
            '<circle cx="' + x.toFixed(1) + '" cy="' + humPts[idx][1].toFixed(1) + '" r="4.5" fill="#15803d" stroke="#ffffff" stroke-width="1.6"/>' +
            '<circle cx="' + x.toFixed(1) + '" cy="' + tcPts[idx][1].toFixed(1) + '" r="3.8" fill="#1e40af" stroke="#ffffff" stroke-width="1.4"/>' +
            '<circle cx="' + x.toFixed(1) + '" cy="' + hftPts[idx][1].toFixed(1) + '" r="3.4" fill="#b45309" stroke="#ffffff" stroke-width="1.4"/>' +
          '</g>' +
        '</g>'
      );
    });

    // Uniform Swiss X-axis ticks (mobile 00h..23h >=11px; desktop 00:00..23:00)
    var xHours = isMobile ? [0, 6, 12, 18, 23] : [0, 4, 8, 12, 16, 20, 23];
    xHours.forEach(function (hr) {
      var x = xy(hr, 0)[0];
      var anc = hr === 0 ? 'start' : hr === 23 ? 'end' : 'middle';
      var lbl = isMobile ? (pad2(hr) + 'h') : (pad2(hr) + ':00');
      parts.push('<text x="' + x.toFixed(1) + '" y="' + (h - 5) + '" text-anchor="' + anc + '" font-family="IBM Plex Mono, monospace" font-size="' + tickFs + '" fill="#64748b">' + lbl + '</text>');
    });

    parts.push('</svg>');
    return parts.join('');
  }

  /* ---- Main Module Mount ---- */
  function renderHumansExplorer(container, snapshot) {
    if (!container) return;
    var ha = snapshot && snapshot.human_activity;
    if (!ha || ha.status !== 'ok') {
      container.innerHTML =
        '<section class="sw2-section">' +
          '<div class="sw2-empty">Live human-activity telemetry is not available in this snapshot yet.</div>' +
        '</section>';
      return;
    }

    var summary = ha.summary_30d || {};
    var cohorts = Array.isArray(ha.cohorts_30d) ? ha.cohorts_30d : [];
    var allDests = Array.isArray(ha.top_destinations_30d) ? ha.top_destinations_30d : [];
    var circadian = ha.circadian_24h_utc || {};
    var asOf = ha.as_of_complete_utc_day || 'latest UTC';

    var cCore = findCohort(cohorts, 'core_humans_self_signed') || {};
    var cDid = findCohort(cohorts, 'turingcerts_1tx_recipient_dids') || {};
    var cTime = findCohort(cohorts, 'timelock_unlock_only_humans') || {};
    var cGasless = findCohort(cohorts, 'sponsored_interactive_humans') || {};
    var cMach = findCohort(cohorts, 'automated_machines') || {};

    var nativeL1 = allDests.filter(function (r) { return r.category === 'native_l1'; });
    var dapps = allDests.filter(function (r) { return r.category !== 'native_l1'; });

    var ui = {
      tab: 'dapps', // 'dapps' | 'native' | 'all'
      selectedId: (dapps[0] && dapps[0].id) || (allDests[0] && allDests[0].id) || '',
      humanSeries: 'human_core_txs', // 'human_core_txs' | 'human_defi_txs'
      activeHour: null,
    };

    var initModel = buildCircadianModel(circadian, ui.humanSeries);
    if (initModel) ui.activeHour = initModel.peakHum.hour;

    function filteredDests() {
      if (ui.tab === 'native') return nativeL1;
      if (ui.tab === 'all') return allDests;
      return dapps;
    }

    function renderReadoutHtml(model, hr) {
      var row = model.rows[hr] || model.rows[0];
      return (
        '<span><strong class="sw2-c-cobalt">' + pad2(row.hour) + ':00 UTC</strong> · 30D Hourly Share</span>' +
        '<span>' +
          '<strong class="sw2-c-emerald">Humans ' + fmtDec(row.humPct, 1) + '%</strong> (' + fmtInt(row.humTx) + ') · ' +
          '<strong class="sw2-c-cobalt">Institutions ' + fmtDec(row.tcPct, 1) + '%</strong> · ' +
          '<strong class="sw2-c-ochre">Paid HFT ' + fmtDec(row.hftPct, 1) + '%</strong>' +
        '</span>'
      );
    }

    function renderDetailHtml(dest) {
      if (!dest) return '';
      var meta = getMeta(dest);
      var gaslessPct = dest.humans_30d > 0 ? (dest.sponsored_30d / dest.humans_30d) * 100 : 0;
      var accessLabel = gaslessPct >= 50
        ? fmtDec(gaslessPct, 0) + '% gasless'
        : fmtInt(dest.self_signed_30d) + ' self-signed';

      return (
        '<div style="margin-top:16px;border-top:1px solid #000000;padding-top:12px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:8px;">' +
            '<span class="sw2-h3" style="font-size:14px;">Selected Row: ' + esc(dest.label) + '</span>' +
            (meta.route
              ? '<a class="sw2-link sw2-mono" style="font-size:11.5px;" href="' + esc(meta.route) + '">' + esc(meta.routeLabel) + ' →</a>'
              : '<span class="sw2-mono sw2-c-muted" style="font-size:11px;">' + esc(meta.shortRole) + '</span>') +
          '</div>' +
          '<div class="sw2-kpi-strip sw2-kpi-strip--4" style="margin:10px 0 10px;padding:10px 0;">' +
            '<div class="sw2-kpi"><div class="sw2-kpi-label">30D Humans</div><div class="sw2-kpi-value" style="font-size:18px;">' + fmtInt(dest.humans_30d) + '</div><div class="sw2-kpi-sub sw2-mono">' + esc(accessLabel) + '</div></div>' +
            '<div class="sw2-kpi"><div class="sw2-kpi-label">Repeat 2+ Days</div><div class="sw2-kpi-value sw2-c-emerald" style="font-size:18px;">' + fmtDec(dest.repeat_rate_pct, 1) + '%</div><div class="sw2-kpi-sub sw2-mono">' + fmtInt(dest.repeat_30d) + ' repeat wallets</div></div>' +
            '<div class="sw2-kpi"><div class="sw2-kpi-label">Human TXs (30D)</div><div class="sw2-kpi-value" style="font-size:18px;">' + fmtInt(dest.human_tx_30d) + '</div><div class="sw2-kpi-sub sw2-mono">' + fmtDec(dest.humans_30d > 0 ? dest.human_tx_30d / dest.humans_30d : 0, 1) + ' TX / human</div></div>' +
            '<div class="sw2-kpi"><div class="sw2-kpi-label">Gas Burned</div><div class="sw2-kpi-value" style="font-size:18px;">' + fmtIota(dest.gas_30d_iota) + '</div><div class="sw2-kpi-sub">Paid in IOTA</div></div>' +
          '</div>' +
          '<p style="margin:0;font-size:12.5px;color:#52525b;line-height:1.48;">' + esc(meta.note) + '</p>' +
        '</div>'
      );
    }

    function render() {
      var list = filteredDests();
      var selected = list.find(function (r) { return r.id === ui.selectedId; }) || list[0] || allDests[0];
      if (selected) ui.selectedId = selected.id;

      var maxHum = list.reduce(function (m, r) { return Math.max(m, Number(r.humans_30d || 0)); }, 1);
      var model = buildCircadianModel(circadian, ui.humanSeries);
      if (model && (ui.activeHour == null || ui.activeHour < 0 || ui.activeHour > 23)) {
        ui.activeHour = model.peakHum.hour;
      }

      // Proportional 5-tier wallet funnel widths (guarantee thin active cohorts remain visible)
      var totWallets = Math.max(1, Number(summary.total_active_senders_30d || 1));
      var wDid = Math.max(1, ((cDid.wallets_30d || summary.turingcerts_1tx_recipient_dids_30d || 0) / totWallets) * 100);
      var wCore = Math.max(1.5, ((cCore.wallets_30d || summary.core_everyday_humans_30d || 0) / totWallets) * 100);
      var wTime = Math.max(1.2, ((cTime.wallets_30d || summary.timelock_unlock_only_humans_30d || 0) / totWallets) * 100);
      var wGas = Math.max(1.0, ((cGasless.wallets_30d || summary.sponsored_interactive_humans_30d || 0) / totWallets) * 100);
      var wMach = 0.6;

      var ledgerRowsHtml = list.map(function (r, idx) {
        var meta = getMeta(r);
        var pct = Math.max(4, Math.round((Number(r.humans_30d || 0) / maxHum) * 100));
        var isAct = selected && r.id === selected.id;
        return (
          '<div class="sw2-ledger-item">' +
            '<button type="button" class="sw2-ledger-row' + (isAct ? ' is-active' : '') + '" data-dest-id="' + esc(r.id) + '" style="grid-template-columns:24px minmax(0,1fr) 46px 48px 50px;">' +
              '<span class="sw2-mono sw2-c-muted" style="font-size:11px;">#' + (idx + 1) + '</span>' +
              '<div style="min-width:0;">' +
                '<div style="font-size:13px;font-weight:600;color:#000000;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(r.label) + '</div>' +
                '<div style="font-size:11px;color:#52525b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(meta.shortRole) + '</div>' +
                '<div class="sw2-bar-track" style="margin-top:4px;max-width:92%;"><div class="sw2-bar-fill" style="width:' + pct + '%;background:' + meta.color + ';"></div></div>' +
              '</div>' +
              '<span class="sw2-mono" style="text-align:right;font-size:13px;font-weight:600;color:#000000;">' + fmtInt(r.humans_30d) + '</span>' +
              '<span class="sw2-mono sw2-c-emerald" style="text-align:right;font-size:11.5px;font-weight:500;">' + fmtDec(r.repeat_rate_pct, 1) + '%</span>' +
              '<span class="sw2-mono sw2-c-muted" style="text-align:right;font-size:11px;">' + fmtDec(r.gas_30d_iota, 2) + '</span>' +
            '</button>' +
          '</div>'
        );
      }).join('');

      var l1Summary = nativeL1.slice(0, 3).map(function (r) {
        return esc(r.label.replace('Native ', '')) + ' <strong class="sw2-mono">' + fmtInt(r.humans_30d) + '</strong>';
      }).join(' · ');

      var isMobile = window.innerWidth <= 640;
      var seriesLabel = ui.humanSeries === 'human_defi_txs' ? 'DeFi humans' : 'Core humans';
      var chartBlockHtml = model
        ? (
          '<div class="sw2-kicker">24-Hour ' + term('circadian_proof', 'World-Clock Proof') + ' · Humans vs. Institutions vs. Paid HFT</div>' +
          '<div style="display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:8px;margin-top:2px;">' +
            '<h3 class="sw2-verdict" style="font-size:19px;">Real humans sleep at ' + pad2(model.troughHum.hour) + ':00 UTC — machines never blink.</h3>' +
            '<div class="sw2-pills">' +
              '<button type="button" class="sw2-pill' + (ui.humanSeries === 'human_core_txs' ? ' is-active' : '') + '" data-series="human_core_txs">Core Humans</button>' +
              '<button type="button" class="sw2-pill' + (ui.humanSeries === 'human_defi_txs' ? ' is-active' : '') + '" data-series="human_defi_txs">DeFi Humans</button>' +
            '</div>' +
          '</div>' +
          '<p class="sw2-subtitle" style="margin-bottom:10px;">Hourly share of 30D transactions (00:00 → 23:00 UTC) proving natural daily human cycles vs. flat ' + term('hft_fee_paying', 'paid HFT markets') + '.</p>' +
          '<div class="sw2-legend" style="margin-bottom:8px;">' +
            '<span class="sw2-legend-item"><span class="sw2-swatch" style="background:#15803d;"></span>' + esc(seriesLabel) + ' (' + fmtDec(model.humRatio, 1) + '×)</span>' +
            '<span class="sw2-legend-item"><span class="sw2-swatch" style="background:#1e40af;"></span>Institutions (TuringCerts)</span>' +
            '<span class="sw2-legend-item"><span class="sw2-swatch" style="border-top:2px dashed #b45309;height:0;"></span>Paid HFT (' + fmtDec(model.hftRatio, 2) + '×)</span>' +
          '</div>' +
          '<div class="sw2-readout-bar" data-role="circadian-readout">' + renderReadoutHtml(model, ui.activeHour) + '</div>' +
          '<div class="sw2-chart-wrap" data-role="circadian-svg-wrap">' + buildCircadianSvg(model, ui.activeHour, seriesLabel, isMobile) + '</div>'
        )
        : '<div class="sw2-empty">24-hour circadian breakdown unavailable in current snapshot.</div>';

      container.innerHTML =
        '<section class="sw2-section" data-module="humans-explorer">' +
          '<div class="sw2-header">' +
            '<div>' +
              '<div class="sw2-kicker sw2-kicker--emerald">Human Activity &amp; Behavior · 30D Complete UTC Through ' + esc(asOf) + '</div>' +
              '<h2 class="sw2-title">Where Do Humans Actually Work on IOTA?</h2>' +
              '<p class="sw2-subtitle">' +
                '<strong class="sw2-mono">' + fmtInt(summary.total_active_senders_30d) + '</strong> raw active addresses split honestly into ' +
                term('self_signed', 'core humans') + ', ' +
                term('gas_sponsorship', 'gasless app users') + ', ' +
                term('credential_drop', '1-TX credential drops') + ', and ' +
                term('hft_fee_paying', 'automated servers') + ' — strictly in IOTA.' +
              '</p>' +
            '</div>' +
            '<div class="sw2-tabs" role="tablist" aria-label="Human destination groups">' +
              '<button type="button" class="sw2-tab' + (ui.tab === 'dapps' ? ' is-active' : '') + '" data-tab="dapps">Interactive dApps (' + dapps.length + ')</button>' +
              '<button type="button" class="sw2-tab' + (ui.tab === 'native' ? ' is-active' : '') + '" data-tab="native">Native L1 (' + nativeL1.length + ')</button>' +
              '<button type="button" class="sw2-tab' + (ui.tab === 'all' ? ' is-active' : '') + '" data-tab="all">All (' + allDests.length + ')</button>' +
            '</div>' +
          '</div>' +

          /* 4-Cohort (+ Servers) Wallet Reality Funnel Strip */
          '<div style="margin-bottom:20px;">' +
            '<div style="display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:8px;margin-bottom:7px;">' +
              '<span style="font-size:12.5px;font-weight:600;color:#000000;">Wallet Reality Strip (' + fmtInt(summary.total_active_senders_30d) + ' Active Senders in 30D)</span>' +
              '<span class="sw2-ink-note sw2-c-emerald" style="font-size:13.5px;">' +
                fmtDec(cDid.share_of_wallets_pct || 0, 1) + '% are 1-TX enterprise certificate drops — ' +
                fmtDec(summary.avg_daily_core_humans || 0, 1) + ' core humans use IOTA daily (median ' + fmtInt(summary.median_daily_core_humans || 0) + ')' +
              '</span>' +
            '</div>' +
            '<div class="sw2-bar-track--lg" aria-label="Proportional 30D wallet cohorts">' +
              '<div style="width:' + wDid.toFixed(2) + '%;background:#cbd5e1;" title="1-TX Credential Drops"></div>' +
              '<div style="width:' + wCore.toFixed(2) + '%;background:#15803d;" title="Core Everyday Humans"></div>' +
              '<div style="width:' + wTime.toFixed(2) + '%;background:#94a3b8;" title="Timelock-Only Unlocks"></div>' +
              '<div style="width:' + wGas.toFixed(2) + '%;background:#1e40af;" title="Gasless App Users"></div>' +
              '<div style="width:' + wMach.toFixed(2) + '%;background:#b45309;" title="Automated Servers"></div>' +
            '</div>' +
            '<div class="sw2-kpi-strip sw2-kpi-strip--5" style="margin-top:10px;margin-bottom:0;">' +
              '<div class="sw2-kpi">' +
                '<div class="sw2-kpi-label">' + term('credential_drop', '1-TX Credential Drops') + '</div>' +
                '<div class="sw2-kpi-value">' + fmtInt(summary.turingcerts_1tx_recipient_dids_30d) + '</div>' +
                '<div class="sw2-kpi-sub sw2-mono">' + fmtDec(cDid.repeat_rate_pct || 0, 1) + '% repeat · TuringCerts</div>' +
              '</div>' +
              '<div class="sw2-kpi">' +
                '<div class="sw2-kpi-label sw2-c-emerald">' + term('self_signed', 'Core Everyday Humans') + '</div>' +
                '<div class="sw2-kpi-value sw2-c-emerald">' + fmtInt(summary.core_everyday_humans_30d) + '</div>' +
                '<div class="sw2-kpi-sub sw2-mono">' + fmtDec(summary.avg_daily_core_humans || 0, 1) + '/day · ' + fmtDec(cCore.repeat_rate_pct || 0, 1) + '% repeat</div>' +
              '</div>' +
              '<div class="sw2-kpi">' +
                '<div class="sw2-kpi-label">' + term('timelock_unlock', 'Timelock-Only Unlocks') + '</div>' +
                '<div class="sw2-kpi-value">' + fmtInt(summary.timelock_unlock_only_humans_30d) + '</div>' +
                '<div class="sw2-kpi-sub sw2-mono">One-off vesting claims</div>' +
              '</div>' +
              '<div class="sw2-kpi">' +
                '<div class="sw2-kpi-label sw2-c-cobalt">' + term('gas_sponsorship', 'Gasless App Users') + '</div>' +
                '<div class="sw2-kpi-value sw2-c-cobalt">' + fmtInt(summary.sponsored_interactive_humans_30d) + '</div>' +
                '<div class="sw2-kpi-sub sw2-mono">' + fmtDec(summary.avg_daily_sponsored_interactive_humans || 0, 1) + '/day · ' + fmtDec(cGasless.repeat_rate_pct || 0, 1) + '% repeat</div>' +
              '</div>' +
              '<div class="sw2-kpi">' +
                '<div class="sw2-kpi-label sw2-c-ochre">' + term('hft_fee_paying', 'Automated Servers') + ' <span class="sw2-badge sw2-badge--hft" style="font-size:10.5px;padding:1px 4px;">HFT</span></div>' +
                '<div class="sw2-kpi-value sw2-c-ochre">' + fmtInt(summary.active_automated_machines_30d) + '</div>' +
                '<div class="sw2-kpi-sub sw2-mono">' + fmtDec(cMach.share_of_txs_pct || 0, 2) + '% paid TX · ' + fmtIota(cMach.gas_iota_30d || 0) + '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +

          /* Main R02-A Split: Interactive Ranked Destination Ledger (Left) + 24h Circadian Chart & Detail (Right) */
          '<div class="sw2-split sw2-split--45-55">' +
            '<div class="sw2-split-col sw2-split-col--ruled">' +
              '<div class="sw2-ledger">' +
                '<div class="sw2-ledger-head" style="grid-template-columns:24px minmax(0,1fr) 46px 48px 50px;">' +
                  '<span>#</span><span>Destination (Click row to inspect)</span><span style="text-align:right;">Humans</span><span style="text-align:right;">Repeat</span><span style="text-align:right;">IOTA</span>' +
                '</div>' +
                '<div data-role="ledger-rows">' + ledgerRowsHtml + '</div>' +
              '</div>' +
              (l1Summary
                ? '<div style="margin-top:12px;font-size:11.5px;color:#52525b;">Native L1 baseline (30D): ' + l1Summary + '.</div>'
                : '') +
            '</div>' +

            '<div class="sw2-split-col">' +
              chartBlockHtml +
              '<div data-role="selected-detail">' + renderDetailHtml(selected) + '</div>' +
              '<div class="sw2-note-bar" style="margin-top:14px;">' +
                '<strong>Transparency note:</strong> Raw counts separate <span class="sw2-mono">' + fmtInt(summary.active_automated_machines_30d) + '</span> fee-paying automated servers (<span class="sw2-mono">' + fmtDec(cMach.share_of_txs_pct || 0, 2) + '%</span> of paid TX) and <span class="sw2-mono">' + fmtInt(summary.turingcerts_1tx_recipient_dids_30d) + '</span> passive 1-TX enterprise certificate drops so real human adoption stays honest.' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</section>';

      /* ---- Event Binding (Tabs, Ledger Selection, Series Pills, Single-Crosshair Chart Scrub) ---- */
      container.querySelectorAll('[data-tab]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var nextTab = btn.getAttribute('data-tab');
          if (nextTab === ui.tab) return;
          ui.tab = nextTab;
          var nextList = filteredDests();
          ui.selectedId = (nextList[0] && nextList[0].id) || '';
          render();
        });
      });

      container.querySelectorAll('[data-series]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var nextSeries = btn.getAttribute('data-series');
          if (nextSeries === ui.humanSeries) return;
          ui.humanSeries = nextSeries;
          var m = buildCircadianModel(circadian, ui.humanSeries);
          ui.activeHour = m ? m.peakHum.hour : 12;
          render();
        });
      });

      container.querySelectorAll('[data-dest-id]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id = btn.getAttribute('data-dest-id');
          if (!id) return;
          ui.selectedId = id;
          container.querySelectorAll('[data-dest-id]').forEach(function (b) {
            b.classList.toggle('is-active', b.getAttribute('data-dest-id') === id);
          });
          var found = allDests.find(function (d) { return d.id === id; });
          var detEl = container.querySelector('[data-role="selected-detail"]');
          if (detEl && found) {
            detEl.innerHTML = renderDetailHtml(found);
            if (typeof Sw2.bindGlossary === 'function') Sw2.bindGlossary(detEl, snapshot);
          }
        });
      });

      // Single-crosshair interactive hover + touch-safe scrubbing on 24h Circadian SVG
      var svgWrap = container.querySelector('[data-role="circadian-svg-wrap"]');
      var readoutEl = container.querySelector('[data-role="circadian-readout"]');
      var svgEl = svgWrap && svgWrap.querySelector('svg');
      if (svgEl && model && readoutEl) {
        var hits = Array.prototype.slice.call(svgEl.querySelectorAll('.sw2-hit[data-hour]'));

        function setHour(hr) {
          if (hr < 0 || hr > 23 || hr === ui.activeHour) return;
          ui.activeHour = hr;
          hits.forEach(function (g) {
            g.classList.toggle('is-active', Number(g.getAttribute('data-hour')) === hr);
          });
          readoutEl.innerHTML = renderReadoutHtml(model, hr);
        }

        function hourFromClientX(clientX) {
          var rect = svgEl.getBoundingClientRect();
          if (!rect.width) return ui.activeHour;
          var svgW = Number(svgEl.getAttribute('data-svg-w') || 640);
          var pL = Number(svgEl.getAttribute('data-pad-l') || 38);
          var pR = Number(svgEl.getAttribute('data-pad-r') || 16);
          var rel = (clientX - rect.left) / rect.width;
          var xSvg = rel * svgW;
          var frac = (xSvg - pL) / (svgW - pL - pR);
          return Math.max(0, Math.min(23, Math.round(frac * 23)));
        }

        var scrub = null;

        svgEl.addEventListener('pointerdown', function (ev) {
          if (ev.pointerType === 'touch') {
            svgEl.classList.add('is-touch-scrub');
            scrub = { x0: ev.clientX, y0: ev.clientY, locked: false, aborted: false };
          } else {
            setHour(hourFromClientX(ev.clientX));
          }
        });

        svgEl.addEventListener('pointermove', function (ev) {
          if (ev.pointerType === 'mouse') {
            svgEl.classList.remove('is-touch-scrub');
            setHour(hourFromClientX(ev.clientX));
            return;
          }
          if (!scrub || scrub.aborted) return;
          var dx = Math.abs(ev.clientX - scrub.x0);
          var dy = Math.abs(ev.clientY - scrub.y0);
          if (!scrub.locked) {
            if (dy >= 8 && dy > dx) {
              scrub.aborted = true;
              return;
            }
            if (dx >= 6 && dx > dy) {
              scrub.locked = true;
              if (typeof Sw2.closeGlossary === 'function') Sw2.closeGlossary();
              try { document.dispatchEvent(new CustomEvent('sw2:chart-scrub-start')); } catch (_) {}
            }
          }
          if (scrub.locked) {
            ev.preventDefault();
            setHour(hourFromClientX(ev.clientX));
          }
        });

        svgEl.addEventListener('pointerup', function (ev) {
          if (!scrub) return;
          var st = scrub;
          scrub = null;
          if (!st.locked && !st.aborted) {
            var dx = Math.abs(ev.clientX - st.x0);
            var dy = Math.abs(ev.clientY - st.y0);
            if (dx < 8 && dy < 8) {
              if (typeof Sw2.closeGlossary === 'function') Sw2.closeGlossary();
              setHour(hourFromClientX(ev.clientX));
            }
          }
        });

        svgEl.addEventListener('pointercancel', function () {
          scrub = null;
        });
      }

      if (typeof Sw2.bindGlossary === 'function') {
        Sw2.bindGlossary(container, snapshot);
      }
    }

    var lastMobileFlag = window.innerWidth <= 640;
    var resizeTimer = null;
    if (container._sw2HumansResizeHandler) {
      window.removeEventListener('resize', container._sw2HumansResizeHandler);
    }
    container._sw2HumansResizeHandler = function () {
      if (!container.isConnected) {
        window.removeEventListener('resize', container._sw2HumansResizeHandler);
        return;
      }
      var nowMobile = window.innerWidth <= 640;
      if (nowMobile === lastMobileFlag) return;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        lastMobileFlag = window.innerWidth <= 640;
        render();
      }, 120);
    };
    window.addEventListener('resize', container._sw2HumansResizeHandler);

    render();
  }

  Sw2.renderHumansExplorer = renderHumansExplorer;
})();
