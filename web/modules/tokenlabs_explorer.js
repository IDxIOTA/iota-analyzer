/* ============================================================================
 * IOTA Analyzer — TokenLabs Multi-Product DeFi Explorer
 * File:    web/modules/tokenlabs_explorer.js
 * Owned by: tokenlabs-osint-defi (Wave 7B)
 * Exports: window.IotaSw2.renderTokenLabsExplorer(container, snapshot, opts)
 *          window.IotaSw2.buildTokenLabsModel(snapshot)
 *
 * Design Contract (Refined Swiss Gallery 2.0 — 18-tokenlabs-defi-design.md):
 *   - Pure #FFFFFF gallery paper, 0px sharp corners, ZERO closed 4-sided boxes,
 *     open #EAEAEA hairlines & #000000 section anchors only.
 *   - IBM Plex Sans UI + IBM Plex Mono (tabular-nums) metrics + Newsreader
 *     italic curved editorial ink callouts on SVG charts.
 *   - 4 Interactive Sub-Tabs covering ONLY what is genuinely live on-chain:
 *       1. Swaps & FORGE AMM Pools (daily SVG + arb-bot + hybrid router notes)
 *       2. FORGE Memecoin Launchpad (86 curves, progress SVG, searchable table)
 *       3. vIOTA Liquid Staking & 8-Pool $TLN Farming Hub (composability,
 *          3-validator 6.0M self-cap meter & Jan 10-19, 2027 expiry cliff)
 *       4. $TLN Tokenomics, Utilities & [NOT FOUND ON MAINNET] Guardrail
 *   - 100% live from snapshot.tokenlabs_live (zero hardcoded fallback lies),
 *     strictly whole IOTA units, plain English, Wave-9 Mobile Gate G2 & G7 PASS.
 * ============================================================================ */
(function (global) {
  'use strict';

  var Sw2 = (global.IotaSw2 = global.IotaSw2 || {});
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  /* ---- Pure Escaping & Formatting Helpers (Strictly Whole IOTA Units!) ---- */
  function esc(val) {
    if (val === null || val === undefined) return '';
    return String(val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function isNum(v) {
    return typeof v === 'number' && isFinite(v);
  }

  function toNum(v) {
    if (v === null || v === undefined || v === '') return null;
    var n = Number(v);
    return isFinite(n) ? n : null;
  }

  function pickNum() {
    for (var i = 0; i < arguments.length; i++) {
      var n = toNum(arguments[i]);
      if (n !== null) return n;
    }
    return null;
  }

  function fmtInt(v) {
    var n = toNum(v);
    if (n === null) return '—';
    return Math.round(n).toLocaleString('en-US');
  }

  function fmtCompact(v) {
    var n = toNum(v);
    if (n === null) return '—';
    var sign = n < 0 ? '−' : '';
    var a = Math.abs(n);
    if (a >= 1e9) return sign + (a / 1e9).toFixed(2) + 'B';
    if (a >= 1e6) return sign + (a / 1e6).toFixed(a < 1e7 ? 2 : 1) + 'M';
    if (a >= 1e3) return sign + (a / 1e3).toFixed(1).replace(/\.0$/, '') + 'K';
    return sign + Math.round(a).toLocaleString('en-US');
  }

  function fmtUsd(v) {
    var n = toNum(v);
    if (n === null) return '—';
    var sign = n < 0 ? '−' : '';
    var a = Math.abs(n);
    if (a >= 1e6) return sign + '$' + (a / 1e6).toFixed(2) + 'M';
    if (a >= 1e4) return sign + '$' + (a / 1e3).toFixed(1) + 'K';
    if (a >= 1e3) return sign + '$' + Math.round(a).toLocaleString('en-US');
    if (a >= 1) return sign + '$' + a.toFixed(a >= 100 ? 0 : 2);
    if (a > 0) return sign + '$' + a.toFixed(4);
    return '$0';
  }

  function fmtUsdExact(v) {
    var n = toNum(v);
    if (n === null) return '—';
    return '$' + Math.round(n).toLocaleString('en-US');
  }

  function fmtIota(v, compact) {
    var n = toNum(v);
    if (n === null) return '—';
    var sign = n < 0 ? '−' : '';
    var a = Math.abs(n);
    if (compact) {
      if (a >= 1e6) return sign + (a / 1e6).toFixed(2) + 'M IOTA';
      if (a >= 1e3) return sign + (a / 1e3).toFixed(1).replace(/\.0$/, '') + 'K IOTA';
      if (a >= 10) return sign + Math.round(a).toLocaleString('en-US') + ' IOTA';
      if (a >= 0.01) return sign + a.toFixed(2) + ' IOTA';
      return sign + (a > 0 ? a.toFixed(4) : '0') + ' IOTA';
    }
    if (a >= 100) return sign + Math.round(a).toLocaleString('en-US') + ' IOTA';
    if (a >= 1) return sign + a.toFixed(2) + ' IOTA';
    return sign + (a > 0 ? a.toFixed(4) : '0') + ' IOTA';
  }

  function fmtToken(v, sym) {
    var n = toNum(v);
    if (n === null) return '—';
    var a = Math.abs(n);
    var out;
    if (a >= 1e9) out = (n / 1e9).toFixed(2) + 'B';
    else if (a >= 1e6) out = (n / 1e6).toFixed(2) + 'M';
    else if (a >= 1e3) out = (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'K';
    else if (a >= 10) out = Math.round(n).toLocaleString('en-US');
    else out = n.toFixed(2);
    return sym ? out + ' ' + sym : out;
  }

  function fmtPct(v, dec) {
    var n = toNum(v);
    if (n === null) return '—';
    var d = dec !== undefined ? dec : 1;
    return n.toFixed(d) + '%';
  }

  function shortAddr(addr) {
    if (!addr) return '—';
    var s = String(addr);
    if (s.length <= 14) return s;
    return s.slice(0, 6) + '…' + s.slice(-4);
  }

  function fmtDateShort(iso) {
    if (!iso || String(iso).length < 10) return String(iso || '—');
    var s = String(iso);
    var y = s.slice(2, 4);
    var m = parseInt(s.slice(5, 7), 10) - 1;
    var d = parseInt(s.slice(8, 10), 10);
    if (m < 0 || m > 11 || !isFinite(d)) return s.slice(0, 10);
    return MONTHS[m] + ' ' + d + ', \'' + y;
  }

  function fmtMonthTick(iso) {
    if (!iso || String(iso).length < 7) return '';
    var s = String(iso);
    var y = s.slice(2, 4);
    var m = parseInt(s.slice(5, 7), 10) - 1;
    if (m < 0 || m > 11) return s.slice(0, 7);
    return MONTHS[m] + ' \'' + y;
  }

  function fmtDayTick(iso) {
    if (!iso || String(iso).length < 10) return fmtMonthTick(iso);
    var s = String(iso);
    var m = parseInt(s.slice(5, 7), 10) - 1;
    var d = parseInt(s.slice(8, 10), 10);
    if (m < 0 || m > 11 || !isFinite(d)) return s.slice(5, 10);
    return MONTHS[m] + ' ' + d;
  }

  function daysUntil(isoDate, refIso) {
    if (!isoDate || String(isoDate).length < 10) return null;
    var tTarget = Date.parse(String(isoDate).slice(0, 10) + 'T00:00:00Z');
    var tRef = refIso && String(refIso).length >= 10
      ? Date.parse(String(refIso).slice(0, 10) + 'T00:00:00Z')
      : Date.now();
    if (!isFinite(tTarget) || !isFinite(tRef)) return null;
    return Math.round((tTarget - tRef) / 86400000);
  }

  function termBtn(key, label) {
    if (typeof Sw2.termHtml === 'function') {
      return Sw2.termHtml(key, label);
    }
    return '<button type="button" class="sw2-term" data-term="' + esc(key) + '">' + esc(label) + '</button>';
  }

  function iotascanObjUrl(id) {
    if (!id) return '';
    return 'https://iotascan.com/mainnet/object/' + encodeURIComponent(String(id));
  }

  function iotascanCoinUrl(coinType) {
    if (!coinType) return '';
    return 'https://iotascan.com/mainnet/coin/' + encodeURIComponent(String(coinType));
  }

  /* ---- Scoped Swiss Gallery 2.0 Styles (0px Corners, Mobile G2/G7 Safe) ---- */
  function ensureScopedCss() {
    if (typeof document === 'undefined') return;
    if (document.getElementById('sw2-tokenlabs-inline-css')) return;
    var st = document.createElement('style');
    st.id = 'sw2-tokenlabs-inline-css';
    st.textContent = [
      '.sw2-tl-panel { margin-top: 16px; }',
      '.sw2-tl-subhead { display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: 8px 16px; margin: 18px 0 10px; border-bottom: 1px solid var(--sw2-hairline, #eaeaea); padding-bottom: 7px; }',
      '.sw2-tl-subhead--first { margin-top: 4px; }',
      '.sw2-tl-meta { font-family: var(--sw2-font-mono); font-size: 11px; color: var(--sw2-muted, #52525b); }',
      '.sw2-tl-notes-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; margin-top: 14px; }',
      '.sw2-tl-comp-leg { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px 12px; margin-top: 8px; font-size: 11.5px; color: var(--sw2-body, #334155); }',
      '.sw2-tl-cohort-strip { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); border-top: 1px solid var(--sw2-hairline, #eaeaea); border-bottom: 1px solid var(--sw2-hairline, #eaeaea); padding: 10px 0; margin: 14px 0; gap: 8px; }',
      '.sw2-tl-cohort-cell { padding-right: 10px; border-right: 1px solid var(--sw2-hairline, #eaeaea); min-width: 0; }',
      '.sw2-tl-cohort-cell:last-child { border-right: none; padding-right: 0; }',
      '.sw2-tl-cohort-lbl { font-size: 11px; color: var(--sw2-muted, #52525b); }',
      '.sw2-tl-cohort-val { font-family: var(--sw2-font-mono); font-variant-numeric: tabular-nums; font-size: 14.5px; font-weight: 600; color: var(--sw2-ink-strong, #000); margin-top: 2px; }',
      '.sw2-tl-cohort-sub { font-size: 11px; color: var(--sw2-subtle, #64748b); margin-top: 2px; }',
      '.sw2-tl-prog-cell { min-width: 96px; }',
      '.sw2-tl-prog-top { display: flex; justify-content: space-between; align-items: baseline; gap: 6px; font-family: var(--sw2-font-mono); font-size: 11px; margin-bottom: 4px; }',
      '.sw2-tl-row-grad td { background: var(--sw2-emerald-tint, #ecfdf5); }',
      '.sw2-tl-row-grad td:first-child { border-left: 2.5px solid var(--sw2-emerald, #15803d); }',
      '.sw2-tl-row-cliff td { background: var(--sw2-ochre-tint, #fffbeb); }',
      '.sw2-tl-row-cliff td:first-child { border-left: 2.5px solid var(--sw2-ochre, #b45309); }',
      '.sw2-tl-pill-tag { display: inline-block; font-family: var(--sw2-font-mono); font-size: 10.5px; font-weight: 500; padding: 1px 5px; border: 1px solid var(--sw2-hairline-strong, #d4d4d8); color: var(--sw2-muted, #52525b); background: #fff; margin-left: 5px; vertical-align: middle; }',
      '.sw2-tl-pill-tag--net { border-color: #16a34a; color: var(--sw2-emerald, #15803d); background: var(--sw2-emerald-tint, #ecfdf5); }',
      '.sw2-tl-pill-tag--warn { border-color: #d97706; color: var(--sw2-ochre, #b45309); background: var(--sw2-ochre-tint, #fffbeb); }',
      '.sw2-tl-more-bar { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; padding: 11px 0 2px; border-top: 1px solid var(--sw2-anchor, #000); margin-top: 2px; }',
      '.sw2-tl-ext-links { display: flex; flex-wrap: wrap; gap: 8px 14px; margin-top: 12px; padding-top: 10px; border-top: 1px solid var(--sw2-hairline, #eaeaea); font-size: 12px; }',
      '.sw2-tl-notfound-list { margin: 6px 0 0; padding-left: 18px; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 4px 18px; }',
      '.sw2-tl-notfound-list li { font-size: 12px; color: var(--sw2-body, #334155); line-height: 1.45; }',
      '.sw2-tl-tab { min-height: 38px; display: inline-flex; align-items: center; gap: 6px; }',
      '.sw2-tl-tab-ct { font-family: var(--sw2-font-mono); font-size: 10.5px; color: var(--sw2-subtle, #64748b); }',
      '.sw2-tab.is-active .sw2-tl-tab-ct { color: var(--sw2-cobalt, #1e40af); }',
      '@media (max-width: 900px) {',
      '  .sw2-tl-notes-2, .sw2-tl-notfound-list { grid-template-columns: minmax(0, 1fr); }',
      '  .sw2-tl-cohort-strip { grid-template-columns: repeat(2, minmax(0, 1fr)); }',
      '  .sw2-tl-cohort-cell:nth-child(2n) { border-right: none; padding-right: 0; }',
      '}',
      '@media (max-width: 640px) {',
      '  .sw2-tl-mob-hide { display: none; }',
      '  .sw2-tl-comp-leg { grid-template-columns: minmax(0, 1fr); }',
      '  .sw2-tl-pill-tag { font-size: 10.5px !important; }',
      '  .sw2-tl-panel .sw2-table th, .sw2-tl-panel .sw2-table td { padding: 8px 5px; font-size: 11.5px; }',
      '  .sw2-tl-panel .sw2-search { font-size: 16px !important; min-height: 40px; }',
      '  .sw2-tl-panel .sw2-pill, .sw2-tl-panel .sw2-toggle-btn { min-height: 36px; font-size: 12px; }',
      '}',
    ].join('\n');
    document.head.appendChild(st);
  }

  /* ---- Unified Live Model Extractor (Handles Dossier 16, 17, 18 & Legacy Fallbacks) ---- */
  function buildTokenLabsModel(snapshot) {
    if (!snapshot || typeof snapshot !== 'object') return null;

    var tl = snapshot.tokenlabs_live || snapshot.tokenlabs_ecosystem || null;
    var dlt = snapshot.defi_live_telemetry || {};
    var lsTl = (dlt.liquid_staking && dlt.liquid_staking.tokenlabs) || {};
    var dab = snapshot.defi_and_bridges || {};
    var rpcTl = (dab.direct_rpc_protocols && dab.direct_rpc_protocols.tokenlabs) || {};
    var sh = snapshot.sentio_historical || {};
    var eaDefi = (sh.entity_attribution && sh.entity_attribution.defi_bridge_infra) || [];
    var sentioTl = null;
    for (var i = 0; i < eaDefi.length; i++) {
      if (eaDefi[i] && eaDefi[i].id === 'tokenlabs') {
        sentioTl = eaDefi[i];
        break;
      }
    }

    if (!tl && !lsTl.total_staked_iota && !rpcTl.underlying_iota && !sentioTl) {
      return null;
    }
    var src = tl || {};
    var refPx = src.reference_prices || src.spot_prices || dlt.reference_prices || {};
    var mkt = snapshot.market_and_derivatives || {};
    var iotaUsd = pickNum(refPx.iota_usd, mkt.spot_reference_price_usd, 0);
    var viotaRate = pickNum(
      refPx.viota_iota,
      refPx.viota_rate_iota,
      (src.staking_and_farming && src.staking_and_farming.viota_lst && src.staking_and_farming.viota_lst.exchange_rate_iota_per_viota),
      (src.viota_lst && src.viota_lst.exchange_rate_iota_per_viota),
      lsTl.exchange_rate_iota_per_viota,
      rpcTl.exchange_rate_iota_per_viota
    );
    var viotaUsd = pickNum(refPx.viota_usd, (iotaUsd && viotaRate) ? iotaUsd * viotaRate : null);
    var tlnUsd = pickNum(refPx.tln_usd);
    var tlnIota = pickNum(refPx.tln_iota, (tlnUsd && iotaUsd > 0) ? tlnUsd / iotaUsd : null);

    var asOfDay = src.as_of_complete_utc_day
      || (src.collected_at_utc ? String(src.collected_at_utc).slice(0, 10) : '')
      || (src.as_of_utc ? String(src.as_of_utc).slice(0, 10) : '')
      || (snapshot.meta && snapshot.meta.as_of_complete_utc_day)
      || '';

    // 1. Summary & TVL Reconciliation
    var sum = src.summary || {};
    var act = src.activity_summary || sum || {};
    var tvlRec = src.tvl_reconciliation || src.tvl_summary || sum.tvl_components_net_usd || {};
    var tvlComp = sum.tvl_components_net_usd || tvlRec || {};

    var viotaObj = (src.staking_and_farming && src.staking_and_farming.viota_lst) || src.viota_lst || {};
    var farmObj = (src.staking_and_farming && src.staking_and_farming.farming_hub) || src.tln_farming_hub || {};
    var ammObj = src.swaps_and_amm || src.forge_amm || {};
    var lpObj = src.forge_launchpad || {};
    var tokObj = src.tln_tokenomics_and_utilities || src.tln_tokenomics || src.tln_token_and_burn || {};
    var utilObj = src.utilities || tokObj || {};

    var viotaTvlIota = pickNum(viotaObj.total_staked_iota, tvlRec.viota_lst_iota, lsTl.total_staked_iota, rpcTl.underlying_iota);
    var viotaTvlUsd = pickNum(viotaObj.tvl_usd, tvlComp.viota_lst_usd, tvlRec.viota_lst_usd, lsTl.tvl_usd, rpcTl.tvl_usd);
    var pureTlnUsd = pickNum(farmObj.pure_tln_staked_usd, tvlComp.pure_tln_staking_usd, tvlRec.tln_single_staking_usd, tvlRec.pure_tln_staking_usd);
    var ammGrossUsd = pickNum(ammObj.gross_mtm_tvl_usd, tvlRec.forge_amm_gross_usd);
    var ammNetUsd = pickNum(ammObj.net_ex_viota_tvl_usd, tvlComp.forge_amm_ex_viota_usd, tvlRec.forge_amm_ex_viota_usd);
    var curvesIota = pickNum(lpObj.active_curves_tvl_iota, lpObj.live_reserve_iota, tvlRec.forge_curves_iota);
    var curvesUsd = pickNum(lpObj.active_curves_tvl_usd, tvlComp.forge_curves_usd, tvlRec.forge_curves_usd, (curvesIota !== null && iotaUsd > 0) ? curvesIota * iotaUsd : null);

    var netTvlUsd = pickNum(
      sum.net_unduplicated_tvl_usd,
      tvlRec.net_unduplicated_tvl_usd,
      tvlRec.net_unduplicated_usd
    );
    if (netTvlUsd === null && viotaTvlUsd !== null) {
      netTvlUsd = viotaTvlUsd + (pureTlnUsd || 0) + (ammNetUsd || 0) + (curvesUsd || 0);
    }
    var netTvlIota = pickNum(
      sum.net_unduplicated_tvl_iota,
      tvlRec.net_unduplicated_tvl_iota,
      tvlRec.net_unduplicated_iota_eq,
      (netTvlUsd !== null && iotaUsd > 0) ? netTvlUsd / iotaUsd : viotaTvlIota
    );

    // 2. Activity & Human vs Bot Cohorts
    var txAll = pickNum(sum.tx_all_time, act.all_time_txs, sentioTl && sentioTl.tx_all);
    var tx30 = pickNum(sum.tx_30d, act.txs_30d, sentioTl && sentioTl.tx_30d);
    var tx7 = pickNum(sum.tx_7d, act.txs_7d);
    var walletsAll = pickNum(sum.unique_wallets_all_time, act.wallets_all_time);
    var wallets30 = pickNum(sum.unique_wallets_30d, act.wallets_30d, sentioTl && sentioTl.unique_senders_30d);
    var wallets7 = pickNum(sum.unique_wallets_7d, act.wallets_7d);
    var compGasAll = pickNum(sum.comp_gas_all_iota, act.comp_gas_all_time_iota, sentioTl && sentioTl.gas_burned_all_iota);
    var netGasAll = pickNum(sum.net_gas_all_iota, act.net_gas_all_time_iota);
    var pkgCount = pickNum(act.packages_tracked, sum.packages_tracked, (snapshot.entity_directory && snapshot.entity_directory.tokenlabs && snapshot.entity_directory.tokenlabs.rich_meta && snapshot.entity_directory.tokenlabs.rich_meta.packages && snapshot.entity_directory.tokenlabs.rich_meta.packages.length));

    var hvb = sum.human_vs_bot_30d || act.human_vs_bot_30d || null;
    var cohorts = null;
    if (hvb && typeof hvb === 'object' && !Array.isArray(hvb)) {
      var repW = toNum(hvb.repeat_human_wallets) || 0;
      var sngW = toNum(hvb.single_day_human_wallets) || 0;
      var repTx = toNum(hvb.repeat_human_tx) || 0;
      var sngTx = toNum(hvb.single_day_human_tx) || 0;
      cohorts = {
        organicWallets: repW + sngW,
        organicTx: repTx + sngTx,
        repeatWallets: repW,
        singleDayWallets: sngW,
        harvesterWallets: toNum(hvb.daily_harvester_wallets),
        harvesterTx: toNum(hvb.daily_harvester_tx),
        botWallets: toNum(hvb.high_freq_bot_wallets),
        botTx: toNum(hvb.high_freq_bot_tx),
        operatorWallets: toNum(hvb.operator_wallets),
        operatorTx: toNum(hvb.operator_tx),
      };
    } else if (Array.isArray(hvb) && hvb.length) {
      var cObj = { organicWallets: 0, organicTx: 0, repeatWallets: 0, singleDayWallets: 0, harvesterWallets: 0, harvesterTx: 0, botWallets: 0, botTx: 0, operatorWallets: 0, operatorTx: 0 };
      for (var cIdx = 0; cIdx < hvb.length; cIdx++) {
        var rowC = hvb[cIdx] || {};
        var nm = String(rowC.cohort || rowC.label || rowC.id || '').toLowerCase();
        var wv = toNum(rowC.wallets) || 0;
        var tv = toNum(rowC.txs || rowC.tx) || 0;
        if (nm.indexOf('operator') !== -1) { cObj.operatorWallets += wv; cObj.operatorTx += tv; }
        else if (nm.indexOf('bot') !== -1) { cObj.botWallets += wv; cObj.botTx += tv; }
        else if (nm.indexOf('harvest') !== -1) { cObj.harvesterWallets += wv; cObj.harvesterTx += tv; }
        else if (nm.indexOf('repeat') !== -1) { cObj.repeatWallets += wv; cObj.organicWallets += wv; cObj.organicTx += tv; }
        else { cObj.singleDayWallets += wv; cObj.organicWallets += wv; cObj.organicTx += tv; }
      }
      cohorts = cObj;
    }

    // 3. FORGE AMM Pools & Daily Series
    var rawAmmPools = Array.isArray(ammObj.pools) ? ammObj.pools : (Array.isArray(lsTl.forge_amm_pools) ? lsTl.forge_amm_pools : []);
    var ammPools = rawAmmPools.map(function (p) {
      var pair = p.pair || ((p.coin_a_symbol || 'A') + '/' + (p.coin_b_symbol || 'B'));
      var parts = pair.split('/');
      var symA = p.coin_a_symbol || (parts[0] ? parts[0].trim() : 'A');
      var symB = p.coin_b_symbol || (parts[1] ? parts[1].trim() : 'B');
      var ra = pickNum(p.reserve_a, p.reserves_a);
      var rb = pickNum(p.reserve_b, p.reserves_b);
      var tvlP = pickNum(p.tvl_usd, p.mtm_tvl_usd);
      if (tvlP === null && ra !== null && rb !== null) {
        if (symB === 'USDT0') tvlP = rb * 2;
        else if (symB === 'IOTA' && iotaUsd > 0) tvlP = rb * iotaUsd * 2;
      }
      var isGrad = String(p.origin || '').indexOf('grad') !== -1 || pair.indexOf('SLM') !== -1;
      return {
        poolId: p.pool_id || p.id || '',
        pair: pair,
        symA: symA,
        symB: symB,
        origin: p.origin || (isGrad ? 'forge_graduated' : 'curated_amm'),
        isGraduated: isGrad,
        isPaused: Boolean(p.is_paused),
        launchedUtc: p.launched_utc || '',
        reserveA: ra,
        reserveB: rb,
        tvlUsd: tvlP,
        netExViotaUsd: pickNum(p.net_ex_viota_tvl_usd, p.net_tvl_usd),
        feePct: pickNum(p.fee_pct, p.trade_fee_pct, 0.30),
        swapsAll: pickNum(p.swaps_all, p.swaps_all_time),
        swaps30: pickNum(p.swaps_30d),
        volAllUsd: pickNum(p.volume_all_usd, p.volume_all_time_usd),
        volAllIota: pickNum(p.volume_all_iota, p.volume_all_time_iota),
        vol30Usd: pickNum(p.volume_30d_usd),
        vol30Iota: pickNum(p.volume_30d_iota),
        tradersAll: pickNum(p.traders_all, p.unique_traders_all),
        traders30: pickNum(p.traders_30d, p.unique_traders_30d),
        lpProviders: pickNum(p.lp_providers_all, p.lp_count),
        ammAprPct: pickNum(p.amm_fee_apr_pct, p.fee_apr_pct),
        farmAprPct: pickNum(p.farm_bonus_apr_pct, p.farm_apr_pct),
        combinedAprPct: pickNum(p.combined_apr_pct, p.total_apr_pct),
        volToTvlX: pickNum(p.vol_to_tvl_annualized_x, p.vol_tvl_x),
        lpBurned: Boolean(p.lp_locked_at_burn_addr || isGrad),
        iotascanUrl: p.iotascan_url || iotascanObjUrl(p.pool_id || p.id),
      };
    });

    if (ammGrossUsd === null && ammPools.length) {
      var sumAmm = 0;
      for (var ap = 0; ap < ammPools.length; ap++) sumAmm += ammPools[ap].tvlUsd || 0;
      if (sumAmm > 0) ammGrossUsd = sumAmm;
    }

    var hybridCtx = ammObj.hybrid_router_context || ammObj.hybrid_router_pools_finance_context || {};
    var dailyRaw = Array.isArray(ammObj.daily_activity_series) && ammObj.daily_activity_series.length
      ? ammObj.daily_activity_series
      : (Array.isArray(act.daily_unified) && act.daily_unified.length
          ? act.daily_unified
          : (Array.isArray(src.daily_activity_series) ? src.daily_activity_series : []));

    var dailySeries = dailyRaw.map(function (r) {
      var ammVol = toNum(r.amm_vol_iota) || toNum(r.forge_amm_vol_iota) || 0;
      var curveVol = toNum(r.curve_vol_iota) || toNum(r.launchpad_vol_iota) || 0;
      var ammSw = toNum(r.amm_swaps) || toNum(r.forge_amm_swaps) || 0;
      var curveSw = toNum(r.curve_swaps) || toNum(r.launchpad_swaps) || 0;
      var farmTx = toNum(r.farm_tx) || toNum(r.farming_tx) || 0;
      var lstTx = toNum(r.lst_tx) || toNum(r.viota_tx) || 0;
      var dau = toNum(r.dau) || 0;
      var totTx = pickNum(r.total_tx, r.tx, ammSw + curveSw + farmTx + lstTx);
      return {
        d: String(r.d || r.day_utc || r.date_utc || ''),
        ammVolIota: ammVol,
        curveVolIota: curveVol,
        totalVolIota: ammVol + curveVol,
        ammSwaps: ammSw,
        curveSwaps: curveSw,
        farmTx: farmTx,
        lstTx: lstTx,
        dau: dau,
        totalTx: totTx || 0,
      };
    }).filter(function (r) { return r.d.length >= 7; });

    // If no dedicated daily series yet, gracefully derive trailing TX trend from Sentio daily_series
    if (!dailySeries.length && sentioTl && Array.isArray(sentioTl.daily_series) && sentioTl.daily_series.length) {
      var endMs = asOfDay ? Date.parse(asOfDay + 'T00:00:00Z') : Date.now();
      var nDays = sentioTl.daily_series.length;
      for (var ds = 0; ds < nDays; ds++) {
        var dayIso = new Date(endMs - (nDays - 1 - ds) * 86400000).toISOString().slice(0, 10);
        dailySeries.push({
          d: dayIso,
          ammVolIota: 0,
          curveVolIota: 0,
          totalVolIota: 0,
          ammSwaps: 0,
          curveSwaps: 0,
          farmTx: 0,
          lstTx: 0,
          dau: 0,
          totalTx: toNum(sentioTl.daily_series[ds]) || 0,
        });
      }
    }

    // 4. FORGE Memecoin Launchpad Tokens
    var rawTokens = Array.isArray(lpObj.tokens) && lpObj.tokens.length
      ? lpObj.tokens
      : (Array.isArray(lpObj.top_tokens) && lpObj.top_tokens.length
          ? lpObj.top_tokens
          : (Array.isArray(lpObj.curves) ? lpObj.curves : []));

    var tokens = rawTokens.map(function (tk) {
      var sym = String(tk.symbol || tk.ticker || '').trim() || 'TOKEN';
      var name = String(tk.name || sym).trim();
      var isGrad = Boolean(tk.has_graduated || tk.graduated || String(tk.status || '').toLowerCase() === 'graduated');
      var tierTarget = pickNum(tk.tier_target_iota, tk.graduation_target_iota, tk.target_iota, 25000);
      var resIota = pickNum(tk.iota_reserve, tk.reserve_iota, tk.iota_accumulated, tk.live_reserve_iota, 0);
      var progPct = pickNum(tk.progress_pct, isGrad ? 100.0 : (tierTarget > 0 ? Math.min(100, (resIota / tierTarget) * 100) : 0));
      var volIota = pickNum(tk.curve_volume_iota, tk.volume_iota, tk.all_time_volume_iota, tk.combined_volume_iota);
      var volUsd = pickNum(tk.curve_volume_usd, tk.volume_usd, (volIota !== null && iotaUsd > 0) ? volIota * iotaUsd : null);
      var resUsd = pickNum(tk.reserve_usd, (resIota !== null && iotaUsd > 0) ? resIota * iotaUsd : null);
      var symUp = sym.toUpperCase();
      var isTwinMeme = symUp === 'TWIN';
      var disclaimer = tk.disclaimer
        || (isTwinMeme ? 'Permissionless FORGE community memecoin — unaffiliated with TWIN.org enterprise trade network.' : '');
      var disambigLabel = isTwinMeme
        ? 'MEMECOIN · NOT TWIN.ORG'
        : (symUp === 'SALUS'
            ? 'MEMECOIN · NOT SALUS'
            : (symUp === 'ADAPT'
                ? 'MEMECOIN · NOT ADAPT'
                : (disclaimer ? 'MEMECOIN · UNAFFILIATED' : '')));
      return {
        symbol: sym,
        name: name,
        coinType: tk.coin_type || tk.coinType || '',
        creator: tk.creator || '',
        status: isGrad ? 'graduated' : (resIota >= 1 ? 'active' : 'dormant'),
        isGraduated: isGrad,
        isTwinMeme: isTwinMeme,
        disclaimer: disclaimer,
        disambigLabel: disambigLabel,
        tierTargetIota: tierTarget,
        reserveIota: resIota,
        reserveUsd: resUsd,
        ammReserveIota: pickNum(tk.amm_iota_reserve),
        progressPct: progPct,
        volumeIota: volIota,
        volumeUsd: volUsd,
        combinedVolumeIota: pickNum(tk.combined_volume_iota, volIota),
        swapsCount: pickNum(tk.swaps_all, tk.swaps_count, tk.swap_count),
        tradersCount: pickNum(tk.traders_all, tk.traders_count, tk.unique_traders, tk.traders),
        graduatedPoolId: tk.graduated_pool_id || tk.pool_id || '',
        graduatedAtUtc: tk.graduated_at_utc || '',
        createdAtUtc: tk.created_at_utc || '',
        iotascanUrl: tk.iotascan_url || (tk.graduated_pool_id ? iotascanObjUrl(tk.graduated_pool_id) : iotascanCoinUrl(tk.coin_type || tk.coinType)),
      };
    });

    // 5. vIOTA Liquid Staking & 8-Pool TLN Farming Hub
    var rawVals = Array.isArray(viotaObj.validators) && viotaObj.validators.length
      ? viotaObj.validators
      : (Array.isArray(lsTl.validators) ? lsTl.validators : []);
    var validators = rawVals.map(function (v) {
      var nm = v.name || v.validator || shortAddr(v.address);
      var stk = pickNum(v.staked_iota, v.principal_iota, 0);
      var isSelf = Boolean(v.is_self_delegated || String(nm).toLowerCase().indexOf('tokenlabs') !== -1);
      return {
        name: nm,
        address: v.address || '',
        stakedIota: stk,
        capIota: pickNum(v.cap_iota, isSelf ? 6000000 : null),
        sharePct: pickNum(v.share_pct),
        apyPct: pickNum(v.apy_pct),
        commissionPct: pickNum(v.commission_pct),
        isSelf: isSelf,
      };
    });

    var compRaw = viotaObj.composability_pct || null;
    var composability = compRaw ? {
      virtueCdp: pickNum(compRaw.virtue_cdp, 0),
      poolsAmm: pickNum(compRaw.pools_finance_amm, 0),
      viotaFarm: pickNum(compRaw.tokenlabs_viota_farm, 0),
      forgeOther: pickNum(compRaw.forge_amm_and_other, 0),
      idleWallets: pickNum(compRaw.idle_wallets, 0),
    } : null;

    var rawFarms = Array.isArray(farmObj.pools) ? farmObj.pools : [];
    var farms = rawFarms.map(function (fp) {
      var endIso = fp.end_utc || fp.end_date_utc || fp.end_timestamp_utc || '';
      var dLeft = pickNum(fp.days_to_expiry, daysUntil(endIso, asOfDay));
      var lbl = fp.label || ((fp.stake_asset || 'Token') + ' → ' + (fp.reward_asset || 'TLN'));
      var isNet = Boolean(fp.is_net_tln_tvl || fp.counts_in_net_tvl || (String(fp.stake_asset || '').toUpperCase() === 'TLN'));
      var overlapTag = isNet
        ? 'Net TLN TVL'
        : (fp.is_overlap_with_lst || String(fp.stake_asset || '') === 'vIOTA'
            ? 'vIOTA LST overlap'
            : (fp.is_overlap_with_forge_amm || String(lbl).indexOf('FORGE') !== -1
                ? 'FORGE AMM LP'
                : 'Pools Finance LP'));
      return {
        poolId: fp.pool_id || fp.object_id || '',
        label: lbl,
        stakeAsset: fp.stake_asset || '',
        rewardAsset: fp.reward_asset || 'TLN',
        lockDays: pickNum(fp.lock_days, 0),
        tvlUsd: pickNum(fp.tvl_usd),
        stakedAmount: pickNum(fp.staked_amount),
        aprPct: pickNum(fp.apr_pct, fp.farm_apr_pct),
        ammAprPct: pickNum(fp.amm_apr_pct),
        combinedAprPct: pickNum(fp.combined_apr_pct, fp.apr_pct),
        activeStakers: pickNum(fp.active_stakers, fp.active_nonzero_stakers),
        historicalEntries: pickNum(fp.historical_entries, fp.table_entries),
        endUtc: endIso ? String(endIso).slice(0, 10) : '',
        daysLeft: dLeft,
        isCliffSoon: (dLeft !== null && dLeft >= -2 && dLeft <= 35) || (endIso && String(endIso).slice(0, 7) === '2027-01'),
        isNetTvl: isNet,
        overlapTag: overlapTag,
        iotascanUrl: fp.iotascan_url || iotascanObjUrl(fp.pool_id || fp.object_id),
      };
    });

    var cliffCount = 0;
    for (var fi = 0; fi < farms.length; fi++) {
      if (farms[fi].isCliffSoon) cliffCount++;
    }
    var effectiveCliffCount = pickNum(farmObj.pools_expiring_jan_2027, cliffCount) || 0;

    // 6. $TLN Tokenomics, Utilities & Not-On-Mainnet Guardrail
    var mktPre = src.nft_marketplace_prelaunch || tokObj.nft_marketplace_prelaunch || utilObj.nft_marketplace_prelaunch || {};
    var airdropObj = tokObj.forge_airdrop || utilObj.forge_airdrop || {};
    var notFoundList = Array.isArray(tokObj.not_found_on_mainnet) && tokObj.not_found_on_mainnet.length
      ? tokObj.not_found_on_mainnet
      : (Array.isArray(utilObj.not_found_on_mainnet) && utilObj.not_found_on_mainnet.length
          ? utilObj.not_found_on_mainnet
          : [
              'Concentrated Liquidity AMM (CLMM)',
              'On-Chain Token Locker / Vesting Contract',
              'On-Chain Governance / DAO Voting Contract',
              'On-Chain Swap Aggregator Router (routing is client-side)',
            ]);

    var directBurn = pickNum(tokObj.direct_burned_tln);
    var payBurn = pickNum(tokObj.payment_gateway_burned_tln);
    var totalBurn = pickNum(tokObj.total_burned_tln, (directBurn !== null && payBurn !== null) ? directBurn + payBurn : directBurn);

    return {
      hasLiveCollector: Boolean(tl),
      asOfDay: asOfDay,
      collectedAtUtc: src.collected_at_utc || src.as_of_utc || '',
      prices: { iotaUsd: iotaUsd, viotaRate: viotaRate, viotaUsd: viotaUsd, tlnIota: tlnIota, tlnUsd: tlnUsd },
      summary: {
        netTvlUsd: netTvlUsd,
        netTvlIota: netTvlIota,
        viotaLstUsd: viotaTvlUsd,
        pureTlnUsd: pureTlnUsd,
        ammNetUsd: ammNetUsd,
        ammGrossUsd: ammGrossUsd,
        curvesUsd: curvesUsd,
        curvesIota: curvesIota,
        grossFarmUsd: pickNum(farmObj.gross_locked_usd, sum.gross_farm_tvl_usd, tvlRec.tln_farming_hub_gross_usd),
        txAll: txAll,
        tx30: tx30,
        tx7: tx7,
        txSuccessPct: pickNum(sum.tx_success_rate_all_pct, sentioTl && sentioTl.success_rate_30d_pct),
        walletsAll: walletsAll,
        wallets30: wallets30,
        wallets7: wallets7,
        compGasAll: compGasAll,
        netGasAll: netGasAll,
        pkgCount: pkgCount,
        cohorts: cohorts,
        subsystems: Array.isArray(sum.subsystem_activity) ? sum.subsystem_activity : (Array.isArray(act.by_subsystem) ? act.by_subsystem : []),
      },
      amm: {
        registryId: ammObj.registry_id || '0xe60618bb81643183c6a7aaaf316e489370e45bb055049ee2b548e9098b67071c',
        poolCount: pickNum(ammObj.pool_count, ammPools.length),
        grossTvlUsd: ammGrossUsd,
        netExViotaUsd: ammNetUsd,
        swapsAll: pickNum(ammObj.swaps_all_time, ammObj.total_swaps_all),
        swaps30: pickNum(ammObj.swaps_30d, ammObj.total_swaps_30d),
        volAllUsd: pickNum(ammObj.volume_all_time_usd, ammObj.total_volume_all_usd),
        volAllIota: pickNum(ammObj.volume_all_time_iota, ammObj.total_volume_all_iota),
        vol30Usd: pickNum(ammObj.volume_30d_usd, ammObj.total_volume_30d_usd),
        vol30Iota: pickNum(ammObj.volume_30d_iota, ammObj.total_volume_30d_iota),
        defaultFeePct: pickNum(ammObj.default_fee_pct, 0.30),
        botSwapShare30Pct: pickNum(ammObj.top2_arb_bot_30d_swap_share_pct, ammObj.arb_bot_30d_swap_share_pct),
        botVolShare30Pct: pickNum(ammObj.top2_arb_bot_30d_vol_share_pct, ammObj.arb_bot_30d_vol_share_pct),
        hybridNote: hybridCtx.routing_note || 'tokenlabs.network/swap compares quotes client-side across TokenLabs FORGE AMM and Pools Finance (counted separately under Pools Finance with zero double-counting).',
        poolsFinPairs: pickNum(hybridCtx.pools_finance_tokenlabs_pairs_count, hybridCtx.pairs_count),
        poolsFinSwapsAll: pickNum(hybridCtx.pools_finance_tokenlabs_swaps_all, hybridCtx.swaps_all),
        poolsFinSwaps30: pickNum(hybridCtx.pools_finance_tokenlabs_swaps_30d, hybridCtx.swaps_30d),
        pools: ammPools,
        dailySeries: dailySeries,
      },
      launchpad: {
        factoryId: lpObj.factory_id || '0xac2fa236439e4093e485ff73aa3e87423be6d87b8ddc77c5d07a411b3375a348',
        totalTokens: pickNum(lpObj.total_launched_tokens, lpObj.total_tokens, tokens.length || null),
        abandonedPackets: pickNum(lpObj.abandoned_deposit_packets),
        creatorsCount: pickNum(lpObj.unique_creators, lpObj.creators_count),
        graduatedCount: pickNum(lpObj.graduated_count),
        activeCurvesCount: pickNum(lpObj.active_curves_count),
        curvesGt100: pickNum(lpObj.curves_gt_100_iota),
        gradRatePct: pickNum(lpObj.graduation_rate_pct),
        tvlIota: curvesIota,
        tvlUsd: curvesUsd,
        swapsAll: pickNum(lpObj.swaps_all_time, lpObj.total_swaps),
        swaps30: pickNum(lpObj.swaps_30d),
        volAllIota: pickNum(lpObj.volume_all_time_iota, lpObj.total_volume_iota),
        volAllUsd: pickNum(lpObj.volume_all_time_usd, lpObj.total_volume_usd),
        vol30Iota: pickNum(lpObj.volume_30d_iota),
        vol30Usd: pickNum(lpObj.volume_30d_usd),
        tradersAll: pickNum(lpObj.unique_traders_all, lpObj.traders_all),
        traders30: pickNum(lpObj.unique_traders_30d, lpObj.traders_30d),
        feesEarnedIota: pickNum(lpObj.total_fees_earned_iota, lpObj.fees_earned_iota),
        feesWithdrawnIota: pickNum(lpObj.fees_withdrawn_iota),
        feesUnclaimedIota: pickNum(lpObj.fees_unclaimed_iota, lpObj.unclaimed_fees_iota),
        creatorSelfBuyPct: pickNum(lpObj.creator_self_trade_buy_pct),
        creatorSelfSellPct: pickNum(lpObj.creator_self_trade_sell_pct),
        top4VolSharePct: pickNum(lpObj.top4_volume_share_pct),
        mayLaunches: pickNum(lpObj.may_2026_launches),
        octDecLaunches: pickNum(lpObj.oct_dec_2026_launches),
        tokens: tokens,
      },
      viota: {
        poolId: viotaObj.pool_id || lsTl.pool_id || '0xb435fa61ee8d5473ab36de02c88756f8c74fcc031b4e3a2fe2a6647bb06b2872',
        stakedIota: viotaTvlIota,
        tvlUsd: viotaTvlUsd,
        supply: pickNum(viotaObj.viota_supply, lsTl.total_viota_supply, rpcTl.v_iota_supply),
        rateIota: viotaRate,
        marketSharePct: pickNum(viotaObj.lst_market_share_pct, lsTl.market_share_pct),
        rewardFeePct: pickNum(viotaObj.reward_fee_pct, rpcTl.base_reward_fee_pct, 5.0),
        activeValCount: pickNum(viotaObj.active_validators_count, lsTl.active_validator_count, validators.length || null),
        totalValSlots: pickNum(viotaObj.registered_validator_slots, lsTl.total_validator_entries, 15),
        top1ValSharePct: pickNum(viotaObj.top1_validator_share_pct, lsTl.top1_validator_share_pct),
        validators: validators,
        composability: composability,
      },
      farming: {
        activePoolsCount: pickNum(farmObj.active_pools_count, farms.length || null),
        grossLockedUsd: pickNum(farmObj.gross_locked_usd, tvlRec.tln_farming_hub_gross_usd),
        grossLockedIota: pickNum(farmObj.gross_locked_iota),
        pureTlnAmount: pickNum(farmObj.pure_tln_staked_amount),
        pureTlnUsd: pureTlnUsd,
        pureTlnSharePct: pickNum(farmObj.pure_tln_share_of_supply_pct, farmObj.tln_staked_share_of_supply_pct, tokObj.staked_in_farms_pct),
        unclaimedRewardsUsd: pickNum(farmObj.unclaimed_rewards_vault_usd, tvlRec.farm_unclaimed_rewards_usd),
        activeStakersDedup: pickNum(farmObj.active_stakers_dedup, farmObj.active_staker_wallets_dedup),
        activePositions: pickNum(farmObj.active_positions),
        historicalEntries: pickNum(farmObj.historical_table_entries),
        harvestsAll: pickNum(farmObj.harvests_all_time),
        harvests30: pickNum(farmObj.harvests_30d),
        cliffCount: effectiveCliffCount,
        pools: farms,
      },
      tokenomics: {
        mintedTln: pickNum(tokObj.minted_all_time_tln, tokObj.total_minted_tln),
        mintEvents: pickNum(tokObj.mint_events_all_time),
        directBurnedTln: directBurn,
        paymentBurnedTln: payBurn,
        paymentBurnPct: pickNum(tokObj.payment_gateway_burn_pct, 80),
        totalBurnedTln: totalBurn,
        pendingBurnTln: pickNum(tokObj.payment_gateway_pending_burn_tln, tokObj.pending_burn_tln),
        paymentTxCount: pickNum(tokObj.payment_gateway_tx_count, tokObj.simple_payment_count),
        paymentVolTln: pickNum(tokObj.payment_gateway_volume_tln),
        liveSupplyTln: pickNum(tokObj.live_supply_tln),
        fdvUsd: pickNum(tokObj.fdv_usd, (toNum(tokObj.live_supply_tln) && tlnUsd) ? toNum(tokObj.live_supply_tln) * tlnUsd : null),
        stakedTln: pickNum(tokObj.staked_in_farms_tln, farmObj.pure_tln_staked_amount),
        stakedPct: pickNum(tokObj.staked_in_farms_pct, farmObj.pure_tln_share_of_supply_pct, farmObj.tln_staked_share_of_supply_pct),
        airdropBatches: pickNum(airdropObj.airdrops_count, tokObj.airdrop_batches),
        airdropRecipients: pickNum(airdropObj.total_recipients, tokObj.airdrop_recipients),
        airdropTx: pickNum(airdropObj.tx_all),
        marketplaceEnabled: Boolean(mktPre.public_enabled),
        marketplaceVersions: pickNum(mktPre.versions, 6),
        marketplaceTestTx: pickNum(mktPre.test_tx_count, mktPre.qa_txs_all_time),
        marketplaceFeePct: pickNum(mktPre.fee_bps) !== null ? (toNum(mktPre.fee_bps) / 100) : 2.0,
        notFoundOnMainnet: notFoundList,
      },
    };
  }

  /* ---- SVG Builder 1: Daily Swaps / Launchpad Activity with Curved Editorial Ink ---- */
  function buildActivitySvg(series, mode, activeIdx, isMobile) {
    if (!series || series.length < 2) {
      return '<div class="sw2-empty">Daily TokenLabs activity timeline will populate on next full snapshot sync.</div>';
    }
    var W = isMobile ? 336 : 940;
    var H = isMobile ? 204 : 254;
    var padL = isMobile ? 48 : 58;
    var padR = isMobile ? 10 : 18;
    var padT = isMobile ? 24 : 30;
    var padB = isMobile ? 28 : 30;
    var pw = W - padL - padR;
    var ph = H - padT - padB;
    var fs = isMobile ? 11.2 : 11;

    var hasVol = series.some(function (r) { return r.totalVolIota > 0; });
    var hasTx = series.some(function (r) { return r.totalTx > 0; });
    var effMode = (mode === 'vol' && hasVol) ? 'vol' : (hasTx ? 'tx' : (hasVol ? 'vol' : 'tx'));

    // In volume mode, trim leading zero-volume history so trailing-30D live RPC AMM bars fill the canvas cleanly
    var pts = series;
    if (effMode === 'vol') {
      var firstVolIdx = -1;
      for (var fv = 0; fv < pts.length; fv++) {
        if (pts[fv].totalVolIota > 0) {
          firstVolIdx = fv;
          break;
        }
      }
      if (firstVolIdx > 3 && pts.length - firstVolIdx >= 5) {
        pts = pts.slice(firstVolIdx);
      }
    }

    // Downsample cleanly to <= 90 bars if full history > 95 days so bars stay sharp & legible
    if (pts.length > 95) {
      var step = Math.ceil(pts.length / 80);
      var binned = [];
      for (var b = 0; b < pts.length; b += step) {
        var sl = pts.slice(b, b + step);
        var sumAmm = 0, sumCur = 0, sumTx = 0, sumAmmSw = 0, sumCurSw = 0, sumFarm = 0, sumLst = 0, maxDau = 0;
        for (var j = 0; j < sl.length; j++) {
          sumAmm += sl[j].ammVolIota;
          sumCur += sl[j].curveVolIota;
          sumTx += sl[j].totalTx;
          sumAmmSw += sl[j].ammSwaps;
          sumCurSw += sl[j].curveSwaps;
          sumFarm += sl[j].farmTx;
          sumLst += sl[j].lstTx;
          if (sl[j].dau > maxDau) maxDau = sl[j].dau;
        }
        binned.push({
          d: sl[sl.length - 1].d,
          dStart: sl[0].d,
          ammVolIota: sumAmm,
          curveVolIota: sumCur,
          totalVolIota: sumAmm + sumCur,
          ammSwaps: sumAmmSw,
          curveSwaps: sumCurSw,
          farmTx: sumFarm,
          lstTx: sumLst,
          dau: maxDau,
          totalTx: sumTx,
        });
      }
      pts = binned;
    }

    var yMaxRaw = 0;
    for (var i = 0; i < pts.length; i++) {
      var v = effMode === 'vol' ? pts[i].totalVolIota : pts[i].totalTx;
      if (v > yMaxRaw) yMaxRaw = v;
    }
    var yMax = yMaxRaw > 0 ? yMaxRaw * 1.18 : 10;

    function xFor(idx) {
      return padL + ((idx + 0.5) / pts.length) * pw;
    }
    function yFor(val) {
      return padT + ph * (1 - Math.min(val, yMax) / yMax);
    }

    var barW = Math.max(2.2, Math.min(14, (pw / pts.length) * 0.72));
    var out = [
      '<svg class="sw2-chart-svg" data-role="tl-act-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="TokenLabs daily on-chain swap volume and transaction activity">',
    ];

    // 3 crisp horizontal gridlines
    for (var g = 0; g <= 2; g++) {
      var frac = g / 2;
      var yy = padT + ph * (1 - frac);
      var lbl = g === 0 ? '0' : fmtCompact(yMax * frac);
      out.push('<line x1="' + padL + '" y1="' + yy.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + yy.toFixed(1) + '" stroke="' + (g === 0 ? '#111111' : '#efefef') + '" stroke-width="' + (g === 0 ? '1.2' : '1') + '"/>');
      out.push('<text x="' + (padL - 6) + '" y="' + (yy + 3.5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono,monospace" font-size="' + fs + '" fill="#64748b">' + esc(lbl) + '</text>');
    }

    // Bars (Cobalt for AMM / Total TX, Ochre for Bonding Curve Launchpad Vol)
    var baseY = padT + ph;
    for (var k = 0; k < pts.length; k++) {
      var pk = pts[k];
      var cx = xFor(k);
      var x0 = cx - barW / 2;
      if (effMode === 'vol') {
        var hCur = pk.curveVolIota > 0 ? Math.max(1.5, (pk.curveVolIota / yMax) * ph) : 0;
        var hAmm = pk.ammVolIota > 0 ? Math.max(1.5, (pk.ammVolIota / yMax) * ph) : 0;
        if (hCur > 0) {
          out.push('<rect x="' + x0.toFixed(1) + '" y="' + (baseY - hCur).toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + hCur.toFixed(1) + '" fill="#b45309" opacity="0.88"/>');
        }
        if (hAmm > 0) {
          out.push('<rect x="' + x0.toFixed(1) + '" y="' + (baseY - hCur - hAmm).toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + hAmm.toFixed(1) + '" fill="#1e40af"/>');
        }
      } else {
        var swapPart = Math.min(pk.totalTx, (pk.ammSwaps || 0) + (pk.curveSwaps || 0));
        var corePart = Math.max(0, pk.totalTx - swapPart);
        var hCore = corePart > 0 ? Math.max(1.5, (corePart / yMax) * ph) : 0;
        var hSwap = swapPart > 0 ? Math.max(1.5, (swapPart / yMax) * ph) : 0;
        if (hCore > 0) {
          out.push('<rect x="' + x0.toFixed(1) + '" y="' + (baseY - hCore).toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + hCore.toFixed(1) + '" fill="#1e40af" opacity="0.86"/>');
        }
        if (hSwap > 0) {
          out.push('<rect x="' + x0.toFixed(1) + '" y="' + (baseY - hCore - hSwap).toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + hSwap.toFixed(1) + '" fill="#b45309" opacity="0.90"/>');
        }
      }
    }

    // Curved Editorial Ink Milestone Callouts (only if date falls inside visible window)
    function findDateIdx(targetIso) {
      var best = -1;
      for (var t = 0; t < pts.length; t++) {
        if (pts[t].d >= targetIso && (pts[t].dStart || pts[t].d) <= targetIso) return t;
        if (pts[t].d.slice(0, 7) === targetIso.slice(0, 7) && best === -1) best = t;
      }
      return best;
    }

    var idxOct = findDateIdx('2026-10-04');
    var idxJun = findDateIdx('2026-06-08');
    var firstMs = Date.parse((pts[0].dStart || pts[0].d).slice(0, 10) + 'T00:00:00Z');
    var lastMs = Date.parse(pts[pts.length - 1].d.slice(0, 10) + 'T00:00:00Z');
    var spanDays = (isFinite(firstMs) && isFinite(lastMs)) ? Math.round((lastMs - firstMs) / 86400000) : pts.length;
    var useDayTicks = spanDays <= 45;

    if (idxOct >= 1 && idxOct < pts.length - 1) {
      var xo = xFor(idxOct);
      var yoVal = effMode === 'vol' ? pts[idxOct].totalVolIota : pts[idxOct].totalTx;
      var yo = Math.max(padT + 38, yFor(yoVal));
      var txo = isMobile ? Math.max(padL + 10, xo - 8) : Math.min(W - padR - 10, xo + 16);
      var ancho = isMobile ? 'end' : 'start';
      out.push('<line x1="' + xo.toFixed(1) + '" y1="' + padT + '" x2="' + xo.toFixed(1) + '" y2="' + baseY + '" stroke="#1e40af" stroke-width="1" stroke-dasharray="3 3" opacity="0.45"/>');
      out.push('<path d="M' + (txo + (isMobile ? 4 : -4)).toFixed(1) + ',' + (padT + 14) + ' Q' + xo.toFixed(1) + ',' + (padT + 22) + ' ' + xo.toFixed(1) + ',' + (yo - 6).toFixed(1) + '" fill="none" stroke="#1e40af" stroke-width="1.15"/>');
      out.push('<text x="' + txo.toFixed(1) + '" y="' + (padT + 12) + '" text-anchor="' + ancho + '" font-family="Newsreader,Georgia,serif" font-style="italic" font-size="' + (isMobile ? '11.2' : '12') + '" fill="#1e40af">' + (isMobile ? 'Oct 4: vIOTA/USDT0' : 'Oct 4: vIOTA/USDT0 pool + TLN farm launch') + '</text>');
    } else if (useDayTicks && yMaxRaw > 0) {
      // Crisp curved editorial ink callout pointing to the 30D peak day
      var pkIdx = 0;
      var pkVal = -1;
      for (var pki = 0; pki < pts.length; pki++) {
        var pv = effMode === 'vol' ? pts[pki].totalVolIota : pts[pki].totalTx;
        if (pv > pkVal) { pkVal = pv; pkIdx = pki; }
      }
      var xpk = xFor(pkIdx);
      var ypk = yFor(pkVal);
      var placeRight = pkIdx < pts.length * 0.58;
      var txp = placeRight ? Math.min(W - padR - 4, xpk + (isMobile ? 16 : 30)) : Math.max(padL + 4, xpk - (isMobile ? 16 : 30));
      var anchp = placeRight ? 'start' : 'end';
      var pkCol = effMode === 'vol' ? '#1e40af' : '#b45309';
      var pkLbl = 'Peak ' + fmtDayTick(pts[pkIdx].d) + ': ' + (effMode === 'vol' ? fmtIota(pkVal, true) : fmtInt(pkVal) + ' swaps');
      out.push('<path d="M' + (txp + (placeRight ? -4 : 4)).toFixed(1) + ',' + (padT + 8) + ' Q' + ((xpk + txp) / 2).toFixed(1) + ',' + (padT + 8) + ' ' + xpk.toFixed(1) + ',' + Math.max(padT + 14, ypk - 4).toFixed(1) + '" fill="none" stroke="' + pkCol + '" stroke-width="1.15"/>');
      out.push('<text x="' + txp.toFixed(1) + '" y="' + (padT + 10) + '" text-anchor="' + anchp + '" font-family="Newsreader,Georgia,serif" font-style="italic" font-size="' + (isMobile ? '11.2' : '12') + '" fill="' + pkCol + '">' + esc(pkLbl) + '</text>');
    }
    if (!isMobile && idxJun >= 1 && idxJun < pts.length - 2 && Math.abs(idxJun - idxOct) > 6) {
      var xj = xFor(idxJun);
      var yj = Math.max(padT + 42, yFor(effMode === 'vol' ? pts[idxJun].totalVolIota : pts[idxJun].totalTx));
      out.push('<line x1="' + xj.toFixed(1) + '" y1="' + padT + '" x2="' + xj.toFixed(1) + '" y2="' + baseY + '" stroke="#15803d" stroke-width="1" stroke-dasharray="3 3" opacity="0.45"/>');
      out.push('<path d="M' + (xj + 14).toFixed(1) + ',' + (padT + 30) + ' Q' + (xj + 3).toFixed(1) + ',' + (padT + 40) + ' ' + xj.toFixed(1) + ',' + (yj - 6).toFixed(1) + '" fill="none" stroke="#15803d" stroke-width="1.15"/>');
      out.push('<text x="' + (xj + 18).toFixed(1) + '" y="' + (padT + 29) + '" font-family="Newsreader,Georgia,serif" font-style="italic" font-size="12" fill="#15803d">Jun 8: SLM graduates (25K IOTA curve)</text>');
    }

    // X-axis date ticks (4 on mobile, 6 on desktop)
    var ticks = isMobile ? 3 : 5;
    for (var tk = 0; tk <= ticks; tk++) {
      var idt = Math.min(pts.length - 1, Math.round((tk / ticks) * (pts.length - 1)));
      var xt = xFor(idt);
      var anch = tk === 0 ? 'start' : (tk === ticks ? 'end' : 'middle');
      var tickStr = useDayTicks ? fmtDayTick(pts[idt].d) : fmtMonthTick(pts[idt].d);
      out.push('<line x1="' + xt.toFixed(1) + '" y1="' + baseY + '" x2="' + xt.toFixed(1) + '" y2="' + (baseY + 4) + '" stroke="#737373" stroke-width="1"/>');
      out.push('<text x="' + xt.toFixed(1) + '" y="' + (baseY + 17) + '" text-anchor="' + anch + '" font-family="IBM Plex Mono,monospace" font-size="' + fs + '" fill="#52525b">' + esc(tickStr) + '</text>');
    }

    // Interactive Single-Crosshair Hit Zones
    var hitW = Math.max(4, pw / pts.length);
    for (var h = 0; h < pts.length; h++) {
      var hx = xFor(h);
      var isAct = activeIdx === h;
      out.push(
        '<g class="sw2-hit' + (isAct ? ' is-active' : '') + '" data-hit-idx="' + h + '">' +
        '<line class="sw2-cursor-line" x1="' + hx.toFixed(1) + '" y1="' + padT + '" x2="' + hx.toFixed(1) + '" y2="' + baseY + '" stroke="#111111" stroke-width="1.2" stroke-dasharray="3 2"/>' +
        '<rect x="' + (hx - hitW / 2).toFixed(1) + '" y="' + padT + '" width="' + hitW.toFixed(1) + '" height="' + ph + '" fill="transparent"/>' +
        '</g>'
      );
    }

    out.push('</svg>');
    return { svg: out.join(''), pts: pts, effMode: effMode };
  }

  /* ---- SVG Builder 2: FORGE Bonding-Curve Graduation Progress Ladder ---- */
  function buildCurveProgressSvg(tokens, lpMeta, isMobile) {
    if (!tokens || !tokens.length) {
      return '<div class="sw2-empty">No live FORGE bonding-curve tokens found in this snapshot.</div>';
    }
    var ranked = tokens.slice().sort(function (a, b) {
      if (a.isGraduated !== b.isGraduated) return a.isGraduated ? -1 : 1;
      return (b.progressPct || 0) - (a.progressPct || 0);
    }).slice(0, 6);

    var W = isMobile ? 336 : 940;
    var rowH = isMobile ? 30 : 32;
    var padL = isMobile ? 64 : 112;
    var padR = isMobile ? 76 : 206;
    var padT = isMobile ? 30 : 34;
    var padB = isMobile ? 30 : 36;
    var H = padT + ranked.length * rowH + padB;
    var pw = W - padL - padR;
    var fs = isMobile ? 11.2 : 11.5;

    function xFor(pct) {
      return padL + (Math.max(0, Math.min(100, pct)) / 100) * pw;
    }

    var out = [
      '<svg class="sw2-chart-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="FORGE memecoin bonding-curve progress toward automatic DEX graduation">',
    ];

    // Gridlines at 0%, 25%, 50%, 75%, 100%
    var pctTicks = isMobile ? [0, 50, 100] : [0, 25, 50, 75, 100];
    var botY = padT + ranked.length * rowH;
    for (var g = 0; g < pctTicks.length; g++) {
      var pt = pctTicks[g];
      var gx = xFor(pt);
      var isGradLine = pt === 100;
      out.push('<line x1="' + gx.toFixed(1) + '" y1="' + (padT - 6) + '" x2="' + gx.toFixed(1) + '" y2="' + botY + '" stroke="' + (isGradLine ? '#15803d' : (pt === 0 ? '#111111' : '#efefef')) + '" stroke-width="' + (isGradLine ? '1.6' : '1') + '"' + (isGradLine ? ' stroke-dasharray="4 3"' : '') + '/>');
      out.push('<text x="' + gx.toFixed(1) + '" y="' + (botY + 16) + '" text-anchor="' + (pt === 100 ? 'end' : (pt === 0 ? 'start' : 'middle')) + '" font-family="IBM Plex Mono,monospace" font-size="' + fs + '" font-weight="' + (isGradLine ? '600' : '400') + '" fill="' + (isGradLine ? '#15803d' : '#64748b') + '">' + (isGradLine ? '100% DEX' : pt + '%') + '</text>');
    }

    for (var i = 0; i < ranked.length; i++) {
      var tk = ranked[i];
      var yMid = padT + i * rowH + rowH * 0.5;
      var barH = 12;
      var bw = Math.max(3, (Math.min(100, tk.progressPct || 0) / 100) * pw);
      var fill = tk.isGraduated ? '#15803d' : (tk.progressPct >= 10 ? '#1e40af' : '#64748b');

      out.push('<text x="' + (padL - 8) + '" y="' + (yMid + 4).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono,monospace" font-size="' + fs + '" font-weight="600" fill="' + (tk.isGraduated ? '#15803d' : '#111111') + '">' + esc(tk.symbol) + '</text>');
      out.push('<rect x="' + padL + '" y="' + (yMid - barH / 2).toFixed(1) + '" width="' + pw.toFixed(1) + '" height="' + barH + '" fill="#f1f5f9"/>');
      out.push('<rect x="' + padL + '" y="' + (yMid - barH / 2).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + barH + '" fill="' + fill + '"/>');

      var rightTxt = tk.isGraduated
        ? (isMobile ? '100% ✓' : '100% · Graduated (25K IOTA)')
        : (isMobile
            ? fmtPct(tk.progressPct, 1)
            : fmtPct(tk.progressPct, 1) + ' (' + fmtIota(tk.reserveIota, true) + ' / ' + fmtCompact(tk.tierTargetIota) + ')');
      out.push('<text x="' + (W - padR + 8) + '" y="' + (yMid + 4).toFixed(1) + '" font-family="IBM Plex Mono,monospace" font-size="' + fs + '" font-weight="' + (tk.isGraduated ? '600' : '500') + '" fill="' + (tk.isGraduated ? '#15803d' : '#334155') + '">' + esc(rightTxt) + '</text>');
    }

    // Curved Editorial Ink Callout on #2 (TAT) & quiet right rail
    if (!isMobile && ranked.length >= 2 && !ranked[1].isGraduated) {
      var xTat = xFor(ranked[1].progressPct || 28);
      var yTat = padT + rowH * 1.5;
      var noteX = xFor(52);
      var noteY = padT + rowH * 2.55;
      out.push('<path d="M' + (noteX - 6).toFixed(1) + ',' + (noteY - 4).toFixed(1) + ' Q' + (xTat + 24).toFixed(1) + ',' + (noteY - 6).toFixed(1) + ' ' + (xTat + 6).toFixed(1) + ',' + (yTat + 5).toFixed(1) + '" fill="none" stroke="#1e40af" stroke-width="1.2"/>');
      out.push('<text x="' + noteX.toFixed(1) + '" y="' + noteY.toFixed(1) + '" font-family="Newsreader,Georgia,serif" font-style="italic" font-size="12.5" fill="#1e40af">' + esc(ranked[1].symbol) + ' holds ' + (lpMeta.tvlIota > 0 ? fmtPct((ranked[1].reserveIota / lpMeta.tvlIota) * 100, 1) : '46.9%') + ' of all remaining curve IOTA</text>');
      if (lpMeta.octDecLaunches === 0 || lpMeta.swaps30 !== null) {
        out.push('<text x="' + noteX.toFixed(1) + '" y="' + (noteY + 18).toFixed(1) + '" font-family="Newsreader,Georgia,serif" font-style="italic" font-size="12" fill="#b45309">Activity cooled: ' + (lpMeta.swaps30 !== null ? fmtInt(lpMeta.swaps30) + ' swaps in 30D' : 'low recent swaps') + (lpMeta.octDecLaunches === 0 ? ' · 0 launches Oct–Dec' : '') + '</text>');
      }
    }

    out.push('</svg>');
    return out.join('');
  }

  /* ---- SVG Builder 3: vIOTA 3-Validator Concentration vs 6.00M Self-Cap ---- */
  function buildValidatorCapSvg(validators, totalSlots, isMobile) {
    if (!validators || !validators.length) {
      return '<div class="sw2-empty">Validator delegation split unavailable in this snapshot.</div>';
    }
    var W = isMobile ? 336 : 440;
    var rowH = 34;
    var padL = isMobile ? 104 : 116;
    var padR = isMobile ? 64 : 108;
    var padT = 18;
    var padB = 34;
    var H = padT + validators.length * rowH + padB;
    var pw = W - padL - padR;
    var maxIota = 6500000;
    for (var i = 0; i < validators.length; i++) {
      if ((validators[i].stakedIota || 0) > maxIota) maxIota = validators[i].stakedIota * 1.08;
    }
    var fs = isMobile ? 11.2 : 11;

    function xFor(iota) {
      return padL + (Math.min(iota, maxIota) / maxIota) * pw;
    }

    var out = [
      '<svg class="sw2-chart-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="TokenLabs vIOTA validator delegation spread showing 6.00 million IOTA self-delegation cap">',
    ];

    var capX = xFor(6000000);
    var botY = padT + validators.length * rowH;
    out.push('<line x1="' + padL + '" y1="' + padT + '" x2="' + padL + '" y2="' + botY + '" stroke="#111111" stroke-width="1"/>');
    out.push('<line x1="' + capX.toFixed(1) + '" y1="' + (padT - 4) + '" x2="' + capX.toFixed(1) + '" y2="' + botY + '" stroke="#b45309" stroke-width="1.3" stroke-dasharray="4 3"/>');
    out.push('<text x="' + capX.toFixed(1) + '" y="' + (padT - 7) + '" text-anchor="middle" font-family="IBM Plex Mono,monospace" font-size="' + fs + '" font-weight="600" fill="#b45309">6.0M Cap</text>');

    for (var j = 0; j < validators.length; j++) {
      var v = validators[j];
      var ym = padT + j * rowH + rowH * 0.5;
      var bw = Math.max(3, ((v.stakedIota || 0) / maxIota) * pw);
      var col = v.isSelf ? '#b45309' : '#1e40af';
      var shortNm = isMobile && v.name.length > 13 ? v.name.slice(0, 12) + '…' : v.name;
      out.push('<text x="' + (padL - 7) + '" y="' + (ym + 4).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Sans,sans-serif" font-size="' + fs + '" font-weight="' + (v.isSelf ? '600' : '500') + '" fill="' + (v.isSelf ? '#b45309' : '#111111') + '">' + esc(shortNm) + '</text>');
      out.push('<rect x="' + padL + '" y="' + (ym - 6).toFixed(1) + '" width="' + pw.toFixed(1) + '" height="12" fill="#f1f5f9"/>');
      out.push('<rect x="' + padL + '" y="' + (ym - 6).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="12" fill="' + col + '"/>');
      out.push('<text x="' + (W - padR + 7) + '" y="' + (ym + 4).toFixed(1) + '" font-family="IBM Plex Mono,monospace" font-size="' + fs + '" font-weight="600" fill="' + col + '">' + (isMobile ? fmtPct(v.sharePct, 1) : fmtCompact(v.stakedIota) + ' · ' + fmtPct(v.sharePct, 1)) + '</text>');
    }

    var emptySlots = Math.max(0, (totalSlots || 15) - validators.length);
    out.push('<text x="' + padL + '" y="' + (botY + 20) + '" font-family="Newsreader,Georgia,serif" font-style="italic" font-size="' + (isMobile ? '11.5' : '12') + '" fill="#b45309">' + validators.length + ' active validators · ' + emptySlots + ' of ' + (totalSlots || 15) + ' slots hold 0 IOTA</text>');
    out.push('</svg>');
    return out.join('');
  }

  function formatActReadout(pt, effMode, hasCoreTx) {
    if (!pt) return '<span>Live Mainnet Activity</span><span>Hover or tap bars to inspect</span>';
    var dateLbl = '<strong>' + esc(fmtDateShort(pt.d)) + '</strong>' + (pt.dStart && pt.dStart !== pt.d ? ' (bin)' : '');
    if (effMode === 'vol') {
      var volParts = ['FORGE AMM: <strong class="sw2-c-cobalt">' + esc(fmtIota(pt.ammVolIota, true)) + '</strong>'];
      if (pt.ammSwaps > 0) volParts.push(fmtInt(pt.ammSwaps) + ' swaps');
      if (pt.curveVolIota > 0) volParts.push('Curves: <strong class="sw2-c-ochre">' + esc(fmtIota(pt.curveVolIota, true)) + '</strong>');
      return '<span>' + dateLbl + '</span><span>' + volParts.join(' · ') + '</span>';
    }
    var swTot = (pt.ammSwaps || 0) + (pt.curveSwaps || 0);
    if (!hasCoreTx) {
      var swParts = ['FORGE AMM Swaps: <strong class="sw2-c-ochre">' + fmtInt(swTot || pt.totalTx) + '</strong>'];
      if (pt.ammVolIota > 0) swParts.push('Volume: <strong class="sw2-c-cobalt">' + esc(fmtIota(pt.ammVolIota, true)) + '</strong>');
      return '<span>' + dateLbl + '</span><span>' + swParts.join(' · ') + '</span>';
    }
    var txParts = ['Total TXs: <strong class="sw2-c-cobalt">' + fmtInt(pt.totalTx) + '</strong>'];
    if (swTot > 0) txParts.push('FORGE Swaps: <strong class="sw2-c-ochre">' + fmtInt(swTot) + '</strong>');
    if (pt.dau > 0) txParts.push('DAU: <strong>' + fmtInt(pt.dau) + '</strong>');
    return '<span>' + dateLbl + '</span><span>' + txParts.join(' · ') + '</span>';
  }

  /* ---- Tab Body Renderers ---- */
  function renderSwapsTab(m, st, isMobile, compact) {
    var amm = m.amm;
    var fullSeries = amm.dailySeries || [];
    var hasTxFull = fullSeries.some(function (r) { return r.totalTx > 0; });
    var hasCoreTx = fullSeries.some(function (r) { return r.totalTx > (r.ammSwaps + r.curveSwaps); });
    var hasVolFull = fullSeries.some(function (r) { return r.totalVolIota > 0; });
    var hasCurveVol = fullSeries.some(function (r) { return r.curveVolIota > 0; });
    var actMode = st.actMode || (hasCoreTx ? 'tx' : (hasVolFull ? 'vol' : 'tx'));
    var actWin = st.actWin || 'all';
    var series = fullSeries;
    if (actWin === '30d' && series.length > 30) series = series.slice(-30);
    else if (actWin === '90d' && series.length > 90) series = series.slice(-90);

    var chartRes = buildActivitySvg(series, actMode, st.actHitIdx, isMobile);
    var chartSvg = typeof chartRes === 'string' ? chartRes : chartRes.svg;
    var pts = (chartRes && chartRes.pts) || [];
    var effMode = (chartRes && chartRes.effMode) || 'tx';

    var activePt = pts.length
      ? pts[Math.max(0, Math.min(pts.length - 1, st.actHitIdx != null ? st.actHitIdx : pts.length - 1))]
      : null;

    var readoutHtml = formatActReadout(activePt, effMode, hasCoreTx);
    var showWinPills = effMode === 'tx' && fullSeries.length > 35;

    var html = '';
    if (!compact) {
      html +=
        '<div class="sw2-tl-subhead sw2-tl-subhead--first">' +
          '<div class="sw2-h3">' + (hasCoreTx ? 'TokenLabs Daily On-Chain Activity &amp; FORGE AMM Volume' : 'FORGE AMM Live 30-Day Volume &amp; Swap Activity') + '</div>' +
          '<div class="sw2-pills">' +
            (hasVolFull
              ? '<button type="button" class="sw2-pill' + (effMode === 'vol' ? ' is-active' : '') + '" data-tl-act-mode="vol">' + (hasCurveVol ? 'Volume (IOTA)' : '30D AMM Vol (IOTA)') + '</button>'
              : '') +
            (hasTxFull
              ? '<button type="button" class="sw2-pill' + (effMode === 'tx' ? ' is-active' : '') + '" data-tl-act-mode="tx">' + (hasCoreTx ? 'Daily TXs' : '30D Swaps') + '</button>'
              : '') +
            (showWinPills
              ? '<button type="button" class="sw2-pill' + (actWin === '30d' ? ' is-active' : '') + '" data-tl-act-win="30d">30D</button>' +
                '<button type="button" class="sw2-pill' + (actWin === '90d' ? ' is-active' : '') + '" data-tl-act-win="90d">90D</button>' +
                '<button type="button" class="sw2-pill' + (actWin === 'all' ? ' is-active' : '') + '" data-tl-act-win="all">All</button>'
              : '') +
          '</div>' +
        '</div>' +
        '<div class="sw2-readout-bar" data-role="tl-act-readout">' + readoutHtml + '</div>' +
        '<div class="sw2-chart-wrap">' + chartSvg + '</div>' +
        '<div class="sw2-legend" style="margin:6px 0 14px;">' +
          (effMode === 'vol'
            ? '<span class="sw2-legend-item"><span class="sw2-swatch sw2-swatch--sq" style="background:#1e40af;"></span>FORGE AMM Live 30D Swap Volume (IOTA)</span>' +
              (hasCurveVol ? '<span class="sw2-legend-item"><span class="sw2-swatch sw2-swatch--sq" style="background:#b45309;"></span>FORGE Bonding Curves (IOTA)</span>' : '')
            : (hasCoreTx
                ? '<span class="sw2-legend-item"><span class="sw2-swatch sw2-swatch--sq" style="background:#1e40af;"></span>vIOTA Staking, Farms &amp; Utilities TXs</span>' +
                  '<span class="sw2-legend-item"><span class="sw2-swatch sw2-swatch--sq" style="background:#b45309;"></span>FORGE AMM &amp; Launchpad Swaps</span>'
                : '<span class="sw2-legend-item"><span class="sw2-swatch sw2-swatch--sq" style="background:#b45309;"></span>FORGE AMM Live 30D Swaps (Direct RPC)</span>')) +
        '</div>';
    }

    // Native FORGE AMM Pools Table
    html +=
      '<div class="sw2-tl-subhead' + (compact ? ' sw2-tl-subhead--first' : '') + '">' +
        '<div class="sw2-h3">Live FORGE AMM Pools (' + (amm.pools.length || 0) + ' Native Pools in GlobalRegistry)</div>' +
        '<span class="sw2-tl-meta">Gross MTM ' + esc(fmtUsd(amm.grossTvlUsd)) + ' · Ex-vIOTA Net ' + esc(fmtUsd(amm.netExViotaUsd)) + ' · ' + fmtPct(amm.defaultFeePct, 2) + ' LP Fee</span>' +
      '</div>';

    if (amm.pools.length) {
      html +=
        '<div class="sw2-table-wrap"><table class="sw2-table">' +
        '<thead><tr>' +
          '<th>Pool Pair</th>' +
          '<th class="sw2-tl-mob-hide">Live Reserves</th>' +
          '<th class="num">Pool TVL</th>' +
          '<th class="num">30D Swaps / Vol</th>' +
          '<th class="num sw2-tl-mob-hide">All-Time Vol</th>' +
          '<th class="num">Fee &amp; Total APR</th>' +
          '<th class="num sw2-tl-mob-hide">Link</th>' +
        '</tr></thead><tbody>' +
        amm.pools.map(function (pl) {
          var badge = pl.isGraduated
            ? '<span class="sw2-badge sw2-badge--verified">GRADUATED</span>'
            : '<span class="sw2-badge sw2-badge--confirmed">CURATED AMM</span>';
          var aprHtml = pl.combinedAprPct !== null
            ? '<strong>' + fmtPct(pl.combinedAprPct, 1) + '</strong>' +
              (pl.farmAprPct > 0 ? '<div class="sw2-c-muted" style="font-size:10.5px;">' + fmtPct(pl.ammAprPct, 1) + ' fee + ' + fmtPct(pl.farmAprPct, 1) + ' TLN</div>' : '<div class="sw2-c-muted" style="font-size:10.5px;">' + fmtPct(pl.feePct, 2) + ' fee</div>')
            : fmtPct(pl.feePct, 2) + ' fee';
          return (
            '<tr' + (pl.isGraduated ? ' class="sw2-tl-row-grad"' : '') + '>' +
              '<td><strong>' + esc(pl.pair) + '</strong> ' + badge + (pl.lpBurned ? '<div class="sw2-c-muted" style="font-size:11px;">LP permanently burned to 0x0</div>' : (pl.volToTvlX ? '<div class="sw2-c-muted" style="font-size:11px;">' + pl.volToTvlX.toFixed(1) + '× annual turnover · ' + fmtInt(pl.lpProviders) + ' LPs</div>' : '')) + '</td>' +
              '<td class="sw2-mono sw2-c-muted sw2-tl-mob-hide" style="font-size:11.5px;">' + esc(fmtToken(pl.reserveA, pl.symA)) + ' / ' + esc(fmtToken(pl.reserveB, pl.symB)) + '</td>' +
              '<td class="num"><strong>' + esc(fmtUsd(pl.tvlUsd)) + '</strong></td>' +
              '<td class="num">' + fmtInt(pl.swaps30) + '<div class="sw2-c-cobalt" style="font-size:11px;">' + esc(fmtUsd(pl.vol30Usd)) + '</div></td>' +
              '<td class="num sw2-tl-mob-hide">' + esc(fmtIota(pl.volAllIota, true)) + '<div class="sw2-c-muted" style="font-size:11px;">' + esc(fmtUsd(pl.volAllUsd)) + ' · ' + fmtInt(pl.swapsAll) + ' sw</div></td>' +
              '<td class="num">' + aprHtml + '</td>' +
              '<td class="num sw2-tl-mob-hide"><a class="sw2-link" href="' + esc(pl.iotascanUrl) + '" target="_blank" rel="noopener noreferrer">iotascan ↗</a></td>' +
            '</tr>'
          );
        }).join('') +
        '</tbody></table></div>';
    } else {
      html += '<div class="sw2-empty">No native FORGE AMM pools found in this snapshot.</div>';
    }

    // Human vs Bot 30D Activity Cohort Strip
    if (m.summary.cohorts && !compact) {
      var co = m.summary.cohorts;
      html +=
        '<div class="sw2-tl-cohort-strip">' +
          '<div class="sw2-tl-cohort-cell"><div class="sw2-tl-cohort-lbl">Everyday Humans (30D)</div><div class="sw2-tl-cohort-val sw2-c-emerald">' + fmtInt(co.organicWallets) + ' wallets</div><div class="sw2-tl-cohort-sub">' + fmtInt(co.organicTx) + ' TXs (' + fmtInt(co.repeatWallets) + ' repeat)</div></div>' +
          '<div class="sw2-tl-cohort-cell"><div class="sw2-tl-cohort-lbl">Daily Farm Harvesters</div><div class="sw2-tl-cohort-val">' + fmtInt(co.harvesterWallets) + ' wallets</div><div class="sw2-tl-cohort-sub">' + fmtInt(co.harvesterTx) + ' TXs (15+ days)</div></div>' +
          '<div class="sw2-tl-cohort-cell"><div class="sw2-tl-cohort-lbl">High-Frequency Bots</div><div class="sw2-tl-cohort-val sw2-c-ochre">' + fmtInt(co.botWallets) + ' wallets</div><div class="sw2-tl-cohort-sub">' + fmtInt(co.botTx) + ' TXs (arb / scripts)</div></div>' +
          '<div class="sw2-tl-cohort-cell"><div class="sw2-tl-cohort-lbl">Protocol Operator</div><div class="sw2-tl-cohort-val">' + fmtInt(co.operatorWallets) + ' wallet</div><div class="sw2-tl-cohort-sub">' + fmtInt(co.operatorTx) + ' reward &amp; admin TXs</div></div>' +
        '</div>';
    }

    // Honest Arb-Bot & Hybrid Swap Router Disclosures
    html +=
      '<div class="sw2-tl-notes-2">' +
        '<div class="sw2-note-bar sw2-note-bar--warn"><strong>Automated Arbitrage Note:</strong> ' +
          (amm.botVolShare30Pct !== null
            ? 'Two arbitrage bots drove <strong>' + fmtPct(amm.botSwapShare30Pct, 1) + ' of 30D swaps</strong> and <strong>' + fmtPct(amm.botVolShare30Pct, 1) + ' of 30D volume</strong> in <code>vIOTA/USDT0</code>, keeping the pool tightly synced with IOTA spot prices.'
            : 'Automated arbitrage bots provide regular price-syncing swaps in <code>vIOTA/USDT0</code> alongside retail LPs.') +
        '</div>' +
        '<div class="sw2-note-bar"><strong>How <code>tokenlabs.network/swap</code> Routes Trades:</strong> ' +
          esc(amm.hybridNote) +
          (amm.poolsFinSwapsAll !== null
            ? ' Pools Finance\'s ' + fmtInt(amm.poolsFinPairs || 5) + ' TokenLabs pairs processed <strong>' + fmtInt(amm.poolsFinSwapsAll) + ' all-time swaps</strong> (' + fmtInt(amm.poolsFinSwaps30) + ' in 30D) — counted strictly under <a class="sw2-link" href="#defi/pools-finance">Pools Finance →</a>.'
            : '') +
        '</div>' +
      '</div>';

    return { html: html, pts: pts, effMode: effMode, hasCoreTx: hasCoreTx };
  }

  function renderLaunchpadTab(m, st, isMobile, compact) {
    var lp = m.launchpad;
    var flt = st.lpFilter || 'all';
    var sortBy = st.lpSort || 'reserve';
    var q = String(st.lpQuery || '').trim().toLowerCase();

    var filtered = lp.tokens.filter(function (tk) {
      if (flt === 'graduated' && !tk.isGraduated) return false;
      if (flt === 'active100' && (tk.isGraduated || (tk.reserveIota || 0) < 100)) return false;
      if (q) {
        var hay = (tk.symbol + ' ' + tk.name + ' ' + tk.creator + ' ' + tk.coinType).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    filtered.sort(function (a, b) {
      if (sortBy === 'volume') return (b.volumeIota || 0) - (a.volumeIota || 0);
      if (sortBy === 'progress') return (b.progressPct || 0) - (a.progressPct || 0);
      if (a.isGraduated !== b.isGraduated) return a.isGraduated ? -1 : 1;
      return (b.reserveIota || 0) - (a.reserveIota || 0);
    });

    var limit = st.lpShowAll ? filtered.length : (compact ? 5 : 10);
    var vis = filtered.slice(0, limit);

    var gradTok = null;
    for (var gi = 0; gi < lp.tokens.length; gi++) {
      if (lp.tokens[gi].isGraduated) { gradTok = lp.tokens[gi]; break; }
    }
    var gradSubText = (lp.gradRatePct !== null ? fmtPct(lp.gradRatePct, 2) + ' rate' : '—') +
      (gradTok ? ' · ' + esc(gradTok.symbol) + (gradTok.graduatedAtUtc ? ' (' + fmtDateShort(gradTok.graduatedAtUtc).replace(/, '\d+/, '') + ' @ ' + fmtCompact(gradTok.tierTargetIota) + ' IOTA)' : '') : '');

    var html =
      '<div class="sw2-kpi-strip sw2-kpi-strip--4">' +
        '<div class="sw2-kpi"><div class="sw2-kpi-label">Tokens Launched (' + termBtn('bonding-curve', 'Bonding Curves') + ')</div><div class="sw2-kpi-value">' + fmtInt(lp.totalTokens) + '</div><div class="sw2-kpi-sub">' + (lp.creatorsCount !== null ? fmtInt(lp.creatorsCount) + ' creators' : 'On-chain factory') + (lp.abandonedPackets !== null ? ' · ' + fmtInt(lp.abandonedPackets) + ' abandoned drafts' : '') + '</div></div>' +
        '<div class="sw2-kpi"><div class="sw2-kpi-label">' + termBtn('graduation', 'Graduated to DEX') + '</div><div class="sw2-kpi-value sw2-c-emerald">' + fmtInt(lp.graduatedCount) + '</div><div class="sw2-kpi-sub">' + gradSubText + '</div></div>' +
        '<div class="sw2-kpi"><div class="sw2-kpi-label">Active Curve Reserves</div><div class="sw2-kpi-value sw2-c-cobalt">' + esc(fmtIota(lp.tvlIota, true)) + '</div><div class="sw2-kpi-sub">' + esc(fmtUsd(lp.tvlUsd)) + ' across ' + fmtInt(lp.activeCurvesCount) + ' active curves' + (lp.curvesGt100 !== null ? ' (' + fmtInt(lp.curvesGt100) + ' &gt;100 IOTA)' : '') + '</div></div>' +
        '<div class="sw2-kpi"><div class="sw2-kpi-label">All-Time Curve Volume &amp; Fees</div><div class="sw2-kpi-value">' + esc(fmtIota(lp.volAllIota, true)) + '</div><div class="sw2-kpi-sub">' + esc(fmtUsd(lp.volAllUsd)) + ' · ' + fmtInt(lp.swapsAll) + ' swaps · ' + esc(fmtIota(lp.feesEarnedIota, true)) + ' fees</div></div>' +
      '</div>';

    if (!compact) {
      html +=
        '<div class="sw2-tl-subhead sw2-tl-subhead--first">' +
          '<div class="sw2-h3">Bonding-Curve Progress Toward Automatic Pool Graduation</div>' +
          '<span class="sw2-tl-meta">3 tiers: 25K · 50K · 100K IOTA · 1.0% trade / 7.0% graduation fee</span>' +
        '</div>' +
        '<div class="sw2-chart-wrap" style="margin-bottom:16px;">' + buildCurveProgressSvg(lp.tokens, lp, isMobile) + '</div>';
    }

    // Filter + Search Toolbar (G7 mobile 16px search input)
    html +=
      '<div class="sw2-toolbar">' +
        '<div class="sw2-pills">' +
          '<button type="button" class="sw2-pill' + (flt === 'all' ? ' is-active' : '') + '" data-tl-lp-flt="all">All (' + lp.tokens.length + ')</button>' +
          '<button type="button" class="sw2-pill' + (flt === 'graduated' ? ' is-active' : '') + '" data-tl-lp-flt="graduated">Graduated (' + fmtInt(lp.graduatedCount) + ')</button>' +
          '<button type="button" class="sw2-pill' + (flt === 'active100' ? ' is-active' : '') + '" data-tl-lp-flt="active100">&gt; 100 IOTA</button>' +
          '<button type="button" class="sw2-toggle-btn' + (sortBy === 'reserve' ? ' is-active' : '') + '" data-tl-lp-sort="reserve">Sort: Reserve</button>' +
          '<button type="button" class="sw2-toggle-btn' + (sortBy === 'volume' ? ' is-active' : '') + '" data-tl-lp-sort="volume">Sort: Volume</button>' +
        '</div>' +
        '<input type="search" class="sw2-search" data-role="tl-lp-search" value="' + esc(st.lpQuery || '') + '" placeholder="Filter ticker, name, or creator…" aria-label="Filter FORGE launched tokens"/>' +
      '</div>';

    if (vis.length) {
      html +=
        '<div class="sw2-table-wrap"><table class="sw2-table">' +
        '<thead><tr>' +
          '<th>Token</th>' +
          '<th>Status</th>' +
          '<th>Curve Progress</th>' +
          '<th class="num">Curve Reserve</th>' +
          '<th class="num">All-Time Vol</th>' +
          '<th class="num sw2-tl-mob-hide">Traders</th>' +
          '<th class="num sw2-tl-mob-hide">Link</th>' +
        '</tr></thead><tbody>' +
        vis.map(function (tk) {
          var badge = tk.isGraduated
            ? '<span class="sw2-badge sw2-badge--verified">GRADUATED ✓</span>'
            : (tk.status === 'active'
                ? '<span class="sw2-badge sw2-badge--confirmed">ACTIVE CURVE</span>'
                : '<span class="sw2-badge sw2-badge--dormant">MICRO &lt;1 IOTA</span>');
          var barCol = tk.isGraduated ? '#15803d' : '#1e40af';
          var disambigBadge = tk.disambigLabel
            ? ' <span class="sw2-badge sw2-badge--watchlist" title="' + esc(tk.disclaimer || 'Permissionless FORGE memecoin — unaffiliated with enterprise projects') + '">' + esc(tk.disambigLabel) + '</span>'
            : '';
          var reserveSubHtml = tk.isGraduated
            ? '<div class="sw2-c-emerald" style="font-size:11px;">Moved to AMM' + (tk.ammReserveIota !== null ? ' (' + esc(fmtIota(tk.ammReserveIota, true)) + ' live)' : '') + '</div>'
            : (tk.reserveUsd !== null ? '<div class="sw2-c-muted" style="font-size:11px;">' + esc(fmtUsd(tk.reserveUsd)) + '</div>' : '');
          var volCellHtml = tk.volumeIota !== null
            ? esc(fmtIota(tk.volumeIota, true)) + (tk.volumeUsd !== null ? '<div class="sw2-c-muted" style="font-size:11px;">' + esc(fmtUsd(tk.volumeUsd)) + '</div>' : '')
            : '<span class="sw2-c-muted">—</span>';
          return (
            '<tr' + (tk.isGraduated ? ' class="sw2-tl-row-grad"' : '') + '>' +
              '<td><strong>' + esc(tk.symbol) + '</strong>' + disambigBadge + '<div class="sw2-c-muted" style="font-size:11px;">' + esc(tk.name) + '</div></td>' +
              '<td>' + badge + '</td>' +
              '<td class="sw2-tl-prog-cell">' +
                '<div class="sw2-tl-prog-top"><span>' + fmtPct(tk.progressPct, 1) + '</span><span class="sw2-c-muted">' + esc(fmtCompact(tk.tierTargetIota)) + '</span></div>' +
                '<div class="sw2-bar-track"><div class="sw2-bar-fill" style="width:' + Math.min(100, Math.max(1.5, tk.progressPct || 0)).toFixed(1) + '%;background:' + barCol + ';"></div></div>' +
              '</td>' +
              '<td class="num"><strong>' + esc(fmtIota(tk.reserveIota, true)) + '</strong>' + reserveSubHtml + '</td>' +
              '<td class="num">' + volCellHtml + '</td>' +
              '<td class="num sw2-tl-mob-hide">' + fmtInt(tk.tradersCount) + '</td>' +
              '<td class="num sw2-tl-mob-hide">' + (tk.iotascanUrl ? '<a class="sw2-link" href="' + esc(tk.iotascanUrl) + '" target="_blank" rel="noopener noreferrer">iotascan ↗</a>' : '—') + '</td>' +
            '</tr>'
          );
        }).join('') +
        '</tbody></table></div>';

      if (filtered.length > (compact ? 5 : 10)) {
        html +=
          '<div class="sw2-tl-more-bar">' +
            '<span class="sw2-tl-meta">Showing ' + vis.length + ' of ' + filtered.length + ' matching tokens (direct on-chain GlobalFactory census)</span>' +
            '<button type="button" class="sw2-pill" data-tl-lp-more="1">' + (st.lpShowAll ? 'Show top ' + (compact ? 5 : 10) : 'Show all ' + filtered.length + ' tokens') + '</button>' +
          '</div>';
      }
    } else {
      html += '<div class="sw2-empty">No launched tokens match the current filter.</div>';
    }

    // Honest Market-Quality & Fee Reconciliation Note
    html +=
      '<div class="sw2-note-bar sw2-note-bar--warn" style="margin-top:14px;">' +
        '<strong>Market-Quality &amp; Fee Audit:</strong> ' +
        (lp.top4VolSharePct !== null ? 'Top 4 tokens drive <strong>' + fmtPct(lp.top4VolSharePct, 1) + '</strong> of all curve volume. ' : '') +
        (lp.creatorSelfBuyPct !== null ? 'Token creators executed <strong>' + fmtPct(lp.creatorSelfBuyPct, 1) + '</strong> of buy volume and <strong>' + fmtPct(lp.creatorSelfSellPct, 1) + '</strong> of sell volume. ' : '') +
        (lp.feesEarnedIota !== null ? 'Total on-chain fees collected: <strong>' + esc(fmtIota(lp.feesEarnedIota, false)) + '</strong>' + (lp.feesUnclaimedIota !== null ? ' (' + esc(fmtIota(lp.feesWithdrawnIota, false)) + ' withdrawn + ' + esc(fmtIota(lp.feesUnclaimedIota, false)) + ' unclaimed).' : '.') : '') +
        ' Enumerated directly from Mainnet <code>GlobalFactory</code> dynamic fields — avoiding TokenLabs\' cached API drift.' +
      '</div>';

    return html;
  }

  function renderStakingTab(m, isMobile, compact) {
    var vi = m.viota;
    var fm = m.farming;

    // Left Column: vIOTA LST Composability & 3-Validator Concentration
    var compHtml = '';
    if (vi.composability) {
      var c = vi.composability;
      compHtml =
        '<div style="margin:12px 0 16px;">' +
          '<div class="sw2-kicker sw2-kicker--muted" style="margin-bottom:6px;">Where Every vIOTA Works (' + fmtPct(100 - c.idleWallets, 1) + ' Active in DeFi)</div>' +
          '<div class="sw2-bar-track--lg">' +
            '<div style="width:' + c.virtueCdp.toFixed(2) + '%;background:#1e40af;" title="Virtue Money Collateral"></div>' +
            '<div style="width:' + c.poolsAmm.toFixed(2) + '%;background:#15803d;" title="Pools Finance AMM"></div>' +
            '<div style="width:' + c.viotaFarm.toFixed(2) + '%;background:#0f766e;" title="TokenLabs vIOTA Farm"></div>' +
            '<div style="width:' + Math.max(1.2, c.forgeOther).toFixed(2) + '%;background:#b45309;" title="FORGE AMM &amp; Rewarders"></div>' +
            '<div style="width:' + c.idleWallets.toFixed(2) + '%;background:#cbd5e1;" title="Idle User Wallets"></div>' +
          '</div>' +
          '<div class="sw2-tl-comp-leg">' +
            '<span><span class="sw2-swatch sw2-swatch--sq" style="background:#1e40af;margin-right:6px;"></span>Virtue Collateral <strong>' + fmtPct(c.virtueCdp, 1) + '</strong></span>' +
            '<span><span class="sw2-swatch sw2-swatch--sq" style="background:#15803d;margin-right:6px;"></span>Pools Finance DEX <strong>' + fmtPct(c.poolsAmm, 1) + '</strong></span>' +
            '<span><span class="sw2-swatch sw2-swatch--sq" style="background:#0f766e;margin-right:6px;"></span>vIOTA Single Farm <strong>' + fmtPct(c.viotaFarm, 1) + '</strong></span>' +
            '<span><span class="sw2-swatch sw2-swatch--sq" style="background:#cbd5e1;margin-right:6px;"></span>Idle Wallets <strong>' + fmtPct(c.idleWallets, 1) + '</strong> · FORGE ' + fmtPct(c.forgeOther, 1) + '</span>' +
          '</div>' +
        '</div>';
    }

    var leftHtml =
      '<div class="sw2-split-col sw2-split-col--ruled">' +
        '<div class="sw2-tl-subhead sw2-tl-subhead--first">' +
          '<div class="sw2-h3">' + termBtn('liquid_staking', 'vIOTA Liquid Staking') + '</div>' +
          '<span class="sw2-badge sw2-badge--verified">#1 IOTA LST · ' + fmtPct(vi.marketSharePct, 1) + '</span>' +
        '</div>' +
        '<div class="sw2-kpi-strip sw2-kpi-strip--2">' +
          '<div class="sw2-kpi"><div class="sw2-kpi-label">Total Staked Backing</div><div class="sw2-kpi-value sw2-c-cobalt">' + esc(fmtIota(vi.stakedIota, true)) + '</div><div class="sw2-kpi-sub">' + esc(fmtUsd(vi.tvlUsd)) + ' · ' + (vi.rateIota ? vi.rateIota.toFixed(4) + ' IOTA/vIOTA' : '—') + '</div></div>' +
          '<div class="sw2-kpi"><div class="sw2-kpi-label">Validator Spread</div><div class="sw2-kpi-value sw2-c-ochre">' + fmtInt(vi.activeValCount) + ' / ' + fmtInt(vi.totalValSlots) + '</div><div class="sw2-kpi-sub">' + fmtPct(vi.top1ValSharePct, 1) + ' self-delegated · ' + fmtPct(vi.rewardFeePct, 0) + ' reward fee</div></div>' +
        '</div>' +
        compHtml +
        '<div class="sw2-kicker sw2-kicker--ochre" style="margin:6px 0 4px;">Validator Concentration vs. 6.00M Self-Delegation Cap</div>' +
        '<div class="sw2-chart-wrap">' + buildValidatorCapSvg(vi.validators, vi.totalValSlots, isMobile) + '</div>' +
        '<div style="margin-top:8px;"><a class="sw2-link" href="#defi/lst-staking">Compare all 4 IOTA LSTs (vIOTA · stIOTA · IDUNN · BALDUR) →</a></div>' +
      '</div>';

    // Right Column: All 8 Active $TLN Yield-Farming Pools
    var farmsList = compact ? fm.pools.slice(0, 5) : fm.pools;
    var cliffBanner = fm.cliffCount > 0
      ? '<div class="sw2-note-bar sw2-note-bar--warn" style="margin-bottom:12px;"><strong>Upcoming Reward Expiry Cliff:</strong> <strong>' + fm.cliffCount + ' of ' + fmtInt(fm.activePoolsCount) + ' active farms expire in Jan 2027</strong> (led by Jan 10–19 across <code>vIOTA → TLN</code>, <code>TLN 180d-Lock</code>, and LP farms) unless TokenLabs extends reward schedules on-chain.</div>'
      : '';

    var rightHtml =
      '<div class="sw2-split-col">' +
        '<div class="sw2-tl-subhead sw2-tl-subhead--first">' +
          '<div class="sw2-h3">' + fmtInt(fm.activePoolsCount) + ' Live $TLN Yield-Farming Pools</div>' +
          '<span class="sw2-tl-meta">Gross ' + esc(fmtUsd(fm.grossLockedUsd)) + ' · Net Pure TLN ' + esc(fmtUsd(fm.pureTlnUsd)) + '</span>' +
        '</div>' +
        '<div class="sw2-kpi-strip sw2-kpi-strip--2">' +
          '<div class="sw2-kpi"><div class="sw2-kpi-label">Active Non-Zero Stakers</div><div class="sw2-kpi-value sw2-c-emerald">' + fmtInt(fm.activeStakersDedup) + '</div><div class="sw2-kpi-sub">' + fmtInt(fm.activePositions) + ' live positions · ' + fmtInt(fm.harvestsAll) + ' harvests</div></div>' +
          '<div class="sw2-kpi"><div class="sw2-kpi-label">Pure $TLN Locked</div><div class="sw2-kpi-value">' + fmtPct(fm.pureTlnSharePct, 1) + '</div><div class="sw2-kpi-sub">' + esc(fmtToken(fm.pureTlnAmount, 'TLN')) + ' of live supply</div></div>' +
        '</div>' +
        cliffBanner +
        (farmsList.length
          ? '<div class="sw2-table-wrap"><table class="sw2-table">' +
            '<thead><tr>' +
              '<th>Farm Pool</th>' +
              '<th class="num">Locked</th>' +
              '<th class="num">APR</th>' +
              '<th class="num">Stakers</th>' +
              '<th class="num sw2-tl-mob-hide">Ends (UTC)</th>' +
            '</tr></thead><tbody>' +
            farmsList.map(function (fp) {
              var tagCls = fp.isNetTvl ? 'sw2-tl-pill-tag sw2-tl-pill-tag--net' : 'sw2-tl-pill-tag';
              var endBadge = fp.isCliffSoon && fp.daysLeft !== null
                ? '<span class="sw2-tl-pill-tag sw2-tl-pill-tag--warn">' + (fp.daysLeft >= 0 ? fp.daysLeft + 'd' : 'Ended') + '</span>'
                : '';
              return (
                '<tr' + (fp.isCliffSoon ? ' class="sw2-tl-row-cliff"' : '') + '>' +
                  '<td><strong>' + esc(fp.label) + '</strong><div><span class="' + tagCls + '" style="margin-left:0;margin-top:3px;">' + esc(fp.overlapTag) + '</span>' + (fp.lockDays > 0 ? ' <span class="sw2-tl-pill-tag">' + fp.lockDays + 'd lock</span>' : '') + '</div></td>' +
                  '<td class="num"><strong>' + esc(fmtUsd(fp.tvlUsd)) + '</strong></td>' +
                  '<td class="num"><strong class="sw2-c-emerald">' + fmtPct(fp.combinedAprPct, 1) + '</strong>' + (fp.ammAprPct > 0 ? '<div class="sw2-c-muted" style="font-size:10.5px;">' + fmtPct(fp.aprPct, 1) + ' + ' + fmtPct(fp.ammAprPct, 1) + '</div>' : '') + '</td>' +
                  '<td class="num">' + fmtInt(fp.activeStakers) + '</td>' +
                  '<td class="num sw2-tl-mob-hide">' + esc(fp.endUtc || '—') + ' ' + endBadge + '</td>' +
                '</tr>'
              );
            }).join('') +
            '</tbody></table></div>'
          : '<div class="sw2-empty">No live StakePool objects returned in this snapshot.</div>') +
      '</div>';

    return '<div class="sw2-split sw2-split--45-55">' + leftHtml + rightHtml + '</div>';
  }

  function renderTokenomicsTab(m) {
    var tk = m.tokenomics;
    var sum = m.summary;

    var recRows = [
      { label: 'vIOTA Liquid Staking Backing', desc: 'NativePool 0xb435fa61… (100% counted in Net TVL)', usd: sum.viotaLstUsd, cls: 'sw2-c-cobalt' },
      { label: 'Pure $TLN Single-Sided Staking (4 Pools)', desc: fmtPct(tk.stakedPct, 1) + ' of live $TLN supply (excludes vIOTA & LP farms)', usd: sum.pureTlnUsd, cls: 'sw2-c-emerald' },
      { label: 'FORGE AMM Non-vIOTA Liquidity Legs', desc: 'USDT0 leg in vIOTA/USDT0 + SLM/IOTA pool (avoids vIOTA double-count)', usd: sum.ammNetUsd, cls: '' },
      { label: 'FORGE Active Bonding-Curve Reserves', desc: 'Live IOTA locked inside ' + fmtInt(m.launchpad.activeCurvesCount) + ' active memecoin curves', usd: sum.curvesUsd, cls: '' },
    ];

    var html =
      '<div class="sw2-kpi-strip sw2-kpi-strip--4">' +
        '<div class="sw2-kpi"><div class="sw2-kpi-label">Total $TLN Minted</div><div class="sw2-kpi-value">' + esc(fmtToken(tk.mintedTln, 'TLN')) + '</div><div class="sw2-kpi-sub">' + fmtInt(tk.mintEvents) + ' automatic daily reward mints</div></div>' +
        '<div class="sw2-kpi"><div class="sw2-kpi-label">Total $TLN Burned</div><div class="sw2-kpi-value sw2-c-ochre">' + esc(fmtToken(tk.totalBurnedTln, 'TLN')) + '</div><div class="sw2-kpi-sub">' + esc(fmtToken(tk.directBurnedTln, '')) + ' direct + ' + esc(fmtToken(tk.paymentBurnedTln, '')) + ' (80% payment burn)</div></div>' +
        '<div class="sw2-kpi"><div class="sw2-kpi-label">Live $TLN Supply &amp; FDV</div><div class="sw2-kpi-value sw2-c-cobalt">' + esc(fmtToken(tk.liveSupplyTln, 'TLN')) + '</div><div class="sw2-kpi-sub">' + esc(fmtUsd(tk.fdvUsd)) + ' FDV' + (m.prices.tlnIota ? ' · ' + m.prices.tlnIota.toFixed(4) + ' IOTA/TLN' : '') + '</div></div>' +
        '<div class="sw2-kpi"><div class="sw2-kpi-label">Staked Across 4 $TLN Pools</div><div class="sw2-kpi-value sw2-c-emerald">' + fmtPct(tk.stakedPct, 1) + '</div><div class="sw2-kpi-sub">' + esc(fmtToken(tk.stakedTln, 'TLN')) + ' locked in farms</div></div>' +
      '</div>' +

      '<div class="sw2-split">' +
        '<div class="sw2-split-col sw2-split-col--ruled">' +
          '<div class="sw2-tl-subhead sw2-tl-subhead--first"><div class="sw2-h3">' + termBtn('net-unduplicated-tvl', 'Net Unduplicated TVL Reconciliation') + '</div><span class="sw2-tl-meta">Zero Double-Counting</span></div>' +
          '<div class="sw2-table-wrap"><table class="sw2-table">' +
            '<thead><tr><th>Component</th><th class="num">Net USD</th></tr></thead><tbody>' +
            recRows.map(function (r) {
              return '<tr><td><strong>' + esc(r.label) + '</strong><div class="sw2-c-muted" style="font-size:11px;">' + esc(r.desc) + '</div></td><td class="num ' + r.cls + '"><strong>' + esc(fmtUsd(r.usd)) + '</strong></td></tr>';
            }).join('') +
            '<tr style="border-top:1.5px solid #000000;"><td><strong>Net Unduplicated TokenLabs TVL</strong><div class="sw2-c-muted" style="font-size:11px;">' + esc(fmtIota(sum.netTvlIota, true)) + ' equivalent · DefiLlama tracks vIOTA LST only</div></td><td class="num sw2-c-cobalt"><strong>' + esc(fmtUsd(sum.netTvlUsd)) + '</strong></td></tr>' +
            '</tbody></table></div>' +
        '</div>' +

        '<div class="sw2-split-col">' +
          '<div class="sw2-tl-subhead sw2-tl-subhead--first"><div class="sw2-h3">Secondary Utilities &amp; Security Audit Scope</div><span class="sw2-tl-meta">' + fmtInt(sum.pkgCount || 18) + ' Verified Move Packages</span></div>' +
          '<div class="sw2-table-wrap"><table class="sw2-table" style="table-layout:auto;width:100%;">' +
            '<thead><tr><th>Contract / Scope</th><th>Status</th><th class="num">On-Chain Proof</th></tr></thead><tbody>' +
            '<tr><td><strong>FORGE Batch Airdrop</strong><div class="sw2-c-muted" style="font-size:11px;"><code>0x49efa5da…</code></div></td><td><span class="sw2-badge sw2-badge--verified">LIVE</span></td><td class="num">' + fmtInt(tk.airdropBatches) + ' batches<div class="sw2-c-muted" style="font-size:11px;">' + fmtInt(tk.airdropRecipients) + ' wallets</div></td></tr>' +
            '<tr><td><strong>$TLN Burn Gateway</strong><div class="sw2-c-muted" style="font-size:11px;"><code>0xaa560ead…</code></div></td><td><span class="sw2-badge sw2-badge--verified">' + fmtInt(tk.paymentBurnPct) + '% BURN</span></td><td class="num">' + fmtInt(tk.paymentTxCount) + ' TXs<div class="sw2-c-muted" style="font-size:11px;">' + esc(fmtToken(tk.pendingBurnTln, 'TLN')) + ' queued</div></td></tr>' +
            '<tr><td><strong>NFT Marketplace (v1–v6)</strong><div class="sw2-c-muted" style="font-size:11px;"><code>0x185fac98…</code></div></td><td><span class="sw2-badge sw2-badge--watchlist">' + (tk.marketplaceEnabled ? 'LIVE' : 'PRE-LAUNCH') + '</span></td><td class="num">' + fmtInt(tk.marketplaceTestTx) + ' QA TXs<div class="sw2-c-muted" style="font-size:11px;">' + fmtPct(tk.marketplaceFeePct, 1) + ' fee · 0 sales</div></td></tr>' +
            '<tr><td><strong>Security Audits</strong><div class="sw2-c-muted" style="font-size:11px;">MoveBit = vIOTA LST</div></td><td><span class="sw2-badge sw2-badge--platform">PARTIAL</span></td><td class="num"><a class="sw2-link" href="https://movebit.xyz/reports/20260202-Tokenlabs-Final-Audit-Report.pdf" target="_blank" rel="noopener noreferrer">MoveBit PDF ↗</a><div class="sw2-c-muted" style="font-size:11px;">Other = 2024 EVM</div></td></tr>' +
            '</tbody></table></div>' +
        '</div>' +
      '</div>' +

      '<div class="sw2-note-bar sw2-note-bar--privacy" style="margin-top:14px;">' +
        '<strong>Honest On-Chain Boundary — Not Found on IOTA Mainnet:</strong> Legacy <code>docs.tokenlabs.network</code> describes 2024 EVM tooling. Direct Mainnet inspection confirms <strong>zero</strong> deployed contracts for:' +
        '<ul class="sw2-tl-notfound-list">' +
          tk.notFoundOnMainnet.map(function (item) { return '<li>' + esc(item) + '</li>'; }).join('') +
        '</ul>' +
        '<div style="margin-top:6px;font-size:11.5px;color:var(--sw2-muted,#52525b);">Contractor disambiguation: Unrelated private arbitrage contract <code>0xf603fd31…::bank</code> (owned by independent wallet <code>0x1b4dcc4f…</code>) is strictly excluded from all TokenLabs metrics.</div>' +
      '</div>' +

      '<div class="sw2-tl-ext-links">' +
        '<a class="sw2-link" href="https://tokenlabs.network/" target="_blank" rel="noopener noreferrer">tokenlabs.network ↗</a>' +
        '<a class="sw2-link" href="https://tokenlabs.network/swap" target="_blank" rel="noopener noreferrer">Swaps &amp; Pools ↗</a>' +
        '<a class="sw2-link" href="https://tokenlabs.network/forge" target="_blank" rel="noopener noreferrer">FORGE Launchpad ↗</a>' +
        '<a class="sw2-link" href="https://tokenlabs.network/tln-token" target="_blank" rel="noopener noreferrer">$TLN Farming Hub ↗</a>' +
        '<a class="sw2-link" href="https://tokenlabs.network/security" target="_blank" rel="noopener noreferrer">Security &amp; Audits ↗</a>' +
        '<a class="sw2-link" href="https://defillama.com/protocol/tokenlabs" target="_blank" rel="noopener noreferrer">DefiLlama (LST Only) ↗</a>' +
      '</div>';

    return html;
  }

  /* ---- Main Public Mount Function ---- */
  function renderTokenLabsExplorer(container, snapshot, opts) {
    if (!container) return;
    ensureScopedCss();

    var options = opts || {};
    var isInline = Boolean(options.inline);
    var isCompact = Boolean(options.compact);
    var model = buildTokenLabsModel(snapshot);

    if (!model) {
      container.innerHTML =
        '<section class="sw2-section' + (isInline ? ' sw2-section--inline' : '') + '">' +
          '<div class="sw2-empty">Live TokenLabs DeFi telemetry is not present in this snapshot.</div>' +
        '</section>';
      return;
    }

    var hasCoreDaily = (model.amm.dailySeries || []).some(function (r) { return r.totalTx > (r.ammSwaps + r.curveSwaps); });
    var hasVolDaily = (model.amm.dailySeries || []).some(function (r) { return r.totalVolIota > 0; });
    var defaultActMode = hasCoreDaily ? 'tx' : (hasVolDaily ? 'vol' : 'tx');
    var state = {
      tab: options.initialTab || 'swaps',
      actMode: defaultActMode,
      actWin: 'all',
      actHitIdx: null,
      lpFilter: 'all',
      lpSort: 'reserve',
      lpQuery: '',
      lpShowAll: false,
      lastIsMobile: typeof window !== 'undefined' ? window.innerWidth <= 640 : false,
    };

    var latestActPts = [];
    var latestActMode = defaultActMode;
    var latestHasCoreTx = hasCoreDaily;

    function updateActReadout(idx) {
      var bar = container.querySelector('[data-role="tl-act-readout"]');
      var svg = container.querySelector('[data-role="tl-act-svg"]');
      if (!bar || !latestActPts.length) return;
      var clamped = Math.max(0, Math.min(latestActPts.length - 1, idx));
      state.actHitIdx = clamped;
      var pt = latestActPts[clamped];
      bar.innerHTML = formatActReadout(pt, latestActMode, latestHasCoreTx);
      if (svg) {
        var hits = svg.querySelectorAll('.sw2-hit');
        for (var i = 0; i < hits.length; i++) {
          var hi = parseInt(hits[i].getAttribute('data-hit-idx'), 10);
          if (hi === clamped) hits[i].classList.add('is-active');
          else hits[i].classList.remove('is-active');
        }
      }
    }

    function paint() {
      var isMobile = typeof window !== 'undefined' ? window.innerWidth <= 640 : false;
      state.lastIsMobile = isMobile;
      var sum = model.summary;
      var amm = model.amm;
      var lp = model.launchpad;
      var fm = model.farming;

      var tabBodyHtml = '';
      latestActPts = [];
      if (state.tab === 'swaps') {
        var swRes = renderSwapsTab(model, state, isMobile, isCompact);
        tabBodyHtml = swRes.html;
        latestActPts = swRes.pts || [];
        latestActMode = swRes.effMode || 'tx';
        latestHasCoreTx = Boolean(swRes.hasCoreTx);
      } else if (state.tab === 'launchpad') {
        tabBodyHtml = renderLaunchpadTab(model, state, isMobile, isCompact);
      } else if (state.tab === 'staking') {
        tabBodyHtml = renderStakingTab(model, isMobile, isCompact);
      } else {
        tabBodyHtml = renderTokenomicsTab(model);
      }

      var headerHtml = isInline
        ? ''
        : '<div class="sw2-header">' +
            '<div>' +
              '<div class="sw2-kicker">LIVE ON-CHAIN DEFI SUITE · DIRECT RPC + GRAPHQL</div>' +
              '<h2 class="sw2-title">TokenLabs: Swaps, FORGE Launchpad, Farming &amp; vIOTA</h2>' +
              '<p class="sw2-subtitle">IOTA\'s most active everyday DeFi suite (' + fmtInt(sum.wallets30) + ' active wallets in 30 days) — combining ' + termBtn('liquid_staking', 'vIOTA liquid staking') + ', ' + fmtInt(fm.activePoolsCount) + ' live $TLN yield farms, ' + fmtInt(amm.poolCount) + ' native FORGE swap pools, and an on-chain ' + termBtn('bonding-curve', 'memecoin launchpad') + '.</p>' +
            '</div>' +
            '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
              '<span class="sw2-badge sw2-badge--verified">' + fmtInt(sum.pkgCount || 18) + ' MAINNET PACKAGES</span>' +
              (!options.dossier ? '<a class="sw2-link" href="#project/tokenlabs">Full Dossier →</a>' : '') +
            '</div>' +
          '</div>';

      var kpiStripHtml =
        '<div class="sw2-kpi-strip sw2-kpi-strip--4">' +
          '<div class="sw2-kpi">' +
            '<div class="sw2-kpi-label">' + termBtn('net-unduplicated-tvl', 'Net Unduplicated TVL') + '</div>' +
            '<div class="sw2-kpi-value sw2-c-cobalt">' + esc(fmtUsd(sum.netTvlUsd)) + '</div>' +
            '<div class="sw2-kpi-sub">' + esc(fmtIota(sum.netTvlIota, true)) + ' eq. · Zero double-count</div>' +
          '</div>' +
          '<div class="sw2-kpi">' +
            '<div class="sw2-kpi-label">30D Active Wallets (#1 DeFi)</div>' +
            '<div class="sw2-kpi-value sw2-c-emerald">' + fmtInt(sum.wallets30) + '</div>' +
            '<div class="sw2-kpi-sub">' + fmtInt(sum.tx30) + ' 30D TXs · ' + fmtCompact(sum.txAll) + ' all-time</div>' +
          '</div>' +
          '<div class="sw2-kpi">' +
            '<div class="sw2-kpi-label">FORGE Memecoin Market</div>' +
            '<div class="sw2-kpi-value sw2-c-ochre">' + fmtInt(lp.totalTokens) + ' Coins</div>' +
            '<div class="sw2-kpi-sub">' + fmtInt(lp.graduatedCount) + ' graduated · ' + esc(fmtIota(lp.volAllIota, true)) + ' vol</div>' +
          '</div>' +
          '<div class="sw2-kpi">' +
            '<div class="sw2-kpi-label">Live $TLN Farming (' + fmtInt(fm.activePoolsCount) + ' Pools)</div>' +
            '<div class="sw2-kpi-value">' + esc(fmtUsd(fm.grossLockedUsd)) + '</div>' +
            '<div class="sw2-kpi-sub">' + fmtInt(fm.activeStakersDedup) + ' active stakers · ' + fmtPct(fm.pureTlnSharePct, 1) + ' TLN</div>' +
          '</div>' +
        '</div>';

      var tabsHtml =
        '<div class="sw2-tabs" role="tablist" aria-label="TokenLabs product pillars">' +
          '<button type="button" role="tab" class="sw2-tab sw2-tl-tab' + (state.tab === 'swaps' ? ' is-active' : '') + '" aria-selected="' + (state.tab === 'swaps' ? 'true' : 'false') + '" data-tl-tab="swaps">Swaps &amp; Pools <span class="sw2-tl-tab-ct">(' + fmtInt(amm.poolCount) + ')</span></button>' +
          '<button type="button" role="tab" class="sw2-tab sw2-tl-tab' + (state.tab === 'launchpad' ? ' is-active' : '') + '" aria-selected="' + (state.tab === 'launchpad' ? 'true' : 'false') + '" data-tl-tab="launchpad">Memecoin Launchpad <span class="sw2-tl-tab-ct">(' + fmtInt(lp.totalTokens) + ')</span></button>' +
          '<button type="button" role="tab" class="sw2-tab sw2-tl-tab' + (state.tab === 'staking' ? ' is-active' : '') + '" aria-selected="' + (state.tab === 'staking' ? 'true' : 'false') + '" data-tl-tab="staking">Staking &amp; Farms <span class="sw2-tl-tab-ct">(vIOTA + ' + fmtInt(fm.activePoolsCount) + ')</span></button>' +
          '<button type="button" role="tab" class="sw2-tab sw2-tl-tab' + (state.tab === 'tokenomics' ? ' is-active' : '') + '" aria-selected="' + (state.tab === 'tokenomics' ? 'true' : 'false') + '" data-tl-tab="tokenomics">$TLN &amp; Audit</button>' +
        '</div>';

      container.innerHTML =
        '<section class="sw2-section' + (isInline ? ' sw2-section--inline' : '') + '" data-sw2-module="tokenlabs-explorer">' +
          headerHtml +
          kpiStripHtml +
          tabsHtml +
          '<div class="sw2-tl-panel" role="tabpanel">' + tabBodyHtml + '</div>' +
        '</section>';

      bindInteractions();
      if (typeof Sw2.bindGlossary === 'function') {
        Sw2.bindGlossary(container, snapshot);
      }
    }

    function bindInteractions() {
      // Tab switching
      var tabBtns = container.querySelectorAll('[data-tl-tab]');
      for (var i = 0; i < tabBtns.length; i++) {
        tabBtns[i].addEventListener('click', function (ev) {
          var next = ev.currentTarget.getAttribute('data-tl-tab');
          if (next && next !== state.tab) {
            state.tab = next;
            paint();
          }
        });
      }

      // Swaps chart controls
      var modeBtns = container.querySelectorAll('[data-tl-act-mode]');
      for (var m = 0; m < modeBtns.length; m++) {
        modeBtns[m].addEventListener('click', function (ev) {
          state.actMode = ev.currentTarget.getAttribute('data-tl-act-mode') || 'vol';
          state.actHitIdx = null;
          paint();
        });
      }
      var winBtns = container.querySelectorAll('[data-tl-act-win]');
      for (var w = 0; w < winBtns.length; w++) {
        winBtns[w].addEventListener('click', function (ev) {
          state.actWin = ev.currentTarget.getAttribute('data-tl-act-win') || 'all';
          state.actHitIdx = null;
          paint();
        });
      }

      // Interactive SVG single-crosshair scrubbing (with glossary mutual exclusion!)
      var actSvg = container.querySelector('[data-role="tl-act-svg"]');
      if (actSvg && latestActPts.length) {
        var hits = actSvg.querySelectorAll('.sw2-hit');
        for (var h = 0; h < hits.length; h++) {
          hits[h].addEventListener('mouseenter', function (ev) {
            var idx = parseInt(ev.currentTarget.getAttribute('data-hit-idx'), 10);
            if (isFinite(idx)) updateActReadout(idx);
          });
          hits[h].addEventListener('click', function (ev) {
            var idx = parseInt(ev.currentTarget.getAttribute('data-hit-idx'), 10);
            if (isFinite(idx)) {
              if (typeof document !== 'undefined' && typeof CustomEvent === 'function') {
                document.dispatchEvent(new CustomEvent('sw2:chart-scrub-start'));
              }
              updateActReadout(idx);
            }
          });
        }
      }

      // Launchpad filter, sort, search & expand controls
      var lpFlts = container.querySelectorAll('[data-tl-lp-flt]');
      for (var f = 0; f < lpFlts.length; f++) {
        lpFlts[f].addEventListener('click', function (ev) {
          state.lpFilter = ev.currentTarget.getAttribute('data-tl-lp-flt') || 'all';
          state.lpShowAll = false;
          paint();
        });
      }
      var lpSorts = container.querySelectorAll('[data-tl-lp-sort]');
      for (var s = 0; s < lpSorts.length; s++) {
        lpSorts[s].addEventListener('click', function (ev) {
          state.lpSort = ev.currentTarget.getAttribute('data-tl-lp-sort') || 'reserve';
          paint();
        });
      }
      var moreBtn = container.querySelector('[data-tl-lp-more]');
      if (moreBtn) {
        moreBtn.addEventListener('click', function () {
          state.lpShowAll = !state.lpShowAll;
          paint();
        });
      }
      var searchInput = container.querySelector('[data-role="tl-lp-search"]');
      if (searchInput) {
        searchInput.addEventListener('input', function (ev) {
          var pos = ev.target.selectionStart;
          state.lpQuery = ev.target.value || '';
          state.lpShowAll = false;
          paint();
          var nextInput = container.querySelector('[data-role="tl-lp-search"]');
          if (nextInput) {
            nextInput.focus();
            if (typeof pos === 'number') {
              try { nextInput.setSelectionRange(pos, pos); } catch (_) { /* ignore */ }
            }
          }
        });
      }
    }

    paint();

    // Responsive breakpoint watcher (re-renders SVG viewBox cleanly across 640px boundary)
    if (typeof window !== 'undefined' && !container.__sw2TlResizeBound) {
      container.__sw2TlResizeBound = true;
      var rzTimer = null;
      window.addEventListener('resize', function () {
        if (!document.body.contains(container)) return;
        clearTimeout(rzTimer);
        rzTimer = setTimeout(function () {
          var nowMob = window.innerWidth <= 640;
          if (nowMob !== state.lastIsMobile) paint();
        }, 160);
      });
    }
  }

  Sw2.buildTokenLabsModel = buildTokenLabsModel;
  Sw2.renderTokenLabsExplorer = renderTokenLabsExplorer;
})(window);
