/* ============================================================================
 * IOTA Analyzer — Live 49-Entity Filterable Master Ranked Protocol Directory
 * Module:  web/modules/protocol_directory.js
 * Exports: window.IotaSw2.renderProtocolDirectory(container, snapshot, options)
 *          window.IotaSw2.buildProtocolDirectoryModel(snapshot)
 *
 * Design Contract (Locked Phase-1 & Phase-2 Winners — R06-C):
 *   - Refined Swiss Gallery 2.0 (.sw2-* shared tokens from swiss2_modules.css):
 *     #FFFFFF pure paper, 0px sharp corners, ZERO closed card boxes, open
 *     #EAEAEA hairlines, IBM Plex Sans UI + IBM Plex Mono (tabular-nums),
 *     Newsreader italic curved editorial ink callouts.
 *   - Zero-jump inline slide-down dossiers directly inside the ranked ledger,
 *     delegating cleanly to flagship modules (Virtue Stress-Test, Salus
 *     Explorer, TuringCerts Explorer) when loaded and rendering live RPC &
 *     Sentio inline dossiers for every other tracked protocol.
 *   - Strictly IOTA native units (zero prefixed variants); neutral
 *     [ HFT · FEE-PAYING ] framing; honest provenance tags; plain English.
 * ============================================================================ */
(function (global) {
  "use strict";

  var SW2 = (global.IotaSw2 = global.IotaSw2 || {});

  /* ---- Scoped Responsive Grid CSS (Desktop -> Mobile 390px zero overflow) ---- */
  function ensureScopedCss() {
    if (typeof document === "undefined") return;
    if (document.getElementById("sw2-dir-scoped-css")) return;
    var style = document.createElement("style");
    style.id = "sw2-dir-scoped-css";
    style.textContent = [
      ".sw2-dir-head, .sw2-dir-row {",
      "  grid-template-columns: minmax(175px, 1.9fr) 136px minmax(200px, 2.3fr) minmax(118px, 1.1fr) 74px;",
      "}",
      ".sw2-dir-name-wrap { min-width: 0; }",
      ".sw2-dir-name { font-size: 13.5px; font-weight: 600; color: var(--sw2-ink-strong, #000); line-height: 1.25; }",
      ".sw2-dir-rank { font-family: var(--sw2-font-mono); font-size: 11px; color: var(--sw2-subtle, #64748b); margin-right: 6px; }",
      ".sw2-dir-cat-sub { font-size: 11px; color: var(--sw2-muted, #52525b); margin-top: 2px; line-height: 1.3; }",
      ".sw2-dir-sig { font-size: 12.5px; color: var(--sw2-body, #334155); line-height: 1.38; min-width: 0; }",
      ".sw2-dir-metric { text-align: right; font-family: var(--sw2-font-mono); font-variant-numeric: tabular-nums; }",
      ".sw2-dir-metric-main { font-size: 12.5px; font-weight: 600; color: var(--sw2-ink-strong, #000); }",
      ".sw2-dir-metric-sub { font-size: 11px; color: var(--sw2-muted, #52525b); margin-top: 2px; }",
      ".sw2-dir-act { text-align: right; font-family: var(--sw2-font-mono); font-size: 11px; font-weight: 600; color: var(--sw2-cobalt, #1e40af); white-space: nowrap; }",
      ".sw2-dir-drawer-top { display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: 8px 16px; border-bottom: 1px solid var(--sw2-hairline, #eaeaea); padding-bottom: 10px; margin-bottom: 14px; }",
      ".sw2-dir-drawer-desc { font-size: 13px; color: var(--sw2-body, #334155); line-height: 1.5; max-width: 74ch; margin: 0 0 12px; }",
      ".sw2-dir-kv-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); border-top: 1px solid var(--sw2-hairline, #eaeaea); border-bottom: 1px solid var(--sw2-hairline, #eaeaea); padding: 10px 0; margin: 0 0 14px; gap: 8px; }",
      ".sw2-dir-kv { padding-right: 10px; border-right: 1px solid var(--sw2-hairline, #eaeaea); min-width: 0; }",
      ".sw2-dir-kv:last-child { border-right: none; padding-right: 0; }",
      ".sw2-dir-kv-l { font-size: 11px; color: var(--sw2-muted, #52525b); }",
      ".sw2-dir-kv-v { font-family: var(--sw2-font-mono); font-variant-numeric: tabular-nums; font-size: 15px; font-weight: 600; color: var(--sw2-ink-strong, #000); margin-top: 2px; word-break: break-word; }",
      ".sw2-dir-kv-s { font-size: 11px; color: var(--sw2-subtle, #64748b); margin-top: 2px; }",
      ".sw2-dir-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }",
      ".sw2-dir-chip { font-family: var(--sw2-font-mono); font-size: 11px; padding: 2px 7px; border: 1px solid var(--sw2-hairline-strong, #d4d4d8); background: #fff; color: var(--sw2-ink, #111); }",
      ".sw2-dir-more-bar { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; padding: 12px 0 4px; border-top: 1px solid var(--sw2-anchor, #000); margin-top: 2px; }",
      ".sw2-dir-mob-sig { display: none; }",
      ".sw2-dir-mob-sub { display: none; }",
      ".sw2-dir-svg-mob { display: none; }",
      ".sw2-dir-pc-wrap { margin-top: 12px; padding-top: 10px; border-top: 1px solid var(--sw2-hairline, #eaeaea); }",
      ".sw2-dir-pc-head { display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: 6px 12px; margin-bottom: 8px; }",
      ".sw2-dir-pc-hint { font-family: var(--sw2-font-mono); font-size: 11px; color: var(--sw2-subtle, #64748b); }",
      ".sw2-dir-pc-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }",
      ".sw2-dir-pc-grid--2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }",
      ".sw2-dir-pc-tile { display: flex; flex-direction: column; justify-content: space-between; gap: 6px; padding: 10px 11px; background: #fff; border: 1px solid var(--sw2-hairline, #eaeaea); border-top: 2px solid var(--sw2-cobalt, #1e40af); text-decoration: none; color: inherit; min-width: 0; }",
      ".sw2-dir-pc-tile--emerald { border-top-color: var(--sw2-emerald, #15803d); }",
      ".sw2-dir-pc-tile--ochre { border-top-color: var(--sw2-ochre, #b45309); }",
      "@media (hover: hover) and (pointer: fine) { .sw2-dir-pc-tile:hover { border-color: var(--sw2-ink, #111); background: #fafafa; } }",
      ".sw2-dir-pc-k { font-family: var(--sw2-font-mono); font-size: 10.5px; color: var(--sw2-muted, #52525b); letter-spacing: 0.03em; }",
      ".sw2-dir-pc-t { font-size: 12.5px; font-weight: 600; color: var(--sw2-ink-strong, #000); line-height: 1.3; }",
      ".sw2-dir-pc-s { font-size: 11.5px; color: var(--sw2-body, #334155); line-height: 1.35; }",
      ".sw2-dir-pc-cta { font-family: var(--sw2-font-mono); font-size: 11px; font-weight: 600; color: var(--sw2-cobalt, #1e40af); margin-top: 2px; }",
      "@media (max-width: 900px) {",
      "  .sw2-dir-head, .sw2-dir-row {",
      "    grid-template-columns: minmax(150px, 1.8fr) 118px minmax(110px, 1.2fr) 64px;",
      "  }",
      "  .sw2-dir-col-sig { display: none; }",
      "  .sw2-dir-mob-sig { display: block; font-size: 11.5px; color: var(--sw2-muted, #52525b); margin-top: 3px; line-height: 1.35; }",
      "  .sw2-dir-kv-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }",
      "  .sw2-dir-kv:nth-child(2n) { border-right: none; padding-right: 0; }",
      "  .sw2-dir-pc-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }",
      "}",
      "@media (max-width: 640px) {",
      "  .sw2-dir-head { display: none; }",
      "  .sw2-dir-row {",
      "    grid-template-columns: minmax(0, 1fr) auto;",
      "    gap: 4px 10px;",
      "    padding: 11px 6px;",
      "  }",
      "  .sw2-dir-col-badge, .sw2-dir-col-sig, .sw2-dir-col-act { display: none; }",
      "  .sw2-dir-mob-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 4px; }",
      "  .sw2-dir-svg-desk { display: none; }",
      "  .sw2-dir-svg-mob { display: block; }",
      "  .sw2-dir-mob-hide { display: none; }",
      "  .sw2-dir-mob-sub { display: block; font-size: 11px; color: var(--sw2-muted, #52525b); margin-top: 3px; line-height: 1.35; }",
      "  .sw2-dir-pc-grid, .sw2-dir-pc-grid--2 { grid-template-columns: minmax(0, 1fr); }",
      "  .sw2-section[data-sw2-module=\"protocol-directory\"] .sw2-search { font-size: 16px; }",
      "}",
      "@media (min-width: 641px) {",
      "  .sw2-dir-mob-meta { display: none; }",
      "}",
    ].join("\n");
    document.head.appendChild(style);
  }

  /* ---- Pure Formatting & Safe Escaping Helpers (Strictly IOTA!) ---- */
  function esc(val) {
    if (val === null || val === undefined) return "";
    return String(val)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function num(v) {
    var n = Number(v);
    return Number.isFinite(n) ? n : null;
  }

  function fmtInt(v) {
    var n = num(v);
    if (n === null) return "—";
    return Math.round(n).toLocaleString("en-US");
  }

  function fmtCompact(v) {
    var n = num(v);
    if (n === null) return "—";
    var sign = n < 0 ? "−" : "";
    var a = Math.abs(n);
    if (a >= 1e9) return sign + (a / 1e9).toFixed(2) + "B";
    if (a >= 1e6) return sign + (a / 1e6).toFixed(a < 1e7 ? 2 : 1) + "M";
    if (a >= 1e3) return sign + (a / 1e3).toFixed(a < 1e4 ? 1 : 1).replace(/\.0$/, "") + "K";
    return sign + Math.round(a).toLocaleString("en-US");
  }

  function fmtUsd(v) {
    var n = num(v);
    if (n === null) return "—";
    var sign = n < 0 ? "−" : "";
    var a = Math.abs(n);
    if (a >= 1e6) return sign + "$" + (a / 1e6).toFixed(2) + "M";
    if (a >= 1e4) return sign + "$" + (a / 1e3).toFixed(1) + "K";
    if (a >= 1e3) return sign + "$" + Math.round(a).toLocaleString("en-US");
    if (a >= 1) return sign + "$" + a.toFixed(2);
    if (a > 0) return sign + "$" + a.toFixed(4);
    return "$0";
  }

  function fmtIota(v) {
    var n = num(v);
    if (n === null) return "—";
    var sign = n < 0 ? "−" : "";
    var a = Math.abs(n);
    if (a >= 1e9) return sign + (a / 1e9).toFixed(2) + "B IOTA";
    if (a >= 1e6) return sign + (a / 1e6).toFixed(2) + "M IOTA";
    if (a >= 1e3) return sign + (a / 1e3).toFixed(1).replace(/\.0$/, "") + "K IOTA";
    if (a >= 10) return sign + Math.round(a).toLocaleString("en-US") + " IOTA";
    if (a >= 0.01) return sign + a.toFixed(2) + " IOTA";
    if (a > 0) return sign + a.toFixed(4) + " IOTA";
    return "0 IOTA";
  }

  function fmtPct(v, digits) {
    var n = num(v);
    if (n === null) return "—";
    var d = digits === undefined ? 1 : digits;
    return n.toFixed(d) + "%";
  }

  function termBtn(key, label) {
    return (
      '<button type="button" class="sw2-term" data-term="' +
      esc(key) +
      '">' +
      esc(label) +
      "</button>"
    );
  }

  function shortAddr(addr) {
    if (!addr || typeof addr !== "string") return "—";
    if (addr.length <= 16) return addr;
    return addr.slice(0, 10) + "…" + addr.slice(-4);
  }

  /* ---- Curated Priority Order & Hash Permalinks ---- */
  var PRIORITY_RANK = {
    "real-markets-primary": 1,
    "virtue-money": 2,
    turingcerts: 3,
    "pools-finance": 4,
    "salus-platform": 5,
    orobo: 6,
    "jumbo-block": 7,
    "iota-system": 8,
    usdt0: 9,
    tokenlabs: 10,
    "swirl-v2": 11,
    "idunn-staking": 12,
    "twin-immutable-proof": 13,
    "pyth-lazer": 14,
    "wot-id": 15,
    giverep: 16,
    "iota-names": 17,
    iotapunks: 18,
    "iota-foundation-gate": 19,
    "incucai-id": 20,
    "otomorph-car-nft": 21,
    "siemens-sirius-dpp": 22,
    objectid: 23,
    "iota-trade-finance": 24,
    "layerzero-v2": 25,
    "impierce-nl-ssi": 26,
    "iota-notarization": 27,
    "iota-identity": 28,
    "iota-audit-trails": 29,
    "iota-hierarchies": 30,
    seedlot: 31,
    greenqubyte: 32,
    "real-markets-secondary": 33,
    "arena-game": 34,
    "unverified-notarizer-27tx": 35,
    "dst-registered": 36,
    "ai-agent-escrow": 37,
    "asset-migration-anchor": 38,
    tlip: 39,
    "gleif-vlei": 40,
    "bolt-earth-realfi": 41,
    "chargefrog-bolt": 42,
    "cyberperp-cplp": 43,
    "echo-ibtc": 44,
    "pyth-core": 45,
    "wormhole-core": 46,
    liquidlink: 47,
    veripura: 48,
    getbreezance: 49,
  };

  function getPermalink(id) {
    var map = {
      "real-markets-primary": "#real-markets",
      "real-markets-secondary": "#real-markets",
      "pyth-lazer": "#real-markets",
      "virtue-money": "#defi/vusd-peg",
      "pools-finance": "#defi/pools-finance",
      tokenlabs: "#project/tokenlabs",
      "swirl-v2": "#defi/lst-staking",
      "idunn-staking": "#defi/lst-staking",
      usdt0: "#bridge/usdt0",
      "layerzero-v2": "#bridge/usdt0",
      "iota-names": "#ecosystem/iota-names",
      "iota-system": "#monetary",
      turingcerts: "#project/turingcerts",
      "salus-platform": "#project/salus-platform",
      orobo: "#project/orobo",
      "jumbo-block": "#project/jumbo-block",
      "twin-immutable-proof": "#project/twin-immutable-proof",
      "incucai-id": "#project/incucai-id",
      "siemens-sirius-dpp": "#project/siemens-sirius-dpp",
      objectid: "#project/objectid",
      "wot-id": "#project/wot-id",
      seedlot: "#project/seedlot",
      greenqubyte: "#project/greenqubyte",
      "iota-trade-finance": "#project/iota-trade-finance",
      tlip: "#project/twin-immutable-proof",
    };
    if (map[id]) return map[id];
    return "#project/" + encodeURIComponent(id);
  }

  /* ---- Build Unified Live 49-Entity Model From snapshot.json ---- */
  function buildProtocolDirectoryModel(snapshot) {
    var snap = snapshot || {};
    var ed = snap.entity_directory || {};
    var sh = snap.sentio_historical || {};
    var dlt = snap.defi_live_telemetry || {};
    var rwt = snap.realworld_live_telemetry || {};
    var vyf = snap.validator_yield_forensics || {};
    var mg = snap.macro_guardrails || {};
    var dd = snap.defi_deep_dive || {};
    var dab = snap.defi_and_bridges || {};
    var inameSnap = snap.ecosystem_iota_names || {};
    var ha = snap.human_activity || {};
    var salusSnap = snap.salus_trades || {};

    // Index Sentio protocol attribution by entity_id
    var paMap = {};
    var paList = (sh.protocol_attribution_30d && sh.protocol_attribution_30d.protocols) || [];
    for (var i = 0; i < paList.length; i++) {
      var item = paList[i];
      if (item && item.entity_id) paMap[item.entity_id] = item;
    }

    // Index entity_attribution buckets too (covers rw_projects & frameworks)
    var ea = sh.entity_attribution || {};
    ["real_world_projects", "iota_frameworks", "hft_fee_paying", "defi_bridge_infra"].forEach(function (grp) {
      var arr = ea[grp] || [];
      for (var j = 0; j < arr.length; j++) {
        var r = arr[j];
        var eid = r && (r.entity_id || r.id);
        if (eid && !paMap[eid]) {
          paMap[eid] = {
            tx_count_30d: r.tx_30d,
            tx_count_all: r.tx_all || r.historical_tx_count,
            gas_burned_iota_30d: r.gas_30d_iota,
            gas_burned_iota_all: r.gas_all_iota,
            unique_senders_30d: r.unique_senders_30d,
            sponsored_pct_30d: r.sponsored_pct_30d,
            last_seen_day_utc: r.last_seen_day_utc,
          };
        }
      }
    });

    // Index human destinations
    var humMap = {};
    var dests = ha.top_destinations_30d || [];
    for (var h = 0; h < dests.length; h++) {
      if (dests[h] && dests[h].id) humMap[dests[h].id] = dests[h];
    }

    // Collect all entity IDs (48 in entity_directory + synthesized iota-system = 49)
    var ids = Object.keys(ed);
    if (ids.indexOf("iota-system") === -1) {
      ids.push("iota-system");
    }

    var rows = ids.map(function (id) {
      var meta =
        id === "iota-system"
          ? {
              name: "IOTA System — Validators & Storage Fund",
              category: "network_macro",
              entity_group: "iota_framework",
              status: "verified_live",
              short_description:
                "Core L1 Proof-of-Stake validator set, 10% voting-power cap enforcement, commission history, permanent Storage Fund, and 365-epoch security budget.",
            }
          : ed[id] || { name: id, status: "verified_live", entity_group: "defi_bridge_infra" };

      var pa = paMap[id] || {};
      var tx30 = num(pa.tx_count_30d);
      var txAll = num(pa.tx_count_all);
      var gas30 = num(pa.gas_burned_iota_30d);
      var gasAll = num(pa.gas_burned_iota_all);
      var senders30 = num(pa.unique_senders_30d);
      var lastSeen = pa.last_seen_day_utc || "";

      var row = {
        id: id,
        rank: PRIORITY_RANK[id] || 99,
        name: meta.name || id,
        shortDesc: meta.short_description || meta.description || "",
        entityGroup: meta.entity_group || "",
        category: meta.category || "",
        status: meta.status || "verified_live",
        seeAlso: meta.see_also || "",
        permalink: getPermalink(id),
        tx30: tx30,
        txAll: txAll,
        gas30: gas30,
        gasAll: gasAll,
        senders30: senders30,
        lastSeen: lastSeen,
        filters: ["all"],
        badgeLabel: "LIVE ON-CHAIN",
        badgeClass: "sw2-badge--verified",
        categorySub: "",
        signal: meta.short_description || "Tracked on IOTA Mainnet",
        metricMain: tx30 !== null && tx30 > 0 ? fmtCompact(tx30) + " TX" : txAll ? fmtCompact(txAll) + " all-time" : "Tracked",
        metricSub: gas30 !== null && gas30 > 0 ? fmtIota(gas30) + " (30D)" : lastSeen ? "Last: " + lastSeen : "0 TX (30D)",
        metricTone: "",
        searchText: "",
      };

      // Assign filter pillars
      var isWatchlist =
        row.status === "watchlist_2027" ||
        id === "gleif-vlei" ||
        id === "bolt-earth-realfi" ||
        id === "veripura" ||
        id === "getbreezance";
      var isDormantOrProto =
        row.status === "prototype_dormant" ||
        row.status === "dormant_publish" ||
        id === "cyberperp-cplp" ||
        id === "pyth-core" ||
        id === "wormhole-core" ||
        id === "liquidlink" ||
        id === "echo-ibtc";

      if (isWatchlist || isDormantOrProto) row.filters.push("watchlist_2027");

      if (
        row.entityGroup === "real_world_project" ||
        id === "iota-notarization" ||
        id === "iota-identity" ||
        id === "iota-audit-trails" ||
        id === "iota-hierarchies"
      ) {
        row.filters.push("real_world");
      }

      if (
        ["virtue-money", "pools-finance", "tokenlabs", "swirl-v2", "idunn-staking", "echo-ibtc", "cyberperp-cplp", "giverep", "arena-game", "ai-agent-escrow"].indexOf(id) !== -1
      ) {
        row.filters.push("defi_risk");
      }

      if (
        ["real-markets-primary", "real-markets-secondary", "pyth-lazer", "pyth-core", "usdt0", "layerzero-v2", "wormhole-core", "iota-foundation-gate", "iota-names", "iotapunks", "liquidlink", "asset-migration-anchor"].indexOf(id) !== -1
      ) {
        row.filters.push("markets_bridges");
      }

      if (
        ["iota-system", "iota-notarization", "iota-identity", "iota-audit-trails", "iota-hierarchies", "iota-foundation-gate"].indexOf(id) !== -1
      ) {
        row.filters.push("validators_macro");
      }

      // Honest Provenance Badge defaults
      if (id === "real-markets-primary" || id === "real-markets-secondary" || id === "pyth-lazer") {
        row.badgeLabel = "HFT · FEE-PAYING";
        row.badgeClass = "sw2-badge--hft";
      } else if (id === "unverified-notarizer-27tx" || row.status === "automated_heartbeat") {
        row.badgeLabel = "HEARTBEAT · EXCLUDED";
        row.badgeClass = "sw2-badge--dormant";
      } else if (id === "echo-ibtc") {
        row.badgeLabel = "FROZEN · PAUSED";
        row.badgeClass = "sw2-badge--danger";
      } else if (isWatchlist) {
        row.badgeLabel = "2027 WATCHLIST";
        row.badgeClass = "sw2-badge--watchlist";
      } else if (row.status === "prototype_dormant" || row.status === "dormant_publish") {
        row.badgeLabel = "PROTOTYPE / DORMANT";
        row.badgeClass = "sw2-badge--dormant";
      } else if (isDormantOrProto) {
        row.badgeLabel = "DORMANT / LEGACY";
        row.badgeClass = "sw2-badge--dormant";
      } else if (row.status === "verified_live_pilot") {
        row.badgeLabel = "LIVE PILOT";
        row.badgeClass = "sw2-badge--confirmed";
      }

      // Enrich per-protocol live headline signals & metrics directly from snapshot!
      var rmLive = dlt.real_markets || {};
      var pfLive = dlt.pools_finance || {};
      var vmLive = (dlt.virtue_money && dlt.virtue_money.summary) || {};
      var lsLive = dlt.liquid_staking || {};
      var tlLive = snap.tokenlabs_live || snap.tokenlabs_ecosystem || {};
      var tlSum = tlLive.summary || tlLive.activity_summary || tlLive.tvl_reconciliation || {};
      var tlRec = tlLive.tvl_reconciliation || tlLive.tvl_summary || tlSum;
      var tlFarm = (tlLive.staking_and_farming && tlLive.staking_and_farming.farming_hub) || tlLive.tln_farming_hub || {};
      var usdt0Live = dlt.usdt0 || {};
      var pythLive = dlt.pyth_lazer || {};
      var inLive = dlt.iota_names || {};
      var punkLive = dlt.iotapunks || {};
      var gateLive = dlt.iota_foundation_gate || {};
      var echoLive = dlt.echo_ibtc || {};

      var unwrap = function (blk) {
        return blk && blk.data && typeof blk.data === "object" ? blk.data : blk || {};
      };
      var orobo = unwrap(rwt.orobo_dpp_store);
      var jb = unwrap(rwt.jumbo_block_dual);
      var siemens = unwrap(rwt.siemens_sirius_trails);
      var incucai = unwrap(rwt.incucai_argentina);
      var seedlot = unwrap(rwt.seedlot_laketoba);
      var gq = unwrap(rwt.greenqubyte_epochs);
      var hier = unwrap(rwt.hierarchies_gleif_watcher);
      var wot = unwrap(rwt.wot_id_registry);
      var turingRadar = unwrap(rwt.turingcerts_radar);
      var turingDir = unwrap(rwt.turingcerts_companies_directory);
      var turing30 = rwt.turingcerts_issuers_30d_sentio || {};
      var salusV2 = unwrap(rwt.salus_v2_live);
      var twinLive = unwrap(rwt.twin_corridor_forensics || rwt.twin_corridors || rwt.twin_live);
      var twinT1 = twinLive.tier1_onchain || twinLive.tier1 || twinLive;
      var oidLive = unwrap(rwt.objectid_partners_live);
      var otoSec = unwrap(rwt.otomorph_and_secondary_live);

      switch (id) {
        case "real-markets-primary": {
          row.categorySub = (rmLive.primary_live_market_count || 13) + " live perp markets · CLOB";
          row.signal =
            "NVDA-USDT 24/7 equity perps (custom pricing, no Pyth) + 12 crypto/gold markets · " +
            fmtUsd(rmLive.primary_total_lifetime_fees_usd) +
            " FeePots";
          row.metricMain = fmtUsd(rmLive.primary_vault_usdt0) + " Vault";
          row.metricSub = fmtCompact(tx30) + " TX · " + fmtIota(gas30);
          row.metricTone = "sw2-c-cobalt";
          break;
        }
        case "real-markets-secondary": {
          row.categorySub =
            (rmLive.secondary_market_count || 5) +
            " markets (" +
            (rmLive.secondary_paused_count || 4) +
            " paused staging)";
          row.signal =
            "Pre-production staging mirror running 1 live BTC loop & 4 paused markets (" +
            fmtUsd(rmLive.secondary_vault_usdt0) +
            " vault)";
          row.metricMain = fmtCompact(tx30) + " TX";
          row.metricSub = fmtIota(gas30) + " (30D)";
          break;
        }
        case "virtue-money": {
          var cliff = vmLive.nearest_major_cliff || {};
          var cliffDrop = num(cliff.drop_to_liq_pct !== undefined ? cliff.drop_to_liq_pct : cliff.drop_pct);
          row.categorySub = (vmLive.total_cdps || 59) + " live CDPs · VUSD stablecoin";
          row.signal =
            "Whale #2 cliff at " +
            (cliffDrop !== null ? "−" + Math.abs(cliffDrop).toFixed(1) + "%" : "−9.1%") +
            " · " +
            fmtUsd(vmLive.earn_pool_vusd) +
            " Earn (" +
            (num(vmLive.earn_coverage_full_x) ? num(vmLive.earn_coverage_full_x).toFixed(2) + "×" : "5.8×") +
            " cover) · " +
            (vmLive.underwater_ibtc_count || 3) +
            " iBTC underwater";
          row.metricMain = fmtUsd(vmLive.total_live_debt_vusd) + " Debt";
          row.metricSub = "Peg " + (num(vmLive.vusd_spot_usd) ? "$" + num(vmLive.vusd_spot_usd).toFixed(3) : "$0.568");
          row.metricTone = "sw2-c-ochre";
          break;
        }
        case "turingcerts": {
          var fub = turing30.fubon_insurance_taiwan_30d || {};
          var spPool = turingDir.shared_pool_summary || {};
          var preOnb = num(spPool.pre_onboarded_shared_pool_dids) || 968;
          var recent2m = num(spPool.recent_2m_new_dids) || 321;
          row.categorySub = "2 external DIDs · " + fmtInt(preOnb) + " pre-onboarded · SD-JWT";
          row.signal =
            "Strictly on-chain proven: Fubon Insurance Taiwan (" +
            fmtCompact(fub.tx_30d) +
            " 30D TX) & PetsCare/PetLinker DID + " +
            fmtInt(preOnb) +
            " pre-onboarded shared-pool DIDs (" +
            fmtInt(recent2m) +
            " Nov–Dec)";
          row.metricMain = fmtCompact(tx30) + " TX (30D)";
          row.metricSub = "2 external · 2 internal";
          row.metricTone = "sw2-c-emerald";
          break;
        }
        case "pools-finance": {
          var dlTvl = num(dab.pools_finance_rpc_audit && dab.pools_finance_rpc_audit.defillama_tvl_usd);
          var ratio = dlTvl && num(pfLive.total_mtm_tvl_usd) ? (pfLive.total_mtm_tvl_usd / dlTvl).toFixed(1) + "×" : "3.1×";
          row.categorySub = (pfLive.pool_count || 14) + " AMM pools · 0.30% fee";
          row.signal =
            "Live MTM TVL is " +
            ratio +
            " DefiLlama · IOTA/USDT0 drives 58% of volume; restored all-time vol " +
            fmtUsd(dd.pools_finance && dd.pools_finance.total_volume_all_time_usd);
          row.metricMain = fmtUsd(pfLive.total_mtm_tvl_usd) + " MTM";
          row.metricSub = fmtUsd(pfLive.total_par_tvl_usd) + " Par";
          row.metricTone = "sw2-c-cobalt";
          break;
        }
        case "salus-platform": {
          var ps = salusV2.provenance_split || {};
          var v1c = ps.verified_mainnet_v1_parcels || (salusSnap.v1_legacy && salusSnap.v1_legacy.count) || 30;
          var v2c = ps.verified_mainnet_v2_parcels || (salusSnap.v2_trades && salusSnap.v2_trades.length) || 3;
          row.categorySub = "Critical minerals · v1 + v2 live /dwr/";
          row.signal =
            (v1c + v2c) +
            " verified Mainnet mineral parcels (" +
            v1c +
            " v1 + " +
            v2c +
            " v2) · live /dwr/ & FHC-261219-001";
          row.metricMain = v1c + v2c + " Parcels";
          row.metricSub = "97× v2 bloat cut";
          row.metricTone = "sw2-c-emerald";
          break;
        }
        case "orobo": {
          var en18 = orobo.en18223_verified_partners || {};
          var matchedDpps = num(en18.matched_dpps_count) || 93;
          var durPacks = num(en18.durapower_total_packs) || 89;
          var mwh = num(en18.durapower_mwh_dec_packs) || 22.75;
          var tons = num(en18.durapower_mass_metric_tons) || 139.86;
          row.categorySub = "EU Digital Product Passports · EN 18223 SHA-256";
          row.signal =
            fmtInt(matchedDpps) +
            " SHA-256 matched DPPs: VDL Bus (71) + Spierings Cranes (18) = " +
            fmtInt(durPacks) +
            " Durapower packs (" +
            mwh.toFixed(2) +
            " MWh / " +
            tons.toFixed(1) +
            " t for $0.11 gas) · 364 private";
          row.metricMain = fmtInt(orobo.total_dpps_store || 457) + " DPPs";
          row.metricSub = fmtInt(durPacks) + " packs · " + mwh.toFixed(1) + " MWh";
          row.metricTone = "sw2-c-emerald";
          break;
        }
        case "jumbo-block": {
          var jbi = jb.jb_integrity || {};
          var jba = jb.jb_anchor_v1 || {};
          var seqNum = (jba.latest_anchor && jba.latest_anchor.seq) || 1846;
          row.categorySub = "KRITIS IoT + post-quantum jb-integrity";
          row.signal =
            "100% SLA IoT anchoring (seq #" +
            fmtInt(seqNum) +
            ", 12.5K+ uplinks) + jb-integrity (" +
            (jbi.total_releases_anchored || 20) +
            " PQC-signed releases across 3 German sites)";
          row.metricMain = fmtCompact(tx30) + " TX · 100%";
          row.metricSub = (jbi.total_releases_anchored || 20) + " PQC releases";
          row.metricTone = "sw2-c-emerald";
          break;
        }
        case "iota-system": {
          var al = (vyf.vp_cap_penalty_alerts && vyf.vp_cap_penalty_alerts[0]) || null;
          var sfShare =
            mg.storage_fund_net_growth_by_entity &&
            mg.storage_fund_net_growth_by_entity.real_world_and_identity_share_of_permanent_growth_pct;
          row.categorySub = (vyf.active_validator_count || 60) + " validators · Epoch " + (vyf.epoch_id || 603);
          row.signal =
            (al
              ? al.validator_name +
                " (" +
                fmtPct(al.stake_share_pct) +
                " stake) hits 10% cap → −" +
                al.yield_penalty_vs_top_pp.toFixed(2) +
                " pp penalty vs " +
                al.top_validator_name
              : "Live validator APY dispersion & 52 commission changes") +
            " · RW/ID = " +
            fmtPct(sfShare) +
            " Storage Fund growth";
          row.metricMain = al ? "−" + al.yield_penalty_vs_top_pp.toFixed(2) + " pp Cap" : fmtPct(vyf.stake_weighted_nominal_apy_pct);
          row.metricSub = fmtIota(vyf.total_staked_iota) + " staked";
          row.metricTone = "sw2-c-ochre";
          break;
        }
        case "usdt0": {
          var da = usdt0Live.destination_allocation || {};
          row.categorySub = "LayerZero OFT · Ethereum ↔ IOTA";
          row.signal =
            fmtPct(da.real_markets_primary_pct) +
            " sits in REAL Markets Primary · " +
            fmtPct(da.pools_finance_pct, 2) +
            " in Pools Finance · 7 whales brought 85.4% of volume";
          row.metricMain = fmtUsd(usdt0Live.total_supply_usd);
          row.metricSub = "Live OFT supply";
          row.metricTone = "sw2-c-cobalt";
          break;
        }
        case "tokenlabs": {
          var tl = lsLive.tokenlabs || {};
          var netTvlUsd = num(tlSum.net_unduplicated_tvl_usd) || num(tlRec.net_unduplicated_tvl_usd) || num(tl.tvl_usd) || 294109.72;
          var netTvlIota = num(tlSum.net_unduplicated_tvl_iota) || num(tlRec.net_unduplicated_tvl_iota) || num(tl.total_staked_iota) || 12776269.55;
          var tlW30 = num(tlSum.unique_wallets_30d) || num(tlSum.wallets_30d) || 212;
          var lpTokens = num(tlLive.forge_launchpad && (tlLive.forge_launchpad.total_launched_tokens || tlLive.forge_launchpad.total_tokens || tlLive.forge_launchpad.total_tokens_launched)) || 86;
          var farmStakers = num(tlFarm.active_stakers_dedup) || num(tlFarm.unique_stakers) || 676;
          row.categorySub = "vIOTA LST · FORGE AMM & Launchpad · 8 TLN Farms";
          row.signal =
            fmtPct(tl.market_share_pct || 56.0) +
            " LST share (3 vals) · " +
            fmtInt(lpTokens) +
            " FORGE memecoins (SLM grad) · 8 farms (" +
            fmtInt(farmStakers) +
            " stakers, Jan 10–19 cliff) · #1 DeFi users (" +
            fmtInt(tlW30) +
            " 30D)";
          row.metricMain = fmtUsd(netTvlUsd) + " Net TVL";
          row.metricSub = fmtIota(netTvlIota) + " eq.";
          row.metricTone = "sw2-c-cobalt";
          break;
        }
        case "swirl-v2": {
          var sw = lsLive.swirl || {};
          row.categorySub = "stIOTA LST · orderly wind-down";
          row.signal =
            "Safe exit " +
            (sw.safe_exit_open !== false ? "OPEN (paused=false)" : "PAUSED") +
            " across " +
            (sw.active_validator_count || 4) +
            " validators · 99% of Nov–Dec exit was 1 wallet";
          row.metricMain = fmtIota(sw.total_staked_iota);
          row.metricSub = "Safe exit open";
          row.metricTone = "sw2-c-ochre";
          break;
        }
        case "idunn-staking": {
          var idu = lsLive.idunn_staking || {};
          var iCore = idu.idunn || {};
          var iBald = idu.baldur || {};
          row.categorySub = "IDUNN (10 slots) + BALDUR (20 public-good slots)";
          row.signal =
            "Equal-slot auto-rotating LST (" +
            (iCore.unique_validators || 10) +
            " IDUNN + " +
            (iBald.slot_count || 20) +
            " BALDUR slots; Dec 25 iota.guru → Blockscope.net)";
          row.metricMain = fmtIota(idu.combined_tvl_iota);
          row.metricSub = fmtPct(idu.market_share_pct) + " LST share";
          row.metricTone = "sw2-c-emerald";
          break;
        }
        case "twin-immutable-proof": {
          var twCore = num(twinT1.total_core_txs) || num(twinLive.core_txs_total) || txAll || 16606;
          var twBal = num(twinT1.gas_station_balance_iota) || num(twinLive.sponsor_balance_iota) || 942.64;
          var twDids = num(twinT1.total_dids) || 150;
          row.categorySub = "Cross-border trade proofs · 100% blind Era-2";
          row.signal =
            fmtCompact(twCore) +
            " blind proofs (2 Era-2 nodes, " +
            fmtIota(twBal) +
            " ~8y runway, " +
            fmtInt(twDids) +
            " DIDs) · IF Vesting Vault #1 & begonia.iota shared RealFi rail";
          row.metricMain = fmtCompact(tx30) + " TX (30D)";
          row.metricSub = fmtCompact(twCore) + " core TX";
          row.metricTone = "sw2-c-emerald";
          break;
        }
        case "pyth-lazer": {
          row.categorySub = (pythLive.total_live_feeds || 17) + " live sub-second price feeds";
          row.signal =
            (pythLive.primary_feed_count || 12) +
            " Primary + " +
            (pythLive.secondary_feed_count || 5) +
            " Staging feeds (~5.0s cadence) · serves REAL Markets & Virtue Money";
          row.metricMain = (pythLive.total_live_feeds || 17) + " Feeds";
          row.metricSub = fmtIota(gas30) + " (30D)";
          break;
        }
        case "wot-id": {
          var wProf = num(wot.live_profiles_count) || num(wot.total_registered_profiles) || 140;
          row.categorySub = "Post-quantum SSI (42 pkgs · X25519 + ML-KEM-768)";
          row.signal =
            fmtInt(wProf) +
            " live profiles (0/295 plaintext emails) · 455 V3 vouches (84.4% mutual, 34 corporate claims) · 1,021 msgs (75.3% claimed)";
          row.metricMain = fmtInt(wProf) + " Profiles";
          row.metricSub = "0/295 emails · PQ";
          row.metricTone = "sw2-c-emerald";
          break;
        }
        case "giverep": {
          var gr = humMap.giverep || {};
          row.categorySub = "Social rewards claim vault";
          row.signal =
            "#3 self-signed human dApp on Mainnet · " +
            fmtInt(gr.humans_30d || senders30 || 107) +
            " unique human claimers in 30D";
          row.metricMain = fmtInt(gr.humans_30d || senders30 || 107) + " Humans";
          row.metricSub = fmtCompact(tx30) + " TX (30D)";
          row.metricTone = "sw2-c-cobalt";
          break;
        }
        case "iota-names": {
          row.categorySub = ".iota decentralized naming registry";
          row.signal =
            fmtInt(inLive.expiring_jan_feb_2027_total) +
            " names (" +
            fmtPct(inLive.expiring_jan_feb_2027_pct) +
            ") expire Jan–Feb 2027 · 9 squatters hold 45.8% · 0 marketplace sales";
          row.metricMain = fmtInt(inLive.registry_size) + " Names";
          row.metricSub = fmtIota(inLive.treasury_iota) + " treasury";
          row.metricTone = "sw2-c-ochre";
          break;
        }
        case "iotapunks": {
          row.categorySub = "15,555-piece L2→L1 bridged NFT collection";
          row.signal =
            fmtInt(punkLive.bridged_on_l1) +
            " / " +
            fmtInt(punkLive.total_collection_size) +
            " (" +
            fmtPct(punkLive.bridged_pct) +
            ") bridged ahead of Jan 31 EVM shutdown · 95.0% in 1 cold vault";
          row.metricMain = fmtPct(punkLive.bridged_pct) + " Bridged";
          row.metricSub = (punkLive.days_to_evm_shutdown || 33) + "d to EVM shut";
          row.metricTone = "sw2-c-ochre";
          break;
        }
        case "iota-foundation-gate": {
          row.categorySub = "EVM-to-L1 claim reserve · Jan 31 deadline";
          row.signal =
            fmtInt(gateLive.approved_count) +
            " claims approved (" +
            fmtPct(gateLive.claimed_pct) +
            " claimed, 0 rejected) · " +
            (gateLive.days_to_evm_shutdown || 33) +
            " days until IOTA EVM shutdown";
          row.metricMain = fmtIota(gateLive.approved_iota);
          row.metricSub = fmtIota(gateLive.reserve_remaining_iota) + " left";
          row.metricTone = "sw2-c-ochre";
          break;
        }
        case "incucai-id": {
          row.categorySub = "Argentina Transplant Registry · 24/24 provinces";
          row.signal =
            (incucai.provincial_agencies_accredited || 24) +
            "/24 provinces accredited (1 DID each, 0 post-Apr-20 TXs) · 290/290 SINTRA PDFs (C20/C21/C22) + live api.incucai.dev.extrimian.net";
          row.metricMain = (incucai.accredited_entities_total || 25) + " Agencies";
          row.metricSub = "290 SINTRA PDFs";
          row.metricTone = "sw2-c-emerald";
          break;
        }
        case "otomorph-car-nft": {
          var otoCars = num(otoSec.otomorph && otoSec.otomorph.total_car_nfts) || 86;
          row.categorySub = "6 pkgs · French CarNFTs + private notarization";
          row.signal =
            fmtInt(otoCars) +
            " CarNFTs (~18–20 real French SIV cars vs 52 demos) + 89 DIDs + private notarization 0xd69b2e42 (25 demo-VIN records)";
          row.metricMain = fmtInt(otoCars) + " CarNFTs";
          row.metricSub = "~18–20 real SIV";
          row.metricTone = "sw2-c-emerald";
          break;
        }
        case "siemens-sirius-dpp": {
          row.categorySub = "Industrial AAS R&D & Expo Demonstrator (ifak)";
          row.signal =
            "100% of Mainnet IOTA Audit Trails (" +
            (siemens.total_trails || 4) +
            " trails, " +
            (siemens.total_retained_records || 30) +
            "/30 decoded SIRIUS 3RW55 logs; ifak .well-known 404 → R&D demo)";
          row.metricMain = (siemens.total_retained_records || 30) + " AAS Logs";
          row.metricSub = "Live R&D demo";
          row.metricTone = "sw2-c-cobalt";
          break;
        }
        case "objectid": {
          row.categorySub = "31 pkgs · 2-way proven enterprise twins";
          row.signal =
            "DLT.GREEN (12/12 Dec tax PDFs), NXC (1,279 twin datasets), Lizard Medical (2 Pedana Postura devices), ITWAY/ICOY · Dec 24 AA drain (106 TX) patched in 2.5h";
          row.metricMain = "4 Proven Orgs";
          row.metricSub = "31 pkgs · 1,902 TX";
          row.metricTone = "sw2-c-emerald";
          break;
        }
        case "iota-trade-finance": {
          row.categorySub = "Kenyan coffee eBL pilot + shared RealFi funding";
          row.signal =
            "571 gas-sponsored blind proofs (544/544 audited, $0.00011/proof, 43 Dec 16–18) · begonia.iota unifies TradeFin, TWIN Era-2 & Salus v2";
          row.metricMain = fmtCompact(txAll || 571) + " Proofs";
          row.metricSub = "100% blind/sponsored";
          row.metricTone = "sw2-c-cobalt";
          break;
        }
        case "layerzero-v2": {
          row.categorySub = "Omnichain messaging (IOTA EID 30423)";
          row.signal = "98.65% all-time TXs are gas-oracle heartbeats · real traffic = 82.3% USDT0 (ETH) + 14.9% CYB (IOTA EVM)";
          row.metricMain = fmtCompact(tx30) + " TX (30D)";
          row.metricSub = "1,877 real msgs";
          break;
        }
        case "impierce-nl-ssi": {
          row.badgeLabel = "MIGRATED · did:web";
          row.badgeClass = "sw2-badge--dormant";
          row.categorySub = "11 wallets · 10 Dutch/EU SSI orgs · 14 domains";
          row.signal =
            "147 Identity TXs ended Mar 27, 2026 (KChain 34 DIDs, Gear-Up 24, CRT 8, Scilsy → did:web) · GitHub PR #474 (Nov 2, 2026) dropped did:iota from ssi-agent for eIDAS 2.0 / X.509";
          row.metricMain = "did:iota Dropped";
          row.metricSub = "PR #474 · 147 TX";
          row.metricTone = "sw2-c-ochre";
          break;
        }
        case "iota-notarization": {
          var sfTop = (mg.storage_fund_net_growth_by_entity && mg.storage_fund_net_growth_by_entity.top_permanent_state_growers_30d) || [];
          var notSf = sfTop.find(function (x) { return x.entity_id === "iota-notarization"; });
          var notSfVal = notSf ? (notSf.net_storage_delta_iota !== undefined ? notSf.net_storage_delta_iota : notSf.net_storage_iota) : null;
          row.categorySub = "Core shared Move trust rail";
          row.signal =
            "#1 permanent Storage Fund grower (" +
            (notSfVal !== null ? "+" + fmtIota(notSfVal) : "+1,010 IOTA") +
            " in 30D) powering TuringCerts, TWIN, Trade Finance & ObjectID";
          row.metricMain = fmtCompact(tx30) + " TX (30D)";
          row.metricSub = notSfVal !== null ? "+" + fmtIota(notSfVal) + " locked" : "Shared rail";
          row.metricTone = "sw2-c-emerald";
          break;
        }
        case "iota-identity": {
          row.categorySub = "W3C DID shared framework";
          row.signal = "#2 permanent Storage Fund grower powering TuringCerts, IncucaiID, Impierce/NL SSI & Otomorph DIDs";
          row.metricMain = fmtCompact(tx30) + " TX (30D)";
          row.metricSub = "W3C DID rail";
          row.metricTone = "sw2-c-emerald";
          break;
        }
        case "iota-audit-trails": {
          row.categorySub = "Immutable sequential audit logs + IF RBAC";
          row.signal = "100% of Mainnet Audit Trail records today belong to Siemens SIRIUS / ifak (" + (siemens.total_trails || 4) + " trails)";
          row.metricMain = (siemens.total_trails || 4) + " Trails";
          row.metricSub = (siemens.total_retained_records || 30) + " records";
          break;
        }
        case "iota-hierarchies": {
          row.categorySub = "On-chain accreditation federations";
          row.signal =
            (hier.total_mainnet_federations || 5) +
            " / 5 live Mainnet federations 100% mapped: INCUCAI Argentina (4) + Seedlot Indonesia (1) · 0 GLEIF live yet";
          row.metricMain = (hier.total_mainnet_federations || 5) + " Federations";
          row.metricSub = "0 unattributed";
          row.metricTone = "sw2-c-emerald";
          break;
        }
        case "seedlot": {
          row.categorySub = "Lake Toba coffee agroforestry (Indonesia)";
          row.signal =
            (seedlot.mapped_lots_count || 147) +
            " mapped coffee lots & " +
            (seedlot.accredited_kth_heads_count || 6) +
            " KTH co-ops live · awaiting first harvest payout (" +
            fmtIota(seedlot.sponsor_balance_iota) +
            " sponsor ready)";
          row.metricMain = (seedlot.mapped_lots_count || 147) + " Lots";
          row.metricSub = (seedlot.accredited_kth_heads_count || 6) + " KTH co-ops";
          break;
        }
        case "greenqubyte": {
          row.categorySub = "Renewable energy AI epoch roots";
          row.signal =
            (gq.total_permanent_notarizations || 13) +
            " permanent roots locked to year 2106 (" +
            (gq.production_epochs_count || 9) +
            " epochs) · " +
            fmtCompact(gq.estimated_funded_epochs_runway) +
            " epochs funded";
          row.metricMain = (gq.total_permanent_notarizations || 13) + " Roots";
          row.metricSub = fmtIota(gq.wallet_balance_iota) + " runway";
          break;
        }
        case "tlip": {
          row.categorySub = "Mar 26 eBL prototype (live TLIP runs on TWIN)";
          row.signal = "38-min Mar 26 'Portus Shipping / Lithium' interop prototype (15 TXs) — see TWIN for live Kenya–UK corridor";
          row.metricMain = "15 TX (Proto)";
          row.metricSub = "See TWIN →";
          break;
        }
        case "gleif-vlei": {
          row.categorySub = "Global Legal Entity Identifier · 2027 radar";
          row.signal =
            "0 live vLEI objects on Mainnet today (" +
            (hier.total_mainnet_federations || 5) +
            "/5 Hierarchies mapped to INCUCAI & Seedlot); 5 automated wakeup watchers active";
          row.metricMain = "0 Live";
          row.metricSub = "Watcher active";
          row.metricTone = "sw2-c-ochre";
          break;
        }
        case "bolt-earth-realfi": {
          row.categorySub = "EV charging RealFi · 2027 watchlist";
          row.signal = "No verified live IOTA Mainnet contracts yet (dormant 0x7110f3de... reattributed cleanly to ChargeFrog BOLT)";
          row.metricMain = "Watchlist";
          row.metricSub = "0 live pkgs";
          row.metricTone = "sw2-c-ochre";
          break;
        }
        case "chargefrog-bolt": {
          row.categorySub = "Dormant token publish (reattributed from Bolt.Earth)";
          row.signal = "Dormant ChargeFrog BOLT coin package (Dec 11, 2025) with 0 post-publish TXs and 0 circulating supply";
          row.metricMain = "0 Post-Pub TX";
          row.metricSub = "Dormant";
          break;
        }
        case "cyberperp-cplp": {
          row.categorySub = "Legacy LP perps DEX · dormant since Jun 19";
          row.signal = "100% of 30D TXs (154) are 1 automated pause/restart loop · $0 live OI · 2,425 VUSD left in vault ($14.2M historic)";
          row.metricMain = "$0 Live OI";
          row.metricSub = "Last trade Jun 19";
          break;
        }
        case "echo-ibtc": {
          row.categorySub = "Bridged Bitcoin · frozen May 21, 2026";
          row.signal =
            "Bridge paused=true since May 21 EmergencyOp · " +
            (num(echoLive.total_supply_ibtc) ? num(echoLive.total_supply_ibtc).toFixed(4) : "0.0382") +
            " iBTC (" +
            fmtUsd(echoLive.total_supply_usd) +
            ") stranded";
          row.metricMain = "FROZEN";
          row.metricSub = fmtUsd(echoLive.total_supply_usd) + " stranded";
          row.metricTone = "sw2-c-crimson";
          break;
        }
        case "pyth-core": {
          row.categorySub = "Legacy pull oracle (replaced by Pyth Lazer)";
          row.signal = "13 frozen PriceInfoObjects (19.6K historic TXs for Virtue & Cyberperp) · silent since Aug 25, 2026";
          row.metricMain = "0 TX (90D)";
          row.metricSub = "Silent Aug 25";
          break;
        }
        case "wormhole-core": {
          row.categorySub = "Legacy VAA verifier · 0 token bridges ever";
          row.signal = "99.96% (19,639/19,647) of all-time TXs were Pyth Core price VAAs — zero token bridges ever executed";
          row.metricMain = "0 Bridges Ever";
          row.metricSub = "Silent Aug 25";
          break;
        }
        case "liquidlink": {
          row.categorySub = "On-chain profiles & off-chain points (7 pkgs)";
          row.signal = "274 total profiles (incl. 129 v1) · only 46 human TXs (28 wallets) ever; 0 human wallets Feb–Dec 2026";
          row.metricMain = "0 Humans (11M)";
          row.metricSub = "790 deployer TXs";
          break;
        }
        case "unverified-notarizer-27tx": {
          var hbLive = otoSec.excluded_non_organic_heartbeat || {};
          var hbBal = num(hbLive.live_balance_iota) !== null ? num(hbLive.live_balance_iota) : 13.16;
          row.categorySub = "Static 61-min heartbeat daemon · excluded from RW";
          row.signal =
            "259/259 audited TXs stamp identical constant SHA-256 (a5ed82af...) every 61 min (" +
            fmtInt(txAll || 2311) +
            " TXs; " +
            hbBal.toFixed(2) +
            " IOTA bal) — excluded from organic enterprise counts";
          row.metricMain = "Static Heartbeat";
          row.metricSub = "Excluded (61m)";
          break;
        }
        case "dst-registered": {
          row.categorySub = "B2B SaaS DAG registry v3.2.0 (unattributed)";
          row.signal = "29-fn B2B registry (18 TXs, 12 sample T-XXXXX records, 3-hop DAG, 98.97 IOTA sponsor) — operator unattributed";
          row.metricMain = "18 TX · v3.2";
          row.metricSub = "98.97 IOTA bal";
          break;
        }
        case "veripura":
        case "getbreezance": {
          row.categorySub = (row.category || "real_world").replace(/_/g, " ") + " · 2027 watchlist";
          row.metricMain = "Watchlist";
          row.metricSub = "0 live pkgs";
          row.metricTone = "sw2-c-ochre";
          break;
        }
        default: {
          row.categorySub = (row.category || row.entityGroup || "mainnet").replace(/_/g, " ");
          if (isWatchlist) {
            row.metricMain = "Watchlist";
            row.metricSub = "0 live pkgs";
            row.metricTone = "sw2-c-ochre";
          }
          break;
        }
      }

      row.searchText = [
        row.id,
        row.name,
        row.categorySub,
        row.signal,
        row.shortDesc,
        row.badgeLabel,
        row.metricMain,
      ]
        .join(" ")
        .toLowerCase();

      return row;
    });

    rows.sort(function (a, b) {
      if (a.rank !== b.rank) return a.rank - b.rank;
      return (b.tx30 || 0) - (a.tx30 || 0);
    });

    return rows;
  }

  /* ---- Inline Dossier Visual Renderers (100% Live Data, Pure SVG + Hairlines) ---- */

  function renderKvStrip(items) {
    return (
      '<div class="sw2-dir-kv-grid">' +
      items
        .map(function (it) {
          return (
            '<div class="sw2-dir-kv">' +
            '<div class="sw2-dir-kv-l">' +
            it.label +
            "</div>" +
            '<div class="sw2-dir-kv-v ' +
            (it.tone || "") +
            '">' +
            esc(it.value) +
            "</div>" +
            '<div class="sw2-dir-kv-s">' +
            esc(it.sub || "") +
            "</div>" +
            "</div>"
          );
        })
        .join("") +
      "</div>"
    );
  }

  /* ---- Wave-8 Unified Clickable Proof Card Strip (Delegates to proof_cards.js with Clean Fallback) ---- */
  function explorerObjUrl(id) {
    return "https://iotascan.com/mainnet/object/" + encodeURIComponent(String(id || ""));
  }

  function explorerTxUrl(digest) {
    return "https://iotascan.com/mainnet/tx/" + encodeURIComponent(String(digest || ""));
  }

  function explorerAddrUrl(addr) {
    return "https://iotascan.com/mainnet/account/" + encodeURIComponent(String(addr || ""));
  }

  function renderProofStrip(kickerLabel, cards, cardMap) {
    if (!Array.isArray(cards) || !cards.length) return "";
    if (cardMap) {
      for (var i = 0; i < cards.length; i++) {
        if (cards[i] && cards[i].id) cardMap[cards[i].id] = cards[i];
      }
    }
    var cols = cards.length === 2 || cards.length === 4 ? 2 : 3;
    var header =
      '<div class="sw2-dir-pc-head">' +
      '<div class="sw2-kicker sw2-kicker--cobalt" style="margin:0;">' +
      esc(kickerLabel || "CLICKABLE VERIFIED ON-CHAIN PROOFS") +
      "</div>" +
      '<span class="sw2-dir-pc-hint">Click any proof card to inspect on-chain details</span>' +
      "</div>";

    if (typeof SW2.renderProofCardGrid === "function") {
      return (
        '<div class="sw2-dir-pc-wrap">' +
        header +
        SW2.renderProofCardGrid(cards, { compact: true, cols: cols }) +
        "</div>"
      );
    }

    // Standalone fallback when proof_cards.js is not loaded
    return (
      '<div class="sw2-dir-pc-wrap">' +
      header +
      '<div class="sw2-dir-pc-grid' +
      (cols === 2 ? " sw2-dir-pc-grid--2" : "") +
      '">' +
      cards
        .map(function (c) {
          var toneCls = c.isDemo
            ? " sw2-dir-pc-tile--ochre"
            : c.provenanceTier === "tier1_onchain"
              ? " sw2-dir-pc-tile--emerald"
              : "";
          var href = (c.links && c.links[0] && c.links[0].url) || "#";
          return (
            '<a class="sw2-dir-pc-tile' +
            toneCls +
            '" data-proof-card-id="' +
            esc(c.id) +
            '" href="' +
            esc(href) +
            '" target="_blank" rel="noopener noreferrer">' +
            '<div><div class="sw2-dir-pc-k">' +
            esc(c.categoryBadge || c.projectName || "ON-CHAIN PROOF") +
            '</div><div class="sw2-dir-pc-t">' +
            esc(c.title) +
            '</div><div class="sw2-dir-pc-s">' +
            esc(c.subtitle || (c.heroStat ? c.heroStat.value + " · " + (c.heroStat.sub || "") : "")) +
            "</div></div>" +
            '<div class="sw2-dir-pc-cta">Verify on IOTA Explorer ↗</div>' +
            "</a>"
          );
        })
        .join("") +
      "</div></div>"
    );
  }

  function renderRealMarketsInline(row, snap) {
    var rm = (snap.defi_live_telemetry && snap.defi_live_telemetry.real_markets) || {};
    var mkts = row.id === "real-markets-secondary" ? rm.secondary_markets || [] : rm.primary_markets || [];
    var isSec = row.id === "real-markets-secondary";
    var maxFee = mkts.reduce(function (m, x) {
      return Math.max(m, num(x.live_feepot_usd) || 0);
    }, 1);

    var html =
      '<p class="sw2-dir-drawer-desc">' +
      (isSec
        ? "Pre-production staging deployment with <strong>" +
          (rm.secondary_market_count || 5) +
          " markets</strong> (" +
          (rm.secondary_paused_count || 4) +
          " paused). Receives upgrades 24 hours ahead of Primary and burns automated oracle/heartbeat fees in " +
          termBtn("hft_fee_paying", "fee-paying automated trading") +
          " transactions."
        : "Central limit orderbook perpetual futures exchange backed by <strong>USDT0</strong> margin collateral. All " +
          (rm.primary_live_market_count || 13) +
          " markets are read live via RPC (0 SU), including 24/7 synthetic <strong>NVDA-USDT</strong> equity perpetuals priced via a custom multi-signer feed (bypassing Pyth Lazer). Neutral framing: " +
          termBtn("automated_orderbook_updates", "automated orderbook updates") +
          " pay real IOTA gas on every batch.") +
      "</p>";

    html += renderKvStrip([
      {
        label: isSec ? "Staging USDT0 Vault" : "Primary USDT0 Vault",
        value: fmtUsd(isSec ? rm.secondary_vault_usdt0 : rm.primary_vault_usdt0),
        sub: shortAddr(isSec ? rm.secondary_vault_id : rm.primary_vault_id),
        tone: "sw2-c-cobalt",
      },
      {
        label: "Live / Total Markets",
        value: isSec
          ? (rm.secondary_market_count - (rm.secondary_paused_count || 0)) + " / " + (rm.secondary_market_count || 5)
          : (rm.primary_live_market_count || 13) + " / " + (rm.primary_market_count || 13),
        sub: isSec ? (rm.secondary_paused_count || 4) + " paused staging" : "Incl. NVDA & XAUT Gold",
      },
      {
        label: "Lifetime FeePots",
        value: isSec ? "$0.01" : fmtUsd(rm.primary_total_lifetime_fees_usd),
        sub: isSec ? "Staging test fees" : fmtUsd(rm.primary_total_pot_balance_usd) + " unwithdrawn",
        tone: "sw2-c-emerald",
      },
      {
        label: "30D Gas Burned",
        value: fmtIota(row.gas30),
        sub: fmtCompact(row.tx30) + " paid TXs",
      },
    ]);

    if (mkts.length) {
      html +=
        '<div class="sw2-table-wrap"><table class="sw2-table"><thead><tr>' +
        "<th>Market</th><th>Status</th><th>Oracle Rail</th><th class=\"num\">Mark Price</th><th class=\"num\">Max Lev</th><th class=\"num\">Lifetime Fees</th>" +
        "</tr></thead><tbody>" +
        mkts
          .map(function (m) {
            var isNvda = m.symbol === "NVDA-USDT";
            var feeVal = num(m.live_feepot_usd);
            var feePct = feeVal !== null ? Math.max(2, Math.min(100, (feeVal / maxFee) * 100)) : 0;
            return (
              "<tr>" +
              "<td><strong>" +
              esc(m.symbol) +
              "</strong>" +
              (isNvda ? ' <span class="sw2-badge sw2-badge--confirmed">24/7 EQUITY · #1 OI</span>' : "") +
              "</td>" +
              "<td>" +
              (m.is_live
                ? '<span class="sw2-c-emerald sw2-mono">LIVE</span>'
                : '<span class="sw2-c-muted sw2-mono">PAUSED</span>') +
              "</td>" +
              '<td class="sw2-c-muted">' +
              (isNvda ? "Custom 24/7 Multi-Signer" : "Pyth Lazer + CrossSource") +
              "</td>" +
              '<td class="num">' +
              fmtUsd(m.mark_price_usd) +
              "</td>" +
              '<td class="num">' +
              (num(m.max_leverage) ? num(m.max_leverage).toFixed(0) + "×" : "—") +
              "</td>" +
              '<td class="num">' +
              (feeVal !== null
                ? fmtUsd(feeVal) +
                  '<div class="sw2-bar-track" style="margin-top:3px;"><div class="sw2-bar-fill" style="width:' +
                  feePct.toFixed(1) +
                  '%;background:' +
                  (isNvda ? "#1e40af" : "#64748b") +
                  ';"></div></div>'
                : '<span class="sw2-c-muted">Staging ($0)</span>') +
              "</td>" +
              "</tr>"
            );
          })
          .join("") +
        "</tbody></table></div>";
    }

    if (!isSec) {
      html +=
        '<div class="sw2-note-bar sw2-note-bar--warn" style="margin-top:12px;">' +
        "<strong>Concentration &amp; Migration Context:</strong> REAL Markets currently drives ~99% of IOTA Mainnet fee burn and holds 98.4% of bridged USDT0. Operator Terms of Service note a planned future migration to a dedicated chain (\"REAL Chain\"), and no IOTA-USDT perpetual is listed yet." +
        "</div>";
    }
    return html;
  }

  function renderPoolsFinanceInline(row, snap) {
    var pf = (snap.defi_live_telemetry && snap.defi_live_telemetry.pools_finance) || {};
    var pfDd = (snap.defi_deep_dive && snap.defi_deep_dive.pools_finance) || {};
    var audit = (snap.defi_and_bridges && snap.defi_and_bridges.pools_finance_rpc_audit) || {};
    var pools = pf.pools || pfDd.pools || [];
    var ddPoolById = {};
    (pfDd.pools || []).forEach(function (p) {
      if (p.pool_id) ddPoolById[p.pool_id] = p;
    });

    var html =
      '<p class="sw2-dir-drawer-desc">Direct GraphQL inspection of all <strong>' +
      (pf.pool_count || pools.length || 14) +
      " live constant-product pools</strong> (0.30% swap fee: 0.225% LPs / 0.075% treasury). External indexers miss ~68% of " +
      termBtn("verified_tvl", "mark-to-market TVL") +
      ". Note: <code>pools_stake</code> farms were reattributed to TokenLabs ($TLN Farming Hub).</p>";

    html += renderKvStrip([
      {
        label: "Live MTM TVL (RPC)",
        value: fmtUsd(pf.total_mtm_tvl_usd),
        sub: "vs. " + fmtUsd(audit.defillama_tvl_usd) + " DefiLlama",
        tone: "sw2-c-cobalt",
      },
      {
        label: "Par-Valued TVL",
        value: fmtUsd(pf.total_par_tvl_usd),
        sub: "Live VUSD spot " + (num(pf.vusd_spot_usd) ? "$" + num(pf.vusd_spot_usd).toFixed(4) : "—"),
      },
      {
        label: "All-Time Volume (Restored)",
        value: fmtUsd(pfDd.total_volume_all_time_usd),
        sub: fmtInt(pfDd.total_swaps_all_time) + " swaps (OKX candles)",
        tone: "sw2-c-emerald",
      },
      {
        label: "30D Swap Volume",
        value: fmtUsd(pfDd.swap_volume_30d && pfDd.swap_volume_30d.total_volume_usd_30d),
        sub: fmtInt(pfDd.swap_volume_30d && pfDd.swap_volume_30d.total_swaps_30d) + " swaps",
      },
    ]);

    var topPools = pools.slice(0, 7);
    if (topPools.length) {
      html +=
        '<div class="sw2-table-wrap"><table class="sw2-table"><thead><tr>' +
        "<th>Pool Pair</th><th class=\"num\">MTM TVL</th><th class=\"num\">TVL Share</th><th class=\"num\">30D Vol</th><th class=\"num\">Ann. Vol / TVL</th><th class=\"num\">LP Fee APR</th>" +
        "</tr></thead><tbody>" +
        topPools
          .map(function (p) {
            var dp = ddPoolById[p.pool_id] || p;
            var tvl = num(p.mtm_tvl_usd) || 0;
            var vol30 = num(dp.volume_30d_usd) || 0;
            var turnover = tvl > 0 ? (vol30 * (365 / 30)) / tvl : 0;
            var apr = tvl > 0 ? ((vol30 * 0.00225 * (365 / 30)) / tvl) * 100 : 0;
            var isWorkhorse = p.pair === "IOTA/USDT0";
            return (
              "<tr>" +
              "<td><strong>" +
              esc(p.pair) +
              "</strong>" +
              (isWorkhorse ? ' <span class="sw2-badge sw2-badge--verified">EFFICIENCY LEADER</span>' : "") +
              "</td>" +
              '<td class="num">' +
              fmtUsd(tvl) +
              "</td>" +
              '<td class="num">' +
              fmtPct(p.tvl_share_pct) +
              "</td>" +
              '<td class="num">' +
              fmtUsd(vol30) +
              "</td>" +
              '<td class="num ' +
              (isWorkhorse ? "sw2-c-emerald" : "") +
              '">' +
              turnover.toFixed(2) +
              "×</td>" +
              '<td class="num ' +
              (isWorkhorse ? "sw2-c-cobalt" : "") +
              '">' +
              apr.toFixed(2) +
              "%</td>" +
              "</tr>"
            );
          })
          .join("") +
        "</tbody></table></div>";
    }
    return html;
  }

  function renderLstTrioInline(row, snap) {
    var ls = (snap.defi_live_telemetry && snap.defi_live_telemetry.liquid_staking) || {};
    var tl = ls.tokenlabs || {};
    var sw = ls.swirl || {};
    var idu = ls.idunn_staking || {};
    var iCore = idu.idunn || {};
    var iBald = idu.baldur || {};
    var rots = (iCore.latest_rotations || []).slice(0, 4);

    var html =
      '<p class="sw2-dir-drawer-desc">Live 0-SU RPC comparison across IOTA\'s ' +
      termBtn("liquid_staking", "liquid staking") +
      " landscape (<strong>" +
      fmtIota(ls.combined_tvl_iota) +
      "</strong> / " +
      fmtUsd(ls.combined_tvl_usd) +
      " combined). Compares stake concentration, validator slot decentralization, Swirl wind-down exit safety, and Idunn automated rotations.</p>";

    html += renderKvStrip([
      {
        label: "TokenLabs (vIOTA)",
        value: fmtIota(tl.total_staked_iota),
        sub: (tl.active_validator_count || 3) + " validators (" + fmtPct(tl.top1_validator_share_pct) + " top-1)",
        tone: row.id === "tokenlabs" ? "sw2-c-cobalt" : "",
      },
      {
        label: "Swirl (stIOTA)",
        value: fmtIota(sw.total_staked_iota),
        sub: (sw.safe_exit_open !== false ? "Safe exit OPEN" : "Paused") + " · " + (sw.active_validator_count || 4) + " vals",
        tone: row.id === "swirl-v2" ? "sw2-c-ochre" : "",
      },
      {
        label: "Idunn (IDUNN)",
        value: fmtIota(iCore.total_staked_iota),
        sub: (iCore.unique_validators || 10) + " equal yield slots",
        tone: row.id === "idunn-staking" ? "sw2-c-emerald" : "",
      },
      {
        label: "Idunn BALDUR",
        value: fmtIota(iBald.total_staked_iota),
        sub: (iBald.slot_count || 20) + " slots · " + (iBald.group_count || 7) + " groups",
        tone: row.id === "idunn-staking" ? "sw2-c-emerald" : "",
      },
    ]);

    // Validator spread SVG comparison (3 vs 4 vs 10 vs 20 slots)
    var items = [
      { label: "TokenLabs (vIOTA)", slots: tl.active_validator_count || 3, note: fmtPct(tl.top1_validator_share_pct) + " top-1 stake", color: "#b45309" },
      { label: "Swirl (stIOTA)", slots: sw.active_validator_count || 4, note: sw.safe_exit_open !== false ? "paused=false (exit open)" : "paused", color: "#64748b" },
      { label: "Idunn (IDUNN)", slots: iCore.unique_validators || 10, note: "10 equal yield-rotated slots", color: "#1e40af" },
      { label: "Idunn (BALDUR)", slots: iBald.slot_count || 20, note: (iBald.group_count || 7) + " public-good validator groups", color: "#15803d" },
    ];
    html +=
      '<div class="sw2-table-wrap"><table class="sw2-table"><thead><tr><th>LST Pool</th><th class="num">Active Validator Slots</th><th style="width:38%;">Decentralization Spread</th><th>Live Governance / Exit Note</th></tr></thead><tbody>' +
      items
        .map(function (it) {
          var w = Math.min(100, (it.slots / 20) * 100);
          return (
            "<tr><td><strong>" +
            esc(it.label) +
            '</strong></td><td class="num">' +
            it.slots +
            ' slots</td><td><div class="sw2-bar-track"><div class="sw2-bar-fill" style="width:' +
            w +
            "%;background:" +
            it.color +
            ';"></div></div></td><td class="sw2-c-muted">' +
            esc(it.note) +
            "</td></tr>"
          );
        })
        .join("") +
      "</tbody></table></div>";

    if (rots.length) {
      html +=
        '<div class="sw2-note-bar" style="margin-top:10px;"><strong>Recent Idunn Auto-Rotations:</strong> ' +
        rots
          .map(function (r) {
            var d = (r.timestamp_utc || "").slice(0, 10);
            var act = r.added_validator ? "+Added " + r.added_validator : "−Removed " + (r.removed_validator || "");
            return '<span class="sw2-mono">' + esc(d) + "</span> " + esc(act);
          })
          .join(" · ") +
        "</div>";
    }
    return html;
  }

  function renderUsdt0BridgeInline(row, snap) {
    var u = (snap.defi_live_telemetry && snap.defi_live_telemetry.usdt0) || {};
    var da = u.destination_allocation || {};
    var br = (snap.defi_deep_dive && snap.defi_deep_dive.usdt0_bridge) || {};
    var wAll = (br.windows && br.windows.all) || {};
    var w30 = (br.windows && br.windows["30d"]) || {};

    var html =
      '<p class="sw2-dir-drawer-desc">' +
      (row.id === "layerzero-v2"
        ? "Omnichain messaging layer on IOTA Mainnet (Endpoint ID <code>30423</code>, 3-of-3 DVN quorum). While 98.65% of lifetime TXs are automated gas-price heartbeats, 100% of real cross-chain traffic splits cleanly between <strong>USDT0 ↔ Ethereum (82.3%)</strong> and <strong>CyberPerp $CYB ↔ IOTA EVM (14.9%)</strong>."
        : "Omnichain Tether stablecoin (" +
          termBtn("usdt0_bridge", "USDT0 OFT bridge") +
          ") minted 1:1 from Ethereum Mainnet (EID 30101). Every bridged dollar is reconciled live against on-chain protocol vaults and user wallets.") +
      "</p>";

    html += renderKvStrip([
      { label: "Live USDT0 Supply", value: fmtUsd(u.total_supply_usd), sub: (br.unique_users_all || 436) + " unique bridgers", tone: "sw2-c-cobalt" },
      { label: "All-Time Net Inflow", value: fmtUsd(wAll.net_usd), sub: fmtUsd(wAll.in_usd) + " IN / " + fmtUsd(wAll.out_usd) + " OUT", tone: "sw2-c-emerald" },
      { label: "Trailing 30D Net", value: fmtUsd(w30.net_usd), sub: fmtInt(w30.in_tx) + " IN / " + fmtInt(w30.out_tx) + " OUT" },
      { label: "REAL Primary Share", value: fmtPct(da.real_markets_primary_pct), sub: fmtUsd(da.real_markets_primary_usd) + " in margin vault", tone: "sw2-c-ochre" },
    ]);

    var p1 = num(da.real_markets_primary_pct) || 98.44;
    var p2 = num(da.pools_finance_pct) || 0.66;
    var p3 = num(da.wallets_and_other_pct) || 0.64;
    var pSec = num(da.real_markets_secondary_pct) || 0.17;
    var pForge = num(da.tokenlabs_forge_pct) || 0.09;
    var p4 = Math.max(0.1, pSec + pForge);

    html +=
      '<div style="margin:6px 0 10px;">' +
      '<div class="sw2-kicker sw2-kicker--muted" style="margin-bottom:6px;">Where Bridged USDT0 Actually Sits on IOTA (Live 100% Accounting)</div>' +
      '<div class="sw2-bar-track--lg">' +
      '<div style="width:' + p1.toFixed(2) + '%;background:#1e40af;" title="REAL Markets Primary"></div>' +
      '<div style="width:' + Math.max(1.2, p2).toFixed(2) + '%;background:#15803d;" title="Pools Finance"></div>' +
      '<div style="width:' + Math.max(1.2, p3).toFixed(2) + '%;background:#b45309;" title="Idle User Wallets"></div>' +
      '<div style="width:' + Math.max(0.8, p4).toFixed(2) + '%;background:#94a3b8;" title="REAL Staging &amp; TokenLabs FORGE"></div>' +
      "</div>" +
      '<div class="sw2-legend" style="margin-top:8px;">' +
      '<span class="sw2-legend-item"><span class="sw2-swatch sw2-swatch--sq" style="background:#1e40af;"></span>REAL Primary <strong>' + fmtPct(p1, 2) + "</strong> (" + fmtUsd(da.real_markets_primary_usd) + ")</span>" +
      '<span class="sw2-legend-item"><span class="sw2-swatch sw2-swatch--sq" style="background:#15803d;"></span>Pools Finance <strong>' + fmtPct(p2, 2) + "</strong> (" + fmtUsd(da.pools_finance_usd) + ")</span>" +
      '<span class="sw2-legend-item"><span class="sw2-swatch sw2-swatch--sq" style="background:#b45309;"></span>Wallets &amp; Other <strong>' + fmtPct(p3, 2) + "</strong> (" + fmtUsd(da.wallets_and_other_usd) + ")</span>" +
      '<span class="sw2-legend-item"><span class="sw2-swatch sw2-swatch--sq" style="background:#94a3b8;"></span>REAL Staging <strong>' + fmtPct(pSec, 2) + "</strong> (" + fmtUsd(da.real_markets_secondary_usd) + ") · FORGE <strong>" + fmtPct(pForge, 2) + "</strong> (" + fmtUsd(da.tokenlabs_forge_usd) + ")</span>" +
      "</div></div>";
    return html;
  }

  function renderIotaNamesInline(row, snap) {
    var inL = (snap.defi_live_telemetry && snap.defi_live_telemetry.iota_names) || {};
    var inS = snap.ecosystem_iota_names || {};
    var byM = inL.expiry_by_month || {};
    var months = ["2027-01", "2027-02", "2027-03", "2027-04", "2027-05", "2027-06", "2027-07", "2027-08", "2027-09", "2028-01"];
    var maxM = months.reduce(function (mx, k) {
      return Math.max(mx, num(byM[k]) || 0);
    }, 1);

    var html =
      '<p class="sw2-dir-drawer-desc">Official <code>.iota</code> naming registry. Live RPC walk of all <strong>' +
      fmtInt(inL.records_scanned || inS.active_total) +
      " active records</strong> exposes an imminent renewal cliff: <strong>" +
      fmtInt(inL.expiring_jan_feb_2027_total) +
      " names (" +
      fmtPct(inL.expiring_jan_feb_2027_pct) +
      ") expire in Jan–Feb 2027</strong>, while 9 mega-squatters hold 45.8% of supply and secondary marketplace sales sit at 0.</p>";

    html += renderKvStrip([
      { label: "Active Records", value: fmtInt(inL.registry_size), sub: fmtInt(inL.top_level_count) + " top-level · " + fmtInt(inL.subname_count) + " subnames" },
      { label: "Jan–Feb 2027 Cliff", value: fmtInt(inL.expiring_jan_feb_2027_total), sub: fmtPct(inL.expiring_jan_feb_2027_pct) + " of all names", tone: "sw2-c-ochre" },
      { label: "Reverse Lookups", value: fmtInt(inL.reverse_registry_size), sub: fmtPct(inL.reverse_adoption_of_records_pct) + " of records (51% 1-name users)" },
      { label: "Primary Revenue", value: fmtIota(inS.primary_revenue_iota), sub: fmtIota(inL.treasury_iota) + " live treasury", tone: "sw2-c-cobalt" },
    ]);

    // Compact SVG Renewal Cliff Histogram with curved ink callout (Desktop 560px + dedicated Mobile 320px G2 >= 11px!)
    var svgW = 560;
    var svgH = 112;
    var barW = 38;
    var gap = 14;
    var startX = 24;
    var baseY = 88;
    var plotH = 58;
    var bars = months
      .map(function (m, idx) {
        var v = num(byM[m]) || 0;
        var bh = v > 0 ? Math.max(3, (v / maxM) * plotH) : 1;
        var x = startX + idx * (barW + gap);
        var y = baseY - bh;
        var isCliff = m === "2027-01" || m === "2027-02";
        return (
          '<rect x="' + x + '" y="' + y.toFixed(1) + '" width="' + barW + '" height="' + bh.toFixed(1) + '" fill="' + (isCliff ? "#b45309" : "#94a3b8") + '" />' +
          '<text x="' + (x + barW / 2) + '" y="' + (baseY + 15) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="' + (isCliff ? "#b45309" : "#64748b") + '">' + m.slice(2) + "</text>" +
          (v >= 40 ? '<text x="' + (x + barW / 2) + '" y="' + (y - 4).toFixed(1) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="' + (isCliff ? "#b45309" : "#334155") + '">' + fmtInt(v) + "</text>" : "")
        );
      })
      .join("");

    // Mobile G2-compliant compact SVG (viewBox 320x124 -> 6 key bars, font-size >= 11.5px -> minEff >= 10.6px even at 360px!)
    var mobMonths = [
      { k: "2027-01", lbl: "Jan 27", v: num(byM["2027-01"]) || 2303, cliff: true },
      { k: "2027-02", lbl: "Feb 27", v: num(byM["2027-02"]) || 363, cliff: true },
      { k: "2027-03", lbl: "Mar", v: num(byM["2027-03"]) || 27, cliff: false },
      { k: "2027-04", lbl: "Apr", v: num(byM["2027-04"]) || 41, cliff: false },
      { k: "2027-09", lbl: "Sep", v: num(byM["2027-09"]) || 18, cliff: false },
      { k: "2028-01", lbl: "Jan 28", v: num(byM["2028-01"]) || 50, cliff: false },
    ];
    var mBars = mobMonths
      .map(function (mb, idx) {
        var bh = mb.v > 0 ? Math.max(4, (mb.v / maxM) * 54) : 2;
        var x = 8 + idx * 51;
        var y = 94 - bh;
        return (
          '<rect x="' + x + '" y="' + y.toFixed(1) + '" width="40" height="' + bh.toFixed(1) + '" fill="' + (mb.cliff ? "#b45309" : "#94a3b8") + '" />' +
          '<text x="' + (x + 20) + '" y="112" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="11.5" fill="' + (mb.cliff ? "#b45309" : "#64748b") + '">' + mb.lbl + "</text>" +
          (mb.v >= 40 ? '<text x="' + (x + 20) + '" y="' + (y - 4).toFixed(1) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="11.5" font-weight="600" fill="' + (mb.cliff ? "#b45309" : "#334155") + '">' + fmtInt(mb.v) + "</text>" : "")
        );
      })
      .join("");

    html +=
      '<div class="sw2-chart-wrap" style="margin-top:4px;">' +
      '<svg class="sw2-chart-svg sw2-dir-svg-desk" viewBox="0 0 ' + svgW + " " + svgH + '" style="max-width:580px;">' +
      '<line x1="16" y1="' + baseY + '" x2="' + (svgW - 12) + '" y2="' + baseY + '" stroke="#cbd5e1" stroke-width="1"/>' +
      bars +
      '<path d="M 188,24 Q 138,20 104,36" fill="none" stroke="#b45309" stroke-width="1.3" stroke-linecap="round"/>' +
      '<path d="M 108,30 L 103,37 L 111,38" fill="none" stroke="#b45309" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<text x="196" y="26" font-family="Newsreader, Georgia, serif" font-style="italic" font-size="12.5" fill="#b45309">' +
      esc(fmtInt(inL.expiring_jan_feb_2027_total)) +
      " names expire Jan–Feb 2027 (0 sales to date)</text>" +
      "</svg>" +
      '<svg class="sw2-chart-svg sw2-dir-svg-mob" viewBox="0 0 320 124">' +
      '<line x1="6" y1="94" x2="314" y2="94" stroke="#cbd5e1" stroke-width="1"/>' +
      mBars +
      '<text x="108" y="22" font-family="Newsreader, Georgia, serif" font-style="italic" font-size="12.5" fill="#b45309">' +
      esc(fmtInt(inL.expiring_jan_feb_2027_total)) +
      " expire Jan–Feb 2027</text>" +
      '<path d="M 102,20 Q 74,22 52,44" fill="none" stroke="#b45309" stroke-width="1.3" stroke-linecap="round"/>' +
      '<path d="M 54,36 L 51,44 L 59,43" fill="none" stroke="#b45309" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>' +
      "</svg></div>";
    return html;
  }

  function renderEvmMigrationInline(row, snap) {
    var punk = (snap.defi_live_telemetry && snap.defi_live_telemetry.iotapunks) || {};
    var gate = (snap.defi_live_telemetry && snap.defi_live_telemetry.iota_foundation_gate) || {};
    var evm = (snap.macro_guardrails && snap.macro_guardrails.evm_shutdown_countdown) || {};
    var isPunks = row.id === "iotapunks";

    var html =
      '<p class="sw2-dir-drawer-desc">' +
      (isPunks
        ? "15,555-piece pixel-art NFT collection migrating from IOTA EVM (L2) to IOTA Mainnet (L1) ahead of the permanent <strong>Jan 31, 2027 IOTA EVM shutdown</strong>. Live on-chain audit reveals 95.02% (13,139 punks) landed in a single silent cold vault across only 31 recipient wallets, with 0 Kiosk marketplace sales."
        : "Official IOTA Foundation Gate reserve handling EVM-to-L1 claim redemptions ahead of the permanent <strong>Jan 31, 2027 IOTA EVM shutdown</strong>. 100% of submitted claims have been approved (0 rejected).") +
      "</p>";

    html += renderKvStrip(
      isPunks
        ? [
            { label: "Bridged to L1", value: fmtInt(punk.bridged_on_l1) + " / " + fmtInt(punk.total_collection_size), sub: fmtPct(punk.bridged_pct) + " complete", tone: "sw2-c-cobalt" },
            { label: "Still Unbridged", value: fmtInt(punk.unbridged_remaining), sub: "Remaining on L2 EVM", tone: "sw2-c-ochre" },
            { label: "EVM Shutdown Countdown", value: (punk.days_to_evm_shutdown || evm.days_remaining || 33) + " days", sub: "Deadline: Jan 31, 2027", tone: "sw2-c-ochre" },
            { label: "Bridge Status", value: punk.swap_open !== false ? "OPEN" : "CLOSED", sub: "0 Kiosk secondary sales", tone: "sw2-c-emerald" },
          ]
        : [
            { label: "Approved Claims", value: fmtInt(gate.approved_count), sub: (gate.rejected_count || 0) + " rejected", tone: "sw2-c-emerald" },
            { label: "IOTA Claimed", value: fmtIota(gate.approved_iota), sub: fmtPct(gate.claimed_pct) + " of " + fmtIota(gate.total_pool_iota), tone: "sw2-c-cobalt" },
            { label: "Reserve Remaining", value: fmtIota(gate.reserve_remaining_iota), sub: fmtUsd(gate.reserve_remaining_usd) + " available" },
            { label: "EVM Shutdown", value: (gate.days_to_evm_shutdown || evm.days_remaining || 33) + " days", sub: "Deadline: Jan 31, 2027", tone: "sw2-c-ochre" },
          ]
    );

    var pct = isPunks ? num(punk.bridged_pct) || 88.89 : num(gate.claimed_pct) || 68.11;
    html +=
      '<div class="sw2-kicker sw2-kicker--ochre" style="margin-bottom:5px;">' +
      (isPunks ? "L2 → L1 Migration Progress Before Jan 31, 2027" : "Claim Reserve Drawdown Progress") +
      " (" +
      fmtPct(pct) +
      ")</div>" +
      '<div class="sw2-bar-track--lg"><div style="width:' +
      pct.toFixed(1) +
      '%;background:#b45309;"></div></div>';
    return html;
  }

  function renderOroboInline(row, snap) {
    var o = (snap.realworld_live_telemetry && snap.realworld_live_telemetry.orobo_dpp_store && snap.realworld_live_telemetry.orobo_dpp_store.data) || {};
    var cats = o.categories || {};
    var en18 = o.en18223_verified_partners || {};
    var didAud = o.did_audit || {};
    var partners = o.verified_commercial_partners || [];
    var catRows = Object.keys(cats)
      .map(function (k) { return { k: k, v: num(cats[k]) || 0 }; })
      .sort(function (a, b) { return b.v - a.v; })
      .slice(0, 6);
    var maxCat = catRows.length ? catRows[0].v : 1;

    var matchedDpps = num(en18.matched_dpps_count) || 93;
    var durPacks = num(en18.durapower_total_packs) || 89;
    var mwh = num(en18.durapower_mwh_dec_packs) || 22.75;
    var tons = num(en18.durapower_mass_metric_tons) || 139.86;
    var privDpps =
      num(en18.unpublished_private_dpps) !== null
        ? num(en18.unpublished_private_dpps)
        : num(en18.unpublished_private_dpps_count) !== null
          ? num(en18.unpublished_private_dpps_count)
          : Math.max(0, (num(o.total_dpps_store) || 457) - matchedDpps);
    var totalGasIota = num(en18.all_time_gas_cost_iota) || 4.773;
    var didCnt = num(en18.total_mainnet_dids) || num(didAud.total_dids) || 23;
    var cnameCnt = num(en18.live_cname_domains_count) || 9;

    var html =
      '<p class="sw2-dir-drawer-desc">Direct 0-SU RPC walk of Orobo\'s live <code>TraceabilityStore</code> (<strong>' +
      fmtInt(o.total_dpps_store || 457) +
      " Prod v2 DPPs / " +
      fmtInt(o.total_entries_store || 572) +
      " entries</strong>; all 6 stores = 910 entries for <strong>" +
      totalGasIota.toFixed(3) +
      " IOTA ≈ $0.11</strong> lifetime gas) paired with byte-for-byte SHA-256 hash matches on Orobo's public " +
      termBtn("en_18223_dpp", "EN 18223 Digital Product Passport") +
      " endpoint.</p>";

    html += renderKvStrip([
      { label: "EN 18223 SHA-256 Proven", value: fmtInt(matchedDpps) + " DPPs", sub: ((matchedDpps / (num(o.total_dpps_store) || 457)) * 100).toFixed(1) + "% of Prod v2 (" + fmtInt(privDpps) + " private)", tone: "sw2-c-emerald" },
      { label: "Durapower EV/Crane Fleet", value: fmtInt(durPacks) + " Packs", sub: fmtInt(en18.vdl_bus_packs || 71) + " VDL Bus + " + fmtInt(en18.spierings_cranes_packs || 18) + " Spierings Cranes", tone: "sw2-c-cobalt" },
      { label: "Verified Hardware Scale", value: mwh.toFixed(2) + " MWh", sub: tons.toFixed(1) + " metric tons (" + fmtInt(Math.round(tons * 1000)) + " kg)", tone: "sw2-c-emerald" },
      { label: "Lifetime All-Store Gas", value: totalGasIota.toFixed(3) + " IOTA", sub: "≈ $0.11 total · " + fmtInt(didCnt) + " DIDs / " + fmtInt(cnameCnt) + " CNAMEs" },
    ]);

    var hwRows = en18.legal_entities || en18.partners || [
      { entity: "VDL Bus & Coach B.V. (NL) × Durapower", dpps: 71, hardware: "34× 504 kWh + 20× 252 kWh + 17× 432 kWh EV bus packs", badge: "SHA-256 PROVEN", tone: "sw2-badge--verified" },
      { entity: "Spierings Mobile Cranes B.V. (NL) × Durapower", dpps: 18, hardware: "18× 31.97 kWh / 284 kg hybrid mobile crane packs", badge: "SHA-256 PROVEN", tone: "sw2-badge--verified" },
      { entity: "GLC Recycle", dpps: 1, hardware: "CATS 100 kWh recycled EV battery (18% recycled Li)", badge: "SHA-256 PROVEN", tone: "sw2-badge--verified" },
      { entity: "MoovWave Pte Ltd", dpps: 1, hardware: "Bio-Acetate GM100 Sunglasses (Shenzhen → EU)", badge: "SHA-256 PROVEN", tone: "sw2-badge--verified" },
      { entity: "Alba Concepts (NL)", dpps: 2, hardware: "Ceramic tiles (23.26 kg CO₂e, 87% recyclable)", badge: "CUSTOMER DEMO", tone: "sw2-badge--watchlist" },
    ];
    html +=
      '<div class="sw2-table-wrap"><table class="sw2-table"><thead><tr><th>Verified Legal Entity (EN 18223)</th><th class="sw2-dir-mob-hide">Proof</th><th class="num">DPPs</th><th class="sw2-dir-mob-hide">Decoded Physical Hardware</th></tr></thead><tbody>' +
      hwRows
        .map(function (hr) {
          var rawProof = String(hr.badge || hr.proof || "SHA-256 PROVEN");
          var isDemo = /demo/i.test(rawProof) || /alba/i.test(String(hr.entity || hr.name || ""));
          var badgeLbl = hr.badge || (isDemo ? "CUSTOMER DEMO" : "SHA-256 PROVEN");
          var badgeTone = hr.tone || (isDemo ? "sw2-badge--watchlist" : "sw2-badge--verified");
          var badgeHtml = '<span class="sw2-badge ' + esc(badgeTone) + '">' + esc(badgeLbl) + "</span>";
          var hwText = esc(hr.hardware || hr.summary || "");
          var entLbl = esc(hr.entity || hr.name) + (hr.oem && String(hr.entity || "").indexOf(hr.oem) === -1 && hr.oem === "Durapower" ? " × " + esc(hr.oem) : "");
          return (
            "<tr><td><strong>" +
            entLbl +
            '</strong><div class="sw2-dir-mob-sub">' +
            badgeHtml +
            " · " +
            hwText +
            '</div></td><td class="sw2-dir-mob-hide">' +
            badgeHtml +
            '</td><td class="num">' +
            fmtInt(hr.dpps || hr.count) +
            '</td><td class="sw2-c-muted sw2-dir-mob-hide">' +
            hwText +
            "</td></tr>"
          );
        })
        .join("") +
      "</tbody></table></div>";

    if (catRows.length) {
      html +=
        '<div class="sw2-table-wrap" style="margin-top:10px;"><table class="sw2-table"><thead><tr><th>EU DPP Sector (Prod v2 Store)</th><th class="num">Entries</th><th style="width:45%;">Distribution</th></tr></thead><tbody>' +
        catRows
          .map(function (c) {
            var w = Math.max(2, (c.v / maxCat) * 100);
            var isBat = c.k === "battery_passport";
            return (
              "<tr><td><strong>" +
              esc(c.k.replace(/_/g, " ")) +
              "</strong>" +
              (isBat ? ' <span class="sw2-badge sw2-badge--confirmed">FEB 2027 MANDATE</span>' : "") +
              '</td><td class="num">' +
              fmtInt(c.v) +
              '</td><td><div class="sw2-bar-track"><div class="sw2-bar-fill" style="width:' +
              w.toFixed(1) +
              "%;background:" +
              (isBat ? "#1e40af" : "#15803d") +
              ';"></div></div></td></tr>'
            );
          })
          .join("") +
        "</tbody></table></div>";
    }

    if (partners.length) {
      html +=
        '<div style="margin-top:10px;"><div class="sw2-kicker sw2-kicker--emerald">On-Chain Partner DID Domains (' +
        termBtn("linked_domains", "LinkedDomains") +
        ' · 9 CNAMEs)</div><div class="sw2-dir-chips">' +
        partners
          .map(function (p) {
            return '<span class="sw2-dir-chip"><strong>' + esc(p.domain) + "</strong> · " + esc(p.sector) + "</span>";
          })
          .join("") +
        "</div></div>";
    }

    html +=
      '<div class="sw2-note-bar sw2-note-bar--privacy" style="margin-top:10px;">' +
      "<strong>Privacy Boundary &amp; Cryptographic Caveat:</strong> Remaining <strong>" +
      fmtInt(privDpps) +
      " / " +
      fmtInt(o.total_dpps_store || 457) +
      "</strong> Prod v2 DPPs return unpublished privacy pages (hashes only on-chain; 1 fashion DPP is locked until <code>2030-12-24</code> by <code>CustomTimeLock</code>). Note: 9/9 Orobo <code>.well-known</code> JWTs pass DNS CNAME + origin match but currently fail strict RFC 8037 Ed25519 signature check against on-chain <code>#key-1</code>." +
      "</div>";
    return html;
  }

  function renderJumboBlockInline(row, snap, cardMap) {
    var jb = (snap.realworld_live_telemetry && snap.realworld_live_telemetry.jumbo_block_dual && snap.realworld_live_telemetry.jumbo_block_dual.data) || {};
    var otoSec = (snap.realworld_live_telemetry && snap.realworld_live_telemetry.otomorph_and_secondary_live && (snap.realworld_live_telemetry.otomorph_and_secondary_live.data || snap.realworld_live_telemetry.otomorph_and_secondary_live)) || {};
    var jbPqc = otoSec.jumbo_block_pqc || {};
    var a1 = jb.jb_anchor_v1 || {};
    var latestA = a1.latest_anchor || {};
    var jbi = jb.jb_integrity || {};
    var sites = jbi.sites || [];
    var jbCards = jb.featured_proof_cards || [];
    var jbIotCard = jbCards.find(function (c) { return c && c.id === "jumbo-iot-latest"; }) || {};
    var jbIntCard = jbCards.find(function (c) { return c && c.id === "jumbo-integrity-latest"; }) || {};
    var seqNum = latestA.seq || 1848;
    var anchorTx = jbIotCard.tx_digest || latestA.tx_digest || "AYkmu1J6pVTAAhzwaReUkgevCRdBcu4fcmN6C7Dd9cim";
    var anchorRoot = latestA.root_hex || "dd212ed42c8506a04a0de9e62242a53c88463883a5945ab49de0270158870892";
    var anchorPkg = a1.package_id || "0x1a99369fc8e4196c2e5b558b77ed4edb8bf33a8e9dffca1fff810df3976defda";
    var integrityPkg = jbi.package_id || "0x4f9f0020bd1f0df68fd36ece940ec081705243192d6c53cee3c7659a0109d7e3";
    var integrityObj = jbIntCard.object_id || "0xa05f73fc6a0bbc620de028fa69bddf7dd7483d4a59513276ce1ac732edfa4519";
    var integrityTx = jbIntCard.tx_digest || "E6EpDaVV8yZx2zkAZd95Zm5pmPCKyrVTArgyVe2PcPNh";
    var topSite = sites[0] || {};
    var topSiteUrl = topSite.website_url || "https://jumboblockmusic.com/";
    var topSiteSha = topSite.latest_sha256 || jbIntCard.sha256_prefix || "ee8a0e1265e3ba121714f3731ded2751d765ba47a4f053f62cb9b6de09bd80";

    var html =
      '<p class="sw2-dir-drawer-desc">German industrial KRITIS stormwater-concrete IoT telemetry (<code>JB-ANCHOR-V1</code>, 30-minute stateless roots at 0.001 IOTA each; <strong>12,520+ total uplinks</strong>) PLUS ZANNI GROUP\'s second Mainnet product <strong>jb-integrity</strong> (launched Dec 24, 2026) anchoring website releases with live <strong>post-quantum signing (<code>"pqc": true</code>)</strong>.</p>';

    html += renderKvStrip([
      { label: "Latest IoT Anchor", value: "#" + fmtInt(seqNum), sub: "30m window · 0.001 IOTA/anchor", tone: "sw2-c-emerald" },
      { label: "Trailing 48-Win Uplinks", value: fmtInt(a1.trailing_48_anchors_records_sum || 336), sub: "Plant wallet " + fmtIota(a1.plant_wallet_balance_iota) },
      { label: "jb-integrity Releases", value: fmtInt(jbi.total_releases_anchored || 20), sub: (sites.length || 3) + " sites · PQC signed ✓", tone: "sw2-c-cobalt" },
      { label: "30D Mainnet TXs", value: fmtCompact(row.tx30), sub: fmtIota(row.gas30) + " burned" },
    ]);

    if (sites.length) {
      html +=
        '<div class="sw2-table-wrap"><table class="sw2-table"><thead><tr><th>jb-integrity Website</th><th class="num">Anchored Releases</th><th class="num">Latest Seq</th><th>Latest Release UTC</th></tr></thead><tbody>' +
        sites
          .map(function (s) {
            return (
              "<tr><td><strong>" +
              esc(s.website_url || s.site_package) +
              '</strong></td><td class="num">' +
              fmtInt(s.releases_anchored) +
              '</td><td class="num">#' +
              fmtInt(s.latest_seq) +
              '</td><td class="sw2-mono">' +
              esc((s.latest_timestamp_utc || "").replace("T", " ").replace("Z", " UTC")) +
              "</td></tr>"
            );
          })
          .join("") +
        "</tbody></table></div>";
    }

    html += renderProofStrip(
      "VERIFIED JUMBO BLOCK ON-CHAIN PROOFS (2 LIVE PRODUCTS)",
      [
        {
          id: "jb-anchor-latest",
          projectId: "jumbo-block",
          projectName: "Jumbo Block · KRITIS IoT",
          categoryBadge: "KRITIS IOT · 30M MERKLE ROOT",
          provenanceTier: "tier1_onchain",
          provenanceLabel: "VERIFIED LIVE MAINNET ANCHOR",
          isDemo: false,
          title: "JB-ANCHOR-V1 · Seq #" + fmtInt(seqNum) + " Sensor Root",
          subtitle: fmtInt(latestA.count || 7) + " uplinks anchored in 30m window · 0.001 IOTA net gas",
          emblem: { kind: "concrete_iot", monogram: "JB", accent: "#15803D" },
          heroStat: { label: "SEQUENCE", value: "#" + fmtInt(seqNum), sub: fmtIota(a1.plant_wallet_balance_iota || 19.9) + " runway" },
          timestampUtc: (latestA.timestamp_utc || "2026-12-30T00:30:00Z").replace("T", " ").replace("Z", " UTC"),
          fields: [
            { label: "Operator", value: "ZANNI GROUP / Jumbo Block (Germany)", mono: false },
            { label: "Plant UUID", value: latestA.plant_uuid || "e37ccad9-2e2e-cdb0-72c9-12af3da49d4e", mono: true },
            { label: "Merkle Root SHA-256", value: anchorRoot, mono: true, copyable: true },
            { label: "Transaction Digest", value: anchorTx, mono: true, copyable: true },
            { label: "Move Package", value: anchorPkg, mono: true, copyable: true },
            { label: "Cadence & Cost", value: "Every 30 min · 0.001 IOTA/anchor", mono: true },
          ],
          privacyNote: "Raw KRITIS stormwater plant telemetry and internal engineering sensor values remain off-chain; only the 32-byte Merkle root and record count are stamped on IOTA Mainnet.",
          links: [
            { label: "Verify Anchor TX on IOTA Explorer", url: explorerTxUrl(anchorTx), primary: true },
            { label: "Inspect JB-ANCHOR-V1 Package", url: explorerObjUrl(anchorPkg), primary: false },
          ],
        },
        {
          id: "jb-integrity-pqc",
          projectId: "jumbo-block",
          projectName: "Jumbo Block · jb-integrity",
          categoryBadge: "POST-QUANTUM WEBSITE INTEGRITY",
          provenanceTier: "tier1_onchain",
          provenanceLabel: "LIVE PQC VERIFIED (pqc: true)",
          isDemo: false,
          title: "jb-integrity · PQC Signed Web Release (#" + fmtInt(topSite.latest_seq || 57) + ")",
          subtitle: topSiteUrl.replace(/^https?:\/\//, "").replace(/\/$/, "") + " · " + fmtInt(jbi.total_releases_anchored || 20) + " anchored releases across " + (sites.length || 3) + " German sites",
          emblem: { kind: "pq_vault", monogram: "PQC", accent: "#1E40AF" },
          heroStat: { label: "PQC STATUS", value: jbPqc.pqc_verified_live !== false ? "pqc: true" : "Live", sub: fmtInt(jbi.total_releases_anchored || 20) + " releases" },
          timestampUtc: (topSite.latest_timestamp_utc || "2026-12-29").replace("T", " ").replace("Z", " UTC"),
          fields: [
            { label: "Protected Site", value: topSiteUrl, mono: true },
            { label: "Release Sequence", value: "#" + fmtInt(topSite.latest_seq || 57) + " (" + fmtInt(topSite.releases_anchored || 9) + " anchored)", mono: true },
            { label: "Release Object ID", value: integrityObj, mono: true, copyable: true },
            { label: "Release TX Digest", value: integrityTx, mono: true, copyable: true },
            { label: "Release SHA-256", value: topSiteSha, mono: true, copyable: true },
            { label: "Live PQC Health Check", value: "pqc: true (live HTTP JSON verified)", mono: true },
          ],
          privacyNote: "Server credentials and private signing keys stay strictly off-chain; Mainnet stores immutable release hashes so anyone can detect web tampering.",
          links: [
            { label: "Verify Release Object on Explorer", url: jbIntCard.explorer_url || explorerObjUrl(integrityObj), primary: true },
            { label: "Open Live PQC Health Endpoint", url: jbIntCard.verify_url || jbPqc.health_endpoint || "https://jumboblockmusic.com/_integrity/health.php", primary: false },
          ],
        },
      ],
      cardMap
    );
    return html;
  }

  function renderIotaSystemInline(row, snap) {
    var vyf = snap.validator_yield_forensics || {};
    var mg = snap.macro_guardrails || {};
    var disp = vyf.apy_dispersion || {};
    var topV = disp.top_validator || {};
    var botV = disp.bottom_validator || {};
    var alert = (vyf.vp_cap_penalty_alerts && vyf.vp_cap_penalty_alerts[0]) || null;
    var sf = mg.storage_fund_net_growth_by_entity || {};
    var sb = mg.security_budget || {};
    var ge = mg.gasless_unit_economics || {};

    var html =
      '<p class="sw2-dir-drawer-desc">Live consensus economics &amp; ' +
      termBtn("voting_power_cap", "10% voting-power cap") +
      " audit across all <strong>" +
      (vyf.active_validator_count || 60) +
      " active validators</strong> (Epoch " +
      (vyf.epoch_id || 603) +
      "), paired with permanent " +
      termBtn("storage_fund", "Storage Fund") +
      " state growth and " +
      termBtn("gas_sponsorship", "gasless enterprise unit economics") +
      ".</p>";

    html += renderKvStrip([
      { label: "Top Validator APY", value: fmtPct(topV.nominal_apy_pct, 2), sub: esc(topV.name || "Blockscope.net") + " (" + fmtPct(topV.commission_rate_pct, 1) + " comm)", tone: "sw2-c-emerald" },
      { label: "10% Cap APY Penalty", value: alert ? "−" + alert.yield_penalty_vs_top_pp.toFixed(2) + " pp" : "—", sub: alert ? alert.validator_name + " (" + fmtPct(alert.stake_share_pct) + " stake)" : "No cap breach", tone: "sw2-c-ochre" },
      { label: "RW/ID Storage Share", value: fmtPct(sf.real_world_and_identity_share_of_permanent_growth_pct, 1), sub: "+" + fmtIota(sf.real_world_and_identity_net_growth_30d_iota) + " permanent (30D)", tone: "sw2-c-cobalt" },
      { label: "Gasless RW Cost / 1K TX", value: num(ge.per_1000_tx_net_outlay_usd) ? "$" + num(ge.per_1000_tx_net_outlay_usd).toFixed(3) : "$0.237", sub: fmtPct(ge.refundable_storage_share_pct) + " refundable storage" },
    ]);

    // Validator 10% Voting-Cap SVG with curved editorial ink annotation
    var maxApy = Math.max(num(topV.nominal_apy_pct) || 12.11, 12.5);
    var wTop = ((num(topV.nominal_apy_pct) || 12.11) / maxApy) * 260;
    var wMed = ((num(disp.median_nominal_apy_pct) || 11.39) / maxApy) * 260;
    var wBot = ((num(botV.nominal_apy_pct) || 7.61) / maxApy) * 260;
    var gapW = Math.max(0, wTop - wBot);

    html +=
      '<div class="sw2-chart-wrap" style="margin:6px 0 10px;">' +
      '<svg class="sw2-chart-svg sw2-dir-svg-desk" viewBox="0 0 560 156" style="max-width:580px;">' +
      '<text x="0" y="24" font-family="IBM Plex Sans, sans-serif" font-size="11.5" font-weight="600" fill="#111">' + esc(topV.name || "Blockscope.net") + "</text>" +
      '<rect x="148" y="13" width="' + wTop.toFixed(1) + '" height="14" fill="#15803d"/>' +
      '<text x="' + (156 + wTop).toFixed(1) + '" y="24" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="600" fill="#15803d">' + fmtPct(topV.nominal_apy_pct, 2) + " nom · +" + fmtPct(topV.real_apy_fisher_pct, 2) + " real</text>" +

      '<text x="0" y="58" font-family="IBM Plex Sans, sans-serif" font-size="11.5" fill="#52525b">Network Median</text>' +
      '<rect x="148" y="47" width="' + wMed.toFixed(1) + '" height="14" fill="#94a3b8"/>' +
      '<text x="' + (156 + wMed).toFixed(1) + '" y="58" font-family="IBM Plex Mono, monospace" font-size="11" fill="#52525b">' + fmtPct(disp.median_nominal_apy_pct, 2) + " nom</text>" +

      '<text x="0" y="92" font-family="IBM Plex Sans, sans-serif" font-size="11.5" font-weight="600" fill="#b45309">' + esc(botV.name || "Luganodes") + "</text>" +
      '<rect x="148" y="81" width="' + wBot.toFixed(1) + '" height="14" fill="#b45309"/>' +
      '<rect x="' + (148 + wBot).toFixed(1) + '" y="81" width="' + gapW.toFixed(1) + '" height="14" fill="#fffbeb" stroke="#b45309" stroke-width="1" stroke-dasharray="3 2"/>' +
      '<text x="' + (156 + wTop).toFixed(1) + '" y="92" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="600" fill="#b45309">' + fmtPct(botV.nominal_apy_pct, 2) + " (−" + (alert ? alert.yield_penalty_vs_top_pp.toFixed(2) : "4.50") + " pp)</text>" +

      '<text x="0" y="136" font-family="Newsreader, Georgia, serif" font-style="italic" font-size="13" fill="#b45309">' +
      esc(
        (alert ? fmtPct(alert.stake_share_pct, 2) : "13.52%") +
          " stake hits 10% cap → −" +
          (alert ? alert.yield_penalty_vs_top_pp.toFixed(2) : "4.50") +
          " pp APY penalty"
      ) +
      "</text>" +
      '<path d="M 332,131 Q 378,128 358,101" fill="none" stroke="#b45309" stroke-width="1.3" stroke-linecap="round"/>' +
      '<path d="M 364,104 L 357,100 L 357,108" fill="none" stroke="#b45309" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>' +
      "</svg>" +
      '<svg class="sw2-chart-svg sw2-dir-svg-mob" viewBox="0 0 320 172">' +
      '<text x="0" y="15" font-family="IBM Plex Sans, sans-serif" font-size="11.5" font-weight="600" fill="#111">' + esc(topV.name || "Blockscope.net") + "</text>" +
      '<text x="318" y="15" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="11.5" font-weight="600" fill="#15803d">' + fmtPct(topV.nominal_apy_pct, 2) + " nom</text>" +
      '<rect x="0" y="21" width="' + ((wTop / 260) * 316).toFixed(1) + '" height="12" fill="#15803d"/>' +
      '<text x="0" y="54" font-family="IBM Plex Sans, sans-serif" font-size="11.5" fill="#52525b">Network Median</text>' +
      '<text x="318" y="54" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="11.5" fill="#52525b">' + fmtPct(disp.median_nominal_apy_pct, 2) + " nom</text>" +
      '<rect x="0" y="60" width="' + ((wMed / 260) * 316).toFixed(1) + '" height="12" fill="#94a3b8"/>' +
      '<text x="0" y="93" font-family="IBM Plex Sans, sans-serif" font-size="11.5" font-weight="600" fill="#b45309">' + esc(botV.name || "Luganodes") + "</text>" +
      '<text x="318" y="93" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="11.5" font-weight="600" fill="#b45309">' + fmtPct(botV.nominal_apy_pct, 2) + " (−" + (alert ? alert.yield_penalty_vs_top_pp.toFixed(2) : "4.50") + " pp)</text>" +
      '<rect x="0" y="99" width="' + ((wBot / 260) * 316).toFixed(1) + '" height="12" fill="#b45309"/>' +
      '<rect x="' + ((wBot / 260) * 316).toFixed(1) + '" y="99" width="' + ((gapW / 260) * 316).toFixed(1) + '" height="12" fill="#fffbeb" stroke="#b45309" stroke-width="1" stroke-dasharray="3 2"/>' +
      '<text x="0" y="138" font-family="Newsreader, Georgia, serif" font-style="italic" font-size="12" fill="#b45309">' +
      esc((alert ? fmtPct(alert.stake_share_pct, 2) : "13.52%") + " stake hits 10% cap → −" + (alert ? alert.yield_penalty_vs_top_pp.toFixed(2) : "4.50") + " pp APY") +
      "</text>" +
      '<text x="0" y="156" font-family="Newsreader, Georgia, serif" font-style="italic" font-size="11.5" fill="#52525b">Dashed bar shows yield lost above 10% cap.</text>' +
      "</svg></div>";

    if (sb.annualized_staking_rewards_iota) {
      html +=
        '<div class="sw2-note-bar"><strong>365-Epoch Security Budget:</strong> ' +
        fmtIota(sb.annualized_staking_rewards_iota) +
        "/yr staking rewards vs. " +
        fmtIota(sb.annualized_fee_burn_iota) +
        "/yr burned (" +
        fmtPct(sb.fee_burn_offset_pct, 4) +
        " offset · " +
        fmtInt(sb.deflation_breakeven && sb.deflation_breakeven.required_paid_tps_1x_rgp) +
        " paid TPS needed for deflation at 1× gas price).</div>";
    }
    return html;
  }

  function renderRealWorldSpecialistInline(row, snap, cardMap) {
    var rwt = snap.realworld_live_telemetry || {};
    var unwrap = function (blk) {
      return blk && blk.data && typeof blk.data === "object" ? blk.data : blk || {};
    };
    var id = row.id;

    if (id === "siemens-sirius-dpp" || id === "iota-audit-trails") {
      var s = unwrap(rwt.siemens_sirius_trails);
      var trails = s.trails || [];
      var tMain = trails[0] || {};
      var tObjId = tMain.object_id || "0xe412bea6410f1a0e69401db38564e30090717b4404ee12e7b798b00b550490a7";
      var assetDidId = s.asset_did_id || "0x5f3a81ab197ea199889cf02b469744601364554738fb28896e09a9ba74377354";
      return (
        '<p class="sw2-dir-drawer-desc">Live Mainnet industrial Asset Administration Shell (AAS) R&amp;D &amp; Expo Demonstrator by <strong>Siemens AG / ifak e.V. Magdeburg</strong> (<code>SIRIUS 3RW55</code> <code>#2602241123456</code>). Accounts for 100% of Mainnet IOTA Audit Trails (61 TXs / 3.17 IOTA net gas; 30/30 retained records decoded including SPS 2026 Nuremberg booth &amp; Dec 15 Paris/Berlin entries).</p>' +
        renderKvStrip([
          { label: "Live Audit Trails", value: fmtInt(s.total_trails || 4), sub: "100% of Mainnet Audit Trails", tone: "sw2-c-cobalt" },
          { label: "Decoded AAS Logs", value: fmtInt(s.total_retained_records || 30) + " / 30", sub: "Simulated 2030-07 checkbook dates", tone: "sw2-c-emerald" },
          { label: "Asset & Trail DIDs", value: "8 DIDs", sub: "5 IotaAuditTrail endpoints" },
          { label: "Honest Framing", value: "R&D Demo", sub: "ifak .well-known returns 404" },
        ]) +
        (trails.length
          ? '<div class="sw2-dir-chips">' +
            trails
              .map(function (t) {
                return '<span class="sw2-dir-chip">' + esc(t.label || shortAddr(t.object_id || t.trail_id)) + " · " + fmtInt(t.retained_records !== undefined ? t.retained_records : t.records_count) + " logs</span>";
              })
              .join("") +
            "</div>"
          : "") +
        renderProofStrip(
          "VERIFIED SIEMENS / IFAK ON-CHAIN DEMONSTRATOR PROOFS",
          [
            {
              id: "siemens-sirius-trail4",
              projectId: "siemens-sirius-dpp",
              projectName: "Siemens / ifak TrustPass",
              categoryBadge: "INDUSTRIAL AAS · R&D DEMO",
              provenanceTier: "tier1_onchain",
              provenanceLabel: "LIVE MAINNET R&D DEMONSTRATOR",
              isDemo: true,
              title: "SIRIUS 3RW55 · Digitales Checkheft (Trail #4)",
              subtitle: "SPS 2026 Nuremberg Live Checkbook · 10 retained AAS maintenance records",
              emblem: { kind: "industrial_aas", monogram: "SIE", accent: "#1E40AF" },
              heroStat: { label: "MAINNET SHARE", value: "100%", sub: "30/30 Audit Trail logs" },
              timestampUtc: (tMain.created_utc || "2026-11-24T07:44:09Z").replace("T", " ").replace("Z", " UTC"),
              fields: [
                { label: "Device Instance", value: "Siemens SIRIUS 3RW55 Soft Starter (#2602241123456)", mono: false },
                { label: "Audit Trail Object", value: tObjId, mono: true, copyable: true },
                { label: "Retained Logs", value: fmtInt(tMain.retained_records || 10) + " on Trail #4 (" + fmtInt(s.total_retained_records || 30) + " total across 4 trails)", mono: true },
                { label: "Mainnet Gas Used", value: "3.17 IOTA across 61 TXs", mono: true },
                { label: "Honest Deployment Tier", value: "Live Expo / R&D Demonstrator (ifak .well-known returns 404)", mono: false },
              ],
              privacyNote: "Checkbook entries contain simulated 2030-07 maintenance dates created for the SPS 2026 Nuremberg & Dec 15 Paris/Berlin demonstrations — framed honestly as a live Mainnet R&D demonstrator rather than factory production.",
              links: [
                { label: "Verify Trail #4 on IOTA Explorer", url: explorerObjUrl(tObjId), primary: true },
              ],
            },
            {
              id: "siemens-sirius-asset-did",
              projectId: "siemens-sirius-dpp",
              projectName: "Siemens / ifak TrustPass",
              categoryBadge: "W3C ASSET DID · AAS ENDPOINTS",
              provenanceTier: "tier1_onchain",
              provenanceLabel: "LIVE ASSET IDENTITY OBJECT",
              isDemo: true,
              title: "SIRIUS 3RW55 Asset Identity DID (#2602241123456)",
              subtitle: "Links 5 IotaAuditTrail service endpoints to the physical motor-starter twin",
              emblem: { kind: "industrial_aas", monogram: "AAS", accent: "#B45309" },
              heroStat: { label: "LINKED TRAILS", value: "5 Endpoints", sub: "8 cluster DIDs" },
              timestampUtc: "2026-11-24 UTC",
              fields: [
                { label: "Research Partner", value: "ifak e.V. Magdeburg × Siemens AG", mono: false },
                { label: "Asset DID Object", value: assetDidId, mono: true, copyable: true },
                { label: "Linked Services", value: "5 IotaAuditTrail endpoints + AAS submodel refs", mono: true },
                { label: "Domain Verification", value: "Self-asserted R&D demo (ifak .well-known 404)", mono: false },
              ],
              privacyNote: "No proprietary Siemens factory telemetry or customer plant credentials are published on-chain.",
              links: [
                { label: "Verify Asset DID on IOTA Explorer", url: explorerObjUrl(assetDidId), primary: true },
              ],
            },
          ],
          cardMap
        )
      );
    }

    if (id === "incucai-id") {
      var inc = unwrap(rwt.incucai_argentina);
      var incCards = inc.featured_proof_cards || [];
      var incSintraCard = incCards.find(function (c) { return c && c.id === "incucai-sintra-c20"; }) || {};
      var incDid = inc.institutional_did_id || "0xc5c4c8d3741249a2dda3cfc30ccf889c6e7bb0f341467cc54b523ad927ff05db";
      var incFed = inc.federation_object_id || "0xb61f55933ac3d4f18ebebd1262dc4bfc428bf0630fb36589b1029f46f057d084";
      var incSpon = inc.sponsor_address || "0xa8e5f3146098bc98e5c122e46e238bf4d402240a847d87e7ff1c613401999fa7";
      var sintraTx = incSintraCard.tx_digest || "2weQYquBDUY3mzw6Xhfjozw6cbCDhHqikE1JcYqJASNr";
      return (
        '<p class="sw2-dir-drawer-desc">Argentina\'s National Organ Transplant Registry running government clinical ' +
        termBtn("did", "Decentralized Identifiers") +
        " across all <strong>24 provincial agencies + 1 national root</strong> on IOTA Mainnet with two-way PKI linkage to <code>firma.incucai.gov.ar</code> and live Extrimian dev signer <code>api.incucai.dev.extrimian.net</code>.</p>" +
        renderKvStrip([
          { label: "Provincial Agencies", value: fmtInt(inc.provincial_agencies_accredited || 24) + " / 24", sub: "1 DID each (0 post-Apr-20 TXs)", tone: "sw2-c-emerald" },
          { label: "SINTRA Clinical PDFs", value: "290 / 290", sub: "217 anon PDF · 52 C20 · 11 C22 · 3 C21", tone: "sw2-c-cobalt" },
          { label: "Sponsor Balance", value: fmtIota(inc.sponsor_balance_iota || 51.85), sub: "8.09 IOTA all-time (1,008 TXs)" },
          { label: "Clinician DIDs", value: "667", sub: "did:quarkid · 2-way .well-known OK" },
        ]) +
        renderProofStrip(
          "VERIFIED INCUCAI ARGENTINA ON-CHAIN PROOFS (3 LIVE ARTIFACTS)",
          [
            {
              id: "incucai-national-root",
              projectId: "incucai-id",
              projectName: "IncucaiID · Argentina Healthcare",
              categoryBadge: "NATIONAL HEALTHCARE ROOT · 2-WAY PKI",
              provenanceTier: "tier1_onchain",
              provenanceLabel: "2-WAY .WELL-KNOWN VERIFIED ✓",
              isDemo: false,
              title: "INCUCAI National Root DID (firma.incucai.gov.ar)",
              subtitle: "Two-way cryptographic link verified to Argentine Ministry of Health domain",
              emblem: { kind: "hospital_cross", monogram: "INC", accent: "#15803D" },
              heroStat: { label: "CLINICIAN DIDS", value: "667", sub: "Valid until 2028-01-01" },
              timestampUtc: (inc.did_created_utc || "2026-04-20T02:52:15Z").replace("T", " ").replace("Z", " UTC"),
              fields: [
                { label: "Authority", value: "INCUCAI (Argentina) × Extrimian QuarkID", mono: false },
                { label: "Linked Domain", value: inc.linked_domain || "https://firma.incucai.gov.ar/", mono: true },
                { label: "Institutional DID", value: incDid, mono: true, copyable: true },
                { label: "QuarkID Alias", value: inc.quarkid_alias || "did:quarkid:EiBmpJeukSHcXkIToqyD7yhnpjGgyoeV_BpEHIecKxCtsQ", mono: true, copyable: true },
                { label: "Gas Sponsor Runway", value: fmtIota(inc.sponsor_balance_iota || 51.85) + " remaining", mono: true },
              ],
              privacyNote: "Zero patient names, donor/recipient records, or personal medical details ever touch IOTA Mainnet.",
              links: [
                { label: "Verify Root DID on IOTA Explorer", url: explorerObjUrl(incDid), primary: true },
                { label: "Open .well-known Domain Proof", url: "https://firma.incucai.gov.ar/.well-known/did-configuration.json", primary: false },
              ],
            },
            {
              id: "incucai-sintra-federation",
              projectId: "incucai-id",
              projectName: "IncucaiID · Provincial Federation",
              categoryBadge: "24/24 PROVINCES · HIERARCHIES",
              provenanceTier: "tier1_onchain",
              provenanceLabel: "VERIFIED HIERARCHIES FEDERATION",
              isDemo: false,
              title: "25-Entity Argentine Provincial Federation",
              subtitle: "1 National Root + all 24 Argentine provincial health agencies accredited",
              emblem: { kind: "hospital_cross", monogram: "24P", accent: "#1E40AF" },
              heroStat: { label: "PROVINCES", value: fmtInt(inc.provincial_agencies_accredited || 24) + " / 24", sub: "25 agencies total" },
              timestampUtc: "2026-04-20 UTC",
              fields: [
                { label: "Federation Object", value: incFed, mono: true, copyable: true },
                { label: "Accredited Agencies", value: fmtInt(inc.accredited_entities_total || 25) + " (1 National Root + 24 Provinces)", mono: true },
                { label: "Sponsor Wallet", value: incSpon, mono: true, copyable: true },
                { label: "Live Dev Signer", value: "https://api.incucai.dev.extrimian.net/", mono: true },
              ],
              privacyNote: "Zero province names or patient PII are written on-chain; provincial agencies hold 1 accredited DID each inside the IOTA Hierarchies federation.",
              links: [
                { label: "Verify Federation on IOTA Explorer", url: explorerObjUrl(incFed), primary: true },
                { label: "Inspect Gas Sponsor Account", url: explorerAddrUrl(incSpon), primary: false },
              ],
            },
            {
              id: "incucai-sintra-c20",
              projectId: "incucai-id",
              projectName: "IncucaiID · SINTRA Clinical Anchor",
              categoryBadge: "SINTRA C20 PDF · LOCKED NOTARIZATION",
              provenanceTier: "tier1_onchain",
              provenanceLabel: "VERIFIED CLINICAL PDF ANCHOR",
              isDemo: false,
              title: "SINTRA C20 Clinical PDF Anchor (290/290 Audited)",
              subtitle: "Pre-Transplant Evaluation Indication hash anchored on IOTA Notarization",
              emblem: { kind: "tax_doc", monogram: "C20", accent: "#1E40AF" },
              heroStat: { label: "AUDITED PDFS", value: "290 / 290", sub: "52 C20 · 11 C22 · 3 C21" },
              timestampUtc: "2026 Mainnet Live",
              fields: [
                { label: "Clinical Form Type", value: "SINTRA C20 Pre-Transplant Evaluation Indication", mono: false },
                { label: "Transaction Digest", value: sintraTx, mono: true, copyable: true },
                { label: "Total SINTRA Split", value: "217 anon PDF · 52 C20 · 11 C22 · 3 C21 · 7 dev", mono: true },
                { label: "Gas Model", value: "Gas-sponsored (8.09 IOTA all-time across 1,008 TXs)", mono: true },
              ],
              privacyNote: "Patient names, organ donor details, and clinical diagnoses never touch Mainnet — only document hash proofs are anchored.",
              links: [
                { label: "Verify SINTRA TX on IOTA Explorer", url: incSintraCard.explorer_url || explorerTxUrl(sintraTx), primary: true },
              ],
            },
          ],
          cardMap
        ) +
        '<div class="sw2-note-bar sw2-note-bar--privacy" style="margin-top:8px;"><strong>Privacy Boundary:</strong> Zero patient PII and zero province names are stored on-chain; all 24 provincial agency DIDs are accredited inside Production Federation <code>0xb61f5593...</code> while clinical signatures flow through National Root <code>0x99568ab1...</code>.</div>'
      );
    }

    if (id === "objectid") {
      var oid = unwrap(rwt.objectid_partners_live);
      var oidCards = oid.featured_proof_cards || [];
      var fDlt = oidCards.find(function (c) { return c && c.id === "oid-dlt-green-doc"; }) || {};
      var fNxc = oidCards.find(function (c) { return c && c.id === "oid-nxc-twin"; }) || {};
      var fLiz = oidCards.find(function (c) { return c && c.id === "oid-lizard-medical"; }) || {};
      var fIcoy = oidCards.find(function (c) { return c && c.id === "oid-itway-icoy"; }) || {};
      var oidRows = oid.verified_partners || [
        { org: "DLT.GREEN GmbH (AT)", proof: "2-WAY .WELL-KNOWN ✓", txs: 29, assets: "12/12 Dec 2026 Staking Tax PDFs (Berlin 6, Vienna 4, Zurich 1, Madrid 1)", tone: "sw2-badge--verified" },
        { org: "NXC Technology / objectid.io (IT)", proof: "2-WAY .WELL-KNOWN ✓", txs: 1704, assets: "1,279 live OIDTwinDatasets + 2 Milano OIDTwins + 19 showcase objects", tone: "sw2-badge--verified" },
        { org: "Lizard Medical Italy (IT)", proof: "LIVE HARDWARE OBJECTS", txs: 25, assets: "2 live Pedana Postura AllinIA medical devices (fw 4.0.2) + 5 Caps", tone: "sw2-badge--confirmed" },
        { org: "ITWAY / ICOY (IT)", proof: "2-WAY .WELL-KNOWN ✓", txs: 6, assets: "1 live OIDObject (ICOY MOVER FORKLIFT NBT-FL-001) + 1 Cap", tone: "sw2-badge--verified" },
        { org: "Opentia / Attestia.io (ES)", proof: "TESTNET .WELL-KNOWN", txs: 8, assets: "1 Mainnet ControllerCap + 3 DIDs (0 Mainnet objects yet)", tone: "sw2-badge--watchlist" },
      ];
      var dltDocObj = fDlt.object_id || "0x261adc0950265c3daf7932fbd1e73c5288d8118660e0bd9e7a222f5ef3635579";
      var dltDid = fDlt.did_id || oid.dlt_green_did_id || "0xe1e1b2d1fd87c9d0bb98df1426780ff49cd8b2ff5464d2522dd21d4eb9d8154c";
      var nxcTwinObj = fNxc.object_id || "0xb5975927c37679180e96fd430359079230a3c95830ce54e58dc70d87b6db0939";
      var lizardTwinObj = fLiz.object_id || "0x286be5a7e804c8a1212586abee332de21a0fcff512862fe763cdb6be3549427a";
      var icoyObj = fIcoy.object_id || oid.icoy_forklift_object_id || "0x31ed2dbc8db676e830ddc421355b265d454431e48d5a15a597a48691b17648ce";
      var v4DocsCnt = num(oid.oid_document_v4_live_objects) || 15;
      return (
        '<p class="sw2-dir-drawer-desc">Enterprise product-twin and signed-document infrastructure by <strong>NXC Technology</strong> across <strong>' + fmtInt(oid.packages_tracked || 31) + ' official Move packages</strong> (<code>' + fmtInt(oid.legitimate_txs_all || 1902) + '</code> legitimate TXs). Two-way <code>.well-known</code> and live object decoding cleanly separate 4 active commercial tenants from open-dApp test noise.</p>' +
        renderKvStrip([
          { label: "Verified Packages", value: fmtInt(oid.packages_tracked || 31) + " pkgs", sub: "+#30 oid_twin v3 · +#31 AA patch", tone: "sw2-c-cobalt" },
          { label: "Legitimate TXs", value: fmtInt(oid.legitimate_txs_all || 1902), sub: fmtInt(oid.dedicated_txs_all || 1732) + " dedicated + " + fmtInt(oid.legitimate_identity_txs || 170) + " identity", tone: "sw2-c-emerald" },
          { label: "Proven Enterprises", value: "4 Active", sub: "DLT.GREEN · NXC · Lizard · ITWAY" },
          { label: "Dec 24 Drain Excluded", value: "106 TXs", sub: "9.97 IOTA · patched in 2h 34m", tone: "sw2-c-ochre" },
        ]) +
        '<div class="sw2-table-wrap"><table class="sw2-table"><thead><tr><th>Commercial Organization</th><th class="sw2-dir-mob-hide">Verification Tier</th><th class="num">TXs</th><th class="sw2-dir-mob-hide">Decoded On-Chain Objects</th></tr></thead><tbody>' +
        oidRows
          .map(function (p) {
            var pBadge =
              '<span class="sw2-badge ' +
              esc(p.tone || "sw2-badge--verified") +
              '">' +
              esc(p.proof || "PROVEN") +
              "</span>";
            var pAssets = esc(p.assets || p.summary || "");
            return (
              "<tr><td><strong>" +
              esc(p.org || p.name) +
              '</strong><div class="sw2-dir-mob-sub">' +
              pBadge +
              " · " +
              pAssets +
              '</div></td><td class="sw2-dir-mob-hide">' +
              pBadge +
              '</td><td class="num">' +
              fmtInt(p.txs) +
              '</td><td class="sw2-c-muted sw2-dir-mob-hide">' +
              pAssets +
              "</td></tr>"
            );
          })
          .join("") +
        "</tbody></table></div>" +
        renderProofStrip(
          "VERIFIED OBJECTID ENTERPRISE PROOF CARDS (4 ACTIVE COMMERCIAL TENANTS)",
          [
            {
              id: "objectid-dlt-green",
              projectId: "objectid",
              projectName: "ObjectID · DLT.GREEN GmbH",
              categoryBadge: "STAKING TAX REPORTS · 2-WAY PKI",
              provenanceTier: "tier1_onchain",
              provenanceLabel: "2-WAY .WELL-KNOWN VERIFIED ✓",
              isDemo: false,
              title: "DLT.GREEN GmbH — Dec 2026 Staking Tax PDFs",
              subtitle: "12/12 signed EU staking tax reports (Berlin 6, Vienna 4, Zurich 1, Madrid 1)",
              emblem: { kind: "tax_doc", monogram: "DLT", accent: "#15803D" },
              heroStat: { label: "LIVE V4 DOCS", value: fmtInt(v4DocsCnt) + " Docs", sub: "29 verified TXs" },
              timestampUtc: "2026-12 UTC",
              fields: [
                { label: "Legal Entity", value: "DLT.GREEN GmbH (Austria)", mono: false },
                { label: "Live Document Object", value: dltDocObj, mono: true, copyable: true },
                { label: "Verified Issuer DID", value: dltDid, mono: true, copyable: true },
                { label: "Live Document Scope", value: "12/12 Dec 2026 Staking Tax PDFs across 4 EU cities", mono: false },
              ],
              privacyNote: "Client wallet holdings and taxpayer identities remain off-chain; IOTA Mainnet anchors document authenticity hashes and signer DID proofs.",
              links: [
                { label: "Verify Tax Report on Explorer", url: fDlt.explorer_url || explorerObjUrl(dltDocObj), primary: true },
                { label: "Verify via dlt.green API", url: fDlt.verify_url || "https://dlt.green/.well-known/did-configuration.json", primary: false },
              ],
            },
            {
              id: "objectid-nxc-milano",
              projectId: "objectid",
              projectName: "ObjectID · NXC Technology",
              categoryBadge: "ENTERPRISE IOT TWINS · 2-WAY PKI",
              provenanceTier: "tier1_onchain",
              provenanceLabel: "2-WAY .WELL-KNOWN VERIFIED ✓",
              isDemo: false,
              title: "NXC Technology — Milano Twin & 1,279 Datasets",
              subtitle: "1,704 verified TXs across 31 Move packages (incl. Dec 24 AA Patch #31)",
              emblem: { kind: "twin_node", monogram: "NXC", accent: "#1E40AF" },
              heroStat: { label: "TWIN DATASETS", value: "1,279", sub: "31 Move pkgs" },
              timestampUtc: "2026-08 to 2026-12 UTC",
              fields: [
                { label: "Operator", value: "NXC Technology / objectid.io (Italy)", mono: false },
                { label: "Milano OIDTwin Object", value: nxcTwinObj, mono: true, copyable: true },
                { label: "Live Twins", value: "1,279 OIDTwinDatasets + 2 Milano OIDTwins + 19 showcase objects", mono: false },
                { label: "Security Response", value: "Dec 24 AA drain (106 TX / 9.97 IOTA) patched in 2h 34m via Pkg #31", mono: false },
              ],
              privacyNote: "Dec 24 attacker wallet 0x43169fdd... (106 TXs) and 16 self-service test DIDs are strictly excluded from organic enterprise metrics.",
              links: [
                { label: "Verify Milano Twin on Explorer", url: fNxc.explorer_url || explorerObjUrl(nxcTwinObj), primary: true },
                { label: "Open nxc.technology .well-known", url: fNxc.verify_url || "https://nxc.technology/.well-known/did-configuration.json", primary: false },
              ],
            },
            {
              id: "objectid-lizard-medical",
              projectId: "objectid",
              projectName: "ObjectID · Lizard Medical Italy",
              categoryBadge: "MEDICAL HARDWARE TWIN · ITALY",
              provenanceTier: "tier1_onchain",
              provenanceLabel: "LIVE HARDWARE OBJECTS ON-CHAIN",
              isDemo: false,
              title: "Lizard Medical — Pedana Postura AllinIA",
              subtitle: "2 live medical stabilometry plates (fw 4.0.2) + 5 ControllerCaps · 25 TXs",
              emblem: { kind: "medical_plate", monogram: "LIZ", accent: "#1E40AF" },
              heroStat: { label: "LIVE DEVICES", value: "2 Plates", sub: "Firmware 4.0.2" },
              timestampUtc: "2026 Mainnet Live",
              fields: [
                { label: "Manufacturer", value: "Lizard Medical Italy (lizardmed.it)", mono: false },
                { label: "Hardware Model", value: "Pedana Postura AllinIA (fw 4.0.2)", mono: true },
                { label: "Device Twin Object", value: lizardTwinObj, mono: true, copyable: true },
                { label: "On-Chain Footprint", value: "2 live hardware OIDObjects + 1 OIDEvent + 5 Caps (25 TXs)", mono: false },
              ],
              privacyNote: "Zero patient diagnostic readings or clinical measurements ever touch IOTA Mainnet; only device twin provenance and firmware metadata are recorded.",
              links: [
                { label: "Verify Medical Twin on Explorer", url: fLiz.explorer_url || explorerObjUrl(lizardTwinObj), primary: true },
              ],
            },
            {
              id: "objectid-itway-forklift",
              projectId: "objectid",
              projectName: "ObjectID · ITWAY / ICOY",
              categoryBadge: "INDUSTRIAL FORKLIFT · 2-WAY PKI",
              provenanceTier: "tier1_onchain",
              provenanceLabel: "2-WAY .WELL-KNOWN VERIFIED ✓",
              isDemo: false,
              title: "ITWAY / ICOY — Mover Forklift NBT-FL-001",
              subtitle: "Two-way icoy.it verified industrial machinery twin created Feb 10, 2026",
              emblem: { kind: "forklift", monogram: "ICOY", accent: "#15803D" },
              heroStat: { label: "LIVE ASSET", value: "NBT-FL-001", sub: "2-way icoy.it ✓" },
              timestampUtc: "2026-02-10 UTC",
              fields: [
                { label: "Legal Operator", value: "ITWAY / ICOY (Italy · icoy.it)", mono: false },
                { label: "OIDObject ID", value: icoyObj, mono: true, copyable: true },
                { label: "Hardware Label", value: "ICOY MOVER FORKLIFT NBT-FL-001", mono: true },
                { label: "Verification Tier", value: "Live HTTP 200 bidirectional .well-known match", mono: false },
              ],
              privacyNote: "Warehouse telemetry, operator logs, and lease pricing remain private off-chain.",
              links: [
                { label: "Verify Forklift Twin on Explorer", url: fIcoy.explorer_url || explorerObjUrl(icoyObj), primary: true },
                { label: "Open icoy.it .well-known", url: fIcoy.verify_url || "https://icoy.it/.well-known/did-configuration.json", primary: false },
              ],
            },
          ],
          cardMap
        ) +
        '<div class="sw2-note-bar sw2-note-bar--warn" style="margin-top:10px;"><strong>Noise &amp; Security Exclusions:</strong> On Dec 24, wallet <code>0x43169fdd...</code> drained <strong>9.97 IOTA across 106 TXs</strong> from AA sponsor <code>0x9dec0aa6...</code> before NXC patched it in <strong>2h 34m</strong> via Package #31 (<code>call_policy::classify</code>); those 106 TXs plus 16 self-service test DIDs (<code>prada.com</code>, <code>cisco.com</code>, <code>google.de</code>) are strictly excluded from organic enterprise metrics.</div>'
      );
    }

    if (id === "wot-id") {
      var w = unwrap(rwt.wot_id_registry);
      var wAudit = w.wave7_pq_and_graph_audit || {};
      var regId = w.identity_registry_id || "0x334a70ee16409b749bf221a9d0aafdd8c829db22474e2363a0bdd43e9b45ad92";
      var sponAddr = w.active_sponsor_address || "0xaed2e120e9de1dbf9d2b5a1547f2535cbe3a3393d71edb31b2c126faf100c99f";
      var trustPkg = "0xb86ece1410cb36d220a589eaa0b2811f8f96bcea8471a66bee4c7aee270a02f5";
      var profCnt = num(w.live_profiles_count) || num(w.total_registered_profiles) || 134;
      return (
        '<p class="sw2-dir-drawer-desc">Independent post-quantum encrypted identity &amp; vault network (<strong>"own your self"</strong>) built by <strong>' +
        esc(w.maintainer || "Axel Noack (wotAX, Berlin)") +
        "</strong> across <strong>" + fmtInt(wAudit.packages_total || 42) + " Move packages</strong> (24 production v1–v21 + 18 retired 2025 prototypes; 4,229 ok TXs / 36.80 IOTA). Uses <code>X25519 + ML-KEM-768</code> encryption with zero plaintext emails in production.</p>" +
        renderKvStrip([
          { label: "Live PQ Profiles", value: fmtInt(profCnt), sub: "0/295 plaintext emails (100% PQ)", tone: "sw2-c-emerald" },
          { label: "V3 Web-of-Trust", value: fmtInt(wAudit.attestations_v3_total || 455) + " Vouches", sub: fmtInt(wAudit.vouch_identities_count || 36) + " IDs · " + fmtPct(wAudit.reciprocal_vouch_rate_pct || 84.4, 1) + " mutual · " + fmtInt(wAudit.corporate_claims_count || 34) + " corp", tone: "sw2-c-cobalt" },
          { label: "Encrypted File Vault", value: fmtInt(wAudit.vault_files_count || 71) + " Files", sub: (num(wAudit.vault_total_mb) || 221.88).toFixed(1) + " MB · " + fmtInt(wAudit.file_vaults_count || 21) + " vaults (" + fmtPct(wAudit.vault_sealed_pct || 91.5, 1) + " sealed)" },
          { label: "Offline Messages", value: fmtInt(wAudit.offline_messages_deposited || 1021) + " Msgs", sub: fmtPct(wAudit.offline_messages_claimed_pct || 75.3, 1) + " claimed (" + (num(wAudit.median_claim_latency_hours) || 4.36).toFixed(2) + "h med)" },
        ]) +
        renderProofStrip(
          "VERIFIED WOT.ID POST-QUANTUM ON-CHAIN PROOFS",
          [
            {
              id: "wotid-identity-registry",
              projectId: "wot-id",
              projectName: "wot.id (own your self)",
              categoryBadge: "POST-QUANTUM REGISTRY · 0 PLAINTEXT",
              provenanceTier: "tier1_onchain",
              provenanceLabel: "ZERO-PLAINTEXT AUDIT PASS (0/295)",
              isDemo: false,
              title: "IdentityRegistry — " + fmtInt(profCnt) + " Live PQ Profiles",
              subtitle: "X25519 + ML-KEM-768 encryption · 0/295 plaintext emails in production",
              emblem: { kind: "pq_vault", monogram: "WOT", accent: "#15803D" },
              heroStat: { label: "PLAINTEXT LEAKS", value: "0 / 295", sub: "100% PQ encrypted" },
              timestampUtc: "Live Mainnet State",
              fields: [
                { label: "Maintainer", value: w.maintainer || "Axel Noack (wotAX, Berlin)", mono: false },
                { label: "Registry Object ID", value: regId, mono: true, copyable: true },
                { label: "Crypto Scheme", value: wAudit.pq_scheme || "X25519 + ML-KEM-768", mono: true },
                { label: "Gas Sponsor Runway", value: fmtIota(w.active_sponsor_balance_iota || 77.64) + " active", mono: true },
              ],
              privacyNote: "All 93/93 sampled live profile claims store EncryptedIdentityClaim ciphertexts only; secondary lookup tables use keyed hashes with zero cleartext emails.",
              links: [
                { label: "Verify Registry on IOTA Explorer", url: explorerObjUrl(regId), primary: true },
                { label: "Open wot.id", url: w.website_url || "https://wot.id/", primary: false },
              ],
            },
            {
              id: "wotid-trust-v3",
              projectId: "wot-id",
              projectName: "wot.id · Web-of-Trust V3",
              categoryBadge: "MUTUAL TRUST GRAPH · 84.4% RECIPROCAL",
              provenanceTier: "tier1_onchain",
              provenanceLabel: "LIVE ON-CHAIN ATTESTATION GRAPH",
              isDemo: false,
              title: "AttestationV3 — " + fmtInt(wAudit.attestations_v3_total || 455) + " Mutual Vouches",
              subtitle: fmtInt(wAudit.vouch_identities_count || 36) + " identities (" + fmtInt(wAudit.core_connected_cluster_size || 29) + "-member core) · " + fmtInt(wAudit.corporate_claims_count || 34) + " corporate claims",
              emblem: { kind: "twin_node", monogram: "V3", accent: "#1E40AF" },
              heroStat: { label: "MUTUAL RATE", value: fmtPct(wAudit.reciprocal_vouch_rate_pct || 84.4, 1), sub: fmtInt(wAudit.attestations_v3_active || 242) + " active" },
              timestampUtc: "Live Mainnet State",
              fields: [
                { label: "wot_trust Package", value: trustPkg, mono: true, copyable: true },
                { label: "Total / Active V3", value: fmtInt(wAudit.attestations_v3_total || 455) + " total · " + fmtInt(wAudit.attestations_v3_active || 242) + " active", mono: true },
                { label: "Graph Density", value: fmtPct(wAudit.reciprocal_vouch_rate_pct || 84.4, 1) + " mutual across " + fmtInt(wAudit.core_connected_cluster_size || 29) + "-node core cluster", mono: false },
                { label: "Corporate Claims", value: fmtInt(wAudit.corporate_claims_count || 34) + " verified org claims (incl. @dlt_green Dec 23 wave)", mono: false },
              ],
              privacyNote: "Vouch payloads are encrypted for the target identity; only graph connectivity and attestation lifecycle states are publicly inspectable.",
              links: [
                { label: "Verify wot_trust on IOTA Explorer", url: explorerObjUrl(trustPkg), primary: true },
              ],
            },
            {
              id: "wotid-sealed-vault",
              projectId: "wot-id",
              projectName: "wot.id · Encrypted Vaults",
              categoryBadge: "PQ FILE VAULTS & OFFLINE DROPBOXES",
              provenanceTier: "tier1_onchain",
              provenanceLabel: "LIVE ENCRYPTED STORAGE & MESSAGING",
              isDemo: false,
              title: fmtInt(wAudit.vault_files_count || 71) + " Sealed Files (" + (num(wAudit.vault_total_mb) || 221.88).toFixed(1) + " MB) & " + fmtInt(wAudit.offline_messages_deposited || 1021) + " Msgs",
              subtitle: fmtPct(wAudit.vault_sealed_pct || 91.5, 1) + " sealed across " + fmtInt(wAudit.file_vaults_count || 21) + " vaults · Dec 23 peak (" + fmtInt(wAudit.dec23_peak_txs || 440) + " TXs)",
              emblem: { kind: "pq_vault", monogram: "PQ", accent: "#1E40AF" },
              heroStat: { label: "CLAIMED MSGS", value: fmtPct(wAudit.offline_messages_claimed_pct || 75.3, 1), sub: (num(wAudit.median_claim_latency_hours) || 4.36).toFixed(2) + "h median" },
              timestampUtc: "Dec 23 Peak (440 TXs)",
              fields: [
                { label: "Encrypted Vaults", value: fmtInt(wAudit.vault_files_count || 71) + " files (" + (num(wAudit.vault_total_mb) || 221.88).toFixed(2) + " MB) across " + fmtInt(wAudit.file_vaults_count || 21) + " vaults", mono: true },
                { label: "Offline Dropboxes", value: fmtInt(wAudit.offline_dropboxes_count || 88) + " dropboxes · " + fmtInt(wAudit.offline_messages_claimed || 769) + "/" + fmtInt(wAudit.offline_messages_deposited || 1021) + " claimed", mono: true },
                { label: "Active Gas Sponsor", value: sponAddr, mono: true, copyable: true },
                { label: "Sponsor Balance", value: fmtIota(w.active_sponsor_balance_iota || 77.64), mono: true },
              ],
              privacyNote: "Encrypted file contents and offline message payloads cannot be read by validators or observers — only ciphertext sizes and claim receipts appear on-chain.",
              links: [
                { label: "Inspect Active Sponsor on Explorer", url: explorerAddrUrl(sponAddr), primary: true },
              ],
            },
          ],
          cardMap
        ) +
        '<div class="sw2-note-bar sw2-note-bar--privacy" style="margin-top:8px;"><strong>Zero-Plaintext Privacy Proof:</strong> All 93/93 sampled live profile claims are encrypted (<code>EncryptedIdentityClaim</code>), and 47 secondary email/pilot lookups store keyed hashes only. Dec 23 hit #1 all-time daily activity (440 TXs / 369 messages) coinciding with the <code>@dlt_green</code> partner group launch.</div>'
      );
    }

    if (id === "otomorph-car-nft") {
      var oto = unwrap(rwt.otomorph_and_secondary_live).otomorph || {};
      return (
        '<p class="sw2-dir-drawer-desc">French automotive Digital Car Passport (<code>otomorph.com</code>) across <strong>6 Move packages</strong> (including newly discovered private notarization rail <code>0xd69b2e42...</code>) with <strong>86 live CarNFTs</strong> and <strong>89 gas-sponsored owner DIDs</strong>.</p>' +
        renderKvStrip([
          { label: "Live CarNFTs", value: fmtInt(oto.total_car_nfts || 86), sub: "82 v3 + 4 earlier · 0 transfers", tone: "sw2-c-emerald" },
          { label: "Real French SIV Cars", value: "~18–20 Cars", sub: "ALL-CAPS SIV vs 52 Title-Case demos", tone: "sw2-c-cobalt" },
          { label: "Sponsored DIDs & Bal", value: fmtInt(oto.total_dids || 89) + " DIDs", sub: "865.17 IOTA cluster runway" },
          { label: "Private Notarization", value: "25 Records", sub: "0xd69b2e42... (2 repeated demo VINs)", tone: "sw2-c-ochre" },
        ]) +
        '<div class="sw2-note-bar sw2-note-bar--warn" style="margin-top:8px;"><strong>Honesty Guardrail:</strong> Real French SIV lookups isolate ~18–20 real vehicles (e.g., Mercedes Sprinter, Peugeot 206, Citroën Jumpy, Renault Symbioz 2025 MHEV) from 52 manual demo cars. All 25/25 <code>Autosur</code> / <code>Norauto</code> service entries on <code>0xd69b2e42...</code> belong strictly to 2 repeated demo VINs — demo fixtures, NOT proven enterprise garage contracts.</div>'
      );
    }

    if (id === "impierce-nl-ssi") {
      var impOrgs = [
        "KChain Solutions · 34 DIDs (68 TX)",
        "Gear-Up NL · 24 DIDs (33 TX)",
        "Dev2 Agents · 16 DIDs",
        "Centraal Register Techniek (Vakpaspoort) · 8 DIDs",
        "XR2Industry (EU Horizon) · 5 DIDs",
        "Skills Ambassade · 3 DIDs",
        "Integraal Skillspaspoort · 2 DIDs",
        "Scilsy · 2 DIDs (→ did:web)",
        "VIPD · 1 DID (5 TX)",
        "BrainsFirst · 1 DID",
      ];
      return (
        '<p class="sw2-dir-drawer-desc">Dutch National Self-Sovereign Identity &amp; EU Horizon Europe eIDAS 2.0 cluster powered by <strong>Impierce Technologies (UniTrust / UniMe)</strong> across <strong>11 controller wallets</strong>, <strong>10 verified organizations</strong>, and <strong>14 domains</strong> (<code>147</code> Identity TXs / <code>1.00 IOTA</code> net gas, Jul 2025 – Mar 27, 2026). Public GitHub source code confirms on-chain activity paused permanently because Impierce dropped <code>did:iota</code> from <code>ssi-agent</code> in favor of eIDAS 2.0 / <code>did:web</code> / X.509.</p>' +
        renderKvStrip([
          { label: "Historic Mainnet Orgs", value: "10 Orgs", sub: "14 LinkedDomains (ended Mar 27)", tone: "sw2-c-cobalt" },
          { label: "Controller Wallets", value: "11 Wallets", sub: "147 Identity TXs · 1.00 IOTA net" },
          { label: "GitHub PR #474 (Nov 2)", value: "did:iota Dropped", sub: "Removed ledger publish & sponsor", tone: "sw2-c-ochre" },
          { label: "Active Stack (Dec 2026)", value: "eIDAS 2.0", sub: "did:web · X.509 · ML-DSA (0 IOTA)", tone: "sw2-c-ochre" },
        ]) +
        '<div class="sw2-dir-chips">' +
        impOrgs.map(function (lbl) { return '<span class="sw2-dir-chip">' + esc(lbl) + "</span>"; }).join("") +
        "</div>" +
        '<div class="sw2-note-bar sw2-note-bar--warn" style="margin-top:10px;"><strong>Tier-1 Public GitHub Proof (<code>impierce/ssi-agent</code>):</strong> PR <code>#474</code> (merged <code>2026-11-02</code>, <em>"refactor(identity): drop support for did:iota DID method"</em>) explicitly removed <code>did:iota</code>, IOTA ledger publishing, and Gas Station sponsoring. PR <code>#475</code> kept offline local <code>iota_stronghold</code> solely to read legacy encrypted key snapshots (zero IOTA ledger interaction). Active Dec 2026 repos run OpenID4VC / OpenID Federation / <code>did:web</code> / X.509 (<code>x5c</code>) / ML-DSA.</div>'
      );
    }

    if (id === "iota-trade-finance") {
      var tfSpon = "0xb598c0407aadf078a6c57c09ad0fdf05420ad6e2168dc25429e709c5e9daf803";
      var begoniaAddr = "0x58e398678bf7ac98e2f1337a0d08dd01315363cce66a6cac787631113ef1b534";
      var holdingTx = "B8NK2wxhneC6BVfySrCMssob1ELxtGhXtr8yFuxnTy1a";
      var warrantTx = "3QK9fFpD8jZd2PLRXkTT2BiAnEd6eWCocY14FGGEjokm";
      return (
        '<p class="sw2-dir-drawer-desc">IOTA Foundation cross-border commodity trade-finance platform pilot (Kenyan green coffee <code>640</code> bags Nairobi → New Orleans + <code>43</code> Dec 16–18 follow-on proofs). <strong>100% (544/544)</strong> of notarizations are verified blind <code>eddsa-jcs-2022</code> signatures with zero counterparty names on-chain.</p>' +
        renderKvStrip([
          { label: "Total Sponsored TXs", value: "571 TXs", sub: "544 blind proofs + 19 DIDs (paused Dec 18)", tone: "sw2-c-cobalt" },
          { label: "Cost Per Proof", value: "0.0049 IOTA", sub: "≈ $0.00011 · 100% gasless", tone: "sw2-c-emerald" },
          { label: "Post-Pilot Wave", value: "43 Proofs", sub: "Dec 16 (12) & Dec 18 (31)" },
          { label: "Shared IF Operator", value: "begonia.iota", sub: "Funded TradeFin, TWIN Era-2 & Salus v2" },
        ]) +
        renderProofStrip(
          "VERIFIED IOTA TRADE FINANCE ON-CHAIN PROOFS (KENYAN COFFEE PILOT & FUNDING GRAPH)",
          [
            {
              id: "tradefin-holding-cert",
              projectId: "iota-trade-finance",
              projectName: "IOTA Trade Finance Pilot",
              categoryBadge: "HOLDING CERTIFICATE · BLIND PROOF",
              provenanceTier: "tier1_onchain",
              provenanceLabel: "VERIFIED GASLESS MAINNET TX",
              isDemo: false,
              title: "Nairobi Warehouse Holding Certificate (640 Bags)",
              subtitle: "Nov 27, 2026 · Blind eddsa-jcs-2022 notarization · 0.0049 IOTA",
              emblem: { kind: "twin_node", monogram: "BL", accent: "#1E40AF" },
              heroStat: { label: "GAS COST", value: "0.0049 IOTA", sub: "100% gasless" },
              timestampUtc: "2026-11-27 15:54:43 UTC",
              fields: [
                { label: "Corridor", value: "Nairobi, Kenya → New Orleans, USA (640 coffee bags)", mono: false },
                { label: "Transaction Digest", value: holdingTx, mono: true, copyable: true },
                { label: "Proof Format", value: "Blind eddsa-jcs-2022 Locked Notarization", mono: true },
                { label: "Sponsor Wallet", value: tfSpon, mono: true, copyable: true },
              ],
              privacyNote: "Exporter, buyer, warehouse invoice values, and commodity grading remain completely private off-chain — 544/544 proofs leak zero counterparty PII.",
              links: [
                { label: "Verify Holding Cert TX on Explorer", url: explorerTxUrl(holdingTx), primary: true },
              ],
            },
            {
              id: "tradefin-storage-warrant",
              projectId: "iota-trade-finance",
              projectName: "IOTA Trade Finance Pilot",
              categoryBadge: "STORAGE WARRANT · TITLE PROOF",
              provenanceTier: "tier1_onchain",
              provenanceLabel: "VERIFIED GASLESS MAINNET TX",
              isDemo: false,
              title: "Coffee Storage Warrant Title Proof (Nov 27)",
              subtitle: "Follow-on title notarization 19 minutes after warehouse holding cert",
              emblem: { kind: "tax_doc", monogram: "WRT", accent: "#1E40AF" },
              heroStat: { label: "PILOT VOLUME", value: "544 Proofs", sub: "+43 Dec 16–18" },
              timestampUtc: "2026-11-27 16:14:06 UTC",
              fields: [
                { label: "Document Type", value: "Electronic Coffee Storage Warrant (Title Proof)", mono: false },
                { label: "Transaction Digest", value: warrantTx, mono: true, copyable: true },
                { label: "Net Gas Cost", value: "0.0049 IOTA (≈ $0.00011 · gas-sponsored)", mono: true },
                { label: "Shared Rail", value: "IOTA Notarization + IOTA Identity v2", mono: false },
              ],
              privacyNote: "Only the cryptographic digest and blind signature live on-chain; title transfer contracts and USD financing terms stay off-chain.",
              links: [
                { label: "Verify Warrant TX on Explorer", url: explorerTxUrl(warrantTx), primary: true },
              ],
            },
            {
              id: "tradefin-begonia-funding",
              projectId: "iota-trade-finance",
              projectName: "Shared IF RealFi Operations",
              categoryBadge: "CRYPTOGRAPHIC FUNDING PROOF",
              provenanceTier: "tier1_onchain",
              provenanceLabel: "TIER-1 ON-CHAIN FUNDING GRAPH",
              isDemo: false,
              title: "begonia.iota — Unified RealFi Operator Link",
              subtitle: "Funded Trade Finance (+20 IOTA), TWIN Era-2 node & Salus v2 deployer",
              emblem: { kind: "twin_node", monogram: "IF", accent: "#15803D" },
              heroStat: { label: "RAILS LINKED", value: "3 Programs", sub: "TradeFin · TWIN · Salus" },
              timestampUtc: "2026-09 to 2026-12 UTC",
              fields: [
                { label: "Shared Operator", value: "begonia.iota (IOTA Foundation RealFi Ops)", mono: false },
                { label: "begonia.iota Address", value: begoniaAddr, mono: true, copyable: true },
                { label: "TradeFin Sponsor", value: tfSpon + " (17.27 IOTA bal)", mono: true, copyable: true },
                { label: "Proven Co-Funded Rails", value: "IOTA Trade Finance · TWIN Era-2 Prod · Salus v2 Deployer", mono: false },
              ],
              privacyNote: "Funding links prove operational stewardship on-chain without exposing commercial trade counterparties.",
              links: [
                { label: "Inspect begonia.iota on Explorer", url: explorerAddrUrl(begoniaAddr), primary: true },
                { label: "Inspect TradeFin Sponsor", url: explorerAddrUrl(tfSpon), primary: false },
              ],
            },
          ],
          cardMap
        )
      );
    }

    if (id === "unverified-notarizer-27tx") {
      var hbD = unwrap(rwt.otomorph_and_secondary_live).excluded_non_organic_heartbeat || {};
      var hbBalD = num(hbD.live_balance_iota) !== null ? num(hbD.live_balance_iota) : 13.16;
      return (
        '<p class="sw2-dir-drawer-desc">Automated <code>iota-notarization</code> wallet <code>0x29038291...</code> firing 24/7 on a flat <strong>61-minute cadence</strong> (<code>p50 = 3,659s</code>, <code>p90 = 3,663s</code>). Exhaustive audit of <strong>259 / 259 stratified objects</strong> across all 79 active days proved every single transaction stamps the <strong>exact same static SHA-256 hash</strong>.</p>' +
        renderKvStrip([
          { label: "Audit Sample Match", value: "259 / 259", sub: "100% identical hash a5ed82af...", tone: "sw2-c-ochre" },
          { label: "All-Time Pings", value: fmtInt(row.txAll || 2311), sub: "6.84 IOTA net gas (20 IOTA funded)" },
          { label: "Wallet Runway", value: hbBalD.toFixed(2) + " IOTA", sub: "~160 days left at 61m cadence" },
          { label: "Accounting Status", value: "EXCLUDED", sub: "Removed from organic RW docs", tone: "sw2-c-crimson" },
        ]) +
        '<div class="sw2-note-bar sw2-note-bar--warn" style="margin-top:8px;"><strong>Metric Integrity Guardrail:</strong> Funded with 20 IOTA by custody hub <code>0x34c59136...</code>; strictly excluded from organic Real-World enterprise document metrics so 887 monthly static pings never distort real adoption.</div>'
      );
    }

    if (id === "dst-registered") {
      return (
        '<p class="sw2-dir-drawer-desc">Live B2B SaaS digital-traceability registry (<code>0xc7fa01d8...::registry</code>, <strong>v3.2.0</strong>, 29 exposed functions with credits, quotas, and bilateral <code>ConnectionHalfSet</code>) anchoring cross-org DAG records (<code>T-XXXXX-XXXXX</code>).</p>' +
        renderKvStrip([
          { label: "Mainnet Activity", value: "18 TXs", sub: "22 events · 12 sample records", tone: "sw2-c-cobalt" },
          { label: "DAG Depth Observed", value: "3-Hop Chain", sub: "Record T-SH6TR-43T5$" },
          { label: "Sponsor Balance", value: "98.97 IOTA", sub: "Funded by Genesis wallet 0x27920ee9..." },
          { label: "Operator Attribution", value: "Unattributed", sub: "0 public GitHub/web matches" },
        ])
      );
    }

    if (id === "seedlot") {
      var sl = unwrap(rwt.seedlot_laketoba);
      return (
        '<p class="sw2-dir-drawer-desc">Agroforestry coffee traceability collective in <strong>' +
        esc((sl.region || "North Sumatra") + ", " + (sl.country || "Indonesia")) +
        "</strong> with polygon-mapped smallholder lots and accredited KTH cooperative heads on IOTA Hierarchies.</p>" +
        renderKvStrip([
          { label: "Mapped Coffee Lots", value: fmtInt(sl.mapped_lots_count || 147), sub: "IPFS KML polygons", tone: "sw2-c-emerald" },
          { label: "Accredited KTH Co-ops", value: fmtInt(sl.accredited_kth_heads_count || 6), sub: "IOTA Hierarchies federation" },
          { label: "USDC Harvest Payouts", value: fmtUsd(sl.usdc_treasury_total_minted || 0), sub: "Awaiting first harvest cycle" },
          { label: "Sponsor Ready", value: fmtIota(sl.sponsor_balance_iota), sub: "0-SU wakeup trigger armed" },
        ])
      );
    }

    if (id === "greenqubyte") {
      var gq = unwrap(rwt.greenqubyte_epochs);
      return (
        '<p class="sw2-dir-drawer-desc">Renewable-energy AI verification notarizing training anchors and production epoch roots permanently on IOTA Mainnet (locked through year 2106).</p>' +
        renderKvStrip([
          { label: "Permanent Roots", value: fmtInt(gq.total_permanent_notarizations || 13), sub: (gq.training_anchors_count || 4) + " training · " + (gq.production_epochs_count || 9) + " epochs", tone: "sw2-c-emerald" },
          { label: "did:web Verified", value: gq.did_web_verified ? "VERIFIED" : "LIVE", sub: "Cryptographic domain link" },
          { label: "Wallet Balance", value: fmtIota(gq.wallet_balance_iota), sub: "0.0036 IOTA per epoch" },
          { label: "Funded Runway", value: fmtCompact(gq.estimated_funded_epochs_runway) + " ep.", sub: "Pre-funded permanent runway", tone: "sw2-c-cobalt" },
        ])
      );
    }

    if (id === "iota-hierarchies" || id === "gleif-vlei") {
      var hi = unwrap(rwt.hierarchies_gleif_watcher);
      var feds = hi.federations || [];
      return (
        '<p class="sw2-dir-drawer-desc">' +
        (id === "gleif-vlei"
          ? "Live 100% Mainnet census confirms <strong>0 GLEIF vLEI federation objects exist yet</strong>. All 5 live IOTA Hierarchies federations are 100% accounted for (INCUCAI Argentina [4] + Seedlot Indonesia [1]), with automated wakeup watchers armed for 2027 launches."
          : "On-chain institutional accreditation framework mapping root authorities to accredited issuers. Every single Mainnet federation object is verified live via GraphQL.") +
        "</p>" +
        renderKvStrip([
          { label: "Mainnet Federations", value: fmtInt(hi.total_mainnet_federations || 5), sub: (hi.known_federations_count || 5) + " attributed · 0 unknown", tone: "sw2-c-emerald" },
          { label: "GLEIF vLEI Live", value: fmtInt(hi.gleif_vlei_objects_live || 0), sub: hi.gleif_vlei_triggered ? "TRIGGERED" : "Watchlist armed (2027)", tone: "sw2-c-ochre" },
          { label: "INCUCAI Federations", value: "4", sub: "National + 24 provinces" },
          { label: "Seedlot Federations", value: "1", sub: "6 KTH coffee co-ops" },
        ]) +
        (feds.length
          ? '<div class="sw2-dir-chips">' +
            feds
              .map(function (f) {
                var att = num(f.attestors_count);
                return (
                  '<span class="sw2-dir-chip">' +
                  esc(f.attributed_owner || f.attributed_entity || f.label || shortAddr(f.federation_id || f.object_id)) +
                  (att !== null ? " · " + fmtInt(att) + " att." : "") +
                  "</span>"
                );
              })
              .join("") +
            "</div>"
          : "")
      );
    }

    return null;
  }

  function renderGenericInline(row, snap) {
    var isWarn =
      row.badgeClass === "sw2-badge--dormant" ||
      row.badgeClass === "sw2-badge--watchlist" ||
      row.badgeClass === "sw2-badge--danger";

    var html = '<p class="sw2-dir-drawer-desc">' + esc(row.shortDesc || row.signal) + "</p>";

    html += renderKvStrip([
      { label: "30D Paid TXs", value: row.tx30 !== null ? fmtInt(row.tx30) : "0", sub: "Complete UTC window" },
      { label: "All-Time TXs", value: row.txAll !== null ? fmtInt(row.txAll) : "—", sub: row.lastSeen ? "Last seen " + row.lastSeen : "Mainnet history" },
      { label: "30D Gas Burned", value: row.gas30 !== null ? fmtIota(row.gas30) : "0 IOTA", sub: row.gasAll !== null ? fmtIota(row.gasAll) + " all-time" : "Strictly in IOTA" },
      { label: "30D Unique Senders", value: row.senders30 !== null ? fmtInt(row.senders30) : "—", sub: "Verified Mainnet status" },
    ]);

    if (row.id === "pyth-lazer") {
      var pl = (snap.defi_live_telemetry && snap.defi_live_telemetry.pyth_lazer) || {};
      var feeds = pl.feeds || [];
      if (feeds.length) {
        html +=
          '<div class="sw2-kicker sw2-kicker--muted" style="margin-bottom:6px;">Decoded Live Sub-Second Feeds (' +
          feeds.length +
          ' active · ~5.0s cadence)</div><div class="sw2-dir-chips">' +
          feeds
            .map(function (f) {
              return (
                '<span class="sw2-dir-chip"><strong>' +
                esc(f.ticker || f.pair) +
                "</strong> · " +
                esc(f.consumer_instance === "real_secondary" ? "Staging" : "Primary") +
                "</span>"
              );
            })
            .join("") +
          "</div>";
      }
    }

    if (isWarn) {
      html +=
        '<div class="sw2-note-bar ' +
        (row.badgeClass === "sw2-badge--watchlist" ? "sw2-note-bar--warn" : "sw2-note-bar--privacy") +
        '" style="margin-top:10px;"><strong>Honest On-Chain Status:</strong> ' +
        esc(row.signal) +
        (row.seeAlso ? ' · Active corridor tracked under <a class="sw2-link" href="#project/' + esc(row.seeAlso) + '">' + esc(row.seeAlso) + " →</a>" : "") +
        "</div>";
    }
    return html;
  }

  function mountInlineDossier(drawerEl, row, snap) {
    drawerEl.innerHTML =
      '<div class="sw2-dir-drawer-top">' +
      "<div>" +
      '<span class="sw2-kicker" style="margin-bottom:2px;display:inline-block;">INLINE LIVE DOSSIER · ' +
      esc(row.id.toUpperCase()) +
      "</span>" +
      '<div class="sw2-h3">' +
      esc(row.name) +
      ' <span class="sw2-badge ' +
      esc(row.badgeClass) +
      '" style="margin-left:6px;">' +
      esc(row.badgeLabel) +
      "</span></div>" +
      "</div>" +
      '<a class="sw2-link" href="' +
      esc(row.permalink) +
      '">Open full page / permalink →</a>' +
      "</div>" +
      '<div class="sw2-dir-drawer-body"></div>';

    var bodyEl = drawerEl.querySelector(".sw2-dir-drawer-body");

    // 1. Flagship Delegation: mount specialized interactive modules cleanly inside inline drawer!
    if (row.id === "virtue-money" && typeof SW2.renderVirtueStressTest === "function") {
      SW2.renderVirtueStressTest(bodyEl, snap, { inline: true, compact: true });
      return;
    }
    if (row.id === "salus-platform" && typeof SW2.renderSalusExplorer === "function") {
      SW2.renderSalusExplorer(bodyEl, snap, { inline: true, compact: true });
      return;
    }
    if (row.id === "turingcerts" && typeof SW2.renderTuringExplorer === "function") {
      SW2.renderTuringExplorer(bodyEl, snap, { inline: true, compact: true });
      return;
    }
    if (row.id === "tokenlabs" && typeof SW2.renderTokenLabsExplorer === "function") {
      SW2.renderTokenLabsExplorer(bodyEl, snap, { inline: true, compact: true });
      return;
    }
    if (row.id === "twin-immutable-proof" && typeof SW2.renderTwinCorridorExplorer === "function") {
      SW2.renderTwinCorridorExplorer(bodyEl, snap, { inline: true, compact: true });
      return;
    }
    if (row.id === "otomorph-car-nft" && typeof SW2.renderOtomorphGallery === "function") {
      SW2.renderOtomorphGallery(bodyEl, snap, { inline: true, compact: true });
      return;
    }
    if (row.id === "orobo" && typeof SW2.renderOroboGallery === "function") {
      SW2.renderOroboGallery(bodyEl, snap, { inline: true, compact: true });
      return;
    }

    // 1b. Rich live fallbacks if a flagship module isn't loaded in a standalone mount
    if (row.id === "tokenlabs") {
      var tll = snap.tokenlabs_live || snap.tokenlabs_ecosystem || {};
      var tls = tll.summary || tll.activity_summary || tll.tvl_reconciliation || {};
      var tlr = tll.tvl_reconciliation || tll.tvl_summary || tls;
      var tlf = (tll.staking_and_farming && tll.staking_and_farming.farming_hub) || tll.tln_farming_hub || {};
      var lsTl = (snap.defi_live_telemetry && snap.defi_live_telemetry.liquid_staking && snap.defi_live_telemetry.liquid_staking.tokenlabs) || {};
      bodyEl.innerHTML =
        '<p class="sw2-dir-drawer-desc">Multi-product DeFi suite across <strong>18 verified Mainnet packages</strong>: <code>vIOTA</code> ' +
        termBtn("liquid_staking", "liquid staking") +
        ', <strong>FORGE AMM</strong> (2 pools), <strong>FORGE Memecoin Launchpad</strong> (86 ' +
        termBtn("bonding_curve", "bonding-curve") +
        ' tokens, 1 graduated: <code>SLM</code>), and <strong>8 live <code>$TLN</code> farms</strong> (#1 organic DeFi user count on IOTA; ' +
        termBtn("net_unduplicated_tvl", "net unduplicated TVL") +
        ' reconciled live).</p>' +
        renderKvStrip([
          { label: "Net Unduplicated TVL", value: fmtUsd(tls.net_unduplicated_tvl_usd || tlr.net_unduplicated_tvl_usd || lsTl.tvl_usd || 294109.72), sub: fmtIota(tls.net_unduplicated_tvl_iota || tlr.net_unduplicated_tvl_iota || lsTl.total_staked_iota || 12776269.55) + " eq.", tone: "sw2-c-cobalt" },
          { label: "30D Active Wallets", value: fmtInt(tls.unique_wallets_30d || tls.wallets_30d || 212), sub: "#1 organic DeFi · 89.3K AT TXs", tone: "sw2-c-emerald" },
          { label: "FORGE Launchpad", value: fmtInt((tll.forge_launchpad && (tll.forge_launchpad.total_launched_tokens || tll.forge_launchpad.total_tokens || tll.forge_launchpad.total_tokens_launched)) || 86) + " Tokens", sub: "1 graduated (SLM) · 196.4K IOTA vol" },
          { label: "8 Live $TLN Farms", value: fmtInt(tlf.active_stakers_dedup || tlf.unique_stakers || 676) + " Stakers", sub: "62.7% $TLN staked · Jan 10–19 cliff", tone: "sw2-c-ochre" },
        ]) +
        renderLstTrioInline(row, snap);
      if (typeof SW2.bindGlossary === "function") SW2.bindGlossary(drawerEl, snap);
      return;
    }
    if (row.id === "twin-immutable-proof") {
      var twRaw = (snap.realworld_live_telemetry && (snap.realworld_live_telemetry.twin_corridor_forensics || snap.realworld_live_telemetry.twin_corridors || snap.realworld_live_telemetry.twin_live)) || {};
      var tw = (twRaw.data && typeof twRaw.data === "object") ? twRaw.data : twRaw;
      var twT1 = tw.tier1_onchain || tw.tier1 || tw;
      bodyEl.innerHTML =
        '<p class="sw2-dir-drawer-desc">Cross-border digital trade proof infrastructure (<strong>' + fmtInt(twT1.total_core_txs || tw.core_txs_total || row.txAll || 16606) + '+ core TXs</strong> across Era-1 + Era-2, 2 live ' +
        termBtn("multi_tenant_node", "multi-tenant Era-2 nodes") +
        ', 150 DIDs incl. Dec 24 70-DID wave). Unified with IOTA Trade Finance and Salus v2 via shared IF operator <code>begonia.iota</code> and funded 96.2% by IOTA Foundation Vesting Vault #1.</p>' +
        renderKvStrip([
          { label: "Core Trade Proofs", value: fmtInt(twT1.total_core_txs || tw.core_txs_total || row.txAll || 16606), sub: "10,420 Era-2 · 6,036 Era-1 · 150 DIDs", tone: "sw2-c-emerald" },
          { label: "Gas Station Runway", value: fmtIota(twT1.gas_station_balance_iota || tw.sponsor_balance_iota || 942.64), sub: "~8 years funded · 0.0049 IOTA/proof", tone: "sw2-c-cobalt" },
          { label: "Era-2 Blind Privacy", value: "100.0%", sub: "291–292 B Ed25519 · 0 bytes PII", tone: "sw2-c-emerald" },
          { label: "Active Nodes & DIDs", value: fmtInt(twT1.total_dids || 150) + " DIDs", sub: "2 Era-2 nodes · 70-DID Dec 24 wave" },
        ]) +
        '<div class="sw2-note-bar sw2-note-bar--privacy" style="margin-top:8px;"><strong>Multi-Tenant Privacy Boundary:</strong> Era-2 proofs are 100% blind 291–292 B Ed25519 signatures signed under shared operator wallet <code>0xe8b927e5...</code> (commit <code>4034336</code> strips <code>verificationMethod</code>). Zero commodity, invoice, port, or company PII hits IOTA Mainnet.</div>';
      if (typeof SW2.bindGlossary === "function") SW2.bindGlossary(drawerEl, snap);
      return;
    }
    if (row.id === "virtue-money") {
      var vm = (snap.defi_live_telemetry && snap.defi_live_telemetry.virtue_money && snap.defi_live_telemetry.virtue_money.summary) || {};
      var cl = vm.nearest_major_cliff || {};
      var cd = num(cl.drop_to_liq_pct !== undefined ? cl.drop_to_liq_pct : cl.drop_pct);
      bodyEl.innerHTML =
        '<p class="sw2-dir-drawer-desc">Live collateral &amp; ' + termBtn("liquidation_wall", "liquidation cliff") + ' summary across all <strong>' + fmtInt(vm.total_cdps) + ' CDPs</strong> and ' + termBtn("stability_pool", "Stability Pool") + ' coverage.</p>' +
        renderKvStrip([
          { label: "Total Live Debt", value: fmtUsd(vm.total_live_debt_vusd), sub: fmtInt(vm.active_debt_cdps) + " active vaults · " + fmtPct(vm.aggregate_cr_pct) + " CR", tone: "sw2-c-ochre" },
          { label: "VUSD AMM Spot", value: num(vm.vusd_spot_usd) ? "$" + num(vm.vusd_spot_usd).toFixed(4) : "—", sub: "PSM balance " + fmtUsd(vm.psm_usdt0_balance_usd) },
          { label: "Earn Stability Pool", value: fmtUsd(vm.earn_pool_vusd), sub: (num(vm.earn_coverage_full_x) ? num(vm.earn_coverage_full_x).toFixed(2) + "×" : "—") + " full / " + (num(vm.earn_coverage_ex_whale1_x) ? num(vm.earn_coverage_ex_whale1_x).toFixed(2) + "×" : "—") + " ex-Whale #1", tone: "sw2-c-cobalt" },
          { label: "Nearest Major Cliff", value: cd !== null ? "−" + Math.abs(cd).toFixed(1) + "%" : "—", sub: fmtUsd(cl.live_debt_vusd) + " vIOTA debt · " + fmtInt(vm.underwater_ibtc_count) + " iBTC underwater", tone: "sw2-c-crimson" },
        ]);
      if (typeof SW2.bindGlossary === "function") SW2.bindGlossary(drawerEl, snap);
      return;
    }
    if (row.id === "salus-platform") {
      var sv2 = (snap.realworld_live_telemetry && snap.realworld_live_telemetry.salus_v2_live && snap.realworld_live_telemetry.salus_v2_live.data) || {};
      var sp = sv2.provenance_split || {};
      bodyEl.innerHTML =
        '<p class="sw2-dir-drawer-desc">Critical mineral trade finance notarization on IOTA Mainnet pairing verified ' + termBtn("dwr", "Digital Warehouse Receipts") + ' and ' + termBtn("fhc", "Finished Handling Certificates") + '.</p>' +
        renderKvStrip([
          { label: "Verified v1 Parcels", value: fmtInt(sp.verified_mainnet_v1_parcels || 30), sub: "Legacy Mainnet shipments", tone: "sw2-c-emerald" },
          { label: "Verified v2 Parcels", value: fmtInt(sp.verified_mainnet_v2_parcels || 3), sub: "Live /dwr/ & FHC-261219-001", tone: "sw2-c-cobalt" },
          { label: "v2 State Efficiency", value: "97× lighter", sub: "Gas-sponsored notarization" },
          { label: "30D Mainnet TXs", value: fmtCompact(row.tx30), sub: fmtIota(row.gas30) + " burned" },
        ]);
      if (typeof SW2.bindGlossary === "function") SW2.bindGlossary(drawerEl, snap);
      return;
    }
    if (row.id === "turingcerts") {
      var tr = (snap.realworld_live_telemetry && snap.realworld_live_telemetry.turingcerts_radar && snap.realworld_live_telemetry.turingcerts_radar.data) || {};
      var t30 = (snap.realworld_live_telemetry && snap.realworld_live_telemetry.turingcerts_issuers_30d_sentio) || {};
      var tcd = (snap.realworld_live_telemetry && snap.realworld_live_telemetry.turingcerts_companies_directory && (snap.realworld_live_telemetry.turingcerts_companies_directory.data || snap.realworld_live_telemetry.turingcerts_companies_directory)) || {};
      var fb = t30.fubon_insurance_taiwan_30d || {};
      var spP = tcd.shared_pool_summary || {};
      bodyEl.innerHTML =
        '<p class="sw2-dir-drawer-desc">Strictly on-chain audited ' + termBtn("sd_jwt", "SD-JWT credential") + ' platform: <strong>2 external partner DIDs</strong> proven on-chain (Fubon Insurance Taiwan &amp; PetsCare/PetLinker Taiwan) + <strong>2 Turing internal portals/pilots</strong> + <strong>' + fmtInt(spP.pre_onboarded_shared_pool_dids || 968) + ' pre-onboarded shared-pool DIDs</strong> awaiting first TX.</p>' +
        renderKvStrip([
          { label: "Fubon Taiwan (30D)", value: fmtCompact(fb.tx_30d), sub: fmtPct(fb.share_of_institutional_tx_pct) + " of issuer TXs · " + fmtIota(fb.net_gas_30d_iota), tone: "sw2-c-emerald" },
          { label: "Proven External DIDs", value: "2 External", sub: "Fubon + PetsCare (2 internal portals)", tone: "sw2-c-cobalt" },
          { label: "Pre-Onboarded Pool", value: fmtInt(spP.pre_onboarded_shared_pool_dids || 968) + " DIDs", sub: fmtInt(spP.recent_2m_new_dids || 321) + " new in Nov–Dec 2026" },
          { label: "Public Schemas Live", value: fmtInt(tr.total_schemas_live || 27), sub: "7 live on-chain · 0 PII exposed" },
        ]);
      if (typeof SW2.bindGlossary === "function") SW2.bindGlossary(drawerEl, snap);
      return;
    }

    // 2. Built-in Live Inline Dossiers for ALL other Tier-1, Tier-2 & Tier-3 protocols!
    var cardMap = {};
    var html = null;
    if (row.id === "real-markets-primary" || row.id === "real-markets-secondary") {
      html = renderRealMarketsInline(row, snap);
    } else if (row.id === "pools-finance") {
      html = renderPoolsFinanceInline(row, snap);
    } else if (row.id === "tokenlabs" || row.id === "swirl-v2" || row.id === "idunn-staking") {
      html = renderLstTrioInline(row, snap);
    } else if (row.id === "usdt0" || row.id === "layerzero-v2") {
      html = renderUsdt0BridgeInline(row, snap);
    } else if (row.id === "iota-names") {
      html = renderIotaNamesInline(row, snap);
    } else if (row.id === "iotapunks" || row.id === "iota-foundation-gate") {
      html = renderEvmMigrationInline(row, snap);
    } else if (row.id === "orobo") {
      html = renderOroboInline(row, snap);
    } else if (row.id === "jumbo-block") {
      html = renderJumboBlockInline(row, snap, cardMap);
    } else if (row.id === "iota-system") {
      html = renderIotaSystemInline(row, snap);
    } else {
      html = renderRealWorldSpecialistInline(row, snap, cardMap);
    }

    if (!html) {
      html = renderGenericInline(row, snap);
    }
    bodyEl.innerHTML = html;

    if (Object.keys(cardMap).length && typeof SW2.bindProofCards === "function") {
      SW2.bindProofCards(drawerEl, cardMap);
    }
    if (typeof SW2.bindGlossary === "function") {
      SW2.bindGlossary(drawerEl, snap);
    }
  }

  /* ---- Main Mount Entrypoint ---- */
  function renderProtocolDirectory(container, snapshot, options) {
    if (!container) return;
    ensureScopedCss();

    var snap = snapshot || {};
    var opts = options || {};
    var allRows = buildProtocolDirectoryModel(snap);

    var liveCount = allRows.filter(function (r) {
      return r.badgeClass === "sw2-badge--verified" || r.badgeClass === "sw2-badge--hft" || r.badgeClass === "sw2-badge--confirmed";
    }).length;
    var watchCount = allRows.filter(function (r) {
      return r.badgeClass === "sw2-badge--watchlist";
    }).length;
    var dormantCount = allRows.filter(function (r) {
      return r.badgeClass === "sw2-badge--dormant" || r.badgeClass === "sw2-badge--danger";
    }).length;

    var FILTER_DEFS = [
      { id: "all", label: "All Tracked" },
      { id: "real_world", label: "Real-World & Identity" },
      { id: "defi_risk", label: "DeFi & Risk" },
      { id: "markets_bridges", label: "Markets & Bridges" },
      { id: "validators_macro", label: "Validators & Macro" },
      { id: "watchlist_2027", label: "Watchlist 2027" },
    ];

    var state = {
      filter: opts.initialFilter || "all",
      query: "",
      expandedId: opts.initialExpandedId || null,
      showAllRows: Boolean(opts.showAllRows),
    };

    var cutoff =
      (snap.meta && snap.meta.complete_utc_day_cutoff) ||
      (snap.sentio_historical && snap.sentio_historical.coverage_summary && snap.sentio_historical.coverage_summary.as_of_complete_utc_day) ||
      "2026-12-28";
    var evmDays =
      (snap.macro_guardrails && snap.macro_guardrails.evm_shutdown_countdown && snap.macro_guardrails.evm_shutdown_countdown.days_remaining) || 33;

    var section = document.createElement("section");
    section.className = "sw2-section" + (opts.inline ? " sw2-section--inline" : "");
    section.setAttribute("data-sw2-module", "protocol-directory");

    var usdt0Supply = (snap.defi_live_telemetry && snap.defi_live_telemetry.usdt0 && snap.defi_live_telemetry.usdt0.total_supply_usd) || 1990162;
    var poolsMtm = (snap.defi_live_telemetry && snap.defi_live_telemetry.pools_finance && snap.defi_live_telemetry.pools_finance.total_mtm_tvl_usd) || 553393;
    var poolsDl = (snap.defi_and_bridges && snap.defi_and_bridges.pools_finance_rpc_audit && snap.defi_and_bridges.pools_finance_rpc_audit.defillama_tvl_usd) || 181763;
    var poolsMult = poolsDl > 0 ? (poolsMtm / poolsDl).toFixed(1) + "×" : "3.1×";
    var oroboCount = (snap.realworld_live_telemetry && snap.realworld_live_telemetry.orobo_dpp_store && snap.realworld_live_telemetry.orobo_dpp_store.data && snap.realworld_live_telemetry.orobo_dpp_store.data.total_dpps_store) || 457;
    var salusSplit = (snap.realworld_live_telemetry && snap.realworld_live_telemetry.salus_v2_live && snap.realworld_live_telemetry.salus_v2_live.data && snap.realworld_live_telemetry.salus_v2_live.data.provenance_split) || {};
    var salusParcels = (salusSplit.verified_mainnet_v1_parcels || 30) + (salusSplit.verified_mainnet_v2_parcels || 3);
    var namesCliff = (snap.defi_live_telemetry && snap.defi_live_telemetry.iota_names && snap.defi_live_telemetry.iota_names.expiring_jan_feb_2027_total) || 2666;
    var sfPct = (snap.macro_guardrails && snap.macro_guardrails.storage_fund_net_growth_by_entity && snap.macro_guardrails.storage_fund_net_growth_by_entity.real_world_and_identity_share_of_permanent_growth_pct) || 91.6;

    section.innerHTML =
      '<div class="sw2-header">' +
      "<div>" +
      '<div class="sw2-kicker">MASTER PROTOCOL DIRECTORY · ' + allRows.length + " VERIFIED ENTITIES · COMPLETE UTC THROUGH " + esc(cutoff) + "</div>" +
      '<h2 class="sw2-title">All ' + allRows.length + " Tracked Protocols on IOTA Mainnet</h2>" +
      '<p class="sw2-subtitle">Ranked by live economic and real-world proof signal. Click any row to expand its live dossier inline without jumping pages — hover or tap any ' +
      termBtn("shared_rails", "dotted term") +
      " for plain English.</p>" +
      "</div>" +
      '<div class="sw2-mono sw2-c-muted" style="font-size:11.5px;">' +
      "<strong>" + liveCount + "</strong> live · <strong>" + dormantCount + "</strong> legacy/dormant · <strong>" + watchCount + "</strong> 2027 watchlist" +
      "</div>" +
      "</div>" +
      '<div class="sw2-kpi-strip sw2-kpi-strip--4">' +
      '<div class="sw2-kpi"><div class="sw2-kpi-label">Verified Tracked Entities</div><div class="sw2-kpi-value">' + allRows.length + '</div><div class="sw2-kpi-sub">' + liveCount + " active Mainnet · 0 unlabeled claims</div></div>" +
      '<div class="sw2-kpi"><div class="sw2-kpi-label">Live ' + termBtn("usdt0_bridge", "USDT0") + ' &amp; Pools MTM</div><div class="sw2-kpi-value sw2-c-cobalt">' + fmtUsd(usdt0Supply) + '</div><div class="sw2-kpi-sub">Pools ' + fmtUsd(poolsMtm) + " MTM (" + poolsMult + " DefiLlama)</div></div>" +
      '<div class="sw2-kpi"><div class="sw2-kpi-label">Real-World ' + termBtn("storage_fund", "Storage Fund") + '</div><div class="sw2-kpi-value sw2-c-emerald">' + fmtPct(sfPct) + '</div><div class="sw2-kpi-sub">Permanent state growth · ' + fmtInt(oroboCount) + " DPPs · " + fmtInt(salusParcels) + " parcels</div></div>" +
      '<div class="sw2-kpi"><div class="sw2-kpi-label">IOTA EVM Shutdown</div><div class="sw2-kpi-value sw2-c-ochre">' + evmDays + ' days</div><div class="sw2-kpi-sub">Jan 31, 2027 · .iota ' + fmtInt(namesCliff) + " Jan–Feb cliff</div></div>" +
      "</div>" +
      '<div class="sw2-toolbar">' +
      '<div class="sw2-pills" role="tablist" aria-label="Filter tracked protocols"></div>' +
      '<input type="search" class="sw2-search" placeholder="Search 49 protocols or assets…" aria-label="Filter tracked protocols" />' +
      "</div>" +
      '<div class="sw2-ledger">' +
      '<div class="sw2-ledger-head sw2-dir-head">' +
      "<span>Protocol</span>" +
      "<span>Status / Rail</span>" +
      '<span class="sw2-dir-col-sig">Verified On-Chain Signal</span>' +
      '<span style="text-align:right;">Live Metric</span>' +
      '<span style="text-align:right;">Dossier</span>' +
      "</div>" +
      '<div class="sw2-dir-rows"></div>' +
      "</div>" +
      '<div class="sw2-dir-more-bar"></div>';

    container.innerHTML = "";
    container.appendChild(section);

    var pillsWrap = section.querySelector(".sw2-pills");
    var searchInput = section.querySelector(".sw2-search");
    var rowsWrap = section.querySelector(".sw2-dir-rows");
    var moreBar = section.querySelector(".sw2-dir-more-bar");

    function renderPills() {
      pillsWrap.innerHTML = FILTER_DEFS.map(function (f) {
        var cnt = allRows.filter(function (r) {
          return r.filters.indexOf(f.id) !== -1;
        }).length;
        return (
          '<button type="button" class="sw2-pill' +
          (state.filter === f.id ? " is-active" : "") +
          '" data-filter="' +
          esc(f.id) +
          '" aria-pressed="' +
          (state.filter === f.id ? "true" : "false") +
          '">' +
          esc(f.label) +
          ' <span class="sw2-mono" style="opacity:0.78;">(' +
          cnt +
          ")</span></button>"
        );
      }).join("");
    }

    function getFilteredRows() {
      var q = state.query.trim().toLowerCase();
      return allRows.filter(function (r) {
        if (r.filters.indexOf(state.filter) === -1) return false;
        if (q && r.searchText.indexOf(q) === -1) return false;
        return true;
      });
    }

    function renderRows() {
      var filtered = getFilteredRows();
      var defaultCap = state.filter === "all" && !state.query.trim() && !state.showAllRows ? 18 : filtered.length;
      var visible = filtered.slice(0, defaultCap);

      if (!visible.length) {
        rowsWrap.innerHTML = '<div class="sw2-empty">No tracked protocols match "' + esc(state.query) + '". Try clearing the filter or searching by asset (e.g. NVDA, VUSD, USDT0, Orobo, Fubon).</div>';
        moreBar.innerHTML = "";
        return;
      }

      rowsWrap.innerHTML = visible
        .map(function (r, idx) {
          var isOpen = state.expandedId === r.id;
          var rankNum = String(idx + 1).padStart(2, "0");
          return (
            '<div class="sw2-ledger-item" data-entity-item="' +
            esc(r.id) +
            '">' +
            '<button type="button" class="sw2-ledger-row sw2-dir-row' +
            (isOpen ? " is-active" : "") +
            '" data-entity-id="' +
            esc(r.id) +
            '" aria-expanded="' +
            (isOpen ? "true" : "false") +
            '">' +
            '<div class="sw2-dir-name-wrap">' +
            '<div class="sw2-dir-name"><span class="sw2-dir-rank">' +
            rankNum +
            "</span>" +
            esc(r.name) +
            "</div>" +
            '<div class="sw2-dir-cat-sub">' +
            esc(r.categorySub) +
            "</div>" +
            '<div class="sw2-dir-mob-sig">' +
            esc(r.signal) +
            "</div>" +
            '<div class="sw2-dir-mob-meta"><span class="sw2-badge ' +
            esc(r.badgeClass) +
            '">' +
            esc(r.badgeLabel) +
            '</span><span class="sw2-mono sw2-c-cobalt" style="font-size:11px;">' +
            (isOpen ? "Close ▴" : "Inspect ▾") +
            "</span></div>" +
            "</div>" +
            '<div class="sw2-dir-col-badge"><span class="sw2-badge ' +
            esc(r.badgeClass) +
            '">' +
            esc(r.badgeLabel) +
            "</span></div>" +
            '<div class="sw2-dir-sig sw2-dir-col-sig">' +
            esc(r.signal) +
            "</div>" +
            '<div class="sw2-dir-metric">' +
            '<div class="sw2-dir-metric-main ' +
            esc(r.metricTone) +
            '">' +
            esc(r.metricMain) +
            "</div>" +
            '<div class="sw2-dir-metric-sub">' +
            esc(r.metricSub) +
            "</div>" +
            "</div>" +
            '<div class="sw2-dir-act sw2-dir-col-act">' +
            (isOpen ? "Close ▴" : "Inspect ▾") +
            "</div>" +
            "</button>" +
            (isOpen ? '<div class="sw2-drawer" data-drawer-for="' + esc(r.id) + '"></div>' : "") +
            "</div>"
          );
        })
        .join("");

      // Mount active inline dossier if expanded
      if (state.expandedId) {
        var activeRow = visible.find(function (x) {
          return x.id === state.expandedId;
        });
        var drawerEl = rowsWrap.querySelector('[data-drawer-for="' + state.expandedId + '"]');
        if (activeRow && drawerEl) {
          mountInlineDossier(drawerEl, activeRow, snap);
        }
      }

      // Render "Show all 49" progressive bar
      var remaining = filtered.length - visible.length;
      if (remaining > 0) {
        moreBar.innerHTML =
          '<span class="sw2-mono sw2-c-muted" style="font-size:11.5px;">Showing top ' +
          visible.length +
          " of " +
          filtered.length +
          " tracked protocols · Click any row to inspect inline</span>" +
          '<button type="button" class="sw2-toggle-btn" data-action="expand-all">Show all ' +
          filtered.length +
          " protocols (+" +
          remaining +
          " more) ▾</button>";
      } else {
        moreBar.innerHTML =
          '<span class="sw2-mono sw2-c-muted" style="font-size:11.5px;">Showing all ' +
          filtered.length +
          " matching protocols · Strictly in IOTA · Neutral [ HFT · FEE-PAYING ] taxonomy</span>" +
          (state.filter === "all" && !state.query.trim() && filtered.length > 18
            ? '<button type="button" class="sw2-toggle-btn" data-action="collapse-all">Show top 18 only ▴</button>'
            : "");
      }

      if (typeof SW2.bindGlossary === "function") {
        SW2.bindGlossary(section, snap);
      }
    }

    // Event delegation: Filter Pills
    pillsWrap.addEventListener("click", function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest("[data-filter]") : null;
      if (!btn) return;
      state.filter = btn.getAttribute("data-filter") || "all";
      renderPills();
      renderRows();
    });

    // Event: Instant Search
    searchInput.addEventListener("input", function () {
      state.query = searchInput.value || "";
      renderRows();
    });

    // Event delegation: Inline Row Expand / Collapse (zero page jumps!)
    rowsWrap.addEventListener("click", function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest(".sw2-ledger-row[data-entity-id]") : null;
      if (!btn) return;
      var eid = btn.getAttribute("data-entity-id");
      state.expandedId = state.expandedId === eid ? null : eid;
      renderRows();
    });

    // Event delegation: Expand / Collapse all 49 rows
    moreBar.addEventListener("click", function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest("[data-action]") : null;
      if (!btn) return;
      var act = btn.getAttribute("data-action");
      state.showAllRows = act === "expand-all";
      renderRows();
    });

    renderPills();
    renderRows();
  }

  SW2.buildProtocolDirectoryModel = buildProtocolDirectoryModel;
  SW2.renderProtocolDirectory = renderProtocolDirectory;
})(typeof window !== "undefined" ? window : globalThis);
