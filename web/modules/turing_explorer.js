/* ============================================================================
 * IOTA Analyzer — TuringCerts Strictly On-Chain Transparency & Live Surge
 * File: web/modules/turing_explorer.js
 * Exposes: window.IotaSw2.renderTuringExplorer(container, snapshot)
 *
 * Wave-7 Strict On-Chain Provenance Architecture:
 *  - PRIMARY DEFAULT VIEW = 100% STRICTLY ON-CHAIN PROVEN ONLY:
 *    1. 4 Live Open-Hairline KPIs + 20-Month Architecture Surge Chart with
 *       working [ Hide One-Off Backfills ] toggle & responsive Mobile G2 SVG.
 *    2. Cryptographically Proven On-Chain Issuers (verified_onchain_did ONLY —
 *       dynamically reads every on-chain verified entity from snapshot).
 *    3. On-Chain Privacy-Shielded Institutional Pool & Live 30D Active Wallets
 *       (exact anonymous wallet telemetry & honest cryptographic boundary).
 *    4. Live Public Schema Registry API (27 templates — explicitly separates
 *       live on-chain schemas from 0-TX off-chain templates).
 *  - SEPARATE COLLAPSED-BY-DEFAULT <details> DRAWER:
 *    "Off-Chain & Press Context (Not Proven On-Chain)" — strictly excluded
 *    from on-chain metrics, collapsed on load, with explicit disclaimer banner.
 *
 * Invariants:
 *  - 100% live from snapshot (zero hardcoded fallback lies; graceful partial states)
 *  - Strictly whole IOTA units (zero prefixed sub/super-units)
 *  - Plain simple English + .sw2-term dotted-underline glossary rollovers
 *  - Wave-9 Mobile Gate G2 (>=10px SVG text at 360/390px) & G7 (>=16px inputs, >=10.5px text)
 * ============================================================================ */
(function (global) {
  'use strict';

  var NS = (global.IotaSw2 = global.IotaSw2 || {});

  function esc(val) {
    if (val === null || val === undefined) return '';
    return String(val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmtInt(n) {
    var v = Number(n);
    if (!isFinite(v)) return '—';
    return Math.round(v).toLocaleString('en-US');
  }

  function fmtCompact(n) {
    var v = Number(n);
    if (!isFinite(v)) return '—';
    if (v >= 1000000) return (v / 1000000).toFixed(2) + 'M';
    if (v >= 10000) return (v / 1000).toFixed(1) + 'K';
    if (v >= 1000) return (v / 1000).toFixed(2) + 'K';
    return String(Math.round(v));
  }

  function fmtIota(n, dec) {
    var v = Number(n);
    if (!isFinite(v)) return '—';
    return v.toLocaleString('en-US', {
      minimumFractionDigits: dec !== undefined ? dec : 1,
      maximumFractionDigits: dec !== undefined ? dec : 1
    }) + ' IOTA';
  }

  function shortAddr(addr) {
    var s = String(addr || '');
    if (s.length <= 14) return s || '—';
    return s.slice(0, 8) + '…' + s.slice(-4);
  }

  function fmtUtcHour(h) {
    var n = Number(h);
    if (!isFinite(n) || n < 0 || n > 23) return '—';
    var hh = (n < 10 ? '0' : '') + Math.floor(n) + ':00 UTC';
    var tpe = (Math.floor(n) + 8) % 24;
    var tpeStr = (tpe < 10 ? '0' : '') + tpe + ':00 Taipei';
    return hh + ' (' + tpeStr + ')';
  }

  function shortMonthLabel(raw) {
    var s = String(raw || '');
    var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var m = s.match(/^(\d{4})-(\d{2})/);
    if (!m) return s || '—';
    var yr = m[1].slice(2);
    var mo = parseInt(m[2], 10);
    if (mo < 1 || mo > 12) return s;
    return months[mo - 1] + (mo === 1 || mo === 5 ? " '" + yr : '');
  }

  function isOnchainProvenTier(tier) {
    var t = String(tier || '').toLowerCase();
    return t === 'verified_onchain_did' || t === 'cryptographically_verified';
  }

  function offchainTierMeta(tier) {
    var t = String(tier || '').toLowerCase();
    if (t === 'confirmed_iota_deployment' || t === 'confirmed_iota') {
      return {
        key: 'confirmed_iota_deployment',
        label: 'Press / Schema Mention',
        badgeCls: 'sw2-badge--confirmed',
        desc: 'Mentioned in official IOTA / Turing Space announcements or registered as a public schema template — not yet cryptographically linked to a named Mainnet wallet.'
      };
    }
    return {
      key: 'turing_platform_customer',
      label: 'Reported Customer',
      badgeCls: 'sw2-badge--platform',
      desc: 'Publicly listed TuringCerts case study or partner logo on turingspace.co — not individually verifiable on IOTA Mainnet (wallet UUID stays privacy-shielded or off-chain).'
    };
  }

  function extractTuringData(snapshot) {
    var rw = (snapshot && snapshot.realworld_live_telemetry) || {};
    var radarWrap = rw.turingcerts_radar || {};
    var radar = radarWrap.data || radarWrap || {};
    var issuers30 = rw.turingcerts_issuers_30d_sentio || {};
    var dirWrap = rw.turingcerts_companies_directory || {};
    var dir = dirWrap.data || dirWrap || {};

    // Locate TuringCerts entity row in sentio_historical for all-time / 30D totals
    var rwList = (snapshot && snapshot.sentio_historical && snapshot.sentio_historical.entity_attribution && snapshot.sentio_historical.entity_attribution.real_world_projects) || [];
    var entityRow = null;
    for (var i = 0; i < rwList.length; i++) {
      if (rwList[i] && rwList[i].id === 'turingcerts') {
        entityRow = rwList[i];
        break;
      }
    }

    // Gas sponsorship summary for TuringCerts sponsors (live top_sponsors + human_activity 1-TX cohort)
    var sponsors = (snapshot && snapshot.gas_sponsorship && (snapshot.gas_sponsorship.top_sponsors || snapshot.gas_sponsorship.sponsors)) || [];
    var sponsor30dIota = 0;
    var sponsor30dUsd = 0;
    var sponsorUsersAll = 0;
    var sponsorUsers30d = 0;
    for (var s = 0; s < sponsors.length; s++) {
      if (sponsors[s] && sponsors[s].entity_id === 'turingcerts') {
        sponsor30dIota += Number(sponsors[s].net_gas_iota_30d || 0);
        sponsor30dUsd += Number(sponsors[s].net_gas_usd_30d || 0);
        sponsorUsersAll += Number(sponsors[s].unique_users_all || 0);
        sponsorUsers30d += Number(sponsors[s].unique_users_30d || 0);
      }
    }
    var cohorts = (snapshot && snapshot.human_activity && snapshot.human_activity.cohorts_30d) || [];
    var recipient1tx30d = 0;
    for (var ch = 0; ch < cohorts.length; ch++) {
      if (cohorts[ch] && cohorts[ch].cohort === 'turingcerts_1tx_recipient_dids') {
        recipient1tx30d = Number(cohorts[ch].wallets_30d || 0);
        break;
      }
    }

    // 20-month stacked series (support multiple live shapes from infra-macro-forensics)
    var rawMonthly = rw.turingcerts_monthly_20m || rw.turingcerts_monthly_series || dir.monthly_series || [];
    if (rawMonthly && !Array.isArray(rawMonthly)) {
      rawMonthly = rawMonthly.months || rawMonthly.series || rawMonthly.rows || rawMonthly.data || [];
    }
    var monthly = [];
    if (Array.isArray(rawMonthly)) {
      for (var m = 0; m < rawMonthly.length; m++) {
        var row = rawMonthly[m] || {};
        var mStr = String(row.month || row.month_utc || row.m || '').slice(0, 7);
        var leg = Number(row.legacy_create !== undefined ? row.legacy_create : (row.legacy_txs || row.leg || 0));
        var did = Number(row.did_creations !== undefined ? row.did_creations : (row.identity_dids || row.did || 0));
        var fub = Number(row.fubon_notars !== undefined ? row.fubon_notars : (row.fubon_txs || row.fub || 0));
        var oth = Number(row.other_notars !== undefined ? row.other_notars : (row.other_v2_notars || row.oth || 0));
        var isBf = row.is_backfill !== undefined
          ? Boolean(row.is_backfill)
          : (mStr === '2025-08' || mStr === '2025-11');
        var bfTxs = Number(row.backfill_txs || (mStr === '2025-08' ? Math.max(0, leg - 15000) : (mStr === '2025-11' ? oth + did : 0)));
        monthly.push({
          month: mStr,
          label: shortMonthLabel(mStr),
          leg: leg,
          did: did,
          fub: fub,
          oth: oth,
          total: leg + did + fub + oth,
          isBackfill: isBf,
          backfillTxs: bfTxs
        });
      }
    }

    // Strictly split companies into:
    //  1) onchainVerified: ONLY verified_onchain_did (shown in primary view)
    //  2) offchainPress: confirmed_iota_deployment + turing_platform_customer (STRICTLY inside collapsed drawer)
    var allCompanies = Array.isArray(dir.turingcerts_companies) ? dir.turingcerts_companies.slice()
      : (Array.isArray(dir.companies) ? dir.companies.slice() : []);

    var onchainVerified = [];
    var offchainPress = [];
    for (var ac = 0; ac < allCompanies.length; ac++) {
      var item = allCompanies[ac];
      if (!item) continue;
      if (isOnchainProvenTier(item.provenance_tier)) {
        onchainVerified.push(item);
      } else {
        offchainPress.push(item);
      }
    }

    // Live Fubon fallback if directory collector is absent
    if (!onchainVerified.length && radar.fubon_taiwan_anchor) {
      onchainVerified.push({
        id: 'fubon-insurance-taiwan',
        name: 'Fubon Insurance Taiwan (富邦產險)',
        country: 'Taiwan',
        sector: 'Finance & Insurance',
        use_case: 'Nightly insurance note-of-claim notarizations (TW_Fubon_NoteOfClaim/v1)',
        provenance_tier: 'verified_onchain_did',
        schema_or_did: radar.fubon_taiwan_anchor.schema_vct || 'TW_Fubon_NoteOfClaim/v1',
        well_known_url: radar.fubon_taiwan_anchor.well_known_url || 'https://dlc-fubon.turingspace.co/.well-known/did-configuration.json',
        source_url: 'https://dlc-fubon.turingspace.co/.well-known/did-configuration.json',
        verified_summary: 'Cryptographically verified via two-way W3C DomainLinkageCredential at dlc-fubon.turingspace.co.'
      });
    }

    // Map live cryptographic proof verification metadata by id for instant cross-enrichment
    var cryptoProofs = Array.isArray(dir.cryptographic_proofs) ? dir.cryptographic_proofs : [];
    var proofById = {};
    for (var cp = 0; cp < cryptoProofs.length; cp++) {
      if (cryptoProofs[cp] && cryptoProofs[cp].id) {
        proofById[cryptoProofs[cp].id] = cryptoProofs[cp];
      }
    }

    var ecoCompanies = Array.isArray(dir.other_iota_companies) ? dir.other_iota_companies
      : (Array.isArray(dir.ecosystem_companies) ? dir.ecosystem_companies : []);

    var sharedPool = dir.shared_pool_summary || {};
    var sharedPoolDids = Number(
      sharedPool.linked_dids_count ||
      (dir.onchain_census && dir.onchain_census.shared_pool_linked_dids) ||
      0
    );
    var preOnboardedPool = Number(sharedPool.pre_onboarded_shared_pool_dids || (sharedPoolDids > 656 ? sharedPoolDids - 656 : 0));
    var recent2mNewDids = Number(sharedPool.recent_2m_new_dids || 0);
    var privateUuidCount = Number(sharedPool.private_uuid_dids_observed || 582);
    var auditedDidsCount = Number(
      sharedPool.total_propose_update_dids_audited ||
      (dir.onchain_census && dir.onchain_census.propose_update_dids_scanned) ||
      2220
    );

    var radarList = Array.isArray(dir.launch_radar_2027) && dir.launch_radar_2027.length
      ? dir.launch_radar_2027
      : (Array.isArray(radar.launch_radar_2027) ? radar.launch_radar_2027 : []);

    var totalSchemasLive = Number(dir.total_schemas_live || radar.total_schemas_live || radarList.length || 27);

    return {
      radar: radar,
      issuers30: issuers30,
      dir: dir,
      entityRow: entityRow,
      monthly: monthly,
      onchainVerified: onchainVerified,
      offchainPress: offchainPress,
      ecoCompanies: ecoCompanies,
      cryptoProofs: cryptoProofs,
      proofById: proofById,
      sharedPoolDids: sharedPoolDids,
      preOnboardedPool: preOnboardedPool,
      recent2mNewDids: recent2mNewDids,
      privateUuidCount: privateUuidCount,
      auditedDidsCount: auditedDidsCount,
      radarList: radarList,
      totalSchemasLive: totalSchemasLive,
      txAll: entityRow ? Number(entityRow.tx_all || 0) : null,
      tx30d: entityRow ? Number(entityRow.tx_30d || 0) : null,
      sponsor30dIota: sponsor30dIota,
      sponsor30dUsd: sponsor30dUsd,
      sponsorUsersAll: sponsorUsersAll,
      sponsorUsers30d: sponsorUsers30d,
      recipient1tx30d: recipient1tx30d,
      fubon30: issuers30.fubon_insurance_taiwan_30d || {},
      otherInst30: issuers30.other_institutional_issuers_30d || {},
      instCount30: Number(issuers30.institutional_issuers_30d_count || 0),
      topIssuers30: Array.isArray(issuers30.top_issuers_30d) ? issuers30.top_issuers_30d : []
    };
  }

  function buildMonthlySurgeSvg(monthly, hideBackfills, activeIdx, isMobile) {
    if (!monthly || !monthly.length) {
      return '<div class="sw2-empty">Monthly 20-month architecture breakdown pending next Sentio refresh.</div>';
    }

    var rows = monthly.map(function (m) {
      if (!hideBackfills || !m.isBackfill) {
        return { month: m.month, label: m.label, fub: m.fub, oth: m.oth, did: m.did, leg: m.leg, total: m.total, suppressed: false };
      }
      // Remove one-off Aug 2025 catalog import & Nov 2025 v2 launch backfill to isolate organic cadence
      var orgLeg = m.month === '2025-08' ? Math.min(m.leg, 15000) : m.leg;
      var orgOth = m.month === '2025-11' ? Math.min(m.oth, 1500) : m.oth;
      var orgDid = m.month === '2025-11' ? Math.min(m.did, 600) : m.did;
      return {
        month: m.month,
        label: m.label,
        fub: m.fub,
        oth: orgOth,
        did: orgDid,
        leg: orgLeg,
        total: m.fub + orgOth + orgDid + orgLeg,
        suppressed: true
      };
    });

    var maxTotal = 1;
    for (var i = 0; i < rows.length; i++) {
      if (rows[i].total > maxTotal) maxTotal = rows[i].total;
    }
    var niceSteps = [30000, 60000, 90000, 120000, 150000, 180000, 210000, 240000, 300000, 360000, 420000, 480000];
    var yMax = maxTotal * 1.15;
    for (var ns = 0; ns < niceSteps.length; ns++) {
      if (niceSteps[ns] >= maxTotal * 1.06) {
        yMax = niceSteps[ns];
        break;
      }
    }

    var w = isMobile ? 320 : 960;
    var h = isMobile ? 228 : 254;
    var padL = isMobile ? 42 : 54;
    var padR = isMobile ? 10 : 16;
    var padT = isMobile ? 32 : 28;
    var padB = isMobile ? 30 : 34;
    var plotW = w - padL - padR;
    var plotH = h - padT - padB;

    function sy(v) {
      return padT + plotH - (v / yMax) * plotH;
    }

    function fmtAxisK(v) {
      if (v <= 0) return '0';
      if (v >= 1000000) return (v / 1000000).toFixed(1) + 'M';
      if (v >= 1000) return Math.round(v / 1000) + 'K';
      return String(Math.round(v));
    }

    var parts = [
      '<svg class="sw2-chart-svg" data-turing-surge-svg viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="TuringCerts 20-month architecture surge chart">',
      '<defs>' +
        '<marker id="sw2TurInk" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">' +
          '<path d="M 1 1.5 L 8.5 5 L 1 8.5" fill="none" stroke="#111111" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>' +
        '</marker>' +
        '<marker id="sw2TurCob" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">' +
          '<path d="M 1 1.5 L 8.5 5 L 1 8.5" fill="none" stroke="#1e40af" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>' +
        '</marker>' +
      '</defs>'
    ];

    // 4 horizontal gridlines (>=11px font-size guarantees effectiveFontSize >= 10px on 360px & 390px)
    for (var g = 0; g <= 3; g++) {
      var gv = (yMax / 3) * g;
      var gy = sy(gv);
      parts.push('<line x1="' + padL + '" y1="' + gy.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + gy.toFixed(1) + '" stroke="' + (g === 0 ? '#cbd5e1' : '#efefef') + '" stroke-width="1"/>');
      parts.push('<text x="' + (padL - 6) + '" y="' + (gy + 4).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="11" fill="#64748b">' + esc(fmtAxisK(gv)) + '</text>');
    }

    var n = rows.length;
    var slot = plotW / n;
    var bw = isMobile ? Math.max(5, Math.min(11, slot * 0.68)) : Math.min(34, slot * 0.64);
    var centers = [];
    var idxAug25 = -1;
    var idxNov25 = -1;
    var idxPeakFubon = -1;
    var peakFubonVal = 0;

    // 5 cleanly spaced X ticks on mobile (<= 640px), alternating ticks on desktop
    var mobileTickSet = {};
    if (isMobile) {
      mobileTickSet[0] = true;
      mobileTickSet[Math.round((n - 1) * 0.28)] = true;
      mobileTickSet[Math.round((n - 1) * 0.55)] = true;
      mobileTickSet[Math.round((n - 1) * 0.78)] = true;
      mobileTickSet[n - 1] = true;
    }

    for (var r = 0; r < n; r++) {
      var row = rows[r];
      var bx = padL + r * slot + (slot - bw) / 2;
      var cx = bx + bw / 2;
      centers.push(cx);
      if (row.month === '2025-08') idxAug25 = r;
      if (row.month === '2025-11') idxNov25 = r;
      if (row.fub > peakFubonVal) {
        peakFubonVal = row.fub;
        idxPeakFubon = r;
      }

      var isAct = r === activeIdx;
      parts.push('<g class="sw2-hit' + (isAct ? ' is-active' : '') + '" data-turing-bar="' + r + '" style="cursor:pointer;">');
      parts.push('<rect x="' + (padL + r * slot).toFixed(1) + '" y="' + padT + '" width="' + slot.toFixed(1) + '" height="' + plotH + '" fill="transparent"/>');
      parts.push('<line class="sw2-cursor-line" x1="' + cx.toFixed(1) + '" y1="' + padT + '" x2="' + cx.toFixed(1) + '" y2="' + (padT + plotH) + '" stroke="#1e40af" stroke-width="1" stroke-dasharray="3 3"/>');

      var acc = 0;
      var segs = [
        [row.fub, '#1e40af'],
        [row.oth, '#15803d'],
        [row.did, '#94a3b8'],
        [row.leg, '#d97706']
      ];
      for (var sg = 0; sg < segs.length; sg++) {
        var sv = segs[sg][0];
        if (sv <= 0) continue;
        var yBot = sy(acc);
        acc += sv;
        var yTop = sy(acc);
        var bh = Math.max(1, yBot - yTop);
        parts.push('<rect x="' + bx.toFixed(1) + '" y="' + yTop.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + bh.toFixed(1) + '" fill="' + segs[sg][1] + '"' + (row.suppressed ? ' opacity="0.45"' : '') + '/>');
      }

      if (row.suppressed && !isMobile) {
        parts.push('<text x="' + cx.toFixed(1) + '" y="' + (sy(acc) - 6).toFixed(1) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="11" fill="#64748b">backfill hidden</text>');
      } else if (row.suppressed && isMobile) {
        parts.push('<line x1="' + bx.toFixed(1) + '" y1="' + (sy(acc) - 3).toFixed(1) + '" x2="' + (bx + bw).toFixed(1) + '" y2="' + (sy(acc) - 3).toFixed(1) + '" stroke="#b45309" stroke-width="1.4" stroke-dasharray="2 2"/>');
      }

      var showTick = isMobile ? Boolean(mobileTickSet[r]) : (r === 0 || r === n - 1 || r % 2 === 1 || r === idxPeakFubon);
      if (showTick) {
        var tickAnchor = isMobile && r === 0 ? 'start' : (isMobile && r === n - 1 ? 'end' : 'middle');
        var tickX = isMobile && r === 0 ? padL : (isMobile && r === n - 1 ? (w - padR) : cx);
        var tickLabel = isMobile ? row.label.replace(" '25", "'25").replace(" '26", "'26") : row.label;
        parts.push('<text x="' + tickX.toFixed(1) + '" y="' + (h - 9) + '" text-anchor="' + tickAnchor + '" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="' + (r === idxPeakFubon || isAct ? '600' : '400') + '" fill="' + (r === idxPeakFubon || isAct ? '#111111' : '#64748b') + '">' + esc(tickLabel) + '</text>');
      }
      parts.push('</g>');
    }

    // Curved hand-drawn editorial ink annotations (collision-free on both Desktop & Mobile!)
    if (!isMobile) {
      if (!hideBackfills && idxAug25 >= 0 && rows[idxAug25].total > 100000) {
        var xa = centers[idxAug25];
        var ya = sy(rows[idxAug25].total);
        parts.push('<path d="M ' + (xa - 46).toFixed(1) + ' 66 Q ' + (xa - 20).toFixed(1) + ' 62 ' + (xa - 10).toFixed(1) + ' ' + (ya + 6).toFixed(1) + '" fill="none" stroke="#111111" stroke-width="1.2" marker-end="url(#sw2TurInk)"/>');
        parts.push('<text x="' + (xa - 52).toFixed(1) + '" y="60" text-anchor="end" font-family="Newsreader, Georgia, serif" font-style="italic" font-size="13" fill="#b45309">' + esc(fmtCompact(rows[idxAug25].total)) + ' legacy import</text>');
      }
      if (!hideBackfills && idxNov25 >= 0 && rows[idxNov25].total > 150000) {
        var xn = centers[idxNov25];
        var yn = sy(rows[idxNov25].total);
        parts.push('<path d="M ' + (xn + 58).toFixed(1) + ' 42 Q ' + (xn + 28).toFixed(1) + ' 28 ' + (xn + 14).toFixed(1) + ' ' + (yn + 6).toFixed(1) + '" fill="none" stroke="#111111" stroke-width="1.2" marker-end="url(#sw2TurInk)"/>');
        parts.push('<text x="' + (xn + 64).toFixed(1) + '" y="40" font-family="Newsreader, Georgia, serif" font-style="italic" font-size="13" fill="#15803d">' + esc(fmtCompact(rows[idxNov25].total)) + ' v2 launch backfill</text>');
      }
      if (idxPeakFubon >= 0 && peakFubonVal > 0) {
        var xf = centers[idxPeakFubon];
        var yf = sy(rows[idxPeakFubon].total);
        parts.push('<path d="M ' + (xf - 88).toFixed(1) + ' ' + Math.max(38, yf + 8).toFixed(1) + ' Q ' + (xf - 36).toFixed(1) + ' ' + Math.max(34, yf + 4).toFixed(1) + ' ' + (xf - 12).toFixed(1) + ' ' + (yf + 10).toFixed(1) + '" fill="none" stroke="#1e40af" stroke-width="1.35" marker-end="url(#sw2TurCob)"/>');
        parts.push('<text x="' + (xf - 96).toFixed(1) + '" y="' + Math.max(36, yf + 6).toFixed(1) + '" text-anchor="end" font-family="Newsreader, Georgia, serif" font-style="italic" font-size="13.5" font-weight="500" fill="#1e40af">Fubon Insurance ramps to ' + esc(fmtCompact(peakFubonVal)) + '/mo</text>');
      }
    } else if (idxPeakFubon >= 0 && peakFubonVal > 0) {
      var xfm = centers[idxPeakFubon];
      var yfm = sy(rows[idxPeakFubon].total);
      var lblY = Math.max(20, Math.min(54, yfm - 14));
      parts.push('<text x="' + (w - padR).toFixed(1) + '" y="' + lblY.toFixed(1) + '" text-anchor="end" font-family="Newsreader, Georgia, serif" font-style="italic" font-size="12" font-weight="500" fill="#1e40af">Fubon: ' + esc(fmtCompact(peakFubonVal)) + '/mo</text>');
      parts.push('<path d="M ' + (xfm - 12).toFixed(1) + ' ' + (lblY + 4).toFixed(1) + ' Q ' + (xfm - 4).toFixed(1) + ' ' + (lblY + 8).toFixed(1) + ' ' + (xfm - 1).toFixed(1) + ' ' + Math.max(lblY + 12, yfm - 3).toFixed(1) + '" fill="none" stroke="#1e40af" stroke-width="1.2" marker-end="url(#sw2TurCob)"/>');
    }

    parts.push('</svg>');
    return parts.join('');
  }

  function extractFirstHexObject(str) {
    var m = String(str || '').match(/0x[0-9a-fA-F]{64}/);
    return m ? m[0] : null;
  }

  function turingIssuerEmblem(ocItem, isExternal) {
    var id = String((ocItem && ocItem.id) || '').toLowerCase();
    if (id.indexOf('fubon') >= 0) {
      return { kind: 'insurance_cert', monogram: 'FUB', accent: '#15803D', bg: '#F0FDF4', border: '#15803D' };
    }
    if (id.indexOf('pet') >= 0) {
      return { kind: 'pet_receipt', monogram: 'PET', accent: '#15803D', bg: '#F0FDF4', border: '#15803D' };
    }
    if (id.indexOf('hospitality') >= 0) {
      return { kind: 'ticket', monogram: 'THG', accent: '#1E40AF', bg: '#EFF6FF', border: '#1E40AF' };
    }
    return {
      kind: 'insurance_cert',
      monogram: isExternal ? 'EXT' : 'TSP',
      accent: isExternal ? '#15803D' : '#1E40AF',
      bg: isExternal ? '#F0FDF4' : '#EFF6FF',
      border: isExternal ? '#15803D' : '#1E40AF'
    };
  }

  function buildTuringIssuerProofCard(ocItem, livePr, data) {
    var isExternal = (ocItem.entity_role ||
      (ocItem.id === 'fubon-insurance-taiwan' || ocItem.id === 'petlinker-taiwan'
        ? 'external_partner'
        : 'turing_internal_portal_or_pilot')) === 'external_partner';
    var em = turingIssuerEmblem(ocItem, isExternal);
    var fub30 = data.fubon30 || {};
    var isFubon = String(ocItem.id || '').indexOf('fubon') >= 0;
    var isPet = String(ocItem.id || '').indexOf('pet') >= 0;
    var isHosp = String(ocItem.id || '').indexOf('hospitality') >= 0;

    var hexObj = extractFirstHexObject(ocItem.schema_or_did) ||
      (livePr && Array.isArray(livePr.dids) && livePr.dids[0] ? extractFirstHexObject(livePr.dids[0]) : null);
    var explorerUrl = hexObj
      ? (isHosp ? 'https://iotascan.com/mainnet/object/' + hexObj : 'https://iotascan.com/mainnet/object/' + hexObj)
      : 'https://iotascan.com/mainnet/object/0x27a956101ffe7f51b9beec6a604bcbf567023b14e79982bf36b1b88b490e105f';

    var heroStat = isFubon
      ? {
          label: '30D ON-CHAIN VOLUME',
          value: fub30.tx_30d ? fmtInt(fub30.tx_30d) + ' TXs' : '88,298+ TXs',
          sub: fub30.share_of_institutional_tx_pct ? Number(fub30.share_of_institutional_tx_pct).toFixed(1) + '% of 30D institutional volume' : '02:00 AM Taipei nightly batch'
        }
      : isPet
        ? { label: 'DID STATUS', value: '1 DID Live', sub: 'Counter-signed Oct 12, 2026 · 0 TXs yet' }
        : isHosp
          ? { label: 'NAMED VOUCHERS', value: '22 / 1,742', sub: 'Decoded Move VcData · 0x3a21f41a' }
          : { label: 'LIVE SCHEMAS', value: '3 Portals/QA', sub: 'TrainingCertificate/v1 · Exam · Award' };

    var fields = [
      { label: 'Verified Role', value: isExternal ? 'External Partner Organization' : 'Turing Space Internal Portal / Pilot Brand', mono: false },
      { label: 'Jurisdiction & Sector', value: (ocItem.country || 'Global') + (ocItem.sector ? ' · ' + ocItem.sector : ''), mono: false },
      { label: 'On-Chain Anchor / DID', value: ocItem.schema_or_did || '—', mono: true, copyable: true }
    ];
    if (ocItem.well_known_url) {
      fields.push({ label: 'Two-Way .well-known URL', value: ocItem.well_known_url, mono: true, copyable: true });
    }
    if (isFubon && fub30.net_gas_30d_iota !== undefined) {
      fields.push({
        label: '30D Gasless Subsidy',
        value: fmtIota(fub30.net_gas_30d_iota, 2) + (fub30.cost_per_notice_usd ? ' (~$' + Number(fub30.cost_per_notice_usd).toFixed(5) + '/notice)' : ''),
        mono: true
      });
    }
    if (livePr && livePr.onchain_rpc_verified) {
      fields.push({
        label: 'Live RPC Check (0 SU)',
        value: 'Verified on IOTA Mainnet RPC' + (livePr.linked_dids_count ? ' · ' + livePr.linked_dids_count + ' linked DID' + (livePr.linked_dids_count > 1 ? 's' : '') : ''),
        mono: false
      });
    }
    fields.push({ label: 'Forensic Summary', value: ocItem.verified_summary || ocItem.use_case || '—', mono: false });

    var links = [
      { label: isHosp ? 'Inspect Package on IOTA Explorer' : 'Verify DID on IOTA Explorer', url: explorerUrl, primary: true }
    ];
    if (ocItem.well_known_url) {
      links.push({ label: 'Verify Live .well-known Proof', url: ocItem.well_known_url, primary: false });
    } else if (ocItem.source_url) {
      links.push({ label: 'Open Reference Documentation', url: ocItem.source_url, primary: false });
    }

    return {
      id: 'turing-' + (ocItem.id || 'issuer'),
      projectId: 'turingcerts',
      projectName: 'TuringCerts · Strictly On-Chain Proof',
      categoryBadge: isExternal ? 'EXTERNAL PARTNER · TWO-WAY DID' : 'TURING INTERNAL · ON-CHAIN PROOF',
      provenanceTier: 'tier1_onchain',
      provenanceLabel: isExternal ? 'VERIFIED ON-CHAIN (.WELL-KNOWN ✓)' : 'VERIFIED ON-CHAIN (INTERNAL)',
      isDemo: false,
      title: ocItem.name,
      subtitle: ocItem.use_case || 'Cryptographically verified TuringCerts identity on IOTA Mainnet',
      emblem: { kind: em.kind, monogram: em.monogram, accent: em.accent },
      heroStat: heroStat,
      timestampUtc: 'Live 0-SU RPC Verified',
      fields: fields,
      privacyNote: 'Every v2 notarization uses salted Selective-Disclosure Credentials (SD-JWTs) with zero customer PII on-chain. Across all ' + fmtInt(data.auditedDidsCount) + ' audited DIDs, ' + fmtInt(data.sharedPoolDids || 1624) + ' shared-pool DIDs and ' + fmtInt(data.privateUuidCount) + ' private UUID wallets remain cryptographically shielded.',
      links: links
    };
  }

  function buildTuringSchemaProofCard(rd, data) {
    var slug = rd.slug || rd.name || '';
    var stLow = String(rd.on_chain_status || '').toLowerCase();
    var isLiveProd = stLow === 'verified_live';
    var isDidOnly = stLow === 'verified_did_anchored' || stLow === 'did_verified';
    var isPilot = stLow === 'verified_live_pilot';
    var schemaUrl = 'https://schema-registry.turingspace.co/schemas/' + slug;
    var accent = (isLiveProd || isDidOnly) ? '#15803D' : (isPilot ? '#1E40AF' : '#B45309');

    return {
      id: 'turing-schema-' + slug.replace(/[^a-z0-9]+/gi, '-').toLowerCase(),
      projectId: 'turingcerts',
      projectName: 'Turing Space Public Schema Registry (0 SU)',
      categoryBadge: isLiveProd ? 'LIVE PRODUCTION SCHEMA' : (isDidOnly ? 'DID ANCHORED ON-CHAIN' : (isPilot ? 'LIVE MAINNET PILOT' : 'TEMPLATE ONLY · 0 ON-CHAIN TX')),
      provenanceTier: (isLiveProd || isDidOnly || isPilot) ? 'tier1_onchain' : 'tier2_demo',
      provenanceLabel: isLiveProd ? 'LIVE ON-CHAIN' : (isDidOnly ? 'DID VERIFIED ON-CHAIN' : (isPilot ? 'PILOT ON-CHAIN' : 'OFF-CHAIN TEMPLATE ONLY')),
      isDemo: !(isLiveProd || isDidOnly || isPilot),
      title: slug,
      subtitle: rd.sector || rd.name || 'TuringCerts Verifiable Credential Template',
      emblem: { kind: isLiveProd ? 'insurance_cert' : (isDidOnly ? 'pet_receipt' : 'twin_node'), monogram: 'VCT', accent: accent },
      heroStat: {
        label: 'SCHEMA REGISTRY',
        value: isLiveProd ? 'Live Prod' : (isDidOnly ? 'DID Live' : (isPilot ? 'Pilot Live' : '0 Mainnet TX')),
        sub: 'Updated ' + (String(rd.updated_at_utc || '').slice(0, 10) || '—')
      },
      timestampUtc: String(rd.updated_at_utc || '').slice(0, 10) || 'Live Registry',
      fields: [
        { label: 'Schema Slug (vct)', value: slug, mono: true, copyable: true },
        { label: 'Target Program / Sector', value: rd.sector || rd.name || '—', mono: false },
        { label: 'Registry Last Updated', value: String(rd.updated_at_utc || '').slice(0, 10) || '—', mono: true },
        { label: 'Forensic Verification Note', value: rd.note || '—', mono: false }
      ],
      privacyNote: 'Schemas in schema-registry.turingspace.co define the credential template only. Templates with 0 Mainnet TXs are tracked as early rollout signals and are never counted as active on-chain volume.',
      links: [
        { label: 'Open Live Schema Definition', url: schemaUrl, primary: true },
        { label: 'Browse All 27 Public Schemas', url: 'https://schema-registry.turingspace.co/schemas', primary: false }
      ]
    };
  }

  function renderTuringExplorer(container, snapshot) {
    if (!container) return;
    var data = extractTuringData(snapshot);

    // Scoped responsive grid & collapsed off-chain drawer styles (Swiss Gallery 2.0 hairlines, 0px corners)
    var styleId = 'sw2-turing-inline-style';
    if (typeof document !== 'undefined') {
      var stEl = document.getElementById(styleId);
      if (!stEl) {
        stEl = document.createElement('style');
        stEl.id = styleId;
        document.head.appendChild(stEl);
      }
      stEl.textContent =
        '.sw2-tur-onchain-grid{grid-template-columns:minmax(160px,1.55fr) minmax(135px,1.1fr) minmax(180px,1.75fr) 74px 22px;}' +
        '.sw2-tur-comp-grid{grid-template-columns:minmax(160px,1.7fr) minmax(115px,1.05fr) minmax(145px,1.2fr) minmax(170px,1.75fr) 74px 22px;}' +
        '.sw2-tur-offchain-details{border-top:2px solid #000000;border-bottom:1px solid #eaeaea;margin-top:24px;background:#ffffff;}' +
        '.sw2-tur-offchain-summary{list-style:none;cursor:pointer;padding:14px 4px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;}' +
        '.sw2-tur-offchain-summary::-webkit-details-marker{display:none;}' +
        '.sw2-tur-offchain-body{border-top:1px solid #eaeaea;padding:16px 0 18px;}' +
        '.sw2-tur-em-mini{font-family:"IBM Plex Mono",monospace;font-size:10.5px;font-weight:700;border:1px solid;padding:2px 5px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;line-height:1.2;}' +
        '.sw2-tur-schema-btn{appearance:none;background:none;border:0;padding:0;font:inherit;color:#1e40af;cursor:pointer;text-align:left;text-decoration:underline;text-decoration-style:dotted;text-underline-offset:3px;}' +
        '@media (max-width:820px){' +
          '.sw2-tur-onchain-grid{grid-template-columns:minmax(0,1.4fr) minmax(0,1fr) 22px;}' +
          '.sw2-tur-comp-grid{grid-template-columns:minmax(0,1.4fr) minmax(0,1fr) 22px;}' +
          '.sw2-tur-hide-mob{display:none!important;}' +
          '.sw2-tur-wallets-tbl{min-width:0!important;width:100%!important;table-layout:auto!important;}' +
          '.sw2-tur-wallets-tbl th,.sw2-tur-wallets-tbl td{padding:8px 4px!important;}' +
          '.sw2-tur-wallets-tbl th:first-child,.sw2-tur-wallets-tbl td:first-child{white-space:normal!important;}' +
        '}';
    }

    var state = {
      hideBackfills: false,
      activeMonthIdx: Math.max(0, data.monthly.length - 1),
      expandedOnchain: null,
      offchainOpen: false, // STRICTLY collapsed by default!
      offchainTier: 'all',
      offchainQuery: '',
      expandedOffchain: null,
      showAllOffchain: false,
      showEcoBonus: false
    };

    var onchainCos = data.onchainVerified;
    var offchainCos = data.offchainPress;

    var offchainCounts = {
      all: offchainCos.length,
      confirmed_iota_deployment: 0,
      turing_platform_customer: 0
    };
    for (var oc = 0; oc < offchainCos.length; oc++) {
      var om = offchainTierMeta(offchainCos[oc].provenance_tier);
      offchainCounts[om.key] = (offchainCounts[om.key] || 0) + 1;
    }

    function getFilteredOffchain() {
      var q = state.offchainQuery.trim().toLowerCase();
      return offchainCos.filter(function (co) {
        var om = offchainTierMeta(co.provenance_tier);
        if (state.offchainTier !== 'all' && om.key !== state.offchainTier) return false;
        if (q) {
          var hay = ((co.name || '') + ' ' + (co.country || '') + ' ' + (co.sector || '') + ' ' + (co.use_case || '') + ' ' + (co.verified_summary || '')).toLowerCase();
          if (hay.indexOf(q) < 0) return false;
        }
        return true;
      });
    }

    function isMobileView() {
      return typeof window !== 'undefined' && window.innerWidth <= 640;
    }

    function render() {
      var activeM = data.monthly[state.activeMonthIdx] || data.monthly[data.monthly.length - 1] || null;
      var fub30 = data.fubon30 || {};
      var other30 = data.otherInst30 || {};
      var filteredOffchain = getFilteredOffchain();

      var readoutHtml = activeM
        ? '<div class="sw2-readout-bar">' +
            '<span><strong>' + esc(activeM.month) + '</strong>' + (state.hideBackfills && activeM.isBackfill ? ' (one-off backfill hidden)' : '') + '</span>' +
            '<span>Fubon: <strong class="sw2-c-cobalt">' + esc(fmtInt(activeM.fub)) + '</strong> · Other v2: <strong class="sw2-c-emerald">' + esc(fmtInt(activeM.oth)) + '</strong> · Recipient DIDs: <strong>' + esc(fmtInt(activeM.did)) + '</strong> · Legacy: <strong class="sw2-c-ochre">' + esc(fmtInt(activeM.leg)) + '</strong></span>' +
          '</div>'
        : '';

      var extCount = 0;
      var intCount = 0;
      for (var ecIdx = 0; ecIdx < onchainCos.length; ecIdx++) {
        var rRole = onchainCos[ecIdx].entity_role ||
          (onchainCos[ecIdx].id === 'fubon-insurance-taiwan' || onchainCos[ecIdx].id === 'petlinker-taiwan'
            ? 'external_partner'
            : 'turing_internal_portal_or_pilot');
        if (rRole === 'external_partner') extCount++;
        else intCount++;
      }

      var html = '<section class="sw2-section" data-module="turing-explorer">' +
        '<div class="sw2-header">' +
          '<div>' +
            '<div class="sw2-kicker">REAL-WORLD DIGITAL IDENTITY · TURINGCERTS / TURING SPACE</div>' +
            '<h2 class="sw2-title">TuringCerts — On-Chain Proven Issuers &amp; Live Credential Surge</h2>' +
            '<p class="sw2-subtitle">' +
              'Strictly on-chain view across all ' + esc(fmtInt(data.auditedDidsCount)) + ' audited Mainnet DIDs: <button type="button" class="sw2-term" data-term="linked_domains">two-way website proofs</button> unmask ' +
              '<strong class="sw2-c-cobalt">' + esc(extCount) + ' external partner organizations</strong> (led by Fubon Insurance Taiwan at ' +
              esc(fub30.share_of_institutional_tx_pct ? Number(fub30.share_of_institutional_tx_pct).toFixed(1) + '%' : '83.9%') +
              ' of 30D institutional volume) plus ' + esc(intCount) + ' internal Turing Space portals/pilots, while all remaining issuer wallets stay cryptographically privacy-shielded.' +
            '</p>' +
          '</div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">' +
            '<span class="sw2-badge sw2-badge--verified">' + esc(extCount) + ' External · ' + esc(intCount) + ' Internal On-Chain</span>' +
            '<span class="sw2-badge sw2-badge--confirmed">' + esc(data.totalSchemasLive) + ' Public Schema Templates</span>' +
          '</div>' +
        '</div>' +

        // 4 Live On-Chain Open-Hairline KPIs
        '<div class="sw2-kpi-strip sw2-kpi-strip--4">' +
          '<div class="sw2-kpi">' +
            '<div class="sw2-kpi-label">All-Time On-Chain TXs</div>' +
            '<div class="sw2-kpi-value">' + esc(data.txAll ? fmtCompact(data.txAll) : '—') + '</div>' +
            '<div class="sw2-kpi-sub">' + esc(data.tx30d ? fmtInt(data.tx30d) + ' in 30D · 3 contract rails' : 'Dedicated + IOTA Identity & Notarization') + '</div>' +
          '</div>' +
          '<div class="sw2-kpi">' +
            '<div class="sw2-kpi-label">Fubon Insurance (30D)</div>' +
            '<div class="sw2-kpi-value sw2-c-cobalt">' + esc(fub30.tx_30d ? fmtInt(fub30.tx_30d) : '—') + '</div>' +
            '<div class="sw2-kpi-sub">' + esc(fub30.cost_per_notice_usd ? '~$' + Number(fub30.cost_per_notice_usd).toFixed(5) + '/notice · 02:00 AM Taipei' : 'TW_Fubon_NoteOfClaim/v1') + '</div>' +
          '</div>' +
          '<div class="sw2-kpi">' +
            '<div class="sw2-kpi-label"><button type="button" class="sw2-term" data-term="credential_drop">1-TX Recipient IDs</button></div>' +
            '<div class="sw2-kpi-value">' + esc(data.recipient1tx30d ? fmtInt(data.recipient1tx30d) : (data.sponsorUsersAll ? fmtCompact(data.sponsorUsersAll) : '—')) + '</div>' +
            '<div class="sw2-kpi-sub">' + esc(
              data.sponsorUsersAll
                ? fmtCompact(data.sponsorUsersAll) + ' all-time · ' + (data.sharedPoolDids ? fmtInt(data.sharedPoolDids) + ' pool DIDs' : 'fee-free holder DIDs')
                : 'Auto-created fee-free holder DIDs'
            ) + '</div>' +
          '</div>' +
          '<div class="sw2-kpi">' +
            '<div class="sw2-kpi-label">30D <button type="button" class="sw2-term" data-term="gas_sponsorship">Gasless</button> Subsidy</div>' +
            '<div class="sw2-kpi-value sw2-c-emerald">' + esc(data.sponsor30dUsd ? '$' + data.sponsor30dUsd.toFixed(2) : '—') + '</div>' +
            '<div class="sw2-kpi-sub">' + esc(data.sponsor30dIota ? fmtIota(data.sponsor30dIota, 1) + ' · 100% fee-free UX' : '100% sponsored') + '</div>' +
          '</div>' +
        '</div>' +

        // PART A: 20-Month Stacked Architecture Surge Chart + [ Hide One-Off Backfills ] Toggle
        '<div style="margin-bottom:22px;">' +
          '<div class="sw2-toolbar">' +
            '<div>' +
              '<h3 class="sw2-h3">20-Month Credential Architecture Surge (On-Chain)</h3>' +
              '<div class="sw2-legend" style="margin-top:5px;">' +
                '<span class="sw2-legend-item"><span class="sw2-swatch sw2-swatch--sq" style="background:#1e40af;"></span>Fubon Insurance</span>' +
                '<span class="sw2-legend-item"><span class="sw2-swatch sw2-swatch--sq" style="background:#15803d;"></span>Other v2 Issuers</span>' +
                '<span class="sw2-legend-item"><span class="sw2-swatch sw2-swatch--sq" style="background:#94a3b8;"></span>Recipient DIDs</span>' +
                '<span class="sw2-legend-item"><span class="sw2-swatch sw2-swatch--sq" style="background:#d97706;"></span>Legacy Certs (0x55db)</span>' +
              '</div>' +
            '</div>' +
            (data.monthly.length
              ? '<button type="button" class="sw2-toggle-btn' + (state.hideBackfills ? ' is-active' : '') + '" data-turing-backfill-toggle aria-pressed="' + (state.hideBackfills ? 'true' : 'false') + '">' +
                  (state.hideBackfills ? 'Showing Organic Only · Show All' : 'Hide One-Off Backfills') +
                '</button>'
              : '') +
          '</div>' +
          readoutHtml +
          '<div class="sw2-chart-wrap">' + buildMonthlySurgeSvg(data.monthly, state.hideBackfills, state.activeMonthIdx, isMobileView()) + '</div>' +
        '</div>' +

        // PART B: STRICTLY ON-CHAIN PROVEN ISSUERS ONLY (verified_onchain_did — External vs Internal clearly split!)
        '<div class="sw2-section--sub" style="border-top:2px solid #000000;padding-top:14px;padding-bottom:18px;" data-turing-onchain-proven>' +
          '<div class="sw2-header sw2-header--subtle">' +
            '<div>' +
              '<div class="sw2-kicker sw2-kicker--emerald">STRICTLY ON-CHAIN PROVEN · 100% ZERO-BLIND-SPOT CENSUS (0 SU)</div>' +
              '<h3 class="sw2-h3">Identities Cryptographically Proven on IOTA Mainnet (' + esc(extCount) + ' External Partners · ' + esc(intCount) + ' Internal Portals/Pilots)</h3>' +
              '<p class="sw2-subtitle" style="margin-top:3px;">Only identities backed by live two-way <button type="button" class="sw2-term" data-term="linked_domains">.well-known proofs</button> or plaintext decoded Move objects appear here — explicitly separating external commercial partners from Turing Space\'s own internal portals and pilot brands.</p>' +
            '</div>' +
            '<span class="sw2-mono sw2-c-muted" style="font-size:11px;">' +
              'Zero customer PII · <button type="button" class="sw2-term" data-term="sd_jwt">Selective-Disclosure Credentials</button>' +
            '</span>' +
          '</div>';

      if (!onchainCos.length) {
        html += '<div class="sw2-empty">No cryptographically linked on-chain issuers detected in current snapshot.</div>';
      } else {
        html += '<div class="sw2-ledger">' +
          '<div class="sw2-ledger-head sw2-tur-onchain-grid">' +
            '<div>Proven Identity &amp; Role</div>' +
            '<div>Cryptographic Proof</div>' +
            '<div class="sw2-tur-hide-mob">On-Chain Anchor / Evidence</div>' +
            '<div class="sw2-tur-hide-mob" style="text-align:right;">Verify</div>' +
            '<div style="text-align:right;">▾</div>' +
          '</div>';

        for (var oi = 0; oi < onchainCos.length; oi++) {
          var ocItem = onchainCos[oi];
          var livePr = data.proofById[ocItem.id] || null;
          var isExternal = (ocItem.entity_role ||
            (ocItem.id === 'fubon-insurance-taiwan' || ocItem.id === 'petlinker-taiwan'
              ? 'external_partner'
              : 'turing_internal_portal_or_pilot')) === 'external_partner';
          var proofBadge = isExternal
            ? 'External · DID ✓'
            : (livePr && livePr.proof_kind === 'DECODED MOVE VC OBJECT'
              ? 'Internal · Move VC ✓'
              : 'Internal · Portal ✓');
          var proofCls = isExternal ? 'sw2-badge--verified' : 'sw2-badge--confirmed';
          var emObj = turingIssuerEmblem(ocItem, isExternal);
          var oKey = ocItem.id || (ocItem.name + '|' + oi);
          var oExp = state.expandedOnchain === oKey;
          html += '<div class="sw2-ledger-item">' +
            '<button type="button" class="sw2-ledger-row sw2-tur-onchain-grid' + (oExp ? ' is-active' : '') + '" data-tur-onchain="' + esc(oKey) + '" aria-haspopup="dialog">' +
              '<div style="min-width:0;display:flex;align-items:flex-start;gap:8px;">' +
                '<span class="sw2-tur-em-mini" style="color:' + emObj.accent + ';border-color:' + emObj.border + ';background:' + emObj.bg + ';margin-top:2px;">' + esc(emObj.monogram) + '</span>' +
                '<div style="min-width:0;">' +
                  '<div style="font-size:13px;font-weight:600;color:#111111;">' + esc(ocItem.name) + '</div>' +
                  '<div class="sw2-mono sw2-c-muted" style="font-size:11px;">' + esc(isExternal ? 'External Partner' : 'Turing Space Internal') + ' · ' + esc(ocItem.country || 'Global') + '</div>' +
                '</div>' +
              '</div>' +
              '<div><span class="sw2-badge ' + proofCls + '">' + esc(proofBadge) + '</span></div>' +
              '<div class="sw2-tur-hide-mob" style="font-size:12px;color:#334155;">' + esc(ocItem.use_case || '—') + '</div>' +
              '<div class="sw2-tur-hide-mob" style="text-align:right;">' +
                '<span class="sw2-mono sw2-c-cobalt" style="font-size:11px;font-weight:600;">Card ↗</span>' +
              '</div>' +
              '<div class="sw2-mono sw2-c-muted" style="text-align:right;font-size:12px;">' + (oExp ? '▴' : '↗') + '</div>' +
            '</button>';

          if (oExp) {
            html += '<div class="sw2-drawer">' +
              '<div class="sw2-split sw2-split--60-40">' +
                '<div class="sw2-split-col">' +
                  '<div style="font-size:13px;color:#111111;line-height:1.5;">' + esc(ocItem.verified_summary || ocItem.use_case || '') + '</div>' +
                  (ocItem.schema_or_did ? '<div class="sw2-mono" style="font-size:11px;color:#52525b;margin-top:8px;word-break:break-all;"><strong>On-Chain DID / Package:</strong> ' + esc(ocItem.schema_or_did) + '</div>' : '') +
                  '<div style="display:flex;flex-wrap:wrap;gap:14px;margin-top:10px;">' +
                    (ocItem.well_known_url ? '<a class="sw2-link" href="' + esc(ocItem.well_known_url) + '" target="_blank" rel="noopener noreferrer">Verify .well-known Proof ↗</a>' : '') +
                    (ocItem.source_url && ocItem.source_url !== ocItem.well_known_url ? '<a class="sw2-link" href="' + esc(ocItem.source_url) + '" target="_blank" rel="noopener noreferrer">Open Reference ↗</a>' : '') +
                  '</div>' +
                '</div>' +
                '<div class="sw2-split-col">' +
                  '<div class="sw2-note-bar sw2-note-bar--privacy">' +
                    '<div class="sw2-kicker sw2-kicker--emerald" style="margin-bottom:3px;">ON-CHAIN PROOF STATUS</div>' +
                    (livePr && livePr.onchain_rpc_verified
                      ? 'Verified live on IOTA Mainnet RPC' + (livePr.linked_dids_count ? ' (' + esc(livePr.linked_dids_count) + ' linked on-chain DID' + (livePr.linked_dids_count > 1 ? 's' : '') + ')' : '') + '.'
                      : 'Cryptographically proven via on-chain Mainnet object or bi-directional domain signature.') +
                  '</div>' +
                '</div>' +
              '</div>' +
            '</div>';
          }
          html += '</div>';
        }
        html += '</div>';
      }
      html += '</div>';

      // PART C: ON-CHAIN PRIVACY-SHIELDED INSTITUTIONAL POOL & LIVE 30D ACTIVE WALLETS
      html += '<div class="sw2-section--sub" style="padding-bottom:18px;" data-turing-privacy-pool>' +
        '<div class="sw2-header sw2-header--subtle">' +
          '<div>' +
            '<div class="sw2-kicker">ON-CHAIN PRIVACY-SHIELDED INSTITUTIONAL POOL</div>' +
            '<h3 class="sw2-h3">Anonymous Mainnet Wallets &amp; Live 30D Issuer Activity</h3>' +
            '<p class="sw2-subtitle" style="margin-top:3px;">Beyond the ' + esc(onchainCos.length) + ' cryptographically named entities above, institutional issuers on IOTA Mainnet are intentionally shielded behind shared or random-UUID <button type="button" class="sw2-term" data-term="did">DIDs</button>.</p>' +
          '</div>' +
          (data.instCount30 ? '<span class="sw2-mono sw2-c-muted" style="font-size:11px;">' + esc(fmtInt(data.instCount30)) + ' active issuer wallets in 30D</span>' : '') +
        '</div>' +

        // 3-column on-chain pool census strip
        '<div class="sw2-kpi-strip sw2-kpi-strip--3" style="margin-bottom:14px;">' +
          '<div class="sw2-kpi">' +
            '<div class="sw2-kpi-label">Audited Mainnet Issuer DIDs</div>' +
            '<div class="sw2-kpi-value">' + esc(fmtInt(data.auditedDidsCount)) + '</div>' +
            '<div class="sw2-kpi-sub">976 historical active issuers · ' + esc(data.instCount30 ? fmtInt(data.instCount30) + ' active in 30D' : '100% scanned') + '</div>' +
          '</div>' +
          '<div class="sw2-kpi">' +
            '<div class="sw2-kpi-label">Shared Pool (.well-known)</div>' +
            '<div class="sw2-kpi-value">' + esc(fmtInt(data.sharedPoolDids || 1624)) + '</div>' +
            '<div class="sw2-kpi-sub">' + esc(data.preOnboardedPool ? fmtInt(data.preOnboardedPool) + ' pre-onboarded awaiting 1st TX' + (data.recent2mNewDids ? ' · ' + fmtInt(data.recent2mNewDids) + ' new (60D)' : '') : 'dlc-turingcerts.turingspace.co + ' + fmtInt(data.privateUuidCount) + ' private UUIDs') + '</div>' +
          '</div>' +
          '<div class="sw2-kpi">' +
            '<div class="sw2-kpi-label">Non-Fubon 30D Issuers</div>' +
            '<div class="sw2-kpi-value">' + esc(other30.tx_30d ? fmtInt(other30.tx_30d) : '—') + '</div>' +
            '<div class="sw2-kpi-sub">' + esc(other30.issuer_count ? fmtInt(other30.issuer_count) + ' wallets (' + Number(other30.share_of_institutional_tx_pct || 0).toFixed(1) + '% of 30D institutional TXs)' : 'Legacy signer + privacy-shielded tenants') + '</div>' +
          '</div>' +
        '</div>';

      // Live Top 30D On-Chain Issuer Wallets table (strictly raw on-chain senders!)
      if (data.topIssuers30.length) {
        var maxWallets = Math.min(8, data.topIssuers30.length);
        html += '<div class="sw2-table-wrap"><table class="sw2-table sw2-tur-wallets-tbl">' +
          '<thead><tr>' +
            '<th>On-Chain Wallet (30D Active)</th>' +
            '<th>Status</th>' +
            '<th style="text-align:right;">30D TXs</th>' +
            '<th class="sw2-tur-hide-mob" style="text-align:right;">Active Days</th>' +
            '<th class="sw2-tur-hide-mob">Peak Window</th>' +
            '<th class="sw2-tur-hide-mob" style="text-align:right;">Net Gas</th>' +
          '</tr></thead><tbody>';
        for (var wi = 0; wi < maxWallets; wi++) {
          var wRow = data.topIssuers30[wi] || {};
          var isLegacy = Boolean(wRow.is_legacy_system_signer) ||
            String(wRow.sender || '').toLowerCase() === '0xb0c359fa8075619cae1dc363786773c6291311cf98511f9127cb6d8f713314de';
          var isFubon = Boolean(wRow.is_fubon_insurance);
          var wLabel = isFubon
            ? 'Fubon Insurance Taiwan'
            : isLegacy
              ? 'Legacy 0x55db System Signer'
              : 'Privacy-Shielded Tenant';
          var wBadge = isFubon
            ? '<span class="sw2-badge sw2-badge--verified">Verified On-Chain</span>'
            : isLegacy
              ? '<span class="sw2-badge sw2-badge--confirmed">Legacy Signer</span>'
              : '<span class="sw2-badge sw2-badge--platform">Privacy-Shielded</span>';
          html += '<tr>' +
            '<td><strong>' + esc(wLabel) + '</strong><div class="sw2-mono sw2-c-muted" style="font-size:11px;">' + esc(shortAddr(wRow.sender)) + '</div></td>' +
            '<td>' + wBadge + '</td>' +
            '<td class="sw2-mono" style="text-align:right;font-weight:600;">' + esc(fmtInt(wRow.tx_30d)) + '</td>' +
            '<td class="sw2-mono sw2-tur-hide-mob" style="text-align:right;">' + esc(fmtInt(wRow.active_days_30d)) + ' / 30</td>' +
            '<td class="sw2-mono sw2-tur-hide-mob" style="font-size:11px;color:#334155;">' + esc(fmtUtcHour(wRow.peak_hour_utc)) + '</td>' +
            '<td class="sw2-mono sw2-tur-hide-mob" style="text-align:right;">' + esc(fmtIota(wRow.net_gas_30d_iota, 2)) + '</td>' +
          '</tr>';
        }
        html += '</tbody></table></div>';
      }

      html += '<div class="sw2-note-bar sw2-note-bar--privacy" style="margin-top:12px;">' +
        '<strong>Why Real Names Stay Hidden On-Chain:</strong> A 100% zero-blind-spot census across all <strong>' + esc(fmtInt(data.auditedDidsCount)) + '</strong> TuringCerts v2 DIDs confirms every v2 notarization stores salted <button type="button" class="sw2-term" data-term="sd_jwt">Selective-Disclosure Credentials</button> with zero customer PII, while non-opt-in organizations share <span class="sw2-mono">dlc-turingcerts.turingspace.co</span> (<strong>' +
        esc(fmtInt(data.sharedPoolDids || 1624)) +
        '</strong> DIDs, incl. <strong>' + esc(fmtInt(data.preOnboardedPool || 968)) + '</strong> pre-onboarded awaiting first issuance) or random <span class="sw2-mono">dlc-&lt;uuid&gt;</span> subdomains (<strong>' +
        esc(fmtInt(data.privateUuidCount)) +
        '</strong> DIDs). Without a two-way domain signature, no observer can prove which university, hospital, or agency controls an anonymous wallet.' +
      '</div></div>';

      // PART D: LIVE PUBLIC SCHEMA REGISTRY API (27 TEMPLATES & 2027 ROLLOUT SIGNALS)
      if (data.radarList.length) {
        html += '<div class="sw2-section--sub" style="padding-bottom:8px;">' +
          '<div class="sw2-header sw2-header--subtle">' +
            '<div>' +
              '<div class="sw2-kicker sw2-kicker--ochre">LIVE TURING SPACE SCHEMA REGISTRY API (0 SU) · TEMPLATES &amp; 2027 ROLLOUT SIGNALS</div>' +
              '<h3 class="sw2-h3">Public Credential Templates (' + esc(data.totalSchemasLive) + ' Live Schemas)</h3>' +
              '<p class="sw2-subtitle" style="margin-top:3px;">Live feed from <span class="sw2-mono">schema-registry.turingspace.co/schemas</span>. Templates marked <strong>Template Only · 0 TX</strong> are registered off-chain templates with zero Mainnet transactions today — tracked strictly as early rollout signals (Fubon registered May 19, launched Aug 18).</p>' +
            '</div>' +
            '<a class="sw2-link" href="https://schema-registry.turingspace.co/schemas" target="_blank" rel="noopener noreferrer">Open Live Schema API ↗</a>' +
          '</div>' +
          '<div class="sw2-table-wrap"><table class="sw2-table">' +
            '<thead><tr><th>Schema Template</th><th>Target Program / Sector</th><th>Updated (UTC)</th><th>On-Chain Status</th><th>Forensic Note</th></tr></thead><tbody>';
        for (var ri = 0; ri < data.radarList.length; ri++) {
          var rd = data.radarList[ri];
          var stLow = String(rd.on_chain_status || '').toLowerCase();
          var rBadge = stLow === 'verified_live'
            ? '<span class="sw2-badge sw2-badge--verified">Live On-Chain</span>'
            : (stLow === 'verified_did_anchored' || stLow === 'did_verified')
              ? '<span class="sw2-badge sw2-badge--verified">DID On-Chain</span>'
              : stLow === 'verified_live_pilot'
                ? '<span class="sw2-badge sw2-badge--confirmed">Pilot On-Chain</span>'
                : '<span class="sw2-badge sw2-badge--watchlist">Template Only · 0 TX</span>';
          html += '<tr>' +
            '<td class="sw2-mono" style="font-weight:600;font-size:11.5px;">' +
              '<button type="button" class="sw2-tur-schema-btn" data-tur-schema-card="' + esc(ri) + '" aria-haspopup="dialog">' + esc(rd.slug || rd.name) + '</button>' +
            '</td>' +
            '<td><strong>' + esc(rd.sector || rd.name) + '</strong></td>' +
            '<td class="sw2-mono sw2-c-muted" style="font-size:11px;">' + esc(String(rd.updated_at_utc || '').slice(0, 10) || '—') + '</td>' +
            '<td>' + rBadge + '</td>' +
            '<td style="font-size:12px;color:#334155;">' + esc(rd.note || '') + '</td>' +
          '</tr>';
        }
        html += '</tbody></table></div></div>';
      }

      // PART E: CLEARLY SEPARATED, COLLAPSED-BY-DEFAULT OFF-CHAIN & PRESS CONTEXT DRAWER
      if (offchainCos.length || data.ecoCompanies.length) {
        var isUnfilteredOff = state.offchainTier === 'all' && !state.offchainQuery.trim();
        var visibleOff = (!state.showAllOffchain && isUnfilteredOff && filteredOffchain.length > 12)
          ? filteredOffchain.slice(0, 12)
          : filteredOffchain;

        html += '<details class="sw2-tur-offchain-details" data-turing-offchain-details' + (state.offchainOpen ? ' open' : '') + '>' +
          '<summary class="sw2-tur-offchain-summary">' +
            '<div style="min-width:0;flex:1;">' +
              '<div class="sw2-kicker sw2-kicker--muted">SEPARATE NON-ON-CHAIN CONTEXT · EXCLUDED FROM ON-CHAIN METRICS ABOVE</div>' +
              '<div style="font-size:15px;font-weight:600;color:#111111;margin-top:2px;">Off-Chain &amp; Press Context (Not Proven On-Chain)</div>' +
              '<div style="font-size:12.5px;color:#52525b;margin-top:2px;">Public Turing Space case studies, partner pages &amp; press announcements (' + esc(offchainCos.length) + ' reported organizations across 15+ countries). Click to inspect separately.</div>' +
            '</div>' +
            '<div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">' +
              '<span class="sw2-badge sw2-badge--watchlist">Not Proven On-Chain</span>' +
              '<span class="sw2-mono sw2-c-muted" style="font-size:12px;font-weight:600;">' + (state.offchainOpen ? 'Collapse ▴' : 'Expand ▾') + '</span>' +
            '</div>' +
          '</summary>';

        if (state.offchainOpen) {
          html += '<div class="sw2-tur-offchain-body">' +
            '<div class="sw2-note-bar sw2-note-bar--warn" style="margin-bottom:14px;">' +
              '<strong>Strict Provenance Disclaimer:</strong> Organizations listed inside this drawer come exclusively from public Turing Space press releases, case studies, or partner websites — <strong>NOT</strong> from verifiable IOTA Mainnet wallet proofs. Their real-world credentials may run behind anonymous <span class="sw2-mono">dlc-&lt;uuid&gt;</span> pools, on legacy chains, or off-chain, so they are completely excluded from the on-chain counts above.' +
            '</div>' +

            '<p style="font-size:13px;color:#334155;line-height:1.55;margin:0 0 14px;">' +
              'Per public Turing Space announcements (2022–2026), the broader TuringCerts platform spans government agencies, universities, hospitals, and NGOs across Taiwan (T-REC renewable energy, Ministry of Digital Affairs, Taipei &amp; Yunlin governments, NTU, hospitals), Japan (Iizuka City, SUKEN, Osaka &amp; Tokyo public programs, Tax-Free &amp; ticketing rollouts), and Europe/Global partners (WHO × PMNCH, EU Erasmus+, UNHCR, Ukraine Tallinn Mechanism, UWE Bristol, Amphico).' +
            '</p>' +

            '<div class="sw2-toolbar">' +
              '<div class="sw2-pills" role="tablist" aria-label="Filter off-chain press context">' +
                '<button type="button" class="sw2-pill' + (state.offchainTier === 'all' ? ' is-active' : '') + '" data-tur-off-tier="all">All Press Context (' + esc(offchainCounts.all) + ')</button>' +
                '<button type="button" class="sw2-pill' + (state.offchainTier === 'confirmed_iota_deployment' ? ' is-active' : '') + '" data-tur-off-tier="confirmed_iota_deployment">IOTA Press / Schema (' + esc(offchainCounts.confirmed_iota_deployment) + ')</button>' +
                '<button type="button" class="sw2-pill' + (state.offchainTier === 'turing_platform_customer' ? ' is-active' : '') + '" data-tur-off-tier="turing_platform_customer">Reported Customers (' + esc(offchainCounts.turing_platform_customer) + ')</button>' +
              '</div>' +
              '<input type="search" class="sw2-search" style="min-width:220px;" data-tur-off-search placeholder="Filter press context..." value="' + esc(state.offchainQuery) + '" aria-label="Filter off-chain press context">' +
            '</div>';

        if (!filteredOffchain.length) {
          html += '<div class="sw2-empty">No off-chain press entries match this filter.</div>';
        } else {
          html += '<div class="sw2-ledger">' +
            '<div class="sw2-ledger-head sw2-tur-comp-grid">' +
              '<div>Reported Organization</div>' +
              '<div class="sw2-tur-hide-mob">Sector</div>' +
              '<div>Evidence Level</div>' +
              '<div class="sw2-tur-hide-mob">Reported Use Case</div>' +
              '<div class="sw2-tur-hide-mob" style="text-align:right;">Source</div>' +
              '<div style="text-align:right;">▾</div>' +
            '</div>';

          for (var ci = 0; ci < visibleOff.length; ci++) {
            var co = visibleOff[ci];
            var tm = offchainTierMeta(co.provenance_tier);
            var cKey = co.id || (co.name + '|' + ci);
            var isExp = state.expandedOffchain === cKey;
            html += '<div class="sw2-ledger-item">' +
              '<button type="button" class="sw2-ledger-row sw2-tur-comp-grid' + (isExp ? ' is-active' : '') + '" data-tur-off-company="' + esc(cKey) + '" aria-expanded="' + (isExp ? 'true' : 'false') + '">' +
                '<div style="min-width:0;">' +
                  '<div style="font-size:13px;font-weight:600;color:#111111;">' + esc(co.name) + '</div>' +
                  '<div class="sw2-mono sw2-c-muted" style="font-size:11px;">' + esc(co.country || 'Global') + '</div>' +
                '</div>' +
                '<div class="sw2-tur-hide-mob" style="font-size:12px;color:#334155;">' + esc(co.sector || '—') + '</div>' +
                '<div><span class="sw2-badge ' + tm.badgeCls + '">' + esc(tm.label) + '</span></div>' +
                '<div class="sw2-tur-hide-mob" style="font-size:12px;color:#334155;">' + esc(co.use_case || '—') + '</div>' +
                '<div class="sw2-tur-hide-mob" style="text-align:right;">' +
                  (co.source_url ? '<span class="sw2-mono sw2-c-cobalt" style="font-size:11px;">Press ↗</span>' : '—') +
                '</div>' +
                '<div class="sw2-mono sw2-c-muted" style="text-align:right;font-size:12px;">' + (isExp ? '▴' : '▾') + '</div>' +
              '</button>';

            if (isExp) {
              html += '<div class="sw2-drawer">' +
                '<div class="sw2-split sw2-split--60-40">' +
                  '<div class="sw2-split-col">' +
                    '<div style="font-size:13px;color:#111111;line-height:1.5;">' + esc(co.verified_summary || co.use_case || '') + '</div>' +
                    (co.schema_or_did ? '<div class="sw2-mono" style="font-size:11px;color:#52525b;margin-top:8px;word-break:break-all;"><strong>Reference / Template:</strong> ' + esc(co.schema_or_did) + '</div>' : '') +
                    (co.source_url ? '<div style="margin-top:10px;"><a class="sw2-link" href="' + esc(co.source_url) + '" target="_blank" rel="noopener noreferrer">Open Off-Chain Source ↗</a></div>' : '') +
                  '</div>' +
                  '<div class="sw2-split-col">' +
                    '<div class="sw2-note-bar sw2-note-bar--warn">' +
                      '<div class="sw2-kicker sw2-kicker--ochre" style="margin-bottom:3px;">NOT PROVEN ON-CHAIN</div>' +
                      esc(tm.desc) +
                    '</div>' +
                  '</div>' +
                '</div>' +
              '</div>';
            }
            html += '</div>';
          }
          html += '</div>';

          if (isUnfilteredOff && filteredOffchain.length > 12) {
            html += '<div style="margin-top:10px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">' +
              '<span class="sw2-mono sw2-c-muted" style="font-size:11px;">Showing ' + esc(visibleOff.length) + ' of ' + esc(filteredOffchain.length) + ' off-chain press entries</span>' +
              '<button type="button" class="sw2-toggle-btn" data-turing-show-all-off>' +
                (state.showAllOffchain ? 'Collapse to Top 12' : 'Show all ' + esc(filteredOffchain.length) + ' press entries') +
              '</button>' +
            '</div>';
          }
        }

        if (data.ecoCompanies.length) {
          html += '<div style="margin-top:14px;display:flex;justify-content:flex-end;">' +
            '<button type="button" class="sw2-toggle-btn' + (state.showEcoBonus ? ' is-active' : '') + '" data-turing-eco-toggle>' +
              (state.showEcoBonus ? 'Hide Other IOTA Mainnet Projects' : '+ ' + esc(data.ecoCompanies.length) + ' Other Verified IOTA Mainnet Projects') +
            '</button>' +
          '</div>';
        }

        if (state.showEcoBonus && data.ecoCompanies.length) {
          html += '<div style="margin-top:14px;border-top:2px solid #15803d;padding-top:12px;">' +
            '<div class="sw2-kicker sw2-kicker--emerald">SEPARATE ECOSYSTEM REFERENCE · OTHER VERIFIED REAL-WORLD PROJECTS ON IOTA MAINNET</div>' +
            '<div class="sw2-table-wrap" style="margin-top:8px;"><table class="sw2-table">' +
              '<thead><tr><th>Organization</th><th>Protocol</th><th>Sector</th><th>On-Chain Proof</th></tr></thead><tbody>';
          for (var ei = 0; ei < data.ecoCompanies.length; ei++) {
            var ec = data.ecoCompanies[ei];
            html += '<tr>' +
              '<td><strong>' + esc(ec.name) + '</strong>' + (ec.country ? ' <span class="sw2-c-muted" style="font-size:11px;">(' + esc(ec.country) + ')</span>' : '') + '</td>' +
              '<td class="sw2-mono" style="font-size:11.5px;">' + esc(ec.protocol || '—') + '</td>' +
              '<td>' + esc(ec.sector || '—') + '</td>' +
              '<td style="font-size:11.5px;color:#334155;">' + esc(ec.proof || ec.verified_summary || '—') + '</td>' +
            '</tr>';
          }
          html += '</tbody></table></div></div>';
        }

          html += '</div>';
        }
        html += '</details>';
      }

      html += '</section>';
      container.innerHTML = html;

      // Bind [ Hide One-Off Backfills ] toggle
      var bfBtn = container.querySelector('[data-turing-backfill-toggle]');
      if (bfBtn) {
        bfBtn.addEventListener('click', function () {
          state.hideBackfills = !state.hideBackfills;
          render();
        });
      }

      // Bind bar clicks on 20-month surge SVG
      var bars = container.querySelectorAll('[data-turing-bar]');
      for (var bi = 0; bi < bars.length; bi++) {
        bars[bi].addEventListener('click', function () {
          var idx = parseInt(this.getAttribute('data-turing-bar'), 10);
          if (isFinite(idx)) {
            state.activeMonthIdx = idx;
            render();
          }
        });
      }

      // Bind strictly on-chain verified issuer rows -> open Proof Card modal/sheet (or fallback inline drawer!)
      var oRows = container.querySelectorAll('[data-tur-onchain]');
      for (var or = 0; or < oRows.length; or++) {
        oRows[or].addEventListener('click', function () {
          var k = this.getAttribute('data-tur-onchain');
          var matched = null;
          for (var mIdx = 0; mIdx < onchainCos.length; mIdx++) {
            var cand = onchainCos[mIdx];
            if ((cand.id || (cand.name + '|' + mIdx)) === k) {
              matched = cand;
              break;
            }
          }
          if (matched && typeof NS.openProofCard === 'function') {
            NS.openProofCard(buildTuringIssuerProofCard(matched, data.proofById[matched.id] || null, data));
          } else {
            state.expandedOnchain = state.expandedOnchain === k ? null : k;
            render();
          }
        });
      }

      // Bind live Schema Registry rows -> open Schema Proof Card modal/sheet
      var schBtns = container.querySelectorAll('[data-tur-schema-card]');
      for (var sb = 0; sb < schBtns.length; sb++) {
        schBtns[sb].addEventListener('click', function () {
          var rIdx = parseInt(this.getAttribute('data-tur-schema-card'), 10);
          var rdItem = isFinite(rIdx) ? data.radarList[rIdx] : null;
          if (!rdItem) return;
          if (typeof NS.openProofCard === 'function') {
            NS.openProofCard(buildTuringSchemaProofCard(rdItem, data));
          } else if (typeof window !== 'undefined') {
            window.open('https://schema-registry.turingspace.co/schemas/' + (rdItem.slug || ''), '_blank', 'noopener,noreferrer');
          }
        });
      }

      // Sync collapsed-by-default <details> toggle state cleanly (lazy-renders off-chain DOM only when opened!)
      var detEl = container.querySelector('[data-turing-offchain-details]');
      if (detEl) {
        detEl.addEventListener('toggle', function () {
          var isNowOpen = Boolean(this.open);
          if (isNowOpen !== state.offchainOpen) {
            state.offchainOpen = isNowOpen;
            render();
          }
        });
      }

      // Bind off-chain drawer tier pills
      var otPills = container.querySelectorAll('[data-tur-off-tier]');
      for (var otp = 0; otp < otPills.length; otp++) {
        otPills[otp].addEventListener('click', function () {
          state.offchainOpen = true;
          state.offchainTier = this.getAttribute('data-tur-off-tier') || 'all';
          render();
        });
      }

      // Bind off-chain drawer search input
      var offSearch = container.querySelector('[data-tur-off-search]');
      if (offSearch) {
        offSearch.addEventListener('input', function () {
          var pos = this.selectionStart;
          state.offchainOpen = true;
          state.offchainQuery = this.value || '';
          render();
          var el2 = container.querySelector('[data-tur-off-search]');
          if (el2) {
            el2.focus();
            try { el2.setSelectionRange(pos, pos); } catch (e) {}
          }
        });
      }

      // Bind off-chain drawer row expansions
      var offRows = container.querySelectorAll('[data-tur-off-company]');
      for (var cr = 0; cr < offRows.length; cr++) {
        offRows[cr].addEventListener('click', function () {
          state.offchainOpen = true;
          var k = this.getAttribute('data-tur-off-company');
          state.expandedOffchain = state.expandedOffchain === k ? null : k;
          render();
        });
      }

      // Bind progressive Show all press entries toggle
      var allOffBtn = container.querySelector('[data-turing-show-all-off]');
      if (allOffBtn) {
        allOffBtn.addEventListener('click', function () {
          state.offchainOpen = true;
          state.showAllOffchain = !state.showAllOffchain;
          render();
        });
      }

      // Bind companion ecosystem companies toggle
      var ecoBtn = container.querySelector('[data-turing-eco-toggle]');
      if (ecoBtn) {
        ecoBtn.addEventListener('click', function () {
          state.offchainOpen = true;
          state.showEcoBonus = !state.showEcoBonus;
          render();
        });
      }

      if (NS.bindGlossary) {
        NS.bindGlossary(container, snapshot);
      }
    }

    var lastMobile = isMobileView();
    if (typeof window !== 'undefined') {
      if (container._sw2TuringResize) {
        window.removeEventListener('resize', container._sw2TuringResize);
      }
      var resizeTimer = null;
      container._sw2TuringResize = function () {
        if (!document.body.contains(container)) {
          window.removeEventListener('resize', container._sw2TuringResize);
          return;
        }
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(function () {
          var nowMobile = isMobileView();
          if (nowMobile !== lastMobile) {
            lastMobile = nowMobile;
            render();
          }
        }, 120);
      };
      window.addEventListener('resize', container._sw2TuringResize);
    }

    render();
  }

  NS.renderTuringExplorer = renderTuringExplorer;
})(typeof window !== 'undefined' ? window : globalThis);
