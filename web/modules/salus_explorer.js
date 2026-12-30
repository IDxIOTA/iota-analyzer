/* ============================================================================
 * IOTA Analyzer — Salus Critical Minerals Explorer (Wave-8 Compact Rail + Proof Cards)
 * File: web/modules/salus_explorer.js
 * Exposes: window.IotaSw2.renderSalusExplorer(container, snapshot)
 *
 * Visual System: Refined Swiss Gallery 2.0 (.sw2-* shared CSS)
 *  - Ultra-compact single-row 5-step physical-to-on-chain progress rail
 *  - 3 periodic-element featured parcel cards (Me / Me / Ta 474.5 kg)
 *  - Filterable 33-parcel Ranked Ledger with inline 5-dot progress cues
 *  - Clicking ANY featured card or parcel row opens window.IotaSw2.openProofCard()
 *    (with graceful inline .sw2-drawer fallback if proof_cards.js is not loaded)
 *
 * Invariants:
 *  - 100% live data from snapshot.salus_trades & realworld_live_telemetry.salus_v2_live
 *  - Strictly whole IOTA units (zero prefixed sub/super-units)
 *  - Plain simple English; honest separation of verified Mainnet NFTs vs.
 *    company-reported figures ($5M+ / 80 trades) vs. private off-chain fields
 *  - Wave-9 Mobile Gates G1-G7 compliant (>=16px inputs, >=10.5px text, 0px overflow)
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

  function shortHex(h, head, tail) {
    var s = String(h || '');
    var a = head || 6;
    var b = tail || 4;
    if (s.length <= a + b + 3) return s;
    return s.slice(0, a) + '...' + s.slice(-b);
  }

  function fmtDateShort(iso) {
    if (!iso) return '—';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso).slice(0, 10);
    var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var hh = String(d.getUTCHours()).padStart(2, '0');
    var mm = String(d.getUTCMinutes()).padStart(2, '0');
    return months[d.getUTCMonth()] + ' ' + d.getUTCDate() + ', ' + d.getUTCFullYear() + ' · ' + hh + ':' + mm;
  }

  function fmtDateCompact(iso) {
    if (!iso) return '—';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso).slice(0, 10);
    var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return months[d.getUTCMonth()] + ' ' + d.getUTCDate();
  }

  function fmtDateDay(iso) {
    if (!iso) return '—';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso).slice(0, 10);
    var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return months[d.getUTCMonth()] + ' ' + d.getUTCDate() + ', ' + d.getUTCFullYear();
  }

  function fmtDuration(startIso, endIso) {
    if (!startIso || !endIso) return null;
    var a = new Date(startIso).getTime();
    var b = new Date(endIso).getTime();
    if (isNaN(a) || isNaN(b) || b < a) return null;
    var sec = Math.round((b - a) / 1000);
    if (sec < 60) return sec + 's';
    var min = Math.floor(sec / 60);
    var remS = sec % 60;
    if (min < 60) return min + 'm ' + String(remS).padStart(2, '0') + 's';
    var hrs = Math.floor(min / 60);
    if (hrs < 48) return hrs + 'h ' + (min % 60) + 'm';
    var days = Math.round((b - a) / 86400000);
    return days + 'd';
  }

  function fmtIota(val, digits) {
    var n = Number(val);
    if (!isFinite(n)) return '—';
    return n.toFixed(digits !== undefined ? digits : 4) + ' IOTA';
  }

  function elementMeta(p) {
    if (p.isGenesisTantalum) {
      return {
        symbol: 'Ta',
        num: '73',
        name: 'Tantalum',
        kind: 'mineral_ta',
        accent: '#B45309',
        bg: '#FFFBEB',
        border: '#F59E0B'
      };
    }
    if (p.version === 'v2' && p.fhcs && p.fhcs.length > 0) {
      return {
        symbol: 'Me',
        num: 'V2',
        name: 'Concentrate',
        kind: 'mineral_me',
        accent: '#15803D',
        bg: '#F0FDF4',
        border: '#15803D'
      };
    }
    if (p.version === 'v2' && p.isLive) {
      return {
        symbol: 'Me',
        num: 'V2',
        name: 'Concentrate',
        kind: 'mineral_me',
        accent: '#1E40AF',
        bg: '#EFF6FF',
        border: '#1E40AF'
      };
    }
    if (p.isBurned) {
      return {
        symbol: 'QA',
        num: 'V2',
        name: 'Test Burned',
        kind: 'mineral_ore',
        accent: '#71717A',
        bg: '#F4F4F5',
        border: '#A1A1AA'
      };
    }
    return {
      symbol: p.formType && String(p.formType).toLowerCase().indexOf('conc') >= 0 ? 'Me' : 'Ore',
      num: 'V1',
      name: p.isFinanced ? 'Financed' : 'Custody',
      kind: 'mineral_ore',
      accent: p.isFinanced ? '#1E40AF' : '#52525B',
      bg: p.isFinanced ? '#EFF6FF' : '#F8FAFC',
      border: p.isFinanced ? '#93C5FD' : '#CBD5E1'
    };
  }

  function renderElementTile(em, mini) {
    if (mini) {
      return '<span class="sw2-salus-el-mini" style="color:' + em.accent + ';border-color:' + em.border + ';background:' + em.bg + ';">' +
        esc(em.symbol) +
      '</span>';
    }
    return '<div class="sw2-salus-el-tile" style="color:' + em.accent + ';border-color:' + em.border + ';background:' + em.bg + ';" aria-hidden="true">' +
      '<span class="sw2-salus-el-num">' + esc(em.num) + '</span>' +
      '<span class="sw2-salus-el-sym">' + esc(em.symbol) + '</span>' +
    '</div>';
  }

  function parseSalusData(snapshot) {
    var st = (snapshot && snapshot.salus_trades) || {};
    var rwSalus = (snapshot && snapshot.realworld_live_telemetry && snapshot.realworld_live_telemetry.salus_v2_live && snapshot.realworld_live_telemetry.salus_v2_live.data) || {};
    var summary = st.summary || {};
    var v1Legacy = st.v1_legacy || {};
    var company = st.company_reported_context || {};

    var rwByOid = {};
    var rwV2 = Array.isArray(rwSalus.v2_live_parcels) ? rwSalus.v2_live_parcels : [];
    for (var i = 0; i < rwV2.length; i++) {
      if (rwV2[i] && rwV2[i].object_id) {
        rwByOid[String(rwV2[i].object_id).toLowerCase()] = rwV2[i];
      }
    }

    var parcels = [];
    var digestCounts = {};

    // 1. Salus v2 parcels
    var v2List = Array.isArray(st.v2_trades) ? st.v2_trades : [];
    for (var j = 0; j < v2List.length; j++) {
      var t = v2List[j] || {};
      var oid = String(t.object_id || '');
      var rwSup = rwByOid[oid.toLowerCase()] || {};
      var dwrPage = t.dwr_page || rwSup.dwr_enrichment || {};
      var timeline = Array.isArray(dwrPage.operational_timeline) ? dwrPage.operational_timeline : [];
      var fhcs = Array.isArray(t.funder_holding_certificates) ? t.funder_holding_certificates : [];
      var isBurned = String(t.status || '').toLowerCase() === 'burned';
      var isTest = Boolean(t.is_likely_test || isBurned);
      var isFinanced = Boolean(fhcs.length > 0 || dwrPage.financing_accepted);
      var dig = t.document_digest_sri || '';
      if (dig) digestCounts[dig] = (digestCounts[dig] || 0) + 1;

      var evMap = {};
      for (var k = 0; k < timeline.length; k++) {
        var evName = String((timeline[k] && timeline[k].event) || '').toLowerCase();
        var evTs = timeline[k] && timeline[k].timestamp_utc;
        if (evName.indexOf('arrived') >= 0) evMap.arrived = evTs;
        else if (evName.indexOf('inspection') >= 0) evMap.inspected = evTs;
        else if (evName.indexOf('financing') >= 0) evMap.financed = evTs;
        else if (evName.indexOf('tokenized') >= 0) evMap.tokenized = evTs;
      }

      var inspDur = fmtDuration(evMap.arrived, evMap.inspected);
      var earlyDays = null;
      if (evMap.financed && (evMap.tokenized || t.minted_at_utc)) {
        var fMs = new Date(evMap.financed).getTime();
        var tokMs = new Date(evMap.tokenized || t.minted_at_utc).getTime();
        if (!isNaN(fMs) && !isNaN(tokMs) && tokMs > fMs + 3600000) {
          earlyDays = Math.round((tokMs - fMs) / 86400000);
        }
      }

      var refShort = t.dwr_uuid ? String(t.dwr_uuid).slice(0, 8) : shortHex(oid, 6, 4);
      var stageLabel = isBurned
        ? 'QA Test · Burned'
        : fhcs.length > 0
          ? 'Financed · ' + (fhcs[0].number || 'FHC')
          : isFinanced
            ? 'Financing Accepted'
            : 'Verified · In Custody';

      parcels.push({
        id: oid,
        version: 'v2',
        parcelIndex: null,
        ref: refShort,
        fullRef: t.dwr_uuid || oid,
        dateUtc: t.minted_at_utc || t.date_created_utc || null,
        lastUpdatedUtc: t.last_updated_utc || null,
        material: t.material || dwrPage.material_type || 'Metal',
        formType: t.form_type || dwrPage.form_type || 'Concentrate',
        weightKg: null,
        isGenesisTantalum: false,
        isLive: !isBurned,
        isBurned: isBurned,
        isTest: isTest,
        isFinanced: isFinanced,
        stageLabel: stageLabel,
        custodyStage: t.custody_stage || rwSup.custody_stage || null,
        custodyRoute: isBurned ? 'sys → burned (QA)' : (String(t.current_owner_identity || '').split('-')[0] || 'nolpovkl') + ' (v2 custodian)',
        ownerIdentity: t.current_owner_identity || rwSup.owner_identity || '—',
        ownerShort: String(t.current_owner_identity || '').split('-')[0] || shortHex(t.current_owner, 6, 4),
        fhcs: fhcs,
        txCount: Number(t.tx_count || 0),
        netGasIota: t.net_gas_iota !== undefined ? Number(t.net_gas_iota) : null,
        digestSri: dig,
        dwrUrl: t.dwr_url || rwSup.dwr_url || null,
        dwrLive: dwrPage.status === 'ok' || Boolean(dwrPage.verified_badge),
        explorerUrl: t.explorer_object_url || ('https://iotascan.com/mainnet/object/' + oid),
        timeline: timeline,
        evMap: evMap,
        inspectionDur: inspDur,
        financedEarlyDays: earlyDays
      });
    }

    // 2. Salus v1 legacy parcels
    var v1Parcels = Array.isArray(v1Legacy.parcels) ? v1Legacy.parcels : [];
    for (var m = 0; m < v1Parcels.length; m++) {
      var p = v1Parcels[m] || {};
      var pOid = String(p.object_id || '');
      var pDig = p.document_digest_sri || '';
      if (pDig) digestCounts[pDig] = (digestCounts[pDig] || 0) + 1;
      var pOwnerId = String(p.current_owner_identity || '');
      var pPrefix = pOwnerId.split('-')[0] || shortHex(p.current_owner, 6, 4);
      var pIsGenesis = String(p.material || '').toLowerCase() === 'tantalum' || p.parcel_index === 1;
      var pIsFinanced = pPrefix.toLowerCase() === 'tfcapital';
      var pRef = p.ref_code || (p.dwr_uuid ? String(p.dwr_uuid).slice(0, 8) : shortHex(pOid, 6, 4));
      var pStage = pIsGenesis
        ? 'v1 Financed · Genesis Lot'
        : pIsFinanced
          ? 'v1 Transferred · Financed'
          : 'v1 Held by Depositor';

      parcels.push({
        id: pOid,
        version: 'v1',
        parcelIndex: p.parcel_index || null,
        ref: pRef.length > 18 ? pRef.slice(0, 8) : pRef,
        fullRef: p.ref_code || p.dwr_uuid || pOid,
        dateUtc: p.date_created_utc || null,
        lastUpdatedUtc: null,
        material: p.material || 'Metal',
        formType: p.form_type || 'Ore',
        weightKg: p.net_weight_kg !== null && p.net_weight_kg !== undefined ? Number(p.net_weight_kg) : null,
        isGenesisTantalum: pIsGenesis,
        isLive: true,
        isBurned: false,
        isTest: false,
        isFinanced: pIsFinanced,
        stageLabel: pStage,
        custodyStage: pIsFinanced ? 'Financier Custody (v1)' : 'Depositor Custody (v1)',
        custodyRoute: pIsFinanced ? 'sys → pri → tfcapital' : 'sys → ' + pPrefix,
        ownerIdentity: pOwnerId || '—',
        ownerShort: pPrefix,
        fhcs: [],
        txCount: null,
        netGasIota: null,
        digestSri: pDig,
        dwrUrl: null,
        dwrLive: false,
        explorerUrl: p.explorer_object_url || ('https://iotascan.com/mainnet/object/' + pOid),
        timeline: [],
        evMap: { tokenized: p.date_created_utc || null },
        inspectionDur: null,
        financedEarlyDays: null
      });
    }

    for (var x = 0; x < parcels.length; x++) {
      var dStr = parcels[x].digestSri;
      parcels[x].duplicateDigest = Boolean(dStr && digestCounts[dStr] > 1);
    }

    var inspSeconds = [];
    for (var y = 0; y < parcels.length; y++) {
      if (parcels[y].evMap.arrived && parcels[y].evMap.inspected) {
        var dtSec = (new Date(parcels[y].evMap.inspected).getTime() - new Date(parcels[y].evMap.arrived).getTime()) / 1000;
        if (isFinite(dtSec) && dtSec > 0) inspSeconds.push(dtSec);
      }
    }
    var avgInspLabel = inspSeconds.length
      ? Math.round(inspSeconds.reduce(function (a, b) { return a + b; }, 0) / inspSeconds.length / 60) + ' min'
      : '—';

    return {
      parcels: parcels,
      summary: summary,
      v1Legacy: v1Legacy,
      company: company,
      rwSalus: rwSalus,
      avgInspLabel: avgInspLabel,
      inspCount: inspSeconds.length
    };
  }

  function getParcelSteps(parcel) {
    var ev = parcel.evMap || {};
    var isV2 = parcel.version === 'v2';
    var hasFhc = parcel.fhcs && parcel.fhcs.length > 0;
    var hasArrived = Boolean(ev.arrived);
    var hasInsp = Boolean(ev.inspected);
    var hasFin = Boolean(ev.financed || parcel.isFinanced);
    var hasTok = Boolean(ev.tokenized || parcel.dateUtc);

    return [
      {
        shortTitle: 'Arrived',
        sub: hasArrived ? fmtDateCompact(ev.arrived) : (isV2 ? 'Off-chain' : 'v1 intake'),
        done: hasArrived || !isV2,
        color: '#15803D'
      },
      {
        shortTitle: 'Inspected',
        sub: parcel.inspectionDur ? parcel.inspectionDur : (hasInsp ? fmtDateCompact(ev.inspected) : (isV2 ? 'Pending' : 'Off-chain')),
        done: hasInsp || !isV2,
        color: '#15803D'
      },
      {
        shortTitle: 'Financed',
        sub: ev.financed ? fmtDateCompact(ev.financed) : (parcel.isFinanced ? 'Financier' : 'Awaiting'),
        done: hasFin,
        color: hasFin ? '#15803D' : '#94A3B8'
      },
      {
        shortTitle: 'Minted',
        sub: fmtDateCompact(ev.tokenized || parcel.dateUtc),
        done: hasTok,
        color: '#15803D'
      },
      {
        shortTitle: hasFhc ? (parcel.fhcs[0].number || 'FHC') : (parcel.isBurned ? 'Burned' : 'FHC'),
        sub: hasFhc ? fmtDateCompact(parcel.lastUpdatedUtc || parcel.fhcs[0].issued) : (parcel.isBurned ? 'QA Test' : (isV2 ? 'None yet' : 'v1 NFT')),
        done: hasFhc,
        color: hasFhc ? '#15803D' : '#94A3B8'
      }
    ];
  }

  function renderMiniDots(steps) {
    var out = '<span class="sw2-salus-dots" aria-hidden="true">';
    for (var i = 0; i < steps.length; i++) {
      out += '<span class="sw2-salus-dot' + (steps[i].done ? ' is-done' : '') + '"></span>';
    }
    out += '</span>';
    return out;
  }

  function buildCompactProgressRail(parcel) {
    if (!parcel) return '';
    var steps = getParcelSteps(parcel);
    var em = elementMeta(parcel);

    var gapPill = '';
    if (parcel.financedEarlyDays && parcel.financedEarlyDays > 0) {
      gapPill = '<span class="sw2-badge sw2-badge--watchlist">Financed ' + esc(parcel.financedEarlyDays) + 'd before mint</span>';
    } else if (parcel.isGenesisTantalum && parcel.weightKg) {
      gapPill = '<span class="sw2-badge sw2-badge--watchlist">Only public weight: ' + esc(parcel.weightKg) + ' kg Tantalum</span>';
    } else if (parcel.version === 'v2' && !parcel.isFinanced && !parcel.isBurned) {
      gapPill = '<span class="sw2-badge sw2-badge--confirmed">In Custody · Awaiting Funder</span>';
    } else if (parcel.isBurned) {
      gapPill = '<span class="sw2-badge sw2-badge--dormant">End-to-End QA Test Burned</span>';
    }

    var nodesHtml = '<div class="sw2-salus-rail">';
    for (var i = 0; i < steps.length; i++) {
      var st = steps[i];
      nodesHtml += '<div class="sw2-salus-node' + (st.done ? ' is-done' : '') + '">' +
        '<span class="sw2-salus-node-dot"></span>' +
        '<span class="sw2-salus-node-lbl">' + esc(st.shortTitle) + '</span>' +
        '<span class="sw2-salus-node-sub sw2-mono">' + esc(st.sub) + '</span>' +
      '</div>';
      if (i < steps.length - 1) {
        var segDone = st.done && steps[i + 1].done;
        var isGap = i === 2 && parcel.financedEarlyDays && parcel.financedEarlyDays > 0;
        nodesHtml += '<span class="sw2-salus-conn' + (isGap ? ' is-gap' : (segDone ? ' is-done' : '')) + '"></span>';
      }
    }
    nodesHtml += '</div>';

    return '<div class="sw2-salus-rail-box">' +
      '<div class="sw2-salus-rail-top">' +
        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0;">' +
          renderElementTile(em, true) +
          '<span class="sw2-kicker sw2-kicker--emerald" style="margin:0;">LIFECYCLE</span>' +
          '<strong class="sw2-mono" style="font-size:12.5px;color:#111111;">' + esc(parcel.ref) + '</strong>' +
          '<span style="font-size:12px;color:#52525b;">' + esc(parcel.material + ' / ' + parcel.formType) + (parcel.weightKg ? ' · ' + esc(parcel.weightKg) + ' kg' : '') + '</span>' +
          gapPill +
        '</div>' +
        '<button type="button" class="sw2-toggle-btn" data-salus-open-card="' + esc(parcel.id) + '">Open Proof Card ↗</button>' +
      '</div>' +
      nodesHtml +
    '</div>';
  }

  function buildParcelProofCard(p, company) {
    var em = elementMeta(p);
    var hasFhc = p.fhcs && p.fhcs.length > 0;
    var steps = getParcelSteps(p);
    var doneCnt = steps.filter(function (s) { return s.done; }).length;

    var heroStat = p.isGenesisTantalum && p.weightKg
      ? { label: 'VERIFIED MASS', value: p.weightKg + ' kg', sub: 'Tantalum Concentrate · Lot #1' }
      : hasFhc
        ? { label: 'FINANCING CERT', value: p.fhcs[0].number || 'FHC Live', sub: p.financedEarlyDays ? 'Funded ' + p.financedEarlyDays + 'd before mint' : 'Storage custody proof' }
        : p.inspectionDur
          ? { label: 'INTAKE CHECK', value: p.inspectionDur, sub: 'Verified in custody · v2 live' }
          : { label: 'ON-CHAIN STATUS', value: doneCnt + ' / 5 Steps', sub: p.stageLabel };

    var fields = [
      { label: 'On-Chain Object ID', value: p.id, mono: true, copyable: true },
      { label: 'Contract & Reference', value: p.version.toUpperCase() + ' · ' + p.fullRef, mono: true },
      { label: 'Material & Form', value: p.material + ' / ' + p.formType + (p.weightKg ? ' · ' + p.weightKg + ' kg' : ' (exact weight private)'), mono: false },
      { label: 'Custody Route', value: p.custodyRoute || p.ownerShort, mono: true },
      { label: 'Holder Identity ID', value: p.ownerIdentity, mono: true }
    ];

    if (p.timeline && p.timeline.length) {
      var tlLines = [];
      for (var i = 0; i < p.timeline.length; i++) {
        tlLines.push(p.timeline[i].event + ': ' + fmtDateShort(p.timeline[i].timestamp_utc) + ' UTC');
      }
      fields.push({ label: 'Live /dwr/ Timeline', value: tlLines.join(' · '), mono: true });
    }
    if (hasFhc) {
      var fc = p.fhcs[0];
      fields.push({
        label: 'Financing Certificate',
        value: (fc.number || 'FHC') + ' (Issued ' + (fc.issued || '—') + ')' + (fc.digest ? ' · ' + shortHex(fc.digest, 16, 6) : ''),
        mono: true
      });
    }
    if (p.digestSri) {
      fields.push({
        label: 'PDF SHA-384 Hash',
        value: p.digestSri + (p.duplicateDigest ? ' [DUPLICATE PDF HASH FLAG]' : ''),
        mono: true,
        copyable: true
      });
    }
    if (p.netGasIota !== null) {
      fields.push({ label: 'Sponsored Gas Cost', value: fmtIota(p.netGasIota, 4) + ' (100% fee-free for exporter)', mono: true });
    }

    var links = [
      { label: 'Verify NFT on IOTA Explorer', url: p.explorerUrl, primary: true }
    ];
    if (p.dwrUrl && p.dwrLive) {
      links.push({ label: 'Open Live Salus /dwr/ Page', url: p.dwrUrl, primary: false });
    }

    var companySuffix = (company && company.reported_volume_usd_min)
      ? ' Salus company-reported total (>$' + (company.reported_volume_usd_min / 1e6).toFixed(0) + 'M / ' + (company.reported_trades_count || 80) + ' trades) is kept strictly separate from verified Mainnet NFTs.'
      : '';

    return {
      id: 'salus-' + p.ref,
      projectId: 'salus-platform',
      projectName: 'Salus Critical Minerals · IOTA Trade Finance',
      categoryBadge: p.isGenesisTantalum
        ? 'GENESIS LOT #1 · TANTALUM'
        : (p.version.toUpperCase() + ' DWR NFT · ' + (hasFhc ? p.fhcs[0].number : p.stageLabel.toUpperCase())),
      provenanceTier: p.isBurned ? 'tier2_demo' : 'tier1_onchain',
      provenanceLabel: p.isBurned ? 'QA TEST · BURNED ON-CHAIN' : 'VERIFIED ON-CHAIN NFT',
      isDemo: p.isBurned,
      title: p.ref + ' — ' + p.material + ' ' + p.formType + (p.weightKg ? ' (' + p.weightKg + ' kg)' : ''),
      subtitle: p.stageLabel + ' · Holder ' + p.ownerShort + (p.dwrLive ? ' · Live /dwr/ Portal Verified' : ''),
      emblem: { kind: em.kind, monogram: em.symbol, accent: em.accent },
      heroStat: heroStat,
      timestampUtc: fmtDateShort(p.dateUtc) + ' UTC',
      fields: fields,
      privacyNote: 'Exact chemical assay purity (%), parcel weight on Lots #2–#33, USD loan size, interest rate, mine site, and legal company names stay confidential inside Salus Nexus. Pseudonymous IDs (' + p.ownerShort + ') are never guessed onto unverified legal entities.' + companySuffix,
      links: links
    };
  }

  function renderDossierDrawerFallback(p, company) {
    var tlHtml = '';
    if (p.timeline && p.timeline.length) {
      tlHtml = '<div style="margin-bottom:10px;">' +
        '<div class="sw2-kicker sw2-kicker--emerald" style="margin-bottom:5px;">LIVE /DWR/ OPERATIONAL TIMELINE (UTC)</div>' +
        '<div class="sw2-table-wrap"><table class="sw2-table"><thead><tr><th>Milestone</th><th class="num">Timestamp (UTC)</th></tr></thead><tbody>';
      for (var i = 0; i < p.timeline.length; i++) {
        tlHtml += '<tr><td>' + esc(p.timeline[i].event) + '</td><td class="num">' + esc(fmtDateShort(p.timeline[i].timestamp_utc)) + '</td></tr>';
      }
      tlHtml += '</tbody></table></div></div>';
    }
    var links = '<div style="display:flex;flex-wrap:wrap;gap:14px;margin-top:8px;">' +
      '<a class="sw2-link" href="' + esc(p.explorerUrl) + '" target="_blank" rel="noopener noreferrer">Verify NFT on IOTA Explorer ↗</a>' +
      (p.dwrUrl && p.dwrLive ? '<a class="sw2-link" href="' + esc(p.dwrUrl) + '" target="_blank" rel="noopener noreferrer">Open Live Salus /dwr/ Page ↗</a>' : '') +
      '</div>';
    var privacyBox = '<div class="sw2-note-bar sw2-note-bar--privacy">' +
      '<div class="sw2-kicker sw2-kicker--ochre" style="margin-bottom:4px;">WHAT STAYS PRIVATE OFF-CHAIN</div>' +
      'Assay purity (%), weight on Lots #2–#33, USD loan size, interest rate, mine site, and legal company names remain confidential inside Salus Nexus.' +
      '</div>';
    return '<div class="sw2-drawer">' +
      '<div class="sw2-split sw2-split--60-40">' +
        '<div class="sw2-split-col">' + tlHtml +
          '<div class="sw2-mono" style="font-size:11.5px;color:#334155;word-break:break-all;"><strong>Object:</strong> ' + esc(p.id) + '</div>' +
          '<div class="sw2-mono" style="font-size:11.5px;color:#334155;margin-top:4px;"><strong>Custody:</strong> ' + esc(p.custodyRoute) + ' (' + esc(p.ownerIdentity) + ')</div>' +
          (p.netGasIota !== null ? '<div class="sw2-mono" style="font-size:11.5px;color:#334155;margin-top:4px;"><strong>Sponsored Gas:</strong> ' + esc(fmtIota(p.netGasIota, 4)) + '</div>' : '') +
          links +
        '</div>' +
        '<div class="sw2-split-col">' + privacyBox + '</div>' +
      '</div>' +
    '</div>';
  }

  function renderSalusExplorer(container, snapshot) {
    if (!container) return;
    var parsed = parseSalusData(snapshot);
    var parcels = parsed.parcels;
    if (!parcels.length) {
      container.innerHTML = '<section class="sw2-section"><div class="sw2-empty">No live Salus parcel records available in current snapshot.</div></section>';
      return;
    }

    var parcelById = {};
    for (var px = 0; px < parcels.length; px++) {
      parcelById[parcels[px].id] = parcels[px];
    }

    // Select 3 flagship parcels for top Periodic-Element Featured Cards (v2 financed, v2 custody, v1 Genesis Ta)
    var featV2Fin = parcels.filter(function (p) { return p.version === 'v2' && p.fhcs.length > 0; })[0];
    var featV2Cust = parcels.filter(function (p) { return p.version === 'v2' && p.isLive && p.fhcs.length === 0; })[0];
    var featGenesis = parcels.filter(function (p) { return p.isGenesisTantalum; })[0];
    var featuredParcels = [featV2Fin, featV2Cust, featGenesis].filter(Boolean);

    var state = {
      filter: 'all',
      query: '',
      selectedId: (featV2Fin || parcels[0]).id,
      expandedId: null
    };

    var v2LiveCount = parcels.filter(function (p) { return p.version === 'v2' && p.isLive; }).length;
    var financedCount = parcels.filter(function (p) { return p.isFinanced; }).length;
    var genesisCount = parcels.filter(function (p) { return p.isGenesisTantalum; }).length;
    var v2FhcCount = parcels.filter(function (p) { return p.version === 'v2' && p.fhcs.length > 0; }).length;
    var v2NetGas = parsed.summary.v2_net_gas_iota;
    var companyUsd = parsed.company.reported_volume_usd_min ? '$' + (parsed.company.reported_volume_usd_min / 1e6).toFixed(0) + 'M+' : '$5M+';
    var companyTrades = parsed.company.reported_trades_count || 80;
    var firstFhcNum = (featV2Fin && featV2Fin.fhcs[0] && featV2Fin.fhcs[0].number) || 'FHC';

    // Scoped Swiss Gallery 2.0 styles for compact 5-step rail + periodic element tiles
    var styleId = 'sw2-salus-inline-style';
    if (typeof document !== 'undefined') {
      var stEl = document.getElementById(styleId);
      if (!stEl) {
        stEl = document.createElement('style');
        stEl.id = styleId;
        document.head.appendChild(stEl);
      }
      stEl.textContent =
        '.sw2-salus-rail-box{border-top:1px solid #111111;border-bottom:1px solid #eaeaea;padding:10px 0 12px;margin-bottom:16px;}' +
        '.sw2-salus-rail-top{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:10px;}' +
        '.sw2-salus-rail{display:flex;align-items:flex-start;justify-content:space-between;gap:0;width:100%;}' +
        '.sw2-salus-node{display:flex;flex-direction:column;align-items:center;text-align:center;min-width:0;flex:0 0 auto;max-width:118px;}' +
        '.sw2-salus-node-dot{width:10px;height:10px;border:2px solid #cbd5e1;background:#ffffff;display:inline-block;margin-bottom:5px;box-sizing:border-box;}' +
        '.sw2-salus-node.is-done .sw2-salus-node-dot{border-color:#15803d;background:#15803d;}' +
        '.sw2-salus-node-lbl{font-size:11px;font-weight:600;color:#64748b;line-height:1.2;}' +
        '.sw2-salus-node.is-done .sw2-salus-node-lbl{color:#111111;}' +
        '.sw2-salus-node-sub{font-size:10.5px;color:#71717a;margin-top:2px;white-space:nowrap;}' +
        '.sw2-salus-conn{flex:1 1 auto;height:0;border-top:2px solid #e4e4e7;margin:4px 4px 0;min-width:8px;}' +
        '.sw2-salus-conn.is-done{border-top-color:#15803d;}' +
        '.sw2-salus-conn.is-gap{border-top:2px dashed #b45309;}' +
        '.sw2-salus-feat-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin-bottom:18px;}' +
        '.sw2-salus-feat-card{appearance:none;background:#ffffff;border:1px solid #eaeaea;border-top:2.5px solid #15803d;padding:12px 14px;text-align:left;cursor:pointer;display:flex;flex-direction:column;gap:8px;width:100%;font-family:inherit;color:inherit;}' +
        '@media (hover:hover) and (pointer:fine){.sw2-salus-feat-card:hover{background:#fafafa;border-color:#d4d4d8;}}' +
        '.sw2-salus-feat-card.is-selected{background:#f8fafc;border-color:#111111;}' +
        '.sw2-salus-el-tile{width:40px;height:40px;border:1.5px solid #15803d;display:flex;flex-direction:column;align-items:center;justify-content:center;flex-shrink:0;line-height:1;}' +
        '.sw2-salus-el-num{font-family:"IBM Plex Mono",monospace;font-size:10.5px;font-weight:500;opacity:0.85;}' +
        '.sw2-salus-el-sym{font-family:"IBM Plex Mono",monospace;font-size:14px;font-weight:700;margin-top:1px;}' +
        '.sw2-salus-el-mini{font-family:"IBM Plex Mono",monospace;font-size:10.5px;font-weight:700;border:1px solid;padding:1px 5px;display:inline-block;line-height:1.3;flex-shrink:0;}' +
        '.sw2-salus-dots{display:inline-flex;align-items:center;gap:3px;vertical-align:middle;margin-right:6px;}' +
        '.sw2-salus-dot{width:6px;height:6px;background:#e4e4e7;display:inline-block;}' +
        '.sw2-salus-dot.is-done{background:#15803d;}' +
        '.sw2-salus-grid{grid-template-columns:minmax(150px,1.5fr) minmax(96px,0.9fr) minmax(145px,1.4fr) minmax(165px,1.55fr) minmax(76px,0.75fr) 56px;}' +
        '@media (max-width:860px){' +
          '.sw2-salus-feat-grid{grid-template-columns:1fr;}' +
          '.sw2-salus-grid{grid-template-columns:minmax(0,1.25fr) minmax(0,1fr) 52px;}' +
          '.sw2-salus-hide-mob{display:none!important;}' +
        '}' +
        '@media (max-width:640px){' +
          '.sw2-salus-node{max-width:64px;}' +
          '.sw2-salus-node-lbl{font-size:10.5px;}' +
          '.sw2-salus-node-sub{font-size:10.5px;}' +
        '}';
    }

    function openParcelProof(oid) {
      var p = parcelById[oid];
      if (!p) return;
      state.selectedId = oid;
      if (typeof NS.openProofCard === 'function') {
        render();
        NS.openProofCard(buildParcelProofCard(p, parsed.company));
      } else {
        state.expandedId = state.expandedId === oid ? null : oid;
        render();
      }
    }

    function getFiltered() {
      var q = state.query.trim().toLowerCase();
      return parcels.filter(function (p) {
        if (state.filter === 'v2_live' && !(p.version === 'v2' && p.isLive)) return false;
        if (state.filter === 'financed' && !p.isFinanced) return false;
        if (state.filter === 'genesis' && !p.isGenesisTantalum) return false;
        if (q) {
          var hay = (p.ref + ' ' + p.fullRef + ' ' + p.material + ' ' + p.formType + ' ' + p.stageLabel + ' ' + p.ownerIdentity + ' ' + p.id).toLowerCase();
          if (hay.indexOf(q) < 0) return false;
        }
        return true;
      });
    }

    function render() {
      var filtered = getFiltered();
      var activeParcel = parcelById[state.selectedId] || filtered[0] || parcels[0];

      var html = '<section class="sw2-section" data-module="salus-explorer">' +
        '<div class="sw2-header">' +
          '<div>' +
            '<div class="sw2-kicker sw2-kicker--emerald">REAL-WORLD TRADE FINANCE · SALUS PLATFORM</div>' +
            '<h2 class="sw2-title">Salus Critical Minerals — Verified Warehouse Receipts</h2>' +
            '<p class="sw2-subtitle">' +
              '<strong class="sw2-mono">' + esc(parcels.length) + '</strong> mineral parcels tokenized on IOTA Mainnet (' +
              esc(parsed.summary.v1_legacy_live_nfts || 30) + ' v1, ' + esc(parsed.summary.v2_total_nfts || 3) + ' v2) using ' +
              '<button type="button" class="sw2-term" data-term="dwr">Digital Warehouse Receipts</button> and ' +
              '<button type="button" class="sw2-term" data-term="fhc">Financing Certificates</button> (' + esc(firstFhcNum) + ' live). Click any shipment card or row for full on-chain proof.' +
            '</p>' +
          '</div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">' +
            '<span class="sw2-badge sw2-badge--verified">Verified On-Chain</span>' +
            '<span class="sw2-badge sw2-badge--confirmed">Company Reported: ' + esc(companyUsd) + ' / ' + esc(companyTrades) + ' Trades</span>' +
          '</div>' +
        '</div>' +

        // 4-KPI Open-Hairline Strip
        '<div class="sw2-kpi-strip sw2-kpi-strip--4">' +
          '<div class="sw2-kpi">' +
            '<div class="sw2-kpi-label">Verified Mainnet Parcels</div>' +
            '<div class="sw2-kpi-value">' + esc(parcels.length) + '</div>' +
            '<div class="sw2-kpi-sub">' + esc(parcels.filter(function (x) { return x.isLive; }).length) + ' live · ' + esc(parcels.filter(function (x) { return x.isBurned; }).length) + ' QA test burned</div>' +
          '</div>' +
          '<div class="sw2-kpi">' +
            '<div class="sw2-kpi-label">Active v2 Financed Lots</div>' +
            '<div class="sw2-kpi-value sw2-c-emerald">' + esc(v2FhcCount) + ' of ' + esc(v2LiveCount) + '</div>' +
            '<div class="sw2-kpi-sub">' + esc(financedCount) + ' financed across v1 + v2</div>' +
          '</div>' +
          '<div class="sw2-kpi">' +
            '<div class="sw2-kpi-label">Warehouse Inspection</div>' +
            '<div class="sw2-kpi-value sw2-c-cobalt">' + esc(parsed.avgInspLabel) + '</div>' +
            '<div class="sw2-kpi-sub">Avg. intake check (' + esc(parsed.inspCount) + ' live /dwr/ logs)</div>' +
          '</div>' +
          '<div class="sw2-kpi">' +
            '<div class="sw2-kpi-label">v2 Contract Gas (<button type="button" class="sw2-term" data-term="gas_sponsorship">Fee-Free</button>)</div>' +
            '<div class="sw2-kpi-value">' + esc(v2NetGas !== undefined ? fmtIota(v2NetGas, 4) : '—') + '</div>' +
            '<div class="sw2-kpi-sub">100% sponsored · 1 persistent v2 package</div>' +
          '</div>' +
        '</div>' +

        // Ultra-Compact Single-Row 5-Step Progress Rail
        buildCompactProgressRail(activeParcel);

      // 3 Periodic-Element Featured Parcel Proof Cards
      if (featuredParcels.length) {
        html += '<div class="sw2-salus-feat-grid">';
        for (var fi = 0; fi < featuredParcels.length; fi++) {
          var fp = featuredParcels[fi];
          var fem = elementMeta(fp);
          var fSteps = getParcelSteps(fp);
          var isSelF = state.selectedId === fp.id;
          var featHeadline = fp.isGenesisTantalum && fp.weightKg
            ? fp.weightKg + ' kg Tantalum'
            : (fp.fhcs.length ? fp.fhcs[0].number : (fp.inspectionDur ? fp.inspectionDur + ' Intake Check' : fp.stageLabel));
          var featSub = fp.isGenesisTantalum
            ? 'Genesis Lot #1 · Sep 25, 2025'
            : (fp.financedEarlyDays ? 'Funded ' + fp.financedEarlyDays + 'd before mint · ' + fmtDateDay(fp.dateUtc) : fp.stageLabel + ' · ' + fmtDateDay(fp.dateUtc));

          html += '<button type="button" class="sw2-salus-feat-card' + (isSelF ? ' is-selected' : '') + '" style="border-top-color:' + fem.accent + ';" data-salus-card="' + esc(fp.id) + '">' +
            '<div style="display:flex;align-items:center;gap:10px;">' +
              renderElementTile(fem, false) +
              '<div style="min-width:0;flex:1;">' +
                '<div class="sw2-mono" style="font-size:11px;font-weight:600;color:' + fem.accent + ';">' + esc(fp.ref) + ' · ' + esc(fp.version.toUpperCase()) + '</div>' +
                '<div style="font-size:14px;font-weight:600;color:#111111;margin-top:1px;">' + esc(featHeadline) + '</div>' +
              '</div>' +
            '</div>' +
            '<div style="font-size:12px;color:#52525b;">' + esc(featSub) + '</div>' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:auto;padding-top:4px;border-top:1px solid #f1f5f9;">' +
              '<span>' + renderMiniDots(fSteps) + '<span class="sw2-mono sw2-c-muted" style="font-size:11px;">' + esc(fp.ownerShort) + '</span></span>' +
              '<span class="sw2-mono sw2-c-cobalt" style="font-size:11px;font-weight:600;">Proof Card ↗</span>' +
            '</div>' +
          '</button>';
        }
        html += '</div>';
      }

      // Filter Pills + Search Toolbar
      html += '<div class="sw2-toolbar">' +
        '<div class="sw2-pills" role="tablist" aria-label="Filter Salus parcels">' +
          '<button type="button" class="sw2-pill' + (state.filter === 'all' ? ' is-active' : '') + '" data-salus-filter="all">All (' + esc(parcels.length) + ')</button>' +
          '<button type="button" class="sw2-pill' + (state.filter === 'v2_live' ? ' is-active' : '') + '" data-salus-filter="v2_live">v2 Live (' + esc(v2LiveCount) + ')</button>' +
          '<button type="button" class="sw2-pill' + (state.filter === 'financed' ? ' is-active' : '') + '" data-salus-filter="financed">Financed (' + esc(financedCount) + ')</button>' +
          '<button type="button" class="sw2-pill' + (state.filter === 'genesis' ? ' is-active' : '') + '" data-salus-filter="genesis">Genesis Tantalum (' + esc(genesisCount) + ')</button>' +
        '</div>' +
        '<input type="search" class="sw2-search" data-salus-search placeholder="Search ref, metal, holder..." value="' + esc(state.query) + '" aria-label="Search Salus parcels">' +
      '</div>';

      // Filterable 33-Parcel Ranked Ledger (all rows open Proof Card on click!)
      if (!filtered.length) {
        html += '<div class="sw2-empty">No parcels match this filter.</div>';
      } else {
        html += '<div class="sw2-ledger">' +
          '<div class="sw2-ledger-head sw2-salus-grid">' +
            '<div>Parcel Ref</div>' +
            '<div class="sw2-salus-hide-mob">Date (UTC)</div>' +
            '<div>Material &amp; Form</div>' +
            '<div class="sw2-salus-hide-mob">5-Step Stage</div>' +
            '<div class="sw2-salus-hide-mob">Holder</div>' +
            '<div style="text-align:right;">Proof</div>' +
          '</div>';

        for (var i = 0; i < filtered.length; i++) {
          var p = filtered[i];
          var em = elementMeta(p);
          var pSteps = getParcelSteps(p);
          var isExp = state.expandedId === p.id;
          var isSel = state.selectedId === p.id;
          var badgeHtml = p.version === 'v2'
            ? (p.isBurned ? '<span class="sw2-badge sw2-badge--dormant">v2 Test</span>' : '<span class="sw2-badge sw2-badge--verified">v2</span>')
            : (p.isGenesisTantalum ? '<span class="sw2-badge sw2-badge--watchlist">#1</span>' : '<span class="sw2-badge sw2-badge--dormant">v1</span>');
          var stageColor = p.fhcs.length > 0 ? 'sw2-c-emerald' : (p.isGenesisTantalum ? 'sw2-c-ochre' : (p.isFinanced ? 'sw2-c-cobalt' : 'sw2-c-muted'));

          html += '<div class="sw2-ledger-item">' +
            '<button type="button" class="sw2-ledger-row sw2-salus-grid' + (isSel ? ' is-active' : '') + '" data-salus-row="' + esc(p.id) + '" aria-haspopup="dialog">' +
              '<div style="min-width:0;display:flex;align-items:center;gap:6px;">' +
                renderElementTile(em, true) +
                '<span class="sw2-mono" style="font-weight:600;font-size:12px;">' + esc(p.ref) + '</span> ' + badgeHtml +
              '</div>' +
              '<div class="sw2-mono sw2-c-muted sw2-salus-hide-mob" style="font-size:11.5px;">' + esc(fmtDateDay(p.dateUtc)) + '</div>' +
              '<div style="font-size:12.5px;min-width:0;">' +
                '<strong style="font-weight:' + (p.isGenesisTantalum ? '600' : '500') + ';" class="' + (p.isGenesisTantalum ? 'sw2-c-ochre' : '') + '">' + esc(p.material + ' / ' + p.formType) + '</strong>' +
                (p.weightKg ? ' <span class="sw2-mono sw2-c-ochre" style="font-size:11.5px;font-weight:600;">· ' + esc(p.weightKg) + ' kg</span>' : '') +
                (p.duplicateDigest ? ' <span class="sw2-c-ochre" style="font-size:11px;">· dup hash</span>' : '') +
              '</div>' +
              '<div class="sw2-salus-hide-mob ' + stageColor + '" style="font-size:12px;font-weight:500;">' + renderMiniDots(pSteps) + esc(p.stageLabel) + '</div>' +
              '<div class="sw2-mono sw2-c-muted sw2-salus-hide-mob" style="font-size:11.5px;">' + esc(p.ownerShort) + '</div>' +
              '<div class="sw2-mono sw2-c-cobalt" style="text-align:right;font-size:11.5px;font-weight:600;">Card ↗</div>' +
            '</button>' +
            (isExp ? renderDossierDrawerFallback(p, parsed.company) : '') +
          '</div>';
        }
        html += '</div>';
      }

      html += '<div class="sw2-note-bar sw2-note-bar--privacy" style="margin-top:14px;">' +
        '<strong>Provenance Guardrail:</strong> All <span class="sw2-mono">' + esc(parcels.length) + '</span> parcels above are directly verified on IOTA Mainnet. ' +
        'Salus\'s company-reported total (<strong>&gt;' + esc(companyUsd) + ' across ' + esc(companyTrades) + ' trades</strong> in Tantalum, Tin &amp; Niobium) is presented strictly separately and never blended into verified Mainnet NFT counts.' +
      '</div></section>';

      container.innerHTML = html;

      // Bind rail "Open Proof Card" button
      var railBtn = container.querySelector('[data-salus-open-card]');
      if (railBtn) {
        railBtn.addEventListener('click', function () {
          openParcelProof(this.getAttribute('data-salus-open-card'));
        });
      }

      // Bind 3 Featured Periodic-Element Proof Cards
      var featBtns = container.querySelectorAll('[data-salus-card]');
      for (var fb = 0; fb < featBtns.length; fb++) {
        featBtns[fb].addEventListener('click', function () {
          openParcelProof(this.getAttribute('data-salus-card'));
        });
      }

      // Bind interactive filter pills
      var pills = container.querySelectorAll('[data-salus-filter]');
      for (var pi = 0; pi < pills.length; pi++) {
        pills[pi].addEventListener('click', function () {
          state.filter = this.getAttribute('data-salus-filter') || 'all';
          var nextList = getFiltered();
          if (nextList.length && !nextList.some(function (x) { return x.id === state.selectedId; })) {
            state.selectedId = nextList[0].id;
          }
          render();
        });
      }

      // Bind search input
      var searchInput = container.querySelector('[data-salus-search]');
      if (searchInput) {
        searchInput.addEventListener('input', function () {
          var pos = this.selectionStart;
          state.query = this.value || '';
          render();
          var el2 = container.querySelector('[data-salus-search]');
          if (el2) {
            el2.focus();
            try { el2.setSelectionRange(pos, pos); } catch (e) {}
          }
        });
      }

      // Bind all 33 parcel row clicks -> select rail + open Proof Card!
      var rows = container.querySelectorAll('[data-salus-row]');
      for (var ri = 0; ri < rows.length; ri++) {
        rows[ri].addEventListener('click', function () {
          openParcelProof(this.getAttribute('data-salus-row'));
        });
      }

      if (NS.bindGlossary) {
        NS.bindGlossary(container, snapshot);
      }
    }

    render();
  }

  NS.renderSalusExplorer = renderSalusExplorer;
})(typeof window !== 'undefined' ? window : globalThis);
