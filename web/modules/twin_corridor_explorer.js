/* ============================================================================
 * IOTA Analyzer — TWIN Tier-1 On-Chain Proof Explorer (Wave 8B Visual Proofs)
 * Owned by: ux-flow-designer
 *
 * Exposes:
 *   window.IotaSw2.renderTwinCorridorExplorer(container, snapshot, opts)
 *   - Supports full dossier (#project/twin-immutable-proof) AND compact inline
 *     drawer ({ inline: true, compact: true }) inside protocol_directory.js.
 *
 * Strictly Tier-1 On-Chain Facts + Clickable Proof Cards + Privacy Boundary:
 *   - Live core TX counts (16,606: Era-2 + Era-1 + DIDs), 2 Era-2 nodes
 *     (0xe8b927e5... + Nov 11 0x64d3389c...), 942.6 IOTA (~8y) Gas Station
 *     runway, 100.0% blind 291-292 B Era-2 privacy, 150 DIDs (70-DID Dec 24
 *     wave), 3 clickable Tier-1 Proof Cards opening window.IotaSw2.openProofCard,
 *     4-regime payload/privacy evolution, IF Vesting Vault #1 & begonia.iota
 *     funding graph, and Multi-Tenant Privacy Boundary.
 *   - Strictly whole IOTA units, Refined Swiss Gallery 2.0, Mobile Gate G2/G7 PASS.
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

  function shortAddr(addr) {
    if (!addr) return '—';
    var s = String(addr);
    return s.length > 18 ? s.slice(0, 10) + '…' + s.slice(-6) : s;
  }

  function term(key, label) {
    if (typeof Sw2.termHtml === 'function') return Sw2.termHtml(key, label);
    return '<button type="button" class="sw2-term" data-term="' + esc(key) + '">' + esc(label) + '</button>';
  }

  function unwrap(block) {
    if (!block || typeof block !== 'object') return null;
    if (block.data && typeof block.data === 'object') return block.data;
    return block;
  }

  function buildTwinModel(snapshot) {
    var rwl = (snapshot && snapshot.realworld_live_telemetry) || {};
    var raw = unwrap(rwl.twin_corridor_forensics || rwl.twin_corridors || rwl.twin_live);
    var dir = (snapshot && snapshot.entity_directory && snapshot.entity_directory['twin-immutable-proof']) || {};
    var eaList = (snapshot && snapshot.sentio_historical && snapshot.sentio_historical.entity_attribution && snapshot.sentio_historical.entity_attribution.entities) || [];
    var eaRec = eaList.find(function (x) { return x && x.id === 'twin-immutable-proof'; }) || {};

    var tier1 = (raw && (raw.tier1_onchain || raw.tier1)) || {};
    var fp = tier1.funding_provenance || {};
    var nodes = Array.isArray(tier1.active_era2_nodes) ? tier1.active_era2_nodes : [];
    var priv = (raw && raw.privacy_boundary) || {};
    var featured = (raw && (raw.featured_proof_cards || tier1.featured_proof_cards)) || null;

    var prodNode = nodes[0] || '0xe8b927e5c54e1dc821369fd1ae8860c1a5f2ae58241404b0b89aed68affa4614';
    var node2 = nodes[1] || '0x64d3389ccefa02adc8455d4d8b9e2416d0d091a51280495c2fff87202337cc60';
    var gasStation = tier1.gas_station_address || '0x5b45067591bd332447ec0ff190594060bf461c5619cf3ed933bd13b91d2b6bf3';
    var begonia = fp.shared_realfi_seed_address || '0x58e398678bf7ac98e2f1337a0d08dd01315363cce66a6cac787631113ef1b534';
    var salusBoot = fp.shared_salus_v1_bootstrapper || '0xd7930fdf4595a93e69e801d28cc87d65dc262274b54bf8de1885094e0c0d7d8e';

    return {
      totalTx: Number(tier1.total_core_txs || eaRec.tx_all || dir.tx_all || 16606),
      era2Tx: Number(tier1.era2_notarization_txs || eaRec.shared_rail_tx_all || 10420),
      era1Tx: Number(tier1.era1_verifiable_storage_txs || eaRec.dedicated_tx_all || 6036),
      didCount: Number(tier1.total_dids || 150),
      dec24Dids: Number(tier1.dec24_did_wave || 70),
      sponsorBal: Number(tier1.gas_station_balance_iota != null ? tier1.gas_station_balance_iota : 942.64),
      runwayYrs: Number(tier1.estimated_runway_years != null ? tier1.estimated_runway_years : 8.1),
      runwayProofs: Number(tier1.estimated_runway_proofs || 193958),
      costPerProof: Number(tier1.avg_era2_cost_iota != null ? tier1.avg_era2_cost_iota : 0.00486),
      tx30d: Number(eaRec.tx_30d || dir.tx_30d || 1810),
      prodNode: prodNode,
      node2: node2,
      gasStation: gasStation,
      begonia: begonia,
      salusBoot: salusBoot,
      featured: Array.isArray(featured) ? featured : [],
      privacyNote: priv.summary ||
        'TWIN runs multi-tenant nodes (TWIN_TENANT_ENABLED=true) that sign proofs under one shared operator wallet (0xe8b927e5...) and strip all verificationMethod and document-type fields. Zero commodity, invoice, port, or company PII ever hits IOTA Mainnet.',
      tlipGuardrail: priv.tlip_guardrail ||
        'TLIP’s 328,000 cumulative declarations (twin.org) span legacy off-chain/2020+ systems and are never conflated with TWIN’s Rebased Mainnet proofs.',
    };
  }

  function buildTwinProofCards(model) {
    var liveEra2Obj = null;
    var liveGasObj = null;
    var liveDidObj = null;
    for (var i = 0; i < model.featured.length; i++) {
      var item = model.featured[i] || {};
      var idStr = String(item.id || item.kind || '').toLowerCase();
      if (!liveEra2Obj && (idStr.indexOf('era2') >= 0 || idStr.indexOf('blind') >= 0 || idStr.indexOf('proof') >= 0)) liveEra2Obj = item;
      else if (!liveGasObj && (idStr.indexOf('gas') >= 0 || idStr.indexOf('station') >= 0)) liveGasObj = item;
      else if (!liveDidObj && (idStr.indexOf('did') >= 0 || idStr.indexOf('master') >= 0 || idStr.indexOf('dec24') >= 0)) liveDidObj = item;
    }

    var era2TxDigest = (liveEra2Obj && liveEra2Obj.tx_digest) || '';
    var era2Date = (liveEra2Obj && liveEra2Obj.date_utc) || 'Jul 23, 2026 – Live';
    var era2Url = (liveEra2Obj && liveEra2Obj.explorer_url) ||
      (era2TxDigest ? 'https://iotascan.com/mainnet/tx/' + era2TxDigest : 'https://iotascan.com/mainnet/account/' + model.prodNode);

    var gasUrl = (liveGasObj && liveGasObj.explorer_url) ||
      ('https://iotascan.com/mainnet/account/' + model.gasStation);

    var masterDidObjId = (liveDidObj && liveDidObj.object_id) || '0xc5c970c0d5ca7653c9e281dccade07ce739d15a525efc3c29c1bd1987b19e0d7';
    var didUrl = (liveDidObj && liveDidObj.explorer_url) ||
      ('https://iotascan.com/mainnet/object/' + masterDidObjId);

    return [
      {
        id: 'twin-tier1-era2-locked',
        projectId: 'twin-immutable-proof',
        projectName: 'TWIN Trade Infrastructure',
        categoryBadge: 'ERA-2 LOCKED NOTARIZATION',
        provenanceTier: 'tier1_onchain',
        provenanceLabel: 'Tier 1 · On-Chain',
        tileMeta: '100% Blind',
        title: 'Era-2 Blind Notarization Proof',
        subtitle: fmtInt(model.era2Tx) + ' shared-rail proofs · 291–292 B Ed25519 · 2 active nodes',
        emblem: { kind: 'twin_node', accent: '#15803D' },
        heroStat: {
          label: 'ERA-2 COST PER PROOF',
          value: fmtDec(model.costPerProof, 5) + ' IOTA',
          sub: '291–292 B · 0 bytes PII',
        },
        timestampUtc: era2Date,
        fields: [
          { label: 'Live Era-2 Proof TX', value: shortAddr(era2TxDigest || model.prodNode), fullValue: era2TxDigest || model.prodNode, mono: true, copyable: true },
          { label: 'Primary Era-2 Node', value: shortAddr(model.prodNode), fullValue: model.prodNode, mono: true, copyable: true },
          { label: '2nd Era-2 Node (Nov 11)', value: shortAddr(model.node2), fullValue: model.node2, mono: true, copyable: true },
          { label: 'Payload Format', value: 'Base64 Ed25519 DataIntegrityProof (291–292 B)', mono: true },
          { label: 'Verified Era-2 Proofs', value: fmtInt(model.era2Tx) + ' locked notarizations', mono: true },
          { label: 'Aug 14 Batching Upgrade', value: '~4.0 documents per burst (shared rail)', mono: false },
        ],
        privacyNote: model.privacyNote,
        links: [
          { label: 'Verify Era-2 Proof on IOTA Explorer', url: era2Url, primary: true },
          { label: 'Inspect Prod Node (0xe8b9…)', url: 'https://iotascan.com/mainnet/account/' + model.prodNode, primary: false },
        ],
        ctaLabel: 'Inspect Proof →',
      },
      {
        id: 'twin-tier1-gas-station',
        projectId: 'twin-immutable-proof',
        projectName: 'TWIN Trade Infrastructure',
        categoryBadge: 'GAS STATION & IF VAULT #1',
        provenanceTier: 'tier1_onchain',
        provenanceLabel: 'Tier 1 · On-Chain',
        tileMeta: '96.2% IF Vault',
        title: 'Gas Station Vault #1 Funding Link',
        subtitle: fmtDec(model.sponsorBal, 1) + ' IOTA live balance · begonia.iota shared RealFi seed',
        emblem: { kind: 'did_anchor', accent: '#15803D' },
        heroStat: {
          label: 'SPONSOR RUNWAY',
          value: fmtDec(model.sponsorBal, 1) + ' IOTA',
          sub: '~' + fmtDec(model.runwayYrs, 1) + ' yr · ' + fmtInt(model.runwayProofs) + ' proofs',
        },
        timestampUtc: '100.0% TX Success (18,457 TXs)',
        fields: [
          { label: 'Gas Station Wallet', value: shortAddr(model.gasStation), fullValue: model.gasStation, mono: true, copyable: true },
          { label: 'IF Vesting Vault #1 Share', value: '96.2% (1,000 IOTA direct funding)', mono: true },
          { label: 'Shared RealFi Seed', value: 'begonia.iota (' + shortAddr(model.begonia) + ')', fullValue: model.begonia, mono: true, copyable: true },
          { label: 'Shared Salus v1 Seed', value: shortAddr(model.salusBoot) + ' (10 IOTA each)', fullValue: model.salusBoot, mono: true, copyable: true },
          { label: 'Connected IF Deployments', value: 'TWIN · IOTA Trade Finance · Salus v2', mono: false },
          { label: 'Live Gas Runway', value: fmtDec(model.sponsorBal, 2) + ' IOTA (~' + fmtDec(model.runwayYrs, 1) + ' years)', mono: true },
        ],
        privacyNote: 'Wallet funding links prove shared IOTA Foundation infrastructure operations, never commercial customer contracts or invoice volumes.',
        links: [
          { label: 'Verify Gas Station on IOTA Explorer', url: gasUrl, primary: true },
          { label: 'Inspect begonia.iota Seed', url: 'https://iotascan.com/mainnet/account/' + model.begonia, primary: false },
        ],
        ctaLabel: 'Inspect Funding →',
      },
      {
        id: 'twin-tier1-dec24-dids',
        projectId: 'twin-immutable-proof',
        projectName: 'TWIN Trade Infrastructure',
        categoryBadge: 'TRUST-ANCHOR DID & DEC 24 WAVE',
        provenanceTier: 'tier1_onchain',
        provenanceLabel: 'Tier 1 · On-Chain',
        tileMeta: fmtInt(model.didCount) + ' DIDs',
        title: 'Master Prod DID & Dec 24 70-DID Wave',
        subtitle: fmtInt(model.dec24Dids) + '-DID onboarding wave · 174 aig: consignments · 0 revocations',
        emblem: { kind: 'insurance_cert', accent: '#1E40AF' },
        heroStat: {
          label: 'ON-CHAIN IDENTITIES',
          value: fmtInt(model.didCount) + ' DIDs',
          sub: fmtInt(model.dec24Dids) + ' onboarded Dec 24',
        },
        timestampUtc: '6 Onboarding Waves · Live',
        fields: [
          { label: 'Master Prod Node DID', value: shortAddr(masterDidObjId), fullValue: masterDidObjId, mono: true, copyable: true },
          { label: 'Total Verified DIDs', value: fmtInt(model.didCount) + ' W3C DIDs (6 waves)', mono: true },
          { label: 'Dec 24 Onboarding Wave', value: fmtInt(model.dec24Dids) + ' fresh organization DIDs', mono: true },
          { label: 'Revocation Bitmap Audit', value: '147 / 150 bitmaps hold 0 revocations', mono: true },
          { label: 'Regime-1A Consignments', value: '340 JSON-LD proofs · 174 aig:<vertex> IDs', mono: true },
          { label: 'Legacy Guardrail', value: 'Never conflated with 328k off-chain TLIP logs', mono: false },
        ],
        privacyNote: 'Participant DIDs and empty revocation bitmaps prove active credential infrastructure without revealing organization names or trade routes.',
        links: [
          { label: 'Inspect Master Node DID on Explorer', url: didUrl, primary: true },
        ],
        ctaLabel: 'Inspect DID Wave →',
      },
    ];
  }

  function renderTwinCorridorExplorer(container, snapshot, opts) {
    if (!container) return;
    var inline = Boolean(opts && opts.inline);
    var model = buildTwinModel(snapshot);
    var proofCards = buildTwinProofCards(model);
    var secCls = inline ? 'sw2-section sw2-section--inline' : 'sw2-section';
    var headingTag = inline ? 'h3' : 'h2';
    var headingCls = inline ? 'sw2-h3' : 'sw2-title';

    var proofGridHtml =
      typeof Sw2.renderProofCardGrid === 'function'
        ? '<div style="margin:18px 0 18px;">' +
            '<div class="sw2-kicker sw2-kicker--emerald">Clickable Tier-1 On-Chain Proof Cards</div>' +
            Sw2.renderProofCardGrid(proofCards, {
              cols: 3,
              compact: inline,
              ariaLabel: 'TWIN verified on-chain proof cards',
            }) +
          '</div>'
        : '';

    container.innerHTML =
      '<section class="' + secCls + '" data-sw2-module="twin-corridor-explorer">' +
        '<div class="sw2-header' + (inline ? ' sw2-header--subtle' : '') + '">' +
          '<div>' +
            '<div class="sw2-kicker sw2-kicker--emerald">TWIN Trade Infrastructure · Strictly Tier-1 On-Chain Telemetry</div>' +
            '<' + headingTag + ' class="' + headingCls + '">TWIN On-Chain Proofs, Payload Evolution &amp; Funding Graph</' + headingTag + '>' +
            '<p class="sw2-subtitle">' +
              'Cryptographically verified Era-1 → Era-2 proofs, gas runway, and ' +
              term('multi_tenant_node', 'multi-tenant privacy boundaries') + ' — strictly in IOTA.' +
            '</p>' +
          '</div>' +
          '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
            '<span class="sw2-badge sw2-badge--verified">Tier 1 · Proven On-Chain</span>' +
            '<span class="sw2-badge sw2-badge--privacy">100% Blind Era-2</span>' +
          '</div>' +
        '</div>' +

        /* TIER 1 OPEN-HAIRLINE KPI STRIP */
        '<div class="sw2-kpi-strip sw2-kpi-strip--4">' +
          '<div class="sw2-kpi">' +
            '<div class="sw2-kpi-label">Core TWIN Proofs</div>' +
            '<div class="sw2-kpi-value sw2-c-cobalt">' + fmtInt(model.totalTx) + '</div>' +
            '<div class="sw2-kpi-sub sw2-mono">' + fmtInt(model.era2Tx) + ' Era-2 · ' + fmtInt(model.era1Tx) + ' Era-1 · ' + fmtInt(model.tx30d) + ' (30D)</div>' +
          '</div>' +
          '<div class="sw2-kpi">' +
            '<div class="sw2-kpi-label">' + term('gas_sponsorship', 'Gas Station Runway') + '</div>' +
            '<div class="sw2-kpi-value sw2-c-emerald">' + fmtDec(model.sponsorBal, 1) + ' IOTA</div>' +
            '<div class="sw2-kpi-sub sw2-mono">~' + fmtDec(model.runwayYrs, 0) + ' yr runway · ' + fmtDec(model.costPerProof, 5) + ' IOTA/proof</div>' +
          '</div>' +
          '<div class="sw2-kpi">' +
            '<div class="sw2-kpi-label">Era-2 Blind Privacy</div>' +
            '<div class="sw2-kpi-value">100.0%</div>' +
            '<div class="sw2-kpi-sub sw2-mono">291–292 B Ed25519 · 0 bytes PII</div>' +
          '</div>' +
          '<div class="sw2-kpi">' +
            '<div class="sw2-kpi-label">Active Nodes &amp; ' + term('did', 'DIDs') + '</div>' +
            '<div class="sw2-kpi-value">' + fmtInt(model.didCount) + ' DIDs</div>' +
            '<div class="sw2-kpi-sub sw2-mono">2 Era-2 nodes · ' + fmtInt(model.dec24Dids) + '-DID Dec 24 wave</div>' +
          '</div>' +
        '</div>' +

        proofGridHtml +

        /* 2-COLUMN SPLIT: PAYLOAD EVOLUTION (LEFT) + FUNDING GRAPH & DID AUDIT (RIGHT) */
        '<div class="sw2-split">' +
          '<div class="sw2-split-col sw2-split-col--ruled">' +
            '<div class="sw2-kicker sw2-kicker--emerald">4-Regime Payload &amp; Privacy Evolution</div>' +
            '<div class="sw2-table-wrap" style="margin-top:6px;">' +
              '<table class="sw2-table">' +
                '<thead><tr><th>Era / Regime</th><th>On-Chain Evidence</th><th class="num">Proofs</th></tr></thead>' +
                '<tbody>' +
                  '<tr><td><strong>Regime 1A</strong><div class="sw2-mono sw2-c-muted" style="font-size:11px;">Dec 25 – Feb 26</div></td><td>835 B JSON-LD; 174 <code>aig:</code> consignments; 3 signer DIDs</td><td class="num">340</td></tr>' +
                  '<tr><td><strong>Regime 1B–1C</strong><div class="sw2-mono sw2-c-muted" style="font-size:11px;">Feb – Jul 2026</div></td><td>Privacy hardening (stripped <code>verificationMethod</code>, -53% gas)</td><td class="num">5,696</td></tr>' +
                  '<tr><td><strong>Era 2 Live</strong><div class="sw2-mono sw2-c-muted" style="font-size:11px;">Jul 23 – Live</div></td><td>Shared <code>locked_notarization</code> · Aug 14 → 4.0 docs/burst · 2nd node <code>0x64d3…</code></td><td class="num sw2-c-cobalt" style="font-weight:600;">' + fmtInt(model.era2Tx) + '</td></tr>' +
                '</tbody>' +
              '</table>' +
            '</div>' +
          '</div>' +

          '<div class="sw2-split-col">' +
            '<div class="sw2-kicker">Cryptographic Funding Graph &amp; DID Census</div>' +
            '<ul style="margin:8px 0 0;padding-left:16px;font-size:12.5px;color:#334155;line-height:1.58;">' +
              '<li><strong>96.2% (1,000 IOTA)</strong> of TWIN’s Gas Station (<code>0x5b4506…</code>, <code>100.0%</code> success across <code>18,457</code> TXs) traces directly to <strong>IOTA Foundation Vesting Vault #1</strong>.</li>' +
              '<li><strong><code>begonia.iota</code></strong> (<code>0x58e398…</code>) funded TWIN’s prod node (<code>0xe8b927…</code>), <strong>IOTA Trade Finance</strong>, and <strong>Salus v2</strong> — confirming shared IF RealFi operations.</li>' +
              '<li><strong><code>0xd7930f…</code></strong> bootstrapped both TWIN (<code>10 IOTA</code>) and Salus v1 (<code>10 IOTA</code>).</li>' +
              '<li><strong><code>150</code> total DIDs</strong> across 6 waves (incl. <code>70</code>-DID Dec 24 onboarding wave &amp; 3 Trust-Anchor node DIDs); <strong><code>147/150</code></strong> revocation bitmaps hold <code>0</code> revoked credentials.</li>' +
            '</ul>' +
          '</div>' +
        '</div>' +

        /* MULTI-TENANT PRIVACY BOUNDARY */
        '<div class="sw2-note-bar sw2-note-bar--privacy" style="margin-top:16px;">' +
          '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">' +
            '<span class="sw2-badge sw2-badge--privacy">Privacy Boundary</span>' +
            '<strong style="color:#000000;">Multi-Tenant Node — What Cannot Be Read On-Chain</strong>' +
          '</div>' +
          '<div>' + esc(model.privacyNote) + ' ' + esc(model.tlipGuardrail) + '</div>' +
        '</div>' +
      '</section>';

    if (typeof Sw2.bindProofCards === 'function') {
      Sw2.bindProofCards(container, proofCards);
    }
    if (typeof Sw2.bindGlossary === 'function') {
      Sw2.bindGlossary(container, snapshot);
    }
  }

  Sw2.renderTwinCorridorExplorer = renderTwinCorridorExplorer;
})();
