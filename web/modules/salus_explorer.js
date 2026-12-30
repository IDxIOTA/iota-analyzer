/* ============================================================================
 * IOTA Analyzer — Salus Critical Minerals Explorer (Locked R04-A Winner)
 * File: web/modules/salus_explorer.js
 * Exposes: window.IotaSw2.renderSalusExplorer(container, snapshot)
 *
 * Visual System: Refined Swiss Gallery 2.0 (.sw2-* shared CSS) + curved
 * editorial ink callouts + 5-step physical-to-on-chain progress track +
 * filterable Ranked Ledger of ALL live Mainnet mineral parcels + inline
 * Shipment Dossier drawers with explicit privacy guardrails.
 *
 * Invariants:
 *  - 100% live data from snapshot.salus_trades & realworld_live_telemetry.salus_v2_live
 *  - Strictly whole IOTA units (zero prefixed sub/super-units)
 *  - Plain simple English; honest separation of verified Mainnet NFTs vs.
 *    company-reported figures ($5M+ / 80 trades) vs. private off-chain fields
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

  function parseSalusData(snapshot) {
    var st = (snapshot && snapshot.salus_trades) || {};
    var rwSalus = (snapshot && snapshot.realworld_live_telemetry && snapshot.realworld_live_telemetry.salus_v2_live && snapshot.realworld_live_telemetry.salus_v2_live.data) || {};
    var summary = st.summary || {};
    var v1Legacy = st.v1_legacy || {};
    var company = st.company_reported_context || {};

    // Index live v2 enrichment from realworld_live_telemetry as supplement
    var rwByOid = {};
    var rwV2 = Array.isArray(rwSalus.v2_live_parcels) ? rwSalus.v2_live_parcels : [];
    for (var i = 0; i < rwV2.length; i++) {
      if (rwV2[i] && rwV2[i].object_id) {
        rwByOid[String(rwV2[i].object_id).toLowerCase()] = rwV2[i];
      }
    }

    var parcels = [];
    var digestCounts = {};

    // 1. Salus v2 parcels (newest first)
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

    // 2. Salus v1 legacy parcels (30 live NFTs, sorted newest -> oldest with #1 Genesis clearly tagged)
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

    // Mark duplicate PDF integrity hashes dynamically
    for (var x = 0; x < parcels.length; x++) {
      var dStr = parcels[x].digestSri;
      parcels[x].duplicateDigest = Boolean(dStr && digestCounts[dStr] > 1);
    }

    // Compute live average inspection duration from live v2 timelines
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

  function buildFiveStepSvg(parcel) {
    if (!parcel) return '';
    var ev = parcel.evMap || {};
    var isV2 = parcel.version === 'v2';
    var hasFhc = parcel.fhcs && parcel.fhcs.length > 0;
    var hasArrived = Boolean(ev.arrived);
    var hasInsp = Boolean(ev.inspected);
    var hasFin = Boolean(ev.financed || parcel.isFinanced);
    var hasTok = Boolean(ev.tokenized || parcel.dateUtc);

    var steps = [
      {
        title: '1 · Material Arrived',
        sub: hasArrived ? fmtDateShort(ev.arrived) : (isV2 ? 'Off-chain intake' : 'Legacy v1 intake'),
        note: hasArrived ? 'Verified warehouse hub' : 'Pre-portal record',
        done: hasArrived || !isV2,
        color: '#111111'
      },
      {
        title: '2 · Inspected',
        sub: hasInsp ? fmtDateShort(ev.inspected) : (isV2 ? 'Pending check' : 'Off-chain assay'),
        note: parcel.inspectionDur ? parcel.inspectionDur + ' turnaround' : (isV2 ? 'No live log' : 'Portal decommissioned'),
        done: hasInsp || !isV2,
        color: '#1e40af'
      },
      {
        title: '3 · Financing Accepted',
        sub: ev.financed ? fmtDateShort(ev.financed) : (parcel.isFinanced ? 'Transferred to financier' : 'Awaiting funder'),
        note: parcel.financedEarlyDays ? 'Funded ' + parcel.financedEarlyDays + 'd early' : (parcel.isFinanced ? 'Active financing' : 'Not yet financed'),
        done: hasFin,
        color: hasFin ? '#15803d' : '#94a3b8'
      },
      {
        title: '4 · Tokenized on IOTA',
        sub: fmtDateShort(ev.tokenized || parcel.dateUtc),
        note: isV2 ? 'Persistent v2 contract' : 'v1 Move NFT minted',
        done: hasTok,
        color: '#111111'
      },
      {
        title: hasFhc ? '5 · ' + (parcel.fhcs[0].number || 'FHC Issued') : (parcel.isBurned ? '5 · Burned (QA Test)' : '5 · Holding Certificate'),
        sub: hasFhc ? fmtDateShort(parcel.lastUpdatedUtc || parcel.fhcs[0].issued) : (parcel.isBurned ? 'Storage deposit reclaimed' : (isV2 ? 'Not yet attached' : 'v1 transfer model')),
        note: hasFhc ? (parcel.custodyStage || 'Storage') + ' custody proof' : (parcel.isBurned ? 'End-to-end QA test' : 'v2 mutable update'),
        done: hasFhc,
        color: hasFhc ? '#15803d' : '#94a3b8'
      }
    ];

    var w = 1040;
    var h = 118;
    var xs = [84, 300, 520, 740, 956];
    var yLine = 58;
    var parts = [
      '<svg class="sw2-chart-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="5-step mineral parcel lifecycle">',
      '<defs><marker id="sw2SalusArr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">' +
      '<path d="M 1 1.5 L 8.5 5 L 1 8.5" fill="none" stroke="#b45309" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></marker></defs>'
    ];

    // Connectors between steps
    for (var i = 0; i < 4; i++) {
      var segDone = steps[i].done && steps[i + 1].done;
      var isGap = i === 2 && parcel.financedEarlyDays && parcel.financedEarlyDays > 0;
      var strokeCol = isGap ? '#b45309' : (segDone ? '#15803d' : '#d4d4d8');
      var dash = isGap ? ' stroke-dasharray="5 4"' : '';
      parts.push('<line x1="' + xs[i] + '" y1="' + yLine + '" x2="' + xs[i + 1] + '" y2="' + yLine + '" stroke="' + strokeCol + '" stroke-width="' + (segDone || isGap ? '2.2' : '1.5') + '"' + dash + '/>');
    }

    // Curved hand-drawn ink annotation when financing preceded tokenization (R04-A signature!)
    if (parcel.financedEarlyDays && parcel.financedEarlyDays > 0) {
      parts.push('<path d="M 578 24 Q 624 26 632 50" fill="none" stroke="#b45309" stroke-width="1.35" marker-end="url(#sw2SalusArr)"/>');
      parts.push('<text x="570" y="21" text-anchor="end" font-family="Newsreader, Georgia, serif" font-style="italic" font-size="13" font-weight="500" fill="#b45309">' +
        esc(parcel.financedEarlyDays + '-day gap: funding closed before on-chain mint') + '</text>');
    } else if (parcel.isGenesisTantalum && parcel.weightKg) {
      parts.push('<path d="M 650 24 Q 716 24 735 48" fill="none" stroke="#b45309" stroke-width="1.35" marker-end="url(#sw2SalusArr)"/>');
      parts.push('<text x="642" y="21" text-anchor="end" font-family="Newsreader, Georgia, serif" font-style="italic" font-size="13" font-weight="500" fill="#b45309">' +
        esc('Only on-chain parcel exposing exact metal & weight: Tantalum ' + parcel.weightKg + ' kg') + '</text>');
    } else if (isV2 && !hasFin && !parcel.isBurned) {
      parts.push('<path d="M 466 24 Q 504 26 516 48" fill="none" stroke="#1e40af" stroke-width="1.25" marker-end="url(#sw2SalusArr)"/>');
      parts.push('<text x="458" y="21" text-anchor="end" font-family="Newsreader, Georgia, serif" font-style="italic" font-size="12.5" font-weight="500" fill="#1e40af">' +
        'Verified in custody — awaiting funder allocation</text>');
    }

    for (var s = 0; s < steps.length; s++) {
      var stObj = steps[s];
      var cx = xs[s];
      parts.push('<circle cx="' + cx + '" cy="' + yLine + '" r="7" fill="#ffffff" stroke="' + (stObj.done ? stObj.color : '#cbd5e1') + '" stroke-width="2.4"/>');
      if (stObj.done) {
        parts.push('<circle cx="' + cx + '" cy="' + yLine + '" r="2.8" fill="' + stObj.color + '"/>');
      }
      parts.push('<text x="' + cx + '" y="' + (yLine + 22) + '" text-anchor="middle" font-family="IBM Plex Sans, sans-serif" font-size="11.5" font-weight="600" fill="' + (stObj.done ? '#111111' : '#64748b') + '">' + esc(stObj.title) + '</text>');
      parts.push('<text x="' + cx + '" y="' + (yLine + 37) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="9.8" fill="' + (stObj.done ? stObj.color : '#94a3b8') + '">' + esc(stObj.sub) + '</text>');
      parts.push('<text x="' + cx + '" y="' + (yLine + 51) + '" text-anchor="middle" font-family="IBM Plex Sans, sans-serif" font-size="10" fill="#64748b">' + esc(stObj.note) + '</text>');
    }
    parts.push('</svg>');

    // Mobile-friendly responsive step strip (shown alongside or compact on <=640px)
    var stepCards = '<div class="sw2-steps" style="margin-top:8px;">';
    for (var m = 0; m < steps.length; m++) {
      var ms = steps[m];
      var cls = ms.done ? 'sw2-step is-done' : 'sw2-step';
      stepCards += '<div class="' + cls + '">' +
        '<div style="font-size:11.5px;font-weight:600;color:' + (ms.done ? '#111111' : '#64748b') + ';">' + esc(ms.title) + '</div>' +
        '<div class="sw2-mono" style="font-size:10.5px;color:' + (ms.done ? ms.color : '#94a3b8') + ';margin-top:2px;">' + esc(ms.sub) + '</div>' +
        '<div style="font-size:10.5px;color:#64748b;margin-top:1px;">' + esc(ms.note) + '</div>' +
      '</div>';
    }
    stepCards += '</div>';

    return '<div class="sw2-salus-svg-desktop">' + parts.join('') + '</div>' +
      '<div class="sw2-salus-steps-mobile">' + stepCards + '</div>';
  }

  function renderDossierDrawer(p, company) {
    var tlHtml = '';
    if (p.timeline && p.timeline.length) {
      tlHtml = '<div style="margin-bottom:12px;">' +
        '<div class="sw2-kicker sw2-kicker--emerald" style="margin-bottom:6px;">LIVE /DWR/ OPERATIONAL TIMELINE (UTC)</div>' +
        '<div class="sw2-table-wrap"><table class="sw2-table"><thead><tr><th>Milestone</th><th class="num">Timestamp (UTC)</th></tr></thead><tbody>';
      for (var i = 0; i < p.timeline.length; i++) {
        tlHtml += '<tr><td>' + esc(p.timeline[i].event) + '</td><td class="num">' + esc(fmtDateShort(p.timeline[i].timestamp_utc)) + '</td></tr>';
      }
      tlHtml += '</tbody></table></div></div>';
    }

    var fhcHtml = '';
    if (p.fhcs && p.fhcs.length) {
      fhcHtml = '<div style="margin-bottom:10px;border-top:1px solid #eaeaea;padding-top:8px;">' +
        '<div class="sw2-kicker sw2-kicker--emerald">ON-CHAIN FINANCING CERTIFICATES</div>';
      for (var f = 0; f < p.fhcs.length; f++) {
        var fc = p.fhcs[f];
        fhcHtml += '<div class="sw2-mono" style="font-size:11.5px;margin-top:3px;"><strong>' + esc(fc.number || 'FHC') + '</strong> · Issued ' + esc(fc.issued || '—') +
          (fc.digest ? ' · <span class="sw2-c-muted">' + esc(shortHex(fc.digest, 16, 8)) + '</span>' : '') + '</div>';
      }
      fhcHtml += '</div>';
    }

    var metaRows = [
      ['Object ID', '<span class="sw2-mono">' + esc(shortHex(p.id, 12, 10)) + '</span>'],
      ['Version / Ref', '<span class="sw2-mono">' + esc(p.version.toUpperCase()) + ' · ' + esc(p.fullRef) + '</span>'],
      ['Material &amp; Form', esc(p.material + ' / ' + p.formType) + (p.weightKg ? ' · <strong class="sw2-c-ochre sw2-mono">' + esc(p.weightKg) + ' kg</strong>' : ' <span class="sw2-c-muted">(weight private)</span>')],
      ['Custody Holder ID', '<span class="sw2-mono">' + esc(p.ownerIdentity) + '</span>'],
      ['PDF Integrity Hash', p.digestSri ? '<span class="sw2-mono">' + esc(shortHex(p.digestSri, 18, 10)) + '</span>' + (p.duplicateDigest ? ' <span class="sw2-badge sw2-badge--watchlist">Duplicate PDF Hash</span>' : '') : '—']
    ];
    if (p.netGasIota !== null) {
      metaRows.push(['Sponsored Gas', '<span class="sw2-mono">' + esc(fmtIota(p.netGasIota, 4)) + '</span> (100% fee-free for exporter)']);
    }

    var metaTable = '<table class="sw2-table" style="margin-bottom:10px;"><tbody>';
    for (var r = 0; r < metaRows.length; r++) {
      metaTable += '<tr><td style="width:36%;color:#52525b;font-size:11.5px;">' + metaRows[r][0] + '</td><td style="font-size:12px;">' + metaRows[r][1] + '</td></tr>';
    }
    metaTable += '</tbody></table>';

    var links = '<div style="display:flex;flex-wrap:wrap;gap:14px;margin-top:8px;">' +
      '<a class="sw2-link" href="' + esc(p.explorerUrl) + '" target="_blank" rel="noopener noreferrer">Verify NFT on IOTA Explorer ↗</a>';
    if (p.dwrUrl && p.dwrLive) {
      links += '<a class="sw2-link" href="' + esc(p.dwrUrl) + '" target="_blank" rel="noopener noreferrer">Open Live Salus /dwr/ Page ↗</a>';
    }
    links += '</div>';

    var privacyBox = '<div class="sw2-note-bar sw2-note-bar--privacy" style="margin-top:10px;">' +
      '<div class="sw2-kicker sw2-kicker--ochre" style="margin-bottom:4px;">WHAT STAYS PRIVATE OFF-CHAIN</div>' +
      'To protect exporter pricing and client confidentiality, exact chemical assay purity (<span class="sw2-mono">%</span>), parcel weight on Lots #2–#33, USD loan size, interest rate, mine site, and legal company names stay confidential inside Salus Nexus. Pseudonymous holder IDs (<span class="sw2-mono">' + esc(p.ownerShort) + '</span>) are never guessed onto unverified legal entities.' +
      '</div>';

    var reportedNote = '';
    if (company && company.reported_volume_usd_min) {
      reportedNote = '<div class="sw2-note-bar" style="margin-top:10px;">' +
        '<span class="sw2-badge sw2-badge--confirmed" style="margin-right:6px;">Company Reported</span> ' +
        'Salus reports <strong>&gt;$' + esc((company.reported_volume_usd_min / 1e6).toFixed(0)) + 'M across ' + esc(company.reported_trades_count || 80) + ' trades</strong> (' +
        esc((company.commodities || ['Tantalum', 'Tin', 'Niobium']).join(', ')) + ') — shown strictly separately from directly verified Mainnet NFTs.' +
        '</div>';
    }

    return '<div class="sw2-drawer">' +
      '<div class="sw2-split sw2-split--60-40">' +
        '<div class="sw2-split-col">' + tlHtml + metaTable + fhcHtml + links + '</div>' +
        '<div class="sw2-split-col">' + privacyBox + reportedNote + '</div>' +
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

    var state = {
      filter: 'all',
      query: '',
      selectedId: parcels[0].id,
      expandedId: parcels[0].id
    };

    var v2LiveCount = parcels.filter(function (p) { return p.version === 'v2' && p.isLive; }).length;
    var financedCount = parcels.filter(function (p) { return p.isFinanced; }).length;
    var genesisCount = parcels.filter(function (p) { return p.isGenesisTantalum; }).length;
    var v2FhcCount = parcels.filter(function (p) { return p.version === 'v2' && p.fhcs.length > 0; }).length;
    var v2NetGas = parsed.summary.v2_net_gas_iota;
    var companyUsd = parsed.company.reported_volume_usd_min ? '$' + (parsed.company.reported_volume_usd_min / 1e6).toFixed(0) + 'M+' : '$5M+';
    var companyTrades = parsed.company.reported_trades_count || 80;
    var firstFhcNum = (parcels[0].fhcs && parcels[0].fhcs[0] && parcels[0].fhcs[0].number) || 'FHC';

    // Ensure tiny scoped responsive toggle for 5-step SVG vs mobile step grid
    var styleId = 'sw2-salus-inline-style';
    if (typeof document !== 'undefined' && !document.getElementById(styleId)) {
      var stEl = document.createElement('style');
      stEl.id = styleId;
      stEl.textContent =
        '.sw2-salus-steps-mobile{display:none;}' +
        '.sw2-salus-grid{grid-template-columns:minmax(130px,1.4fr) minmax(110px,1fr) minmax(150px,1.5fr) minmax(135px,1.3fr) minmax(90px,0.9fr) 26px;}' +
        '@media (max-width:768px){' +
          '.sw2-salus-svg-desktop{display:none;}' +
          '.sw2-salus-steps-mobile{display:block;}' +
          '.sw2-salus-grid{grid-template-columns:minmax(0,1.2fr) minmax(0,1fr) 24px;}' +
          '.sw2-salus-hide-mob{display:none!important;}' +
        '}';
      document.head.appendChild(stEl);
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
      var activeParcel = parcels.filter(function (p) { return p.id === state.selectedId; })[0] || filtered[0] || parcels[0];

      var html = '<section class="sw2-section" data-module="salus-explorer">' +
        '<div class="sw2-header">' +
          '<div>' +
            '<div class="sw2-kicker sw2-kicker--emerald">REAL-WORLD TRADE FINANCE · SALUS PLATFORM</div>' +
            '<h2 class="sw2-title">Salus Critical Minerals — Verified Warehouse Receipts</h2>' +
            '<p class="sw2-subtitle">' +
              '<strong class="sw2-mono">' + esc(parcels.length) + '</strong> mineral parcels tokenized on IOTA Mainnet (' +
              esc(parsed.summary.v1_legacy_live_nfts || 30) + ' v1, ' + esc(parsed.summary.v2_total_nfts || 3) + ' v2) using ' +
              '<button type="button" class="sw2-term" data-term="dwr">Digital Warehouse Receipts</button> and ' +
              '<button type="button" class="sw2-term" data-term="fhc">Financing Certificates</button> (' + esc(firstFhcNum) + ' live).' +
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

        // 5-Step Physical-to-On-Chain Lifecycle Track (updates live with selected parcel!)
        '<div style="border-bottom:1px solid #eaeaea;padding-bottom:12px;margin-bottom:16px;">' +
          '<div class="sw2-toolbar" style="margin-bottom:6px;">' +
            '<div>' +
              '<span class="sw2-kicker sw2-kicker--emerald" style="display:inline;margin-right:8px;">ACTIVE PARCEL LIFECYCLE</span>' +
              '<strong class="sw2-mono" style="font-size:13px;">' + esc(activeParcel.ref) + '</strong>' +
              ' <span style="font-size:12.5px;color:#52525b;">· ' + esc(activeParcel.material + ' / ' + activeParcel.formType) +
              (activeParcel.weightKg ? ' (' + esc(activeParcel.weightKg) + ' kg)' : '') + '</span>' +
            '</div>' +
            '<span class="sw2-mono sw2-c-muted" style="font-size:11px;">Click any parcel row below to inspect its 5-step proof</span>' +
          '</div>' +
          buildFiveStepSvg(activeParcel) +
        '</div>' +

        // Filter Pills + Search Toolbar
        '<div class="sw2-toolbar">' +
          '<div class="sw2-pills" role="tablist" aria-label="Filter Salus parcels">' +
            '<button type="button" class="sw2-pill' + (state.filter === 'all' ? ' is-active' : '') + '" data-salus-filter="all">All (' + esc(parcels.length) + ')</button>' +
            '<button type="button" class="sw2-pill' + (state.filter === 'v2_live' ? ' is-active' : '') + '" data-salus-filter="v2_live">v2 Live (' + esc(v2LiveCount) + ')</button>' +
            '<button type="button" class="sw2-pill' + (state.filter === 'financed' ? ' is-active' : '') + '" data-salus-filter="financed">Financed (' + esc(financedCount) + ')</button>' +
            '<button type="button" class="sw2-pill' + (state.filter === 'genesis' ? ' is-active' : '') + '" data-salus-filter="genesis">Genesis Tantalum (' + esc(genesisCount) + ')</button>' +
          '</div>' +
          '<input type="search" class="sw2-search" data-salus-search placeholder="Search ref, metal, holder..." value="' + esc(state.query) + '" aria-label="Search Salus parcels">' +
        '</div>';

      // Filterable Ranked Ledger (R02-C / R04-A)
      if (!filtered.length) {
        html += '<div class="sw2-empty">No parcels match this filter.</div>';
      } else {
        html += '<div class="sw2-ledger">' +
          '<div class="sw2-ledger-head sw2-salus-grid">' +
            '<div>Parcel Ref</div>' +
            '<div class="sw2-salus-hide-mob">Date (UTC)</div>' +
            '<div>Material &amp; Form</div>' +
            '<div class="sw2-salus-hide-mob">Lifecycle Stage</div>' +
            '<div class="sw2-salus-hide-mob">Holder</div>' +
            '<div style="text-align:right;">▾</div>' +
          '</div>';

        for (var i = 0; i < filtered.length; i++) {
          var p = filtered[i];
          var isExp = state.expandedId === p.id;
          var isSel = state.selectedId === p.id;
          var badgeHtml = p.version === 'v2'
            ? (p.isBurned ? '<span class="sw2-badge sw2-badge--dormant">v2 Test</span>' : '<span class="sw2-badge sw2-badge--verified">v2</span>')
            : (p.isGenesisTantalum ? '<span class="sw2-badge sw2-badge--watchlist">#1</span>' : '<span class="sw2-badge sw2-badge--dormant">v1</span>');

          var stageColor = p.fhcs.length > 0 ? 'sw2-c-emerald' : (p.isGenesisTantalum ? 'sw2-c-ochre' : (p.isFinanced ? 'sw2-c-cobalt' : 'sw2-c-muted'));

          html += '<div class="sw2-ledger-item">' +
            '<button type="button" class="sw2-ledger-row sw2-salus-grid' + (isSel ? ' is-active' : '') + '" data-salus-row="' + esc(p.id) + '" aria-expanded="' + (isExp ? 'true' : 'false') + '">' +
              '<div style="min-width:0;">' +
                '<span class="sw2-mono" style="font-weight:600;font-size:12px;">' + esc(p.ref) + '</span> ' + badgeHtml +
              '</div>' +
              '<div class="sw2-mono sw2-c-muted sw2-salus-hide-mob" style="font-size:11.5px;">' + esc(fmtDateDay(p.dateUtc)) + '</div>' +
              '<div style="font-size:12.5px;min-width:0;">' +
                '<strong style="font-weight:' + (p.isGenesisTantalum ? '600' : '500') + ';" class="' + (p.isGenesisTantalum ? 'sw2-c-ochre' : '') + '">' + esc(p.material + ' / ' + p.formType) + '</strong>' +
                (p.weightKg ? ' <span class="sw2-mono sw2-c-ochre" style="font-size:11.5px;font-weight:600;">· ' + esc(p.weightKg) + ' kg</span>' : '') +
                (p.duplicateDigest ? ' <span class="sw2-c-ochre" style="font-size:10.5px;">· dup hash</span>' : '') +
              '</div>' +
              '<div class="sw2-salus-hide-mob ' + stageColor + '" style="font-size:12px;font-weight:500;">' + esc(p.stageLabel) + '</div>' +
              '<div class="sw2-mono sw2-c-muted sw2-salus-hide-mob" style="font-size:11.5px;">' + esc(p.ownerShort) + '</div>' +
              '<div class="sw2-mono sw2-c-muted" style="text-align:right;font-size:12px;">' + (isExp ? '▴' : '▾') + '</div>' +
            '</button>' +
            (isExp ? renderDossierDrawer(p, parsed.company) : '') +
          '</div>';
        }
        html += '</div>';
      }

      // Honest Provenance Footer
      html += '<div class="sw2-note-bar sw2-note-bar--privacy" style="margin-top:14px;">' +
        '<strong>Provenance Guardrail:</strong> All <span class="sw2-mono">' + esc(parcels.length) + '</span> parcels above are directly verified on IOTA Mainnet. ' +
        'Salus\'s company-reported total (<strong>&gt;' + esc(companyUsd) + ' across ' + esc(companyTrades) + ' trades</strong> in Tantalum, Tin &amp; Niobium) is presented strictly separately and never blended into verified Mainnet NFT counts.' +
      '</div></section>';

      container.innerHTML = html;

      // Bind interactive filter pills
      var pills = container.querySelectorAll('[data-salus-filter]');
      for (var pi = 0; pi < pills.length; pi++) {
        pills[pi].addEventListener('click', function () {
          state.filter = this.getAttribute('data-salus-filter') || 'all';
          var nextList = getFiltered();
          if (nextList.length && !nextList.some(function (x) { return x.id === state.selectedId; })) {
            state.selectedId = nextList[0].id;
            state.expandedId = nextList[0].id;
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

      // Bind parcel row clicks (select + toggle inline dossier drawer)
      var rows = container.querySelectorAll('[data-salus-row]');
      for (var ri = 0; ri < rows.length; ri++) {
        rows[ri].addEventListener('click', function () {
          var oid = this.getAttribute('data-salus-row');
          state.selectedId = oid;
          state.expandedId = state.expandedId === oid ? null : oid;
          render();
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
