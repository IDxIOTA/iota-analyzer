/* IOTA Analyzer — Institutional Release Interactive Dashboard Controller
 * Zero-build vanilla JS · Cloudflare Pages (fetch JSON) + Direct file:/// (snapshot.js fallback)
 * Strict Invariants:
 *   - All native token amounts strictly in IOTA (never forbidden prefix units).
 *   - Neutral fee-paying taxonomy: only zero-fee Consensus & System TX is labeled Consensus Noise (0 Fee).
 *   - Complete 24h UTC days only across all charts and sparklines (zero partial-day drop-off cliffs).
 */
(function () {
  'use strict';

  const STATE = {
    data: null,
    lang: 'en',
    activeTab: 'overview',
    overviewWindow: '90d',
    overviewMode: 'daily',
    showHftRef: false,
    rwWindow: '90d',
    rwDonutMode: 'all',
    rwDonutWindow: '90d',
    defiDonutWindow: '90d',
    defiDonutMode: 'all',
    rwFilter: '',
    selectedEntityId: null,
    dossierWindow: '90d',
    dossierMode: 'daily',
    dossierShowAllPkgs: false,
    realMarketsOpen: false,
    rmOriginTab: 'defi',
    rmChartMode: 'trades_cranks',
    rmForensicsWin: '90d',
    rmAllTimeWin: '90d',
    cexWindow: '90d',
    cexSelected: 'all_tracked',
    whaleFlowWindow: '90d',
    whaleCategory: 'all',
    selectedWalletId: null,
    monetaryWindow: '90d',
    burnSource: 'all',
    feeLbMode: 'project',
    feeLbWindow: '30d',
    feeLbShowAll: false,
    storageWindow: 'all',
    simLogMult: 0,
    simFeeIota: 0.002,
    valMoversWindow: '30d',
    valFilter: '',
    valSortCol: 'rank',
    valSortDir: 'asc',
    selectedValidatorAddr: null,
    valHistWindow: 'all',
    defiTvlWindow: '90d',
    defiTvlMode: 'combined',
    covWindow: '30d',
    covSharedExpanded: true,
    rwStageFilter: 'all',
    projPreset: 'base',
    projBaselineWin: '90d',
    projExclTc: false,
    projFeeMode: 'observed',
    projInputs: null,
    projScale: 'linear',
    quickSearchOpen: false,
    quickSearchQuery: '',
    quickSearchIdx: 0,
    activeExplainerKey: null,
    adoptionChartMode: 'wallets',
    rwSortCol: 'tx',
    rwSortDir: 'desc',
    defiDonutSortCol: 'tx',
    defiDonutSortDir: 'desc',
    whaleSortCol: 'total',
    whaleSortDir: 'desc',
    compLeftId: 'turingcerts',
    compRightId: 'jumbo-block',
    calcStakeIota: 50000,
    calcCommPct: 5,
    bridgeWin: '90d',
    defiAccOpen: { pools: true, virtue: false, lst: false, ibtc: false },
    activeDeepDive: null,
    deepDiveOriginTab: 'defi',
    usdt0TxFilter: 'all',
    vusdQuoteMode: 'usd',
    poolsSortCol: 'mtm',
    poolsSortDir: 'desc',
    rmCoinMetric: 'volume',
    rmMktSortCol: 'notional_usd',
    rmMktSortDir: 'desc',
    lstChartMode: 'rate',
    lstAdvAsset: 'stIOTA',
    lstAdvDir: 'sell',
    lstAdvSizeIota: 100000,
    gasScope: 'organic',
    gasType: 'comp',
    gasUnit: 'iota',
    gasWinWeeks: 27,
    gaslessWin: '30d',
    gaslessChartWin: '90d',
    gaslessSortCol: 'sponsored_tx',
    gaslessSortDir: 'desc',
    namesChartView: 'quarterly',
    signalFilter: 'all',
    signalExpanded: false,
    dauScope: 'organic',
    dauCadence: 'daily',
    dauWinDays: 90,
    dauWinWeeks: 26,
    txEconWin: '90d',
    lstFlowWin: 'all',
    burnStacked: true,
    burnFwMode: 'residual',
    fwChartMode: 'full_rail',
    fwChartWinDays: 90,
    selectedSalusTradeId: null,
    salusShowTest: false,
    salusExpandedTrades: {},
    salusPreviewIframes: {},
    salusV1Expanded: false,
    salusV1Filter: 'all',
    salusAlertsOpen: false,
    salusPushEnabled: false,
    siteAlertFilter: 'all',
    openDrawers: {},
    valShowAll: false,
    usdt0ShowAll: false,
    poolsShowAll: false,
    gaslessShowAll: false,
    heroLens: 'activity90d',
    heroWindows: {
      activity90d: '90d',
      realworld: '90d',
      monetary: '90d',
      exchanges: '90d'
    },
    heroActivity: {
      scope: 'all',
      enabled: { hft: true, defi: true, rwp: true, fw: true },
      selectedDayIdx: null,
      isPinned: false,
      hoveredSource: null,
      isReplaying: false,
      replayTimer: null
    },
    heroSeriesCache: null,
    chartBp: (window.IOTACharts && typeof window.IOTACharts.getChartBp === 'function')
      ? window.IOTACharts.getChartBp()
      : (window.innerWidth <= 640 ? 'mob' : window.innerWidth <= 900 ? 'mid' : 'desk'),
    chartWidthBucket: Math.round(window.innerWidth / 48)
  };

  let _heroDayRafId = null;
  let _heroPendingDayIdx = null;
  let _heroDriversCacheKey = '';
  let _heroEntity180Index = null;
  let _heroEntity180SnapRef = null;
  let _heroHumanDailyMap = null;
  let _heroHumanSnapRef = null;

  const DONUT_PALETTE = [
    '#15803D', '#1E40AF', '#0F766E', '#B45309', '#334155',
    '#4338CA', '#BE123C', '#4D7C0F', '#64748B', '#0369A1', '#7C2D12'
  ];

  const VALID_TABS = ['overview', 'realworld', 'exchanges', 'whales', 'monetary', 'defi'];

  /* ------------------------------------------------------------------------
     Formatting & Helpers (Strict IOTA Unit Invariant)
     ------------------------------------------------------------------------ */
  function t(key, params) {
    return window.IOTA_I18N.get(STATE.lang, key, params);
  }

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function fmtInt(n) {
    return Math.round(Number(n || 0)).toLocaleString('en-US');
  }

  function fmtDec(n, dec) {
    return Number(n || 0).toLocaleString('en-US', {
      minimumFractionDigits: dec,
      maximumFractionDigits: dec
    });
  }

  function fmtIota(n, dec) {
    return fmtDec(n, dec === undefined ? 0 : dec) + ' IOTA';
  }

  function fmtBurnIota(n) {
    const val = Number(n || 0);
    if (val === 0) return '0 IOTA';
    if (val >= 1000) return fmtInt(val) + ' IOTA';
    if (val >= 0.1) return fmtDec(val, 1) + ' IOTA';
    if (val >= 0.01) return fmtDec(val, 2) + ' IOTA';
    return fmtDec(val, 3) + ' IOTA';
  }

  function fmtSignedIota(n, dec) {
    const d = dec === undefined ? 0 : dec;
    const val = Number(n || 0);
    const rounded = d === 0 ? Math.round(val) : Number(val.toFixed(d));
    const sign = rounded > 0 ? '+' : rounded < 0 ? '-' : '';
    return sign + fmtDec(Math.abs(rounded), d) + ' IOTA';
  }

  function fmtCompactIota(n, signed) {
    const val = Number(n || 0);
    const abs = Math.abs(val);
    const sign = signed ? (val > 0 ? '+' : val < 0 ? '-' : '') : (val < 0 ? '-' : '');
    if (abs >= 1e9) return sign + (abs / 1e9).toFixed(2) + 'B IOTA';
    if (abs >= 1e6) return sign + (abs / 1e6).toFixed(2) + 'M IOTA';
    if (abs >= 1e3) return sign + (abs / 1e3).toFixed(1) + 'K IOTA';
    return sign + fmtDec(abs, 0) + ' IOTA';
  }

  function fmtCompactNum(n, signed) {
    const val = Number(n || 0);
    const abs = Math.abs(val);
    const sign = signed ? (val > 0 ? '+' : val < 0 ? '-' : '') : (val < 0 ? '-' : '');
    if (abs >= 1e9) return sign + (abs / 1e9).toFixed(2) + 'B';
    if (abs >= 1e6) return sign + (abs / 1e6).toFixed(2) + 'M';
    if (abs >= 1e3) return sign + (abs / 1e3).toFixed(1) + 'K';
    return sign + fmtInt(abs);
  }

  function fmtCompactCount(n) {
    const abs = Math.abs(Number(n || 0));
    if (abs >= 1e9) return (abs / 1e9).toFixed(2) + 'B';
    if (abs >= 1e6) return (abs / 1e6).toFixed(2) + 'M';
    if (abs >= 1e3) return (abs / 1e3).toFixed(1) + 'K';
    return fmtInt(abs);
  }

  function fmtUsd(n, dec) {
    if (n === null || n === undefined || Number.isNaN(Number(n))) return '—';
    const d = dec === undefined ? 0 : dec;
    return '$' + fmtDec(n, d);
  }

  function fmtCompactUsd(n) {
    const abs = Math.abs(Number(n || 0));
    const sign = Number(n || 0) < 0 ? '-' : '';
    if (abs >= 1e6) return sign + '$' + (abs / 1e6).toFixed(2) + 'M';
    if (abs >= 1e3) return sign + '$' + (abs / 1e3).toFixed(1) + 'K';
    return sign + '$' + fmtDec(abs, 0);
  }

  function shortAddr(addr) {
    if (!addr || addr.length < 14) return addr || '—';
    return addr.slice(0, 8) + '…' + addr.slice(-6);
  }

  function tinyAddr(addr) {
    if (!addr || addr.length < 12) return addr || '—';
    return addr.slice(0, 6) + '…' + addr.slice(-4);
  }

  function shortDigest(digest) {
    if (!digest || digest.length < 16) return digest || '—';
    return digest.slice(0, 10) + '…' + digest.slice(-6);
  }

  function fmtUtcStamp(iso) {
    if (!iso) return '—';
    return iso.slice(0, 16).replace('T', ' ') + ' UTC';
  }

  function fmtDateOnly(iso) {
    if (!iso) return '—';
    return String(iso).slice(0, 10);
  }

  function fmtDateWd(iso) {
    if (!iso) return '—';
    const dStr = String(iso).slice(0, 10);
    if (window.IOTA_CHARTS && typeof window.IOTA_CHARTS.formatDateWithWeekdayShort === 'function') {
      return window.IOTA_CHARTS.formatDateWithWeekdayShort(dStr, STATE.lang);
    }
    const dt = new Date(dStr + 'T00:00:00Z');
    if (Number.isNaN(dt.getTime())) return dStr;
    const codes = STATE.lang === 'de' ? ['SO', 'MO', 'DI', 'MI', 'DO', 'FR', 'SA'] : ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
    return dStr + ' (' + codes[dt.getUTCDay()] + ')';
  }

  function fmtUtcWd(iso) {
    if (!iso) return '—';
    const s = String(iso);
    const dPart = fmtDateWd(s.slice(0, 10));
    const tPart = s.length >= 16 ? s.slice(11, 16) : '';
    return tPart ? (dPart + ' · ' + tPart + ' UTC') : dPart;
  }

  function parseHashRoute(rawHash) {
    const h = String(rawHash || '');
    const qIdx = h.indexOf('?');
    const path = qIdx === -1 ? h : h.slice(0, qIdx);
    const queryStr = qIdx === -1 ? '' : h.slice(qIdx + 1);
    const params = {};
    if (queryStr) {
      queryStr.split('&').forEach(function (pair) {
        if (!pair) return;
        const eq = pair.indexOf('=');
        const k = decodeURIComponent(eq === -1 ? pair : pair.slice(0, eq));
        const v = eq === -1 ? '' : decodeURIComponent(pair.slice(eq + 1));
        if (k) params[k] = v;
      });
    }
    return { path: path, params: params };
  }

  function getPartialTodayUtc() {
    const sh = STATE.data && STATE.data.sentio_historical;
    return (sh && sh.partial_today_utc && sh.partial_today_utc.date_utc) || '';
  }

  function winDisplayLabel(winKey) {
    return fmtWinBadgeLocalized(winKey);
  }

  function sanitizeProseBackticks(str) {
    return escHtml(str == null ? '' : str).replace(/`([^`]+)`/g, '<code class="mono">$1</code>');
  }

  function syncMobileHeaderHeight() {
    const hdr = document.getElementById('site-header');
    if (!hdr || typeof hdr.getBoundingClientRect !== 'function') return;
    const h = Math.round(hdr.getBoundingClientRect().height);
    if (h > 0) {
      document.documentElement.style.setProperty('--mobile-header-h', h + 'px');
    }
  }

  function exportSnapshotJson() {
    if (!STATE.data) return;
    const epoch = STATE.data.network_and_monetary.current_epoch.epoch_id;
    const blob = new Blob([JSON.stringify(STATE.data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'iota-analyzer-snapshot-e' + epoch + '.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function buildMobDetailRowHtml(items, actionHtml, extraRowCls) {
    const rowCls = extraRowCls ? ('mob-detail-row ' + extraRowCls) : 'mob-detail-row';
    const gridHtml = (items || []).map(function (it) {
      return (
        '<div class="mob-detail-item">' +
          '<div class="mob-detail-lbl">' + escHtml(it.label) + '</div>' +
          '<div class="mob-detail-val">' + (it.html != null ? it.html : escHtml(it.val)) + '</div>' +
        '</div>'
      );
    }).join('');
    return (
      '<tr class="' + rowCls + '">' +
        '<td colspan="100">' +
          '<div class="mob-detail-card">' +
            '<div class="mob-detail-grid">' + gridHtml + '</div>' +
            (actionHtml ? '<div class="mob-detail-actions">' + actionHtml + '</div>' : '') +
          '</div>' +
        '</td>' +
      '</tr>'
    );
  }

  function renderMobJumpRail(items) {
    if (!items || !items.length) return '';
    return (
      '<nav class="mob-jump-rail" aria-label="Section jump links">' +
        items.map(function (it, idx) {
          return (
            '<button type="button" class="mob-jump-pill ' + (idx === 0 ? 'is-active' : '') + '"' +
              ' data-scroll-target="' + escHtml(it.target) + '"' +
              (it.openDrawer ? ' data-jump-open-drawer="' + escHtml(it.openDrawer) + '"' : '') +
            '>' + escHtml(it.label) + '</button>'
          );
        }).join('') +
      '</nav>'
    );
  }

  function buildTipAttrs(title, rows, note) {
    let out = ' data-tip-title="' + escHtml(title) + '" data-tip-rows="' + escHtml(JSON.stringify(rows || [])) + '"';
    if (note) {
      out += ' data-tip-note="' + escHtml(note) + '"';
    }
    return out;
  }

  /* ------------------------------------------------------------------------
     Inline Plain-Language Explainer Popover (ⓘ)
     ------------------------------------------------------------------------ */
  function infoBtnHtml(key) {
    const title = t('explainers.' + key + '.title');
    const expanded = STATE.activeExplainerKey === key ? 'true' : 'false';
    return '<button type="button" class="info-btn" data-explainer="' + escHtml(key) + '" aria-expanded="' + expanded + '" aria-label="' + escHtml(title) + '" title="' + escHtml(title) + '">ⓘ</button>';
  }

  function closeInfoPopover() {
    const pop = document.getElementById('info-popover');
    if (pop) pop.hidden = true;
    STATE.activeExplainerKey = null;
    document.querySelectorAll('.info-btn[aria-expanded="true"]').forEach(function (b) {
      b.setAttribute('aria-expanded', 'false');
    });
  }

  function openInfoPopover(btnEl, key) {
    const pop = document.getElementById('info-popover');
    if (!pop || !key) return;
    if (STATE.activeExplainerKey === key && !pop.hidden) {
      closeInfoPopover();
      return;
    }
    closeInfoPopover();
    hideTooltip();
    STATE.activeExplainerKey = key;
    if (btnEl) btnEl.setAttribute('aria-expanded', 'true');

    const title = t('explainers.' + key + '.title');
    const body = t('explainers.' + key + '.body');
    pop.innerHTML =
      '<div class="info-popover-head">' +
        '<div>' +
          '<div class="info-popover-kicker">' + escHtml(t('explainers.badge')) + '</div>' +
          '<div class="info-popover-title">' + escHtml(title) + '</div>' +
        '</div>' +
        '<button type="button" class="info-popover-close" id="info-popover-close" aria-label="' + escHtml(t('explainers.closeLabel')) + '">×</button>' +
      '</div>' +
      '<p class="info-popover-body">' + escHtml(body) + '</p>';
    pop.hidden = false;

    if (window.innerWidth <= 640) {
      pop.style.left = '';
      pop.style.top = '';
      return;
    }

    const hr = btnEl ? btnEl.getBoundingClientRect() : { left: 24, bottom: 80, top: 80, width: 20 };
    const pr = pop.getBoundingClientRect();
    let left = hr.left + hr.width / 2 - pr.width / 2;
    if (left + pr.width > window.innerWidth - 12) left = window.innerWidth - pr.width - 12;
    if (left < 12) left = 12;
    let top = hr.bottom + 8;
    if (top + pr.height > window.innerHeight - 12) {
      top = hr.top - pr.height - 8;
    }
    if (top < 12) top = 12;
    pop.style.left = Math.round(left) + 'px';
    pop.style.top = Math.round(top) + 'px';
  }

  /* ------------------------------------------------------------------------
     Global Quick-Jump Search Modal (/)
     ------------------------------------------------------------------------ */
  function buildQuickSearchItems() {
    if (!STATE.data) return [];
    const items = [
      { kind: 'tab', badge: t('search.catTab'), badgeCls: 'tag-cobalt', title: t('nav.overview'), sub: 'Monetary reality, narrative, coverage & signal vs. noise', keywords: 'overview home summary narrative coverage', action: { type: 'tab', tab: 'overview' } },
      { kind: 'tab', badge: t('search.catTab'), badgeCls: 'tag-verified', title: t('nav.realworld'), sub: 'Real-World projects, frameworks, radar & 2027 outlook', keywords: 'real world enterprise adoption projects frameworks', action: { type: 'tab', tab: 'realworld' } },
      { kind: 'outlook', badge: t('search.catTab'), badgeCls: 'tag-cobalt', title: t('search.outlookLabel'), sub: t('search.outlookSub'), keywords: '2027 2028 projection forecast outlook simulator scenario tx', action: { type: 'outlook' } },
      { kind: 'tab', badge: t('search.catTab'), badgeCls: 'tag-watch', title: t('nav.exchanges'), sub: 'Named venues, custody clusters U1–U5 & netflows', keywords: 'exchanges cex inflow outflow netflow custody', action: { type: 'tab', tab: 'exchanges' } },
      { kind: 'tab', badge: t('search.catTab'), badgeCls: 'tag-watch', title: t('nav.whales'), sub: 'Whale-to-CEX regime, holder cohorts & 11 genesis dossiers', keywords: 'whales cohorts genesis timelocks foundation ops', action: { type: 'tab', tab: 'whales' } },
      { kind: 'tab', badge: t('search.catTab'), badgeCls: 'tag-watch', title: t('nav.monetary'), sub: 'Real staking yield, gas burn, storage fund & 60 validators', keywords: 'monetary staking yield inflation burn storage fund validators', action: { type: 'tab', tab: 'monetary' } },
      { kind: 'tab', badge: t('search.catTab'), badgeCls: 'tag-watch', title: t('nav.defi'), sub: 'TVL reconciliation, stablecoins, perpetuals OI & funding', keywords: 'defi market tvl usdt0 vusd perp open interest', action: { type: 'tab', tab: 'defi' } },
      { kind: 'section', badge: t('search.catTab'), badgeCls: 'tag-cobalt', title: t('monetary.calcTitle'), sub: t('monetary.calcSub'), keywords: 'staking calculator yield apy dilution commission reward', action: { type: 'section', tab: 'monetary', selector: '#monetary-staking-calc' } },
      { kind: 'deepdive', badge: t('search.catDefi'), badgeCls: 'tag-cobalt', title: t('defi.hubUsdt0Title'), sub: 'LayerZero OFT Ethereum Mainnet (EID 30101), Top 20 Bridgers & Transfers', keywords: 'usdt0 bridge layerzero ethereum oft inflow outflow bridgers transfers', action: { type: 'deepdive', hash: '#bridge/usdt0', origin: 'defi' } },
      { kind: 'deepdive', badge: t('search.catDefi'), badgeCls: 'tag-red', title: t('defi.hubVusdTitle'), sub: '494D VUSD USD/IOTA peg curve, Aug 28 incident & Virtue vaults', keywords: 'vusd peg depeg virtue switchboard oracle exploit vault stablecoin', action: { type: 'deepdive', hash: '#defi/vusd-peg', origin: 'defi' } },
      { kind: 'deepdive', badge: t('search.catDefi'), badgeCls: 'tag-verified', title: t('defi.hubPoolsTitle'), sub: '$35.02M all-time volume, 14 pools & AMM spot price audit', keywords: 'pools finance dex amm volume swaps liquidity reserves price audit', action: { type: 'deepdive', hash: '#defi/pools-finance', origin: 'defi' } },
      { kind: 'deepdive', badge: t('search.catDefi'), badgeCls: 'tag-verified', title: t('defi.hubLstTitle'), sub: 'Swirl stIOTA sunset, TokenLabs vIOTA, Idunn IDUNN & BALDUR + Advisor', keywords: 'lst liquid staking swirl stiota tokenlabs viota idunn baldur advisor sunset', action: { type: 'deepdive', hash: '#defi/lst-staking', origin: 'defi' } },
      { kind: 'deepdive', badge: t('search.catTab'), badgeCls: 'tag-cobalt', title: t('deepdives.wallets.title'), sub: 'Active wallets, Move deploys & 180D gas fee percentiles (P50–P99)', keywords: 'wallets builders developers move packages gas fee percentiles p50 p95 p99', action: { type: 'deepdive', hash: '#network/wallets-builders', origin: 'overview' } },
      { kind: 'deepdive', badge: t('search.catTab'), badgeCls: 'tag-verified', title: t('deepdives.gasless.title'), sub: 'Who uses gasless UX & Top 20 Gas-Sponsor wallets ($40.26/mo RW)', keywords: 'gasless ux sponsor gas station subsidy sponsored transactions', action: { type: 'deepdive', hash: '#network/gasless-ux', origin: 'overview' } },
      { kind: 'deepdive', badge: t('search.catDefi'), badgeCls: 'tag-cobalt', title: t('defi.hubNamesTitle'), sub: '3,111 live .iota names, 2027-Q1 renewal cliff & Genesis auctions', keywords: 'iota names domains subnames auctions tradeport cliff renewal', action: { type: 'deepdive', hash: '#ecosystem/iota-names', origin: 'defi' } },
      { kind: 'section', badge: t('search.catTab'), badgeCls: 'tag-verified', title: t('realworld.compTitle'), sub: 'Compare any 2 tracked real-world projects side by side', keywords: 'compare projects benchmark real world gasless', action: { type: 'section', tab: 'realworld', selector: '#rw-project-comparator' } },
      { kind: 'hft', badge: t('search.catHft'), badgeCls: 'tag-hft', title: 'REAL Markets Analytics (13 Markets, $302M Vol & Forensics)', sub: 'All-time volume, NVDA-USDT, Dec 17 v7 shift, Human vs. Bots & USDT0 vaults', keywords: 'real markets forensics human bots perps clob nvda btc eth volume v7', action: { type: 'real_markets' } }
    ];

    const ea = (STATE.data.sentio_historical && STATE.data.sentio_historical.entity_attribution) || {};
    const groupDefs = [
      { key: 'real_world_projects', badge: t('search.catProject'), cls: 'tag-verified' },
      { key: 'iota_frameworks', badge: t('search.catFramework'), cls: 'tag-shared' },
      { key: 'hft_fee_paying', badge: t('search.catHft'), cls: 'tag-hft' },
      { key: 'defi_bridge_infra', badge: t('search.catDefi'), cls: 'tag-cobalt' }
    ];
    groupDefs.forEach(function (gd) {
      (ea[gd.key] || []).forEach(function (e) {
        if (!e || !e.id) return;
        const isRm = e.id.indexOf('real-markets') === 0;
        items.push({
          kind: gd.key,
          badge: gd.badge,
          badgeCls: gd.cls,
          title: e.name,
          sub: e.short_description || e.id,
          keywords: [e.id, e.name, e.short_description || '', e.status || ''].join(' '),
          action: isRm ? { type: 'real_markets' } : { type: 'entity', id: e.id }
        });
      });
    });

    ((STATE.data.genesis_whales && STATE.data.genesis_whales.wallets) || []).forEach(function (w) {
      items.push({
        kind: 'whale',
        badge: t('search.catWhale'),
        badgeCls: w.category === 'foundation_ops' ? 'tag-cobalt' : 'tag-pending',
        title: w.label,
        sub: fmtCompactIota(w.total_iota, false) + ' · ' + shortAddr(w.address),
        keywords: [w.id, w.label, w.category, w.address, w.note || ''].join(' '),
        action: { type: 'wallet', id: w.id }
      });
    });

    const cust = STATE.data.exchange_custody || {};
    (cust.exchanges || []).forEach(function (ex) {
      items.push({
        kind: 'exchange',
        badge: t('search.catExchange'),
        badgeCls: 'tag-watch',
        title: ex.name,
        sub: ex.liquid_balance_iota > 0 ? fmtCompactIota(ex.liquid_balance_iota, false) : 'Seed pending',
        keywords: [ex.id, ex.name, 'exchange cex'].join(' '),
        action: { type: 'exchange', id: ex.id }
      });
    });
    ((cust.unattributed_clusters && cust.unattributed_clusters.clusters) || []).forEach(function (cl) {
      const label = cl.id.replace('cluster_', 'Cluster ').toUpperCase().replace('CLUSTER ', 'Cluster ');
      items.push({
        kind: 'exchange',
        badge: t('search.catExchange'),
        badgeCls: 'tag-cluster',
        title: label,
        sub: cl.wallet_count + ' wallets · ' + fmtCompactIota(cl.liquid_balance_iota, false),
        keywords: [cl.id, label, cl.primary_hot_wallet || '', 'cluster exchange'].join(' '),
        action: { type: 'exchange', id: cl.id }
      });
    });

    getStakingValidators().slice(0, 20).forEach(function (v) {
      items.push({
        kind: 'validator',
        badge: t('search.catValidator'),
        badgeCls: 'tag-watch',
        title: v.name,
        sub: 'Rank #' + v.rank + ' · ' + fmtCompactIota(v.staked_iota, false) + ' · ' + fmtDec(v.apy_pct, 2) + '% APY',
        keywords: [v.name, v.address, 'validator staking'].join(' '),
        action: { type: 'validator', addr: v.address }
      });
    });

    return items;
  }

  function filterQuickSearchItems(query) {
    const all = buildQuickSearchItems();
    const q = (query || '').trim().toLowerCase();
    if (!q) return all.slice(0, 14);
    const terms = q.split(/\s+/).filter(Boolean);
    const scored = [];
    all.forEach(function (it) {
      const titleLow = (it.title || '').toLowerCase();
      const hay = (titleLow + ' ' + (it.keywords || '').toLowerCase());
      let ok = true;
      for (let i = 0; i < terms.length; i++) {
        if (hay.indexOf(terms[i]) === -1) { ok = false; break; }
      }
      if (!ok) return;
      let score = 1;
      if (titleLow.indexOf(q) === 0) score += 10;
      else if (titleLow.indexOf(q) !== -1) score += 5;
      if (it.kind === 'real_world_projects' || it.kind === 'outlook') score += 2;
      scored.push({ item: it, score: score });
    });
    scored.sort(function (a, b) { return b.score - a.score; });
    return scored.slice(0, 14).map(function (s) { return s.item; });
  }

  let CURRENT_SEARCH_RESULTS = [];

  function renderQuickSearchResults() {
    const listEl = document.getElementById('quick-search-results');
    if (!listEl) return;
    CURRENT_SEARCH_RESULTS = filterQuickSearchItems(STATE.quickSearchQuery);
    if (STATE.quickSearchIdx >= CURRENT_SEARCH_RESULTS.length) STATE.quickSearchIdx = 0;
    if (!CURRENT_SEARCH_RESULTS.length) {
      listEl.innerHTML = '<div class="qsearch-empty">' + escHtml(t('search.empty')) + '</div>';
      return;
    }
    listEl.innerHTML = CURRENT_SEARCH_RESULTS.map(function (it, idx) {
      return (
        '<button type="button" class="qsearch-item ' + (idx === STATE.quickSearchIdx ? 'active' : '') + '" role="option" aria-selected="' + (idx === STATE.quickSearchIdx ? 'true' : 'false') + '" data-qsearch-idx="' + idx + '">' +
          '<div class="qsearch-item-main">' +
            '<div class="qsearch-item-title">' + escHtml(it.title) + '</div>' +
            '<div class="qsearch-item-sub">' + escHtml(it.sub) + '</div>' +
          '</div>' +
          '<span class="tag-badge ' + it.badgeCls + '">' + escHtml(it.badge) + '</span>' +
        '</button>'
      );
    }).join('');
  }

  function openQuickSearch() {
    const modal = document.getElementById('quick-search-modal');
    const inp = document.getElementById('quick-search-input');
    if (!modal || !inp) return;
    closeInfoPopover();
    hideTooltip();
    STATE.quickSearchOpen = true;
    STATE.quickSearchQuery = '';
    STATE.quickSearchIdx = 0;
    inp.value = '';
    inp.setAttribute('placeholder', t('search.placeholder'));
    modal.hidden = false;
    renderQuickSearchResults();
    setTimeout(function () { inp.focus(); }, 10);
  }

  function closeQuickSearch() {
    const modal = document.getElementById('quick-search-modal');
    if (modal) modal.hidden = true;
    STATE.quickSearchOpen = false;
  }

  function activateQuickSearchItem(item) {
    if (!item || !item.action) return;
    closeQuickSearch();
    const act = item.action;
    if (act.type === 'tab') {
      setActiveTab(act.tab, { clearDossier: true });
      window.scrollTo({ top: 0, behavior: 'auto' });
    } else if (act.type === 'outlook') {
      jumpToTabAndSection('realworld', '#section-rw-outlook');
    } else if (act.type === 'section') {
      jumpToTabAndSection(act.tab, act.selector);
    } else if (act.type === 'deepdive') {
      openDeepDive(act.hash, act.origin || 'defi', true);
    } else if (act.type === 'entity') {
      openEntityDossier(act.id, true);
    } else if (act.type === 'real_markets') {
      openRealMarketsForensics(STATE.activeTab || 'realworld', true);
    } else if (act.type === 'wallet') {
      openWalletDossier(act.id, true);
    } else if (act.type === 'exchange') {
      STATE.cexSelected = act.id;
      setActiveTab('exchanges', { clearDossier: true });
      renderExchanges();
      window.scrollTo({ top: 0, behavior: 'auto' });
    } else if (act.type === 'validator') {
      openValidatorDossier(act.addr, true);
    }
  }

  /* ------------------------------------------------------------------------
     Data Loading (HTTP fetch with file:/// fallback -> zero console errors)
     ------------------------------------------------------------------------ */
  function loadSnapshot() {
    const isHttp = window.location.protocol === 'http:' || window.location.protocol === 'https:';
    if (isHttp && typeof window.fetch === 'function') {
      return window.fetch('./data/snapshot.json', { cache: 'no-store' })
        .then(function (resp) {
          if (!resp.ok) throw new Error('HTTP ' + resp.status);
          return resp.json();
        })
        .catch(function () {
          return window.__IOTA_SNAPSHOT__;
        });
    }
    return Promise.resolve(window.__IOTA_SNAPSHOT__);
  }

  /* ------------------------------------------------------------------------
     Derived Data Helpers (Complete 24h UTC Days Only)
     ------------------------------------------------------------------------ */
  function getCompleteDailyActivity() {
    const partial = getPartialTodayUtc();
    const rows = (STATE.data.sentio_historical.daily_activity_all || []).filter(function (r) {
      return !partial || r.d !== partial;
    });
    rows.sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; });
    return rows;
  }

  function getOverviewWindowData(winKey) {
    const allRows = getCompleteDailyActivity();
    const windows = STATE.data.sentio_historical.activity_windows || {};
    const stats = windows[winKey] || windows['90d'];
    const sliceMap = { '14d': 14, '30d': 30, '90d': 90, '180d': 180 };
    const rows = winKey === 'all' ? allRows : allRows.slice(-(sliceMap[winKey] || 90));
    return {
      winKey: winKey,
      winLabel: winDisplayLabel(winKey),
      rows: rows,
      stats: stats
    };
  }

  function getCompleteHistoricalTvl() {
    const partial = getPartialTodayUtc();
    const rows = (STATE.data.defi_and_bridges.historical_tvl || []).filter(function (r) {
      return !partial || r.date_utc !== partial;
    });
    rows.sort(function (a, b) { return a.date_utc < b.date_utc ? -1 : a.date_utc > b.date_utc ? 1 : 0; });
    return rows;
  }

  function getCompleteCombinedTvl() {
    const partial = getPartialTodayUtc();
    const rows = (STATE.data.defi_and_bridges.combined_tvl_history || []).filter(function (r) {
      return !partial || r.d !== partial;
    });
    rows.sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; });
    return rows;
  }

  function getCompleteRealMarketsHistory() {
    const partial = getPartialTodayUtc();
    const rows = (STATE.data.defi_and_bridges.real_markets_usdt0_history || []).filter(function (r) {
      return !partial || r.d !== partial;
    });
    rows.sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; });
    return rows;
  }

  function getCompleteEpochHistory() {
    const partial = getPartialTodayUtc();
    const rows = (STATE.data.network_and_monetary.epoch_history_all || []).filter(function (r) {
      return !partial || r.date_utc !== partial;
    });
    rows.sort(function (a, b) { return a.epoch - b.epoch; });
    return rows;
  }

  function getCompleteStorageFundHistory() {
    const partial = getPartialTodayUtc();
    const rows = (STATE.data.network_and_monetary.storage_fund_history || []).filter(function (r) {
      return !partial || r.d !== partial;
    });
    rows.sort(function (a, b) { return a.epoch - b.epoch; });
    return rows;
  }

  function getCexSummary(winKey) {
    const cexFlows = STATE.data && STATE.data.sentio_historical && STATE.data.sentio_historical.cex_flows;
    if (!cexFlows) return { date_range_utc: ['', ''], all_tracked_total: {}, named_total: {}, clusters_total: {}, by_exchange: {} };
    if (winKey !== 'all' && cexFlows['summary_' + winKey]) {
      return cexFlows['summary_' + winKey];
    }
    if (winKey !== 'all') {
      return cexFlows.summary_30d || { date_range_utc: ['', ''], all_tracked_total: {}, named_total: {}, clusters_total: {}, by_exchange: {} };
    }
    const partial = getPartialTodayUtc();
    function blankBucket() {
      return { inflow_iota: 0, sweep_inflow_iota: 0, outflow_iota: 0, netflow_iota: 0, inflow_tx_count: 0, outflow_tx_count: 0, excluded_internal_rebalance_tx_count: 0 };
    }
    function addRow(b, r) {
      b.inflow_iota += Number(r.in || 0);
      b.sweep_inflow_iota += Number(r.swp || 0);
      b.outflow_iota += Number(r.out || 0);
      b.netflow_iota += Number(r.net || 0);
      b.inflow_tx_count += Number(r.in_n || 0);
      b.outflow_tx_count += Number(r.out_n || 0);
      b.excluded_internal_rebalance_tx_count += Number(r.excl_n || 0);
    }
    const allTot = blankBucket();
    const namedTot = blankBucket();
    const clustTot = blankBucket();
    const byEx = {};
    let minD = '';
    let maxD = '';
    (cexFlows.daily_cex_flows_all || []).forEach(function (r) {
      if (!r || !r.d || (partial && r.d === partial)) return;
      if (!minD || r.d < minD) minD = r.d;
      if (!maxD || r.d > maxD) maxD = r.d;
      addRow(allTot, r);
      if (r.grp === 'named') addRow(namedTot, r);
      else if (r.grp === 'cluster') addRow(clustTot, r);
      if (r.ex) {
        if (!byEx[r.ex]) byEx[r.ex] = blankBucket();
        addRow(byEx[r.ex], r);
      }
    });
    return {
      date_range_utc: [minD || '—', maxD || '—'],
      all_tracked_total: allTot,
      named_total: namedTot,
      clusters_total: clustTot,
      by_exchange: byEx
    };
  }

  function getCexDailySeries(entityId, winKey) {
    const partial = getPartialTodayUtc();
    const cexFlows = STATE.data.sentio_historical.cex_flows;
    const summary = getCexSummary(winKey);
    const dateMin = summary.date_range_utc[0];
    const dateMax = summary.date_range_utc[1];

    const allDaysSet = new Set();
    const byDay = {};
    (cexFlows.daily_cex_flows_all || []).forEach(function (row) {
      if (partial && row.d === partial) return;
      if (row.d < dateMin || row.d > dateMax) return;
      allDaysSet.add(row.d);

      const matches =
        entityId === 'all_tracked' ||
        (entityId === 'named_total' && row.grp === 'named') ||
        (entityId === 'clusters_total' && row.grp === 'cluster') ||
        row.ex === entityId;

      if (!matches) return;
      if (!byDay[row.d]) {
        byDay[row.d] = {
          day_utc: row.d,
          inflow_iota: 0,
          outflow_iota: 0,
          netflow_iota: 0,
          excl_n: 0
        };
      }
      byDay[row.d].inflow_iota += Number(row.in || 0);
      byDay[row.d].outflow_iota += Number(row.out || 0);
      byDay[row.d].netflow_iota += Number(row.net || 0);
      byDay[row.d].excl_n += Number(row.excl_n || 0);
    });

    const sortedDays = Array.from(allDaysSet).sort();
    let runningCum = 0;
    return sortedDays.map(function (day) {
      const rec = byDay[day] || {
        day_utc: day,
        inflow_iota: 0,
        outflow_iota: 0,
        netflow_iota: 0,
        excl_n: 0
      };
      runningCum += rec.netflow_iota;
      return {
        day_utc: day,
        inflow_iota: rec.inflow_iota,
        outflow_iota: rec.outflow_iota,
        netflow_iota: rec.netflow_iota,
        excl_n: rec.excl_n,
        cum_iota: runningCum
      };
    });
  }

  function findEntityRecord(entityId) {
    if (!entityId || !STATE.data) return null;
    const ea = STATE.data.sentio_historical.entity_attribution || {};
    const groups = [
      { key: 'real_world_projects', kind: 'project' },
      { key: 'iota_frameworks', kind: 'framework' },
      { key: 'hft_fee_paying', kind: 'hft' },
      { key: 'defi_bridge_infra', kind: 'defi' }
    ];
    for (let g = 0; g < groups.length; g++) {
      const arr = ea[groups[g].key] || [];
      for (let i = 0; i < arr.length; i++) {
        if (arr[i].id === entityId) {
          return {
            entity: arr[i],
            kind: groups[g].kind,
            dir: (STATE.data.entity_directory || {})[entityId] || null
          };
        }
      }
    }
    return null;
  }

  function findAllEntitiesFlat() {
    const ea = (STATE.data && STATE.data.sentio_historical && STATE.data.sentio_historical.entity_attribution) || {};
    const out = [];
    ['real_world_projects', 'iota_frameworks', 'hft_fee_paying', 'defi_bridge_infra'].forEach(function (k) {
      (ea[k] || []).forEach(function (e) {
        if (e && e.id) out.push(e);
      });
    });
    return out;
  }

  function findWalletRecord(walletId) {
    if (!walletId || !STATE.data || !STATE.data.genesis_whales) return null;
    const arr = STATE.data.genesis_whales.wallets || [];
    for (let i = 0; i < arr.length; i++) {
      if (arr[i].id === walletId) return arr[i];
    }
    return null;
  }

  function getStakingValidators() {
    if (!STATE.data) return [];
    if (STATE.data.staking && STATE.data.staking.validators && STATE.data.staking.validators.length) {
      return STATE.data.staking.validators;
    }
    return (STATE.data.staking_and_decentralization && STATE.data.staking_and_decentralization.validators) || [];
  }

  function getValidatorHistory() {
    if (!STATE.data) return null;
    return (STATE.data.staking && STATE.data.staking.validator_history) ||
           (STATE.data.staking_and_decentralization && STATE.data.staking_and_decentralization.validator_history) ||
           null;
  }

  function findValidatorRecord(address) {
    if (!address || !STATE.data) return null;
    const active = getStakingValidators().find(function (v) { return v.address === address; }) || null;
    const vh = getValidatorHistory();
    const hist = vh && vh.by_validator ? vh.by_validator[address] : null;
    if (!active && !hist) return null;
    return {
      address: address,
      active: active,
      hist: hist,
      name: (active && active.name) || (hist && hist.name) || shortAddr(address),
      status: active ? 'active' : ((hist && hist.status) || 'inactive')
    };
  }

  function getNakamotoTooltipData() {
    const sd = STATE.data.staking_and_decentralization;
    return {
      title: t('rail.nakamotoTipTitle', { n: sd.nakamoto_voting_power }),
      rows: [
        [t('rail.nakamotoRowVp'), String(sd.nakamoto_voting_power) + ' validators', '#1E40AF'],
        [t('rail.nakamotoRowRaw'), String(sd.nakamoto_stake) + ' validators', '#4A4A4A'],
        [t('rail.nakamotoRow50'), String(sd.nakamoto_50pct_voting_power) + ' validators', '#0F766E']
      ],
      note: t('rail.nakamotoTipNote', {
        n: sd.nakamoto_voting_power,
        raw: sd.nakamoto_stake
      })
    };
  }

  function gaslessBadgeHtml(pct, tx30) {
    if (pct == null || Number.isNaN(Number(pct))) return '<span class="mono c-muted">—</span>';
    if (tx30 != null && Number(tx30) === 0) return '<span class="mono c-muted">—</span>';
    const v = Number(pct);
    if (v >= 99.5) return '<span class="gasless-pill is-full">' + escHtml(t('realworld.gaslessFull')) + '</span>';
    if (v > 0) return '<span class="gasless-pill is-partial">' + escHtml(t('realworld.gaslessPartial', { pct: fmtDec(v, v >= 10 ? 0 : 1) })) + '</span>';
    return '<span class="gasless-pill is-self">' + escHtml(t('realworld.gaslessSelf')) + '</span>';
  }

  function sortIndHtml(activeCol, activeDir, col) {
    if (activeCol !== col) return '';
    return '<span class="sort-ind">' + (activeDir === 'asc' ? '▲' : '▼') + '</span>';
  }

  function renderIotaNamesMonthlySpark(series) {
    const charts = window.IOTACharts || window.IOTA_CHARTS;
    if (charts && typeof charts.renderIotaNamesMonthlySpark === 'function') {
      return charts.renderIotaNamesMonthlySpark(series, { lang: STATE.lang });
    }
    return '';
  }

  /* ------------------------------------------------------------------------
     R03: Universal Mobile Readout Bar & Delegated Touch-Scrub Controller
     ------------------------------------------------------------------------ */
  let LAST_POINTER_WAS_TOUCH = false;

  function isMobileOrTouchContext(evt) {
    if (window.innerWidth <= 640) return true;
    if (evt && (evt.pointerType === 'touch' || evt.pointerType === 'pen')) return true;
    if (
      window.innerWidth <= 900 &&
      window.matchMedia &&
      window.matchMedia('(hover: none) and (pointer: coarse)').matches
    ) {
      return true;
    }
    return false;
  }

  function getReadoutHostForSvg(svg) {
    if (!svg || !svg.parentElement) return null;
    if (svg.parentElement.classList.contains('hero-dock-svg') && svg.parentElement.parentElement) {
      return { parent: svg.parentElement.parentElement, ref: svg.parentElement };
    }
    return { parent: svg.parentElement, ref: svg };
  }

  function findReadoutBarForSvg(svg) {
    const host = getReadoutHostForSvg(svg);
    if (!host || !host.ref) return null;
    const prev = host.ref.previousElementSibling;
    if (prev && prev.classList && prev.classList.contains('chart-readout-bar')) return prev;
    return null;
  }

  function findSvgForReadoutBar(bar) {
    if (!bar || !bar.nextElementSibling) return null;
    const nxt = bar.nextElementSibling;
    if (nxt.tagName && nxt.tagName.toLowerCase() === 'svg') return nxt;
    if (nxt.querySelector) return nxt.querySelector('svg.chart-svg, .donut-svg-wrap > svg, svg');
    return null;
  }

  function renderIdleReadoutBarInner(bar) {
    bar.classList.remove('is-scrubbing');
    bar.innerHTML =
      '<div class="crb-main"><span class="crb-idle">' + escHtml(t('mobile.readoutIdle')) + '</span></div>' +
      '<button type="button" class="crb-clear" hidden aria-label="' + escHtml(t('mobile.readoutClear')) + '">✕</button>';
  }

  function ensureMobileReadoutBars(root) {
    const scope = root || document.querySelector('.stage') || document;
    if (!scope || !scope.querySelectorAll) return;
    const svgs = scope.querySelectorAll('svg.chart-svg, .donut-svg-wrap > svg');
    svgs.forEach(function (svg) {
      if (svg.closest && svg.closest('.hero-pie-pane')) return;
      if (!svg.querySelector('.chart-hit, .donut-slice')) return;
      const existing = findReadoutBarForSvg(svg);
      if (existing) {
        if (!existing.classList.contains('is-scrubbing')) {
          const idleSpan = existing.querySelector('.crb-idle');
          if (idleSpan) idleSpan.textContent = t('mobile.readoutIdle');
        }
        return;
      }
      const host = getReadoutHostForSvg(svg);
      if (!host || !host.parent) return;
      const bar = document.createElement('div');
      bar.className = 'chart-readout-bar';
      bar.setAttribute('role', 'status');
      bar.setAttribute('aria-live', 'polite');
      renderIdleReadoutBarInner(bar);
      host.parent.insertBefore(bar, host.ref);
    });
  }

  function resetReadoutBar(bar, svg) {
    if (bar) renderIdleReadoutBarInner(bar);
    if (svg) {
      svg.querySelectorAll('.chart-hit.is-active, .donut-slice.is-active').forEach(function (el) {
        el.classList.remove('is-active');
      });
      svg.classList.remove('is-touch-scrub');
      delete svg.dataset.previewEntityId;
    }
  }

  function populateReadoutBar(bar, hitEl, opts) {
    if (!bar || !hitEl) return;
    const isDonut = Boolean(opts && opts.donutEntityId);
    if (isDonut) {
      const lbl = hitEl.getAttribute('data-slice-label') || hitEl.getAttribute('data-tip-title') || '';
      const val = hitEl.getAttribute('data-slice-val') || '';
      const pct = hitEl.getAttribute('data-slice-pct') || '';
      const valDisplay = val || pct;
      bar.classList.add('is-scrubbing');
      bar.innerHTML =
        '<div class="crb-main">' +
          '<span class="crb-date">' + escHtml(lbl) + '</span>' +
          (valDisplay ? '<span class="crb-vals"><span class="crb-val"><strong>' + escHtml(valDisplay) + '</strong></span></span>' : '') +
        '</div>' +
        '<button type="button" class="crb-action" data-crb-entity-id="' + escHtml(opts.donutEntityId) + '">' + escHtml(t('mobile.openDossier')) + '</button>' +
        '<button type="button" class="crb-clear" aria-label="' + escHtml(t('mobile.readoutClear')) + '">✕</button>';
      return;
    }

    const title = hitEl.getAttribute('data-tip-title') || '';
    let rows = [];
    try {
      rows = JSON.parse(hitEl.getAttribute('data-tip-rows') || '[]');
    } catch (err) {
      rows = [];
    }
    const preRows = [];
    const postRows = [];
    let sawSep = false;
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (!r) continue;
      if (r[0] === '---') { sawSep = true; continue; }
      if (!r[1]) continue;
      if (sawSep) postRows.push(r);
      else preRows.push(r);
    }
    let chosenRows = [];
    if (sawSep && postRows.length > 0 && (preRows.length + postRows.length) > 4) {
      chosenRows = preRows.slice(0, 2).concat(postRows.slice(0, 2));
      if (chosenRows.length < 4) {
        chosenRows = preRows.slice(0, 4 - postRows.length).concat(postRows.slice(0, 4));
      }
    } else {
      chosenRows = preRows.concat(postRows).slice(0, 4);
    }
    const valItems = chosenRows.map(function (r) {
      return '<span class="crb-val">' + escHtml(r[0]) + ': <strong style="color:' + escHtml(r[2] || '#000000') + ';">' + escHtml(r[1]) + '</strong></span>';
    });
    bar.classList.add('is-scrubbing');
    bar.innerHTML =
      '<div class="crb-main">' +
        (title ? '<span class="crb-date">' + escHtml(title) + '</span>' : '') +
        (valItems.length ? '<span class="crb-vals">' + valItems.join('') + '</span>' : '') +
      '</div>' +
      '<button type="button" class="crb-clear" aria-label="' + escHtml(t('mobile.readoutClear')) + '">✕</button>';
  }

  function findNearestChartHit(svg, clientX, clientY) {
    const hits = svg.querySelectorAll('.chart-hit');
    if (!hits || !hits.length) return null;
    const rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return hits[0];
    const vb = svg.viewBox && svg.viewBox.baseVal;
    const vbW = (vb && vb.width) ? vb.width : rect.width;
    const vbH = (vb && vb.height) ? vb.height : rect.height;
    const vbX = (vb && vb.x) ? vb.x : 0;
    const vbY = (vb && vb.y) ? vb.y : 0;
    const svgX = vbX + ((clientX - rect.left) / rect.width) * vbW;
    const svgY = vbY + ((clientY - rect.top) / rect.height) * vbH;

    let hasCx = false;
    let hasCy = false;
    for (let i = 0; i < hits.length; i++) {
      if (hits[i].hasAttribute('data-cx')) hasCx = true;
      if (hits[i].hasAttribute('data-cy')) hasCy = true;
      if (hasCx && hasCy) break;
    }
    const isMixed = hasCx && hasCy;

    let best = null;
    let bestDist = Infinity;
    for (let i = 0; i < hits.length; i++) {
      const h = hits[i];
      let d = Infinity;
      if (!isMixed && hasCx && h.hasAttribute('data-cx')) {
        const cx = parseFloat(h.getAttribute('data-cx'));
        if (!Number.isNaN(cx)) d = Math.abs(cx - svgX);
      } else if (!isMixed && hasCy && h.hasAttribute('data-cy')) {
        const cy = parseFloat(h.getAttribute('data-cy'));
        if (!Number.isNaN(cy)) d = Math.abs(cy - svgY);
      } else {
        const hr = h.getBoundingClientRect();
        const clampedX = Math.max(hr.left, Math.min(clientX, hr.right));
        const clampedY = Math.max(hr.top, Math.min(clientY, hr.bottom));
        d = Math.hypot(clampedX - clientX, clampedY - clientY);
      }
      if (d < bestDist) {
        bestDist = d;
        best = h;
      }
    }
    return best;
  }

  function clearOtherActiveCharts(currentSvg) {
    const stage = document.querySelector('.stage');
    if (!stage) return;
    stage.querySelectorAll('svg.chart-svg, .donut-svg-wrap > svg, svg.uptime-barcode-svg').forEach(function (otherSvg) {
      if (otherSvg === currentSvg) return;
      if (otherSvg.querySelector('.chart-hit.is-active, .donut-slice.is-active')) {
        resetReadoutBar(findReadoutBarForSvg(otherSvg), otherSvg);
      } else {
        otherSvg.classList.remove('is-touch-scrub');
      }
    });
  }

  function activateChartHitAtPoint(svg, clientX, clientY) {
    const hit = findNearestChartHit(svg, clientX, clientY);
    if (!hit) return;
    clearOtherActiveCharts(svg);
    svg.classList.add('is-touch-scrub');
    svg.querySelectorAll('.chart-hit.is-active').forEach(function (el) {
      if (el !== hit) el.classList.remove('is-active');
    });
    hit.classList.add('is-active');
    const bar = findReadoutBarForSvg(svg);
    if (bar) populateReadoutBar(bar, hit);
    if (
      svg.classList &&
      svg.classList.contains('hero-lens-activity90d') &&
      hit.hasAttribute('data-day-idx')
    ) {
      const dIdx = parseInt(hit.getAttribute('data-day-idx'), 10);
      if (!Number.isNaN(dIdx)) {
        stopHeroReplay(false);
        STATE.heroActivity.isPinned = false;
        updateHeroDayInPlace(dIdx);
      }
    }
    hideTooltip();
  }

  function bindChartScrub() {
    const stage = document.querySelector('.stage');
    if (!stage) return;

    let scrub = null;

    stage.addEventListener('pointerdown', function (e) {
      LAST_POINTER_WAS_TOUCH = (e.pointerType === 'touch' || e.pointerType === 'pen');
      if (e.target.closest('.crb-clear, .crb-action')) return;
      const svg = e.target.closest('svg.chart-svg, .donut-svg-wrap > svg, svg.uptime-barcode-svg');
      if (!svg) return;
      if (!isMobileOrTouchContext(e)) return;
      if (svg.querySelector('.donut-slice')) return;
      if (!svg.querySelector('.chart-hit')) return;

      scrub = {
        svg: svg,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        locked: false,
        aborted: false
      };
    }, { passive: true });

    stage.addEventListener('pointermove', function (e) {
      if (!scrub || scrub.pointerId !== e.pointerId || scrub.aborted) return;
      const dx = Math.abs(e.clientX - scrub.startX);
      const dy = Math.abs(e.clientY - scrub.startY);
      if (!scrub.locked) {
        if (dy > dx && dy >= 8) {
          scrub.aborted = true;
          return;
        }
        if (dx >= 6 && dx > dy) {
          scrub.locked = true;
          scrub.svg.classList.add('is-touch-scrub');
          if (window.IotaSw2 && typeof window.IotaSw2.closeGlossary === 'function') window.IotaSw2.closeGlossary();
        } else {
          return;
        }
      }
      if (scrub.locked) {
        if (e.cancelable) e.preventDefault();
        activateChartHitAtPoint(scrub.svg, e.clientX, e.clientY);
      }
    }, { passive: false });

    stage.addEventListener('pointerup', function (e) {
      if (!scrub || scrub.pointerId !== e.pointerId) return;
      const finished = scrub;
      scrub = null;
      if (!finished.locked && !finished.aborted) {
        if (window.IotaSw2 && typeof window.IotaSw2.closeGlossary === 'function') window.IotaSw2.closeGlossary();
        activateChartHitAtPoint(finished.svg, e.clientX, e.clientY);
      }
    }, { passive: true });

    stage.addEventListener('pointercancel', function (e) {
      if (scrub && (!e || scrub.pointerId === e.pointerId)) {
        scrub = null;
      }
    }, { passive: true });
  }

  /* ------------------------------------------------------------------------
     WAVE 4 DELIVERABLE C: Automated Live On-Chain Signal Feed
     Deterministic 0-SU live intelligence computed directly from snapshot.json
     ------------------------------------------------------------------------ */
  const SIGNAL_READ_STORAGE_KEY = 'iota_analyzer_seen_signals_v1';

  function getSeenSignalSet() {
    try {
      const raw = window.localStorage && window.localStorage.getItem(SIGNAL_READ_STORAGE_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(arr) ? arr : []);
    } catch (e) {
      return new Set();
    }
  }

  function markAllSignalsRead(ids) {
    try {
      if (!window.localStorage) return;
      const cur = getSeenSignalSet();
      (ids || []).forEach(function (id) { cur.add(id); });
      window.localStorage.setItem(SIGNAL_READ_STORAGE_KEY, JSON.stringify(Array.from(cur).slice(-80)));
    } catch (e) { /* safe on restricted file:/// origins */ }
  }

  function computeOnChainSignals(snapshot, lang) {
    if (!snapshot) return [];
    const isDe = lang === 'de';
    const signals = [];
    const sh = snapshot.sentio_historical || {};
    const dd = snapshot.defi_deep_dive || {};
    const cs = sh.coverage_summary || {};
    const rmf = sh.real_markets_forensics || {};
    const v7 = rmf.v7_anomaly_summary || null;
    const lstA = dd.lst_staking_analytics || {};
    const swirlSun = lstA.swirl_sunset || null;
    const idunn = lstA.idunn_staking || null;
    const vusdHist = dd.vusd_peg_history || null;
    const ibtc = dd.echo_ibtc || null;
    const ecoNames = snapshot.ecosystem_iota_names || null;
    const cr = (sh.cex_flows && sh.cex_flows.cold_rotations) || null;
    const vdh = snapshot.validator_decentralization_history || null;
    const rwp = (sh.entity_attribution && sh.entity_attribution.real_world_projects) || [];
    const cutoffDay = cs.as_of_complete_utc_day || '2026-12-21';

    function daysBetweenUtc(d1, d2) {
      if (!d1 || !d2) return 999;
      const t1 = Date.parse(String(d1).slice(0, 10) + 'T00:00:00Z');
      const t2 = Date.parse(String(d2).slice(0, 10) + 'T00:00:00Z');
      if (Number.isNaN(t1) || Number.isNaN(t2)) return 999;
      return Math.round((t2 - t1) / 86400000);
    }

    // 1. Priority #1: Attribution Drift Alert (ONLY when drift_alert === true)
    if (cs.drift_alert) {
      signals.push({
        id: 'drift-' + cutoffDay,
        priority: 100,
        cat: 'risk',
        cssCat: 'cat-risk',
        date: cutoffDay,
        headline: isDe ? 'Zuordnungs-Drift-Warnung aktiv (>5% unzugeordnet)' : 'Attribution Drift Alert Triggered (>5% Unattributed)',
        takeaway: isDe
          ? 'Ein unerfasster Vertrag oder ein Protokoll-Upgrade überstieg 5% der 7T-PTBs — sofort im Radar [ D ] prüfen.'
          : 'An unregistered contract or protocol upgrade exceeded 5% of trailing 7D PTBs — inspect Radar [ D ] immediately.',
        action: { type: 'jump', tab: 'realworld', section: '#rw-section-radar' }
      });
    }

    // 1B. SALUS TRADE: Live Salus v2 On-Chain Trades (max 2 high-signal cards)
    const salusObj = snapshot.salus_trades || null;
    if (salusObj && Array.isArray(salusObj.v2_trades)) {
      const liveSalus = salusObj.v2_trades.filter(function (tr) {
        return tr && !tr.is_likely_test && tr.status === 'live';
      });
      liveSalus.slice(0, 2).forEach(function (tr, idx) {
        const fhcs = Array.isArray(tr.funder_holding_certificates) ? tr.funder_holding_certificates : [];
        const hasFhc = fhcs.length > 0;
        const fhcNum = hasFhc ? fhcs[0].number : '';
        const matForm = (tr.material || 'Metal') + ' · ' + (tr.form_type || 'Concentrate');
        const shortRef = String(tr.dwr_uuid || tr.object_id || '').slice(0, 8);
        const dateIso = String(tr.last_updated_utc || tr.minted_at_utc || cutoffDay).slice(0, 10);
        const dateWd = fmtDateWd(dateIso);
        const dp = tr.dwr_page || {};
        const opSteps = Array.isArray(dp.operational_timeline) ? dp.operational_timeline.length : 0;
        const headline = hasFhc
          ? (isDe
              ? ('Salus v2 Finanzierter Trade: ' + fhcNum + ' ausgestellt (' + matForm + ')')
              : ('Salus v2 Financed Trade: ' + fhcNum + ' Issued (' + matForm + ')'))
          : (isDe
              ? ('Salus v2 DWR geprägt: ' + matForm + ' (' + shortRef + ')')
              : ('Salus v2 DWR Minted: ' + matForm + ' (' + shortRef + ')'));
        const takeaway = hasFhc
          ? (isDe
              ? ('Verwahrung: ' + (tr.custody_stage || 'Storage') + ' · ' + opSteps + ' App-Meilensteine · ' + dateWd + ' · 100% gas-gesponsert (' + fmtBurnIota(tr.comp_gas_burned_iota) + ' verbrannt).')
              : ('Custody: ' + (tr.custody_stage || 'Storage') + ' · ' + opSteps + ' operational milestones · ' + dateWd + ' · 100% gas-sponsored (' + fmtBurnIota(tr.comp_gas_burned_iota) + ' burned).'))
          : (isDe
              ? ('Verifizierter Live-DWR auf Einzelpaket v2 · ' + opSteps + ' App-Meilensteine · ' + dateWd + ' · ' + fmtBurnIota(tr.comp_gas_burned_iota) + ' Gas verbrannt.')
              : ('Verified live DWR on single-package v2 · ' + opSteps + ' operational milestones · ' + dateWd + ' · ' + fmtBurnIota(tr.comp_gas_burned_iota) + ' gas burned.'));
        signals.push({
          id: 'salus-v2-' + tr.object_id + '-' + String(tr.last_updated_utc || ''),
          priority: hasFhc ? 94 : (89 - idx),
          cat: 'salus',
          cssCat: 'cat-salus',
          date: dateWd,
          headline: headline,
          takeaway: takeaway,
          action: { type: 'salus_trade', objectId: tr.object_id }
        });
      });
    }

    // 2. NEW LAUNCH: Newly launched REAL Markets coins (first_seen within 14d)
    (rmf.markets_breakdown || []).forEach(function (m) {
      if (m.instance === 'secondary_staging') return;
      const age = daysBetweenUtc(m.first_seen_utc, cutoffDay);
      if (age <= 14 && Number(m.notional_usd || 0) > 0) {
        signals.push({
          id: 'rm-launch-' + m.symbol + '-' + m.first_seen_utc,
          priority: 95,
          cat: 'launch',
          cssCat: 'cat-launch',
          date: m.first_seen_utc,
          headline: isDe
            ? (m.symbol + ' Perpetual auf REAL Markets gestartet')
            : (m.symbol + ' Perpetual Launched on REAL Markets'),
          takeaway: isDe
            ? (fmtCompactUsd(m.notional_usd) + ' Volumen am Starttag (' + fmtInt(m.fills) + ' Fills, ' + fmtInt(m.unique_accounts) + ' Konten) — 13. aktiver Markt.')
            : (fmtCompactUsd(m.notional_usd) + ' Day-1 notional volume (' + fmtInt(m.fills) + ' fills across ' + fmtInt(m.unique_accounts) + ' accounts) — 13th primary market.'),
          action: { type: 'real_markets', origin: 'overview' }
        });
      }
    });

    // 3. RISK WATCH: Swirl (stIOTA) Outflow & Sunset Watch
    if (swirlSun && Number(swirlSun.nov_dec_net_outflow_iota || 0) < -10000000) {
      signals.push({
        id: 'swirl-sunset-' + cutoffDay,
        priority: 92,
        cat: 'risk',
        cssCat: 'cat-risk',
        date: cutoffDay,
        headline: isDe
          ? 'Swirl (stIOTA) Auslauf-Fokus: -97,9 Mio. IOTA Netto-Abfluss (Nov.–Dez.)'
          : 'Swirl (stIOTA) Sunset Watch: -97.9M IOTA Net Outflow (Nov–Dec)',
        takeaway: isDe
          ? ('Nur ' + fmtCompactIota(swirlSun.remaining_underlying_iota, false) + ' verbleiben (Vertrag weiter paused=false). Direkter Unstake spart ~19–70% gegenüber dünnem AMM-Pool.')
          : ('Only ' + fmtCompactIota(swirlSun.remaining_underlying_iota, false) + ' remains (contract still paused=false). Direct unstake saves 19–70% vs. thin AMM pool slippage.'),
        action: { type: 'deepdive', hash: '#defi/lst-staking', origin: 'overview' }
      });
    }

    // 4. MAJOR SHIFT: REAL Markets Dec 17 v7 Fee-Yield Jump
    if (v7 && Number(v7.fee_yield_multiplier || 0) >= 2) {
      signals.push({
        id: 'rm-v7-shift-' + String(v7.cutover_utc || '2026-12-17').slice(0, 10),
        priority: 90,
        cat: 'shift',
        cssCat: 'cat-shift',
        date: String(v7.cutover_utc || '2026-12-17').slice(0, 10),
        headline: isDe
          ? ('REAL Markets v7-Upgrade: Gebührenertrag/Dollar ' + fmtDec(v7.fee_yield_multiplier, 1) + '× gestiegen')
          : ('REAL Markets v7 Cutover: Fee Yield per Dollar Jumped ' + fmtDec(v7.fee_yield_multiplier, 1) + '×'),
        takeaway: isDe
          ? ('2 Bot-Konten stoppten (-97,9% Fills), während aktive Konten auf ' + fmtInt(v7.dec21_active_accounts) + ' stiegen und Gebühren von ' + fmtDec(v7.pre_v7_fee_bps, 2) + ' auf ' + fmtDec(v7.post_v7_fee_bps, 2) + ' bps sprangen.')
          : ('2 automated accounts halted (-97.9% fills), while active accounts hit ' + fmtInt(v7.dec21_active_accounts) + ' and effective fees jumped ' + fmtDec(v7.pre_v7_fee_bps, 2) + ' → ' + fmtDec(v7.post_v7_fee_bps, 2) + ' bps.'),
        action: { type: 'real_markets', origin: 'overview' }
      });
    }

    // 5. NEW LAUNCH: Idunn Staking (BALDUR + IDUNN live LST challengers)
    if (idunn && Number(idunn.combined_tvl_iota || 0) > 0) {
      const latestPool = (idunn.pools || []).slice().sort(function (a, b) { return String(b.launch_date_utc || '').localeCompare(String(a.launch_date_utc || '')); })[0] || {};
      signals.push({
        id: 'idunn-launch-' + (latestPool.launch_date_utc || '2026-12-20'),
        priority: 88,
        cat: 'launch',
        cssCat: 'cat-launch',
        date: latestPool.launch_date_utc || '2026-12-20',
        headline: isDe
          ? ('Idunn Staking (IDUNN & BALDUR) erreicht ' + fmtCompactIota(idunn.combined_tvl_iota, false) + ' TVL')
          : ('Idunn Staking (IDUNN & BALDUR) Reaches ' + fmtCompactIota(idunn.combined_tvl_iota, false) + ' TVL'),
        takeaway: isDe
          ? ('BALDUR am 20. Dez. & IDUNN am 29. Nov. gestartet — bereits ' + fmtDec(idunn.pct_of_swirl_tvl, 1) + '% der Swirl-TVL mit unveränderlichem Core & 1% Gebühr.')
          : ('BALDUR launched Dec 20 & IDUNN Nov 29 — already ' + fmtDec(idunn.pct_of_swirl_tvl, 1) + '% of Swirl TVL with immutable exit core & 1% reward fee.'),
        action: { type: 'deepdive', hash: '#defi/lst-staking', origin: 'overview' }
      });
    }

    // 6. MAJOR SHIFT: Large Validator Stake Rotation (>= 25M IOTA 30D delta)
    const vh = getValidatorHistory() || {};
    const topFall = (vh.top_falling_30d || [])[0];
    const vdhLive = (vdh && vdh.live_epoch_summary) || null;
    if (topFall && Math.abs(Number(topFall.delta_iota || 0)) >= 25000000 && vdhLive) {
      signals.push({
        id: 'val-shift-e' + (vdh.live_epoch || 596),
        priority: 85,
        cat: 'shift',
        cssCat: 'cat-shift',
        date: vdhLive.date_utc || cutoffDay,
        headline: isDe
          ? ('Validator-Machtwechsel: ' + topFall.name + ' (' + fmtCompactIota(topFall.delta_iota, true) + ') → ' + vdhLive.top_validator_name)
          : ('Validator Stake Shift: ' + topFall.name + ' (' + fmtCompactIota(topFall.delta_iota, true) + ') → ' + vdhLive.top_validator_name),
        takeaway: isDe
          ? (vdhLive.top_validator_name + ' führt Epoche ' + (vdh.live_epoch || 596) + ' mit ' + fmtCompactIota(vdhLive.top_validator_stake_iota, false) + ' (' + fmtDec(vdhLive.top_validator_stake_share_pct, 1) + '% Stake, Nakamoto Stake ' + vdhLive.nakamoto_stake + ' / VP ' + vdhLive.nakamoto_vp + ').')
          : (vdhLive.top_validator_name + ' leads Epoch ' + (vdh.live_epoch || 596) + ' with ' + fmtCompactIota(vdhLive.top_validator_stake_iota, false) + ' (' + fmtDec(vdhLive.top_validator_stake_share_pct, 1) + '% stake, Nakamoto Stake ' + vdhLive.nakamoto_stake + ' / VP ' + vdhLive.nakamoto_vp + ').'),
        action: { type: 'jump', tab: 'monetary', section: '#monetary-nakamoto-wrap' }
      });
    }

    // 7. RISK WATCH: .iota Q1 2027 Renewal Cliff
    if (ecoNames && Number(ecoNames.q1_2027_cliff_count || 0) > 1000) {
      signals.push({
        id: 'names-cliff-2027q1',
        priority: 82,
        cat: 'risk',
        cssCat: 'cat-risk-amber',
        date: cutoffDay,
        headline: isDe
          ? ('.iota Verlängerungsklippe: ' + fmtInt(ecoNames.q1_2027_cliff_count) + ' Namen (' + fmtDec(ecoNames.q1_2027_cliff_share_pct, 1) + '%) laufen Q1 2027 ab')
          : ('.iota Renewal Cliff: ' + fmtInt(ecoNames.q1_2027_cliff_count) + ' Names (' + fmtDec(ecoNames.q1_2027_cliff_share_pct, 1) + '%) Expire in Q1 2027'),
        takeaway: isDe
          ? (fmtInt(ecoNames.active_total) + ' aktive Einträge und ' + fmtIota(ecoNames.primary_revenue_iota, 0) + ' Primärerlös stehen vor dem ersten Jahres-Verlängerungszyklus.')
          : (fmtInt(ecoNames.active_total) + ' live records and ' + fmtIota(ecoNames.primary_revenue_iota, 0) + ' primary revenue face their first annual renewal wave.'),
        action: { type: 'deepdive', hash: '#ecosystem/iota-names', origin: 'overview' }
      });
    }

    // 8. RISK WATCH: VUSD Depeg + iBTC Under-MCR / Echo iBTC Frozen
    if (vusdHist && Number(vusdHist.latest_usd || 1) < 0.85) {
      signals.push({
        id: 'vusd-depeg-' + cutoffDay,
        priority: 80,
        cat: 'risk',
        cssCat: 'cat-risk',
        date: cutoffDay,
        headline: isDe
          ? ('VUSD weiter bei $' + fmtDec(vusdHist.latest_usd, 4) + ' (' + fmtDec(vusdHist.latest_iota, 1) + ' IOTA) · Echo iBTC eingefroren')
          : ('VUSD Remains Depegged at $' + fmtDec(vusdHist.latest_usd, 4) + ' (' + fmtDec(vusdHist.latest_iota, 1) + ' IOTA) · Echo iBTC Frozen'),
        takeaway: isDe
          ? ('Einzel-Wallet 0x381d5b5f… hält 81,0% des VUSD-Angebots; Virtue iBTC-Vault bei 88,3% unter 110% MCR; Echo iBTC seit Mai 2026 pausiert.')
          : ('Single address 0x381d5b5f… holds 81.0% of VUSD supply; Virtue iBTC vault at 88.3% (<110% MCR); Echo iBTC bridge paused since May 2026.'),
        action: { type: 'deepdive', hash: '#defi/vusd-peg', origin: 'overview' }
      });
    }

    // 9. MAJOR SHIFT: KuCoin 20M IOTA Internal Cold Rotation Proof
    if (cr && cr.kucoin_dec15_proof && cr.kucoin_dec15_proof.summary) {
      signals.push({
        id: 'kucoin-cold-2026-12-15',
        priority: 76,
        cat: 'shift',
        cssCat: 'cat-shift',
        date: '2026-12-15',
        headline: isDe
          ? 'KuCoin 20,00 Mio. IOTA Cold-Rotation verifiziert (kein Verkaufsdruck)'
          : 'KuCoin 20.00M IOTA Cold Rotation Verified Internal (Not Sell Pressure)',
        takeaway: isDe
          ? ('94,8% aller >=5M-IOTA-Börsentransfers (' + fmtInt(cr.internal_legs) + '/' + fmtInt(cr.total_legs) + ') sind interne Umbuchungen; 0 IOTA verließen KuCoin.')
          : ('94.8% of >=5M IOTA CEX transfers (' + fmtInt(cr.internal_legs) + '/' + fmtInt(cr.total_legs) + ') are internal sweeps; zero IOTA exited KuCoin.'),
        action: { type: 'jump', tab: 'exchanges', section: '#exchanges-cold-rotations' }
      });
    }

    // 10. MAJOR SHIFT: Jumbo Block 100% Uptime Milestone
    const jbEnt = rwp.find(function (p) { return p.id === 'jumbo-block'; });
    if (jbEnt && jbEnt.anchor_telemetry && Number(jbEnt.anchor_telemetry.uptime_pct || 0) >= 99) {
      const jt = jbEnt.anchor_telemetry;
      signals.push({
        id: 'jb-uptime-' + cutoffDay,
        priority: 74,
        cat: 'shift',
        cssCat: 'cat-shift',
        date: cutoffDay,
        headline: isDe
          ? ('Jumbo Block Industrie-Anlage: ' + fmtDec(jt.uptime_pct, 1) + '% Uptime über ' + fmtInt(jt.complete_days_total) + '/' + fmtInt(jt.complete_days_total) + ' Tage')
          : ('Jumbo Block Industrial Plant: ' + fmtDec(jt.uptime_pct, 1) + '% Uptime Across ' + fmtInt(jt.complete_days_total) + '/' + fmtInt(jt.complete_days_total) + ' Complete Days'),
        takeaway: isDe
          ? (fmtInt(jt.anchored_records_prod) + ' verankerte IoT-Messwerte im 30-Min.-Takt (48 TX/Tag, 0 Ausfalltage) auf dem IOTA Mainnet.')
          : (fmtInt(jt.anchored_records_prod) + ' production IoT records anchored on a strict 30-min cadence (48 TX/day, 0 downtime days) on Mainnet.'),
        action: { type: 'entity', id: 'jumbo-block' }
      });
    }

    // 11. NEW TOOL: Optional snapshot.announcements[] hook + Wave-4 Deep-Dive Analytics Spotlight
    (snapshot.announcements || []).forEach(function (ann, idx) {
      if (!ann || !ann.headline) return;
      signals.push({
        id: ann.id || ('ann-' + idx),
        priority: Number(ann.priority || 72),
        cat: 'tool',
        cssCat: 'cat-tool',
        date: ann.date_utc || cutoffDay,
        headline: isDe && ann.headline_de ? ann.headline_de : ann.headline,
        takeaway: isDe && ann.takeaway_de ? ann.takeaway_de : (ann.takeaway || ''),
        action: ann.route_hash ? { type: 'deepdive', hash: ann.route_hash, origin: 'overview' } : { type: 'tab', tab: 'defi' }
      });
    });

    signals.push({
      id: 'wave4-deepdives-2026-12-22',
      priority: 70,
      cat: 'tool',
      cssCat: 'cat-tool',
      date: cutoffDay,
      headline: isDe
        ? 'Neu: 8 dedizierte Detail-Analyseseiten (USDT0, VUSD, Pools, LST-Berater, Gasless, .iota)'
        : 'New: 8 Dedicated Deep-Dive Analytics Pages (USDT0, VUSD, Pools, LST Advisor, Gasless, .iota)',
      takeaway: isDe
        ? 'Jede Seite direkt per URL-Hash teilbar oder über „/“ Schnellsuche erreichbar — inkl. AMM-vs.-Direkt-Staking-Berater & 180T-Gas-Perzentilen.'
        : 'Every deep dive is bookmarkable via URL hash or "/" Quick Search — including the live AMM vs. Direct LST Advisor & 180D gas percentiles.',
      action: { type: 'deepdive', hash: '#defi/lst-staking', origin: 'overview' }
    });

    signals.sort(function (a, b) { return b.priority - a.priority; });
    return signals;
  }

  function renderOverviewSignalFeedHtml() {
    const allSignals = computeOnChainSignals(STATE.data, STATE.lang);
    if (!allSignals.length) return '';
    const seenSet = getSeenSignalSet();
    const unreadCount = allSignals.filter(function (s) { return !seenSet.has(s.id); }).length;

    const cntAll = allSignals.length;
    const cntLaunch = allSignals.filter(function (s) { return s.cat === 'launch' || s.cat === 'tool' || s.cat === 'salus'; }).length;
    const cntShift = allSignals.filter(function (s) { return s.cat === 'shift'; }).length;
    const cntRisk = allSignals.filter(function (s) { return s.cat === 'risk'; }).length;

    const flt = STATE.signalFilter || 'all';
    const filtered = allSignals.filter(function (s) {
      if (flt === 'all') return true;
      if (flt === 'launch') return s.cat === 'launch' || s.cat === 'tool' || s.cat === 'salus';
      return s.cat === flt;
    });
    const visible = STATE.signalExpanded ? filtered : filtered.slice(0, 4);

    function sigTagHtml(cat) {
      if (cat === 'salus') return '<span class="tag-badge tag-salus">' + escHtml(t('salus.sigTagSalus')) + '</span>';
      if (cat === 'launch') return '<span class="tag-badge tag-verified">' + escHtml(t('wave4Addons.sigTagLaunch')) + '</span>';
      if (cat === 'shift') return '<span class="tag-badge tag-cobalt">' + escHtml(t('wave4Addons.sigTagShift')) + '</span>';
      if (cat === 'tool') return '<span class="tag-badge tag-shared">' + escHtml(t('wave4Addons.sigTagTool')) + '</span>';
      return '<span class="tag-badge tag-red">' + escHtml(t('wave4Addons.sigTagRisk')) + '</span>';
    }

    function sigActionAttrs(act) {
      if (!act) return '';
      if (act.type === 'salus_trade') return 'data-salus-trade-target="' + escHtml(act.objectId) + '"';
      if (act.type === 'real_markets') return 'data-open-real-markets="' + escHtml(act.origin || 'overview') + '"';
      if (act.type === 'deepdive') return 'data-route-hash="' + escHtml(act.hash) + '" data-origin-tab="' + escHtml(act.origin || 'overview') + '"';
      if (act.type === 'entity') return 'data-entity-id="' + escHtml(act.id) + '"';
      if (act.type === 'jump') return 'data-jump-tab="' + escHtml(act.tab) + '"' + (act.section ? ' data-jump-section="' + escHtml(act.section) + '"' : '');
      if (act.type === 'tab') return 'data-jump-tab="' + escHtml(act.tab) + '"';
      return '';
    }

    const siteAlertsTotal = getSiteAlertItems().length;

    return (
      '<div class="signal-feed-card" id="overview-signal-feed">' +
        '<div class="signal-feed-head">' +
          '<div class="signal-feed-title-wrap">' +
            '<span class="signal-feed-kicker"><span class="live-square"></span>' + escHtml(t('wave4Addons.sigKicker')) + '</span>' +
            (unreadCount > 0
              ? '<span class="signal-unread-badge" id="signal-unread-pill"><span class="signal-unread-dot"></span>' + fmtInt(unreadCount) + ' ' + escHtml(t('wave4Addons.sigNewTag')) + '</span>'
              : '') +
          '</div>' +
          '<div class="signal-feed-controls">' +
            '<div class="seg-toggle seg-toggle-sm" role="group" aria-label="Signal feed filter" id="signal-filter-toggle">' +
              '<button type="button" class="seg-btn ' + (flt === 'all' ? 'active' : '') + '" data-sig-filter="all">' + escHtml(t('wave4Addons.sigFilterAll', { n: cntAll })) + '</button>' +
              '<button type="button" class="seg-btn ' + (flt === 'launch' ? 'active' : '') + '" data-sig-filter="launch">' + escHtml(t('wave4Addons.sigFilterLaunch', { n: cntLaunch })) + '</button>' +
              '<button type="button" class="seg-btn ' + (flt === 'shift' ? 'active' : '') + '" data-sig-filter="shift">' + escHtml(t('wave4Addons.sigFilterShift', { n: cntShift })) + '</button>' +
              '<button type="button" class="seg-btn ' + (flt === 'risk' ? 'active' : '') + '" data-sig-filter="risk">' + escHtml(t('wave4Addons.sigFilterRisk', { n: cntRisk })) + '</button>' +
            '</div>' +
            (unreadCount > 0 ? '<button type="button" class="rail-action-btn" id="btn-signals-mark-read">' + escHtml(t('wave4Addons.sigMarkRead')) + '</button>' : '') +
            (siteAlertsTotal > 0
              ? '<button type="button" class="rail-action-btn" id="btn-signals-open-center">' + escHtml(t('siteAlerts.sigOpenCenterBtn', { n: siteAlertsTotal })) + '</button>'
              : '') +
          '</div>' +
        '</div>' +
        '<div class="signal-list">' +
          (visible.length
            ? visible.map(function (s) {
                const isNew = !seenSet.has(s.id);
                return (
                  '<div class="signal-row ' + escHtml(s.cssCat) + '" data-signal-id="' + escHtml(s.id) + '">' +
                    '<div class="signal-meta-col">' +
                      '<div>' + sigTagHtml(s.cat) + '</div>' +
                      '<div class="signal-date">' + (isNew ? '<span class="signal-unread-dot" aria-label="Unread"></span>' : '') + escHtml(s.date) + '</div>' +
                    '</div>' +
                    '<div class="signal-body-col">' +
                      '<div class="signal-headline">' + escHtml(s.headline) + '</div>' +
                      '<div class="signal-takeaway">' + escHtml(s.takeaway) + '</div>' +
                    '</div>' +
                    '<div class="signal-act-col">' +
                      '<button type="button" class="cta-btn cta-btn-sm" ' + sigActionAttrs(s.action) + '>' + escHtml(t('wave4Addons.sigInspectBtn')) + '</button>' +
                    '</div>' +
                  '</div>'
                );
              }).join('')
            : '<div class="mono c-muted" style="padding:14px 16px;font-size:11px;">' + escHtml(t('wave4Addons.sigEmpty')) + '</div>') +
        '</div>' +
        '<div class="signal-feed-foot">' +
          '<span>' + escHtml(t('wave4Addons.sigFootNote')) + '</span>' +
          (filtered.length > 4
            ? '<button type="button" class="text-link-btn" id="btn-signals-toggle-expand">' +
                escHtml(STATE.signalExpanded ? t('wave4Addons.sigShowTop') : t('wave4Addons.sigShowAll', { n: filtered.length })) +
              '</button>'
            : '') +
        '</div>' +
      '</div>'
    );
  }

  /* ------------------------------------------------------------------------
     Unified Site-Wide Notification Center, localStorage Tracker & Browser Push
     ------------------------------------------------------------------------ */
  const SITE_ALERTS_SEEN_KEY = 'iota_analyzer_seen_site_alerts_v1';
  const SITE_ALERTS_PUSH_KEY = 'iota_analyzer_site_alerts_push_v1';
  const LEGACY_SALUS_PUSH_KEY = 'iota_analyzer_salus_push_v1';
  let salusPollTimerId = null;

  function getSeenSalusEventSet() {
    try {
      const raw = window.localStorage && window.localStorage.getItem(SITE_ALERTS_SEEN_KEY);
      if (!raw) return new Set();
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? new Set(arr) : new Set();
    } catch (e) {
      return new Set();
    }
  }

  function markSalusEventsRead(ids) {
    try {
      if (!window.localStorage) return;
      const cur = getSeenSalusEventSet();
      (ids || []).forEach(function (id) { if (id) cur.add(id); });
      window.localStorage.setItem(SITE_ALERTS_SEEN_KEY, JSON.stringify(Array.from(cur).slice(-300)));
    } catch (e) { /* safe on restricted file:/// origins */ }
  }

  function getSiteAlertItems() {
    const sa = STATE.data && STATE.data.site_alerts;
    if (sa && Array.isArray(sa.items) && sa.items.length) {
      return sa.items;
    }
    // Graceful fallback if older snapshot lacks site_alerts
    const st = STATE.data && STATE.data.salus_trades;
    if (!st || !Array.isArray(st.events)) return [];
    return st.events
      .filter(function (ev) { return ev && !ev.is_likely_test; })
      .map(function (ev) {
        const hasFhc = Array.isArray(ev.fhc_numbers) && ev.fhc_numbers.length > 0;
        const shortRef = String(ev.dwr_uuid || ev.object_id || '').slice(0, 8);
        return {
          id: ev.event_id,
          category: 'salus_trade',
          severity: hasFhc ? 'high' : 'medium',
          timestamp_utc: ev.timestamp_utc,
          date_label_utc: fmtDateWd(ev.timestamp_utc),
          badge_en: hasFhc ? 'SALUS FHC' : 'SALUS TRADE',
          badge_de: hasFhc ? 'SALUS FHC' : 'SALUS-TRADE',
          title_en: ev.headline || ((ev.material || 'Metal') + ' · ' + (ev.form_type || 'Concentrate') + ' (' + shortRef + ')'),
          title_de: ev.headline || ((ev.material || 'Metal') + ' · ' + (ev.form_type || 'Concentrate') + ' (' + shortRef + ')'),
          summary_en: ev.summary || '',
          summary_de: ev.summary || '',
          metric_text: fmtBurnIota(ev.comp_gas_iota),
          route_hash: ev.route_hash || ('#project/salus-platform?trade=' + ev.object_id),
          external_url: ev.dwr_url || null,
          external_label_en: ev.dwr_url ? 'Salus App' : null,
          external_label_de: ev.dwr_url ? 'Salus App' : null
        };
      });
  }

  function getNonTestSalusEvents() {
    return getSiteAlertItems();
  }

  function getSalusFeedAbsoluteUrl(kind) {
    const saFu = (STATE.data && STATE.data.site_alerts && STATE.data.site_alerts.feed_urls) || {};
    const stFu = (STATE.data && STATE.data.salus_trades && STATE.data.salus_trades.feed_urls) || {};
    let rel = '/feeds/salus-trades.xml';
    let fallbackAbs = stFu.absolute_atom_xml || 'https://iota-analyzer.idxiota.workers.dev/feeds/salus-trades.xml';
    if (kind === 'all_rss') {
      rel = saFu.atom_xml || '/feeds/alerts.xml';
      fallbackAbs = saFu.absolute_atom_xml || 'https://iota-analyzer.idxiota.workers.dev/feeds/alerts.xml';
    } else if (kind === 'all_json') {
      rel = saFu.json || '/feeds/alerts.json';
      fallbackAbs = saFu.absolute_json || 'https://iota-analyzer.idxiota.workers.dev/feeds/alerts.json';
    } else if (kind === 'json' || kind === 'salus_json') {
      rel = stFu.json || saFu.salus_json || '/feeds/salus-trades.json';
      fallbackAbs = stFu.absolute_json || 'https://iota-analyzer.idxiota.workers.dev/feeds/salus-trades.json';
    } else {
      rel = stFu.atom_xml || saFu.salus_atom_xml || '/feeds/salus-trades.xml';
      fallbackAbs = stFu.absolute_atom_xml || 'https://iota-analyzer.idxiota.workers.dev/feeds/salus-trades.xml';
    }
    if (window.location && (window.location.protocol === 'http:' || window.location.protocol === 'https:') && window.location.origin) {
      return window.location.origin.replace(/\/$/, '') + (rel.charAt(0) === '/' ? rel : '/' + rel);
    }
    return fallbackAbs;
  }

  function siteAlertBadgeCls(item) {
    if (!item) return 'tag-slate';
    const cat = String(item.category || '');
    const sev = String(item.severity || '');
    if (cat === 'salus_trade' || cat === 'real_world') return 'tag-verified';
    if (sev === 'high') return 'tag-risk-amber';
    if (cat === 'defi_lst') return 'tag-cobalt';
    return 'tag-slate';
  }

  function copyTextWithConfirm(text, statusElId) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text).catch(function () {});
    }
    const el = statusElId ? document.getElementById(statusElId) : null;
    if (el) {
      el.hidden = false;
      setTimeout(function () { if (el) el.hidden = true; }, 2200);
    }
  }

  function isBrowserPushSupportedHttp() {
    return Boolean(
      window.location &&
      (window.location.protocol === 'http:' || window.location.protocol === 'https:') &&
      typeof window.Notification !== 'undefined'
    );
  }

  function navigateToRouteHash(routeHash) {
    if (!routeHash) return;
    const norm = routeHash.charAt(0) === '#' ? routeHash : ('#' + routeHash);
    if (window.location.hash !== norm) {
      window.location.hash = norm;
    }
    syncFromHash();
  }

  function pollSalusTradesOnce() {
    if (!isBrowserPushSupportedHttp() || !STATE.salusPushEnabled) return;
    if (typeof window.fetch !== 'function') return;
    window.fetch('./data/snapshot.json', { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (fresh) {
        if (!fresh) return;
        const freshItems = (fresh.site_alerts && Array.isArray(fresh.site_alerts.items)) ? fresh.site_alerts.items : [];
        const prevIds = new Set(getSiteAlertItems().map(function (it) { return it.id; }));
        const seen = getSeenSalusEventSet();
        const brandNew = freshItems.filter(function (it) { return it && it.id && !prevIds.has(it.id) && !seen.has(it.id); });
        const isDe = STATE.lang === 'de';
        if (brandNew.length && window.Notification && window.Notification.permission === 'granted') {
          brandNew.slice(0, 3).forEach(function (it) {
            try {
              const title = (isDe && it.title_de) ? it.title_de : (it.title_en || 'IOTA Analyzer Live Alert');
              const body = (isDe && it.summary_de) ? it.summary_de : (it.summary_en || it.metric_text || '');
              const notif = new window.Notification(title, {
                body: body,
                tag: it.id
              });
              notif.onclick = function () {
                try { window.focus(); } catch (e) {}
                if (it.route_hash) navigateToRouteHash(it.route_hash);
              };
            } catch (e) { /* safe fallback */ }
          });
        }
        if (fresh.site_alerts) STATE.data.site_alerts = fresh.site_alerts;
        if (fresh.salus_trades) STATE.data.salus_trades = fresh.salus_trades;
        renderSalusAlertBell();
        if (STATE.selectedEntityId === 'salus-platform') renderRealWorld();
      })
      .catch(function () {});
  }

  function syncSalusPollTimer() {
    if (salusPollTimerId) {
      clearInterval(salusPollTimerId);
      salusPollTimerId = null;
    }
    if (STATE.salusPushEnabled && isBrowserPushSupportedHttp() && window.Notification.permission === 'granted') {
      salusPollTimerId = setInterval(pollSalusTradesOnce, 15 * 60 * 1000);
    }
  }

  function restoreSalusPushState() {
    try {
      const saved = window.localStorage && (window.localStorage.getItem(SITE_ALERTS_PUSH_KEY) || window.localStorage.getItem(LEGACY_SALUS_PUSH_KEY));
      STATE.salusPushEnabled = Boolean(saved === '1' && isBrowserPushSupportedHttp() && window.Notification.permission === 'granted');
      syncSalusPollTimer();
    } catch (e) {
      STATE.salusPushEnabled = false;
    }
  }

  function toggleSalusPushAlerts() {
    if (!isBrowserPushSupportedHttp()) return;
    if (STATE.salusPushEnabled) {
      STATE.salusPushEnabled = false;
      try { if (window.localStorage) window.localStorage.setItem(SITE_ALERTS_PUSH_KEY, '0'); } catch (e) {}
      syncSalusPollTimer();
      renderSalusAlertBell();
      return;
    }
    if (window.Notification.permission === 'granted') {
      STATE.salusPushEnabled = true;
      try { if (window.localStorage) window.localStorage.setItem(SITE_ALERTS_PUSH_KEY, '1'); } catch (e) {}
      syncSalusPollTimer();
      renderSalusAlertBell();
      return;
    }
    if (window.Notification.permission === 'denied') {
      renderSalusAlertBell();
      return;
    }
    try {
      const res = window.Notification.requestPermission();
      if (res && typeof res.then === 'function') {
        res.then(function (perm) {
          STATE.salusPushEnabled = perm === 'granted';
          try { if (window.localStorage) window.localStorage.setItem(SITE_ALERTS_PUSH_KEY, STATE.salusPushEnabled ? '1' : '0'); } catch (e) {}
          syncSalusPollTimer();
          renderSalusAlertBell();
        });
      }
    } catch (e) { /* safe fallback */ }
  }

  function closeSalusAlertPopover() {
    if (!STATE.salusAlertsOpen) return;
    STATE.salusAlertsOpen = false;
    renderSalusAlertBell();
  }

  function renderSalusAlertBell() {
    const btn = document.getElementById('btn-salus-alerts');
    const badge = document.getElementById('salus-unread-badge');
    const pop = document.getElementById('salus-alert-popover');
    if (!btn || !badge || !pop) return;

    const allItems = getSiteAlertItems();
    const seen = getSeenSalusEventSet();
    const unread = allItems.filter(function (it) { return !seen.has(it.id); });
    const isDe = STATE.lang === 'de';

    btn.setAttribute('title', t('siteAlerts.bellTitle'));
    btn.setAttribute('aria-expanded', STATE.salusAlertsOpen ? 'true' : 'false');
    btn.classList.toggle('is-open', Boolean(STATE.salusAlertsOpen));

    badge.textContent = String(unread.length);
    badge.setAttribute('data-unread-count', String(unread.length));
    badge.hidden = unread.length === 0;

    pop.hidden = !STATE.salusAlertsOpen;
    if (!STATE.salusAlertsOpen) return;

    if (window.innerWidth <= 760) {
      const hdr = document.getElementById('site-header');
      const hdrBottom = hdr && typeof hdr.getBoundingClientRect === 'function'
        ? hdr.getBoundingClientRect().bottom
        : (typeof btn.getBoundingClientRect === 'function' ? btn.getBoundingClientRect().bottom : 80);
      const topPx = Math.max(48, Math.min(220, Math.round(hdrBottom + 4)));
      pop.style.top = topPx + 'px';
      pop.style.maxHeight = 'calc(100dvh - ' + (topPx + 12) + 'px)';
    } else {
      pop.style.top = '';
      pop.style.maxHeight = '';
    }

    const cntAll = allItems.length;
    const cntSalus = allItems.filter(function (it) { return it.category === 'salus_trade'; }).length;
    const cntRw = allItems.filter(function (it) { return it.category === 'real_world'; }).length;
    const cntDefi = allItems.filter(function (it) { return it.category === 'defi_lst'; }).length;
    const cntExNet = allItems.filter(function (it) { return it.category === 'exchanges' || it.category === 'network'; }).length;

    const curFlt = STATE.siteAlertFilter || 'all';
    const filtered = allItems.filter(function (it) {
      if (curFlt === 'all') return true;
      if (curFlt === 'ex_net') return it.category === 'exchanges' || it.category === 'network';
      return it.category === curFlt;
    });

    const httpOk = isBrowserPushSupportedHttp();
    const perm = (httpOk && window.Notification) ? window.Notification.permission : 'unsupported';
    const pushBtnLabel = !httpOk
      ? t('salus.pushUnavailable')
      : perm === 'denied'
        ? t('salus.pushDenied')
        : STATE.salusPushEnabled
          ? t('salus.pushEnabled')
          : t('salus.pushEnable');
    const pushDisabled = !httpOk || perm === 'denied';
    const pushBtnCls = STATE.salusPushEnabled ? 'rail-action-btn is-active-emerald' : 'rail-action-btn';

    pop.innerHTML =
      '<div class="alert-pop-head">' +
        '<span class="alert-pop-title">' +
          '<span class="live-square"></span>' +
          escHtml(t('siteAlerts.popTitle')) +
          '<span class="alert-pop-count-pill">' + fmtInt(cntAll) + '</span>' +
        '</span>' +
        (unread.length > 0
          ? '<button type="button" class="text-link-btn" id="btn-salus-alerts-mark-read">' + escHtml(t('siteAlerts.markAllRead')) + '</button>'
          : '') +
      '</div>' +
      '<div class="alert-pop-filters" id="site-alert-filter-bar" role="group" aria-label="Filter notifications">' +
        '<button type="button" class="alert-filter-pill ' + (curFlt === 'all' ? 'active' : '') + '" data-site-alert-filter="all">' + escHtml(t('siteAlerts.filterAll', { n: cntAll })) + '</button>' +
        '<button type="button" class="alert-filter-pill ' + (curFlt === 'salus_trade' ? 'active' : '') + '" data-site-alert-filter="salus_trade">' + escHtml(t('siteAlerts.filterSalus', { n: cntSalus })) + '</button>' +
        '<button type="button" class="alert-filter-pill ' + (curFlt === 'real_world' ? 'active' : '') + '" data-site-alert-filter="real_world">' + escHtml(t('siteAlerts.filterRw', { n: cntRw })) + '</button>' +
        '<button type="button" class="alert-filter-pill ' + (curFlt === 'defi_lst' ? 'active' : '') + '" data-site-alert-filter="defi_lst">' + escHtml(t('siteAlerts.filterDefi', { n: cntDefi })) + '</button>' +
        '<button type="button" class="alert-filter-pill ' + (curFlt === 'ex_net' ? 'active' : '') + '" data-site-alert-filter="ex_net">' + escHtml(t('siteAlerts.filterExNet', { n: cntExNet })) + '</button>' +
      '</div>' +
      '<div class="alert-pop-list">' +
        (filtered.length
          ? filtered.map(function (it) {
              const isUnr = !seen.has(it.id);
              const bdgText = (isDe && it.badge_de) ? it.badge_de : (it.badge_en || it.category);
              const titleText = (isDe && it.title_de) ? it.title_de : (it.title_en || '');
              const sumText = (isDe && it.summary_de) ? it.summary_de : (it.summary_en || '');
              const extLabel = (isDe && it.external_label_de) ? it.external_label_de : (it.external_label_en || '');
              return (
                '<div class="alert-pop-item ' + (isUnr ? 'is-unread' : '') + '" data-alert-cat="' + escHtml(it.category) + '">' +
                  '<button type="button" class="alert-pop-item-main" data-site-alert-route="' + escHtml(it.route_hash || '#overview') + '" data-site-alert-id="' + escHtml(it.id) + '">' +
                    '<div class="alert-pop-item-head">' +
                      '<span class="tag-badge ' + siteAlertBadgeCls(it) + '">' + escHtml(bdgText) + '</span>' +
                      (isUnr ? '<span class="tag-badge tag-salus">' + escHtml(t('siteAlerts.unreadTag')) + '</span>' : '') +
                    '</div>' +
                    '<div class="alert-pop-item-title">' + escHtml(titleText) + '</div>' +
                    (sumText ? '<div class="alert-pop-item-summary">' + escHtml(sumText) + '</div>' : '') +
                    '<div class="alert-pop-item-meta">' +
                      '<span>' + escHtml(it.date_label_utc || fmtDateWd(it.timestamp_utc)) + '</span>' +
                      (it.metric_text ? '<span>·</span><strong>' + escHtml(it.metric_text) + '</strong>' : '') +
                    '</div>' +
                  '</button>' +
                  (it.external_url
                    ? '<a class="iotascan-pill alert-pop-item-ext" href="' + escHtml(it.external_url) + '" target="_blank" rel="noopener noreferrer">' + escHtml(extLabel || 'Link') + ' ↗</a>'
                    : '') +
                '</div>'
              );
            }).join('')
          : '<div class="mono c-muted" style="padding:14px;font-size:11px;">' + escHtml(t('siteAlerts.emptyFilter')) + '</div>') +
      '</div>' +
      '<div class="alert-pop-push">' +
        '<div class="alert-pop-push-copy">' +
          '<div class="alert-pop-push-lbl">' + escHtml(t('siteAlerts.pushLabel')) + '</div>' +
          '<div class="alert-pop-push-sub">' + escHtml(httpOk ? t('siteAlerts.pushSubHttp') : t('siteAlerts.pushSubFile')) + '</div>' +
        '</div>' +
        '<button type="button" class="' + pushBtnCls + '" id="btn-salus-push-toggle"' + (pushDisabled ? ' disabled' : '') + '>' + escHtml(pushBtnLabel) + '</button>' +
      '</div>' +
      '<div class="alert-pop-feeds">' +
        '<div class="alert-pop-feeds-title">' + escHtml(t('siteAlerts.feedsTitle')) + '</div>' +
        '<div class="alert-pop-feeds-desc">' + escHtml(t('siteAlerts.feedsDesc')) + '</div>' +
        '<div class="alert-pop-feeds-group">' +
          '<div class="alert-pop-feeds-row">' +
            '<span class="alert-pop-feeds-tag">' + escHtml(t('siteAlerts.feedsRowAll')) + '</span>' +
            '<a class="iotascan-pill" href="./feeds/alerts.xml" target="_blank" rel="noopener noreferrer">' + escHtml(t('siteAlerts.allRss')) + '</a>' +
            '<a class="iotascan-pill" href="./feeds/alerts.json" target="_blank" rel="noopener noreferrer">' + escHtml(t('siteAlerts.allJson')) + '</a>' +
            '<button type="button" class="rail-action-btn" data-copy-feed="all_rss" data-copy-status-id="salus-pop-copy-status">' + escHtml(t('siteAlerts.copyAllRss')) + '</button>' +
          '</div>' +
          '<div class="alert-pop-feeds-row">' +
            '<span class="alert-pop-feeds-tag">' + escHtml(t('siteAlerts.feedsRowSalus')) + '</span>' +
            '<a class="iotascan-pill" href="./feeds/salus-trades.xml" target="_blank" rel="noopener noreferrer">' + escHtml(t('siteAlerts.salusRss')) + '</a>' +
            '<a class="iotascan-pill" href="./feeds/salus-trades.json" target="_blank" rel="noopener noreferrer">' + escHtml(t('siteAlerts.salusJson')) + '</a>' +
            '<button type="button" class="rail-action-btn" data-copy-feed="salus_rss" data-copy-status-id="salus-pop-copy-status">' + escHtml(t('siteAlerts.copySalusRss')) + '</button>' +
            '<span class="copy-confirm-pill" id="salus-pop-copy-status" hidden>' + escHtml(t('salus.copied')) + '</span>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  /* ------------------------------------------------------------------------
     Wave 7: Swiss Gallery Paper Helpers (R04-A, R05-B, R06-C, Progressive Drawers)
     ------------------------------------------------------------------------ */
  function renderCompactChartSafe(kind) {
    const fn = (window.IOTA_CHARTS && typeof window.IOTA_CHARTS.renderCompactHeroChart === 'function')
      ? window.IOTA_CHARTS.renderCompactHeroChart
      : (window.IotaCharts && typeof window.IotaCharts.renderCompactHeroChart === 'function')
        ? window.IotaCharts.renderCompactHeroChart
        : null;
    if (!fn || !STATE.data) return '';
    try {
      const svg = fn(kind, STATE.data, { lang: STATE.lang });
      return svg ? '<div class="compact-chart-frame">' + svg + '</div>' : '';
    } catch (e) {
      return '';
    }
  }

  function getHeroLensWindow(lens) {
    const defaults = { activity90d: '90d', realworld: '90d', monetary: '90d', exchanges: '90d' };
    const allowed = {
      activity90d: ['30d', '90d', '180d', 'all'],
      realworld: ['30d', '90d', '180d', 'all'],
      monetary: ['30d', '90d', '180d', 'all'],
      exchanges: ['14d', '30d', '90d', 'all']
    };
    if (!allowed[lens]) return null;
    const cur = STATE.heroWindows && STATE.heroWindows[lens];
    return allowed[lens].indexOf(cur) !== -1 ? cur : defaults[lens];
  }

  function fmtWinBadgeLocalized(winKey) {
    const k = String(winKey || '').toLowerCase();
    if (k === 'all') return t('parity.winAll');
    if (k === '7d' || k === '7') return t('parity.win7d');
    if (k === '14d' || k === '14') return t('parity.win14d');
    if (k === '30d' || k === '30') return t('parity.win30d');
    if (k === '90d' || k === '90') return t('parity.win90d');
    if (k === '180d' || k === '180') return t('parity.win180d');
    if (k === '360d' || k === '360') return t('parity.win360d');
    return String(winKey || '').toUpperCase();
  }

  function getChartsApi() {
    return window.IOTACharts || window.IOTA_CHARTS || window.IotaCharts || null;
  }

  function fmtHeroBurnCompact(val) {
    const charts = getChartsApi();
    if (charts && typeof charts.fmtIotaCompact === 'function') {
      return charts.fmtIotaCompact(val);
    }
    return fmtCompactIota(val, false);
  }

  function fmtHeroDayBurn(val) {
    const n = Number(val || 0);
    if (!Number.isFinite(n) || n <= 0) return '0 IOTA';
    if (n >= 10000) return fmtInt(n) + ' IOTA';
    if (n >= 10) return fmtDec(n, 1) + ' IOTA';
    if (n >= 0.1) return fmtDec(n, 2) + ' IOTA';
    return fmtDec(n, 3) + ' IOTA';
  }

  function fmtHeroPieCenterVal(total) {
    const n = Math.max(0, Number(total || 0));
    if (n <= 0) return '0 TX';
    if (n >= 1e6) return (n / 1e6).toFixed(2) + 'M';
    if (n >= 10000) {
      if (n >= 1e9) return (n / 1e9).toFixed(2) + 'B';
      return (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'K';
    }
    return fmtInt(n);
  }

  function fmtHeroPct(pct, tx) {
    const v = Number(pct || 0);
    if (Number(tx || 0) <= 0 || v <= 0) return '0.0%';
    if (v < 0.01) return '<0.01%';
    if (v < 1) return v.toFixed(2) + '%';
    if (v >= 99.95 && v < 100) return '99.9%';
    return v.toFixed(1) + '%';
  }

  function getHeroSourceLabel(key) {
    if (key === 'hft') return t('heroCmd.srcHft');
    if (key === 'defi') return t('heroCmd.srcDefi');
    if (key === 'rwp') return t('heroCmd.srcRwp');
    if (key === 'fw') return t('heroCmd.srcFw');
    return String(key || '');
  }

  function getHeroSourceCenterLabel(key) {
    const isDe = STATE.lang === 'de';
    if (key === 'hft') return 'HFT';
    if (key === 'defi') return isDe ? 'DEFI & L1' : 'DEFI & L1';
    if (key === 'rwp') return 'REAL WORLD';
    if (key === 'fw') return 'FRAMEWORKS';
    return String(key || '').toUpperCase();
  }

  function ensureHero180Caches() {
    if (!STATE.data) return;
    if (_heroEntity180SnapRef !== STATE.data) {
      _heroEntity180SnapRef = STATE.data;
      const ea = (STATE.data.sentio_historical && STATE.data.sentio_historical.entity_attribution) || {};
      const dates = Array.isArray(ea.daily_series_dates_utc) ? ea.daily_series_dates_utc : [];
      const dateToIdx = {};
      for (let i = 0; i < dates.length; i++) {
        if (dates[i]) dateToIdx[dates[i]] = i;
      }
      const entities = [];
      const groupDefs = [
        { key: 'hft_fee_paying', bucket: 'hft' },
        { key: 'defi_bridge_infra', bucket: 'defi' },
        { key: 'real_world_projects', bucket: 'rwp' }
      ];
      groupDefs.forEach(function (gd) {
        (ea[gd.key] || []).forEach(function (e) {
          if (!e || !e.id) return;
          if (!Array.isArray(e.daily_series) || e.daily_series.length !== 180) return;
          entities.push({
            id: e.id,
            name: e.name || e.id,
            bucket: gd.bucket,
            isCoInvoked: e.id === 'pyth-lazer',
            series: e.daily_series
          });
        });
      });
      _heroEntity180Index = { dateToIdx: dateToIdx, entities: entities };
    }
    if (_heroHumanSnapRef !== STATE.data) {
      _heroHumanSnapRef = STATE.data;
      const map = {};
      const ha = STATE.data.human_activity || {};
      const d30 = Array.isArray(ha.daily_30d) ? ha.daily_30d : [];
      d30.forEach(function (row) {
        if (row && row.d) {
          map[row.d] = Math.max(0, Number(row.dau_human_core || 0));
        }
      });
      _heroHumanDailyMap = map;
    }
  }

  function getHeroTopDriversForDay(pt, series) {
    ensureHero180Caches();
    const dateStr = pt && pt.d ? String(pt.d) : '';
    const humanWallets = (_heroHumanDailyMap && dateStr && _heroHumanDailyMap[dateStr] > 0)
      ? _heroHumanDailyMap[dateStr]
      : 0;
    if (!_heroEntity180Index || !dateStr || !Object.prototype.hasOwnProperty.call(_heroEntity180Index.dateToIdx, dateStr)) {
      return { available: false, drivers: [], humanWallets: humanWallets };
    }
    const idx180 = _heroEntity180Index.dateToIdx[dateStr];
    const scope = series ? series.scope : STATE.heroActivity.scope;
    const enabled = (series && series.enabled) ? series.enabled : STATE.heroActivity.enabled;
    const hits = [];
    const list = _heroEntity180Index.entities;
    for (let i = 0; i < list.length; i++) {
      const ent = list[i];
      if (ent.bucket === 'hft' && (scope === 'organic' || !enabled.hft)) continue;
      if (ent.bucket === 'defi' && !enabled.defi) continue;
      if (ent.bucket === 'rwp' && !enabled.rwp) continue;
      const val = Number(ent.series[idx180] || 0);
      if (val > 0) {
        hits.push({
          id: ent.id,
          name: ent.name,
          bucket: ent.bucket,
          isCoInvoked: ent.isCoInvoked,
          tx: val
        });
      }
    }
    hits.sort(function (a, b) { return b.tx - a.tx; });
    return { available: true, drivers: hits.slice(0, 4), humanWallets: humanWallets };
  }

  function buildHeroDriversInnerHtml(pt, series) {
    if (!pt) return '';
    const res = getHeroTopDriversForDay(pt, series);
    const headHtml =
      '<div class="hero-pie-drivers-head">' +
        '<span>' + escHtml(t('heroCmd.topDrivers', { date: pt.labelShort || pt.d })) + '</span>' +
      '</div>';
    let bodyHtml = '';
    if (!res.available) {
      bodyHtml = '<div class="hero-pie-drivers-note">' + escHtml(t('heroCmd.topDriversNote')) + '</div>';
    } else if (!res.drivers.length) {
      bodyHtml = '<div class="hero-pie-drivers-note">' + escHtml(t('heroCmd.allSourcesHiddenHint')) + '</div>';
    } else {
      bodyHtml =
        '<div class="hero-pie-drivers-list">' +
          res.drivers.map(function (drv) {
            return (
              '<a class="hero-driver-chip" href="#project/' + escHtml(encodeURIComponent(drv.id)) + '" data-entity-id="' + escHtml(drv.id) + '">' +
                '<span class="hero-driver-name">' + escHtml(drv.name) + '</span>' +
                '<span class="hero-driver-val">' + escHtml(fmtCompactCount(drv.tx)) + '</span>' +
                (drv.isCoInvoked ? '<span class="hero-driver-meta">(' + escHtml(t('heroCmd.coInvoked')) + ')</span>' : '') +
              '</a>'
            );
          }).join('') +
        '</div>';
    }
    const humanTagHtml = res.humanWallets > 0
      ? '<div class="hero-human-day-tag">' + escHtml(t('heroCmd.humanWalletsDay', { n: fmtInt(res.humanWallets) })) + '</div>'
      : '';
    return headHtml + bodyHtml + humanTagHtml;
  }

  function syncHeroReplayButtonUi() {
    const btn = document.getElementById('btn-hero-replay');
    if (!btn) return;
    const playing = Boolean(STATE.heroActivity.isReplaying);
    const lbl = playing ? t('heroCmd.pause') : t('heroCmd.replay');
    btn.classList.toggle('is-playing', playing);
    btn.setAttribute('aria-pressed', playing ? 'true' : 'false');
    btn.setAttribute('aria-label', lbl);
    btn.setAttribute('title', lbl);
    const ico = btn.querySelector('.hero-replay-ico');
    const txt = btn.querySelector('.hero-replay-lbl');
    if (ico) ico.textContent = playing ? '❚❚' : '▶';
    if (txt) txt.textContent = lbl;
  }

  function stopHeroReplay(updateUi) {
    if (STATE.heroActivity.replayTimer) {
      clearInterval(STATE.heroActivity.replayTimer);
      STATE.heroActivity.replayTimer = null;
    }
    const wasPlaying = Boolean(STATE.heroActivity.isReplaying);
    STATE.heroActivity.isReplaying = false;
    if (updateUi) {
      syncHeroReplayButtonUi();
      if (wasPlaying && STATE.heroSeriesCache && STATE.heroActivity.selectedDayIdx != null) {
        updateHeroDayInPlace(STATE.heroActivity.selectedDayIdx);
      }
    }
  }

  function startHeroReplay() {
    if (prefersReducedMotion()) return;
    if (STATE.heroActivity.isReplaying) {
      stopHeroReplay(true);
      return;
    }
    const s = STATE.heroSeriesCache;
    if (!s || !s.pts || s.pts.length < 2) return;
    const n = s.pts.length;
    STATE.heroActivity.isPinned = false;
    setHeroFocusSource(null);
    hideTooltip();

    let cur = STATE.heroActivity.selectedDayIdx;
    if (cur == null || cur >= n - 1 || cur < 0) {
      cur = 0;
    }
    STATE.heroActivity.isReplaying = true;
    syncHeroReplayButtonUi();
    updateHeroDayInPlace(cur);

    const winKey = s.windowKey || '90d';
    const step = winKey === 'all' ? 2 : 1;
    const intervalMs = winKey === 'all' ? 35 : winKey === '180d' ? 45 : 85;

    STATE.heroActivity.replayTimer = setInterval(function () {
      const liveS = STATE.heroSeriesCache;
      if (!liveS || !liveS.pts || !liveS.pts.length || STATE.heroLens !== 'activity90d' || STATE.activeTab !== 'overview' || STATE.realMarketsOpen || STATE.activeDeepDive) {
        stopHeroReplay(false);
        return;
      }
      const totalN = liveS.pts.length;
      const curIdx = STATE.heroActivity.selectedDayIdx != null ? STATE.heroActivity.selectedDayIdx : 0;
      const nextIdx = Math.min(totalN - 1, curIdx + step);
      if (nextIdx >= totalN - 1) {
        stopHeroReplay(false);
        syncHeroReplayButtonUi();
        updateHeroDayInPlace(totalN - 1);
      } else {
        updateHeroDayInPlace(nextIdx);
      }
    }, intervalMs);
  }

  function updateHeroPieCenterKpi(pt, arcs, series, focusKey) {
    const kickerEl = document.getElementById('hero-pie-center-kicker');
    const valEl = document.getElementById('hero-pie-center-val');
    const subEl = document.getElementById('hero-pie-center-sub');
    if (!kickerEl || !valEl || !subEl || !pt) return;

    const charts = getChartsApi();
    const pal = (charts && charts.HERO_BLUE_PALETTE) || {};
    const isDe = STATE.lang === 'de';
    const validFocus = focusKey && series && series.enabled && series.enabled[focusKey];

    if (validFocus) {
      const sl = arcs && arcs.byKey ? arcs.byKey[focusKey] : null;
      const srcTx = sl ? sl.tx : Number(pt[focusKey] || 0);
      const srcPct = sl ? sl.pct : 0;
      const srcGas = Number(pt[focusKey + '_g'] || 0);
      const inkHex = (pal.sources && pal.sources[focusKey] && pal.sources[focusKey].ink) || '#1E40AF';
      kickerEl.textContent = getHeroSourceCenterLabel(focusKey);
      valEl.textContent = fmtHeroPieCenterVal(srcTx);
      subEl.textContent = fmtHeroPct(srcPct, srcTx) + ' · ' + fmtHeroBurnCompact(srcGas);
      subEl.setAttribute('fill', inkHex);
      return;
    }

    const isOrg = series ? series.isOrganicScale : (STATE.heroActivity.scope === 'organic');
    kickerEl.textContent = isOrg ? t('heroCmd.centerOrgLbl') : t('heroCmd.centerTotalLbl');
    valEl.textContent = fmtHeroPieCenterVal(arcs ? arcs.total : pt.activeTx);
    if (pt.avg7DeltaPct != null && Number.isFinite(Number(pt.avg7DeltaPct))) {
      const d7 = Number(pt.avg7DeltaPct);
      const sign = d7 >= 0 ? '+' : '';
      subEl.textContent = sign + d7.toFixed(1) + '% ' + (isDe ? '7T' : '7D');
      subEl.setAttribute('fill', d7 >= 0 ? '#1E40AF' : '#475569');
    } else {
      subEl.textContent = '';
    }
  }

  function setHeroFocusSource(sourceKey) {
    const s = STATE.heroSeriesCache;
    const nextKey = (sourceKey && s && s.enabled && s.enabled[sourceKey]) ? sourceKey : null;
    STATE.heroActivity.hoveredSource = nextKey;

    const barSvg = document.querySelector('#hero-live-chart-svg svg.hero-lens-activity90d');
    const pieSvg = document.querySelector('#hero-pie-svg-wrap svg.hero-pie-svg');
    if (barSvg) {
      if (nextKey) barSvg.setAttribute('data-focus-source', nextKey);
      else barSvg.removeAttribute('data-focus-source');
    }
    if (pieSvg) {
      if (nextKey) pieSvg.setAttribute('data-focus-source', nextKey);
      else pieSvg.removeAttribute('data-focus-source');
      pieSvg.querySelectorAll('.hero-pie-slice[data-source-key]').forEach(function (slEl) {
        const k = slEl.getAttribute('data-source-key');
        const vis = slEl.getAttribute('data-visible') === '1';
        if (nextKey && k === nextKey && vis) {
          const dx = slEl.getAttribute('data-pop-dx') || '0';
          const dy = slEl.getAttribute('data-pop-dy') || '0';
          slEl.style.transform = 'translate(' + dx + 'px, ' + dy + 'px)';
        } else {
          slEl.style.transform = '';
        }
        if (!nextKey) slEl.classList.remove('is-active');
      });
    }

    document.querySelectorAll('#hero-source-filter-bar .hero-src-chip[data-source-key]').forEach(function (chip) {
      chip.classList.toggle('is-focused', Boolean(nextKey && chip.getAttribute('data-source-key') === nextKey));
    });
    document.querySelectorAll('#hero-pie-rows .hero-pie-row[data-source-key]').forEach(function (row) {
      row.classList.toggle('is-focused', Boolean(nextKey && row.getAttribute('data-source-key') === nextKey));
    });

    if (s && s.pts && s.pts.length) {
      const idx = STATE.heroActivity.selectedDayIdx != null ? STATE.heroActivity.selectedDayIdx : (s.pts.length - 1);
      const pt = s.pts[Math.max(0, Math.min(s.pts.length - 1, idx))];
      const charts = getChartsApi();
      if (pt && charts && typeof charts.computeHeroDonutArcs === 'function') {
        const arcs = charts.computeHeroDonutArcs(pt, { scope: s.scope, enabled: s.enabled });
        updateHeroPieCenterKpi(pt, arcs, s, nextKey);
      }
    }
  }

  function updateHeroDayInPlace(idx) {
    const s = STATE.heroSeriesCache;
    if (!s || !s.pts || !s.pts.length) return;
    const n = s.pts.length;
    const clamped = Math.max(0, Math.min(n - 1, Math.round(Number(idx))));
    const prevIdx = STATE.heroActivity.selectedDayIdx;
    STATE.heroActivity.selectedDayIdx = clamped;
    const pt = s.pts[clamped];
    if (!pt) return;

    const barSvg = document.querySelector('#hero-live-chart-svg svg.hero-lens-activity90d');
    if (barSvg) {
      barSvg.setAttribute('data-selected-day', String(clamped));
      if (prevIdx != null && prevIdx !== clamped) {
        barSvg.querySelectorAll('.hero-bar-seg[data-day-idx="' + prevIdx + '"]').forEach(function (r) {
          r.classList.remove('is-selected-bar');
        });
      }
      barSvg.querySelectorAll('.hero-bar-seg[data-day-idx="' + clamped + '"]').forEach(function (r) {
        r.classList.add('is-selected-bar');
      });

      const spotBand = barSvg.querySelector('#hero-spot-band');
      if (spotBand) spotBand.setAttribute('x', pt.spotBandX.toFixed(2));

      const spotCap = barSvg.querySelector('#hero-spot-cap');
      if (spotCap) {
        spotCap.setAttribute('x1', (pt.cx - s.barW / 2).toFixed(1));
        spotCap.setAttribute('y1', pt.barTopY.toFixed(1));
        spotCap.setAttribute('x2', (pt.cx + s.barW / 2).toFixed(1));
        spotCap.setAttribute('y2', pt.barTopY.toFixed(1));
      }

      const pillBottomY = s.pillY + s.pillH;
      const stemY1 = Math.min(s.plotB, Math.max(pillBottomY, pt.diamondY));
      const spotStem = barSvg.querySelector('#hero-spot-stem');
      if (spotStem) {
        spotStem.setAttribute('x1', pt.cx.toFixed(1));
        spotStem.setAttribute('y1', stemY1.toFixed(1));
        spotStem.setAttribute('x2', pt.cx.toFixed(1));
        spotStem.setAttribute('y2', pillBottomY.toFixed(1));
      }

      const spotDiamond = barSvg.querySelector('#hero-spot-diamond');
      if (spotDiamond) {
        const dR = s.mobile ? 3.8 : 4.5;
        const dPts = [
          pt.cx.toFixed(1) + ',' + (pt.diamondY - dR).toFixed(1),
          (pt.cx + dR).toFixed(1) + ',' + pt.diamondY.toFixed(1),
          pt.cx.toFixed(1) + ',' + (pt.diamondY + dR).toFixed(1),
          (pt.cx - dR).toFixed(1) + ',' + pt.diamondY.toFixed(1)
        ].join(' ');
        spotDiamond.setAttribute('points', dPts);
      }

      const spotPill = barSvg.querySelector('#hero-spot-pill');
      if (spotPill) {
        spotPill.setAttribute('transform', 'translate(' + pt.pillX.toFixed(1) + ', ' + s.pillY.toFixed(1) + ')');
      }
      const spotPillText = barSvg.querySelector('#hero-spot-pill-text');
      if (spotPillText) spotPillText.textContent = pt.labelShort;

      const bridgeLine = barSvg.querySelector('#hero-bridge-line');
      if (bridgeLine) {
        const x1Bridge = Math.min(s.w - 7, pt.pillX + s.pillW);
        bridgeLine.setAttribute('x1', x1Bridge.toFixed(1));
      }

      const burnDot = barSvg.querySelector('#hero-burn-dot');
      if (burnDot) {
        burnDot.setAttribute('x', (pt.cx - 3.5).toFixed(1));
        burnDot.setAttribute('y', (pt.burnY - 3.5).toFixed(1));
      }

      const inkCallout = barSvg.querySelector('#hero-ink-callout');
      if (inkCallout) {
        const peakCx = parseFloat(inkCallout.getAttribute('data-peak-cx') || '-9999');
        inkCallout.style.opacity = Math.abs(pt.cx - peakCx) < 70 ? '0.16' : '';
      }
    }

    const charts = getChartsApi();
    const pal = (charts && charts.HERO_BLUE_PALETTE) || {};
    const arcs = (charts && typeof charts.computeHeroDonutArcs === 'function')
      ? charts.computeHeroDonutArcs(pt, { scope: s.scope, enabled: s.enabled })
      : null;

    if (arcs) {
      const pieSvg = document.querySelector('#hero-pie-svg-wrap svg.hero-pie-svg');
      if (pieSvg) {
        pieSvg.setAttribute('data-any-floored', arcs.anyFloored ? '1' : '0');
        pieSvg.setAttribute('data-empty', arcs.empty ? '1' : '0');
        const trackEl = pieSvg.querySelector('#hero-pie-track');
        if (trackEl) {
          trackEl.setAttribute('stroke', arcs.empty ? (pal.emptyRing || '#E2E2E2') : (pal.track || '#F1F5F9'));
        }
        arcs.slices.forEach(function (sl) {
          const pathEl = pieSvg.querySelector('#hero-pie-slice-' + sl.key);
          if (!pathEl) return;
          const pctStr = fmtHeroPct(sl.pct, sl.tx);
          pathEl.setAttribute('d', sl.d);
          pathEl.setAttribute('data-visible', sl.visible ? '1' : '0');
          pathEl.setAttribute('data-tx', String(Math.round(sl.tx)));
          pathEl.setAttribute('data-pct', sl.pct.toFixed(2));
          pathEl.setAttribute('data-slice-val', fmtCompactCount(sl.tx) + ' TX (' + pctStr + ')');
          pathEl.setAttribute('data-slice-pct', pctStr);
          pathEl.setAttribute('data-pop-dx', String(sl.popDx));
          pathEl.setAttribute('data-pop-dy', String(sl.popDy));
          if (STATE.heroActivity.hoveredSource === sl.key && sl.visible) {
            pathEl.style.transform = 'translate(' + sl.popDx + 'px, ' + sl.popDy + 'px)';
          } else {
            pathEl.style.transform = '';
          }
        });
      }
      const smallNote = document.getElementById('hero-pie-small-note');
      if (smallNote) smallNote.hidden = !arcs.anyFloored;

      updateHeroPieCenterKpi(pt, arcs, s, STATE.heroActivity.hoveredSource);

      const rowsWrap = document.getElementById('hero-pie-rows');
      if (rowsWrap) {
        ['hft', 'defi', 'rwp', 'fw'].forEach(function (key) {
          const row = rowsWrap.querySelector('.hero-pie-row[data-source-key="' + key + '"]');
          if (!row) return;
          const isEn = Boolean(s.enabled[key]);
          const sl = arcs.byKey[key];
          const txVal = isEn ? Number(pt[key] || 0) : 0;
          const pctVal = (isEn && sl) ? sl.pct : 0;
          row.classList.toggle('is-off', !isEn);
          const vEl = row.querySelector('.hero-pie-row-val');
          const pEl = row.querySelector('.hero-pie-row-pct');
          const bEl = row.querySelector('.hero-pie-row-bar');
          if (vEl) vEl.textContent = isEn ? fmtInt(txVal) : '—';
          if (pEl) pEl.textContent = isEn ? fmtHeroPct(pctVal, txVal) : '—';
          if (bEl) {
            const wPct = isEn ? Math.min(100, Math.max(txVal > 0 ? 1.5 : 0, pctVal)) : 0;
            bEl.style.width = wPct.toFixed(2) + '%';
          }
        });
      }
    }

    const dateEl = document.getElementById('hero-pie-date');
    if (dateEl) dateEl.textContent = pt.d + ' · ' + pt.weekday;

    const badgeEl = document.getElementById('hero-pie-state-badge');
    const isLatest = clamped === n - 1;
    let badgeState = 'latest';
    let badgeText = t('heroCmd.stateLatest');
    if (STATE.heroActivity.isReplaying) {
      badgeState = 'replay';
      badgeText = t('heroCmd.stateReplay');
    } else if (STATE.heroActivity.isPinned) {
      badgeState = 'pinned';
      badgeText = t('heroCmd.statePinned');
    } else if (!isLatest) {
      badgeState = 'locked';
      badgeText = t('heroCmd.stateLocked');
    }
    if (badgeEl) {
      badgeEl.textContent = badgeText;
      badgeEl.setAttribute('data-state', badgeState);
      badgeEl.classList.toggle('is-locked', badgeState === 'locked');
      badgeEl.classList.toggle('is-pinned', badgeState === 'pinned');
      badgeEl.classList.toggle('is-replay', badgeState === 'replay');
    }

    const resetBtn = document.getElementById('btn-hero-day-reset');
    if (resetBtn) resetBtn.hidden = isLatest && !STATE.heroActivity.isPinned && !STATE.heroActivity.isReplaying;

    const prevBtn = document.getElementById('btn-hero-day-prev');
    if (prevBtn) prevBtn.disabled = clamped <= 0;

    const nextBtn = document.getElementById('btn-hero-day-next');
    if (nextBtn) nextBtn.disabled = clamped >= n - 1;

    const dayBurnEl = document.getElementById('hero-pie-day-burn');
    if (dayBurnEl) dayBurnEl.textContent = fmtHeroDayBurn(pt.gas);

    const cumBurnEl = document.getElementById('hero-pie-cum-burn');
    if (cumBurnEl) cumBurnEl.textContent = fmtHeroDayBurn(pt.cumGas);

    const noiseEl = document.getElementById('hero-pie-noise-foot');
    if (noiseEl) noiseEl.textContent = t('heroCmd.noiseFootnote', { n: fmtInt(pt.sys) });

    const drvKey = pt.d + '|' + s.scope + '|' + (s.enabled.hft ? 1 : 0) + (s.enabled.defi ? 1 : 0) + (s.enabled.rwp ? 1 : 0) + (s.enabled.fw ? 1 : 0) + '|' + STATE.lang;
    if (drvKey !== _heroDriversCacheKey) {
      _heroDriversCacheKey = drvKey;
      const drvEl = document.getElementById('hero-pie-drivers');
      if (drvEl) drvEl.innerHTML = buildHeroDriversInnerHtml(pt, s);
    }
  }

  function scheduleHeroDayUpdate(idx) {
    _heroPendingDayIdx = idx;
    if (_heroDayRafId != null) return;
    const raf = typeof window.requestAnimationFrame === 'function'
      ? window.requestAnimationFrame
      : function (cb) { return setTimeout(cb, 0); };
    _heroDayRafId = raf(function () {
      _heroDayRafId = null;
      if (_heroPendingDayIdx != null) {
        const next = _heroPendingDayIdx;
        _heroPendingDayIdx = null;
        updateHeroDayInPlace(next);
      }
    });
  }

  function renderHeroChartSafe(lens, winKey, extraOpts) {
    const charts = getChartsApi();
    const fn = (charts && typeof charts.renderHeroInteractiveChart === 'function')
      ? charts.renderHeroInteractiveChart
      : null;
    if (fn && STATE.data) {
      try {
        const opts = Object.assign({ lang: STATE.lang }, extraOpts || {});
        if (winKey) opts.window = winKey;
        const svg = fn(lens, STATE.data, opts);
        if (svg) return svg;
      } catch (e) {}
    }
    return renderCompactChartSafe(lens === 'activity90d' ? 'realworld' : lens);
  }

  function renderHeroSparkSafe(kind) {
    const charts = getChartsApi();
    const fn = (charts && typeof charts.renderHeroTelemetrySparkline === 'function')
      ? charts.renderHeroTelemetrySparkline
      : null;
    if (!fn || !STATE.data) return '';
    try {
      return fn(kind, STATE.data) || '';
    } catch (e) {
      return '';
    }
  }

  function buildHeroCrosshairSvg(strokeColor, isLightOnBlue) {
    const ring = isLightOnBlue ? '#FFFFFF' : strokeColor;
    const dot = isLightOnBlue ? '#FFFFFF' : strokeColor;
    const fillBg = isLightOnBlue ? 'rgba(30, 64, 175, 0.32)' : 'rgba(255, 255, 255, 0.88)';
    return (
      '<svg viewBox="0 0 26 26" width="26" height="26" aria-hidden="true">' +
        '<circle cx="13" cy="13" r="8" fill="' + fillBg + '" stroke="' + ring + '" stroke-width="1.35" />' +
        '<line x1="13" y1="1.5" x2="13" y2="5.5" stroke="' + ring + '" stroke-width="1.35" />' +
        '<line x1="13" y1="20.5" x2="13" y2="24.5" stroke="' + ring + '" stroke-width="1.35" />' +
        '<line x1="1.5" y1="13" x2="5.5" y2="13" stroke="' + ring + '" stroke-width="1.35" />' +
        '<line x1="20.5" y1="13" x2="24.5" y2="13" stroke="' + ring + '" stroke-width="1.35" />' +
        '<circle cx="13" cy="13" r="2.7" fill="' + dot + '" />' +
      '</svg>'
    );
  }

  function buildHeroDockInnerHtml(lens) {
    const activeLens = ['activity90d', 'realworld', 'monetary', 'defi', 'exchanges'].indexOf(lens) !== -1 ? lens : 'activity90d';
    const activeWin = getHeroLensWindow(activeLens);
    const winTag = activeWin ? fmtWinBadgeLocalized(activeWin) : '';
    const nm = STATE.data.network_and_monetary;
    const def = nm.deflation_reality_check;
    const actWins = (STATE.data.sentio_historical && STATE.data.sentio_historical.activity_windows) || {};
    const act30 = actWins['30d'] || {};
    const gs = STATE.data.gas_sponsorship || {};
    const gs30 = gs.summary_30d || {};
    const defi = STATE.data.defi_and_bridges || {};
    const cexCust = STATE.data.exchange_custody || {};

    if (activeLens === 'activity90d') {
      const charts = getChartsApi();
      const ha = STATE.heroActivity;
      const series = (charts && typeof charts.getHeroActivitySeries === 'function')
        ? charts.getHeroActivitySeries(STATE.data, {
            window: activeWin,
            scope: ha.scope,
            enabled: ha.enabled,
            lang: STATE.lang,
            selectedDayIdx: ha.selectedDayIdx
          })
        : null;
      STATE.heroSeriesCache = series;
      _heroDriversCacheKey = '';

      const n = series && series.pts ? series.pts.length : 0;
      const selIdx = series && series.selectedDayIdx >= 0 ? series.selectedDayIdx : Math.max(0, n - 1);
      if (n > 0) ha.selectedDayIdx = selIdx;
      const selPt = (series && series.pts && series.pts[selIdx]) || null;

      const burnCompact = fmtHeroBurnCompact(series ? series.totalBurn : 0);
      const kicker = (series && series.isOrganicScale)
        ? t('heroCmd.kickerOrganic', { win: winTag })
        : t('heroCmd.kickerAll', { win: winTag });
      const statLine = t('heroCmd.statLine', {
        tx: fmtCompactCount(series ? series.totalTx : 0),
        burn: burnCompact,
        win: winTag
      });
      const ctaLabel = t('w7.w7b.dockAct90Cta');
      const winOptions = ['30d', '90d', '180d', 'all'];
      const winToggleHtml =
        '<div class="seg-toggle seg-toggle-sm hero-dock-win-toggle" role="group" aria-label="Hero chart horizon" id="hero-window-toggle">' +
          winOptions.map(function (wOpt) {
            return '<button type="button" class="seg-btn ' + (activeWin === wOpt ? 'active' : '') + '" data-hero-window="' + wOpt + '">' + escHtml(fmtWinBadgeLocalized(wOpt)) + '</button>';
          }).join('') +
        '</div>';

      const reduced = prefersReducedMotion();
      const isPlaying = Boolean(ha.isReplaying && !reduced);
      const replayLbl = isPlaying ? t('heroCmd.pause') : t('heroCmd.replay');
      const replayBtnHtml =
        '<button type="button" class="hero-replay-btn' + (isPlaying ? ' is-playing' : '') + '" id="btn-hero-replay" aria-pressed="' + (isPlaying ? 'true' : 'false') + '" aria-label="' + escHtml(replayLbl) + '" title="' + escHtml(replayLbl) + '"' + (reduced ? ' disabled aria-disabled="true"' : '') + '>' +
          '<span class="hero-replay-ico" aria-hidden="true">' + (isPlaying ? '❚❚' : '▶') + '</span>' +
          '<span class="hero-replay-lbl nav-lbl-desk">' + escHtml(replayLbl) + '</span>' +
        '</button>';

      const scopeToggleHtml =
        '<div class="seg-toggle seg-toggle-sm hero-scope-toggle" role="group" aria-label="Transaction scope" id="hero-scope-toggle">' +
          '<button type="button" class="seg-btn ' + (ha.scope !== 'organic' ? 'active' : '') + '" data-hero-scope="all">' +
            '<span class="nav-lbl-desk">' + escHtml(t('heroCmd.scopeAll')) + '</span>' +
            '<span class="nav-lbl-mob">' + escHtml(t('heroCmd.scopeAllMob')) + '</span>' +
          '</button>' +
          '<button type="button" class="seg-btn ' + (ha.scope === 'organic' ? 'active' : '') + '" data-hero-scope="organic">' +
            '<span class="nav-lbl-desk">' + escHtml(t('heroCmd.scopeOrganic')) + '</span>' +
            '<span class="nav-lbl-mob">' + escHtml(t('heroCmd.scopeOrganicMob')) + '</span>' +
          '</button>' +
        '</div>';

      const effEn = (series && series.enabled) ? series.enabled : ha.enabled;
      const srcOrder = ['hft', 'defi', 'rwp', 'fw'];
      const chipsHtml = srcOrder.map(function (key) {
        const isOn = Boolean(effEn[key]);
        const isFoc = Boolean(ha.hoveredSource === key && isOn);
        return (
          '<button type="button" class="hero-src-chip' + (isOn ? '' : ' is-off') + (isFoc ? ' is-focused' : '') + '" data-source-key="' + key + '" aria-pressed="' + (isOn ? 'true' : 'false') + '">' +
            '<span class="hero-src-swatch" data-source-key="' + key + '" aria-hidden="true"></span>' +
            '<span class="hero-src-chip-lbl">' + escHtml(getHeroSourceLabel(key)) + '</span>' +
            (key === 'hft' ? '<span class="hero-src-badge">' + escHtml(t('heroCmd.srcHftBadge')) + '</span>' : '') +
          '</button>'
        );
      }).join('');

      const barSvgHtml = renderHeroChartSafe('activity90d', activeWin, {
        scope: ha.scope,
        enabled: ha.enabled,
        selectedDayIdx: selIdx,
        focusSource: ha.hoveredSource
      });

      const arcs = (selPt && charts && typeof charts.computeHeroDonutArcs === 'function')
        ? charts.computeHeroDonutArcs(selPt, { scope: ha.scope, enabled: ha.enabled })
        : null;
      const pieSvgHtml = (selPt && charts && typeof charts.renderHeroDayPieSvg === 'function')
        ? charts.renderHeroDayPieSvg(selPt, {
            scope: ha.scope,
            enabled: ha.enabled,
            lang: STATE.lang,
            kicker: (series && series.isOrganicScale) ? t('heroCmd.centerOrgLbl') : t('heroCmd.centerTotalLbl'),
            focusSource: ha.hoveredSource
          })
        : '';

      const isLatest = n <= 0 || selIdx === n - 1;
      let badgeState = 'latest';
      let badgeText = t('heroCmd.stateLatest');
      if (isPlaying) {
        badgeState = 'replay';
        badgeText = t('heroCmd.stateReplay');
      } else if (ha.isPinned) {
        badgeState = 'pinned';
        badgeText = t('heroCmd.statePinned');
      } else if (!isLatest) {
        badgeState = 'locked';
        badgeText = t('heroCmd.stateLocked');
      }
      const badgeCls = 'hero-pie-state-badge' +
        (badgeState === 'locked' ? ' is-locked' : badgeState === 'pinned' ? ' is-pinned' : badgeState === 'replay' ? ' is-replay' : '');

      const pieRowsHtml = srcOrder.map(function (key) {
        const isOn = Boolean(effEn[key]);
        const isFoc = Boolean(ha.hoveredSource === key && isOn);
        const txVal = (selPt && isOn) ? Number(selPt[key] || 0) : 0;
        const sl = (arcs && arcs.byKey) ? arcs.byKey[key] : null;
        const pctVal = (isOn && sl) ? sl.pct : 0;
        const barW = isOn ? Math.min(100, Math.max(txVal > 0 ? 1.5 : 0, pctVal)) : 0;
        return (
          '<button type="button" class="hero-pie-row' + (isOn ? '' : ' is-off') + (isFoc ? ' is-focused' : '') + '" data-source-key="' + key + '">' +
            '<span class="hero-pie-row-main">' +
              '<span class="hero-src-swatch" data-source-key="' + key + '" aria-hidden="true"></span>' +
              '<span class="hero-pie-row-name">' + escHtml(getHeroSourceLabel(key)) + '</span>' +
            '</span>' +
            '<span class="hero-pie-row-val">' + escHtml(isOn ? fmtInt(txVal) : '—') + '</span>' +
            '<span class="hero-pie-row-pct">' + escHtml(isOn ? fmtHeroPct(pctVal, txVal) : '—') + '</span>' +
            '<span class="hero-pie-row-bar" style="width:' + barW.toFixed(2) + '%;"></span>' +
          '</button>'
        );
      }).join('');

      const driversHtml = selPt ? buildHeroDriversInnerHtml(selPt, series) : '';
      if (selPt && series) {
        _heroDriversCacheKey = selPt.d + '|' + series.scope + '|' + (effEn.hft ? 1 : 0) + (effEn.defi ? 1 : 0) + (effEn.rwp ? 1 : 0) + (effEn.fw ? 1 : 0) + '|' + STATE.lang;
      }

      return (
        '<div class="hero-cmd-toolbar hero-dock-head">' +
          '<div class="hero-dock-title-wrap">' +
            '<div class="hero-dock-kicker">' + escHtml(kicker) + '</div>' +
            '<div class="hero-dock-stat">' + escHtml(statLine) + '</div>' +
          '</div>' +
          '<div class="hero-dock-actions">' +
            scopeToggleHtml +
            '<div class="hero-controls-row">' +
              winToggleHtml +
              replayBtnHtml +
            '</div>' +
            '<button type="button" class="ed-link-btn" id="btn-hero-open-chapter" data-hero-jump-tab="monetary">' + escHtml(ctaLabel) + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="hero-source-filter-bar" id="hero-source-filter-bar">' +
          '<div class="hero-src-chips" role="group" aria-label="Transaction sources">' + chipsHtml + '</div>' +
          '<div class="hero-burn-legend-item">' +
            '<span class="hero-burn-swatch" aria-hidden="true"></span>' +
            '<span>' + escHtml(t('heroCmd.burnCurve')) + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="hero-coupled-grid" id="hero-coupled-grid">' +
          '<div class="hero-bar-pane" id="hero-bar-pane">' +
            '<div class="hero-dock-svg" id="hero-live-chart-svg">' + barSvgHtml + '</div>' +
          '</div>' +
          '<div class="hero-pie-pane" id="hero-pie-pane">' +
            '<div class="hero-pie-head">' +
              '<div class="hero-pie-head-left">' +
                '<span class="hero-pie-date" id="hero-pie-date">' + escHtml(selPt ? (selPt.d + ' · ' + selPt.weekday) : '—') + '</span>' +
                '<span class="' + badgeCls + '" id="hero-pie-state-badge" data-state="' + badgeState + '">' + escHtml(badgeText) + '</span>' +
              '</div>' +
              '<div class="hero-pie-nav-btns">' +
                '<button type="button" class="hero-pie-nav-btn" id="btn-hero-day-prev" aria-label="' + escHtml(t('heroCmd.prevDay')) + '" title="' + escHtml(t('heroCmd.prevDay')) + '"' + (selIdx <= 0 ? ' disabled' : '') + '>‹</button>' +
                '<button type="button" class="hero-pie-nav-btn" id="btn-hero-day-next" aria-label="' + escHtml(t('heroCmd.nextDay')) + '" title="' + escHtml(t('heroCmd.nextDay')) + '"' + (selIdx >= n - 1 ? ' disabled' : '') + '>›</button>' +
                '<button type="button" class="hero-pie-reset-btn" id="btn-hero-day-reset"' + ((isLatest && !ha.isPinned && !isPlaying) ? ' hidden' : '') + '>↺ ' + escHtml(t('heroCmd.resetLatest')) + '</button>' +
              '</div>' +
            '</div>' +
            '<div class="hero-pie-body">' +
              '<div class="hero-pie-visual">' +
                '<div id="hero-pie-svg-wrap">' + pieSvgHtml + '</div>' +
                '<div class="hero-pie-small-note" id="hero-pie-small-note"' + ((arcs && arcs.anyFloored) ? '' : ' hidden') + '>' + escHtml(t('heroCmd.smallSliceNote')) + '</div>' +
              '</div>' +
              '<div class="hero-pie-rows" id="hero-pie-rows">' + pieRowsHtml + '</div>' +
            '</div>' +
            '<div class="hero-pie-burn-strip">' +
              '<div class="hero-pie-burn-cell">' +
                '<span class="hero-pie-burn-lbl">' + escHtml(t('heroCmd.dayBurn')) + '</span>' +
                '<span class="hero-pie-burn-val" id="hero-pie-day-burn">' + escHtml(fmtHeroDayBurn(selPt ? selPt.gas : 0)) + '</span>' +
              '</div>' +
              '<div class="hero-pie-burn-cell">' +
                '<span class="hero-pie-burn-lbl" id="hero-pie-cum-burn-lbl">' + escHtml(t('heroCmd.cumBurn', { win: winTag })) + '</span>' +
                '<span class="hero-pie-burn-val" id="hero-pie-cum-burn">' + escHtml(fmtHeroDayBurn(selPt ? selPt.cumGas : 0)) + '</span>' +
              '</div>' +
            '</div>' +
            '<div class="hero-pie-drivers" id="hero-pie-drivers">' + driversHtml + '</div>' +
            '<div class="hero-pie-noise-foot" id="hero-pie-noise-foot">' + escHtml(t('heroCmd.noiseFootnote', { n: fmtInt(selPt ? selPt.sys : 0) })) + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="hero-dock-foot">' + escHtml(t('heroCmd.footHint')) + '</div>'
      );
    }

    // Other 4 Lenses: clean single-column panoramic dock (preserving exact Wave-7B / Wave-8 behavior)
    STATE.heroSeriesCache = null;
    const allDaily = getCompleteDailyActivity();
    const actSliceN = activeWin === '30d' ? 30 : activeWin === '90d' ? 90 : activeWin === '180d' ? 180 : allDaily.length;
    const dailyActRows = activeWin === 'all' ? allDaily : allDaily.slice(-actSliceN);

    const rwGaslessPct = gs30.real_world_gasless_pct != null ? Number(gs30.real_world_gasless_pct) : 99.1;
    const rwWinStats = actWins[activeWin || '30d'] || act30;
    const rwWinTx = activeWin === '30d'
      ? Number(act30.real_world_projects_tx || 0)
      : (rwWinStats.real_world_projects_tx != null
          ? Number(rwWinStats.real_world_projects_tx)
          : dailyActRows.reduce(function (s, r) { return s + Math.max(0, Number(r.rwp || 0)); }, 0));

    const allEpochs = getCompleteEpochHistory();
    const monSliceN = activeWin === '30d' ? 30 : activeWin === '90d' ? 90 : activeWin === '180d' ? 180 : allEpochs.length;
    const epSlice = activeWin === 'all' ? allEpochs : allEpochs.slice(-monSliceN);
    const avgEpochBurnWin = activeWin === '30d'
      ? Number(def.avg_epoch_burn_iota || 0)
      : (epSlice.length
          ? epSlice.reduce(function (s, e) { return s + Math.max(0, Number(e.gas_burned_iota || 0)); }, 0) / epSlice.length
          : Number(def.avg_epoch_burn_iota || 0));

    const cexSumWin = getCexSummary(activeWin || '14d');
    const cexNetWin = Number((cexSumWin.all_tracked_total && cexSumWin.all_tracked_total.netflow_iota) || 0);
    const lstTvlUsd = defi.direct_rpc_lst_total_usd != null
      ? Number(defi.direct_rpc_lst_total_usd)
      : Math.max(0, Number(defi.adjusted_total_defi_incl_lst_usd || 0) - Number(defi.adjusted_chain_tvl_usd || 0));

    let kicker = '';
    let statLine = '';
    let ctaLabel = '';
    let destTab = 'monetary';
    let winOptions = null;

    if (activeLens === 'realworld') {
      winOptions = ['30d', '90d', '180d', 'all'];
      kicker = activeWin === '30d' ? t('w7.w7b.dockRwKicker') : t('w7.w7b.dockRwDynKicker', { win: winTag });
      statLine = activeWin === '30d'
        ? t('w7.w7b.dockRwStat', { tx: fmtInt(rwWinTx), gasless: fmtDec(rwGaslessPct, 1) })
        : t('w7.w7b.dockRwDynStat', { tx: fmtInt(rwWinTx), win: winTag, gasless: fmtDec(rwGaslessPct, 1) });
      ctaLabel = t('w7.w7b.dockRwCta');
      destTab = 'realworld';
    } else if (activeLens === 'monetary') {
      winOptions = ['30d', '90d', '180d', 'all'];
      kicker = activeWin === '30d' ? t('w7.w7b.dockMonKicker') : t('w7.w7b.dockMonDynKicker', { win: winTag });
      statLine = activeWin === '30d'
        ? t('w7.w7b.dockMonStat', { yield: fmtDec(def.real_staking_yield_pct, 2), burn: fmtIota(Math.round(avgEpochBurnWin), 0) })
        : t('w7.w7b.dockMonDynStat', { yield: fmtDec(def.real_staking_yield_pct, 2), burn: fmtIota(Math.round(avgEpochBurnWin), 0), win: winTag });
      ctaLabel = t('w7.w7b.dockMonCta');
      destTab = 'monetary';
    } else if (activeLens === 'defi') {
      kicker = t('w7.w7b.dockDefiKicker');
      statLine = t('w7.w7b.dockDefiStat', { gross: fmtCompactUsd(defi.adjusted_total_defi_incl_lst_usd || defi.adjusted_chain_tvl_usd || 0), lst: fmtCompactUsd(lstTvlUsd) });
      ctaLabel = t('w7.w7b.dockDefiCta');
      destTab = 'defi';
    } else {
      winOptions = ['14d', '30d', '90d', 'all'];
      kicker = activeWin === '14d' ? t('w7.w7b.dockExKicker') : t('w7.w7b.dockExDynKicker', { win: winTag });
      statLine = activeWin === '14d'
        ? t('w7.w7b.dockExStat', { net: fmtCompactIota(cexNetWin, true), w: cexCust.combined_wallet_count || 27 })
        : t('w7.w7b.dockExDynStat', { net: fmtCompactIota(cexNetWin, true), win: winTag, w: cexCust.combined_wallet_count || 27 });
      ctaLabel = t('w7.w7b.dockExCta');
      destTab = 'exchanges';
    }

    const winToggleHtml = winOptions
      ? '<div class="seg-toggle seg-toggle-sm hero-dock-win-toggle" role="group" aria-label="Hero chart horizon" id="hero-window-toggle">' +
          winOptions.map(function (wOpt) {
            return '<button type="button" class="seg-btn ' + (activeWin === wOpt ? 'active' : '') + '" data-hero-window="' + wOpt + '">' + escHtml(fmtWinBadgeLocalized(wOpt)) + '</button>';
          }).join('') +
        '</div>'
      : '';

    return (
      '<div class="hero-dock-head">' +
        '<div class="hero-dock-title-wrap">' +
          '<div class="hero-dock-kicker">' + escHtml(kicker) + '</div>' +
          '<div class="hero-dock-stat">' + escHtml(statLine) + '</div>' +
        '</div>' +
        '<div class="hero-dock-actions">' +
          winToggleHtml +
          '<button type="button" class="ed-link-btn" id="btn-hero-open-chapter" data-hero-jump-tab="' + escHtml(destTab) + '">' + escHtml(ctaLabel) + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="hero-dock-single">' +
        '<div class="hero-dock-svg" id="hero-live-chart-svg">' + renderHeroChartSafe(activeLens, activeWin) + '</div>' +
      '</div>' +
      '<div class="hero-dock-foot">' + escHtml(t('w7.w7b.dockHint')) + '</div>'
    );
  }

  function renderHeroDockInPlace() {
    const dock = document.getElementById('hero-live-chart-dock');
    if (dock && STATE.data) {
      dock.innerHTML = buildHeroDockInnerHtml(STATE.heroLens);
      ensureMobileReadoutBars(dock);
    }
    hideTooltip();
  }

  function setHeroLensInPlace(lens) {
    stopHeroReplay(false);
    STATE.heroActivity.hoveredSource = null;
    const next = ['activity90d', 'realworld', 'monetary', 'defi', 'exchanges'].indexOf(lens) !== -1 ? lens : 'activity90d';
    STATE.heroLens = next;
    const stage = document.getElementById('hero-monolith-stage');
    if (stage) stage.setAttribute('data-active-lens', next);
    document.querySelectorAll('#hero-lens-tabs .hero-lens-tab').forEach(function (btn) {
      const isAct = btn.getAttribute('data-hero-lens') === next;
      btn.classList.toggle('active', isAct);
      btn.setAttribute('aria-selected', isAct ? 'true' : 'false');
    });
    renderHeroDockInPlace();
  }

  function renderHowToReadDrawer(id, takeaway, bodyText) {
    const key = 'htr:' + id;
    const isOpen = Boolean(STATE.openDrawers[key]);
    const lines = String(bodyText || '').split('\n').map(function (ln) {
      return ln.replace(/^[•\-]\s*/, '').trim();
    }).filter(Boolean);
    const bodyHtml = lines.length > 1
      ? '<ul class="how-to-read-list">' + lines.map(function (ln) { return '<li>' + escHtml(ln) + '</li>'; }).join('') + '</ul>'
      : '<p style="margin:0;">' + escHtml(bodyText || '') + '</p>';
    return (
      '<div class="how-to-read-wrap" data-howread-id="' + escHtml(id) + '">' +
        '<div class="how-to-read-row">' +
          '<div class="how-to-read-takeaway">' + escHtml(takeaway || '') + '</div>' +
          '<button type="button" class="how-to-read-btn" data-howread-toggle="' + escHtml(id) + '" aria-expanded="' + (isOpen ? 'true' : 'false') + '" aria-controls="howread-body-' + escHtml(id) + '">' +
            escHtml(isOpen ? t('w7.howReadClose') : t('w7.howReadOpen')) +
          '</button>' +
        '</div>' +
        '<div class="how-to-read-drawer" id="howread-body-' + escHtml(id) + '"' + (isOpen ? '' : ' hidden') + '>' +
          bodyHtml +
        '</div>' +
      '</div>'
    );
  }

  // Swiss Gallery Editorial Hero Plates (strictly verified 1600x900 JPEGs in web/assets/)
  const DOSSIER_PLATES = {
    // Real World Projects (14)
    'salus-platform': { src: './assets/hero-salus-minerals.jpg', alt: 'Salus critical minerals trade finance editorial plate' },
    'jumbo-block': { src: './assets/hero-jumboblock.jpg', alt: 'JUMBO BLOCK industrial plant telemetry editorial plate' },
    'twin-immutable-proof': { src: './assets/hero-trade-finance.jpg', alt: 'TWIN Trade Worldwide Information Network editorial plate' },
    'iota-trade-finance': { src: './assets/hero-iota-trade-finance.jpg', alt: 'IOTA Trade Finance privacy-preserving digital trade documents editorial plate' },
    'turingcerts': { src: './assets/hero-turingcerts.jpg', alt: 'TuringCerts verifiable credentials and archival certificate issuance editorial plate' },
    'orobo': { src: './assets/hero-orobo.jpg', alt: 'Orobo European Digital Product Passport and battery traceability editorial plate' },
    'incucai-id': { src: './assets/hero-incucai-id.jpg', alt: 'IncucaiID Argentina national healthcare cryptographic document signing editorial plate' },
    'siemens-sirius-dpp': { src: './assets/hero-siemens-sirius-dpp.jpg', alt: 'Siemens SIRIUS 3RW55 industrial switchgear Asset Administration Shell editorial plate' },
    'tlip': { src: './assets/hero-tlip.jpg', alt: 'TLIP East Africa maritime trade and logistics information pipeline editorial plate' },
    'objectid': { src: './assets/hero-objectid.jpg', alt: 'ObjectID physical product authenticity and digital twin verification editorial plate' },
    'seedlot': { src: './assets/hero-seedlot.jpg', alt: 'Seedlot direct-trade Lake Toba specialty coffee provenance editorial plate' },
    'bolt-earth-realfi': { src: './assets/hero-bolt-earth-realfi.jpg', alt: 'Bolt.Earth RealFi electric vehicle charging infrastructure anchoring editorial plate' },
    'greenqubyte': { src: './assets/hero-greenqubyte.jpg', alt: 'GreenQubyte scientific research data provenance and cryptographic Merkle proofs editorial plate' },
    'gleif-vlei': { src: './assets/hero-gleif-vlei.jpg', alt: 'GLEIF verifiable Legal Entity Identifier institutional trust stack editorial plate' },
    // IOTA Shared Frameworks (5)
    'iota-notarization': { src: './assets/hero-iota-notarization.jpg', alt: 'IOTA Notarization immutable timestamping and document hash anchoring editorial plate' },
    'iota-identity': { src: './assets/hero-iota-identity.jpg', alt: 'IOTA Identity decentralized identifier and verifiable credential registry editorial plate' },
    'iota-audit-trails': { src: './assets/hero-iota-audit-trails.jpg', alt: 'IOTA Audit Trails append-only industrial lifecycle compliance ledger editorial plate' },
    'wot-id': { src: './assets/hero-wot-id.jpg', alt: 'Web of Trust ID decentralized attestation graph framework editorial plate' },
    'iota-hierarchies': { src: './assets/hero-iota-hierarchies.jpg', alt: 'IOTA Hierarchies on-chain accreditation and organizational trust delegation editorial plate' },
    // DeFi Protocols (7)
    'virtue-money': { src: './assets/hero-virtue-money.jpg', alt: 'Virtue Money collateralized VUSD stablecoin equilibrium editorial plate' },
    'swirl-v2': { src: './assets/hero-swirl-v2.jpg', alt: 'Swirl liquid staking stIOTA yield flow editorial plate' },
    'idunn-staking': { src: './assets/hero-idunn-staking.jpg', alt: 'Idunn Staking dual immutable IDUNN and BALDUR liquid staking pools editorial plate' },
    'tokenlabs': { src: './assets/hero-tokenlabs.jpg', alt: 'TokenLabs validator engineering and vIOTA liquid staking hub editorial plate' },
    'pools-finance': { src: './assets/hero-pools-finance.jpg', alt: 'Pools Finance automated market maker liquidity reservoirs editorial plate' },
    'echo-ibtc': { src: './assets/hero-echo-ibtc.jpg', alt: 'Echo Protocol liquid Bitcoin iBTC custody and yield layer editorial plate' },
    'cyberperp-cplp': { src: './assets/hero-cyberperp-cplp.jpg', alt: 'Cyberperp CPLP leveraged perpetuals decentralized exchange editorial plate' },
    // Bridges, Stablecoins & Ecosystem Infrastructure (7)
    'usdt0': { src: './assets/hero-usdt0.jpg', alt: 'USDT0 omnichain Tether stablecoin bridge across LayerZero OFT editorial plate' },
    'layerzero-v2': { src: './assets/hero-layerzero-v2.jpg', alt: 'LayerZero V2 omnichain messaging endpoints and transport stack editorial plate' },
    'wormhole-core': { src: './assets/hero-wormhole-core.jpg', alt: 'Wormhole Core cross-chain messaging and Guardian verification editorial plate' },
    'iota-foundation-gate': { src: './assets/hero-iota-foundation-gate.jpg', alt: 'IOTA Foundation Gate cross-chain institutional claim and treasury portal editorial plate' },
    'iota-names': { src: './assets/hero-iota-names.jpg', alt: 'IOTA Names decentralized .iota naming registry editorial plate' },
    'iotapunks': { src: './assets/hero-iotapunks.jpg', alt: 'IOTA Punks architectural voxel relief NFT collection editorial plate' },
    'liquidlink': { src: './assets/hero-liquidlink.jpg', alt: 'LiquidLink modular on-chain incentive infrastructure and profiles editorial plate' },
    // HFT Perpetuals & Oracles (4)
    'real-markets-primary': { src: './assets/hero-real-markets.jpg', alt: 'REAL Markets primary high-frequency perpetuals orderbook editorial plate' },
    'real-markets-secondary': { src: './assets/hero-real-markets-secondary.jpg', alt: 'REAL Markets secondary staging perpetuals settlement engine editorial plate' },
    'pyth-lazer': { src: './assets/hero-pyth-lazer.jpg', alt: 'Pyth Lazer ultra-low-latency sub-second optical price oracle editorial plate' },
    'pyth-core': { src: './assets/hero-pyth-core.jpg', alt: 'Pyth Network Core verifiable external market price feed pull-oracle editorial plate' }
  };

  const DEEPDIVE_PLATES = {
    '#real-markets': { src: './assets/hero-real-markets.jpg', alt: 'REAL Markets high-frequency perpetuals orderbook and USDT0 vault editorial plate' },
    '#bridge/usdt0': { src: './assets/hero-usdt0.jpg', alt: 'USDT0 LayerZero OFT Ethereum-to-IOTA stablecoin bridge editorial plate' },
    '#defi/vusd-peg': { src: './assets/hero-virtue-money.jpg', alt: 'Virtue Money VUSD stablecoin peg history and vault collateral editorial plate' },
    '#defi/pools-finance': { src: './assets/hero-pools-finance.jpg', alt: 'Pools Finance all-time DEX volume and 14-pool liquidity audit editorial plate' },
    '#defi/lst-staking': { src: './assets/hero-lst-staking.jpg', alt: 'IOTA Liquid Staking Hub comparative stIOTA, vIOTA, IDUNN and BALDUR editorial plate' },
    '#ecosystem/iota-names': { src: './assets/hero-iota-names.jpg', alt: 'IOTA Names .iota domain registry, renewal cliff and Genesis auctions editorial plate' }
  };

  const HERO_PLATE_PLAYBACK_RATE = 0.75;
  let _heroReducedMotionMql = null;
  let _heroReducedMotionBound = false;

  function prefersReducedMotion() {
    return Boolean(
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  function heroVideoSrcFromJpg(jpgSrc) {
    if (!jpgSrc) return '';
    return String(jpgSrc).replace(/\.jpe?g(\?.*)?$/i, '.mp4$1');
  }

  function renderAnimatedPlateMedia(jpgSrc, alt, extraCls, imgCls) {
    if (!jpgSrc) return '';
    const videoSrc = heroVideoSrcFromJpg(jpgSrc);
    const reduced = prefersReducedMotion();
    const vidCls = extraCls ? ('hero-plate-video ' + extraCls) : 'hero-plate-video';
    const imgClassAttr = imgCls ? (' class="' + escHtml(imgCls) + '"') : '';
    const mediaAttrs = reduced
      ? ' loop muted playsinline preload="none"'
      : ' autoplay loop muted playsinline preload="metadata"';
    return (
      '<img' + imgClassAttr + ' src="' + escHtml(jpgSrc) + '" alt="' + escHtml(alt || '') + '" loading="eager" decoding="async" />' +
      '<video class="' + escHtml(vidCls) + '"' +
        ' src="' + escHtml(videoSrc) + '"' +
        ' poster="' + escHtml(jpgSrc) + '"' +
        mediaAttrs +
        ' aria-label="' + escHtml(alt || '') + '"' +
        ' data-fallback-img="' + escHtml(jpgSrc) + '"' +
        ' data-playback-rate="' + String(HERO_PLATE_PLAYBACK_RATE) + '"' +
      '></video>'
    );
  }

  function bindHeroReducedMotionListener() {
    if (_heroReducedMotionBound || typeof window === 'undefined') return;
    _heroReducedMotionBound = true;
    try {
      if (window.matchMedia) {
        _heroReducedMotionMql = window.matchMedia('(prefers-reduced-motion: reduce)');
        const onMotionChange = function () {
          initHeroPlateVideos(document);
          if (prefersReducedMotion()) {
            stopHeroReplay(true);
          }
        };
        if (typeof _heroReducedMotionMql.addEventListener === 'function') {
          _heroReducedMotionMql.addEventListener('change', onMotionChange);
        } else if (typeof _heroReducedMotionMql.addListener === 'function') {
          _heroReducedMotionMql.addListener(onMotionChange);
        }
      }
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) {
          stopHeroReplay(true);
        } else {
          initHeroPlateVideos(document);
        }
      });
    } catch (e) {
      // Ignore listener setup errors in legacy environments
    }
  }

  function initHeroPlateVideos(root) {
    bindHeroReducedMotionListener();
    const scope = root && typeof root.querySelectorAll === 'function' ? root : document;
    const videos = scope.querySelectorAll('video.hero-plate-video, video.hero-monolith-video');
    if (!videos || !videos.length) return;
    const reduced = prefersReducedMotion();

    videos.forEach(function (video) {
      const rateAttr = parseFloat(video.getAttribute('data-playback-rate') || '');
      const rate = Number.isFinite(rateAttr) && rateAttr > 0 ? rateAttr : HERO_PLATE_PLAYBACK_RATE;
      const inHiddenPanel = Boolean(video.closest('.tab-panel[hidden], [hidden]'));

      video.muted = true;
      video.defaultMuted = true;
      video.loop = true;
      video.playsInline = true;
      video.setAttribute('playsinline', '');
      video.setAttribute('webkit-playsinline', '');

      const applyRate = function () {
        try {
          video.defaultPlaybackRate = rate;
          if (Math.abs(video.playbackRate - rate) > 0.005) {
            video.playbackRate = rate;
          }
        } catch (e) {
          // Ignore playbackRate errors before metadata load
        }
      };

      const markPlayingIfReady = function () {
        if (prefersReducedMotion() || video.dataset.heroVidFailed === '1' || video.error) {
          video.classList.remove('is-playing');
          return;
        }
        applyRate();
        if (!video.paused && video.readyState >= 2 && video.videoWidth > 0) {
          video.classList.add('is-playing');
        }
      };

      if (video.dataset.heroVidBound !== '1') {
        video.dataset.heroVidBound = '1';
        video.addEventListener('loadedmetadata', applyRate);
        video.addEventListener('loadeddata', markPlayingIfReady);
        video.addEventListener('play', applyRate);
        video.addEventListener('playing', markPlayingIfReady);
        video.addEventListener('timeupdate', function () {
          if (!video.classList.contains('is-playing')) {
            markPlayingIfReady();
          }
        });
        video.addEventListener('error', function () {
          video.dataset.heroVidFailed = '1';
          video.classList.remove('is-playing');
        });
      }

      if (reduced || inHiddenPanel) {
        try { video.pause(); } catch (e) {}
        if (reduced) {
          video.classList.remove('is-playing');
        }
        return;
      }

      if (video.dataset.heroVidFailed === '1' || video.error) {
        video.classList.remove('is-playing');
        return;
      }

      if (video.preload === 'none') {
        video.preload = 'metadata';
      }
      applyRate();

      if (!video.paused && video.readyState >= 2 && video.videoWidth > 0) {
        video.classList.add('is-playing');
        return;
      }

      try {
        const playPromise = video.play();
        if (playPromise && typeof playPromise.then === 'function') {
          playPromise.then(function () {
            markPlayingIfReady();
          }).catch(function () {
            video.classList.remove('is-playing');
          });
        } else {
          markPlayingIfReady();
        }
      } catch (e) {
        video.classList.remove('is-playing');
      }
    });
  }

  function renderHeroPlateHtml(plate, extraCls) {
    if (!plate || !plate.src) return '';
    const cls = extraCls ? ('dossier-plate-frame ' + extraCls) : 'dossier-plate-frame';
    return '<div class="' + cls + '">' + renderAnimatedPlateMedia(plate.src, plate.alt || '') + '</div>';
  }

  function renderSplitOpener(opts) {
    const facts = opts.facts || [];
    const factsHtml = facts.length
      ? '<div class="focus-facts-3">' +
          facts.slice(0, 3).map(function (f) {
            return (
              '<div class="focus-fact">' +
                '<div class="focus-fact-lbl">' + escHtml(f.label) + '</div>' +
                '<div class="focus-fact-val ' + escHtml(f.cls || '') + '">' + escHtml(f.val) + '</div>' +
                (f.sub ? '<div class="focus-fact-sub">' + escHtml(f.sub) + '</div>' : '') +
              '</div>'
            );
          }).join('') +
        '</div>'
      : '';
    const chartHtml = opts.chartKind ? renderCompactChartSafe(opts.chartKind) : (opts.rightHtml || '');
    const htrHtml = opts.htrId ? renderHowToReadDrawer(opts.htrId, opts.htrTake, opts.htrBody) : '';
    const plateHtml = opts.plate ? renderHeroPlateHtml(opts.plate, 'deepdive-plate-frame') : '';
    return (
      plateHtml +
      '<div class="split-opener" id="' + escHtml(opts.id || '') + '">' +
        '<div class="split-opener-left">' +
          (opts.kicker ? '<div class="sec-kicker">' + escHtml(opts.kicker) + '</div>' : '') +
          '<div class="split-opener-title-row">' +
            '<h1 class="split-opener-title">' + escHtml(opts.title || '') + '</h1>' +
            (opts.badgeHtml || '') +
          '</div>' +
          (opts.intro ? '<p class="split-opener-intro">' + escHtml(opts.intro) + '</p>' : '') +
          factsHtml +
          (opts.actionsHtml ? '<div class="split-opener-actions">' + opts.actionsHtml + '</div>' : '') +
        '</div>' +
        '<div class="split-opener-right">' +
          chartHtml +
          htrHtml +
        '</div>' +
      '</div>'
    );
  }

  function renderProgDrawer(opts) {
    const id = opts.id;
    const isOpen = Boolean(STATE.openDrawers[id]);
    return (
      '<div class="prog-drawer" id="' + escHtml(opts.wrapperId || ('drawer-' + id)) + '">' +
        '<button type="button" class="prog-drawer-btn" data-prog-drawer="' + escHtml(id) + '" aria-expanded="' + (isOpen ? 'true' : 'false') + '" aria-controls="prog-body-' + escHtml(id) + '">' +
          '<div class="prog-drawer-left">' +
            (opts.kicker ? '<div class="prog-drawer-kicker">' + escHtml(opts.kicker) + '</div>' : '') +
            '<div class="prog-drawer-title">' + escHtml(opts.title) + '</div>' +
          '</div>' +
          '<div class="prog-drawer-right">' +
            (opts.meta ? '<span class="prog-drawer-meta">' + escHtml(opts.meta) + '</span>' : '') +
            '<span class="prog-drawer-cue">' + escHtml(isOpen ? t('w7.drawerCollapse') : t('w7.drawerExpand')) + '</span>' +
          '</div>' +
        '</button>' +
        '<div class="prog-drawer-body" id="prog-body-' + escHtml(id) + '"' + (isOpen ? '' : ' hidden') + '>' +
          (opts.bodyHtml || '') +
        '</div>' +
      '</div>'
    );
  }

  function getActiveTopChapter() {
    if (STATE.realMarketsOpen) return 'defi';
    if (STATE.activeDeepDive) {
      if (
        STATE.activeDeepDive === '#network/wallets-builders' ||
        STATE.activeDeepDive === '#network/gasless-ux' ||
        STATE.activeDeepDive === '#ecosystem/iota-names'
      ) {
        return 'exchanges';
      }
      return 'defi';
    }
    if (STATE.activeTab === 'whales') return 'exchanges';
    return STATE.activeTab || 'overview';
  }

  function renderSubpageNavBar() {
    const bar = document.getElementById('subpage-nav-bar');
    if (!bar || !STATE.data) return;

    const showRm = STATE.realMarketsOpen;
    const ddRoute = !showRm ? STATE.activeDeepDive : null;
    const chapter = getActiveTopChapter();

    // 1. Project Dossier Breadcrumb Bar
    if (!showRm && !ddRoute && STATE.activeTab === 'realworld' && STATE.selectedEntityId) {
      const entRec = findEntityRecord(STATE.selectedEntityId);
      const entObj = entRec && entRec.entity ? entRec.entity : entRec;
      const dirObj = (STATE.data.entity_directory || {})[STATE.selectedEntityId];
      const entName = (entObj && entObj.name) || (dirObj && dirObj.name) || STATE.selectedEntityId;
      bar.hidden = false;
      bar.innerHTML =
        '<div class="container subpage-nav-inner">' +
          '<nav class="breadcrumb-trail" aria-label="Breadcrumb">' +
            '<button type="button" class="bc-link" data-sub-tab="overview">' + escHtml(t('w7.bcHome')) + '</button>' +
            '<span class="bc-sep">›</span>' +
            '<button type="button" class="bc-link" data-sub-back="realworld">' + escHtml(t('w7.bcRealWorld')) + '</button>' +
            '<span class="bc-sep">›</span>' +
            '<span class="bc-current">' + escHtml(entName) + '</span>' +
          '</nav>' +
          '<div class="subpage-links">' +
            '<button type="button" class="subpage-link" data-sub-back="realworld">' + escHtml(t('w7.backToRw')) + '</button>' +
          '</div>' +
        '</div>';
      return;
    }

    // 2. Wallet Dossier Breadcrumb Bar
    if (!showRm && !ddRoute && STATE.activeTab === 'whales' && STATE.selectedWalletId) {
      const w = findWalletRecord(STATE.selectedWalletId);
      const wName = w ? w.label : STATE.selectedWalletId;
      bar.hidden = false;
      bar.innerHTML =
        '<div class="container subpage-nav-inner">' +
          '<nav class="breadcrumb-trail" aria-label="Breadcrumb">' +
            '<button type="button" class="bc-link" data-sub-tab="overview">' + escHtml(t('w7.bcHome')) + '</button>' +
            '<span class="bc-sep">›</span>' +
            '<button type="button" class="bc-link" data-sub-tab="exchanges">' + escHtml(t('w7.bcExchanges')) + '</button>' +
            '<span class="bc-sep">›</span>' +
            '<button type="button" class="bc-link" data-sub-back="whales">' + escHtml(t('w7.subExWhales')) + '</button>' +
            '<span class="bc-sep">›</span>' +
            '<span class="bc-current">' + escHtml(wName) + '</span>' +
          '</nav>' +
          '<div class="subpage-links">' +
            '<button type="button" class="subpage-link" data-sub-back="whales">' + escHtml(t('w7.backToWhales')) + '</button>' +
          '</div>' +
        '</div>';
      return;
    }

    // 3. Validator Dossier Breadcrumb Bar
    if (!showRm && !ddRoute && STATE.activeTab === 'monetary' && STATE.selectedValidatorAddr) {
      const v = findValidatorRecord(STATE.selectedValidatorAddr);
      const vName = v ? v.name : shortAddr(STATE.selectedValidatorAddr);
      bar.hidden = false;
      bar.innerHTML =
        '<div class="container subpage-nav-inner">' +
          '<nav class="breadcrumb-trail" aria-label="Breadcrumb">' +
            '<button type="button" class="bc-link" data-sub-tab="overview">' + escHtml(t('w7.bcHome')) + '</button>' +
            '<span class="bc-sep">›</span>' +
            '<button type="button" class="bc-link" data-sub-back="monetary">' + escHtml(t('w7.bcMonetary')) + '</button>' +
            '<span class="bc-sep">›</span>' +
            '<span class="bc-current">' + escHtml(vName) + '</span>' +
          '</nav>' +
          '<div class="subpage-links">' +
            '<button type="button" class="subpage-link" data-sub-back="monetary">' + escHtml(t('w7.backToMon')) + '</button>' +
          '</div>' +
        '</div>';
      return;
    }

    // 4. DeFi & Markets Multi-Subpage Bar (6 views)
    if (chapter === 'defi') {
      const items = [
        { key: 'defi', label: t('w7.subDefiOverview'), tab: 'defi', active: !showRm && !ddRoute && STATE.activeTab === 'defi' },
        { key: 'lst', label: t('w7.subDefiLst'), route: '#defi/lst-staking', active: ddRoute === '#defi/lst-staking' },
        { key: 'rm', label: t('w7.subDefiRm'), route: '#real-markets', active: showRm },
        { key: 'pools', label: t('w7.subDefiPools'), route: '#defi/pools-finance', active: ddRoute === '#defi/pools-finance' },
        { key: 'vusd', label: t('w7.subDefiVusd'), route: '#defi/vusd-peg', active: ddRoute === '#defi/vusd-peg' },
        { key: 'usdt0', label: t('w7.subDefiUsdt0'), route: '#bridge/usdt0', active: ddRoute === '#bridge/usdt0' }
      ];
      const curItem = items.find(function (it) { return it.active; }) || items[0];
      bar.hidden = false;
      bar.innerHTML =
        '<div class="container subpage-nav-inner">' +
          '<nav class="breadcrumb-trail" aria-label="Breadcrumb">' +
            '<button type="button" class="bc-link" data-sub-tab="overview">' + escHtml(t('w7.bcHome')) + '</button>' +
            '<span class="bc-sep">›</span>' +
            '<button type="button" class="bc-link" data-sub-tab="defi">' + escHtml(t('w7.bcDefi')) + '</button>' +
            (curItem.key !== 'defi' ? '<span class="bc-sep">›</span><span class="bc-current">' + escHtml(curItem.label) + '</span>' : '') +
          '</nav>' +
          '<div class="subpage-links" role="navigation" aria-label="DeFi &amp; Markets subpages">' +
            items.map(function (it) {
              const attr = it.route ? ('data-sub-route="' + escHtml(it.route) + '"') : ('data-sub-tab="' + escHtml(it.tab) + '"');
              return '<button type="button" class="subpage-link ' + (it.active ? 'active' : '') + '" ' + attr + '>' + escHtml(it.label) + '</button>';
            }).join('') +
          '</div>' +
        '</div>';
      return;
    }

    // 5. Exchanges & Net Multi-Subpage Bar (5 views)
    if (chapter === 'exchanges') {
      const items = [
        { key: 'exchanges', label: t('w7.subExFlows'), tab: 'exchanges', active: !showRm && !ddRoute && STATE.activeTab === 'exchanges' },
        { key: 'whales', label: t('w7.subExWhales'), tab: 'whales', active: !showRm && !ddRoute && STATE.activeTab === 'whales' },
        { key: 'wallets', label: t('w7.subExWallets'), route: '#network/wallets-builders', active: ddRoute === '#network/wallets-builders' },
        { key: 'gasless', label: t('w7.subExGasless'), route: '#network/gasless-ux', active: ddRoute === '#network/gasless-ux' },
        { key: 'names', label: t('w7.subExNames'), route: '#ecosystem/iota-names', active: ddRoute === '#ecosystem/iota-names' }
      ];
      const curItem = items.find(function (it) { return it.active; }) || items[0];
      bar.hidden = false;
      bar.innerHTML =
        '<div class="container subpage-nav-inner">' +
          '<nav class="breadcrumb-trail" aria-label="Breadcrumb">' +
            '<button type="button" class="bc-link" data-sub-tab="overview">' + escHtml(t('w7.bcHome')) + '</button>' +
            '<span class="bc-sep">›</span>' +
            '<button type="button" class="bc-link" data-sub-tab="exchanges">' + escHtml(t('w7.bcExchanges')) + '</button>' +
            (curItem.key !== 'exchanges' ? '<span class="bc-sep">›</span><span class="bc-current">' + escHtml(curItem.label) + '</span>' : '') +
          '</nav>' +
          '<div class="subpage-links" role="navigation" aria-label="Exchanges &amp; Net subpages">' +
            items.map(function (it) {
              const attr = it.route ? ('data-sub-route="' + escHtml(it.route) + '"') : ('data-sub-tab="' + escHtml(it.tab) + '"');
              return '<button type="button" class="subpage-link ' + (it.active ? 'active' : '') + '" ' + attr + '>' + escHtml(it.label) + '</button>';
            }).join('') +
          '</div>' +
        '</div>';
      return;
    }

    bar.hidden = true;
    bar.innerHTML = '';
  }

  /* ------------------------------------------------------------------------
     Header Telemetry & Static Labels
     ------------------------------------------------------------------------ */
  function applyI18n() {
    document.documentElement.lang = STATE.lang;
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      el.textContent = t(el.getAttribute('data-i18n'));
    });

    const qInp = document.getElementById('quick-search-input');
    if (qInp) qInp.setAttribute('placeholder', t('search.placeholder'));

    const qFoot = document.querySelector('#quick-search-modal .qsearch-foot');
    if (qFoot) {
      const isTouchOrMob = window.innerWidth <= 640 || (
        window.innerWidth <= 900 &&
        window.matchMedia &&
        window.matchMedia('(hover: none) and (pointer: coarse)').matches
      );
      let mobHint = qFoot.querySelector('.qsearch-hint-mob');
      if (isTouchOrMob) {
        if (!mobHint) {
          mobHint = document.createElement('span');
          mobHint.className = 'qsearch-hint-mob';
          qFoot.insertBefore(mobHint, qFoot.firstChild);
        }
        mobHint.textContent = t('mobile.tapSearch');
        mobHint.hidden = false;
      } else if (mobHint) {
        mobHint.hidden = true;
      }
    }
  }

  function renderHeader() {
    const nm = STATE.data.network_and_monetary;
    const sd = STATE.data.staking_and_decentralization;
    const md = STATE.data.market_and_derivatives;
    const epCount = getCompleteEpochHistory().length || 595;

    const elEpoch = document.getElementById('tele-epoch');
    const elVals = document.getElementById('tele-validators');
    const elNak = document.getElementById('tele-nakamoto');
    const elPrice = document.getElementById('tele-price');
    const elTs = document.getElementById('tele-timestamp');
    const elFoot = document.getElementById('footer-sources');

    if (elEpoch) elEpoch.textContent = String(nm.current_epoch.epoch_id);
    if (elVals) elVals.textContent = String(nm.current_epoch.active_validator_count);
    if (elNak) elNak.textContent = String(sd.nakamoto_voting_power);
    if (elPrice) elPrice.textContent = '$' + Number(md.spot_reference_price_usd).toFixed(4);
    if (elTs) elTs.textContent = fmtUtcStamp(STATE.data.meta.generated_at_utc);
    if (elFoot) elFoot.textContent = t('footer.sources', { epCount: epCount });

    const valBtn = document.getElementById('telemetry-validators');
    if (valBtn) {
      valBtn.setAttribute('title', t('rail.validatorsTitle'));
    }

    const nakEl = document.getElementById('telemetry-nakamoto');
    if (nakEl) {
      const nakTip = getNakamotoTooltipData();
      nakEl.setAttribute('data-tip-title', nakTip.title);
      nakEl.setAttribute('data-tip-rows', JSON.stringify(nakTip.rows));
      nakEl.setAttribute('data-tip-note', nakTip.note);
    }

    applyI18n();

    document.querySelectorAll('#lang-toggle .seg-btn').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-lang') === STATE.lang);
    });

    renderSalusAlertBell();
    renderSubpageNavBar();
    syncMobileHeaderHeight();
  }

  /* ------------------------------------------------------------------------
     TAB 1: OVERVIEW — 5-KPI STRIP, UNIFORM BURN ACROSS ALL 5 BUCKETS,
            FRAMEWORK BREAKDOWN IN TOOLTIP, DAILY/CUMULATIVE & 4 JUMP CARDS
     ------------------------------------------------------------------------ */
  function buildBucketTooltipData(bucketKey, winKey, winLabel, st) {
    const obbAll = STATE.data.sentio_historical.overview_bucket_breakdown || {};
    const obb = obbAll[winKey] || obbAll['90d'] || {};
    const totalTx = st.total_tx || 1;
    const b = obb[bucketKey] || {};
    const entities = b.entities || [];
    const burnWord = STATE.lang === 'de' ? 'verbrannt' : 'burned';

    function fmtRowBurn(g) {
      return '🔥 ' + fmtBurnIota(g || 0) + ' ' + burnWord;
    }

    if (bucketKey === 'consensus_noise') {
      const txVal = b.bucket_tx != null ? b.bucket_tx : st.consensus_noise_tx;
      const pct = (txVal / totalTx) * 100;
      return {
        title: t('overview.bucketNoiseTitle', { winLabel: winLabel }),
        rows: [
          [t('overview.bucketTotal'), fmtCompactCount(txVal) + ' TX (' + fmtDec(pct, 1) + '%) · ' + t('overview.burnBadgeZero'), '#000000'],
          ['---', '', ''],
          ['ConsensusCommitPrologue & Randomness', fmtInt(txVal) + ' TX · 🔥 0 IOTA ' + burnWord, '#737373']
        ],
        note: t('overview.bucketNoiseNote')
      };
    }

    if (bucketKey === 'hft_fee_paying') {
      const txVal = b.bucket_tx != null ? b.bucket_tx : st.hft_fee_paying_tx;
      const gasVal = b.gas_burned_iota != null ? b.gas_burned_iota : st.hft_gas_burned_iota;
      const pct = (txVal / totalTx) * 100;
      const rows = [
        [t('overview.bucketTotal'), fmtCompactCount(txVal) + ' TX (' + fmtDec(pct, 1) + '%) · ' + fmtRowBurn(gasVal), '#000000'],
        ['---', '', '']
      ];
      entities.slice(0, 6).forEach(function (e) {
        rows.push([e.name, fmtCompactCount(e.tx) + ' TX (' + fmtDec(e.share_pct, 1) + '%) · ' + fmtRowBurn(e.gas_burned_iota), '#B45309']);
      });
      return {
        title: t('overview.bucketHftTitle', { winLabel: winLabel }),
        rows: rows,
        note: b.note || ''
      };
    }

    if (bucketKey === 'iota_frameworks') {
      const txVal = b.bucket_tx != null ? b.bucket_tx : st.iota_frameworks_tx;
      const gasVal = b.gas_burned_iota != null ? b.gas_burned_iota : st.iota_frameworks_gas_iota;
      const pct = (txVal / totalTx) * 100;
      const pctStr = txVal > 0 && pct < 0.01 ? '<0.01%' : fmtDec(pct, 2) + '%';
      const rows = [
        [t('overview.bucketTotal'), fmtInt(txVal) + ' TX (' + pctStr + ') · ' + fmtRowBurn(gasVal), '#000000']
      ];
      if (b.attributed_to_projects_tx) {
        rows.push([
          t('overview.bucketAttrToProj'),
          fmtInt(b.attributed_to_projects_tx) + ' TX · ' + fmtRowBurn(b.attributed_to_projects_gas_iota),
          '#15803D'
        ]);
      }
      if (entities.length) {
        rows.push(['---', '', '']);
        entities.slice(0, 5).forEach(function (e) {
          rows.push([e.name + ' (Full Rail)', fmtInt(e.tx) + ' TX · ' + fmtRowBurn(e.gas_burned_iota), '#1E40AF']);
        });
      }
      return {
        title: t('overview.bucketFwTitle', { winLabel: winLabel }),
        rows: rows,
        note: b.note || ''
      };
    }

    if (bucketKey === 'real_world_projects') {
      const txVal = b.bucket_tx != null ? b.bucket_tx : st.real_world_projects_tx;
      const gasVal = b.gas_burned_iota != null ? b.gas_burned_iota : st.real_world_projects_gas_iota;
      const pct = (txVal / totalTx) * 100;
      const pctStr = txVal > 0 && pct < 0.01 ? '<0.01%' : fmtDec(pct, 2) + '%';
      const rows = [
        [t('overview.bucketTotal'), fmtInt(txVal) + ' TX (' + pctStr + ') · ' + fmtRowBurn(gasVal), '#000000'],
        ['---', '', '']
      ];
      entities.slice(0, 8).forEach(function (e) {
        const shareStr = e.share_pct > 0 && e.share_pct < 0.01 ? '<0.01%' : fmtDec(e.share_pct, 2) + '%';
        rows.push([e.name, fmtInt(e.tx) + ' TX (' + shareStr + ') · ' + fmtRowBurn(e.gas_burned_iota), '#15803D']);
      });
      return {
        title: t('overview.bucketRwpTitle', { winLabel: winLabel }),
        rows: rows,
        note: b.note || ''
      };
    }

    // defi_bridge_native
    const txVal = b.bucket_tx != null ? b.bucket_tx : st.defi_bridge_native_tx;
    const gasVal = b.gas_burned_iota != null ? b.gas_burned_iota : st.defi_bridge_native_gas_iota;
    const pct = (txVal / totalTx) * 100;
    const rows = [
      [t('overview.bucketTotal'), fmtInt(txVal) + ' TX (' + fmtDec(pct, 2) + '%) · ' + fmtRowBurn(gasVal), '#000000'],
      ['---', '', '']
    ];
    const covW = STATE.data.sentio_historical.coverage_summary &&
      STATE.data.sentio_historical.coverage_summary.windows &&
      STATE.data.sentio_historical.coverage_summary.windows[winKey];
    if (covW && covW.native_core_only_tx != null) {
      rows.push([
        STATE.lang === 'de' ? 'Verifizierte DeFi, Bridges & NFTs' : 'Verified DeFi, Bridges & NFTs',
        fmtInt(covW.tracked_defi_bridge_tx || 0) + ' TX · ' + fmtRowBurn(covW.tracked_defi_bridge_gas_iota),
        '#0F766E'
      ]);
      rows.push([
        STATE.lang === 'de' ? 'Native L1-Core (Transfers & Staking)' : 'Native L1 Core (Transfers & Staking)',
        fmtInt(covW.native_core_only_tx || 0) + ' TX · ' + fmtRowBurn(covW.native_core_only_gas_iota),
        '#1E40AF'
      ]);
      rows.push([
        STATE.lang === 'de' ? 'Unzugeordnete 3P-Move-Verträge' : 'Unattributed 3rd-Party Move Apps',
        fmtInt(covW.unattributed_move_apps_tx || 0) + ' TX · ' + fmtRowBurn(covW.unattributed_move_apps_gas_iota),
        '#737373'
      ]);
      rows.push(['---', '', '']);
    }
    entities.slice(0, 7).forEach(function (e) {
      const shareStr = e.share_pct > 0 && e.share_pct < 0.01 ? '<0.01%' : fmtDec(e.share_pct, 2) + '%';
      rows.push([e.name, fmtInt(e.tx) + ' TX (' + shareStr + ') · ' + fmtRowBurn(e.gas_burned_iota), e.is_residual ? '#737373' : '#0F766E']);
    });
    return {
      title: t('overview.bucketDefiTitle', { winLabel: winLabel }),
      rows: rows,
      note: b.note || ''
    };
  }

  /* Reusable Sustainable DAU KPI Cards, Peak-Driver Callout & Controls Bar
     Shared across Overview (#overview-network-pulse) and #network/wallets-builders */
  function buildOrganicDauCardsHtml(as) {
    const so = (as && as.summary_organic) || {};
    const dau7 = so.dau_7d_avg != null ? Math.round(Number(so.dau_7d_avg)) : 0;
    const prior30 = so.dau_prior_30d_avg != null ? Math.round(Number(so.dau_prior_30d_avg)) : 0;
    const dau30 = so.dau_30d_avg != null ? Math.round(Number(so.dau_30d_avg)) : 0;
    const trendVal = Number(so.dau_trend_pct || 0);
    const trendStr = (trendVal > 0 ? '+' : '') + fmtDec(trendVal, 1);
    const retPct = so.returning_share_30d_pct != null ? Number(so.returning_share_30d_pct) : 0;
    const mau30 = so.mau_organic_30d != null ? Number(so.mau_organic_30d) : Number((as && as.active_30d_excl_turingcerts) || 0);
    const mau90 = so.mau_organic_90d != null ? Number(so.mau_organic_90d) : 0;
    const mau180 = so.mau_organic_180d != null ? Number(so.mau_organic_180d) : 0;
    const tc30 = so.turingcerts_30d_recipients != null ? Number(so.turingcerts_30d_recipients) : Number((as && as.new_30d_turingcerts_only) || 0);

    return (
      '<div class="scorecard-grid-4" id="dau-organic-kpis">' +
        '<div class="score-card accent-cobalt">' +
          '<div class="score-kicker">' + escHtml(t('wave4Addons.dauCard1Lbl')) + '</div>' +
          '<div class="score-val c-cobalt">' + fmtInt(dau7) + '<span class="score-unit">/d</span></div>' +
          '<div class="score-sub">' + escHtml(t('wave4Addons.dauCard1Sub', { trend: trendStr, prior: fmtInt(prior30) })) + '</div>' +
        '</div>' +
        '<div class="score-card accent-emerald">' +
          '<div class="score-kicker">' + escHtml(t('wave4Addons.dauCard2Lbl')) + '</div>' +
          '<div class="score-val c-emerald">' + fmtDec(retPct, 1) + '%</div>' +
          '<div class="score-sub">' + escHtml(t('wave4Addons.dauCard2Sub', { d30: fmtInt(dau30) })) + '</div>' +
        '</div>' +
        '<div class="score-card accent-teal">' +
          '<div class="score-kicker">' + escHtml(mau180 > 0 ? t('wave4Addons.dauCard3LblDyn') : t('wave4Addons.dauCard3Lbl')) + '</div>' +
          '<div class="score-val">' + fmtInt(mau30) + '<span class="score-unit">/ ' + fmtInt(mau180 > 0 ? mau180 : mau90) + '</span></div>' +
          '<div class="score-sub">' + escHtml(mau180 > 0 ? t('wave4Addons.dauCard3Sub180', { m90: fmtInt(mau90), m180: fmtInt(mau180) }) : t('wave4Addons.dauCard3Sub', { m90: fmtInt(mau90) })) + '</div>' +
        '</div>' +
        '<div class="score-card accent-ochre">' +
          '<div class="score-kicker">' + escHtml(t('wave4Addons.dauCard4Lbl')) + infoBtnHtml('turingcerts_wallets') + '</div>' +
          '<div class="score-val c-sec">' + fmtInt(tc30) + '</div>' +
          '<div class="score-sub">' + escHtml(t('wave4Addons.dauCard4Sub')) + '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function buildOrganicPeakCalloutHtml(as) {
    const pk = as && as.organic_peak_event;
    if (!pk || !pk.d) return '';
    return (
      '<div class="peak-driver-callout" id="dau-peak-driver-callout">' +
        '<strong>' + escHtml(t('wave4Addons.dauPeakTag')) + '</strong>' +
        '<span>' + escHtml(t('wave4Addons.dauPeakBody', {
          date: pk.d,
          dau: fmtInt(pk.dau_organic),
          share: fmtDec(pk.share_of_day_pct, 1),
          driver: pk.top_driver_name || 'Stardust Timelock Unlocks',
          wallets: fmtInt(pk.top_driver_wallets),
          txs: fmtInt(pk.top_driver_txs)
        })) + '</span>' +
      '</div>'
    );
  }

  function buildDauControlsBarHtml() {
    const scope = STATE.dauScope || 'organic';
    const cad = STATE.dauCadence || 'daily';
    const winD = Number(STATE.dauWinDays || 90);
    const winW = Number(STATE.dauWinWeeks || 26);
    return (
      '<div class="dau-controls-bar" id="dau-controls-bar">' +
        '<div class="dau-controls-group">' +
          '<div class="seg-toggle seg-toggle-sm" role="group" aria-label="DAU scope" id="dau-scope-toggle">' +
            '<button type="button" class="seg-btn ' + (scope === 'organic' ? 'active' : '') + '" data-dau-scope="organic">' + escHtml(t('wave4Addons.dauScopeOrganic')) + '</button>' +
            '<button type="button" class="seg-btn ' + (scope === 'all_non_hft' ? 'active' : '') + '" data-dau-scope="all_non_hft">' + escHtml(t('wave4Addons.dauScopeAll')) + '</button>' +
          '</div>' +
          '<div class="seg-toggle seg-toggle-sm" role="group" aria-label="DAU cadence" id="dau-cadence-toggle">' +
            '<button type="button" class="seg-btn ' + (cad === 'daily' ? 'active' : '') + '" data-dau-cadence="daily">' + escHtml(t('wave4Addons.dauCadDaily')) + '</button>' +
            '<button type="button" class="seg-btn ' + (cad === 'weekly' ? 'active' : '') + '" data-dau-cadence="weekly">' + escHtml(t('wave4Addons.dauCadWeekly')) + '</button>' +
          '</div>' +
        '</div>' +
        (cad === 'daily'
          ? '<div class="dau-controls-group">' +
              '<div class="seg-toggle seg-toggle-sm" role="group" aria-label="DAU window" id="dau-win-toggle">' +
                '<button type="button" class="seg-btn ' + (winD === 30 ? 'active' : '') + '" data-dau-win="30">' + escHtml(fmtWinBadgeLocalized('30d')) + '</button>' +
                '<button type="button" class="seg-btn ' + (winD === 90 ? 'active' : '') + '" data-dau-win="90">' + escHtml(fmtWinBadgeLocalized('90d')) + '</button>' +
                '<button type="button" class="seg-btn ' + (winD === 180 ? 'active' : '') + '" data-dau-win="180">' + escHtml(fmtWinBadgeLocalized('180d')) + '</button>' +
              '</div>' +
            '</div>'
          : '<div class="dau-controls-group">' +
              '<div class="seg-toggle seg-toggle-sm" role="group" aria-label="WAU window" id="dau-weeks-toggle">' +
                '<button type="button" class="seg-btn ' + (winW === 13 ? 'active' : '') + '" data-dau-weeks="13">13W</button>' +
                '<button type="button" class="seg-btn ' + (winW === 26 ? 'active' : '') + '" data-dau-weeks="26">26W</button>' +
              '</div>' +
            '</div>') +
      '</div>'
    );
  }

  function getDauChartTitle() {
    const scope = STATE.dauScope || 'organic';
    const cad = STATE.dauCadence || 'daily';
    const winD = Number(STATE.dauWinDays || 90);
    const winW = Number(STATE.dauWinWeeks || 26);
    if (cad === 'weekly') {
      return t(scope === 'all_non_hft' ? 'wave4Addons.dauChartTitleWeeklyAllDyn' : 'wave4Addons.dauChartTitleWeeklyOrganicDyn', { weeks: winW });
    }
    return t(scope === 'all_non_hft' ? 'wave4Addons.dauChartTitleDailyAll' : 'wave4Addons.dauChartTitleDailyOrganic', { days: winD });
  }

  function renderOverview() {
    const panel = document.getElementById('panel-overview');
    const nm = STATE.data.network_and_monetary;
    const def = nm.deflation_reality_check;
    const sup = nm.supply;
    const sf = nm.storage_fund;
    const epochs7 = nm.completed_epochs_7d || [];
    const firstE = epochs7.length ? epochs7[0].epoch_id : 578;
    const lastE = epochs7.length ? epochs7[epochs7.length - 1].epoch_id : 595;

    const allEpochs = getCompleteEpochHistory();
    const last30Ep = allEpochs.slice(-30);
    const allTimeBurn = allEpochs.length ? allEpochs[allEpochs.length - 1].cumulative_burned_iota : 111834;
    const sfHist = getCompleteStorageFundHistory();

    const stakeSpark = last30Ep.map(function (e) { return Number(e.total_stake_iota || 0); });
    const burnSpark = last30Ep.map(function (e) { return Number(e.gas_burned_iota || 0); });
    const sfSpark = sfHist.map(function (r) { return Number(r.balance_iota || 0); });

    const latestEp = last30Ep.length ? last30Ep[last30Ep.length - 1] : null;
    const latestRawNom = latestEp && latestEp.total_stake_iota > 0
      ? (latestEp.rewards_iota * 365 / latestEp.total_stake_iota) * 100
      : def.nominal_staking_apy_pct;
    const nomScale = latestRawNom > 0 ? def.nominal_staking_apy_pct / latestRawNom : 1;
    const yieldSpark = last30Ep.map(function (e, idx) {
      const rawNom = e.total_stake_iota > 0 ? (e.rewards_iota * 365 / e.total_stake_iota) * 100 : def.nominal_staking_apy_pct;
      const nom = rawNom * nomScale;
      const estSupply = sup.total_supply_iota - (last30Ep.length - 1 - idx) * (e.net_issuance_iota || 764632);
      const infl = estSupply > 0 ? (e.net_issuance_iota * 365 / estSupply) * 100 : def.net_annualized_inflation_pct;
      return (((1 + nom / 100) / (1 + infl / 100)) - 1) * 100;
    });

    const cexCust = STATE.data.exchange_custody;
    const cexFlows = STATE.data.sentio_historical.cex_flows;
    const cex14Summary = cexFlows.summary_14d.all_tracked_total;
    const cex14Net = Number(cex14Summary.netflow_iota || 0);
    const cex14Series = getCexDailySeries('all_tracked', '14d');
    const cexNetCls = cex14Net < 0 ? 'c-emerald' : cex14Net > 0 ? 'c-red' : 'c-muted';
    const cexSubKey = cex14Net < 0 ? 'overview.colCexOutSub' : cex14Net > 0 ? 'overview.colCexInSub' : 'overview.colCexFlatSub';

    const avgIssRounded = Math.round(def.avg_epoch_rewards_iota);
    const avgBurnRounded = Math.round(def.avg_epoch_burn_iota);
    const avgNetRounded = avgIssRounded - avgBurnRounded;
    const simpleRealYield = def.nominal_staking_apy_pct - def.net_annualized_inflation_pct;

    const ov = getOverviewWindowData(STATE.overviewWindow);
    const st = ov.stats;
    const obbAll = STATE.data.sentio_historical.overview_bucket_breakdown || {};
    const obb = obbAll[STATE.overviewWindow] || obbAll['90d'] || {};

    const totalTx = st.total_tx || 1;
    const noisePct = (st.consensus_noise_tx / totalTx) * 100;
    const feePct = 100 - noisePct;
    const hftPct = (st.hft_fee_paying_tx / totalTx) * 100;
    const fwPct = (st.iota_frameworks_tx / totalTx) * 100;
    const rwpPct = (st.real_world_projects_tx / totalTx) * 100;
    const defiPct = (st.defi_bridge_native_tx / totalTx) * 100;

    const hftGas = (obb.hft_fee_paying && obb.hft_fee_paying.gas_burned_iota != null) ? obb.hft_fee_paying.gas_burned_iota : st.hft_gas_burned_iota;
    const fwGas = (obb.iota_frameworks && obb.iota_frameworks.gas_burned_iota != null) ? obb.iota_frameworks.gas_burned_iota : st.iota_frameworks_gas_iota;
    const rwpGas = (obb.real_world_projects && obb.real_world_projects.gas_burned_iota != null) ? obb.real_world_projects.gas_burned_iota : st.real_world_projects_gas_iota;
    const defiGas = (obb.defi_bridge_native && obb.defi_bridge_native.gas_burned_iota != null) ? obb.defi_bridge_native.gas_burned_iota : st.defi_bridge_native_gas_iota;

    const fwBarW = Math.max(0.55, fwPct);
    const rwpBarW = st.real_world_projects_tx > 0 ? Math.max(0.65, rwpPct) : 0;
    const defiBarW = Math.max(0.65, defiPct);
    const hftBarW = Math.max(0.6, feePct - fwBarW - rwpBarW - defiBarW);

    const startDay = ov.rows.length ? ov.rows[0].d : st.date_range_utc[0];
    const endDay = ov.rows.length ? ov.rows[ov.rows.length - 1].d : st.date_range_utc[1];
    const isCum = STATE.overviewMode === 'cumulative';

    const tipNoise = buildBucketTooltipData('consensus_noise', STATE.overviewWindow, ov.winLabel, st);
    const tipHft = buildBucketTooltipData('hft_fee_paying', STATE.overviewWindow, ov.winLabel, st);
    const tipFw = buildBucketTooltipData('iota_frameworks', STATE.overviewWindow, ov.winLabel, st);
    const tipRwp = buildBucketTooltipData('real_world_projects', STATE.overviewWindow, ov.winLabel, st);
    const tipDefi = buildBucketTooltipData('defi_bridge_native', STATE.overviewWindow, ov.winLabel, st);

    const hftBtnTip = buildTipAttrs(t('overview.hftRefTipTitle'), [], t('overview.hftRefTipNote'));

    const act180 = STATE.data.sentio_historical.activity_windows['180d'];
    const act30 = STATE.data.sentio_historical.activity_windows['30d'] || st;
    const defi = STATE.data.defi_and_bridges;
    const mkt = STATE.data.market_and_derivatives.aggregates;
    const ww = STATE.data.sentio_historical.whale_watcher || {};
    const gwSum = (STATE.data.genesis_whales && STATE.data.genesis_whales.summary) || {};
    const totalFundedWallets = (ww.holder_cohorts && ww.holder_cohorts.total_funded_wallets_now) || 338749;

    // Live Executive Narrative ("Today on IOTA in 30 Seconds") data
    const rwpAllList = (STATE.data.sentio_historical.entity_attribution && STATE.data.sentio_historical.entity_attribution.real_world_projects) || [];
    const liveRwCount30 = rwpAllList.filter(function (p) { return Number(p.tx_30d || 0) > 0; }).length;
    const jbEntity = rwpAllList.find(function (p) { return p.id === 'jumbo-block'; }) || {};
    const jbAt = jbEntity.anchor_telemetry || {};
    const cs = STATE.data.sentio_historical.coverage_summary || null;
    const cs30 = (cs && cs.windows && cs.windows['30d']) || {};
    const feePct30 = act30.total_tx > 0 ? (1 - (act30.consensus_noise_tx / act30.total_tx)) * 100 : feePct;
    const cutoffStr = (cs && cs.as_of_complete_utc_day) || endDay;

    // L2Beat-style Attribution Coverage Meter HTML
    let coverageMeterHtml = '';
    if (cs && cs.windows) {
      const covWin = STATE.covWindow || '30d';
      const cw = cs.windows[covWin] || cs.windows['30d'];
      const cwAll = cs.windows.all || cw;
      const covWinLbl = winDisplayLabel(covWin);
      const driftBannerHtml = cs.drift_alert
        ? '<div class="cov-drift-banner" id="coverage-drift-banner">' +
            '<span>⚠ ' + escHtml(t('overview.covDriftAlert', { thr: cs.drift_threshold_pct || 5 })) + '</span>' +
            '<button type="button" class="cta-btn cta-btn-sm" data-jump-tab="realworld" data-jump-section="#rw-section-radar">' + escHtml(t('overview.covRadarLink')) + '</button>' +
          '</div>'
        : '';

      const fwDefs = [
        { id: 'iota-audit-trails', name: 'IOTA Audit Trails' },
        { id: 'iota-hierarchies', name: 'IOTA Hierarchies' },
        { id: 'iota-identity', name: 'IOTA Identity' },
        { id: 'iota-notarization', name: 'IOTA Notarization' }
      ];
      const srMap = cw.shared_rail_by_framework || {};
      const srAllMap = cwAll.shared_rail_by_framework || {};
      const srCardsHtml = fwDefs.map(function (fw) {
        const cur = srMap[fw.id] || { total_tx: 0, attributed_tx: 0, unattributed_tx: 0, attributed_pct: null };
        const allF = srAllMap[fw.id] || cur;
        const isQuiet = !cur.total_tx || cur.attributed_pct == null;
        const pct = isQuiet ? Number(allF.attributed_pct || 0) : Number(cur.attributed_pct || 0);
        const pctDisp = pct >= 100 ? '100.0%' : fmtDec(pct, pct >= 99.9 ? 2 : 1) + '%';
        const metaTxt = isQuiet
          ? t('overview.covSrQuietNote', { pct: fmtDec(pct, 1), attr: fmtInt(allF.attributed_tx), tot: fmtInt(allF.total_tx), win: covWinLbl })
          : t('overview.covSrWindowNote', { attr: fmtInt(cur.attributed_tx), tot: fmtInt(cur.total_tx), unattr: fmtInt(cur.unattributed_tx) });
        return (
          '<div class="cov-sr-item">' +
            '<div class="cov-sr-name"><span>' + escHtml(fw.name) + '</span><span class="c-emerald">' + escHtml(pctDisp) + '</span></div>' +
            '<div class="cov-bar-track"><div class="cov-bar-fill is-emerald" style="width:' + Math.min(100, pct).toFixed(2) + '%;"></div></div>' +
            '<div class="cov-sr-meta">' + escHtml(metaTxt) + '</div>' +
          '</div>'
        );
      }).join('');

      coverageMeterHtml =
        '<div class="coverage-meter-card" id="overview-coverage-meter">' +
          '<div class="cov-meter-head">' +
            '<div>' +
              '<div class="sec-kicker" style="margin-bottom:2px;">' + escHtml(t('overview.covKicker')) + '</div>' +
              '<h2 class="cov-meter-title">' + escHtml(t('overview.covTitle')) + infoBtnHtml('attribution_coverage') + '</h2>' +
            '</div>' +
            '<div class="controls-row">' +
              (!cs.drift_alert ? '<span class="tag-badge tag-verified">' + escHtml(t('overview.covNoDrift')) + '</span>' : '') +
              '<div class="seg-toggle seg-toggle-sm" role="group" aria-label="Coverage timeframe" id="cov-win-toggle">' +
                '<button type="button" class="seg-btn ' + (covWin === '30d' ? 'active' : '') + '" data-cov-win="30d">' + escHtml(fmtWinBadgeLocalized('30d')) + '</button>' +
                '<button type="button" class="seg-btn ' + (covWin === '90d' ? 'active' : '') + '" data-cov-win="90d">' + escHtml(fmtWinBadgeLocalized('90d')) + '</button>' +
                '<button type="button" class="seg-btn ' + (covWin === 'all' ? 'active' : '') + '" data-cov-win="all">' + escHtml(fmtWinBadgeLocalized('all')) + '</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
          driftBannerHtml +
          '<div class="cov-grid-3">' +
            '<div class="cov-metric-box is-emerald">' +
              '<div class="cov-metric-top">' +
                '<span class="cov-metric-lbl">' + escHtml(t('overview.covBar1Label')) + ' (' + covWinLbl + ')</span>' +
                '<span class="cov-metric-val c-emerald">' + fmtDec(cw.fee_paying_named_protocol_pct || 0, 2) + '%</span>' +
              '</div>' +
              '<div class="cov-bar-track"><div class="cov-bar-fill is-emerald" style="width:' + Math.min(100, cw.fee_paying_named_protocol_pct || 0).toFixed(2) + '%;"></div></div>' +
              '<div class="cov-metric-sub">' + escHtml(t('overview.covBar1Sub', {
                namedPct: fmtDec(cw.fee_paying_named_protocol_pct || 0, 2),
                explPct: fmtDec(cw.fee_paying_explained_pct || 0, 2),
                gasPct: fmtDec(cw.gas_explained_pct || 0, 2)
              })) + '</div>' +
            '</div>' +
            '<div class="cov-metric-box is-teal">' +
              '<div class="cov-metric-top">' +
                '<span class="cov-metric-lbl">' + escHtml(t('overview.covBar2Label')) + ' (' + covWinLbl + ')</span>' +
                '<span class="cov-metric-val c-teal">' + fmtDec(cw.non_hft_explained_pct || 0, 2) + '%</span>' +
              '</div>' +
              '<div class="cov-bar-track"><div class="cov-bar-fill is-teal" style="width:' + Math.min(100, cw.non_hft_explained_pct || 0).toFixed(2) + '%;"></div></div>' +
              '<div class="cov-metric-sub">' + escHtml(t('overview.covBar2Sub', {
                explTx: fmtInt(cw.non_hft_explained_tx || 0),
                totTx: fmtInt(cw.non_hft_fee_paying_tx || 0)
              })) + '</div>' +
            '</div>' +
            '<div class="cov-metric-box is-cobalt">' +
              '<div class="cov-metric-top">' +
                '<span class="cov-metric-lbl">' + escHtml(t('overview.covBar3Label')) + ' (' + covWinLbl + ')' + infoBtnHtml('shared_rails') + '</span>' +
                '<span class="cov-metric-val c-cobalt">' + fmtDec(cw.shared_rail_attributed_pct || 0, 2) + '%</span>' +
              '</div>' +
              '<div class="cov-bar-track"><div class="cov-bar-fill is-cobalt" style="width:' + Math.min(100, cw.shared_rail_attributed_pct || 0).toFixed(2) + '%;"></div></div>' +
              '<div class="cov-metric-sub">' + escHtml(t('overview.covBar3Sub', {
                attrTx: fmtInt(cw.shared_rail_attributed_to_projects_tx || 0),
                totTx: fmtInt(cw.shared_rail_total_tx || 0)
              })) + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="cov-sr-drawer">' +
            '<div class="cov-sr-head">' +
              '<button type="button" class="text-link-btn" id="btn-toggle-cov-sr" aria-expanded="' + (STATE.covSharedExpanded ? 'true' : 'false') + '">' +
                escHtml(STATE.covSharedExpanded ? t('overview.covSrToggleHide') : t('overview.covSrToggleShow')) +
              '</button>' +
              '<button type="button" class="text-link-btn" data-jump-tab="realworld" data-jump-section="#rw-section-radar">' +
                escHtml(t('overview.covRadarLink')) +
              '</button>' +
            '</div>' +
            (STATE.covSharedExpanded ? '<div class="cov-sr-grid-4" id="cov-sr-grid">' + srCardsHtml + '</div>' : '') +
          '</div>' +
        '</div>';
    }

    const gs = STATE.data.gas_sponsorship || {};
    const gs30 = gs.summary_30d || {};
    const rwGaslessPct = gs30.real_world_gasless_pct != null ? Number(gs30.real_world_gasless_pct) : 99.1;
    const lstTvlUsd = defi.direct_rpc_lst_total_usd != null
      ? Number(defi.direct_rpc_lst_total_usd)
      : Math.max(0, Number(defi.adjusted_total_defi_incl_lst_usd || 0) - Number(defi.adjusted_chain_tvl_usd || 0));
    const attrPct30 = cs30.fee_paying_named_protocol_pct != null ? Number(cs30.fee_paying_named_protocol_pct) : 99.75;
    const jbUptimeVal = jbAt.uptime_pct != null ? Number(jbAt.uptime_pct) : 100.0;
    const curEpochId = nm.current_epoch ? nm.current_epoch.epoch_id : lastE;

    const signalVsNoiseDrawerHtml =
      '<div class="section-block compact-gap" style="margin-top:26px;">' +
        '<div class="sec-head">' +
          '<div>' +
            '<div class="sec-kicker">' + escHtml(t('overview.m2Kicker')) + '</div>' +
            '<h3 class="sec-title" style="font-size:21px;">' + escHtml(t('overview.m2Title')) + infoBtnHtml('consensus_noise') + '</h3>' +
          '</div>' +
          '<div class="sec-right controls-row">' +
            '<button type="button" class="toggle-chip tip-trigger ' + (STATE.showHftRef ? 'active' : '') + '" id="btn-hft-ref"' + hftBtnTip + '>' +
              '<span class="chip-dot"></span><span>' + escHtml(t('overview.hftRefShow')) + '</span>' +
            '</button>' +
            '<div class="seg-toggle" role="group" aria-label="Chart display mode" id="overview-mode-toggle">' +
              '<button type="button" class="seg-btn ' + (!isCum ? 'active' : '') + '" data-ov-mode="daily">' + escHtml(t('overview.modeDaily')) + '</button>' +
              '<button type="button" class="seg-btn ' + (isCum ? 'active' : '') + '" data-ov-mode="cumulative">' + escHtml(t('overview.modeCumulative')) + '</button>' +
            '</div>' +
            '<div class="seg-toggle" role="group" aria-label="Activity timeframe" id="overview-win-toggle">' +
              '<button type="button" class="seg-btn ' + (STATE.overviewWindow === '14d' ? 'active' : '') + '" data-win="14d">' + escHtml(fmtWinBadgeLocalized('14d')) + '</button>' +
              '<button type="button" class="seg-btn ' + (STATE.overviewWindow === '30d' ? 'active' : '') + '" data-win="30d">' + escHtml(fmtWinBadgeLocalized('30d')) + '</button>' +
              '<button type="button" class="seg-btn ' + (STATE.overviewWindow === '90d' ? 'active' : '') + '" data-win="90d">' + escHtml(fmtWinBadgeLocalized('90d')) + '</button>' +
              '<button type="button" class="seg-btn ' + (STATE.overviewWindow === '180d' ? 'active' : '') + '" data-win="180d">' + escHtml(fmtWinBadgeLocalized('180d')) + '</button>' +
              '<button type="button" class="seg-btn ' + (STATE.overviewWindow === 'all' ? 'active' : '') + '" data-win="all">' + escHtml(fmtWinBadgeLocalized('all')) + '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="tier1-frame" id="overview-composition-box">' +
          '<div class="tier-bar-head">' +
            '<span>' + escHtml(t('overview.tier1Header', { winLabel: ov.winLabel, days: st.days_covered, total: fmtInt(st.total_tx) })) + '</span>' +
            '<span><strong>' + escHtml(t('overview.tier1Right', { feePct: fmtDec(feePct, 1), noisePct: fmtDec(noisePct, 1) })) + '</strong></span>' +
          '</div>' +
          '<div class="macro-bar" id="overview-macro-bar" role="group" aria-label="Transaction composition proportion">' +
            '<div class="macro-seg seg-noise tip-trigger" tabindex="0" data-bucket="consensus_noise" style="width:' + noisePct.toFixed(2) + '%;"' + buildTipAttrs(tipNoise.title, tipNoise.rows, tipNoise.note) + '></div>' +
            '<div class="macro-seg seg-hft tip-trigger" tabindex="0" data-bucket="hft_fee_paying" style="width:' + hftBarW.toFixed(2) + '%;"' + buildTipAttrs(tipHft.title, tipHft.rows, tipHft.note) + '></div>' +
            '<div class="macro-seg seg-fw tip-trigger" tabindex="0" data-bucket="iota_frameworks" style="width:' + fwBarW.toFixed(2) + '%;"' + buildTipAttrs(tipFw.title, tipFw.rows, tipFw.note) + '></div>' +
            (rwpBarW > 0 ? '<div class="macro-seg seg-rwp tip-trigger" tabindex="0" data-bucket="real_world_projects" style="width:' + rwpBarW.toFixed(2) + '%;"' + buildTipAttrs(tipRwp.title, tipRwp.rows, tipRwp.note) + '></div>' : '') +
            '<div class="macro-seg seg-defi tip-trigger" tabindex="0" data-bucket="defi_bridge_native" style="width:' + defiBarW.toFixed(2) + '%;"' + buildTipAttrs(tipDefi.title, tipDefi.rows, tipDefi.note) + '></div>' +
          '</div>' +
          '<div class="macro-legend-5" id="overview-macro-legend">' +
            '<div class="ml-item tip-trigger" tabindex="0" data-bucket="consensus_noise"' + buildTipAttrs(tipNoise.title, tipNoise.rows, tipNoise.note) + '>' +
              '<div class="ml-label"><span class="ml-swatch seg-noise"></span><span>' + escHtml(t('overview.segNoise')) + '</span></div>' +
              '<div class="ml-val">' + fmtCompactCount(st.consensus_noise_tx) + ' <span class="ml-pct">(' + fmtDec(noisePct, 1) + '%)</span></div>' +
              '<div class="ml-burn is-zero">' + escHtml(t('overview.burnBadgeZero')) + '</div>' +
              '<div class="ml-sub">' + escHtml(t('overview.segNoiseSub')) + '</div>' +
            '</div>' +
            '<div class="ml-item tip-trigger" tabindex="0" data-bucket="hft_fee_paying"' + buildTipAttrs(tipHft.title, tipHft.rows, tipHft.note) + '>' +
              '<div class="ml-label"><span class="ml-swatch seg-hft"></span><span>' + escHtml(t('overview.segHft')) + '</span></div>' +
              '<div class="ml-val c-ochre">' + fmtCompactCount(st.hft_fee_paying_tx) + ' <span class="ml-pct">(' + fmtDec(hftPct, 1) + '%)</span></div>' +
              '<div class="ml-burn">' + escHtml(t('overview.burnBadge', { burn: fmtBurnIota(hftGas) })) + '</div>' +
              '<div class="ml-sub">' + escHtml(t('overview.segHftSub')) + '</div>' +
            '</div>' +
            '<div class="ml-item tip-trigger" tabindex="0" data-bucket="iota_frameworks"' + buildTipAttrs(tipFw.title, tipFw.rows, tipFw.note) + '>' +
              '<div class="ml-label"><span class="ml-swatch seg-fw"></span><span>' + escHtml(t('overview.segFw')) + '</span></div>' +
              '<div class="ml-val c-cobalt">' + fmtInt(st.iota_frameworks_tx) + ' <span class="ml-pct">(' + (st.iota_frameworks_tx > 0 && fwPct < 0.01 ? '&lt;0.01%' : fmtDec(fwPct, 2) + '%') + ')</span></div>' +
              '<div class="ml-burn">' + escHtml(t('overview.burnBadge', { burn: fmtBurnIota(fwGas) })) + '</div>' +
              '<div class="ml-sub">' + escHtml(t('overview.segFwSub')) + '</div>' +
            '</div>' +
            '<div class="ml-item tip-trigger" tabindex="0" data-bucket="real_world_projects"' + buildTipAttrs(tipRwp.title, tipRwp.rows, tipRwp.note) + '>' +
              '<div class="ml-label"><span class="ml-swatch seg-rwp"></span><span>' + escHtml(t('overview.segRwp')) + '</span></div>' +
              '<div class="ml-val c-emerald">' + fmtCompactCount(st.real_world_projects_tx) + ' <span class="ml-pct">(' + (st.real_world_projects_tx > 0 && rwpPct < 0.01 ? '&lt;0.01%' : fmtDec(rwpPct, 2) + '%') + ')</span></div>' +
              '<div class="ml-burn">' + escHtml(t('overview.burnBadge', { burn: fmtBurnIota(rwpGas) })) + '</div>' +
              '<div class="ml-sub">' + escHtml(t('overview.segRwpSub')) + '</div>' +
            '</div>' +
            '<div class="ml-item tip-trigger" tabindex="0" data-bucket="defi_bridge_native"' + buildTipAttrs(tipDefi.title, tipDefi.rows, tipDefi.note) + '>' +
              '<div class="ml-label"><span class="ml-swatch seg-defi"></span><span>' + escHtml(t('overview.segDefi')) + '</span></div>' +
              '<div class="ml-val c-teal">' + fmtCompactCount(st.defi_bridge_native_tx) + ' <span class="ml-pct">(' + fmtDec(defiPct, 2) + '%)</span></div>' +
              '<div class="ml-burn">' + escHtml(t('overview.burnBadge', { burn: fmtBurnIota(defiGas) })) + '</div>' +
              '<div class="ml-sub">' + escHtml(t('overview.segDefiSub')) + '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="tier2-frame" style="margin-top:18px;">' +
          '<div class="tier2-top">' +
            '<div class="mono" style="font-size:11px;letter-spacing:0.05em;color:#525252;">' + escHtml(t(isCum ? 'overview.tier2HeaderCum' : 'overview.tier2HeaderDaily', { start: startDay, end: endDay, days: ov.rows.length })) + '</div>' +
            '<div class="chart-legend">' +
              '<span class="leg-item"><span class="leg-line" style="color:#15803D;"></span>' + escHtml(t('overview.legendRwp')) + '</span>' +
              '<span class="leg-item"><span class="leg-line dashed" style="color:#0F766E;"></span>' + escHtml(t('overview.legendDefi')) + '</span>' +
              '<span class="leg-item"><span class="leg-line" style="color:#1E40AF;"></span>' + escHtml(t('overview.legendFw')) + '</span>' +
              (STATE.showHftRef ? '<span class="leg-item"><span class="leg-line dotted" style="color:#B45309;"></span>' + escHtml(t(isCum ? 'overview.legendHftCum' : 'overview.legendHft')) + '</span>' : '') +
            '</div>' +
          '</div>' +
          window.IOTA_CHARTS.renderSignalVsNoiseChart(ov.rows, {
            showHft: STATE.showHftRef,
            mode: STATE.overviewMode,
            lang: STATE.lang,
            frameworkBreakdown: STATE.data.sentio_historical.daily_framework_breakdown_180d || {}
          }) +
          '<div class="chart-footnote">' +
            '<span>' + escHtml(t('overview.completeDaysNote')) + '</span>' +
            '<span>' + escHtml(t('overview.hftBurnFoot', { winLabel: ov.winLabel, burn: fmtBurnIota(hftGas) })) + '</span>' +
          '</div>' +
        '</div>' +
      '</div>';

    const ecoStackDrawerHtml = (window.IOTA_CHARTS && typeof window.IOTA_CHARTS.renderEcosystemStackDiagram === 'function')
      ? '<div class="section-block compact-gap" id="overview-ecosystem-stack" style="margin-top:26px;">' +
          '<div class="sec-head">' +
            '<div>' +
              '<div class="sec-kicker">' + escHtml(t('overview.stackKicker')) + '</div>' +
              '<h3 class="sec-title" style="font-size:21px;">' + escHtml(t('overview.stackTitle')) + '</h3>' +
            '</div>' +
            '<div class="sec-right"><span>' + escHtml(t('overview.stackHint')) + '</span></div>' +
          '</div>' +
          '<div class="eco-stack-frame">' +
            window.IOTA_CHARTS.renderEcosystemStackDiagram(STATE.data, { lang: STATE.lang }) +
          '</div>' +
        '</div>'
      : '';

    const ovDriftOutsideHtml = (cs && cs.drift_alert)
      ? '<div class="cov-drift-banner" id="coverage-drift-banner" style="margin-bottom:18px;">' +
          '<span>⚠ ' + escHtml(t('overview.covDriftAlert', { thr: cs.drift_threshold_pct || 5 })) + '</span>' +
          '<button type="button" class="cta-btn cta-btn-sm" data-jump-tab="realworld" data-jump-section="#rw-section-radar">' + escHtml(t('overview.covRadarLink')) + '</button>' +
        '</div>'
      : '';

    stopHeroReplay(false);
    const activeHeroLens = ['activity90d', 'realworld', 'monetary', 'defi', 'exchanges'].indexOf(STATE.heroLens) !== -1
      ? STATE.heroLens
      : 'activity90d';
    const grossDefiUsd = Number(defi.adjusted_total_defi_incl_lst_usd || defi.adjusted_chain_tvl_usd || 0);
    const cexNetHeroCls = cex14Net < 0 ? 'c-emerald' : cex14Net > 0 ? 'c-ochre' : 'c-ink';
    const haSum30 = STATE.data.human_activity && STATE.data.human_activity.summary_30d;
    const heroHumanPillHtml = (haSum30 && Number(haSum30.core_everyday_humans_30d || 0) > 0)
      ? '<span class="hero-human-pill" id="hero-human-context-pill">' +
          escHtml(t('heroCmd.humanContextPill', {
            humans: fmtInt(haSum30.core_everyday_humans_30d),
            dau: fmtInt(Math.round(Number(haSum30.avg_daily_core_humans || 0)))
          })) +
        '</span>'
      : '';

    panel.innerHTML =
      /* ABOVE THE FOLD: WAVE-10 COMMANDING SWISS BLUE HERO INSTRUMENT (BAND 1 LENS -> BAND 2 COUPLED BAR+PIE -> BAND 3 MONOLITH STRIP) */
      '<div class="magazine-hero" id="overview-magazine-hero">' +
        '<div class="magazine-hero-head">' +
          '<h1 class="magazine-hero-title">' + escHtml(t('w7.heroTitle')) + '</h1>' +
          '<p class="magazine-hero-sub">' + escHtml(t('w7.heroSub')) + '</p>' +
        '</div>' +
        '<div class="hero-instrument-frame" id="hero-instrument-frame">' +
          /* BAND 1: LIVE STATUS + HUMAN CONTEXT PILL + 5-LENS INTERACTIVE SWITCHER */
          '<div class="hero-lens-bar" id="hero-lens-bar">' +
            '<div class="hero-lens-left">' +
              '<span class="hero-lens-meta">' +
                '<span class="live-square" aria-hidden="true"></span>' +
                '<span>' + escHtml(t('w7.w7b.barMeta', { epoch: curEpochId, attr: fmtDec(attrPct30, 2) })) + '</span>' +
              '</span>' +
              heroHumanPillHtml +
            '</div>' +
            '<div class="hero-lens-tabs" id="hero-lens-tabs" role="tablist" aria-label="Interactive Hero Lens">' +
              '<button type="button" role="tab" class="hero-lens-tab ' + (activeHeroLens === 'activity90d' ? 'active' : '') + '" data-hero-lens="activity90d" aria-selected="' + (activeHeroLens === 'activity90d' ? 'true' : 'false') + '"><span class="hero-lens-dot" style="background:#1E40AF;"></span><span class="nav-lbl-desk">' + escHtml(t('heroCmd.lensTitle')) + '</span><span class="nav-lbl-mob">' + escHtml(t('w7.w7b.lensMob.activity90d')) + '</span></button>' +
              '<button type="button" role="tab" class="hero-lens-tab ' + (activeHeroLens === 'realworld' ? 'active' : '') + '" data-hero-lens="realworld" aria-selected="' + (activeHeroLens === 'realworld' ? 'true' : 'false') + '"><span class="hero-lens-dot" style="background:#15803D;"></span><span class="nav-lbl-desk">' + escHtml(t('w7.w7b.lensRealworld')) + '</span><span class="nav-lbl-mob">' + escHtml(t('w7.w7b.lensMob.realworld')) + '</span></button>' +
              '<button type="button" role="tab" class="hero-lens-tab ' + (activeHeroLens === 'monetary' ? 'active' : '') + '" data-hero-lens="monetary" aria-selected="' + (activeHeroLens === 'monetary' ? 'true' : 'false') + '"><span class="hero-lens-dot" style="background:#1E40AF;"></span><span class="nav-lbl-desk">' + escHtml(t('w7.w7b.lensMonetary')) + '</span><span class="nav-lbl-mob">' + escHtml(t('w7.w7b.lensMob.monetary')) + '</span></button>' +
              '<button type="button" role="tab" class="hero-lens-tab ' + (activeHeroLens === 'defi' ? 'active' : '') + '" data-hero-lens="defi" aria-selected="' + (activeHeroLens === 'defi' ? 'true' : 'false') + '"><span class="hero-lens-dot" style="background:#000000;"></span><span class="nav-lbl-desk">' + escHtml(t('w7.w7b.lensDefi')) + '</span><span class="nav-lbl-mob">' + escHtml(t('w7.w7b.lensMob.defi')) + '</span></button>' +
              '<button type="button" role="tab" class="hero-lens-tab ' + (activeHeroLens === 'exchanges' ? 'active' : '') + '" data-hero-lens="exchanges" aria-selected="' + (activeHeroLens === 'exchanges' ? 'true' : 'false') + '"><span class="hero-lens-dot" style="background:#B45309;"></span><span class="nav-lbl-desk">' + escHtml(t('w7.w7b.lensExchanges')) + '</span><span class="nav-lbl-mob">' + escHtml(t('w7.w7b.lensMob.exchanges')) + '</span></button>' +
            '</div>' +
          '</div>' +

          /* BAND 2: FLAGSHIP INTERACTIVE HERO CHART DOCK (COUPLED BAR + LIVE PIE) */
          '<div class="hero-live-chart-dock" id="hero-live-chart-dock">' +
            buildHeroDockInnerHtml(activeHeroLens) +
          '</div>' +

          /* BAND 3: SLIM ARCHITECTURAL MONOLITH FRIEZE + 4-COL TELEMETRY STRIP */
          '<div class="hero-monolith-stage" id="hero-monolith-stage" data-active-lens="' + escHtml(activeHeroLens) + '">' +
            '<div class="hero-monolith-frieze">' +
              '<div class="hero-monolith-media">' +
                renderAnimatedPlateMedia(
                  './assets/hero-monolith.jpg',
                  'IOTA Mainnet Swiss architectural monolith sculpture',
                  'hero-monolith-video',
                  'hero-monolith-img'
                ) +
              '</div>' +
              '<svg class="hero-leader-svg" viewBox="0 0 1080 64" preserveAspectRatio="none" aria-hidden="true">' +
                '<polyline class="hero-leader-line" data-hero-lens="realworld" stroke="#15803D" points="135,28 135,64" />' +
                '<circle class="hero-leader-dot" cx="135" cy="61" r="2.2" fill="#15803D" />' +
                '<polyline class="hero-leader-line" data-hero-lens="monetary" stroke="#1E40AF" points="405,28 405,64" />' +
                '<circle class="hero-leader-dot" cx="405" cy="61" r="2.2" fill="#1E40AF" />' +
                '<polyline class="hero-leader-line" data-hero-lens="defi" stroke="#111111" points="675,28 675,64" />' +
                '<circle class="hero-leader-dot" cx="675" cy="61" r="2.2" fill="#111111" />' +
                '<polyline class="hero-leader-line" data-hero-lens="exchanges" stroke="#B45309" points="945,28 945,64" />' +
                '<circle class="hero-leader-dot" cx="945" cy="61" r="2.2" fill="#B45309" />' +
              '</svg>' +
              '<button type="button" class="hero-crosshair-pin" data-hero-lens="realworld" style="left:12.5%;top:44%;" aria-label="' + escHtml(t('w7.w7b.pinAria', { label: t('w7.w7b.lensRealworld') })) + '">' + buildHeroCrosshairSvg('#15803D', false) + '</button>' +
              '<button type="button" class="hero-crosshair-pin" data-hero-lens="monetary" style="left:37.5%;top:44%;" aria-label="' + escHtml(t('w7.w7b.pinAria', { label: t('w7.w7b.lensMonetary') })) + '">' + buildHeroCrosshairSvg('#1E40AF', true) + '</button>' +
              '<button type="button" class="hero-crosshair-pin" data-hero-lens="defi" style="left:62.5%;top:44%;" aria-label="' + escHtml(t('w7.w7b.pinAria', { label: t('w7.w7b.lensDefi') })) + '">' + buildHeroCrosshairSvg('#111111', false) + '</button>' +
              '<button type="button" class="hero-crosshair-pin" data-hero-lens="exchanges" style="left:87.5%;top:44%;" aria-label="' + escHtml(t('w7.w7b.pinAria', { label: t('w7.w7b.lensExchanges') })) + '">' + buildHeroCrosshairSvg('#B45309', false) + '</button>' +
            '</div>' +

            /* 4 Open Swiss Hairline Telemetry Columns with Micro-SVG Sparklines (zero nested <button>) */
            '<div class="hero-callouts-layer">' +
              '<div class="hero-callout-card" role="button" tabindex="0" data-hero-lens="realworld">' +
                '<div>' +
                  '<div class="hero-callout-kicker"><span class="hero-lens-dot" style="background:#15803D;"></span>' + escHtml(t('w7.w7b.cardRwKicker')) + '</div>' +
                  '<div class="hero-callout-val-row"><span class="hero-callout-val">' + fmtInt(act30.real_world_projects_tx || 0) + ' TX</span><span class="hero-callout-unit">' + escHtml(t('w7.w7b.cardRwUnit')) + '</span></div>' +
                '</div>' +
                '<div class="hero-callout-spark">' + renderHeroSparkSafe('realworld') + '</div>' +
                '<div class="hero-callout-foot">' +
                  '<span class="hero-callout-sub">' + escHtml(t('w7.w7b.cardRwSub', { gasless: fmtDec(rwGaslessPct, 1) })) + '</span>' +
                  '<span class="hero-callout-jump" data-hero-jump-tab="realworld">' + escHtml(t('w7.w7b.cardRwLink')) + '</span>' +
                '</div>' +
              '</div>' +

              '<div class="hero-callout-card" role="button" tabindex="0" data-hero-lens="monetary">' +
                '<div>' +
                  '<div class="hero-callout-kicker"><span class="hero-lens-dot" style="background:#1E40AF;"></span>' + escHtml(t('w7.w7b.cardMonKicker')) + '</div>' +
                  '<div class="hero-callout-val-row"><span class="hero-callout-val c-emerald">+' + fmtDec(def.real_staking_yield_pct, 2) + '%</span><span class="hero-callout-unit">' + escHtml(t('w7.w7b.cardMonUnit')) + '</span></div>' +
                '</div>' +
                '<div class="hero-callout-spark">' + renderHeroSparkSafe('monetary') + '</div>' +
                '<div class="hero-callout-foot">' +
                  '<span class="hero-callout-sub">' + escHtml(t('w7.w7b.cardMonSub', { staked: fmtDec(sup.staking_ratio_of_total_pct, 1) })) + '</span>' +
                  '<span class="hero-callout-jump" data-hero-jump-tab="monetary">' + escHtml(t('w7.w7b.cardMonLink')) + '</span>' +
                '</div>' +
              '</div>' +

              '<div class="hero-callout-card" role="button" tabindex="0" data-hero-lens="defi">' +
                '<div>' +
                  '<div class="hero-callout-kicker"><span class="hero-lens-dot" style="background:#111111;"></span>' + escHtml(t('w7.w7b.cardDefiKicker')) + '</div>' +
                  '<div class="hero-callout-val-row"><span class="hero-callout-val">' + escHtml(fmtCompactUsd(grossDefiUsd)) + '</span><span class="hero-callout-unit">' + escHtml(t('w7.w7b.cardDefiUnit')) + '</span></div>' +
                '</div>' +
                '<div class="hero-callout-spark">' + renderHeroSparkSafe('defi') + '</div>' +
                '<div class="hero-callout-foot">' +
                  '<span class="hero-callout-sub">' + escHtml(t('w7.w7b.cardDefiSub')) + '</span>' +
                  '<span class="hero-callout-jump" data-hero-jump-tab="defi">' + escHtml(t('w7.w7b.cardDefiLink')) + '</span>' +
                '</div>' +
              '</div>' +

              '<div class="hero-callout-card" role="button" tabindex="0" data-hero-lens="exchanges">' +
                '<div>' +
                  '<div class="hero-callout-kicker"><span class="hero-lens-dot" style="background:#B45309;"></span>' + escHtml(t('w7.w7b.cardExKicker')) + '</div>' +
                  '<div class="hero-callout-val-row"><span class="hero-callout-val ' + cexNetHeroCls + '">' + escHtml(fmtCompactIota(cex14Net, true)) + '</span></div>' +
                '</div>' +
                '<div class="hero-callout-spark">' + renderHeroSparkSafe('exchanges') + '</div>' +
                '<div class="hero-callout-foot">' +
                  '<span class="hero-callout-sub">' + escHtml(t('w7.w7b.cardExSub', { w: cexCust.combined_wallet_count || 27, pct: fmtDec(cexCust.combined_pct_of_circulating, 1) })) + '</span>' +
                  '<span class="hero-callout-jump" data-hero-jump-tab="exchanges">' + escHtml(t('w7.w7b.cardExLink')) + '</span>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="chapter-cards-3" id="overview-chapter-cards">' +
          '<button type="button" class="chapter-card is-rw" data-jump-tab="realworld">' +
            '<div>' +
              '<div class="chapter-card-kicker">' + escHtml(t('w7.ch1Kicker')) + '</div>' +
              '<div class="chapter-card-title">' + escHtml(t('w7.ch1Title', { count: rwpAllList.length, gasless: fmtDec(rwGaslessPct, 1) })) + '</div>' +
              '<div class="chapter-card-sub">' + escHtml(t('w7.ch1Sub', { tx: fmtInt(act30.real_world_projects_tx || 0), win: fmtWinBadgeLocalized('30d') })) + '</div>' +
            '</div>' +
            '<span class="chapter-card-cta">' + escHtml(t('w7.ch1Cta')) + '</span>' +
          '</button>' +
          '<button type="button" class="chapter-card is-mon" data-jump-tab="monetary">' +
            '<div>' +
              '<div class="chapter-card-kicker">' + escHtml(t('w7.ch2Kicker')) + '</div>' +
              '<div class="chapter-card-title">' + escHtml(t('w7.ch2Title', { yield: fmtDec(def.real_staking_yield_pct, 2), staked: fmtDec(sup.staking_ratio_of_total_pct, 1) })) + '</div>' +
              '<div class="chapter-card-sub">' + escHtml(t('w7.ch2Sub', { burn: fmtInt(avgBurnRounded), iss: fmtCompactNum(avgIssRounded, false), cov: fmtDec(def.burn_to_issuance_pct, 2) })) + '</div>' +
            '</div>' +
            '<span class="chapter-card-cta">' + escHtml(t('w7.ch2Cta')) + '</span>' +
          '</button>' +
          '<button type="button" class="chapter-card is-defi" data-jump-tab="defi">' +
            '<div>' +
              '<div class="chapter-card-kicker">' + escHtml(t('w7.ch3Kicker')) + '</div>' +
              '<div class="chapter-card-title">' + escHtml(t('w7.ch3Title', { tvl: fmtCompactUsd(defi.adjusted_chain_tvl_usd), cexPct: fmtDec(cexCust.combined_pct_of_circulating, 1) })) + '</div>' +
              '<div class="chapter-card-sub">' + escHtml(t('w7.ch3Sub', { netflow: fmtCompactIota(cex14Net, true), w: cexCust.combined_wallet_count || 27 })) + '</div>' +
            '</div>' +
            '<span class="chapter-card-cta">' + escHtml(t('w7.ch3Cta')) + '</span>' +
          '</button>' +
        '</div>' +
      '</div>' +

      /* WAVE 6 SWISS GALLERY 2.0 LAYER 1: HUMANS & 24H CIRCADIAN PROOF (R02-A) + 49-PROTOCOL DIRECTORY (R06-C) */
      '<div id="sw2-humans-mount" class="sw2-host-band"></div>' +
      '<div id="sw2-directory-mount" class="sw2-host-band"></div>' +

      /* CHAPTER 01: REAL WORLD & VERIFIED PROJECTS (R03-C) */
      '<div class="editorial-chapter" id="overview-chapter-01">' +
        '<div class="editorial-chapter-grid">' +
          '<div>' +
            '<div class="ed-chapter-num">' + escHtml(t('w7.ed1Num')) + '</div>' +
            '<h2 class="ed-chapter-title">' + escHtml(t('w7.ed1Title')) + '</h2>' +
            '<p class="ed-chapter-prose">' + escHtml(t('w7.ed1Prose')) + '</p>' +
            '<div class="ed-metrics-row">' +
              '<div class="ed-metric-cell">' +
                '<div class="ed-metric-lbl">' + escHtml(t('w7.ed1M1Lbl')) + '</div>' +
                '<div class="ed-metric-val c-emerald">' + fmtInt(act30.real_world_projects_tx || 0) + '</div>' +
                '<div class="ed-metric-sub">' + escHtml(t('parity.activeTracked', { active: fmtInt(liveRwCount30), tracked: fmtInt(rwpAllList.length) })) + '</div>' +
              '</div>' +
              '<div class="ed-metric-cell">' +
                '<div class="ed-metric-lbl">' + escHtml(t('w7.ed1M2Lbl')) + '</div>' +
                '<div class="ed-metric-val c-cobalt">' + fmtDec(rwGaslessPct, 1) + '%</div>' +
                '<div class="ed-metric-sub">' + escHtml(t('parity.sponsoredApprox')) + '</div>' +
              '</div>' +
              '<div class="ed-metric-cell">' +
                '<div class="ed-metric-lbl">' + escHtml(t('w7.ed1M3Lbl')) + '</div>' +
                '<div class="ed-metric-val c-emerald">' + fmtDec(jbUptimeVal, 1) + '%</div>' +
                '<div class="ed-metric-sub">' + escHtml(t('parity.txDayZeroDowntime', { tx: fmtInt(jbAt.expected_daily_tx || 48) })) + '</div>' +
              '</div>' +
            '</div>' +
            '<div class="ed-links-row">' +
              '<button type="button" class="ed-link-btn" data-entity-id="salus-platform">' + escHtml(t('w7.ed1LinkSalus')) + '</button>' +
              '<button type="button" class="ed-link-btn" data-entity-id="jumbo-block">' + escHtml(t('w7.ed1LinkJumbo')) + '</button>' +
              '<button type="button" class="ed-link-btn" data-jump-tab="realworld">' + escHtml(t('w7.ed1LinkAll', { n: rwpAllList.length })) + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="ed-visual-col">' +
            renderCompactChartSafe('realworld') +
            renderHowToReadDrawer('ov-rw', t('w7.htr.ovRwTake'), t('w7.htr.ovRwBody')) +
          '</div>' +
        '</div>' +
      '</div>' +

      /* CHAPTER 02: MONETARY POLICY, STAKING & GAS BURN (R03-C) */
      '<div class="editorial-chapter" id="overview-chapter-02">' +
        '<div class="editorial-chapter-grid">' +
          '<div>' +
            '<div class="ed-chapter-num">' + escHtml(t('w7.ed2Num')) + '</div>' +
            '<h2 class="ed-chapter-title">' + escHtml(t('w7.ed2Title')) + infoBtnHtml('real_yield') + '</h2>' +
            '<p class="ed-chapter-prose">' + escHtml(t('w7.ed2Prose')) + '</p>' +
            '<div class="ed-metrics-row">' +
              '<div class="ed-metric-cell">' +
                '<div class="ed-metric-lbl">' + escHtml(t('w7.ed2M1Lbl')) + '</div>' +
                '<div class="ed-metric-val c-emerald">+' + fmtDec(def.real_staking_yield_pct, 2) + '%</div>' +
                '<div class="ed-metric-sub">' + escHtml(t('parity.simpleSpread', { simple: fmtDec(simpleRealYield, 2), infl: fmtDec(def.net_annualized_inflation_pct, 2) })) + '</div>' +
              '</div>' +
              '<div class="ed-metric-cell">' +
                '<div class="ed-metric-lbl">' + escHtml(t('w7.ed2M2Lbl')) + '</div>' +
                '<div class="ed-metric-val c-cobalt">' + fmtDec(sup.staking_ratio_of_total_pct, 1) + '%</div>' +
                '<div class="ed-metric-sub">' + escHtml(t('parity.bIotaStaked', { v: fmtDec(sup.total_staked_iota / 1e9, 2) })) + '</div>' +
              '</div>' +
              '<div class="ed-metric-cell">' +
                '<div class="ed-metric-lbl">' + escHtml(t('w7.ed2M3Lbl')) + '</div>' +
                '<div class="ed-metric-val c-ochre">' + fmtInt(avgBurnRounded) + '</div>' +
                '<div class="ed-metric-sub">' + escHtml(t('parity.allTime', { val: fmtCompactIota(allTimeBurn, false) })) + '</div>' +
              '</div>' +
            '</div>' +
            '<div class="equation-strip" style="margin-top:0;margin-bottom:16px;">' +
              '<div class="eq-left">' +
                '<span class="eq-formula">+' + fmtInt(avgIssRounded) + ' IOTA − ' + fmtInt(avgBurnRounded) + ' IOTA = +' + fmtInt(avgNetRounded) + ' IOTA / 24h</span>' +
                infoBtnHtml('storage_fund') +
              '</div>' +
              '<div class="eq-right">' + escHtml(t('parity.pctOffset', { pct: fmtDec(def.burn_to_issuance_pct, 2) })) + '</div>' +
            '</div>' +
            '<div class="ed-links-row">' +
              '<button type="button" class="ed-link-btn" data-jump-tab="monetary">' + escHtml(t('w7.ed2LinkMon')) + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="ed-visual-col">' +
            renderCompactChartSafe('monetary') +
            renderHowToReadDrawer('ov-mon', t('w7.htr.ovMonTake'), t('w7.htr.ovMonBody')) +
          '</div>' +
        '</div>' +
      '</div>' +

      /* CHAPTER 03: DEFI, LIQUID STAKING & EXCHANGE FLOWS (R03-C) */
      '<div class="editorial-chapter" id="overview-chapter-03">' +
        '<div class="editorial-chapter-grid">' +
          '<div>' +
            '<div class="ed-chapter-num">' + escHtml(t('w7.ed3Num')) + '</div>' +
            '<h2 class="ed-chapter-title">' + escHtml(t('w7.ed3Title')) + '</h2>' +
            '<p class="ed-chapter-prose">' + escHtml(t('w7.ed3Prose')) + '</p>' +
            '<div class="ed-metrics-row">' +
              '<div class="ed-metric-cell">' +
                '<div class="ed-metric-lbl">' + escHtml(t('w7.ed3M1Lbl')) + '</div>' +
                '<div class="ed-metric-val c-cobalt">' + escHtml(fmtCompactUsd(defi.adjusted_chain_tvl_usd)) + '</div>' +
                '<div class="ed-metric-sub">' + escHtml(t('parity.inclRmVaults')) + '</div>' +
              '</div>' +
              '<div class="ed-metric-cell">' +
                '<div class="ed-metric-lbl">' + escHtml(t('w7.ed3M2Lbl')) + '</div>' +
                '<div class="ed-metric-val c-teal">' + escHtml(fmtCompactUsd(lstTvlUsd)) + '</div>' +
                '<div class="ed-metric-sub">stIOTA · vIOTA · IDUNN · BALDUR</div>' +
              '</div>' +
              '<div class="ed-metric-cell">' +
                '<div class="ed-metric-lbl">' + escHtml(t('w7.ed3M3Lbl')) + '</div>' +
                '<div class="ed-metric-val ' + cexNetCls + '">' + escHtml(fmtCompactIota(cex14Net, true)) + '</div>' +
                '<div class="ed-metric-sub">' + escHtml(t('parity.pctSupplyOnCex', { pct: fmtDec(cexCust.combined_pct_of_circulating, 1) })) + '</div>' +
              '</div>' +
            '</div>' +
            '<div class="ed-links-row">' +
              '<button type="button" class="ed-link-btn" data-jump-tab="defi">' + escHtml(t('w7.ed3LinkDefi')) + '</button>' +
              '<button type="button" class="ed-link-btn" data-route-hash="#defi/lst-staking" data-origin-tab="defi">' + escHtml(t('w7.ed3LinkLst')) + '</button>' +
              '<button type="button" class="ed-link-btn" data-jump-tab="exchanges">' + escHtml(t('w7.ed3LinkEx')) + '</button>' +
              '<button type="button" class="ed-link-btn" data-jump-tab="whales">' + escHtml(t('w7.ed3LinkWhales')) + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="ed-visual-col">' +
            renderCompactChartSafe('defi') +
            renderHowToReadDrawer('ov-defi', t('w7.htr.ovDefiTake'), t('w7.htr.ovDefiBody')) +
          '</div>' +
        '</div>' +
      '</div>' +

      /* CHAPTER 04: LIVE ON-CHAIN SIGNAL WIRE & COLLAPSED METHODOLOGY DRAWER (R03-C) */
      '<div class="editorial-chapter" id="overview-chapter-04">' +
        '<div class="ed-chapter-num">' + escHtml(t('w7.ed4Num')) + '</div>' +
        '<div class="sec-head" style="border-bottom:none;padding-bottom:0;margin-bottom:14px;">' +
          '<div>' +
            '<h2 class="ed-chapter-title" style="margin-bottom:6px;">' + escHtml(t('w7.ed4Title')) + '</h2>' +
            '<p class="ed-chapter-prose" style="margin-bottom:12px;max-width:740px;">' + escHtml(t('w7.ed4Prose')) + '</p>' +
          '</div>' +
          '<div class="ed-links-row" style="margin-bottom:12px;">' +
            '<button type="button" class="ed-link-btn" data-route-hash="#network/wallets-builders" data-origin-tab="exchanges">' + escHtml(t('w7.ed4LinkWallets')) + '</button>' +
            '<button type="button" class="ed-link-btn" data-route-hash="#network/gasless-ux" data-origin-tab="exchanges">' + escHtml(t('w7.ed4LinkGasless')) + '</button>' +
          '</div>' +
        '</div>' +
        ovDriftOutsideHtml +
        renderOverviewSignalFeedHtml() +
        renderProgDrawer({
          id: 'ov-methodology',
          wrapperId: 'overview-methodology-drawer',
          kicker: t('w7.ovMethodKicker'),
          title: t('w7.ovMethodTitle', { attr: fmtDec(attrPct30, 2) }),
          meta: t('w7.ovMethodMeta', { attr: fmtDec(attrPct30, 2) }),
          bodyHtml: coverageMeterHtml + ecoStackDrawerHtml + signalVsNoiseDrawerHtml
        }) +
      '</div>';
    ensureMobileReadoutBars(panel);
    initHeroPlateVideos(panel);
    mountSw2Module(panel.querySelector('#sw2-humans-mount'), 'renderHumansExplorer');
    mountSw2Module(panel.querySelector('#sw2-directory-mount'), 'renderProtocolDirectory');
    bindSw2Glossary(panel);
  }

  /* ------------------------------------------------------------------------
     TAB 2: REAL WORLD — DONUT, ENHANCED PROJECT & FRAMEWORK DOSSIERS,
            SEPARATED LEDGERS & RADAR [ D ]
     ------------------------------------------------------------------------ */
  function getCompleteEntityDatesAndSeries(dailySeries, winKey, splitObj, entityId) {
    const rawDates = (STATE.data.sentio_historical.entity_attribution.daily_series_dates_utc || []).slice();
    const rawVals = (dailySeries || []).slice();
    const partial = getPartialTodayUtc();
    const len = Math.min(rawDates.length, rawVals.length);
    const keepIdx = [];
    const dates = [];
    const vals = [];
    for (let i = 0; i < len; i++) {
      if (partial && rawDates[i] === partial) continue;
      keepIdx.push(i);
      dates.push(rawDates[i]);
      vals.push(Number(rawVals[i] || 0));
    }
    const sliceN = winKey === '30d' ? 30 : winKey === '90d' ? 90 : 180;
    const startIdx = Math.max(0, dates.length - sliceN);
    const slicedDates = dates.slice(startIdx);
    const slicedVals = vals.slice(startIdx);
    const slicedKeep = keepIdx.slice(startIdx);

    let dailySplit = null;
    if (splitObj && typeof splitObj === 'object') {
      const splitLabelMap = {
        dedicated: entityId === 'twin-immutable-proof' ? 'Dedicated (verifiable_storage)' : 'Dedicated Move Package',
        'iota-notarization': 'IOTA Notarization',
        'iota-identity': 'IOTA Identity',
        'iota-audit-trails': 'IOTA Audit Trails',
        'wot-id': 'WoT-ID',
        'iota-hierarchies': 'IOTA Hierarchies'
      };
      const splitColorMap = {
        dedicated: '#15803D',
        'iota-notarization': '#1E40AF',
        'iota-identity': '#0F766E',
        'iota-audit-trails': '#B45309',
        'wot-id': '#4338CA',
        'iota-hierarchies': '#4A4A4A'
      };
      dailySplit = Object.keys(splitObj).map(function (k) {
        const arr = splitObj[k] || [];
        return {
          key: k,
          label: splitLabelMap[k] || k,
          color: splitColorMap[k] || '#1E40AF',
          values: slicedKeep.map(function (origIdx) { return Number(arr[origIdx] || 0); })
        };
      });
    }

    return {
      dates: slicedDates,
      values: slicedVals,
      dailySplit: dailySplit
    };
  }

  function sliceEntitySeries(dailySeries, winKey) {
    return getCompleteEntityDatesAndSeries(dailySeries, winKey).values;
  }

  function entityTxForWin(ent, winKey) {
    const fieldMap = { '30d': 'tx_30d', '90d': 'tx_90d', '180d': 'tx_180d', '360d': 'tx_360d', 'all': 'tx_all' };
    const v = ent[fieldMap[winKey] || 'tx_180d'];
    return v == null ? 0 : Number(v);
  }

  function entityGasForWin(ent, winKey) {
    const fieldMap = { '30d': 'gas_burned_30d_iota', '90d': 'gas_burned_90d_iota', '180d': 'gas_burned_180d_iota', '360d': 'gas_burned_360d_iota', 'all': 'gas_burned_all_iota' };
    const v = ent[fieldMap[winKey]];
    // Legacy snapshots without the field fall back to all-time (pre-360d builds).
    if (v == null) return Number(ent.gas_burned_all_iota || 0);
    return Number(v || 0);
  }

  function entitySplitForWin(ent, winKey) {
    const dedMap = { '30d': 'dedicated_tx_30d', '90d': 'dedicated_tx_90d', '180d': 'dedicated_tx_180d', '360d': 'dedicated_tx_360d', 'all': 'dedicated_tx_all' };
    const srMap = { '30d': 'shared_rail_tx_30d', '90d': 'shared_rail_tx_90d', '180d': 'shared_rail_tx_180d', '360d': 'shared_rail_tx_360d', 'all': 'shared_rail_tx_all' };
    return {
      ded: Number(ent[dedMap[winKey] || 'dedicated_tx_all'] || 0),
      sr: Number(ent[srMap[winKey] || 'shared_rail_tx_all'] || 0)
    };
  }

  function getEntityStage(e) {
    if (!e) return 'watchlist';
    if (e.status === 'verified_live_pilot') return 'pilot';
    if (e.status === 'shared_rail_ecosystem' || Number(e.tx_all || 0) === 0) return 'watchlist';
    return 'production';
  }

  function statusBadgeForEntity(e, kind, salusCount) {
    if (kind === 'hft') return '<span class="tag-badge tag-hft">HFT · FEE-PAYING</span>';
    if (kind === 'framework') {
      if (e.id === 'iota-notarization' || e.id === 'iota-identity') {
        return '<span class="tag-badge tag-shared">SHARED RAIL LIVE</span>';
      }
      if ((e.tx_30d || 0) > 0) return '<span class="tag-badge tag-verified">' + escHtml(t('parity.verifiedLive')) + '</span>';
      return '<span class="tag-badge tag-watch">VERIFIED · QUIET</span>';
    }
    if (e.status === 'verified_live_pilot') return '<span class="tag-badge tag-pending">' + escHtml(t('realworld.tierLivePilot')) + '</span>';
    if (e.status === 'shared_rail_ecosystem' || Number(e.tx_all || 0) === 0) return '<span class="tag-badge tag-watch">' + escHtml(t('realworld.tierWatchlist')) + '</span>';
    if (e.status === 'verified_live_shared_rail' || e.tracking_mode === 'shared_rail_attributed') {
      return '<span class="tag-badge tag-shared">' + escHtml(t('realworld.tierVerifiedShared')) + '</span>';
    }
    return '<span class="tag-badge tag-verified">' + escHtml(t('realworld.tierVerifiedPkg')) + '</span>';
  }

  function formatTrackingMode(mode) {
    const map = {
      hybrid_package_and_shared_rail: 'HYBRID · PKG + SHARED RAIL',
      shared_rail_attributed: 'SHARED RAIL ATTRIBUTED',
      by_shared_rail_sponsor_and_sender: 'SHARED RAIL SPONSOR & SENDER',
      by_package_lineage: 'DEDICATED PACKAGE LINEAGE',
      by_deployer: 'DYNAMIC DEPLOYER TRACKING',
      shared_rail_ecosystem: 'SHARED RAIL WATCHLIST',
      shared_rail_dependency: 'SHARED RAIL WATCHLIST'
    };
    return map[mode] || String(mode || 'REGISTRY').replace(/_/g, ' ').toUpperCase();
  }

  function splitLabelForEntity(e) {
    if (e.tracking_mode === 'by_deployer') return t('realworld.splitDeployer');
    const ded = Number(e.dedicated_tx_all || 0);
    const sr = Number(e.shared_rail_tx_all || 0);
    if (ded > 0 && sr > 0) return t('realworld.splitHybrid');
    if (sr > 0) return t('realworld.splitShared');
    return t('realworld.splitDedicated');
  }

  function attrTipForEntity(e, winKey) {
    const split = winKey
      ? entitySplitForWin(e, winKey)
      : { ded: Number(e.dedicated_tx_all || 0), sr: Number(e.shared_rail_tx_all || 0) };
    const total = split.ded + split.sr;
    let noteKey = 'realworld.attrNoteDedicated';
    if (e.tracking_mode === 'hybrid_package_and_shared_rail') noteKey = 'realworld.attrNoteHybrid';
    else if (e.tracking_mode === 'shared_rail_attributed') noteKey = 'realworld.attrNoteShared';
    else if (e.tracking_mode === 'by_deployer') noteKey = 'realworld.attrNoteDeployer';
    const suffix = ' (' + (winKey ? winDisplayLabel(winKey) : 'ALL') + ')';
    return {
      title: t('realworld.attrTipTitle', { mode: formatTrackingMode(e.tracking_mode) }),
      rows: [
        [t('realworld.attrRowDedicated') + suffix, fmtInt(split.ded) + ' TX', '#15803D'],
        [t('realworld.attrRowShared') + suffix, fmtInt(split.sr) + ' TX', '#1E40AF'],
        [t('realworld.attrRowTotal') + suffix, fmtInt(total) + ' TX', '#000000']
      ],
      note: t(noteKey)
    };
  }

  function renderEntityDossier(rec) {
    const panel = document.getElementById('panel-realworld');
    const e = rec.entity;
    const kind = rec.kind;
    const dir = rec.dir || {};
    const rm = dir.rich_meta || {};
    const salusCount = rm.dynamic_packages_tracked || (STATE.data.sentio_historical.salus_batch_publishes || {}).count_all_time || 61;
    const mainnetGas = (STATE.data.sentio_historical.fee_attribution && STATE.data.sentio_historical.fee_attribution.mainnet_gas_burned_iota) || {};
    const anchorTel = e.anchor_telemetry || dir.anchor_telemetry || null;
    const caseStudy = e.case_study || dir.case_study || rm.case_study || null;
    const watchlist2027 = e.watchlist_2027 || dir.watchlist_2027 || rm.watchlist_2027 || [];

    const kickerKey = kind === 'framework'
      ? 'realworld.dossier.kickerFramework'
      : kind === 'hft'
        ? 'realworld.dossier.kickerHft'
        : 'realworld.dossier.kickerProject';
    const chartColor = kind === 'framework' ? '#1E40AF' : kind === 'hft' ? '#B45309' : '#15803D';

    const dWin = STATE.dossierWindow;
    const dWinLabel = winDisplayLabel(dWin);
    const isCum = STATE.dossierMode === 'cumulative';
    const chartData = getCompleteEntityDatesAndSeries(e.daily_series, dWin, e.daily_source_split, e.id);
    const winTxSum = chartData.values.reduce(function (a, b) { return a + b; }, 0);
    const hasChartActivity = winTxSum > 0;

    const dedAll = Number(e.dedicated_tx_all || 0);
    const srAll = Number(e.shared_rail_tx_all || 0);
    const totAll = Number(e.tx_all || 0);
    const showSplitBox = srAll > 0;
    const attrTipAll = attrTipForEntity(e, null);
    const dedPct = totAll > 0 ? (dedAll / totAll) * 100 : 0;
    const srPct = totAll > 0 ? (srAll / totAll) * 100 : 0;

    // Fee & Gas Burn Panel stats
    const gas30 = Number(e.gas_burned_30d_iota || 0);
    const gas90 = Number(e.gas_burned_90d_iota || 0);
    const gas180 = Number(e.gas_burned_180d_iota || 0);
    const gasAll = Number(e.gas_burned_all_iota || 0);
    const avgFee = totAll > 0 && e.gas_burned_all_iota != null ? (gasAll / totAll) : null;
    const mainnetAll = Number(mainnetGas.all || 111138.13);
    const mainnet30 = Number(mainnetGas['30d'] || 59114.92);
    const pctMainnetAll = mainnetAll > 0 ? (gasAll / mainnetAll) * 100 : 0;
    const pctMainnet30 = mainnet30 > 0 ? (gas30 / mainnet30) * 100 : 0;

    const pkgBreakdown = e.package_breakdown || [];
    const topSenders = e.top_senders || [];
    const hasBreakdownSection = pkgBreakdown.length > 0 || topSenders.length > 0;

    const links = rm.links || [];
    const dependsOn = rm.depends_on || [];
    const packages = rm.packages || [];
    const deployers = rm.deployers || [];
    const sponsors = rm.shared_rail_sponsors || [];
    const senders = rm.shared_rail_senders || [];
    const sharedPkgs = rm.shared_rail_packages || [];
    const keyObjects = rm.key_objects || [];
    const sampleTxs = rm.sample_tx_digests || [];

    const visiblePkgs = STATE.dossierShowAllPkgs ? packages : packages.slice(0, 6);
    const hasExtraPkgs = packages.length > 6;

    const tx30Str = e.tx_30d == null ? '—' : fmtInt(e.tx_30d);
    const tx90Str = e.tx_90d == null ? '—' : fmtInt(e.tx_90d);
    const tx180Str = e.tx_180d == null ? '—' : fmtInt(e.tx_180d);
    const txAllStr = e.tx_all == null ? '—' : fmtInt(e.tx_all);
    const gasAllStr = e.gas_burned_all_iota == null ? '—' : fmtBurnIota(gasAll);
    const gas30Str = e.gas_burned_30d_iota == null ? '—' : fmtBurnIota(gas30);
    const senders30Str = e.unique_senders_30d == null ? '—' : fmtInt(e.unique_senders_30d);
    const spon30Str = e.sponsored_pct_30d == null ? '—' : fmtDec(e.sponsored_pct_30d, 1) + '%';

    const controllerRows = [];
    deployers.forEach(function (addr) {
      controllerRows.push({ tag: t('realworld.dossier.deployerTag'), cls: 'tag-verified', addr: addr, url: 'https://iotascan.com/mainnet/account/' + addr });
    });
    sponsors.forEach(function (addr) {
      controllerRows.push({ tag: t('realworld.dossier.sponsorTag'), cls: 'tag-hft', addr: addr, url: 'https://iotascan.com/mainnet/account/' + addr });
    });
    senders.forEach(function (addr) {
      controllerRows.push({ tag: t('realworld.dossier.senderTag'), cls: 'tag-shared', addr: addr, url: 'https://iotascan.com/mainnet/account/' + addr });
    });
    sharedPkgs.forEach(function (addr) {
      controllerRows.push({ tag: t('realworld.dossier.sharedPkgTag'), cls: 'tag-watch', addr: addr, url: 'https://iotascan.com/mainnet/object/' + addr });
    });

    // [ 02A ] Trade Finance Pilot Case Study & 2027 On-Chain Watchlist
    let tradeFinanceSectionHtml = '';
    if (caseStudy || (watchlist2027 && watchlist2027.length)) {
      const csWin = (caseStudy && caseStudy.window_utc) || {};
      const csCardHtml = caseStudy
        ? '<div class="case-study-card" id="tf-case-study-card">' +
            '<h3 class="cs-title">' + escHtml(caseStudy.title) + '</h3>' +
            '<div class="cs-meta-grid-4">' +
              '<div class="cs-meta-box">' +
                '<div class="cs-meta-k">' + escHtml(t('realworld.dossier.tf.commodityLbl')) + '</div>' +
                '<div class="cs-meta-v">' + escHtml(caseStudy.commodity) + '</div>' +
              '</div>' +
              '<div class="cs-meta-box">' +
                '<div class="cs-meta-k">' + escHtml(t('realworld.dossier.tf.corridorLbl')) + '</div>' +
                '<div class="cs-meta-v">' + escHtml(caseStudy.corridor) + '</div>' +
              '</div>' +
              '<div class="cs-meta-box">' +
                '<div class="cs-meta-k">' + escHtml(t('realworld.dossier.tf.windowLbl')) + '</div>' +
                '<div class="cs-meta-v">' + escHtml((csWin.start || '—') + ' → ' + (csWin.end || '—')) + '</div>' +
              '</div>' +
              '<div class="cs-meta-box">' +
                '<div class="cs-meta-k">' + escHtml(t('realworld.dossier.tf.txLbl')) + '</div>' +
                '<div class="cs-meta-v c-emerald">' + fmtInt(caseStudy.verified_tx_count) + ' TX' + (caseStudy.cluster_window_tx_count ? ' <span class="c-muted" style="font-weight:400;font-size:11px;">(' + fmtInt(caseStudy.cluster_window_tx_count) + ' window)</span>' : '') + '</div>' +
              '</div>' +
            '</div>' +
            '<p class="cs-summary">' + escHtml(caseStudy.summary) + '</p>' +
            (caseStudy.privacy_architecture
              ? '<div class="cs-privacy-box">' +
                  '<div class="mono c-cobalt" style="font-size:11px;font-weight:600;letter-spacing:0.06em;margin-bottom:4px;">' + escHtml(t('realworld.dossier.tf.privacyHead')) + '</div>' +
                  '<div>' + escHtml(caseStudy.privacy_architecture) + '</div>' +
                '</div>'
              : '') +
          '</div>'
        : '';

      const wlHtml = (watchlist2027 && watchlist2027.length)
        ? '<div class="rw-subsection" style="margin-top:16px;" id="tf-watchlist-2027">' +
            '<div class="rw-sub-head accent-cobalt">' +
              '<div class="rw-sub-title">' + escHtml(t('realworld.dossier.tf.wlTitle', { n: watchlist2027.length })) + '</div>' +
            '</div>' +
            '<div class="wl27-grid">' +
              watchlist2027.map(function (item) {
                return (
                  '<div class="wl27-item" data-wl-id="' + escHtml(item.id) + '">' +
                    '<div class="wl27-head">' +
                      '<span class="wl27-title">' + escHtml(item.title) + '</span>' +
                      '<span class="tag-badge tag-cobalt">' + escHtml(t('realworld.dossier.tf.wlBadge')) + '</span>' +
                    '</div>' +
                    '<div class="wl27-signal"><strong class="mono c-muted" style="font-size:11px;">' + escHtml(t('realworld.dossier.tf.wlSignalLbl')) + '</strong> ' + escHtml(item.signal_to_watch) + '</div>' +
                  '</div>'
                );
              }).join('') +
            '</div>' +
          '</div>'
        : '';

      tradeFinanceSectionHtml =
        '<div class="section-block compact-gap" id="dossier-trade-finance">' +
          '<div class="sec-head" style="margin-bottom:16px;">' +
            '<div>' +
              '<div class="sec-kicker">' + escHtml(t('realworld.dossier.tf.kicker')) + '</div>' +
              '<h2 class="sec-title" style="font-size:21px;">' + escHtml(t('realworld.dossier.tf.title')) + '</h2>' +
            '</div>' +
          '</div>' +
          csCardHtml +
          wlHtml +
        '</div>';
    }

    // [ 03A ] Jumbo Block Anchor Telemetry & Heartbeat
    let jumboTelemetrySectionHtml = '';
    if (anchorTel) {
      const disc = anchorTel.discovery || {};
      const plants = anchorTel.plants || [];
      const exclPkgs = disc.excluded_non_jb_anchored_packages || [];
      const barcodeSvg = (window.IOTA_CHARTS && typeof window.IOTA_CHARTS.renderUptimeBarcode === 'function')
        ? window.IOTA_CHARTS.renderUptimeBarcode(anchorTel.daily_prod_series || [], { lang: STATE.lang, maxDays: 31 })
        : '';

      function jbPlantStatusBadge(st) {
        if (st === 'active_sustained') return '<span class="tag-badge tag-verified">ACTIVE SUSTAINED</span>';
        if (st === 'pre_launch_completed') return '<span class="tag-badge tag-cobalt">PRE-LAUNCH</span>';
        return '<span class="tag-badge tag-watch">TEST / ONE-OFF</span>';
      }
      function jbTierBadge(tier) {
        if (tier === 'verified_deployer') return '<span class="tag-badge tag-verified">VERIFIED</span>';
        return '<span class="tag-badge tag-pending">ABI UNVERIFIED</span>';
      }

      jumboTelemetrySectionHtml =
        '<div class="section-block compact-gap" id="dossier-jumbo-telemetry">' +
          '<div class="sec-head" style="margin-bottom:16px;">' +
            '<div>' +
              '<div class="sec-kicker">' + escHtml(t('realworld.dossier.jb.kicker')) + '</div>' +
              '<h2 class="sec-title" style="font-size:21px;">' + escHtml(t('realworld.dossier.jb.title')) + '</h2>' +
            '</div>' +
            '<div class="sec-right"><span class="tag-badge tag-verified">' + escHtml(anchorTel.protocol || 'JB-ANCHOR-V1') + ' · ' + escHtml((anchorTel.data_source || 'sentio_events').toUpperCase()) + '</span></div>' +
          '</div>' +

          '<div class="scorecard-grid-4" id="jb-heartbeat-kpis">' +
            '<div class="score-card accent-emerald">' +
              '<div class="score-kicker">' + escHtml(t('realworld.dossier.jb.kpiPlants')) + '</div>' +
              '<div class="score-val c-emerald">' + fmtInt(anchorTel.active_verified_plants) + '<span class="score-unit">VERIFIED</span></div>' +
              '<div class="score-sub">' + escHtml(t('realworld.dossier.jb.kpiPlantsSub', {
                ver: fmtInt(anchorTel.active_verified_plants),
                abi: fmtInt(anchorTel.active_abi_unverified_plants || 0),
                pre: fmtInt(anchorTel.pre_launch_test_plants || 0)
              })) + '</div>' +
            '</div>' +
            '<div class="score-card accent-emerald">' +
              '<div class="score-kicker">' + escHtml(t('realworld.dossier.jb.kpiUptime')) + '</div>' +
              '<div class="score-val c-emerald">' + fmtDec(anchorTel.uptime_pct, 1) + '%</div>' +
              '<div class="score-sub">' + escHtml(t('realworld.dossier.jb.kpiUptimeSub', {
                met: fmtInt(anchorTel.complete_days_meeting_cadence),
                tot: fmtInt(anchorTel.complete_days_total),
                down: fmtInt(anchorTel.downtime_days || 0),
                cad: fmtInt(anchorTel.expected_daily_tx || 48)
              })) + '</div>' +
            '</div>' +
            '<div class="score-card accent-cobalt">' +
              '<div class="score-kicker">' + escHtml(t('realworld.dossier.jb.kpiRunRate')) + '</div>' +
              '<div class="score-val c-cobalt">' + fmtInt(anchorTel.annualized_tx_run_rate) + '<span class="score-unit">TX/YR</span></div>' +
              '<div class="score-sub">' + escHtml(t('realworld.dossier.jb.kpiRunRateSub', {
                burn: fmtDec(anchorTel.annualized_gas_burn_iota, 2),
                avgGas: fmtDec(anchorTel.avg_gas_per_anchor_iota || 0.001, 4)
              })) + '</div>' +
            '</div>' +
            '<div class="score-card accent-teal">' +
              '<div class="score-kicker">' + escHtml(t('realworld.dossier.jb.kpiRecords')) + '</div>' +
              '<div class="score-val">' + fmtInt(anchorTel.anchored_records_prod) + '<span class="score-unit">PROD</span></div>' +
              '<div class="score-sub">' + escHtml(t('realworld.dossier.jb.kpiRecordsSub', {
                prod: fmtInt(anchorTel.anchored_records_prod),
                tot: fmtInt(anchorTel.anchored_records_total),
                avg: fmtDec(anchorTel.avg_records_per_anchor_prod || anchorTel.avg_records_per_anchor, 2)
              })) + '</div>' +
            '</div>' +
          '</div>' +

          '<div class="jb-barcode-card" id="jb-uptime-barcode-wrap">' +
            '<div class="tier2-top" style="margin-bottom:8px;">' +
              '<div class="mono" style="font-size:11px;font-weight:600;letter-spacing:0.05em;color:#000000;">' + escHtml(t('realworld.dossier.jb.barcodeTitle')) + '</div>' +
              '<div class="mono c-muted">' + escHtml(t('realworld.dossier.jb.barcodeRight', {
                launch: anchorTel.launch_day_utc || '2026-11-21',
                end: anchorTel.as_of_complete_utc_day || '2026-12-21',
                today: anchorTel.partial_today_excluded_utc || '—',
                ptx: fmtInt(anchorTel.partial_today_prod_anchors || 0)
              })) + '</div>' +
            '</div>' +
            barcodeSvg +
            '<div class="jb-barcode-legend">' +
              '<span class="leg-item"><span class="ml-swatch" style="background:#15803D;"></span>' + escHtml(t('realworld.dossier.jb.legFull')) + '</span>' +
              '<span class="leg-item"><span class="ml-swatch" style="background:#94A3B8;"></span>' + escHtml(t('realworld.dossier.jb.legPartial')) + '</span>' +
              '<span class="leg-item"><span class="ml-swatch" style="background:#DC2626;"></span>' + escHtml(t('realworld.dossier.jb.legMissed')) + '</span>' +
            '</div>' +
          '</div>' +

          (plants.length
            ? '<div class="rw-subsection" style="margin-top:0;">' +
                '<div class="rw-sub-head accent-emerald">' +
                  '<div class="rw-sub-title">' + escHtml(t('realworld.dossier.jb.plantsTitle', { n: plants.length })) + '</div>' +
                '</div>' +
                '<div class="table-wrap">' +
                  '<table class="swiss-table compact-table" id="jb-plants-table">' +
                    '<thead>' +
                      '<tr>' +
                        '<th>' + escHtml(t('realworld.dossier.jb.colPlant')) + '</th>' +
                        '<th>' + escHtml(t('realworld.dossier.jb.colPkg')) + '</th>' +
                        '<th>' + escHtml(t('realworld.dossier.jb.colTier')) + '</th>' +
                        '<th>' + escHtml(t('realworld.dossier.jb.colSender')) + '</th>' +
                        '<th class="num-col">' + escHtml(t('realworld.dossier.jb.colAnchors')) + '</th>' +
                        '<th class="num-col">' + escHtml(t('realworld.dossier.jb.colSeq')) + '</th>' +
                        '<th class="num-col">' + escHtml(t('realworld.dossier.jb.colRecords')) + '</th>' +
                        '<th class="num-col">' + escHtml(t('realworld.dossier.jb.colStatus')) + '</th>' +
                      '</tr>' +
                    '</thead>' +
                    '<tbody>' +
                      plants.map(function (pl) {
                        const pkgUrl = 'https://iotascan.com/mainnet/object/' + pl.package_id;
                        const sndUrl = 'https://iotascan.com/mainnet/account/' + pl.sender;
                        return (
                          '<tr>' +
                            '<td class="mono nowrap" style="font-weight:600;">' + escHtml(pl.plant_id_short || '—') + '</td>' +
                            '<td class="nowrap">' +
                              '<a class="iotascan-link" href="' + escHtml(pkgUrl) + '" target="_blank" rel="noopener noreferrer">' + escHtml(tinyAddr(pl.package_id)) + ' ↗</a>' +
                              ' <span class="mono c-muted">(' + escHtml(pl.role || 'prod') + ')</span>' +
                            '</td>' +
                            '<td class="nowrap">' + jbTierBadge(pl.verification_tier) + '</td>' +
                            '<td class="nowrap"><a class="iotascan-link" href="' + escHtml(sndUrl) + '" target="_blank" rel="noopener noreferrer">' + escHtml(tinyAddr(pl.sender)) + ' ↗</a></td>' +
                            '<td class="num-col mono nowrap" style="font-weight:500;">' + fmtInt(pl.anchors) + '</td>' +
                            '<td class="num-col mono nowrap c-sec">' + fmtInt(pl.min_seq) + '…' + fmtInt(pl.max_seq) + (pl.seq_contiguous ? ' <span class="c-emerald">✓</span>' : '') + '</td>' +
                            '<td class="num-col mono nowrap">' + fmtInt(pl.anchored_records) + '</td>' +
                            '<td class="num-col nowrap">' + jbPlantStatusBadge(pl.status) + '</td>' +
                          '</tr>'
                        );
                      }).join('') +
                    '</tbody>' +
                  '</table>' +
                '</div>' +
              '</div>'
            : '') +

          '<div class="jb-discovery-box" id="jb-discovery-disclosure">' +
            '<div class="mono c-cobalt" style="font-size:11px;font-weight:600;letter-spacing:0.06em;margin-bottom:5px;">' + escHtml(t('realworld.dossier.jb.discTitle')) + '</div>' +
            '<div style="font-size:12px;color:#4A4A4A;line-height:1.55;">' + escHtml(t('realworld.dossier.jb.discBody', {
              dep: (disc.watched_deployers || []).length,
              vpkg: (disc.verified_packages || []).length,
              fp: fmtInt(disc.false_positives_excluded || exclPkgs.length)
            })) + '</div>' +
            exclPkgs.map(function (ep) {
              const epUrl = 'https://iotascan.com/mainnet/object/' + ep.package_id;
              return (
                '<div class="jb-excluded-item">' +
                  '<div>' +
                    '<span class="tag-badge tag-pending" style="margin-right:6px;">EXCLUDED FALSE POSITIVE</span>' +
                    '<a class="iotascan-link" href="' + escHtml(epUrl) + '" target="_blank" rel="noopener noreferrer">' + escHtml(shortAddr(ep.package_id)) + ' ↗</a>' +
                  '</div>' +
                  '<span>' + escHtml(t('realworld.dossier.jb.discExcludedMeta', {
                    ev: fmtInt(ep.events_excluded),
                    reason: ep.reason || 'missing_jb_anchor_v1_abi_fields',
                    first: fmtDateOnly(ep.first_seen_utc),
                    last: fmtDateOnly(ep.last_seen_utc)
                  })) + '</span>' +
                '</div>'
              );
            }).join('') +
          '</div>' +
        '</div>';
    }

    /* [ 02A ] SALUS DIGITAL WAREHOUSE RECEIPTS & LIVE TRADE LEDGER (salus-platform) */
    let salusLedgerSectionHtml = '';
    if (e.id === 'salus-platform' && STATE.data && STATE.data.salus_trades) {
      const st = STATE.data.salus_trades;
      const sum = st.summary || {};
      const ctx = st.company_reported_context || {};
      const allV2 = Array.isArray(st.v2_trades) ? st.v2_trades : [];
      const liveV2 = allV2.filter(function (tr) { return tr && !tr.is_likely_test; });
      const shownV2 = STATE.salusShowTest ? allV2 : liveV2;
      const v1 = st.v1_legacy || {};
      const v1Parcels = Array.isArray(v1.parcels) ? v1.parcels : [];
      const genP = v1.genesis_parcel_highlight || null;

      // Default expanded trade: ?trade=<id> target, else first live financed trade (or first live trade)
      const defaultExpandId = STATE.selectedSalusTradeId || (
        (liveV2.find(function (tr) { return (tr.funder_holding_certificates || []).length > 0; }) || liveV2[0] || {}).object_id
      ) || null;

      const fhcSample = (liveV2.find(function (tr) { return (tr.funder_holding_certificates || []).length > 0; }) || {});
      const firstFhcNum = (fhcSample.funder_holding_certificates && fhcSample.funder_holding_certificates[0] && fhcSample.funder_holding_certificates[0].number) || 'FHC';

      const salusChartsApi = (window.IOTA_CHARTS && typeof window.IOTA_CHARTS.renderSalusTradeTimelineChart === 'function')
        ? window.IOTA_CHARTS
        : ((window.IotaCharts && typeof window.IotaCharts.renderSalusTradeTimelineChart === 'function') ? window.IotaCharts : null);
      const salusChartSvg = salusChartsApi ? salusChartsApi.renderSalusTradeTimelineChart(st, { lang: STATE.lang }) : '';

      // Helper to merge Salus App operational_timeline + IOTA L1 lifecycle_events chronologically
      function buildUnifiedTimelineRows(tr) {
        const rows = [];
        const dp = tr.dwr_page || {};
        (dp.operational_timeline || []).forEach(function (op) {
          if (!op || !op.timestamp_utc) return;
          rows.push({
            ts: op.timestamp_utc,
            orderBias: 0,
            src: 'app',
            label: op.event || 'Operational Event',
            gasStr: '—',
            linkUrl: tr.dwr_url || '',
            linkLabel: t('salus.openSalusApp')
          });
        });
        (tr.lifecycle_events || []).forEach(function (ev) {
          if (!ev || !ev.timestamp_utc) return;
          let lbl = 'nft::' + (ev.action || 'call');
          if (ev.action === 'transfer' || ev.action === 'transfer_with_metadata') {
            lbl += ev.owner_identity ? (' → ' + ev.owner_identity) : (ev.recipient ? (' → ' + tinyAddr(ev.recipient)) : '');
          } else if (ev.action === 'update_metadata' && ev.metadata_snapshot) {
            const ms = ev.metadata_snapshot;
            const bits = [];
            if (ms.custody && ms.custody.stage) bits.push('Custody: ' + ms.custody.stage);
            if (Array.isArray(ms.funderHoldingCertificates) && ms.funderHoldingCertificates.length) {
              bits.push(ms.funderHoldingCertificates.map(function (c) { return c.number; }).join(', '));
            }
            if (bits.length) lbl += ' · ' + bits.join(' · ');
          }
          const compVal = Number(ev.comp_gas_iota || 0);
          const netVal = Number(ev.net_gas_iota || 0);
          rows.push({
            ts: ev.timestamp_utc,
            orderBias: 1,
            src: 'chain',
            label: lbl,
            gasStr: fmtDec(compVal, 3) + ' / ' + fmtDec(netVal, 4) + ' IOTA',
            linkUrl: ev.explorer_url || ('https://iotascan.com/mainnet/tx/' + ev.tx_digest),
            linkLabel: 'tx ↗'
          });
        });
        rows.sort(function (a, b) {
          const cmp = String(a.ts).localeCompare(String(b.ts));
          return cmp !== 0 ? cmp : (a.orderBias - b.orderBias);
        });
        return rows;
      }

      const v2CardsHtml = shownV2.map(function (tr) {
        const oid = tr.object_id || '';
        const isLive = tr.status === 'live';
        const isTest = Boolean(tr.is_likely_test || tr.status === 'burned');
        const fhcs = Array.isArray(tr.funder_holding_certificates) ? tr.funder_holding_certificates : [];
        const isFinanced = Boolean(fhcs.length > 0 || (tr.dwr_page && tr.dwr_page.financing_accepted));
        const isListed = Boolean(tr.dwr_page && tr.dwr_page.listed_on_marketplace);
        const isHighlighted = Boolean(STATE.selectedSalusTradeId && STATE.selectedSalusTradeId === oid);
        const isExpanded = Object.prototype.hasOwnProperty.call(STATE.salusExpandedTrades, oid)
          ? Boolean(STATE.salusExpandedTrades[oid])
          : (oid === defaultExpandId);
        const showPreview = Boolean(isLive && !isTest && STATE.salusPreviewIframes[oid]);
        const shortUuid = String(tr.dwr_uuid || oid).slice(0, 8);
        const cardCls = 'salus-trade-card' + (isFinanced ? ' is-financed' : '') + (isTest ? ' is-test' : '') + (isHighlighted ? ' is-highlighted' : '');

        const badgesHtml = [
          isTest
            ? '<span class="tag-badge tag-pending">' + escHtml(t('salus.badgeTest')) + '</span>'
            : '<span class="tag-badge tag-cobalt">' + escHtml(t('salus.badgeLive')) + '</span>',
          isFinanced
            ? '<span class="tag-badge tag-verified">' + escHtml(t('salus.badgeFinanced', { fhc: fhcs.length ? fhcs[0].number : 'FINANCED' })) + '</span>'
            : '',
          isListed
            ? '<span class="tag-badge tag-shared">' + escHtml(t('salus.badgeMarketplace')) + '</span>'
            : '',
          tr.custody_stage
            ? '<span class="tag-badge tag-watch">' + escHtml(t('salus.badgeCustody', { stage: tr.custody_stage })) + '</span>'
            : ''
        ].join('');

        let bodyHtml = '';
        if (isExpanded) {
          const tlRows = buildUnifiedTimelineRows(tr);
          const fhcHtml = (fhcs.length || tr.custody_stage)
            ? '<div class="salus-fhc-card">' +
                '<div class="salus-sub-label c-emerald" style="margin-bottom:4px;">' + escHtml(t('salus.fhcTitle')) + '</div>' +
                '<div class="salus-fhc-grid">' +
                  '<div><div class="salus-fhc-cell-k">' + escHtml(t('salus.fhcNumber')) + '</div><div class="salus-fhc-cell-v c-emerald">' + escHtml(fhcs.length ? fhcs[0].number : '—') + '</div></div>' +
                  '<div><div class="salus-fhc-cell-k">' + escHtml(t('salus.fhcIssued')) + '</div><div class="salus-fhc-cell-v">' + escHtml(fhcs.length && fhcs[0].issued ? fmtDateWd(fhcs[0].issued) : '—') + '</div></div>' +
                  '<div><div class="salus-fhc-cell-k">' + escHtml(t('salus.fhcStage')) + '</div><div class="salus-fhc-cell-v">' + escHtml(tr.custody_stage || '—') + '</div></div>' +
                  '<div><div class="salus-fhc-cell-k">' + escHtml(t('salus.fhcDigest')) + '</div><div class="salus-fhc-cell-v" style="font-size:11px;">' + escHtml(fhcs.length && fhcs[0].digest ? (fhcs[0].digest.slice(0, 24) + '…') : '—') + '</div></div>' +
                '</div>' +
              '</div>'
            : '';

          const iframeHtml = showPreview && tr.dwr_url
            ? '<div class="salus-iframe-wrap" id="salus-preview-' + escHtml(shortUuid) + '">' +
                '<div class="salus-iframe-bar">' +
                  '<span>' + escHtml(t('salus.previewBarNote')) + ' <strong>' + escHtml(tr.dwr_url) + '</strong></span>' +
                  '<div class="controls-row">' +
                    '<a class="iotascan-pill" href="' + escHtml(tr.dwr_url) + '" target="_blank" rel="noopener noreferrer">' + escHtml(t('salus.previewPopout')) + '</a>' +
                    '<button type="button" class="rail-action-btn" data-salus-toggle-preview="' + escHtml(oid) + '">' + escHtml(t('salus.btnHidePreview')) + '</button>' +
                  '</div>' +
                '</div>' +
                '<iframe class="salus-iframe" src="' + escHtml(tr.dwr_url) + '" loading="lazy" referrerpolicy="no-referrer" title="Salus DWR Verification Page ' + escHtml(shortUuid) + '"></iframe>' +
              '</div>'
            : '';

          bodyHtml =
            '<div class="salus-trade-body">' +
              iframeHtml +
              fhcHtml +
              '<div class="salus-sub-block">' +
                '<div class="salus-sub-label">' + escHtml(t('salus.tlTitle')) + '</div>' +
                '<div class="table-wrap">' +
                  '<table class="swiss-table compact-table">' +
                    '<thead><tr>' +
                      '<th>' + escHtml(t('salus.tlColTime')) + '</th>' +
                      '<th>' + escHtml(t('salus.tlColSrc')) + '</th>' +
                      '<th>' + escHtml(t('salus.tlColEvent')) + '</th>' +
                      '<th class="num-col">' + escHtml(t('salus.tlColGas')) + '</th>' +
                      '<th class="num-col">' + escHtml(t('salus.tlColLink')) + '</th>' +
                    '</tr></thead>' +
                    '<tbody>' +
                      tlRows.map(function (row) {
                        return (
                          '<tr>' +
                            '<td class="mono nowrap c-sec">' + escHtml(fmtUtcWd(row.ts)) + '</td>' +
                            '<td class="nowrap"><span class="tag-badge ' + (row.src === 'chain' ? 'tag-verified' : 'tag-cobalt') + '">' + escHtml(row.src === 'chain' ? t('salus.tlSrcChain') : t('salus.tlSrcApp')) + '</span></td>' +
                            '<td style="font-weight:500;">' + escHtml(row.label) + '</td>' +
                            '<td class="num-col mono nowrap c-sec">' + escHtml(row.gasStr) + '</td>' +
                            '<td class="num-col nowrap">' + (row.linkUrl ? '<a class="iotascan-pill" href="' + escHtml(row.linkUrl) + '" target="_blank" rel="noopener noreferrer">' + escHtml(row.linkLabel) + '</a>' : '—') + '</td>' +
                          '</tr>'
                        );
                      }).join('') +
                    '</tbody>' +
                  '</table>' +
                '</div>' +
              '</div>' +
              '<div class="salus-sub-block">' +
                '<div class="salus-sub-label">' + escHtml(t('salus.proofTitle')) + '</div>' +
                '<div class="salus-proof-grid">' +
                  '<div class="salus-proof-cell">' +
                    '<div class="salus-proof-k">' + escHtml(t('salus.proofObjId')) + '</div>' +
                    '<div class="salus-proof-v"><a class="iotascan-link" href="' + escHtml(tr.explorer_object_url || ('https://iotascan.com/mainnet/object/' + oid)) + '" target="_blank" rel="noopener noreferrer">' + escHtml(oid) + ' ↗</a></div>' +
                  '</div>' +
                  '<div class="salus-proof-cell">' +
                    '<div class="salus-proof-k">' + escHtml(t('salus.proofUuid')) + '</div>' +
                    '<div class="salus-proof-v">' + escHtml(tr.dwr_uuid || '—') + '</div>' +
                  '</div>' +
                  '<div class="salus-proof-cell">' +
                    '<div class="salus-proof-k">' + escHtml(t('salus.proofDoc')) + '</div>' +
                    '<div class="salus-proof-v">' + escHtml(tr.encoding_format || 'application/pdf') + ' · ' + escHtml(tr.document_digest_sri || '—') + '</div>' +
                  '</div>' +
                  '<div class="salus-proof-cell">' +
                    '<div class="salus-proof-k">' + escHtml(t('salus.proofIssuer')) + '</div>' +
                    '<div class="salus-proof-v"><a class="iotascan-link" href="https://iotascan.com/mainnet/account/' + escHtml(tr.issuer || '') + '" target="_blank" rel="noopener noreferrer">' + escHtml(shortAddr(tr.issuer)) + ' ↗</a> · <strong>' + escHtml(tr.issuer_identity || 'salus-system') + '</strong></div>' +
                  '</div>' +
                  '<div class="salus-proof-cell">' +
                    '<div class="salus-proof-k">' + escHtml(t('salus.proofHolder')) + '</div>' +
                    '<div class="salus-proof-v">' +
                      (tr.current_owner
                        ? '<a class="iotascan-link" href="https://iotascan.com/mainnet/account/' + escHtml(tr.current_owner) + '" target="_blank" rel="noopener noreferrer">' + escHtml(shortAddr(tr.current_owner)) + ' ↗</a> · '
                        : '') +
                      '<strong>' + escHtml(tr.current_owner_identity || (isTest ? 'Burned' : '—')) + '</strong>' +
                      '<div class="c-muted" style="font-size:11px;margin-top:3px;">' + escHtml(t('salus.proofHolderNote')) + '</div>' +
                    '</div>' +
                  '</div>' +
                  '<div class="salus-proof-cell">' +
                    '<div class="salus-proof-k">' + escHtml(t('salus.proofSponsor')) + ' &amp; ' + escHtml(t('salus.proofGas')) + '</div>' +
                    '<div class="salus-proof-v"><a class="iotascan-link" href="https://iotascan.com/mainnet/account/' + escHtml(st.v2_gas_sponsor || '') + '" target="_blank" rel="noopener noreferrer">' + escHtml(shortAddr(st.v2_gas_sponsor)) + ' ↗</a> · ' + escHtml(fmtDec(tr.comp_gas_burned_iota, 3) + ' IOTA burned / ' + fmtDec(tr.net_gas_iota, 4) + ' IOTA net') + '</div>' +
                  '</div>' +
                '</div>' +
              '</div>' +
            '</div>';
        }

        return (
          '<div class="' + cardCls + '" data-salus-trade-id="' + escHtml(oid) + '">' +
            '<div class="salus-trade-head">' +
              '<div class="salus-trade-id-col">' +
                '<div class="salus-trade-title-row">' +
                  '<span class="salus-trade-material">' + escHtml((tr.material || 'Metal') + ' · ' + (tr.form_type || 'Concentrate')) + '</span>' +
                  badgesHtml +
                '</div>' +
                '<div class="salus-trade-meta">' +
                  '<span>DWR <strong>' + escHtml(shortUuid) + '</strong></span>' +
                  '<span>·</span>' +
                  '<span>' + escHtml(fmtUtcWd(tr.last_updated_utc || tr.minted_at_utc)) + '</span>' +
                  '<span>·</span>' +
                  '<span>' + fmtInt(tr.tx_count) + ' TX</span>' +
                  '<span>·</span>' +
                  '<span class="c-ochre">' + escHtml(fmtDec(tr.comp_gas_burned_iota, 3) + ' IOTA') + '</span>' +
                '</div>' +
              '</div>' +
              '<div class="salus-trade-actions">' +
                '<button type="button" class="cta-btn cta-btn-sm" data-salus-toggle-trade="' + escHtml(oid) + '" aria-expanded="' + (isExpanded ? 'true' : 'false') + '">' + escHtml(isExpanded ? t('salus.btnHide') : t('salus.btnInspect')) + '</button>' +
                (isLive && !isTest && tr.dwr_url
                  ? '<a class="' + (window.innerWidth <= 640 ? 'cta-btn cta-btn-sm' : 'dossier-ext-link') + '" href="' + escHtml(tr.dwr_url) + '" target="_blank" rel="noopener noreferrer">' + escHtml(window.innerWidth <= 640 ? t('mobile.openDocument') : t('salus.btnOpenApp')) + '</a>' +
                    '<button type="button" class="rail-action-btn" data-salus-toggle-preview="' + escHtml(oid) + '" aria-expanded="' + (showPreview ? 'true' : 'false') + '">' + escHtml(showPreview ? t('salus.btnHidePreview') : (window.innerWidth <= 640 ? t('mobile.previewInline') : t('salus.btnPreviewApp'))) + '</button>'
                  : '') +
              '</div>' +
            '</div>' +
            bodyHtml +
          '</div>'
        );
      }).join('');

      // v1 Legacy Archive table filter counts & rows
      const v1OreCnt = v1Parcels.filter(function (p) { return p.form_type === 'Ore'; }).length;
      const v1ConcCnt = v1Parcels.filter(function (p) { return p.form_type === 'Concentrate'; }).length;
      const v1TfCnt = v1Parcels.filter(function (p) { return String(p.current_owner_identity || '').indexOf('tfcapital-') === 0; }).length;
      const v1PriCnt = v1Parcels.filter(function (p) { return String(p.current_owner_identity || '').indexOf('pri-') === 0; }).length;
      const v1Flt = STATE.salusV1Filter || 'all';
      const filteredV1 = v1Parcels.filter(function (p) {
        if (v1Flt === 'ore') return p.form_type === 'Ore';
        if (v1Flt === 'conc') return p.form_type === 'Concentrate';
        if (v1Flt === 'tf') return String(p.current_owner_identity || '').indexOf('tfcapital-') === 0;
        if (v1Flt === 'pri') return String(p.current_owner_identity || '').indexOf('pri-') === 0;
        return true;
      });

      salusLedgerSectionHtml =
        '<div class="salus-ledger-section" id="salus-trade-ledger">' +
          '<div class="sec-head" style="margin-bottom:16px;">' +
            '<div>' +
              '<div class="sec-kicker">' + escHtml(t('salus.kicker')) + '</div>' +
              '<h2 class="sec-title" style="font-size:21px;">' + escHtml(t('salus.title')) + '</h2>' +
              '<div class="rw-sub-desc" style="margin-top:4px;">' + escHtml(t('salus.sub')) + '</div>' +
            '</div>' +
            '<div class="salus-subscribe-bar">' +
              '<a class="dossier-ext-link" href="./feeds/salus-trades.xml" target="_blank" rel="noopener noreferrer">' + escHtml(t('salus.atomFeed')) + '</a>' +
              '<a class="dossier-ext-link" href="./feeds/salus-trades.json" target="_blank" rel="noopener noreferrer">' + escHtml(t('salus.jsonFeed')) + '</a>' +
              '<button type="button" class="rail-action-btn" id="btn-salus-copy-rss" data-copy-feed="rss" data-copy-status-id="salus-ledger-copy-status">' + escHtml(t('salus.copyRss')) + '</button>' +
              '<span class="copy-confirm-pill" id="salus-ledger-copy-status" hidden>' + escHtml(t('salus.copied')) + '</span>' +
            '</div>' +
          '</div>' +

          /* 4-Cell Verified On-Chain KPI Strip */
          '<div class="scorecard-grid-4" id="salus-kpi-strip">' +
            '<div class="score-card accent-cobalt">' +
              '<div class="score-kicker">' + escHtml(t('salus.kpi1Lbl')) + '</div>' +
              '<div class="score-val c-cobalt">' + fmtInt(sum.total_mainnet_nfts_all_time || 33) + '<span class="score-unit">NFTS</span></div>' +
              '<div class="score-sub">' + escHtml(t('salus.kpi1Sub', { v2Live: fmtInt(sum.v2_live_nfts), v1Live: fmtInt(sum.v1_legacy_live_nfts), v2Burned: fmtInt(sum.v2_burned_nfts) })) + '</div>' +
            '</div>' +
            '<div class="score-card accent-emerald">' +
              '<div class="score-kicker">' + escHtml(t('salus.kpi2Lbl')) + '</div>' +
              '<div class="score-val c-emerald">' + fmtInt(sum.v2_fhc_issued_count || 0) + '<span class="score-unit">FHC</span></div>' +
              '<div class="score-sub">' + escHtml(t('salus.kpi2Sub', { fin: fmtInt(sum.v2_financed_count), fhc: firstFhcNum })) + '</div>' +
            '</div>' +
            '<div class="score-card accent-ochre">' +
              '<div class="score-kicker">' + escHtml(t('salus.kpi3Lbl')) + '</div>' +
              '<div class="score-val c-ochre">100%</div>' +
              '<div class="score-sub">' + escHtml(t('salus.kpi3Sub', { comp: fmtDec(sum.v2_comp_gas_burned_iota || 0, 3) + ' IOTA', net: fmtDec(sum.v2_net_gas_iota || 0, 4) + ' IOTA', tx: fmtInt(sum.v2_total_txs) })) + '</div>' +
            '</div>' +
            '<div class="score-card accent-teal">' +
              '<div class="score-kicker">' + escHtml(t('salus.kpi4Lbl')) + '</div>' +
              '<div class="score-val" style="font-size:17px;">' + escHtml(fmtUtcWd(sum.v2_last_activity_utc)) + '</div>' +
              '<div class="score-sub">' + escHtml(t('salus.kpi4Sub')) + '</div>' +
            '</div>' +
          '</div>' +

          /* Honest Company-Reported Context Strip */
          '<div class="salus-context-box" id="salus-company-context">' +
            '<div class="salus-context-head">' +
              '<span class="mono c-cobalt" style="font-size:11px;font-weight:600;letter-spacing:0.06em;">' + escHtml(t('salus.ctxBadge')) + '</span>' +
              (ctx.source_url ? '<a class="iotascan-pill" href="' + escHtml(ctx.source_url) + '" target="_blank" rel="noopener noreferrer">' + escHtml(t('salus.ctxSourceLink')) + '</a>' : '') +
            '</div>' +
            '<div>' + escHtml(t('salus.ctxBody', {
              vol: fmtCompactUsd(ctx.reported_volume_usd_min || 5000000),
              commodities: (ctx.commodities || ['Tantalum', 'Tin', 'Niobium']).join(', '),
              trades: fmtInt(ctx.reported_trades_count || 80),
              total: fmtInt(sum.total_mainnet_nfts_all_time || 33),
              v1: fmtInt(sum.v1_legacy_live_nfts || 30),
              v2: fmtInt(sum.v2_total_nfts || 3)
            })) + '</div>' +
            '<div class="salus-context-privacy">' + escHtml(t('salus.ctxPrivacyNote')) + '</div>' +
          '</div>' +

          /* Trade History Chart Container */
          (salusChartSvg
            ? '<div class="salus-timeline-chart-card">' +
                '<div class="tier2-top" style="margin-bottom:8px;">' +
                  '<div>' +
                    '<div class="sec-kicker" style="margin-bottom:2px;">' + escHtml(t('salus.chartKicker')) + '</div>' +
                    '<div class="mono" style="font-size:11px;font-weight:500;color:#000000;">' + escHtml(t('salus.chartTitle', { total: fmtInt(sum.total_mainnet_nfts_all_time || 33) })) + '</div>' +
                  '</div>' +
                '</div>' +
                '<div id="salus-trade-timeline-chart">' + salusChartSvg + '</div>' +
                '<div class="chart-footnote"><span>' + escHtml(t('salus.chartNote')) + '</span></div>' +
              '</div>'
            : '<div id="salus-trade-timeline-chart"></div>') +

          /* Live Salus v2 Trade Cards & Deep Inspector */
          '<div id="salus-v2-trades">' +
            '<div class="salus-v2-toolbar">' +
              '<div class="salus-v2-title">' + escHtml(t('salus.v2Title')) + '</div>' +
              '<div class="seg-toggle seg-toggle-sm" role="group" aria-label="Salus v2 trade filter" id="salus-v2-filter-toggle">' +
                '<button type="button" class="seg-btn ' + (!STATE.salusShowTest ? 'active' : '') + '" data-salus-v2-filter="live">' + escHtml(t('salus.filterLive', { n: liveV2.length })) + '</button>' +
                '<button type="button" class="seg-btn ' + (STATE.salusShowTest ? 'active' : '') + '" data-salus-v2-filter="all">' + escHtml(t('salus.filterAll', { n: allV2.length })) + '</button>' +
              '</div>' +
            '</div>' +
            v2CardsHtml +
          '</div>' +

          /* Salus v1 Legacy Archive */
          '<div class="salus-v1-box" id="salus-v1-archive">' +
            '<div class="salus-v2-title" style="margin-bottom:4px;">' + escHtml(t('salus.v1Title', { n: fmtInt(v1.live_nfts || v1Parcels.length) })) + '</div>' +
            '<div style="font-size:12px;color:#4A4A4A;line-height:1.5;">' + escHtml(t('salus.v1Sub', {
              start: fmtDateOnly(v1.first_mint_utc || '2025-09-26'),
              end: (v1.date_range_utc && v1.date_range_utc[1]) || '2026-04-14',
              pkgs: fmtInt(v1.packages_by_deployer || 60),
              lastTx: fmtDateOnly(v1.last_transfer_utc || '2026-07-22'),
              n: fmtInt(v1.live_nfts || v1Parcels.length)
            })) + '</div>' +
            (genP
              ? '<div class="salus-genesis-card">' +
                  '<div>' +
                    '<div style="display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:4px;">' +
                      '<span class="tag-badge tag-hft">' + escHtml(t('salus.v1GenesisBadge')) + '</span>' +
                      '<strong style="font-size:13.5px;">' + escHtml(t('salus.v1GenesisTitle', { ref: genP.ref_code || 'TA-250530-PRI.001', mat: genP.material || 'Tantalum', form: genP.form_type || 'Concentrate', weight: fmtDec(genP.net_weight_kg || 474.5, 1) })) + '</strong>' +
                    '</div>' +
                    '<div class="mono c-sec" style="font-size:11px;">' + escHtml(t('salus.v1GenesisMeta', { date: fmtDateWd(genP.date_created_utc || '2025-09-25') })) + '</div>' +
                  '</div>' +
                  '<a class="iotascan-pill" href="' + escHtml(genP.explorer_object_url || ('https://iotascan.com/mainnet/object/' + genP.object_id)) + '" target="_blank" rel="noopener noreferrer">iotascan ↗</a>' +
                '</div>'
              : '') +
            '<div class="salus-v1-pills">' +
              '<span class="salus-v1-pill"><strong>' + fmtInt(v1.live_nfts || 30) + '</strong> Live v1 NFTs</span>' +
              '<span class="salus-v1-pill"><strong>' + fmtInt(v1OreCnt) + '</strong> Metal Ore · <strong>' + fmtInt(v1ConcCnt - 1) + '</strong> Metal Concentrate · <strong>1</strong> Tantalum Concentrate</span>' +
              '<span class="salus-v1-pill"><strong>' + fmtInt(v1TfCnt) + '</strong> tfcapital-… · <strong>' + fmtInt(v1PriCnt) + '</strong> pri-…</span>' +
            '</div>' +
            '<div class="salus-v1-toolbar">' +
              '<button type="button" class="rail-action-btn" id="btn-salus-v1-toggle" aria-expanded="' + (STATE.salusV1Expanded ? 'true' : 'false') + '">' + escHtml(STATE.salusV1Expanded ? t('salus.v1BtnHide') : t('salus.v1BtnShow', { n: v1Parcels.length })) + '</button>' +
              (STATE.salusV1Expanded
                ? '<div class="seg-toggle seg-toggle-sm" role="group" aria-label="Salus v1 parcel filter" id="salus-v1-filter-toggle">' +
                    '<button type="button" class="seg-btn ' + (v1Flt === 'all' ? 'active' : '') + '" data-salus-v1-filter="all">' + escHtml(t('salus.v1FilterAll', { n: v1Parcels.length })) + '</button>' +
                    '<button type="button" class="seg-btn ' + (v1Flt === 'ore' ? 'active' : '') + '" data-salus-v1-filter="ore">' + escHtml(t('salus.v1FilterOre', { n: v1OreCnt })) + '</button>' +
                    '<button type="button" class="seg-btn ' + (v1Flt === 'conc' ? 'active' : '') + '" data-salus-v1-filter="conc">' + escHtml(t('salus.v1FilterConc', { n: v1ConcCnt })) + '</button>' +
                    '<button type="button" class="seg-btn ' + (v1Flt === 'tf' ? 'active' : '') + '" data-salus-v1-filter="tf">' + escHtml(t('salus.v1FilterTf', { n: v1TfCnt })) + '</button>' +
                    '<button type="button" class="seg-btn ' + (v1Flt === 'pri' ? 'active' : '') + '" data-salus-v1-filter="pri">' + escHtml(t('salus.v1FilterPri', { n: v1PriCnt })) + '</button>' +
                  '</div>'
                : '') +
            '</div>' +
            (STATE.salusV1Expanded
              ? '<div class="table-wrap" style="margin-top:12px;">' +
                  '<table class="swiss-table compact-table" id="salus-v1-parcels-table">' +
                    '<thead><tr>' +
                      '<th>' + escHtml(t('salus.v1ColIdx')) + '</th>' +
                      '<th>' + escHtml(t('salus.v1ColRef')) + '</th>' +
                      '<th>' + escHtml(t('salus.v1ColMat')) + '</th>' +
                      '<th>' + escHtml(t('salus.v1ColDate')) + '</th>' +
                      '<th>' + escHtml(t('salus.v1ColHolder')) + '</th>' +
                      '<th class="num-col">' + escHtml(t('salus.v1ColExplorer')) + '</th>' +
                    '</tr></thead>' +
                    '<tbody>' +
                      filteredV1.map(function (vp) {
                        const isGen = vp.parcel_index === 1;
                        return (
                          '<tr>' +
                            '<td class="mono c-muted">#' + fmtInt(vp.parcel_index) + '</td>' +
                            '<td class="mono nowrap" style="font-weight:' + (isGen ? '600' : '400') + ';">' + escHtml(vp.ref_code || (vp.dwr_uuid ? vp.dwr_uuid.slice(0, 13) + '…' : tinyAddr(vp.object_id))) + '</td>' +
                            '<td class="nowrap">' + escHtml((vp.material || 'Metal') + ' · ' + (vp.form_type || 'Ore')) + (vp.net_weight_kg != null ? ' <strong class="mono c-ochre">(' + fmtDec(vp.net_weight_kg, 1) + ' kg)</strong>' : '') + '</td>' +
                            '<td class="mono nowrap c-sec">' + escHtml(fmtDateWd(vp.date_created_utc)) + '</td>' +
                            '<td class="mono nowrap c-sec" style="font-size:11px;">' + escHtml(String(vp.current_owner_identity || '—').slice(0, 18) + '…') + '</td>' +
                            '<td class="num-col nowrap"><a class="iotascan-pill" href="' + escHtml(vp.explorer_object_url || ('https://iotascan.com/mainnet/object/' + vp.object_id)) + '" target="_blank" rel="noopener noreferrer">nft ↗</a></td>' +
                          '</tr>'
                        );
                      }).join('') +
                    '</tbody>' +
                  '</table>' +
                '</div>'
              : '') +
          '</div>' +
        '</div>';
    }

    const plate = DOSSIER_PLATES[e.id] || null;
    const isSalusDossier = e.id === 'salus-platform';
    const isJumboDossier = e.id === 'jumbo-block';

    const dossierActivitySectionHtml =
      '<div class="section-block compact-gap" id="dossier-activity-section">' +
        '<div class="sec-head">' +
          '<div>' +
            '<div class="sec-kicker">' + escHtml(t('realworld.dossier.chartKicker')) + '</div>' +
            '<h2 class="sec-title">' + escHtml(t(isCum ? 'realworld.dossier.chartTitleCum' : 'realworld.dossier.chartTitleDaily', { winLabel: dWinLabel })) + '</h2>' +
          '</div>' +
          '<div class="sec-right controls-row">' +
            '<div class="seg-toggle" role="group" aria-label="Dossier display mode" id="dossier-mode-toggle">' +
              '<button type="button" class="seg-btn ' + (!isCum ? 'active' : '') + '" data-dossier-mode="daily">' + escHtml(t('overview.modeDaily')) + '</button>' +
              '<button type="button" class="seg-btn ' + (isCum ? 'active' : '') + '" data-dossier-mode="cumulative">' + escHtml(t('overview.modeCumulative')) + '</button>' +
            '</div>' +
            '<div class="seg-toggle" role="group" aria-label="Dossier activity window" id="dossier-win-toggle">' +
              '<button type="button" class="seg-btn ' + (dWin === '30d' ? 'active' : '') + '" data-dossier-win="30d">' + escHtml(fmtWinBadgeLocalized('30d')) + '</button>' +
              '<button type="button" class="seg-btn ' + (dWin === '90d' ? 'active' : '') + '" data-dossier-win="90d">' + escHtml(fmtWinBadgeLocalized('90d')) + '</button>' +
              '<button type="button" class="seg-btn ' + (dWin === '180d' ? 'active' : '') + '" data-dossier-win="180d">' + escHtml(fmtWinBadgeLocalized('180d')) + '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="chart-card" id="dossier-activity-chart">' +
          (hasChartActivity
            ? '<div class="tier2-top">' +
                '<div class="mono" style="font-size:11px;letter-spacing:0.05em;color:#525252;">' + escHtml(chartData.dates[0]) + ' → ' + escHtml(chartData.dates[chartData.dates.length - 1]) + ' · ' + chartData.dates.length + ' ' + escHtml(t('parity.completeDays').toUpperCase()) + ' · ' + fmtInt(winTxSum) + ' TX</div>' +
              '</div>' +
              window.IOTA_CHARTS.renderEntityDailyChart(chartData.dates, chartData.values, {
                color: chartColor,
                mode: STATE.dossierMode,
                lang: STATE.lang,
                dailySplit: chartData.dailySplit,
                referenceLine: (anchorTel && anchorTel.expected_daily_tx > 0)
                  ? {
                      value: anchorTel.expected_daily_tx,
                      label: (STATE.lang === 'de' ? 'SOLL ' : 'EXPECTED ') + fmtInt(anchorTel.expected_daily_tx) + ' TX/D (' + fmtInt(anchorTel.active_verified_plants || 1) + (STATE.lang === 'de' ? ' ANLAGE)' : ' PLANT)'),
                      color: '#1E40AF'
                    }
                  : null
              })
            : '<div class="editorial-footnote" style="margin-top:0;">' +
                escHtml(totAll > 0
                  ? t('realworld.dossier.chartEmptyHistorical', { winLabel: dWinLabel, start: chartData.dates[0] || '—', end: chartData.dates[chartData.dates.length - 1] || '—', all: fmtInt(totAll), last: fmtDateOnly(e.last_active_utc) })
                  : t('realworld.dossier.chartEmptyWatchlist')) +
              '</div>') +
        '</div>' +
      '</div>';

    const dossierHtrId = isSalusDossier ? 'dossier-salus' : (isJumboDossier ? 'dossier-jumbo' : ('dossier-' + e.id));
    const dossierHtrTake = isSalusDossier ? t('w7.htr.dossierSalusTake') : (isJumboDossier ? t('w7.htr.dossierJumboTake') : t('w7.htr.dossierGenericTake'));
    const dossierHtrBody = isSalusDossier ? t('w7.htr.dossierSalusBody') : (isJumboDossier ? t('w7.htr.dossierJumboBody') : t('w7.htr.dossierGenericBody'));

    const techDrawerBodyHtml =
      '<div class="dossier-card" style="margin-bottom:20px;">' +
        '<div class="dossier-card-head">' +
          '<span>' + escHtml(t('realworld.dossier.attributionHeading')) + '</span>' +
          '<span class="tag-badge tag-watch tip-trigger" tabindex="0"' + buildTipAttrs(attrTipAll.title, attrTipAll.rows, attrTipAll.note) + '>' + escHtml(formatTrackingMode(e.tracking_mode)) + '</span>' +
        '</div>' +
        '<p class="dossier-body">' + sanitizeProseBackticks(rm.attribution_method || e.short_description) + '</p>' +
      '</div>' +
      (showSplitBox
        ? '<div class="split-attribution-box" id="dossier-split-box" style="margin-bottom:22px;">' +
            '<div class="mono tip-trigger" tabindex="0" style="font-size:11px;letter-spacing:0.06em;color:#525252;font-weight:600;"' + buildTipAttrs(attrTipAll.title, attrTipAll.rows, attrTipAll.note) + '>' + escHtml(t('realworld.dossier.splitTitle')) + '</div>' +
            '<div class="split-bar">' +
              (dedPct > 0 ? '<div class="split-seg-ded" style="width:' + dedPct.toFixed(2) + '%;"></div>' : '') +
              (srPct > 0 ? '<div class="split-seg-sr" style="width:' + srPct.toFixed(2) + '%;"></div>' : '') +
            '</div>' +
            '<div class="split-cols-3">' +
              '<div><div class="mono c-muted" style="font-size:11px;">' + escHtml(t('realworld.dossier.splitDedicated')) + '</div><div class="mono c-emerald" style="font-size:15px;font-weight:600;">' + fmtInt(dedAll) + ' TX <span style="font-weight:400;font-size:11px;color:#525252;">(' + fmtDec(dedPct, 1) + '%)</span></div><div class="mono c-muted" style="font-size:11px;">180D: ' + fmtInt(e.dedicated_tx_180d || 0) + ' · 30D: ' + fmtInt(e.dedicated_tx_30d || 0) + '</div></div>' +
              '<div><div class="mono c-muted" style="font-size:11px;">' + escHtml(t('realworld.dossier.splitShared')) + '</div><div class="mono c-cobalt" style="font-size:15px;font-weight:600;">' + fmtInt(srAll) + ' TX <span style="font-weight:400;font-size:11px;color:#525252;">(' + fmtDec(srPct, 1) + '%)</span></div><div class="mono c-muted" style="font-size:11px;">180D: ' + fmtInt(e.shared_rail_tx_180d || 0) + ' · 30D: ' + fmtInt(e.shared_rail_tx_30d || 0) + '</div></div>' +
              '<div><div class="mono c-muted" style="font-size:11px;">' + escHtml(t('realworld.dossier.splitTotal')) + '</div><div class="mono" style="font-size:15px;font-weight:600;">' + fmtInt(totAll) + ' TX</div><div class="mono c-muted" style="font-size:11px;">180D: ' + fmtInt(e.tx_180d || 0) + ' · 30D: ' + fmtInt(e.tx_30d || 0) + '</div></div>' +
            '</div>' +
          '</div>'
        : '') +
      (isSalusDossier ? dossierActivitySectionHtml : '') +
      (hasBreakdownSection
        ? '<div class="section-block compact-gap" id="dossier-breakdown-section" style="margin-top:22px;">' +
            '<div class="sec-head">' +
              '<div><div class="sec-kicker">' + escHtml(t('realworld.dossier.breakdownKicker')) + '</div><h3 class="sec-title" style="font-size:21px;">' + escHtml(t('realworld.dossier.breakdownTitle')) + '</h3></div>' +
              (e.unique_senders_all != null
                ? '<div class="sec-right"><span>' + escHtml(t('realworld.dossier.sendersUniqMeta', { all: fmtInt(e.unique_senders_all), d90: fmtInt(e.unique_senders_90d || 0), d30: fmtInt(e.unique_senders_30d || 0) })) + '</span></div>'
                : '') +
            '</div>' +
            (pkgBreakdown.length
              ? '<div class="rw-subsection" style="margin-top:0;">' +
                  '<div class="rw-sub-head accent-cobalt"><div class="rw-sub-title">' + escHtml(t('realworld.dossier.pkgTableTitle', { n: pkgBreakdown.length })) + '</div></div>' +
                  '<div class="table-wrap">' +
                    '<table class="swiss-table" id="dossier-pkg-breakdown-table">' +
                      '<thead><tr>' +
                        '<th>' + escHtml(t('realworld.dossier.pkgColName')) + '</th>' +
                        '<th class="num-col">' + escHtml(t('realworld.dossier.pkgCol30d')) + '</th>' +
                        '<th class="num-col">' + escHtml(t('realworld.dossier.pkgColAll')) + '</th>' +
                        '<th class="num-col">' + escHtml(t('realworld.dossier.pkgColShare')) + '</th>' +
                        '<th class="num-col">' + escHtml(t('realworld.dossier.pkgColGas')) + '</th>' +
                        '<th class="num-col">' + escHtml(t('realworld.dossier.pkgColLink')) + '</th>' +
                      '</tr></thead>' +
                      '<tbody>' +
                        pkgBreakdown.map(function (pb) {
                          const url = pb.iotascan_url || (pb.package_id ? 'https://iotascan.com/mainnet/object/' + pb.package_id : null);
                          const sh = totAll > 0 ? (Number(pb.tx_all || 0) / totAll) * 100 : 0;
                          const isSr = pb.kind === 'shared_rail';
                          const isSummary = pb.kind === 'dedicated_summary';
                          const isSalusV2 = e.id === 'salus-platform' && pb.version === 2;
                          const pkgTagCls = isSr ? 'tag-shared' : isSummary ? 'tag-watch' : isSalusV2 ? 'tag-cobalt' : 'tag-verified';
                          const pkgTagLbl = isSr ? 'SHARED RAIL' : isSummary ? 'BATCH SUMMARY' : isSalusV2 ? 'SALUS v2 · SPONSORED' : ('DEDICATED' + (pb.version != null ? ' v' + pb.version : ''));
                          return (
                            '<tr>' +
                              '<td><div class="proto-name" style="font-size:12.5px;"><span>' + escHtml(pb.label || shortAddr(pb.package_id)) + '</span><span class="tag-badge ' + pkgTagCls + '">' + escHtml(pkgTagLbl) + '</span></div>' +
                                (pb.package_id ? '<div class="mono c-muted" style="font-size:11px;margin-top:2px;">' + escHtml(shortAddr(pb.package_id)) + '</div>' : '') + '</td>' +
                              '<td class="num-col mono nowrap">' + fmtInt(pb.tx_30d) + '</td>' +
                              '<td class="num-col mono nowrap" style="font-weight:500;">' + fmtInt(pb.tx_all) + '</td>' +
                              '<td class="num-col mono nowrap c-sec">' + (sh > 0 && sh < 0.01 ? '&lt;0.01%' : fmtDec(sh, 1) + '%') + '</td>' +
                              '<td class="num-col mono nowrap c-ochre">' + escHtml(fmtBurnIota(pb.gas_all_iota)) + '</td>' +
                              '<td class="num-col nowrap">' + (url ? '<a class="iotascan-pill" href="' + escHtml(url) + '" target="_blank" rel="noopener noreferrer">iotascan ↗</a>' : '<span class="mono c-muted">—</span>') + '</td>' +
                            '</tr>'
                          );
                        }).join('') +
                      '</tbody>' +
                    '</table>' +
                  '</div>' +
                '</div>'
              : '') +
            (topSenders.length
              ? '<div class="rw-subsection" style="margin-top:24px;">' +
                  '<div class="rw-sub-head accent-emerald"><div class="rw-sub-title">' + escHtml(t('realworld.dossier.sendersTableTitle')) + '</div><div class="rw-sub-meta">TOP ' + topSenders.length + ' ACTIVE WALLETS</div></div>' +
                  '<div class="table-wrap">' +
                    '<table class="swiss-table" id="dossier-top-senders-table">' +
                      '<thead><tr>' +
                        '<th>' + escHtml(t('realworld.dossier.sColAddr')) + '</th>' +
                        '<th class="num-col">' + escHtml(t('realworld.dossier.sCol90d')) + '</th>' +
                        '<th class="num-col">' + escHtml(t('realworld.dossier.sColAll')) + '</th>' +
                        '<th class="num-col">' + escHtml(t('realworld.dossier.sColShare')) + '</th>' +
                        '<th class="num-col">' + escHtml(t('realworld.dossier.sColGas')) + '</th>' +
                        '<th class="num-col">' + escHtml(t('realworld.dossier.sColSpon')) + '</th>' +
                        '<th class="num-col">' + escHtml(t('realworld.dossier.pkgColLink')) + '</th>' +
                      '</tr></thead>' +
                      '<tbody>' +
                        topSenders.map(function (s) {
                          const url = s.iotascan_url || ('https://iotascan.com/mainnet/account/' + s.address);
                          return (
                            '<tr>' +
                              '<td class="mono" style="font-size:11.5px;font-weight:500;">' + escHtml(shortAddr(s.address)) + '</td>' +
                              '<td class="num-col mono nowrap">' + fmtInt(s.tx_90d) + '</td>' +
                              '<td class="num-col mono nowrap" style="font-weight:500;">' + fmtInt(s.tx_all) + '</td>' +
                              '<td class="num-col mono nowrap c-sec">' + fmtDec(s.share_all_pct, 2) + '%</td>' +
                              '<td class="num-col mono nowrap c-ochre">' + escHtml(fmtBurnIota(s.gas_all_iota)) + '</td>' +
                              '<td class="num-col mono nowrap c-emerald">' + fmtDec(s.sponsored_all_pct, 1) + '%</td>' +
                              '<td class="num-col nowrap"><a class="iotascan-pill" href="' + escHtml(url) + '" target="_blank" rel="noopener noreferrer">iotascan ↗</a></td>' +
                            '</tr>'
                          );
                        }).join('') +
                      '</tbody>' +
                    '</table>' +
                  '</div>' +
                '</div>'
              : '') +
          '</div>'
        : '') +
      '<div class="section-block compact-gap" id="dossier-proofs-section" style="margin-top:24px;">' +
        '<div class="sec-head">' +
          '<div><div class="sec-kicker">' + escHtml(t('realworld.dossier.proofsKicker')) + '</div><h3 class="sec-title" style="font-size:21px;">' + escHtml(t('realworld.dossier.proofsTitle')) + '</h3></div>' +
          (rm.dynamic_packages_tracked ? '<div class="sec-right"><span class="tag-badge tag-verified">' + escHtml(t('realworld.dossier.dynamicBatchBadge', { n: fmtInt(rm.dynamic_packages_tracked) })) + '</span></div>' : '') +
        '</div>' +
        '<div class="proofs-grid-2">' +
          '<div class="dossier-card">' +
            '<div class="dossier-card-head"><span>' + escHtml(t('realworld.dossier.packagesHead', { n: packages.length })) + '</span></div>' +
            (packages.length
              ? '<div class="proof-list">' +
                  visiblePkgs.map(function (p) {
                    const url = 'https://iotascan.com/mainnet/object/' + p.address;
                    const mods = (p.modules || []).join(', ');
                    return (
                      '<div class="proof-row">' +
                        '<div><div><a class="iotascan-link" href="' + escHtml(url) + '" target="_blank" rel="noopener noreferrer">' + escHtml(shortAddr(p.address)) + ' ↗</a>' +
                          (p.version != null ? ' <span class="tag-badge tag-watch" style="margin-left:6px;">v' + escHtml(p.version) + '</span>' : '') + '</div>' +
                          '<div class="proof-meta">' + escHtml(p.role || '') + (mods ? ' · <span class="mono" style="font-size:11px;">' + escHtml(mods) + '</span>' : '') + '</div></div>' +
                        '<a class="iotascan-pill" href="' + escHtml(url) + '" target="_blank" rel="noopener noreferrer">iotascan ↗</a>' +
                      '</div>'
                    );
                  }).join('') +
                '</div>' +
                (hasExtraPkgs
                  ? '<button type="button" class="expand-pkgs-btn" id="btn-toggle-all-pkgs">' + escHtml(STATE.dossierShowAllPkgs ? t('realworld.dossier.hideExtraPkgs') : t('realworld.dossier.showAllPkgs', { n: packages.length })) + '</button>'
                  : '')
              : '<div class="mono c-muted" style="font-size:11.5px;padding:6px 0;">' + escHtml(t('realworld.dossier.noProofsYet')) + '</div>') +
            (controllerRows.length
              ? '<div class="dossier-card-head" style="margin-top:20px;"><span>' + escHtml(t('realworld.dossier.deployersHead')) + '</span></div>' +
                '<div class="proof-list">' +
                  controllerRows.map(function (c) {
                    return (
                      '<div class="proof-row">' +
                        '<div><span class="tag-badge ' + c.cls + '" style="margin-right:6px;">' + escHtml(c.tag) + '</span>' +
                          '<a class="iotascan-link" href="' + escHtml(c.url) + '" target="_blank" rel="noopener noreferrer">' + escHtml(shortAddr(c.addr)) + ' ↗</a></div>' +
                        '<a class="iotascan-pill" href="' + escHtml(c.url) + '" target="_blank" rel="noopener noreferrer">iotascan ↗</a>' +
                      '</div>'
                    );
                  }).join('') +
                '</div>'
              : '') +
          '</div>' +
          '<div class="dossier-card">' +
            (keyObjects.length
              ? '<div class="dossier-card-head"><span>' + escHtml(t('realworld.dossier.objectsHead', { n: keyObjects.length })) + '</span></div>' +
                '<div class="proof-list">' +
                  keyObjects.map(function (obj) {
                    const url = 'https://iotascan.com/mainnet/object/' + obj.object_id;
                    return (
                      '<div class="proof-row">' +
                        '<div><div style="font-family:var(--sans);font-weight:500;color:#000000;font-size:12.5px;">' + escHtml(obj.label) + '</div>' +
                          '<div style="margin-top:2px;"><a class="iotascan-link" href="' + escHtml(url) + '" target="_blank" rel="noopener noreferrer">' + escHtml(shortAddr(obj.object_id)) + ' ↗</a></div></div>' +
                        '<a class="iotascan-pill" href="' + escHtml(url) + '" target="_blank" rel="noopener noreferrer">iotascan ↗</a>' +
                      '</div>'
                    );
                  }).join('') +
                '</div>'
              : '') +
            '<div class="dossier-card-head"' + (keyObjects.length ? ' style="margin-top:20px;"' : '') + '><span>' + escHtml(t('realworld.dossier.sampleTxHead', { n: sampleTxs.length })) + '</span></div>' +
            (sampleTxs.length
              ? '<div class="proof-list">' +
                  sampleTxs.map(function (tx) {
                    const url = 'https://iotascan.com/mainnet/tx/' + tx.digest;
                    return (
                      '<div class="proof-row">' +
                        '<div><div style="font-family:var(--sans);font-weight:500;color:#000000;font-size:12.5px;">' + escHtml(tx.label) + '</div>' +
                          '<div style="margin-top:2px;"><a class="iotascan-link" href="' + escHtml(url) + '" target="_blank" rel="noopener noreferrer">' + escHtml(shortDigest(tx.digest)) + ' ↗</a>' +
                            (tx.date_utc ? ' <span class="mono c-muted" style="font-size:11px;margin-left:6px;">' + escHtml(fmtDateWd(tx.date_utc)) + '</span>' : '') + '</div></div>' +
                        '<a class="iotascan-pill" href="' + escHtml(url) + '" target="_blank" rel="noopener noreferrer">tx ↗</a>' +
                      '</div>'
                    );
                  }).join('') +
                '</div>'
              : '<div class="mono c-muted" style="font-size:11.5px;padding:6px 0;">—</div>') +
          '</div>' +
        '</div>' +
      '</div>';

    const rawStoryText = String(rm.long_description || e.short_description || '');
    const storyIsLong = rawStoryText.length > 220;
    const isDe = STATE.lang === 'de';
    const shortWhat = String(e.short_description || rm.use_case || '').split(/(?<=[.!?])\s+/)[0] || e.name;
    const execBullet1 = sanitizeProseBackticks(shortWhat);
    const execBullet2 = totAll > 0
      ? escHtml(isDe
          ? ('Aktivität: ' + tx30Str + ' TX (' + fmtWinBadgeLocalized('30d') + ') · ' + tx90Str + ' TX (' + fmtWinBadgeLocalized('90d') + ') · ' + gasAllStr + ' Gas-Burn · ' + spon30Str + ' gaslos.')
          : ('Activity: ' + tx30Str + ' TX (' + fmtWinBadgeLocalized('30d') + ') · ' + tx90Str + ' TX (' + fmtWinBadgeLocalized('90d') + ') · ' + gasAllStr + ' total burn · ' + spon30Str + ' gasless.'))
      : escHtml(isDe
          ? ('Status: Auf der Mainnet-Beobachtungsliste — noch keine bestätigte Produktions-TX erfasst.')
          : ('Status: On mainnet watchlist — awaiting first verified production transaction on-chain.'));
    const execBullet3 = escHtml(isDe
      ? ('Verifizierung: ' + formatTrackingMode(e.tracking_mode) + (srAll > 0 ? (' (' + fmtDec(srPct, 1) + '% Shared Rail)') : '') + ' · ' + fmtInt(packages.length) + ' Move-Paket(e) · Zuletzt aktiv ' + fmtDateOnly(e.last_active_utc) + '.')
      : ('Verification: ' + formatTrackingMode(e.tracking_mode) + (srAll > 0 ? (' (' + fmtDec(srPct, 1) + '% shared rail)') : '') + ' · ' + fmtInt(packages.length) + ' Move package(s) · Last active ' + fmtDateOnly(e.last_active_utc) + '.'));

    const dossierExecBriefHtml =
      '<div class="dossier-exec-brief" id="dossier-exec-brief">' +
        '<div class="dossier-exec-kicker">' + escHtml(t('mobile.execBriefTitle')) + '</div>' +
        '<ul class="dossier-exec-list">' +
          '<li>' + execBullet1 + '</li>' +
          '<li>' + execBullet2 + '</li>' +
          '<li>' + execBullet3 + '</li>' +
        '</ul>' +
      '</div>';

    const dossierJumpItems = isSalusDossier
      ? [
          { label: t('mobile.jumpOverview'), target: '#dossier-focus-kpis' },
          { label: t('mobile.jumpTrades'), target: '#salus-trade-ledger' },
          { label: t('mobile.jumpChart'), target: '#salus-trade-timeline-chart' },
          { label: t('mobile.jumpTech'), target: '#dossier-tech-audit-drawer', openDrawer: 'dossier-tech-' + e.id }
        ]
      : isJumboDossier
        ? [
            { label: t('mobile.jumpOverview'), target: '#dossier-focus-kpis' },
            { label: t('mobile.jumpChart'), target: '#dossier-activity-section' },
            { label: t('mobile.jumpLedger'), target: '#jb-plants-table' },
            { label: t('mobile.jumpTech'), target: '#dossier-tech-audit-drawer', openDrawer: 'dossier-tech-' + e.id }
          ]
        : [
            { label: t('mobile.jumpOverview'), target: '#dossier-focus-kpis' },
            { label: t('mobile.jumpChart'), target: '#dossier-activity-section' },
            { label: t('mobile.jumpTech'), target: '#dossier-tech-audit-drawer', openDrawer: 'dossier-tech-' + e.id }
          ];

    panel.innerHTML =
      '<div class="section-block" id="entity-dossier-view" data-dossier-id="' + escHtml(e.id) + '">' +
        /* STAGE 01: EDITORIAL STORY BANNER + PLAIN-LANGUAGE OVERVIEW + 3 FOCUS KPIs (R07-A) */
        '<div class="dossier-stage-label">' + escHtml(t('w7.dossierStage1')) + '</div>' +
        renderHeroPlateHtml(plate) +
        '<div class="dossier-hero" style="margin-bottom:20px;">' +
          '<div class="dossier-title-row">' +
            '<h1 class="dossier-title">' + escHtml(e.name) + '</h1>' +
            statusBadgeForEntity(e, kind, salusCount) +
            (e.sponsored_pct_30d != null && Number(e.tx_30d || 0) > 0 ? gaslessBadgeHtml(e.sponsored_pct_30d, e.tx_30d) : '') +
          '</div>' +
          (rm.use_case ? '<div class="dossier-usecase">' + escHtml(rm.use_case) + '</div>' : '') +
          renderMobJumpRail(dossierJumpItems) +
          dossierExecBriefHtml +
          '<p class="dossier-story-overview' + (storyIsLong ? ' is-clamped' : '') + '" id="dossier-story-text">' + sanitizeProseBackticks(rawStoryText) + '</p>' +
          (storyIsLong
            ? '<button type="button" class="mob-story-toggle" data-story-toggle="dossier-story-text" aria-expanded="false">' + escHtml(t('mobile.readFullStory')) + '</button>'
            : '') +
          (dependsOn.length
            ? '<div class="dossier-depends" style="margin-bottom:14px;">' +
                '<span class="mono c-muted" style="font-size:11px;letter-spacing:0.05em;">' + escHtml(t('realworld.dossier.dependsOnLabel')) + ':</span>' +
                dependsOn.map(function (depId) {
                  const depDir = (STATE.data.entity_directory || {})[depId];
                  const depLabel = depDir ? depDir.name : depId;
                  return '<button type="button" class="depends-chip" data-entity-id="' + escHtml(depId) + '">' + escHtml(depLabel) + ' →</button>';
                }).join('') +
              '</div>'
            : '') +
          (links.length
            ? '<div class="dossier-links-row">' +
                links.map(function (lk) {
                  return '<a class="dossier-ext-link" href="' + escHtml(lk.url) + '" target="_blank" rel="noopener noreferrer">' + escHtml(lk.label) + ' ↗</a>';
                }).join('') +
              '</div>'
            : '') +
        '</div>' +

        /* 3 Open-Hairline Focus KPIs (replaces duplicate 4+4 KPI/Fee walls) */
        '<div class="dossier-focus-3" id="dossier-focus-kpis">' +
          '<div class="dossier-focus-cell">' +
            '<div class="dossier-focus-lbl">' + escHtml(t('w7.dossierFocus1')) + '</div>' +
            '<div class="dossier-focus-val c-emerald">' + escHtml(txAllStr) + ' <span class="score-unit">' + escHtml(fmtWinBadgeLocalized('all')) + ' TX</span></div>' +
            '<div class="dossier-focus-sub">' + escHtml(fmtWinBadgeLocalized('30d')) + ': ' + escHtml(tx30Str) + ' · ' + escHtml(fmtWinBadgeLocalized('90d')) + ': ' + escHtml(tx90Str) + ' · ' + escHtml(fmtWinBadgeLocalized('180d')) + ': ' + escHtml(tx180Str) + '</div>' +
          '</div>' +
          '<div class="dossier-focus-cell">' +
            '<div class="dossier-focus-lbl">' + escHtml(t('w7.dossierFocus2')) + '</div>' +
            '<div class="dossier-focus-val c-ochre">' + escHtml(gasAllStr) + '</div>' +
            '<div class="dossier-focus-sub">' + escHtml(fmtWinBadgeLocalized('30d')) + ': ' + escHtml(gas30Str) + (avgFee != null ? (' · Avg ' + fmtDec(avgFee, 4) + ' IOTA/TX') : '') + '</div>' +
          '</div>' +
          '<div class="dossier-focus-cell">' +
            '<div class="dossier-focus-lbl">' + escHtml(t('w7.dossierFocus3')) + '</div>' +
            '<div class="dossier-focus-val c-cobalt">' + escHtml(spon30Str) + '</div>' +
            '<div class="dossier-focus-sub">' + escHtml(e.unique_senders_all != null ? (fmtInt(e.unique_senders_all) + ' wallets') : (senders30Str + ' (' + fmtWinBadgeLocalized('30d') + ')')) + ' · ' + escHtml(t('realworld.dossier.kpiSendersSub', { last: fmtDateOnly(e.last_active_utc) })) + '</div>' +
          '</div>' +
        '</div>' +

        /* STAGE 02: LIVE ON-CHAIN PROOF & VISUAL TIMELINE (R07-A) */
        '<div class="dossier-stage-label" style="margin-top:8px;">' + escHtml(t('w7.dossierStage2')) + '</div>' +
        (e.id === 'salus-platform' ? '<div id="sw2-dossier-salus-mount" class="sw2-host-band"></div>' : '') +
        (e.id === 'turingcerts' ? '<div id="sw2-dossier-turing-mount" class="sw2-host-band"></div>' : '') +
        (e.id === 'orobo' ? '<div id="sw2-dossier-orobo-mount" class="sw2-host-band"></div>' : '') +
        (e.id === 'otomorph-car-nft' ? '<div id="sw2-dossier-otomorph-mount" class="sw2-host-band"></div>' : '') +
        (e.id === 'virtue-money' ? '<div id="sw2-dossier-virtue-mount" class="sw2-host-band"></div>' : '') +
        (e.id === 'tokenlabs' ? '<div id="sw2-dossier-tokenlabs-mount" class="sw2-host-band"></div>' : '') +
        (e.id === 'twin-immutable-proof' ? '<div id="sw2-twin-mount" class="sw2-host-band"></div>' : '') +
        salusLedgerSectionHtml +
        tradeFinanceSectionHtml +
        jumboTelemetrySectionHtml +
        (!isSalusDossier ? dossierActivitySectionHtml : '') +
        renderHowToReadDrawer(dossierHtrId, dossierHtrTake, dossierHtrBody) +

        /* STAGE 03: COLLAPSED TECHNICAL ATTRIBUTION, PACKAGES & VERIFIED PROOFS DRAWER (R07-A) */
        '<div style="margin-top:44px;">' +
          '<div class="dossier-stage-label">' + escHtml(t('w7.dossierStage3')) + '</div>' +
          renderProgDrawer({
            id: 'dossier-tech-' + e.id,
            wrapperId: 'dossier-tech-audit-drawer',
            kicker: t('w7.dossierTechKicker'),
            title: t('w7.dossierTechTitle'),
            meta: t('w7.dossierTechMeta', { pkgs: packages.length, senders: topSenders.length, txs: sampleTxs.length }),
            bodyHtml: techDrawerBodyHtml
          }) +
        '</div>' +
      '</div>';
    ensureMobileReadoutBars(panel);
    initHeroPlateVideos(panel);
    if (e.id === 'salus-platform') mountSw2Module(panel.querySelector('#sw2-dossier-salus-mount'), 'renderSalusExplorer');
    if (e.id === 'turingcerts') mountSw2Module(panel.querySelector('#sw2-dossier-turing-mount'), 'renderTuringExplorer');
    if (e.id === 'orobo') mountSw2Module(panel.querySelector('#sw2-dossier-orobo-mount'), 'renderOroboGallery');
    if (e.id === 'otomorph-car-nft') mountSw2Module(panel.querySelector('#sw2-dossier-otomorph-mount'), 'renderOtomorphGallery');
    if (e.id === 'virtue-money') mountSw2Module(panel.querySelector('#sw2-dossier-virtue-mount'), 'renderVirtueStressTest');
    if (e.id === 'tokenlabs') mountSw2Module(panel.querySelector('#sw2-dossier-tokenlabs-mount'), 'renderTokenLabsExplorer', { dossier: true });
    if (e.id === 'twin-immutable-proof') mountSw2Module(panel.querySelector('#sw2-twin-mount'), 'renderTwinCorridorExplorer');
    bindSw2Glossary(panel);
  }

  /* ------------------------------------------------------------------------
     2027–2028 Real-World TX & Gas-Burn Projection Simulator Helpers
     ------------------------------------------------------------------------ */
  function ensureProjectionInputs() {
    if (!window.IOTA_PROJECTION) return {};
    if (!STATE.projInputs) {
      STATE.projInputs = window.IOTA_PROJECTION.getPresetInputs(STATE.projPreset || 'base');
    }
    return STATE.projInputs;
  }

  function getProjectionState() {
    const inputs = ensureProjectionInputs();
    return {
      preset: STATE.projPreset || 'base',
      baselineWindow: STATE.projBaselineWin || '90d',
      includeTuringCerts: !STATE.projExclTc,
      excludeTuringCerts: Boolean(STATE.projExclTc),
      feeMode: STATE.projFeeMode || 'observed',
      inputs: Object.assign({}, inputs)
    };
  }

  function fmtSliderVal(val, ctrl) {
    const n = Number(val || 0);
    const unit = STATE.lang === 'de' ? ctrl.unit_de : ctrl.unit_en;
    const numStr = (ctrl.step && ctrl.step < 1) ? fmtDec(n, 1) : fmtInt(n);
    return unit === '×' ? (numStr + '×') : (numStr + ' ' + unit);
  }

  function buildProjectionKpiHtml(model) {
    const act = model.scenarios.active;
    const winLbl = winDisplayLabel(model.window_key || '90d');
    const multVal = act.growth_multiple_vs_baseline || 0;
    const multStr = multVal >= 100 ? fmtDec(multVal, 0) + '×' : fmtDec(multVal, 1) + '×';
    const issPctStr = act.end_issuance_offset_pct < 0.001 && act.end_issuance_offset_pct > 0
      ? '<0.001'
      : fmtDec(act.end_issuance_offset_pct, act.end_issuance_offset_pct >= 0.1 ? 3 : 4);
    const tpsStr = act.end_tps < 0.01 ? fmtDec(act.end_tps, 4) : act.end_tps < 1 ? fmtDec(act.end_tps, 3) : fmtDec(act.end_tps, 2);
    const gmvStr = act.implied_tf_gmv_usd >= 1e9
      ? '$' + fmtDec(act.implied_tf_gmv_usd / 1e9, 2) + 'B'
      : fmtCompactUsd(act.implied_tf_gmv_usd);
    const valCls = model.is_custom ? 'c-teal' : 'c-cobalt';

    return (
      '<div class="score-card accent-cobalt">' +
        '<div class="score-kicker">' + escHtml(t('realworld.outlook.kpi1Label')) + '</div>' +
        '<div class="score-val ' + valCls + '" id="proj-kpi-tx">' + escHtml(fmtCompactCount(act.end_annual_tx)) + '<span class="score-unit">TX/YR</span></div>' +
        '<div class="score-sub">' + escHtml(t('realworld.outlook.kpi1Sub', { daily: fmtInt(act.end_daily_tx), cum24: fmtCompactCount(act.cum_24m_tx) })) + '</div>' +
      '</div>' +
      '<div class="score-card accent-emerald">' +
        '<div class="score-kicker">' + escHtml(t('realworld.outlook.kpi2Label')) + '</div>' +
        '<div class="score-val c-emerald" id="proj-kpi-mult">' + escHtml(multStr) + '</div>' +
        '<div class="score-sub">' + escHtml(t('realworld.outlook.kpi2Sub', { win: winLbl, base: fmtCompactCount(model.baseline_annual_tx) })) + '</div>' +
      '</div>' +
      '<div class="score-card accent-ochre">' +
        '<div class="score-kicker">' + escHtml(t('realworld.outlook.kpi3Label')) + '</div>' +
        '<div class="score-val c-ochre" id="proj-kpi-burn">🔥 ' + escHtml(fmtBurnIota(act.end_annual_gas_iota)) + '</div>' +
        '<div class="score-sub">' + escHtml(t('realworld.outlook.kpi3Sub', { dailyGas: fmtBurnIota(act.end_daily_gas_iota), issPct: issPctStr })) + '</div>' +
      '</div>' +
      '<div class="score-card accent-teal">' +
        '<div class="score-kicker">' + escHtml(t('realworld.outlook.kpi4Label')) + '</div>' +
        '<div class="score-val" id="proj-kpi-tps">' + escHtml(tpsStr) + '<span class="score-unit">TPS</span></div>' +
        '<div class="score-sub">' + escHtml(t('realworld.outlook.kpi4Sub', { gmv: gmvStr })) + '</div>' +
      '</div>'
    );
  }

  function buildProjectionAuditRowsHtml(model) {
    const act = model.scenarios.active;
    const isDe = STATE.lang === 'de';
    const bodyRows = (act.drivers || []).map(function (dr) {
      const name = isDe ? (dr.short_de || dr.name_de) : (dr.short_en || dr.name_en);
      return (
        '<tr style="' + (dr.disabled ? 'opacity:0.45;' : '') + '">' +
          '<td>' +
            '<div style="display:flex;align-items:center;gap:6px;">' +
              '<span class="donut-dot" style="background:' + dr.color + ';margin-right:0;"></span>' +
              '<span style="font-weight:500;">' + escHtml(name) + '</span>' +
            '</div>' +
          '</td>' +
          '<td class="num-col mono nowrap c-sec">' + fmtCompactCount(dr.live_annual_tx) + '</td>' +
          '<td class="num-col mono nowrap" style="font-weight:500;">' + fmtCompactCount(dr.end_annual_tx) + ' <span class="c-muted">(' + fmtDec(dr.share_of_total_pct, 1) + '%)</span></td>' +
          '<td class="num-col mono nowrap c-ochre">' + escHtml(fmtBurnIota(dr.end_annual_gas_iota)) + '</td>' +
        '</tr>'
      );
    }).join('');
    const res = act.residual || { live_annual_tx: 0, end_annual_tx: 0, share_of_total_pct: 0, end_annual_gas_iota: 0 };
    const residualRow =
      '<tr>' +
        '<td class="c-muted">' + escHtml(t('realworld.outlook.residualRow')) + '</td>' +
        '<td class="num-col mono nowrap c-muted">' + fmtCompactCount(res.live_annual_tx) + '</td>' +
        '<td class="num-col mono nowrap c-muted">' + fmtCompactCount(res.end_annual_tx) + '</td>' +
        '<td class="num-col mono nowrap c-muted">' + escHtml(fmtBurnIota(res.end_annual_gas_iota)) + '</td>' +
      '</tr>';
    const footRow =
      '<tr>' +
        '<td>' + escHtml(t('realworld.outlook.totalRow')) + '</td>' +
        '<td class="num-col mono nowrap">' + fmtCompactCount(model.baseline_annual_tx) + '</td>' +
        '<td class="num-col mono nowrap c-cobalt">' + fmtCompactCount(act.end_annual_tx) + '</td>' +
        '<td class="num-col mono nowrap c-ochre">🔥 ' + escHtml(fmtBurnIota(act.end_annual_gas_iota)) + '</td>' +
      '</tr>';
    return { body: bodyRows + residualRow, foot: footRow };
  }

  function updateProjectionSimulatorInPlace() {
    if (!window.IOTA_PROJECTION || !window.IOTA_PROJECTION_CONFIG || !STATE.data) return;
    const pState = getProjectionState();
    const model = window.IOTA_PROJECTION.computeProjectionModel(STATE.data, pState);
    const act = model.scenarios.active;

    const kpiGrid = document.getElementById('proj-kpi-grid');
    if (kpiGrid) kpiGrid.innerHTML = buildProjectionKpiHtml(model);

    const chartEl = document.getElementById('proj-chart-container');
    if (chartEl && window.IOTA_CHARTS && typeof window.IOTA_CHARTS.renderRealWorldProjectionChart === 'function') {
      window.IOTA_CHARTS.renderRealWorldProjectionChart(chartEl, model, { lang: STATE.lang, scale: STATE.projScale });
      ensureMobileReadoutBars(chartEl);
    }

    const audit = buildProjectionAuditRowsHtml(model);
    const tbody = document.getElementById('proj-audit-tbody');
    const tfoot = document.getElementById('proj-audit-tfoot');
    if (tbody) tbody.innerHTML = audit.body;
    if (tfoot) tfoot.innerHTML = audit.foot;

    // Update slider readouts & per-driver output tags without replacing slider DOM nodes
    const isDe = STATE.lang === 'de';
    const drvMap = {};
    (act.drivers || []).forEach(function (d) { drvMap[d.id] = d; });
    (window.IOTA_PROJECTION_CONFIG.drivers || []).forEach(function (drv) {
      const dm = drvMap[drv.id] || {};
      const outEl = document.getElementById('proj-drv-out-' + drv.id);
      if (outEl) {
        outEl.textContent = dm.disabled
          ? '0 TX/yr'
          : (fmtCompactCount(dm.end_annual_tx) + ' TX/yr · ' + fmtBurnIota(dm.end_annual_gas_iota));
      }
      (drv.controls || []).forEach(function (ctrl) {
        const valEl = document.getElementById('proj-val-' + ctrl.key);
        if (valEl) valEl.textContent = fmtSliderVal(STATE.projInputs[ctrl.key], ctrl);
      });
    });

    document.querySelectorAll('#proj-preset-toggle [data-proj-preset]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-proj-preset') === STATE.projPreset);
    });

    // Sync hash if already deep-linked to outlook so reload restores custom state cleanly
    if (window.location.hash && window.location.hash.indexOf('#realworld/outlook') === 0 && window.history && window.history.replaceState) {
      try {
        window.history.replaceState(null, '', window.IOTA_PROJECTION.encodeScenarioHash(pState));
      } catch (e) { /* ignore on restricted file:/// origins */ }
    }
  }

  function renderOutlookSimulatorSection() {
    if (!window.IOTA_PROJECTION || !window.IOTA_PROJECTION_CONFIG) return '';
    const cfg = window.IOTA_PROJECTION_CONFIG;
    const pState = getProjectionState();
    const model = window.IOTA_PROJECTION.computeProjectionModel(STATE.data, pState);
    const act = model.scenarios.active;
    const isDe = STATE.lang === 'de';
    const drvMap = {};
    (act.drivers || []).forEach(function (d) { drvMap[d.id] = d; });
    const audit = buildProjectionAuditRowsHtml(model);
    const chartSvg = (window.IOTA_CHARTS && typeof window.IOTA_CHARTS.renderRealWorldProjectionChart === 'function')
      ? window.IOTA_CHARTS.renderRealWorldProjectionChart(model, { lang: STATE.lang, scale: STATE.projScale })
      : '';

    const slidersHtml = (cfg.drivers || []).map(function (drv) {
      const dm = drvMap[drv.id] || {};
      const disabled = Boolean(dm.disabled);
      const drvName = isDe ? drv.name_de : drv.name_en;
      const drvFormula = isDe ? drv.formula_de : drv.formula_en;
      const srcLabel = (drv.source && (isDe ? drv.source.label_de : drv.source.label_en)) || (drv.source && drv.source.label) || '';
      const srcUrl = (drv.source && drv.source.url) || '#';

      const controlsHtml = (drv.controls || []).map(function (ctrl) {
        const curVal = STATE.projInputs[ctrl.key] != null ? STATE.projInputs[ctrl.key] : ctrl.min;
        const lbl = isDe ? ctrl.label_de : ctrl.label_en;
        return (
          '<div class="proj-slider-row">' +
            '<div class="proj-slider-head">' +
              '<label for="proj-slider-' + escHtml(ctrl.key) + '">' + escHtml(lbl) + '</label>' +
              '<span class="proj-slider-val" id="proj-val-' + escHtml(ctrl.key) + '">' + escHtml(fmtSliderVal(curVal, ctrl)) + '</span>' +
            '</div>' +
            '<input type="range" class="swiss-range proj-slider" id="proj-slider-' + escHtml(ctrl.key) + '" data-proj-key="' + escHtml(ctrl.key) + '" min="' + ctrl.min + '" max="' + ctrl.max + '" step="' + ctrl.step + '" value="' + curVal + '"' + (disabled ? ' disabled' : '') + ' />' +
          '</div>'
        );
      }).join('');

      return (
        '<div class="proj-driver-card ' + (disabled ? 'is-muted' : '') + '" data-proj-driver="' + escHtml(drv.id) + '">' +
          '<div class="proj-driver-head">' +
            '<span class="proj-driver-name"><span class="donut-dot" style="background:' + drv.color + ';margin-right:0;"></span>' + escHtml(drvName) + '</span>' +
            '<span class="proj-driver-out" id="proj-drv-out-' + escHtml(drv.id) + '">' + (disabled ? '0 TX/yr' : (fmtCompactCount(dm.end_annual_tx) + ' TX/yr · ' + fmtBurnIota(dm.end_annual_gas_iota))) + '</span>' +
          '</div>' +
          (disabled ? '<div class="mono c-muted" style="font-size:11px;margin-bottom:6px;">' + escHtml(t('realworld.outlook.turingMutedNote')) + '</div>' : '') +
          controlsHtml +
          '<div class="proj-driver-foot">' +
            '<span>' + escHtml(drvFormula) + '</span>' +
            '<a class="iotascan-link" href="' + escHtml(srcUrl) + '" target="_blank" rel="noopener noreferrer">' + escHtml(srcLabel) + ' ↗</a>' +
          '</div>' +
        '</div>'
      );
    }).join('');

    return (
      '<div class="section-block" id="section-rw-outlook">' +
        '<div class="sec-head">' +
          '<div>' +
            '<div class="sec-kicker">' + escHtml(t('realworld.outlook.kicker')) + '</div>' +
            '<h2 class="sec-title">' + escHtml(t('realworld.outlook.title')) + '</h2>' +
          '</div>' +
          '<div class="sec-right controls-row">' +
            '<button type="button" class="rail-action-btn" id="btn-copy-scenario-link">' + escHtml(t('realworld.outlook.copyLinkBtn')) + '</button>' +
            '<span class="copy-confirm-pill" id="proj-copy-status" hidden>' + escHtml(t('realworld.outlook.copiedMsg')) + '</span>' +
            '<button type="button" class="rail-action-btn" id="btn-export-proj-csv">' + escHtml(t('realworld.outlook.exportCsvBtn')) + '</button>' +
          '</div>' +
        '</div>' +

        /* Explicit ON-CHAIN VERIFIED vs MODELED PROJECTION framing banner */
        '<div class="proj-framing-bar" id="proj-framing-banner">' +
          '<div class="proj-framing-badges">' +
            '<span class="tag-badge tag-verified">' + escHtml(t('realworld.outlook.badgeHistory')) + '</span>' +
            '<span class="mono c-muted" style="font-size:11px;">vs.</span>' +
            '<span class="tag-badge tag-cobalt">' + escHtml(t('realworld.outlook.badgeProjection')) + '</span>' +
          '</div>' +
          '<div class="proj-framing-note">' + escHtml(t('realworld.outlook.framingNote')) + '</div>' +
        '</div>' +

        /* Interactive Controls Strip */
        '<div class="proj-controls-bar" id="proj-controls-bar">' +
          '<div class="proj-controls-group">' +
            '<div class="seg-toggle" role="group" aria-label="Projection scenario preset" id="proj-preset-toggle">' +
              '<button type="button" class="seg-btn ' + (STATE.projPreset === 'conservative' ? 'active' : '') + '" data-proj-preset="conservative">' + escHtml(t('realworld.outlook.presetConservative')) + '</button>' +
              '<button type="button" class="seg-btn ' + (STATE.projPreset === 'base' ? 'active' : '') + '" data-proj-preset="base">' + escHtml(t('realworld.outlook.presetBase')) + '</button>' +
              '<button type="button" class="seg-btn ' + (STATE.projPreset === 'ambitious' ? 'active' : '') + '" data-proj-preset="ambitious">' + escHtml(t('realworld.outlook.presetAmbitious')) + '</button>' +
              '<button type="button" class="seg-btn ' + (STATE.projPreset === 'custom' ? 'active' : '') + '" data-proj-preset="custom">' + escHtml(t('realworld.outlook.presetCustom')) + '</button>' +
            '</div>' +
            '<div class="seg-toggle" role="group" aria-label="Projection scope" id="proj-scope-toggle">' +
              '<button type="button" class="seg-btn ' + (!STATE.projExclTc ? 'active' : '') + '" data-proj-scope="all">' + escHtml(t('realworld.outlook.scopeAll')) + '</button>' +
              '<button type="button" class="seg-btn ' + (STATE.projExclTc ? 'active' : '') + '" data-proj-scope="excl_tc">' + escHtml(t('realworld.outlook.scopeExclTc')) + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="proj-controls-group">' +
            '<span class="proj-ctrl-lbl">' + escHtml(t('realworld.outlook.baselineLbl')) + '</span>' +
            '<div class="seg-toggle seg-toggle-sm" role="group" aria-label="Trailing baseline window" id="proj-baseline-toggle">' +
              '<button type="button" class="seg-btn ' + (STATE.projBaselineWin === '30d' ? 'active' : '') + '" data-proj-win="30d">' + escHtml(fmtWinBadgeLocalized('30d')) + '</button>' +
              '<button type="button" class="seg-btn ' + (STATE.projBaselineWin === '90d' ? 'active' : '') + '" data-proj-win="90d">' + escHtml(fmtWinBadgeLocalized('90d')) + '</button>' +
              '<button type="button" class="seg-btn ' + (STATE.projBaselineWin === '180d' ? 'active' : '') + '" data-proj-win="180d">' + escHtml(fmtWinBadgeLocalized('180d')) + '</button>' +
            '</div>' +
            '<span class="proj-ctrl-lbl">' + escHtml(t('realworld.outlook.feeLbl')) + '</span>' +
            '<div class="seg-toggle seg-toggle-sm" role="group" aria-label="Gas fee sensitivity mode" id="proj-fee-toggle">' +
              '<button type="button" class="seg-btn ' + (STATE.projFeeMode === 'observed' ? 'active' : '') + '" data-proj-fee="observed">0.001–0.0025</button>' +
              '<button type="button" class="seg-btn ' + (STATE.projFeeMode === 'blended_002' ? 'active' : '') + '" data-proj-fee="blended_002">0.002 IOTA</button>' +
              '<button type="button" class="seg-btn ' + (STATE.projFeeMode === 'complex_005' ? 'active' : '') + '" data-proj-fee="complex_005">0.005 IOTA</button>' +
            '</div>' +
          '</div>' +
        '</div>' +

        /* 4 Live Projection KPI Cards */
        '<div class="scorecard-grid-4" id="proj-kpi-grid" style="margin-bottom:22px;">' +
          buildProjectionKpiHtml(model) +
        '</div>' +

        /* Dual-Zone Inline SVG Projection Chart */
        '<div class="chart-card" id="proj-chart-card">' +
          '<div id="proj-chart-container">' + chartSvg + '</div>' +
        '</div>' +

        /* 2-Column Driver Sliders + Audit Table Workbench */
        '<div class="proj-workbench-grid">' +
          '<div class="proj-panel">' +
            '<div class="proj-panel-head"><span>' + escHtml(t('realworld.outlook.slidersHead')) + '</span></div>' +
            '<div class="proj-driver-list">' + slidersHtml + '</div>' +
          '</div>' +
          '<div class="proj-panel">' +
            '<div class="proj-panel-head"><span>' + escHtml(t('realworld.outlook.auditHead')) + '</span></div>' +
            '<div class="table-wrap">' +
              '<table class="swiss-table compact-table" id="proj-audit-table">' +
                '<thead>' +
                  '<tr>' +
                    '<th>' + escHtml(t('realworld.outlook.colDriver')) + '</th>' +
                    '<th class="num-col">' + escHtml(t('realworld.outlook.colLive')) + '</th>' +
                    '<th class="num-col">' + escHtml(t('realworld.outlook.colTarget')) + '</th>' +
                    '<th class="num-col">' + escHtml(t('realworld.outlook.colBurn')) + '</th>' +
                  '</tr>' +
                '</thead>' +
                '<tbody id="proj-audit-tbody">' + audit.body + '</tbody>' +
                '<tfoot id="proj-audit-tfoot">' + audit.foot + '</tfoot>' +
              '</table>' +
            '</div>' +
            '<div class="proj-actions-row">' +
              '<button type="button" class="cta-btn" id="btn-proj-to-monetary" data-jump-tab="monetary" data-jump-section="#section-reality">' + escHtml(t('realworld.outlook.monetaryBridgeBtn')) + '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="editorial-footnote">' + escHtml(t('realworld.outlook.disclosure')) + '</div>' +
      '</div>'
    );
  }

  function renderRealWorld() {
    const panel = document.getElementById('panel-realworld');

    if (STATE.selectedEntityId) {
      const rec = findEntityRecord(STATE.selectedEntityId);
      if (rec) {
        renderEntityDossier(rec);
        return;
      }
      STATE.selectedEntityId = null;
    }

    const sh = STATE.data.sentio_historical;
    const ea = sh.entity_attribution;
    const salus = sh.salus_batch_publishes || {};
    const salusDir = (STATE.data.entity_directory && STATE.data.entity_directory['salus-platform'] && STATE.data.entity_directory['salus-platform'].rich_meta) || {};
    const salusCount = salusDir.dynamic_packages_tracked || salus.count_all_time || 61;
    const winKey = STATE.rwWindow;
    const winLabel = winDisplayLabel(winKey);
    const sparkLabel = winKey === 'all' ? '180D' : winLabel;
    const gasLabel = winLabel;
    const act = sh.activity_windows[winKey] || sh.activity_windows['180d'];

    const noisePct = act.total_tx > 0 ? (act.consensus_noise_tx / act.total_tx) * 100 : 0;
    const feePct = 100 - noisePct;
    const hftBurnShare = act.total_gas_burned_iota > 0 ? (act.hft_gas_burned_iota / act.total_gas_burned_iota) * 100 : 0;

    const fwAll = ea.iota_frameworks || [];
    let fwFullWinTx = 0;
    let fwTx30 = 0;
    let fwSpon30 = 0;
    fwAll.forEach(function (f) {
      fwFullWinTx += entityTxForWin(f, winKey);
      fwTx30 += Number(f.tx_30d || 0);
      fwSpon30 += Number(f.sponsored_tx_30d || 0);
    });
    const fwSponPct30 = fwTx30 > 0 ? (fwSpon30 / fwTx30) * 100 : 0;

    const allRwp = (ea.real_world_projects || []).slice().sort(function (a, b) {
      const diff = entityTxForWin(b, winKey) - entityTxForWin(a, winKey);
      if (diff !== 0) return diff;
      return Number(b.tx_all || 0) - Number(a.tx_all || 0);
    });
    const hftList = ea.hft_fee_paying || [];
    const radarList = sh.trending_unlabeled_packages || [];

    const exclTuring = STATE.rwDonutMode === 'excl_turing';
    const donutWin = STATE.rwDonutWindow || '90d';
    const donutWinLabel = winDisplayLabel(donutWin);
    const donutCandidates = allRwp.filter(function (p) {
      if (exclTuring && p.id === 'turingcerts') return false;
      return entityTxForWin(p, donutWin) > 0;
    }).sort(function (a, b) { return entityTxForWin(b, donutWin) - entityTxForWin(a, donutWin); });
    const donutTotal = donutCandidates.reduce(function (acc, p) { return acc + entityTxForWin(p, donutWin); }, 0);
    const donutSlices = donutCandidates.map(function (p, idx) {
      const tx = entityTxForWin(p, donutWin);
      const splitWin = entitySplitForWin(p, donutWin);
      return {
        id: p.id,
        name: p.name,
        tx: tx,
        sharePct: donutTotal > 0 ? (tx / donutTotal) * 100 : 0,
        color: DONUT_PALETTE[idx % DONUT_PALETTE.length],
        splitNote: splitLabelForEntity(p),
        dedTx: splitWin.ded,
        srTx: splitWin.sr,
        tip: attrTipForEntity(p, donutWin)
      };
    });

    const q = (STATE.rwFilter || '').trim().toLowerCase();
    function matchEntity(e) {
      if (!q) return true;
      return (
        (e.name || '').toLowerCase().indexOf(q) !== -1 ||
        (e.short_description || '').toLowerCase().indexOf(q) !== -1 ||
        (e.status || '').toLowerCase().indexOf(q) !== -1 ||
        (e.id || '').toLowerCase().indexOf(q) !== -1
      );
    }
    function matchRadar(r) {
      if (!q) return true;
      const hay = [r.package_id].concat(r.top_modules || [], r.top_functions || []).join(' ').toLowerCase();
      return hay.indexOf(q) !== -1;
    }

    const stageCounts = {
      all: allRwp.length,
      production: allRwp.filter(function (e) { return getEntityStage(e) === 'production'; }).length,
      pilot: allRwp.filter(function (e) { return getEntityStage(e) === 'pilot'; }).length,
      watchlist: allRwp.filter(function (e) { return getEntityStage(e) === 'watchlist' || (Array.isArray(e.watchlist_2027) && e.watchlist_2027.length > 0); }).length
    };
    function matchStage(e) {
      const stg = STATE.rwStageFilter || 'all';
      if (stg === 'all') return true;
      if (stg === 'watchlist') return getEntityStage(e) === 'watchlist' || (Array.isArray(e.watchlist_2027) && e.watchlist_2027.length > 0);
      return getEntityStage(e) === stg;
    }

    const filteredProjects = allRwp.filter(function (e) { return matchStage(e) && matchEntity(e); }).slice().sort(function (a, b) {
      const col = STATE.rwSortCol || 'tx';
      const dir = STATE.rwSortDir === 'asc' ? 1 : -1;
      if (col === 'name') return (a.name || '').localeCompare(b.name || '') * dir;
      if (col === 'gas') return (entityGasForWin(a, winKey) - entityGasForWin(b, winKey)) * dir;
      if (col === 'gasless') {
        const av = a.sponsored_pct_30d == null || Number(a.tx_30d || 0) === 0 ? -1 : Number(a.sponsored_pct_30d);
        const bv = b.sponsored_pct_30d == null || Number(b.tx_30d || 0) === 0 ? -1 : Number(b.sponsored_pct_30d);
        return (av - bv) * dir;
      }
      if (col === 'last') {
        const ad = a.last_active_utc || '';
        const bd = b.last_active_utc || '';
        return ad.localeCompare(bd) * dir;
      }
      const diff = entityTxForWin(a, winKey) - entityTxForWin(b, winKey);
      if (diff !== 0) return diff * dir;
      return (Number(a.tx_all || 0) - Number(b.tx_all || 0)) * dir;
    });
    const filteredFrameworks = fwAll.filter(matchEntity);
    const filteredHft = hftList.filter(matchEntity);
    const filteredRadar = radarList.filter(matchRadar);
    const radarNewCount = radarList.filter(function (r) { return r.is_new_30d; }).length;

    // Enterprise Unit-Economics Strip data
    const spotUsd = Number((STATE.data.market_and_derivatives && STATE.data.market_and_derivatives.spot_reference_price_usd) || 0.023);
    const cost1kUsd = 1000 * 0.001 * spotUsd;
    const jbEnt = allRwp.find(function (p) { return p.id === 'jumbo-block'; }) || {};
    const jbTel = jbEnt.anchor_telemetry || {};
    const jbAnnTx = Number(jbTel.annualized_tx_run_rate || 17520);
    const jbAnnBurn = Number(jbTel.annualized_gas_burn_iota || 17.52);
    const jbAnnUsd = jbAnnBurn * spotUsd;
    const act90 = sh.activity_windows['90d'] || act;
    const rwDaily90 = (Number(act90.real_world_projects_tx || 0) + Number(act90.iota_frameworks_tx || 0)) / Math.max(1, Number(act90.days_covered || 90));
    const rwTps90 = rwDaily90 / 86400;
    const dailyIssIota = Number((STATE.data.network_and_monetary && STATE.data.network_and_monetary.deflation_reality_check && STATE.data.network_and_monetary.deflation_reality_check.avg_epoch_rewards_iota) || 767000);
    const covSum = sh.coverage_summary || {};
    const covCurWin = (covSum.windows && (covSum.windows[winKey] || covSum.windows['30d'])) || {};
    const covAllWin = (covSum.windows && covSum.windows.all) || covCurWin;

    function renderSponsorMeter(pct) {
      if (pct == null || Number.isNaN(Number(pct))) return '<span class="mono c-muted">—</span>';
      const val = Number(pct);
      return (
        '<div class="sponsor-meter">' +
          '<div class="meter-track"><div class="meter-fill" style="width:' + Math.min(100, val).toFixed(1) + '%;"></div></div>' +
          '<span class="mono" style="font-size:11px;">' + fmtDec(val, 1) + '%</span>' +
        '</div>'
      );
    }

    function renderProjectRow(e) {
      const txWin = entityTxForWin(e, winKey);
      const txAll = Number(e.tx_all || 0);
      const gas = entityGasForWin(e, winKey);
      const spark = sliceEntitySeries(e.daily_series, winKey);
      const lastDate = fmtDateOnly(e.last_active_utc);
      const dedAll = Number(e.dedicated_tx_all || 0);
      const srAll = Number(e.shared_rail_tx_all || 0);
      let subTxNote = '';
      if (dedAll > 0 && srAll > 0 && winKey === 'all') {
        subTxNote = t('realworld.splitMiniNote', { ded: fmtCompactCount(dedAll), sr: fmtCompactCount(srAll) });
      } else if (winKey !== 'all' && txAll > 0 && txAll !== txWin) {
        subTxNote = t('realworld.allTimeSub', { n: fmtInt(txAll) });
      } else if (e.id === 'salus-platform') {
        subTxNote = t('realworld.batchNote', { n: fmtInt(salusCount) });
      }

      const jbHeartbeatHtml = (e.id === 'jumbo-block' && e.anchor_telemetry)
        ? '<div class="jb-inline-heartbeat"><span class="live-square"></span><span>' + escHtml(t('realworld.jbInlineHeartbeat', {
            plants: fmtInt(e.anchor_telemetry.active_verified_plants != null ? e.anchor_telemetry.active_verified_plants : 1),
            uptime: fmtDec(e.anchor_telemetry.uptime_pct != null ? e.anchor_telemetry.uptime_pct : 100, 1),
            daily: fmtInt(e.anchor_telemetry.expected_daily_tx || 48),
            records: fmtInt(e.anchor_telemetry.anchored_records_prod || 9832)
          })) + '</span></div>'
        : '';

      const detailHtml = buildMobDetailRowHtml([
        { label: t('realworld.colBurnWin', { gasLabel: gasLabel }), val: e.gas_burned_all_iota == null ? '—' : fmtBurnIota(gas) },
        { label: t('realworld.colStatus'), html: statusBadgeForEntity(e, 'project', salusCount) },
        { label: t('realworld.colLastActive'), val: lastDate },
        { label: fmtWinBadgeLocalized('all') + ' TX', val: e.tx_all == null ? '—' : fmtInt(txAll) }
      ], '<button type="button" class="cta-btn cta-btn-sm" data-entity-id="' + escHtml(e.id) + '">' + escHtml(t('mobile.openDossier')) + '</button>');

      return (
        '<tr class="entity-row mob-expandable" tabindex="0" aria-expanded="false" data-entity-id="' + escHtml(e.id) + '">' +
          '<td>' +
            '<div class="proto-name"><span>' + escHtml(e.name) + '</span><span class="mob-exp-chevron" aria-hidden="true">›</span><span class="details-cue">' + escHtml(t('realworld.detailsCue')) + '</span></div>' +
            '<div class="proto-sub">' + escHtml(e.short_description) + '</div>' +
            jbHeartbeatHtml +
          '</td>' +
          '<td class="num-col mono nowrap">' +
            '<div style="font-weight:500;">' + (e.tx_all == null ? '<span class="c-muted">—</span>' : fmtInt(txWin)) + '</div>' +
            (subTxNote ? '<div class="c-muted" style="font-size:11px;">' + escHtml(subTxNote) + '</div>' : '') +
          '</td>' +
          '<td class="mob-hide">' + window.IOTA_CHARTS.renderInlineSparkline(spark, { color: '#15803D' }) + '</td>' +
          '<td class="num-col mono nowrap mob-hide" style="font-size:12px;">' + (e.gas_burned_all_iota == null ? '<span class="c-muted">—</span>' : escHtml(fmtBurnIota(gas))) + '</td>' +
          '<td class="num-col nowrap">' + gaslessBadgeHtml(e.sponsored_pct_30d, e.tx_30d) + '</td>' +
          '<td class="num-col mono nowrap mob-hide" style="font-size:12px;color:#4A4A4A;">' + escHtml(lastDate) + '</td>' +
          '<td class="num-col nowrap mob-hide">' + statusBadgeForEntity(e, 'project', salusCount) + '</td>' +
        '</tr>' +
        detailHtml
      );
    }

    function renderFrameworkRow(e) {
      const txWin = entityTxForWin(e, winKey);
      const txAll = Number(e.tx_all || 0);
      const gas = entityGasForWin(e, winKey);
      const spark = sliceEntitySeries(e.daily_series, winKey);
      const lastDate = fmtDateOnly(e.last_active_utc);
      const subTxNote = (winKey !== 'all' && txAll > 0 && txAll !== txWin)
        ? t('realworld.allTimeSub', { n: fmtInt(txAll) })
        : '';

      const srWinEntry = (covCurWin.shared_rail_by_framework && covCurWin.shared_rail_by_framework[e.id]) || null;
      const srAllEntry = (covAllWin.shared_rail_by_framework && covAllWin.shared_rail_by_framework[e.id]) || null;
      const srEff = (srWinEntry && srWinEntry.total_tx > 0 && srWinEntry.attributed_pct != null) ? srWinEntry : srAllEntry;
      const fwAttrHtml = (srEff && srEff.attributed_pct != null)
        ? '<div class="fw-attr-inline">' +
            '<div class="fw-attr-track"><div class="fw-attr-fill" style="width:' + Math.min(100, srEff.attributed_pct).toFixed(1) + '%;"></div></div>' +
            '<span class="fw-attr-txt">' + escHtml(t('realworld.fwAttrLabel', { pct: srEff.attributed_pct >= 100 ? '100.0' : fmtDec(srEff.attributed_pct, srEff.attributed_pct >= 99.9 ? 2 : 1) })) + '</span>' +
          '</div>'
        : '';

      const fwDetailHtml = buildMobDetailRowHtml([
        { label: t('realworld.colSenders'), val: fmtInt(e.unique_senders_30d || 0) },
        { label: t('realworld.colSponsor'), val: e.sponsored_pct_30d != null ? fmtDec(e.sponsored_pct_30d, 1) + '%' : '—' },
        { label: t('realworld.colLastActive'), val: lastDate },
        { label: t('realworld.colStatus'), html: statusBadgeForEntity(e, 'framework', salusCount) }
      ], '<button type="button" class="cta-btn cta-btn-sm" data-entity-id="' + escHtml(e.id) + '">' + escHtml(t('mobile.openDossier')) + '</button>');

      return (
        '<tr class="entity-row mob-expandable" tabindex="0" aria-expanded="false" data-entity-id="' + escHtml(e.id) + '">' +
          '<td>' +
            '<div class="proto-name"><span>' + escHtml(e.name) + '</span><span class="mob-exp-chevron" aria-hidden="true">›</span>' + statusBadgeForEntity(e, 'framework', salusCount) + '<span class="details-cue">' + escHtml(t('realworld.detailsCue')) + '</span></div>' +
            '<div class="proto-sub">' + escHtml(e.short_description) + '</div>' +
            fwAttrHtml +
          '</td>' +
          '<td class="num-col mono nowrap">' +
            '<div style="font-weight:500;">' + fmtInt(txWin) + '</div>' +
            (subTxNote ? '<div class="c-muted" style="font-size:11px;">' + escHtml(subTxNote) + '</div>' : '') +
          '</td>' +
          '<td class="mob-hide">' + window.IOTA_CHARTS.renderInlineSparkline(spark, { color: '#1E40AF' }) + '</td>' +
          '<td class="num-col mono nowrap mob-hide" style="font-size:12px;">' + (Number(e.unique_senders_30d || 0) > 0 ? fmtInt(e.unique_senders_30d) : '<span class="c-muted">0</span>') + '</td>' +
          '<td class="mob-hide">' + renderSponsorMeter(e.sponsored_pct_30d) + '</td>' +
          '<td class="num-col mono nowrap" style="font-size:12px;">' + escHtml(fmtBurnIota(gas)) + '</td>' +
          '<td class="num-col mono nowrap mob-hide" style="font-size:12px;">' + escHtml(lastDate) + '</td>' +
        '</tr>' +
        fwDetailHtml
      );
    }

    function renderHftRow(e) {
      const isRm = e.id.indexOf('real-markets') === 0;
      const txWin = entityTxForWin(e, winKey);
      const txAll = Number(e.tx_all || 0);
      const gas = entityGasForWin(e, winKey);
      const spark = sliceEntitySeries(e.daily_series, winKey);
      const lastDate = fmtDateOnly(e.last_active_utc);
      const subTxNote = e.id === 'pyth-lazer'
        ? t('realworld.coInvokedNote')
        : ((winKey !== 'all' && txAll > 0 && txAll !== txWin) ? t('realworld.allTimeSub', { n: fmtInt(txAll) }) : '');
      const sparkCol = e.id.indexOf('pyth') !== -1 ? '#B45309' : '#4A4A4A';
      const clickAttr = isRm ? 'data-open-real-markets="realworld"' : ('data-entity-id="' + escHtml(e.id) + '"');

      const hftDetailHtml = buildMobDetailRowHtml([
        { label: t('realworld.colSenders'), val: fmtInt(e.unique_senders_30d || 0) },
        { label: t('realworld.colSponsor'), val: e.sponsored_pct_30d != null ? fmtDec(e.sponsored_pct_30d, 1) + '%' : '—' },
        { label: t('realworld.colLastActive'), val: lastDate },
        { label: fmtWinBadgeLocalized('all') + ' TX', val: fmtInt(txAll) }
      ], '<button type="button" class="cta-btn cta-btn-sm" ' + clickAttr + '>' + escHtml(t('mobile.openDossier')) + '</button>');

      return (
        '<tr class="entity-row mob-expandable" tabindex="0" aria-expanded="false" ' + clickAttr + '>' +
          '<td>' +
            '<div class="proto-name"><span>' + escHtml(e.name) + '</span><span class="mob-exp-chevron" aria-hidden="true">›</span><span class="tag-badge tag-hft">HFT · FEE-PAYING</span><span class="details-cue">' + escHtml(isRm ? t('realworld.forensicsCue') : t('realworld.detailsCue')) + '</span></div>' +
            '<div class="proto-sub">' + escHtml(e.short_description) + '</div>' +
          '</td>' +
          '<td class="num-col mono nowrap">' +
            '<div style="font-weight:500;">' + fmtInt(txWin) + '</div>' +
            (subTxNote ? '<div class="c-muted" style="font-size:11px;">' + escHtml(subTxNote) + '</div>' : '') +
          '</td>' +
          '<td class="mob-hide">' + window.IOTA_CHARTS.renderInlineSparkline(spark, { color: sparkCol }) + '</td>' +
          '<td class="num-col mono nowrap mob-hide" style="font-size:12px;">' + (Number(e.unique_senders_30d || 0) > 0 ? fmtInt(e.unique_senders_30d) : '<span class="c-muted">0</span>') + '</td>' +
          '<td class="mob-hide">' + renderSponsorMeter(e.sponsored_pct_30d) + '</td>' +
          '<td class="num-col mono nowrap" style="font-size:12px;">' + escHtml(fmtBurnIota(gas)) + '</td>' +
          '<td class="num-col mono nowrap mob-hide" style="font-size:12px;">' + escHtml(lastDate) + '</td>' +
        '</tr>' +
        hftDetailHtml
      );
    }

    function renderRadarRow(r) {
      const url = r.iotascan_url || ('https://iotascan.com/mainnet/object/' + r.package_id);
      const modsHtml = (r.top_modules || []).slice(0, 3).map(function (m) {
        return '<span class="radar-mod-tag">' + escHtml(m) + '</span>';
      }).join('');
      const fnsHtml = (r.top_functions || []).slice(0, 2).join(', ');
      return (
        '<tr>' +
          '<td class="nowrap">' +
            '<div class="proto-name" style="gap:6px;">' +
              '<span class="mono" style="font-size:11.5px;">' + escHtml(shortAddr(r.package_id)) + '</span>' +
              '<a class="iotascan-pill" href="' + escHtml(url) + '" target="_blank" rel="noopener noreferrer" data-stop-prop="1">iotascan ↗</a>' +
              (r.is_new_30d ? '<span class="tag-badge tag-hft">' + escHtml(t('realworld.radarNewBadge')) + '</span>' : '') +
            '</div>' +
          '</td>' +
          '<td>' +
            '<div>' + modsHtml + '</div>' +
            (fnsHtml ? '<div class="radar-fn-list">' + escHtml(fnsHtml) + '</div>' : '') +
            (r.profile_note ? '<div class="radar-fn-list" style="color:#B45309;">' + escHtml(r.profile_note) + '</div>' : '') +
          '</td>' +
          '<td class="num-col mono nowrap" style="font-size:12px;">' + fmtInt(r.tx_7d) + '</td>' +
          '<td class="num-col mono nowrap" style="font-size:12px;font-weight:500;">' + fmtInt(r.tx_30d) + '</td>' +
          '<td class="num-col mono nowrap" style="font-size:12px;">' + fmtInt(r.unique_senders_30d) + '</td>' +
          '<td class="num-col mono nowrap c-sec" style="font-size:12px;">' + escHtml(fmtDateOnly(r.first_seen_utc)) + '</td>' +
        '</tr>'
      );
    }

    function buildProjectComparatorHtml() {
      if (allRwp.length < 2) return '';
      const entById = {};
      allRwp.forEach(function (p) { entById[p.id] = p; });
      const leftId = entById[STATE.compLeftId] ? STATE.compLeftId : allRwp[0].id;
      const rightId = entById[STATE.compRightId] ? STATE.compRightId : (allRwp[2] ? allRwp[2].id : allRwp[1].id);
      const a = entById[leftId];
      const b = entById[rightId];
      const ed = STATE.data.entity_directory || {};
      function railsList(ent) {
        const deps = (ed[ent.id] && ed[ent.id].rich_meta && ed[ent.id].rich_meta.depends_on) || [];
        if (!deps.length) return t('realworld.compDedicatedOnly');
        return deps.map(function (did) { return (ed[did] && ed[did].name) || did; }).join(', ');
      }
      function optHtml(selId) {
        return allRwp.map(function (p) {
          return '<option value="' + escHtml(p.id) + '"' + (p.id === selId ? ' selected' : '') + '>' + escHtml(p.name) + '</option>';
        }).join('');
      }
      const a30 = Number(a.tx_30d || 0), b30 = Number(b.tx_30d || 0);
      const a180 = Number(a.tx_180d || 0), b180 = Number(b.tx_180d || 0);
      const aAll = Number(a.tx_all || 0), bAll = Number(b.tx_all || 0);
      const aGas = Number(a.gas_burned_all_iota || 0), bGas = Number(b.gas_burned_all_iota || 0);
      return (
        '<div class="comparator-box" id="rw-project-comparator">' +
          '<div class="sec-head" style="margin-bottom:14px;">' +
            '<div>' +
              '<div class="sec-kicker">' + escHtml(t('realworld.compKicker')) + '</div>' +
              '<h3 class="sec-title" style="font-size:19px;">' + escHtml(t('realworld.compTitle')) + '</h3>' +
            '</div>' +
          '</div>' +
          '<div class="comparator-controls">' +
            '<div class="comparator-select-group">' +
              '<label class="comparator-select-lbl" for="comp-select-left">' + escHtml(t('realworld.compSelectA')) + '</label>' +
              '<select class="swiss-select" id="comp-select-left">' + optHtml(leftId) + '</select>' +
            '</div>' +
            '<button type="button" class="comparator-swap-btn" id="btn-comp-swap" title="' + escHtml(t('realworld.compSwapTitle')) + '" aria-label="' + escHtml(t('realworld.compSwapTitle')) + '">⇄</button>' +
            '<div class="comparator-select-group">' +
              '<label class="comparator-select-lbl" for="comp-select-right">' + escHtml(t('realworld.compSelectB')) + '</label>' +
              '<select class="swiss-select" id="comp-select-right">' + optHtml(rightId) + '</select>' +
            '</div>' +
          '</div>' +
          '<div class="table-wrap">' +
            '<table class="comparator-table" id="rw-comparator-table">' +
              '<thead><tr>' +
                '<th class="comp-metric-col">' + escHtml(t('realworld.compColMetric')) + '</th>' +
                '<th class="comp-val-col">' + escHtml(a.name) + '</th>' +
                '<th class="comp-val-col">' + escHtml(b.name) + '</th>' +
              '</tr></thead>' +
              '<tbody>' +
                '<tr><td class="comp-metric-col">' + escHtml(t('realworld.compRowTier')) + '</td><td>' + statusBadgeForEntity(a, 'project', salusCount) + '</td><td>' + statusBadgeForEntity(b, 'project', salusCount) + '</td></tr>' +
                '<tr><td class="comp-metric-col">' + escHtml(t('realworld.compRowTx30')) + '</td><td class="mono ' + (a30 > b30 ? 'comp-leader' : '') + '">' + (a.tx_30d == null ? '—' : fmtInt(a30) + ' TX') + '</td><td class="mono ' + (b30 > a30 ? 'comp-leader' : '') + '">' + (b.tx_30d == null ? '—' : fmtInt(b30) + ' TX') + '</td></tr>' +
                '<tr><td class="comp-metric-col">' + escHtml(t('realworld.compRowTx180')) + '</td><td class="mono ' + (a180 > b180 ? 'comp-leader' : '') + '">' + (a.tx_180d == null ? '—' : fmtInt(a180) + ' TX') + '</td><td class="mono ' + (b180 > a180 ? 'comp-leader' : '') + '">' + (b.tx_180d == null ? '—' : fmtInt(b180) + ' TX') + '</td></tr>' +
                '<tr><td class="comp-metric-col">' + escHtml(t('realworld.compRowTxAll')) + '</td><td class="mono ' + (aAll > bAll ? 'comp-leader' : '') + '">' + (a.tx_all == null ? '—' : fmtInt(aAll) + ' TX') + '</td><td class="mono ' + (bAll > aAll ? 'comp-leader' : '') + '">' + (b.tx_all == null ? '—' : fmtInt(bAll) + ' TX') + '</td></tr>' +
                '<tr><td class="comp-metric-col">' + escHtml(t('realworld.compRowGasAll')) + '</td><td class="mono c-ochre">' + (a.gas_burned_all_iota == null ? '—' : escHtml(fmtBurnIota(aGas) + ' (' + fmtBurnIota(a.gas_burned_30d_iota || 0) + ' 30D)')) + '</td><td class="mono c-ochre">' + (b.gas_burned_all_iota == null ? '—' : escHtml(fmtBurnIota(bGas) + ' (' + fmtBurnIota(b.gas_burned_30d_iota || 0) + ' 30D)')) + '</td></tr>' +
                '<tr><td class="comp-metric-col">' + escHtml(t('realworld.compRowGasless')) + '</td><td>' + gaslessBadgeHtml(a.sponsored_pct_30d, a.tx_30d) + '</td><td>' + gaslessBadgeHtml(b.sponsored_pct_30d, b.tx_30d) + '</td></tr>' +
                '<tr><td class="comp-metric-col">' + escHtml(t('realworld.compRowSuccess')) + '</td><td class="mono">' + (a.success_rate_30d_pct != null ? fmtDec(a.success_rate_30d_pct, 2) + '%' : '—') + '</td><td class="mono">' + (b.success_rate_30d_pct != null ? fmtDec(b.success_rate_30d_pct, 2) + '%' : '—') + '</td></tr>' +
                '<tr><td class="comp-metric-col">' + escHtml(t('realworld.compRowRails')) + '</td><td>' + escHtml(railsList(a)) + '</td><td>' + escHtml(railsList(b)) + '</td></tr>' +
                '<tr><td class="comp-metric-col">' + escHtml(t('realworld.compRowLast')) + '</td><td class="mono c-sec">' + escHtml(fmtDateOnly(a.last_active_utc)) + '</td><td class="mono c-sec">' + escHtml(fmtDateOnly(b.last_active_utc)) + '</td></tr>' +
                '<tr><td class="comp-metric-col">' + escHtml(t('realworld.compRowDossier')) + '</td><td><button type="button" class="cta-btn cta-btn-sm" data-entity-id="' + escHtml(a.id) + '">' + escHtml(t('realworld.compOpenBtn')) + '</button></td><td><button type="button" class="cta-btn cta-btn-sm" data-entity-id="' + escHtml(b.id) + '">' + escHtml(t('realworld.compOpenBtn')) + '</button></td></tr>' +
              '</tbody>' +
            '</table>' +
          '</div>' +
        '</div>'
      );
    }

    const rwGaslessPct = (STATE.data.gas_sponsorship && STATE.data.gas_sponsorship.summary_30d && STATE.data.gas_sponsorship.summary_30d.real_world_gasless_pct != null)
      ? Number(STATE.data.gas_sponsorship.summary_30d.real_world_gasless_pct) : 99.1;
    const rwOpenerHtml = renderSplitOpener({
      id: 'rw-split-opener',
      kicker: t('realworld.s1Kicker'),
      title: t('realworld.s1Title'),
      intro: t('w7.opRwIntro'),
      facts: [
        { label: t('realworld.card1Label'), val: fmtInt(act.real_world_projects_tx), sub: t('parity.projectsWin', { n: fmtInt(allRwp.length), win: winLabel }), cls: 'c-emerald' },
        { label: t('realworld.card2Label'), val: fmtInt(fwFullWinTx), sub: t('parity.gaslessWin', { pct: fmtDec(fwSponPct30, 1), win: winLabel }), cls: 'c-cobalt' },
        { label: t('w7.ed1M2Lbl'), val: fmtDec(rwGaslessPct, 1) + '%', sub: t('parity.costPer1kProofs', { usd: fmtUsd(cost1kUsd, 4) }), cls: 'c-emerald' }
      ],
      chartKind: 'realworld',
      htrId: 'rw-main',
      htrTake: t('w7.htr.rwTake'),
      htrBody: t('w7.htr.rwBody'),
      actionsHtml:
        '<div class="seg-toggle" role="group" aria-label="Real World timeframe" id="rw-win-toggle">' +
          '<button type="button" class="seg-btn ' + (winKey === '30d' ? 'active' : '') + '" data-rw-win="30d">' + escHtml(fmtWinBadgeLocalized('30d')) + '</button>' +
          '<button type="button" class="seg-btn ' + (winKey === '90d' ? 'active' : '') + '" data-rw-win="90d">' + escHtml(fmtWinBadgeLocalized('90d')) + '</button>' +
          '<button type="button" class="seg-btn ' + (winKey === '180d' ? 'active' : '') + '" data-rw-win="180d">' + escHtml(fmtWinBadgeLocalized('180d')) + '</button>' +
          '<button type="button" class="seg-btn ' + (winKey === 'all' ? 'active' : '') + '" data-rw-win="all">' + escHtml(fmtWinBadgeLocalized('all')) + '</button>' +
        '</div>' +
        '<button type="button" class="ed-link-btn" data-jump-tab="realworld" data-jump-section="#section-rw-outlook">' + escHtml(t('search.outlookLabel')) + ' ↓</button>'
    });

    const rwHftAndRadarHtml =
      '<div class="rw-subsection" id="rw-section-hft" style="margin-top:0;">' +
        '<div class="rw-sub-head accent-ochre">' +
          '<div>' +
            '<div class="rw-sub-title">' + escHtml(t('realworld.secCTitle')) + '</div>' +
            '<div class="rw-sub-desc">' + escHtml(t('realworld.secCSub')) + '</div>' +
          '</div>' +
          '<div class="controls-row">' +
            '<span class="rw-sub-meta">' + escHtml(t('realworld.secCRight', { count: filteredHft.length, burn: fmtBurnIota(act.hft_gas_burned_iota), winLabel: winLabel })) + '</span>' +
            '<button type="button" class="cta-btn cta-btn-sm" id="btn-open-real-markets-rw" data-open-real-markets="realworld">' + escHtml(t('realworld.rmForensicsBtn')) + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="table-wrap">' +
          '<table class="swiss-table mobile-compact-table" id="rw-table-hft">' +
            '<thead><tr>' +
              '<th>' + escHtml(t('realworld.colHftProto')) + '</th>' +
              '<th class="num-col">' + escHtml(t('realworld.colTxWin', { winLabel: winLabel })) + '</th>' +
              '<th class="mob-hide">' + escHtml(t('realworld.colSpark', { sparkLabel: sparkLabel })) + '</th>' +
              '<th class="num-col mob-hide">' + escHtml(t('realworld.colSenders')) + '</th>' +
              '<th class="mob-hide">' + escHtml(t('realworld.colSponsor')) + '</th>' +
              '<th class="num-col">' + escHtml(t('realworld.colBurnWin', { gasLabel: gasLabel })) + '</th>' +
              '<th class="num-col mob-hide">' + escHtml(t('realworld.colLastActive')) + '</th>' +
            '</tr></thead>' +
            '<tbody>' + (filteredHft.length ? filteredHft.map(renderHftRow).join('') : '<tr><td colspan="7" class="mono c-muted" style="padding:16px 0;">' + escHtml(t('realworld.noMatches')) + '</td></tr>') + '</tbody>' +
          '</table>' +
        '</div>' +
      '</div>' +
      '<div class="rw-subsection" id="rw-section-radar">' +
        '<div class="rw-sub-head">' +
          '<div>' +
            '<div class="rw-sub-title">' + escHtml(t('realworld.secDTitle')) + '</div>' +
            '<div class="rw-sub-desc">' + escHtml(t('realworld.secDSub')) + '</div>' +
          '</div>' +
          '<div class="rw-sub-meta">' + escHtml(t('realworld.secDRight', { count: filteredRadar.length, newCount: radarNewCount })) + '</div>' +
        '</div>' +
        '<div class="table-wrap">' +
          '<table class="swiss-table" id="rw-table-radar">' +
            '<thead><tr>' +
              '<th>' + escHtml(t('realworld.radarColPkg')) + '</th>' +
              '<th>' + escHtml(t('realworld.radarColMods')) + '</th>' +
              '<th class="num-col">' + escHtml(t('realworld.radarCol7d')) + '</th>' +
              '<th class="num-col">' + escHtml(t('realworld.radarCol30d')) + '</th>' +
              '<th class="num-col">' + escHtml(t('realworld.radarColSenders')) + '</th>' +
              '<th class="num-col">' + escHtml(t('realworld.radarColFirst')) + '</th>' +
            '</tr></thead>' +
            '<tbody>' + (filteredRadar.length ? filteredRadar.map(renderRadarRow).join('') : '<tr><td colspan="6" class="mono c-muted" style="padding:16px 0;">' + escHtml(t('realworld.noMatches')) + '</td></tr>') + '</tbody>' +
          '</table>' +
        '</div>' +
      '</div>';

    panel.innerHTML =
      '<div class="section-block" id="rw-sec-scorecards">' +
        rwOpenerHtml +
        renderMobJumpRail([
          { label: t('mobile.jumpOverview'), target: '#rw-sec-scorecards' },
          { label: t('mobile.jumpChart'), target: '#section-rw-donut' },
          { label: t('mobile.jumpLedger'), target: '#rw-sec-ledgers' },
          { label: t('mobile.jumpTech'), target: '#drawer-rw-outlook', openDrawer: 'rw-outlook' }
        ]) +

        '<div class="scorecard-grid-4">' +
          '<div class="score-card accent-emerald">' +
            '<div class="score-kicker">' + escHtml(t('realworld.card1Label')) + '</div>' +
            '<div class="score-val c-emerald">' + fmtInt(act.real_world_projects_tx) + '<span class="score-unit">' + winLabel + ' TX</span></div>' +
            '<div class="score-sub">' + escHtml(t('realworld.card1Sub', { live: allRwp.length, burn: fmtBurnIota(act.real_world_projects_gas_iota), winLabel: winLabel })) + '</div>' +
          '</div>' +
          '<div class="score-card accent-cobalt">' +
            '<div class="score-kicker">' + escHtml(t('realworld.card2Label')) + '</div>' +
            '<div class="score-val c-cobalt">' + fmtInt(fwFullWinTx) + '<span class="score-unit">' + winLabel + ' RAIL TX</span></div>' +
            '<div class="score-sub">' + escHtml(t('realworld.card2Sub', { fullTx: fmtInt(fwFullWinTx), unattrTx: fmtInt(act.iota_frameworks_tx), spon: fmtDec(fwSponPct30, 1), winLabel: winLabel })) + '</div>' +
          '</div>' +
          '<div class="score-card accent-ochre">' +
            '<div class="score-kicker">' + escHtml(t('realworld.card3Label')) + '</div>' +
            '<div class="score-val">' + fmtCompactCount(act.hft_fee_paying_tx) + '<span class="score-unit">' + winLabel + ' TX</span></div>' +
            '<div class="score-sub">' + escHtml(t('realworld.card3Sub', { burn: fmtBurnIota(act.hft_gas_burned_iota), burnShare: fmtDec(hftBurnShare, 1) })) + '</div>' +
          '</div>' +
          '<div class="score-card accent-teal">' +
            '<div class="score-kicker">' + escHtml(t('realworld.card4Label')) + '</div>' +
            '<div class="score-val">' + fmtCompactCount(act.defi_bridge_native_tx) + '<span class="score-unit">' + winLabel + ' TX</span></div>' +
            '<div class="score-sub">' + escHtml(t('realworld.card4Sub', { burn: fmtBurnIota(act.defi_bridge_native_gas_iota) })) + '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +

      /* SECTION 01B: REAL-WORLD DONUT */
      '<div class="section-block compact-gap" id="section-rw-donut">' +
        '<div class="sec-head">' +
          '<div>' +
            '<div class="sec-kicker">' + escHtml(t('realworld.donutKicker')) + '</div>' +
            '<h2 class="sec-title">' + escHtml(t('realworld.donutTitle', { winLabel: donutWinLabel })) + '</h2>' +
          '</div>' +
          '<div class="sec-right">' +
            '<div class="controls-row">' +
              '<div class="seg-toggle" role="group" aria-label="Donut timeframe" id="rw-donut-win-toggle">' +
                '<button type="button" class="seg-btn ' + (donutWin === '30d' ? 'active' : '') + '" data-donut-win="30d">' + escHtml(fmtWinBadgeLocalized('30d')) + '</button>' +
                '<button type="button" class="seg-btn ' + (donutWin === '90d' ? 'active' : '') + '" data-donut-win="90d">' + escHtml(fmtWinBadgeLocalized('90d')) + '</button>' +
                '<button type="button" class="seg-btn ' + (donutWin === '180d' ? 'active' : '') + '" data-donut-win="180d">' + escHtml(fmtWinBadgeLocalized('180d')) + '</button>' +
                '<button type="button" class="seg-btn ' + (donutWin === '360d' ? 'active' : '') + '" data-donut-win="360d">' + escHtml(fmtWinBadgeLocalized('360d')) + '</button>' +
                '<button type="button" class="seg-btn ' + (donutWin === 'all' ? 'active' : '') + '" data-donut-win="all">' + escHtml(fmtWinBadgeLocalized('all')) + '</button>' +
              '</div>' +
              '<div class="seg-toggle" role="group" aria-label="Donut project scope" id="rw-donut-mode-toggle">' +
                '<button type="button" class="seg-btn ' + (!exclTuring ? 'active' : '') + '" data-donut-mode="all">' + escHtml(t('realworld.donutModeAll')) + '</button>' +
                '<button type="button" class="seg-btn ' + (exclTuring ? 'active' : '') + '" data-donut-mode="excl_turing">' + escHtml(t('realworld.donutModeExcl')) + '</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="donut-frame">' +
          '<div class="donut-svg-wrap">' +
            window.IOTA_CHARTS.renderRealWorldDonutChart(donutSlices, {
              total: donutTotal,
              centerTop: t(exclTuring ? 'realworld.donutCenterExcl' : 'realworld.donutCenterAll', { winLabel: donutWinLabel }),
              centerSub: t('realworld.donutActiveCount', { n: donutSlices.length }),
              clickNote: t('realworld.donutClickNote')
            }) +
          '</div>' +
          '<div class="table-wrap">' +
            (donutSlices.length
              ? '<table class="donut-legend-table">' +
                  '<thead><tr>' +
                    '<th>' + escHtml(t('realworld.donutColProject')) + '</th>' +
                    '<th style="text-align:right;">' + escHtml(t('realworld.donutColTx', { winLabel: donutWinLabel })) + '</th>' +
                    '<th style="text-align:right;">' + escHtml(t('realworld.donutColShare')) + '</th>' +
                    '<th>' + escHtml(t('realworld.donutColSplit')) + '</th>' +
                  '</tr></thead>' +
                  '<tbody>' +
                    donutSlices.map(function (s) {
                      const shareStr = s.sharePct > 0 && s.sharePct < 0.01 ? '<0.01%' : fmtDec(s.sharePct, 2) + '%';
                      return (
                        '<tr data-entity-id="' + escHtml(s.id) + '">' +
                          '<td><div style="display:flex;align-items:center;"><span class="donut-dot" style="background:' + s.color + ';"></span><span style="font-weight:500;">' + escHtml(s.name) + '</span><span class="details-cue">' + escHtml(t('realworld.detailsCue')) + '</span></div></td>' +
                          '<td class="mono nowrap" style="text-align:right;font-weight:500;">' + fmtInt(s.tx) + '</td>' +
                          '<td class="mono nowrap" style="text-align:right;color:#4A4A4A;">' + shareStr + '</td>' +
                          '<td class="mono nowrap tip-trigger" tabindex="0" style="font-size:11px;color:#525252;"' + buildTipAttrs(s.tip.title, s.tip.rows, s.tip.note) + '>' + escHtml(s.splitNote) + '</td>' +
                        '</tr>'
                      );
                    }).join('') +
                  '</tbody>' +
                '</table>'
              : '<div class="mono c-muted" style="padding:20px 0;">' + escHtml(t('realworld.donutEmpty')) + '</div>') +
          '</div>' +
        '</div>' +
      '</div>' +

      /* SECTION 02: REAL-WORLD PROJECTS [ A ] & SHARED FRAMEWORKS [ B ] */
      '<div class="section-block" id="rw-sec-ledgers">' +
        '<div class="sec-head">' +
          '<div>' +
            '<div class="sec-kicker">' + escHtml(t('realworld.s2Kicker')) + '</div>' +
            '<h2 class="sec-title">' + escHtml(t('realworld.s2Title', { winLabel: winLabel })) + '</h2>' +
          '</div>' +
          '<div class="sec-right">' +
            '<input type="search" class="swiss-input" id="rw-search-input" value="' + escHtml(STATE.rwFilter) + '" placeholder="' + escHtml(t('realworld.searchPlaceholder')) + '" aria-label="Filter entities" />' +
          '</div>' +
        '</div>' +

        '<div class="stage-filter-bar" id="rw-lifecycle-chips">' +
          '<div class="stage-chip-row" role="group" aria-label="Lifecycle stage filter">' +
            '<button type="button" class="stage-chip ' + (STATE.rwStageFilter === 'all' ? 'active' : '') + '" data-rw-stage="all">' + escHtml(t('realworld.stageAll', { n: stageCounts.all })) + '</button>' +
            '<button type="button" class="stage-chip ' + (STATE.rwStageFilter === 'production' ? 'active' : '') + '" data-rw-stage="production">' + escHtml(t('realworld.stageProduction', { n: stageCounts.production })) + '</button>' +
            '<button type="button" class="stage-chip ' + (STATE.rwStageFilter === 'pilot' ? 'active' : '') + '" data-rw-stage="pilot">' + escHtml(t('realworld.stagePilot', { n: stageCounts.pilot })) + '</button>' +
            '<button type="button" class="stage-chip ' + (STATE.rwStageFilter === 'watchlist' ? 'active' : '') + '" data-rw-stage="watchlist">' + escHtml(t('realworld.stageWatchlist', { n: stageCounts.watchlist })) + '</button>' +
          '</div>' +
        '</div>' +

        '<div class="rw-subsection" id="rw-section-projects">' +
          '<div class="rw-sub-head accent-emerald">' +
            '<div>' +
              '<div class="rw-sub-title">' + escHtml(t('realworld.secATitle')) + '</div>' +
              '<div class="rw-sub-desc">' + escHtml(t('realworld.secASub')) + '</div>' +
            '</div>' +
            '<div class="rw-sub-meta">' + escHtml(t('realworld.secARight', { count: filteredProjects.length, tx: fmtInt(act.real_world_projects_tx), winLabel: winLabel })) + '</div>' +
          '</div>' +
          '<div class="table-wrap">' +
            '<table class="swiss-table mobile-compact-table" id="rw-table-projects">' +
              '<thead><tr>' +
                '<th class="sortable" data-rw-sort="name">' + escHtml(t('realworld.colProject')) + sortIndHtml(STATE.rwSortCol, STATE.rwSortDir, 'name') + '</th>' +
                '<th class="num-col sortable" data-rw-sort="tx">' + escHtml(t('realworld.colTxWin', { winLabel: winLabel })) + sortIndHtml(STATE.rwSortCol, STATE.rwSortDir, 'tx') + '</th>' +
                '<th class="mob-hide">' + escHtml(t('realworld.colSpark', { sparkLabel: sparkLabel })) + '</th>' +
                '<th class="num-col sortable mob-hide" data-rw-sort="gas">' + escHtml(t('realworld.colBurnWin', { gasLabel: gasLabel })) + sortIndHtml(STATE.rwSortCol, STATE.rwSortDir, 'gas') + '</th>' +
                '<th class="num-col sortable" data-rw-sort="gasless">' + escHtml(t('realworld.colGasless')) + sortIndHtml(STATE.rwSortCol, STATE.rwSortDir, 'gasless') + '</th>' +
                '<th class="num-col sortable mob-hide" data-rw-sort="last">' + escHtml(t('realworld.colLastActive')) + sortIndHtml(STATE.rwSortCol, STATE.rwSortDir, 'last') + '</th>' +
                '<th class="num-col mob-hide">' + escHtml(t('realworld.colStatus')) + '</th>' +
              '</tr></thead>' +
              '<tbody>' + (filteredProjects.length ? filteredProjects.map(renderProjectRow).join('') : '<tr><td colspan="7" class="mono c-muted" style="padding:16px 0;">' + escHtml(t('realworld.noMatches')) + '</td></tr>') + '</tbody>' +
            '</table>' +
          '</div>' +
        '</div>' +

        '<div class="rw-subsection" id="rw-section-frameworks">' +
          '<div class="rw-sub-head accent-cobalt">' +
            '<div>' +
              '<div class="rw-sub-title">' + escHtml(t('realworld.secBTitle')) + infoBtnHtml('shared_rails') + '</div>' +
              '<div class="rw-sub-desc">' + escHtml(t('realworld.secBSub')) + '</div>' +
            '</div>' +
            '<div class="rw-sub-meta">' + escHtml(t('realworld.secBRight', { count: filteredFrameworks.length, tx: fmtInt(fwFullWinTx), winLabel: winLabel })) + '</div>' +
          '</div>' +
          (function () {
            const fwDaily = STATE.data.sentio_historical && STATE.data.sentio_historical.framework_daily_stacked;
            if (!fwDaily || !window.IOTA_CHARTS || typeof window.IOTA_CHARTS.renderFrameworksStackedChart !== 'function') return '';
            const fwMode = STATE.fwChartMode || 'full_rail';
            const fwWin = Number(STATE.fwChartWinDays || 90);
            const fwTitleKey = fwMode === 'residual' ? 'wave4Addons.fwChartTitleResidual' : 'wave4Addons.fwChartTitleFull';
            const fwSvg = window.IOTA_CHARTS.renderFrameworksStackedChart(STATE.data, { lang: STATE.lang, mode: fwMode, windowDays: fwWin });
            return (
              '<div class="fw-chart-panel" id="rw-frameworks-chart-card">' +
                '<div class="tier2-top">' +
                  '<div><div class="sec-kicker" style="margin-bottom:2px;">' + escHtml(t('wave4Addons.fwChartKicker')) + '</div><div class="mono" style="font-size:11px;font-weight:500;color:#000000;">' + escHtml(t(fwTitleKey, { days: fwWin })) + '</div></div>' +
                  '<div class="controls-row">' +
                    '<div class="seg-toggle seg-toggle-sm" role="group" aria-label="Frameworks chart mode" id="rw-fw-mode-toggle">' +
                      '<button type="button" class="seg-btn ' + (fwMode === 'full_rail' ? 'active' : '') + '" data-fw-chart-mode="full_rail">' + escHtml(t('wave4Addons.fwModeFull')) + '</button>' +
                      '<button type="button" class="seg-btn ' + (fwMode === 'residual' ? 'active' : '') + '" data-fw-chart-mode="residual">' + escHtml(t('wave4Addons.fwModeResidual')) + '</button>' +
                    '</div>' +
                    '<div class="seg-toggle seg-toggle-sm" role="group" aria-label="Frameworks chart window" id="rw-fw-win-toggle">' +
                      '<button type="button" class="seg-btn ' + (fwWin === 30 ? 'active' : '') + '" data-fw-chart-win="30">' + escHtml(fmtWinBadgeLocalized('30d')) + '</button>' +
                      '<button type="button" class="seg-btn ' + (fwWin === 90 ? 'active' : '') + '" data-fw-chart-win="90">' + escHtml(fmtWinBadgeLocalized('90d')) + '</button>' +
                      '<button type="button" class="seg-btn ' + (fwWin === 180 ? 'active' : '') + '" data-fw-chart-win="180">' + escHtml(fmtWinBadgeLocalized('180d')) + '</button>' +
                    '</div>' +
                  '</div>' +
                '</div>' +
                '<div id="rw-frameworks-chart-svg">' + fwSvg + '</div>' +
              '</div>'
            );
          })() +
          '<div class="table-wrap">' +
            '<table class="swiss-table mobile-compact-table" id="rw-table-frameworks">' +
              '<thead><tr>' +
                '<th>' + escHtml(t('realworld.colFramework')) + '</th>' +
                '<th class="num-col">' + escHtml(t('realworld.colTxWin', { winLabel: winLabel })) + '</th>' +
                '<th class="mob-hide">' + escHtml(t('realworld.colSpark', { sparkLabel: sparkLabel })) + '</th>' +
                '<th class="num-col mob-hide">' + escHtml(t('realworld.colSenders')) + '</th>' +
                '<th class="mob-hide">' + escHtml(t('realworld.colSponsor')) + '</th>' +
                '<th class="num-col">' + escHtml(t('realworld.colBurnWin', { gasLabel: gasLabel })) + '</th>' +
                '<th class="num-col mob-hide">' + escHtml(t('realworld.colLastActive')) + '</th>' +
              '</tr></thead>' +
              '<tbody>' + (filteredFrameworks.length ? filteredFrameworks.map(renderFrameworkRow).join('') : '<tr><td colspan="7" class="mono c-muted" style="padding:16px 0;">' + escHtml(t('realworld.noMatches')) + '</td></tr>') + '</tbody>' +
            '</table>' +
          '</div>' +
        '</div>' +

        /* WAVE 6+8 SWISS GALLERY 2.0 FLAGSHIP VISUAL GALLERIES: OROBO, OTOMORPH, TURINGCERTS & SALUS */
        '<div id="sw2-rw-orobo-mount" class="sw2-host-band"></div>' +
        '<div id="sw2-rw-otomorph-mount" class="sw2-host-band"></div>' +
        '<div id="sw2-rw-turing-mount" class="sw2-host-band"></div>' +
        '<div id="sw2-rw-salus-mount" class="sw2-host-band"></div>' +

        /* PROGRESSIVE DISCLOSURE DRAWERS: COMPARATOR, HFT/RADAR, 2027-2028 OUTLOOK */
        renderProgDrawer({
          id: 'rw-comparator',
          wrapperId: 'drawer-rw-comparator',
          kicker: t('w7.rwCompKicker'),
          title: t('w7.rwCompTitle'),
          meta: t('w7.rwCompMeta'),
          bodyHtml: buildProjectComparatorHtml()
        }) +
        renderProgDrawer({
          id: 'rw-hft-radar',
          wrapperId: 'drawer-rw-hft-radar',
          kicker: t('w7.rwHftRadarKicker'),
          title: t('w7.rwHftRadarTitle'),
          meta: t('w7.rwHftRadarMeta', { hft: filteredHft.length, radar: filteredRadar.length }),
          bodyHtml: rwHftAndRadarHtml
        }) +
        renderProgDrawer({
          id: 'rw-outlook',
          wrapperId: 'drawer-rw-outlook',
          kicker: t('w7.rwOutlookKicker'),
          title: t('w7.rwOutlookTitle'),
          meta: t('w7.rwOutlookMeta'),
          bodyHtml: renderOutlookSimulatorSection()
        }) +

        '<div class="editorial-footnote">' + escHtml(t('realworld.completeDaysFoot', { end: ea.as_of_complete_utc_day, batches: fmtInt(salusCount) })) + '</div>' +
      '</div>';
    ensureMobileReadoutBars(panel);
    mountSw2Module(panel.querySelector('#sw2-rw-orobo-mount'), 'renderOroboGallery', { compact: true });
    mountSw2Module(panel.querySelector('#sw2-rw-otomorph-mount'), 'renderOtomorphGallery', { compact: true });
    mountSw2Module(panel.querySelector('#sw2-rw-turing-mount'), 'renderTuringExplorer');
    mountSw2Module(panel.querySelector('#sw2-rw-salus-mount'), 'renderSalusExplorer');
    bindSw2Glossary(panel);
  }

  /* ------------------------------------------------------------------------
     DEDICATED SUBPAGE: REAL MARKETS DEEP-DIVE FORENSICS (#real-markets)
     ------------------------------------------------------------------------ */
  function renderRealMarketsForensics() {
    const panel = document.getElementById('panel-real-markets');
    const rmf = STATE.data.sentio_historical.real_markets_forensics;
    if (!rmf) {
      panel.innerHTML = '<div class="editorial-footnote">REAL Markets forensics data unavailable.</div>';
      return;
    }
    const partial = getPartialTodayUtc();
    const rmWin = ['30d', '90d', 'all'].indexOf(STATE.rmForensicsWin) !== -1 ? STATE.rmForensicsWin : '90d';
    const rmWinLbl = fmtWinBadgeLocalized(rmWin);
    const rmWinLong = t(rmWin === '30d' ? 'realMarkets.winLong30d' : rmWin === '90d' ? 'realMarkets.winLong90d' : 'realMarkets.winLongAll');
    const rmAllDaily = (Array.isArray(rmf.daily_all) && rmf.daily_all.length ? rmf.daily_all : (rmf.daily_30d || []))
      .filter(function (r) { return !partial || r.d !== partial; });
    const dailyRows = rmWin === '30d' ? rmAllDaily.slice(-30) : rmWin === '90d' ? rmAllDaily.slice(-90) : rmAllDaily;

    const allVaultRows = getCompleteRealMarketsHistory();
    const vaultRows = rmWin === '30d' ? allVaultRows.slice(-30) : rmWin === '90d' ? allVaultRows.slice(-90) : allVaultRows;
    const vaultLatest = allVaultRows.length ? allVaultRows[allVaultRows.length - 1].balance_usd : 1472452;

    const winSum = (rmf.window_summaries && rmf.window_summaries[rmWin]) || null;
    const winDays = winSum ? Number(winSum.window_days || dailyRows.length || 30) : Number(rmf.window_days || dailyRows.length || 30);
    const winRange = (winSum && Array.isArray(winSum.date_range_utc) && winSum.date_range_utc.length >= 2)
      ? winSum.date_range_utc
      : (dailyRows.length ? [dailyRows[0].d, dailyRows[dailyRows.length - 1].d] : (rmf.date_range_utc || ['—', '—']));
    const winTotalPtbs = winSum ? Number(winSum.total_ptbs || 0) : Number(rmf.total_ptbs || 0);
    const winCrankTx = winSum ? Number(winSum.pure_crank_oracle_tx || 0) : Number(rmf.pure_crank_oracle_tx || 0);
    const winTradeTx = winSum ? Number(winSum.matched_trades_tx || 0) : Number(rmf.matched_trades_tx || 0);
    const winLiqTx = winSum ? Number(winSum.liquidations_tx || 0) : Number(rmf.liquidations_tx || 0);
    const winGasIota = winSum ? Number(winSum.gas_burned_iota || 0) : Number(rmf.gas_burned_iota || 0);
    const winHumans = winSum ? Number(winSum.human_trader_wallets || 0) : Number(rmf.human_trader_wallets_30d || 0);
    const winUserActions = winSum
      ? Number(winSum.user_deposit_withdraw_tx || 0)
      : (Number(rmf.deposit_tx || 0) + Number(rmf.withdraw_req_tx || 0) + Number(rmf.account_create_tx || 0));

    const totalPtbsDen = Math.max(1, winTotalPtbs);
    const crankPct = (winCrankTx / totalPtbsDen) * 100;
    const tradePct = (winTradeTx / totalPtbsDen) * 100;
    const tradesPerDay = winTradeTx / Math.max(1, dailyRows.length || winDays || 30);
    const crankPct30 = (Number(rmf.pure_crank_oracle_tx || 0) / Math.max(1, Number(rmf.total_ptbs || 1))) * 100;

    const mode = STATE.rmChartMode;
    let chartSvg = '';
    let chartLegend = '';
    if (mode === 'vault') {
      chartSvg = window.IOTA_CHARTS.renderRealMarketsVaultChart(vaultRows, { lang: STATE.lang, windowLabel: rmWinLbl });
      chartLegend = '<span class="leg-item"><span class="leg-line" style="color:#1E40AF;"></span>' + escHtml(t('realMarkets.legendVault')) + '</span>';
    } else if (mode === 'humans') {
      chartSvg = window.IOTA_CHARTS.renderRealMarketsForensicsChart(dailyRows, { mode: 'humans', lang: STATE.lang, windowLabel: rmWinLbl });
      chartLegend = '<span class="leg-item"><span class="ml-swatch" style="background:#15803D;"></span>' + escHtml(t('realMarkets.legendHumans')) + '</span>';
    } else {
      chartSvg = window.IOTA_CHARTS.renderRealMarketsForensicsChart(dailyRows, { mode: 'trades_cranks', lang: STATE.lang, windowLabel: rmWinLbl });
      chartLegend =
        '<span class="leg-item"><span class="ml-swatch" style="background:#1E40AF;"></span>' + escHtml(t('realMarkets.legendTrades')) + '</span>' +
        '<span class="leg-item"><span class="leg-line dashed" style="color:#B45309;"></span>' + escHtml(t('realMarkets.legendCranks')) + '</span>';
    }

    function fnRoleBadge(role) {
      if (role === 'matched_trades') return '<span class="tag-badge tag-cobalt">' + escHtml(t('realMarkets.badgeTrade')) + '</span>';
      if (role === 'direct_user_actions') return '<span class="tag-badge tag-verified">' + escHtml(t('realMarkets.badgeUser')) + '</span>';
      if (role === 'liquidations') return '<span class="tag-badge tag-red">' + escHtml(t('realMarkets.badgeLiq')) + '</span>';
      if (role === 'admin_setup') return '<span class="tag-badge tag-watch">' + escHtml(t('realMarkets.badgeAdmin')) + '</span>';
      return '<span class="tag-badge tag-pending">' + escHtml(t('realMarkets.badgeCrank')) + '</span>';
    }

    function senderRoleBadge(role) {
      if (role === 'human_trader') return '<span class="tag-badge tag-verified">' + escHtml(t('realMarkets.roleHuman')) + '</span>';
      if (role === 'sequencer') return '<span class="tag-badge tag-cobalt">' + escHtml(t('realMarkets.roleSeq')) + '</span>';
      if (role === 'oracle_crank') return '<span class="tag-badge tag-pending">' + escHtml(t('realMarkets.roleOracle')) + '</span>';
      if (role === 'funding_crank') return '<span class="tag-badge tag-pending">' + escHtml(t('realMarkets.roleFunding')) + '</span>';
      if (role === 'keeper_bot') return '<span class="tag-badge tag-watch">' + escHtml(t('realMarkets.roleKeeper')) + '</span>';
      return '<span class="tag-badge tag-watch">' + escHtml(t('realMarkets.roleAdmin')) + '</span>';
    }

    const rSum = rmf.sender_role_summary || {};
    const roleCards = [
      { k: t('realMarkets.roleSeq'), obj: rSum.sequencer, cls: 'c-cobalt' },
      { k: t('realMarkets.roleOracle'), obj: rSum.oracle_crank, cls: 'c-ochre' },
      { k: t('realMarkets.roleFunding'), obj: rSum.funding_crank, cls: 'c-ochre' },
      { k: t('realMarkets.roleKeeper'), obj: rSum.keeper_bot, cls: 'c-sec' },
      { k: t('realMarkets.roleAdmin'), obj: rSum.admin, cls: 'c-muted' },
      { k: t('realMarkets.roleHuman'), obj: rSum.human_trader, cls: 'c-emerald' }
    ];

    const backText = STATE.rmOriginTab === 'realworld' ? t('realMarkets.backToRw') : (STATE.rmOriginTab === 'overview' ? t('deepdives.backOverview') : t('realMarkets.backToDefi'));

    // Wave-4 All-Time 13-Market Perpetuals Performance & Dec 17 v7 Regime Shift
    const v7 = rmf.v7_anomaly_summary || null;
    const allMkts = (rmf.markets_breakdown || []).slice();
    const primaryMkts = allMkts.filter(function (m) { return m.instance !== 'secondary_staging'; });
    const sortedPrimaryMkts = primaryMkts.slice().sort(function (a, b) {
      const col = STATE.rmMktSortCol || 'notional_usd';
      const dir = STATE.rmMktSortDir === 'asc' ? 1 : -1;
      if (col === 'symbol') return String(a.symbol || '').localeCompare(String(b.symbol || '')) * dir;
      return (Number(a[col] || 0) - Number(b[col] || 0)) * dir;
    });
    const stagingMkt = rmf.secondary_staging || null;
    const topAccts = rmf.top_trading_accounts || [];
    const rmAtWin = ['30d', '90d', 'all'].indexOf(STATE.rmAllTimeWin) !== -1 ? STATE.rmAllTimeWin : '90d';
    const rmAtWinLbl = fmtWinBadgeLocalized(rmAtWin);
    const rmAllTimeVolSvg = (window.IOTA_CHARTS && typeof window.IOTA_CHARTS.renderAllTimeDexVolumeChart === 'function')
      ? window.IOTA_CHARTS.renderAllTimeDexVolumeChart(STATE.data, { lang: STATE.lang, source: 'real_markets', window: rmAtWin, windowDays: rmAtWin === '30d' ? 30 : rmAtWin === '90d' ? 90 : null })
      : '';
    const rmCoinSvg = (window.IOTA_CHARTS && typeof window.IOTA_CHARTS.renderRealMarketsCoinChart === 'function')
      ? window.IOTA_CHARTS.renderRealMarketsCoinChart(rmf.markets_breakdown || [], { lang: STATE.lang, metric: STATE.rmCoinMetric || 'volume' })
      : '';

    const wave4RmSectionHtml = rmf.total_notional_usd_all_time
      ? '<div class="section-block compact-gap" id="rm-alltime-section">' +
          '<div class="sec-head">' +
            '<div>' +
              '<div class="sec-kicker">' + escHtml(t('wave4Addons.rmAllTimeKicker')) + '</div>' +
              '<h2 class="sec-title">' + escHtml(t('wave4Addons.rmAllTimeTitle')) + '</h2>' +
            '</div>' +
            '<div class="sec-right"><span>' + escHtml((rmf.all_time_date_range_utc && rmf.all_time_date_range_utc[0]) || '2026-09-28') + ' → ' + escHtml((rmf.all_time_date_range_utc && rmf.all_time_date_range_utc[1]) || '2026-12-21') + '</span></div>' +
          '</div>' +
          '<div class="scorecard-grid-4" style="margin-bottom:20px;">' +
            '<div class="score-card accent-cobalt">' +
              '<div class="score-kicker">' + escHtml(t('wave4Addons.rmKpiVol')) + '</div>' +
              '<div class="score-val c-cobalt">' + escHtml(fmtCompactUsd(rmf.total_notional_usd_all_time)) + '</div>' +
              '<div class="score-sub">' + escHtml(t('wave4Addons.rmKpiVolSub', { fills: fmtCompactCount(rmf.total_fills_all_time), txs: fmtCompactCount(rmf.total_trade_txs_all_time), mkts: fmtInt(rmf.primary_markets_count || primaryMkts.length) })) + '</div>' +
            '</div>' +
            '<div class="score-card accent-emerald">' +
              '<div class="score-kicker">' + escHtml(t('wave4Addons.rmKpiFees')) + '</div>' +
              '<div class="score-val c-emerald">' + escHtml(fmtUsd(rmf.total_net_fees_usd_all_time, 0)) + '</div>' +
              '<div class="score-sub">' + escHtml(t('wave4Addons.rmKpiFeesSub', { pot: fmtUsd(rmf.live_feepot_usd, 0), accts: fmtInt(rmf.unique_trading_accounts) })) + '</div>' +
            '</div>' +
            '<div class="score-card accent-ochre">' +
              '<div class="score-kicker">' + escHtml(t('wave4Addons.rmKpiLiqs')) + '</div>' +
              '<div class="score-val">' + fmtInt(rmf.liquidations_all_time) + '</div>' +
              '<div class="score-sub">' + escHtml(t('wave4Addons.rmKpiLiqsSub', { dep: fmtInt(rmf.deposits_all_time_tx), wdr: fmtInt(rmf.withdraw_processed_all_time_tx) })) + '</div>' +
            '</div>' +
            '<div class="score-card accent-teal">' +
              '<div class="score-kicker">' + escHtml(t('wave4Addons.rmKpiNvda')) + '</div>' +
              '<div class="score-val c-teal">' + escHtml(fmtCompactUsd(v7 ? v7.nvda_day1_vol_usd : 285758)) + '</div>' +
              '<div class="score-sub">' + escHtml(t('wave4Addons.rmKpiNvdaSub', { accts: fmtInt(v7 ? v7.dec21_active_accounts : 67) })) + '</div>' +
            '</div>' +
          '</div>' +
          (v7
            ? '<div class="v7-anomaly-box" id="rm-v7-anomaly-box">' +
                '<div class="mono c-cobalt" style="font-size:11px;font-weight:600;letter-spacing:0.06em;margin-bottom:5px;">' + escHtml(t('wave4Addons.rmV7Title')) + '</div>' +
                '<div style="font-size:12.5px;color:#333333;line-height:1.55;">' + escHtml(v7.summary) + '</div>' +
                '<div class="v7-kpi-row">' +
                  '<div class="v7-kpi-cell"><div class="win-kpi-label">HALTED 2 ACCOUNTS</div><div class="mono c-ochre" style="font-size:14px;font-weight:600;">' + fmtDec(v7.halted_accounts_fill_share_pct, 1) + '% fills</div><div class="mono c-muted">' + fmtDec(v7.halted_accounts_notional_share_pct, 1) + '% notional</div></div>' +
                  '<div class="v7-kpi-cell"><div class="win-kpi-label">DAILY FILLS DROP</div><div class="mono c-red" style="font-size:14px;font-weight:600;">' + fmtDec(v7.fills_drop_pct, 1) + '%</div><div class="mono c-muted">' + fmtCompactCount(v7.pre_v7_avg_daily_fills) + ' → ' + fmtInt(v7.post_v7_avg_daily_fills) + '/d</div></div>' +
                  '<div class="v7-kpi-cell"><div class="win-kpi-label">FEE YIELD JUMP</div><div class="mono c-emerald" style="font-size:14px;font-weight:600;">' + fmtDec(v7.fee_yield_multiplier, 1) + '×</div><div class="mono c-muted">' + fmtDec(v7.pre_v7_fee_bps, 2) + ' → ' + fmtDec(v7.post_v7_fee_bps, 2) + ' bps</div></div>' +
                  '<div class="v7-kpi-cell"><div class="win-kpi-label">DEC 21 ACTIVE ACCOUNTS</div><div class="mono c-cobalt" style="font-size:14px;font-weight:600;">' + fmtInt(v7.dec21_active_accounts) + '</div><div class="mono c-muted">NVDA-USDT ' + escHtml(fmtCompactUsd(v7.nvda_day1_vol_usd)) + '</div></div>' +
                '</div>' +
              '</div>'
            : '') +
          (rmAllTimeVolSvg
            ? '<div class="chart-card" style="margin-bottom:20px;">' +
                '<div class="tier2-top">' +
                  '<div class="mono" style="font-size:11px;letter-spacing:0.05em;color:#737373;">' + escHtml(rmAtWin === 'all' ? t('wave4Addons.rmVolChartTitle') : t('realMarkets.allTimeWinTitle', { win: rmAtWinLbl })) + '</div>' +
                  '<div class="seg-toggle seg-toggle-sm" role="group" aria-label="REAL Markets volume timeframe" id="rm-alltime-window-toggle">' +
                    '<button type="button" class="seg-btn ' + (rmAtWin === '30d' ? 'active' : '') + '" data-rm-alltime-win="30d">' + escHtml(fmtWinBadgeLocalized('30d')) + '</button>' +
                    '<button type="button" class="seg-btn ' + (rmAtWin === '90d' ? 'active' : '') + '" data-rm-alltime-win="90d">' + escHtml(fmtWinBadgeLocalized('90d')) + '</button>' +
                    '<button type="button" class="seg-btn ' + (rmAtWin === 'all' ? 'active' : '') + '" data-rm-alltime-win="all">' + escHtml(fmtWinBadgeLocalized('all')) + '</button>' +
                  '</div>' +
                '</div>' +
                rmAllTimeVolSvg +
              '</div>'
            : '') +
          (rmCoinSvg
            ? '<div class="chart-card" style="margin-bottom:20px;" id="rm-coin-chart-card">' +
                '<div class="tier2-top">' +
                  '<div class="mono" style="font-size:11px;letter-spacing:0.05em;color:#737373;">' + escHtml(t('wave4Addons.rmCoinChartTitle')) + '</div>' +
                  '<div class="seg-toggle seg-toggle-sm" role="group" aria-label="REAL Markets coin chart metric" id="rm-coin-metric-toggle">' +
                    '<button type="button" class="seg-btn ' + (STATE.rmCoinMetric === 'volume' ? 'active' : '') + '" data-rm-coin-metric="volume">' + escHtml(t('wave4Addons.rmMetricVol')) + '</button>' +
                    '<button type="button" class="seg-btn ' + (STATE.rmCoinMetric === 'fills' ? 'active' : '') + '" data-rm-coin-metric="fills">' + escHtml(t('wave4Addons.rmMetricFills')) + '</button>' +
                    '<button type="button" class="seg-btn ' + (STATE.rmCoinMetric === 'fees' ? 'active' : '') + '" data-rm-coin-metric="fees">' + escHtml(t('wave4Addons.rmMetricFees')) + '</button>' +
                  '</div>' +
                '</div>' +
                rmCoinSvg +
              '</div>'
            : '') +
          '<div class="table-wrap" style="margin-bottom:18px;">' +
            '<table class="swiss-table compact-table mobile-compact-table" id="rm-markets-table">' +
              '<thead><tr>' +
                '<th class="sortable" data-rm-mkt-sort="symbol">' + escHtml(t('wave4Addons.rmMktColSym')) + sortIndHtml(STATE.rmMktSortCol, STATE.rmMktSortDir, 'symbol') + '</th>' +
                '<th class="num-col sortable" data-rm-mkt-sort="notional_usd">' + escHtml(t('wave4Addons.rmMktColVol')) + sortIndHtml(STATE.rmMktSortCol, STATE.rmMktSortDir, 'notional_usd') + '</th>' +
                '<th class="num-col sortable mob-hide" data-rm-mkt-sort="vol_share_pct">' + escHtml(t('wave4Addons.rmMktColShare')) + sortIndHtml(STATE.rmMktSortCol, STATE.rmMktSortDir, 'vol_share_pct') + '</th>' +
                '<th class="num-col sortable mob-hide" data-rm-mkt-sort="fills">' + escHtml(t('wave4Addons.rmMktColFills')) + sortIndHtml(STATE.rmMktSortCol, STATE.rmMktSortDir, 'fills') + '</th>' +
                '<th class="num-col sortable mob-hide" data-rm-mkt-sort="unique_accounts">' + escHtml(t('wave4Addons.rmMktColAccts')) + sortIndHtml(STATE.rmMktSortCol, STATE.rmMktSortDir, 'unique_accounts') + '</th>' +
                '<th class="num-col sortable mob-hide" data-rm-mkt-sort="avg_trade_usd">' + escHtml(t('wave4Addons.rmMktColAvg')) + sortIndHtml(STATE.rmMktSortCol, STATE.rmMktSortDir, 'avg_trade_usd') + '</th>' +
                '<th class="num-col sortable" data-rm-mkt-sort="fee_usd">' + escHtml(t('wave4Addons.rmMktColFees')) + sortIndHtml(STATE.rmMktSortCol, STATE.rmMktSortDir, 'fee_usd') + '</th>' +
                '<th class="num-col sortable mob-hide" data-rm-mkt-sort="liq_fills">' + escHtml(t('wave4Addons.rmMktColLiq')) + sortIndHtml(STATE.rmMktSortCol, STATE.rmMktSortDir, 'liq_fills') + '</th>' +
                '<th class="num-col mob-hide">EXPLORER</th>' +
              '</tr></thead>' +
              '<tbody>' +
                sortedPrimaryMkts.map(function (m) {
                  const isNvda = m.symbol === 'NVDA-USDT';
                  const expUrl = m.iotascan_url || ('https://iotascan.com/mainnet/object/' + m.market_id);
                  const detailRow = buildMobDetailRowHtml([
                    { label: t('wave4Addons.rmMktColShare'), val: fmtDec(m.vol_share_pct, 2) + '%' },
                    { label: t('wave4Addons.rmMktColFills'), val: fmtCompactCount(m.fills) },
                    { label: t('wave4Addons.rmMktColAccts'), val: fmtInt(m.unique_accounts) },
                    { label: t('wave4Addons.rmMktColAvg'), val: fmtUsd(m.avg_trade_usd, 0) },
                    { label: t('wave4Addons.rmMktColFees'), val: fmtUsd(m.fee_usd, 0) + ' (' + fmtDec(m.eff_fee_bps, 2) + ' bps)' },
                    { label: t('wave4Addons.rmMktColLiq'), val: fmtInt(m.liq_fills) }
                  ], '<a class="iotascan-pill" href="' + escHtml(expUrl) + '" target="_blank" rel="noopener noreferrer">iotascan ↗</a>');
                  return (
                    '<tr class="mob-expandable" tabindex="0" aria-expanded="false">' +
                      '<td class="nowrap"><strong>' + escHtml(m.symbol) + '</strong><span class="mob-exp-chevron" aria-hidden="true">›</span>' + (isNvda ? ' <span class="tag-badge tag-verified">NEW DAY-1</span>' : '') + '</td>' +
                      '<td class="num-col mono nowrap" style="font-weight:500;">' + escHtml(fmtUsd(m.notional_usd, 0)) + '</td>' +
                      '<td class="num-col mono nowrap c-sec mob-hide">' + fmtDec(m.vol_share_pct, 2) + '%</td>' +
                      '<td class="num-col mono nowrap mob-hide">' + fmtCompactCount(m.fills) + '</td>' +
                      '<td class="num-col mono nowrap mob-hide">' + fmtInt(m.unique_accounts) + '</td>' +
                      '<td class="num-col mono nowrap c-sec mob-hide">' + escHtml(fmtUsd(m.avg_trade_usd, 0)) + '</td>' +
                      '<td class="num-col mono nowrap c-emerald">' + escHtml(fmtUsd(m.fee_usd, 0)) + ' <span class="c-muted" style="font-size:11px;">(' + fmtDec(m.eff_fee_bps, 2) + ' bps)</span></td>' +
                      '<td class="num-col mono nowrap mob-hide">' + fmtInt(m.liq_fills) + '</td>' +
                      '<td class="num-col nowrap mob-hide"><a class="iotascan-pill" href="' + escHtml(expUrl) + '" target="_blank" rel="noopener noreferrer">iotascan ↗</a></td>' +
                    '</tr>' +
                    detailRow
                  );
                }).join('') +
              '</tbody>' +
            '</table>' +
          '</div>' +
          (stagingMkt
            ? '<div class="honesty-callout" style="margin-top:0;margin-bottom:18px;">' +
                '<strong>' + escHtml(t('wave4Addons.rmStagingTitle')) + ':</strong> ' +
                '<span>' + escHtml(stagingMkt.symbol) + ' (' + escHtml(shortAddr(stagingMkt.market_id)) + ') · ' + fmtInt(stagingMkt.fills_all) + ' fills across ' + fmtInt(stagingMkt.unique_accounts) + ' accounts · ~' + fmtInt(stagingMkt.steady_tx_per_day) + ' TX/day · FeePot ' + escHtml(fmtUsd(stagingMkt.live_feepot_usd, 2)) + ' (strictly isolated from primary volume totals).</span>' +
              '</div>'
            : '') +
          (rmf.open_interest_note ? '<div class="editorial-footnote" style="margin-top:0;">' + escHtml(rmf.open_interest_note) + '</div>' : '') +
        '</div>'
      : '';

    const rmTopAcctsHtml = topAccts.length
      ? '<div class="sub-panel" style="margin-bottom:22px;">' +
          '<div class="sub-panel-title">' + escHtml(t('wave4Addons.rmTopAcctsTitle')) + '</div>' +
          '<div class="table-wrap">' +
            '<table class="swiss-table compact-table" id="rm-top-accounts-table">' +
              '<thead><tr>' +
                '<th>#</th>' +
                '<th>' + escHtml(t('wave4Addons.rmAcctColId')) + '</th>' +
                '<th class="num-col">' + escHtml(t('wave4Addons.rmAcctColFills')) + '</th>' +
                '<th class="num-col">' + escHtml(t('wave4Addons.rmAcctColShare')) + '</th>' +
                '<th class="num-col">' + escHtml(t('wave4Addons.rmAcctColMkts')) + '</th>' +
                '<th class="num-col">' + escHtml(t('wave4Addons.rmAcctColDays')) + '</th>' +
                '<th class="num-col">' + escHtml(t('wave4Addons.rmAcctColStatus')) + '</th>' +
              '</tr></thead>' +
              '<tbody>' +
                topAccts.slice(0, 15).map(function (ac, i) {
                  return (
                    '<tr>' +
                      '<td class="mono c-muted">' + (i + 1) + '</td>' +
                      '<td class="mono nowrap"><a class="iotascan-link" href="https://iotascan.com/mainnet/object/' + escHtml(ac.account_id) + '" target="_blank" rel="noopener noreferrer">' + escHtml(shortAddr(ac.account_id)) + ' ↗</a></td>' +
                      '<td class="num-col mono nowrap" style="font-weight:500;">' + fmtInt(ac.fill_events) + '</td>' +
                      '<td class="num-col mono nowrap">' + fmtDec(ac.share_pct, 2) + '%</td>' +
                      '<td class="num-col mono nowrap">' + fmtInt(ac.markets_traded) + '</td>' +
                      '<td class="num-col mono nowrap">' + fmtInt(ac.active_days) + 'd</td>' +
                      '<td class="num-col nowrap">' + (ac.halted_at_v7 ? '<span class="tag-badge tag-pending">HALTED AT V7</span>' : '<span class="tag-badge tag-verified">ACTIVE</span>') + '</td>' +
                    '</tr>'
                  );
                }).join('') +
              '</tbody>' +
            '</table>' +
          '</div>' +
        '</div>'
      : '';

    const rmOpenerHtml = renderSplitOpener({
      id: 'rm-split-opener',
      plate: DEEPDIVE_PLATES['#real-markets'],
      kicker: t('realMarkets.kicker'),
      title: t('realMarkets.title'),
      badgeHtml: '<span class="tag-badge tag-hft">HFT · FEE-PAYING</span>',
      intro: t('w7.opRmIntro'),
      facts: [
        { label: t('wave4Addons.rmKpiVol'), val: fmtCompactUsd(rmf.total_notional_usd_all_time || 0), sub: t('parity.opRmMarketsAllTime', { n: fmtInt(rmf.primary_markets_count || primaryMkts.length) }), cls: 'c-cobalt' },
        { label: t('parity.opRmVaultTvl'), val: fmtCompactUsd(vaultLatest), sub: t('parity.opRmHumanWallets30d', { n: fmtInt(rmf.human_trader_wallets_30d) }), cls: 'c-emerald' },
        { label: t('parity.opRmCrankShare30d'), val: fmtDec(crankPct30, 1) + '%', sub: t('parity.opRmMatchedTrades', { n: fmtCompactCount(rmf.matched_trades_tx) }), cls: 'c-ochre' }
      ],
      chartKind: 'realmarkets',
      htrId: 'rm-main',
      htrTake: t('w7.htr.rmTake'),
      htrBody: t('w7.htr.rmBody')
    });

    const rmForensicsDrawerBodyHtml =
      rmTopAcctsHtml +
      '<div id="rm-tables-section">' +
        '<div class="rm-grid-2">' +
          '<div class="rm-panel">' +
            '<div class="rm-panel-head"><span>' + escHtml(t('realMarkets.fnSubhead', { n: (rmf.by_function || []).length })) + '</span></div>' +
            '<div class="table-wrap">' +
              '<table class="swiss-table compact-table" id="rm-functions-table">' +
                '<thead><tr><th>' + escHtml(t('realMarkets.colFn')) + '</th><th>' + escHtml(t('realMarkets.colRole')) + '</th><th class="num-col">' + escHtml(t('realMarkets.colApproxTx')) + '</th></tr></thead>' +
                '<tbody>' +
                  (rmf.by_function || []).map(function (fn) {
                    return '<tr><td class="mono" style="font-size:11px;word-break:break-word;">' + escHtml(fn.function) + '</td><td class="nowrap">' + fnRoleBadge(fn.role) + '</td><td class="num-col mono nowrap"><div style="font-weight:500;">' + fmtCompactCount(fn.approx_tx_30d) + '</div><div style="font-size:11px;color:#525252;">' + fmtCompactCount(fn.calls_30d) + ' calls</div></td></tr>';
                  }).join('') +
                '</tbody>' +
              '</table>' +
            '</div>' +
            '<div class="rm-panel-head" style="margin-top:22px;"><span>' + escHtml(t('realMarkets.pkgSubhead', { n: (rmf.by_package || []).length })) + '</span></div>' +
            '<div class="table-wrap">' +
              '<table class="swiss-table compact-table" id="rm-packages-table">' +
                '<thead><tr><th>' + escHtml(t('realMarkets.colPkg')) + '</th><th class="num-col">' + escHtml(t('realMarkets.colApproxTx')) + '</th></tr></thead>' +
                '<tbody>' +
                  (rmf.by_package || []).map(function (pk) {
                    const url = pk.iotascan_url || ('https://iotascan.com/mainnet/object/' + pk.package_id);
                    return '<tr><td><div class="proto-name" style="gap:6px;font-size:11.5px;"><span class="mono">' + escHtml(shortAddr(pk.package_id)) + '</span><a class="iotascan-pill" href="' + escHtml(url) + '" target="_blank" rel="noopener noreferrer">iotascan ↗</a></div><div style="margin-top:3px;display:flex;align-items:center;flex-wrap:wrap;gap:5px;"><span class="tag-badge tag-watch">' + escHtml(pk.instance) + ' · ' + escHtml(pk.role) + '</span><span class="mono c-muted" style="font-size:11px;">' + escHtml((pk.top_functions || []).slice(0, 2).join(', ')) + '</span></div></td><td class="num-col mono nowrap"><div style="font-weight:500;">' + fmtCompactCount(pk.approx_tx_30d) + '</div><div style="font-size:11px;color:#525252;">' + fmtCompactCount(pk.calls_30d) + ' calls</div></td></tr>';
                  }).join('') +
                '</tbody>' +
              '</table>' +
            '</div>' +
          '</div>' +
          '<div class="rm-panel">' +
            '<div class="rm-panel-head"><span>' + escHtml(t('realMarkets.rightTitle', { total: fmtInt(rmf.unique_senders) })) + '</span><span class="c-ochre">TOP 6 = 99.96% PTBS</span></div>' +
            '<div class="rm-role-strip">' +
              roleCards.map(function (rc) {
                const obj = rc.obj || { wallets: 0, tx_30d: 0 };
                return '<div class="rm-role-pill"><div class="rm-role-pill-k">' + escHtml(rc.k) + '</div><div class="rm-role-pill-v ' + rc.cls + '">' + fmtInt(obj.wallets) + ' <span style="font-weight:400;font-size:11px;color:#525252;">w.</span></div><div class="rm-role-pill-s">' + fmtCompactCount(obj.tx_30d) + ' TX</div></div>';
              }).join('') +
            '</div>' +
            '<div class="table-wrap">' +
              '<table class="swiss-table compact-table" id="rm-senders-table">' +
                '<thead><tr><th>' + escHtml(t('realMarkets.colWallet')) + '</th><th>' + escHtml(t('realMarkets.colRole')) + '</th><th class="num-col">' + escHtml(t('realMarkets.colTxShare')) + '</th><th class="num-col">' + escHtml(t('realMarkets.colGas')) + '</th><th class="num-col">' + escHtml(t('realMarkets.colActions')) + '</th></tr></thead>' +
                '<tbody>' +
                  (rmf.top_senders || []).map(function (s) {
                    const url = s.iotascan_url || ('https://iotascan.com/mainnet/account/' + s.address);
                    const shStr = s.share_pct >= 0.01 ? fmtDec(s.share_pct, 2) + '%' : '&lt;0.01%';
                    return '<tr><td class="nowrap"><div class="proto-name" style="gap:4px;"><span class="mono" style="font-size:11px;">' + escHtml(tinyAddr(s.address)) + '</span><a class="iotascan-pill" href="' + escHtml(url) + '" target="_blank" rel="noopener noreferrer">↗</a></div><div class="mono c-muted">' + escHtml(s.instance) + ' · ' + s.active_days + 'd</div></td><td class="nowrap">' + senderRoleBadge(s.role) + '</td><td class="num-col mono nowrap"><div style="font-weight:500;">' + fmtCompactCount(s.tx_30d) + '</div><div style="font-size:11px;color:#525252;">' + shStr + '</div></td><td class="num-col mono nowrap c-ochre">' + escHtml(fmtBurnIota(s.gas_burned_iota)) + '</td><td class="num-col mono nowrap" style="font-size:11px;">' + fmtCompactCount(s.trade_tx) + '/' + fmtInt(s.deposit_tx) + '/' + fmtInt(s.withdraw_req_tx) + '</td></tr>';
                  }).join('') +
                '</tbody>' +
              '</table>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    const rmArchIsMob = window.innerWidth <= 760;
    const rmArchHtml =
      '<details class="rm-arch-box" id="rm-arch-disclosure"' + (rmArchIsMob ? '' : ' open') + '>' +
        '<summary class="mono c-cobalt" style="cursor:pointer;font-size:11px;font-weight:600;letter-spacing:0.05em;">' + escHtml(rmArchIsMob ? t('mobile.archNoteToggle') : t('realMarkets.archTitle')) + '</summary>' +
        '<div style="margin-top:8px;">' + escHtml(t('realMarkets.archBody')) + '</div>' +
      '</details>';

    panel.innerHTML =
      '<div class="section-block" id="real-markets-view">' +
        rmOpenerHtml +
        rmArchHtml +
        wave4RmSectionHtml +

        /* [ 02 ] MULTI-HORIZON BOT VS HUMAN FORENSICS CHART */
        '<div class="section-block compact-gap" id="rm-chart-section">' +
          '<div class="sec-head">' +
            '<div>' +
              '<div class="sec-kicker">' + escHtml(t('realMarkets.chartKickerDyn', { winLong: rmWinLong })) + '</div>' +
              '<h2 class="sec-title">' + escHtml(t('realMarkets.chartTitle')) + '</h2>' +
            '</div>' +
            '<div class="sec-right controls-row">' +
              '<span>' + escHtml(t('realMarkets.subtitle', { start: winRange[0], end: winRange[1], days: winDays, pkgs: rmf.packages_tracked })) + '</span>' +
              '<div class="seg-toggle seg-toggle-sm" role="group" aria-label="REAL Markets forensics window" id="rm-forensics-window-toggle">' +
                '<button type="button" class="seg-btn ' + (rmWin === '30d' ? 'active' : '') + '" data-rm-window="30d">' + escHtml(fmtWinBadgeLocalized('30d')) + '</button>' +
                '<button type="button" class="seg-btn ' + (rmWin === '90d' ? 'active' : '') + '" data-rm-window="90d">' + escHtml(fmtWinBadgeLocalized('90d')) + '</button>' +
                '<button type="button" class="seg-btn ' + (rmWin === 'all' ? 'active' : '') + '" data-rm-window="all">' + escHtml(fmtWinBadgeLocalized('all')) + '</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="scorecard-grid-4" id="rm-kpi-grid" style="margin-bottom:20px;">' +
            '<div class="score-card accent-ochre"><div class="score-kicker">' + escHtml(t('realMarkets.kpi1LabelDyn', { win: rmWinLbl })) + '</div><div class="score-val">' + fmtCompactCount(winTotalPtbs) + '</div><div class="score-sub">' + escHtml(t('realMarkets.kpi1Sub', { exact: fmtInt(winTotalPtbs), burn: fmtBurnIota(winGasIota) })) + '</div></div>' +
            '<div class="score-card"><div class="score-kicker">' + escHtml(t('realMarkets.kpi2Label')) + '</div><div class="score-val c-ochre">' + fmtCompactCount(winCrankTx) + '</div><div class="score-sub">' + escHtml(t('realMarkets.kpi2Sub', { pct: fmtDec(crankPct, 1) })) + '</div></div>' +
            '<div class="score-card accent-cobalt"><div class="score-kicker">' + escHtml(t('realMarkets.kpi3Label')) + '</div><div class="score-val c-cobalt">' + fmtCompactCount(winTradeTx) + '</div><div class="score-sub">' + escHtml(t('realMarkets.kpi3Sub', { pct: fmtDec(tradePct, 1), daily: fmtCompactCount(tradesPerDay), liqs: fmtInt(winLiqTx) })) + '</div></div>' +
            '<div class="score-card accent-emerald"><div class="score-kicker">' + escHtml(t('realMarkets.kpi4Label')) + '</div><div class="score-val c-emerald">' + fmtInt(winHumans) + '</div><div class="score-sub">' + escHtml(t('realMarkets.kpi4Sub', { actions: fmtInt(winUserActions) })) + '</div></div>' +
          '</div>' +
          '<div class="tvl-mode-bar">' +
            '<div class="seg-toggle" role="group" aria-label="REAL Markets forensics chart mode" id="rm-chart-mode-toggle">' +
              '<button type="button" class="seg-btn ' + (mode === 'trades_cranks' ? 'active' : '') + '" data-rm-mode="trades_cranks">' + escHtml(t('realMarkets.modeTradesCranks')) + '</button>' +
              '<button type="button" class="seg-btn ' + (mode === 'humans' ? 'active' : '') + '" data-rm-mode="humans">' + escHtml(t('realMarkets.modeHumans')) + '</button>' +
              '<button type="button" class="seg-btn ' + (mode === 'vault' ? 'active' : '') + '" data-rm-mode="vault">' + escHtml(t('realMarkets.modeVault', { bal: fmtCompactUsd(vaultLatest) })) + '</button>' +
            '</div>' +
            '<div class="chart-legend">' + chartLegend + '</div>' +
          '</div>' +
          '<div class="chart-card">' + chartSvg + '</div>' +
        '</div>' +

        /* PROGRESSIVE DISCLOSURE DRAWER: RAW TRADER COHORTS, FUNCTIONS, PACKAGES & BOT SENDERS */
        renderProgDrawer({
          id: 'rm-forensics',
          wrapperId: 'drawer-rm-forensics',
          kicker: t('w7.rmForensicsKicker'),
          title: t('w7.rmForensicsTitle'),
          meta: t('w7.rmForensicsMeta', { accts: topAccts.length, fns: (rmf.by_function || []).length }),
          bodyHtml: rmForensicsDrawerBodyHtml
        }) +
      '</div>';
    ensureMobileReadoutBars(panel);
    initHeroPlateVideos(panel);
  }

  /* ------------------------------------------------------------------------
     TAB 3: EXCHANGES — RAZOR-FOCUSED 41%/59% EXCHANGE FLOW SPLIT
     ------------------------------------------------------------------------ */
  function renderExchanges() {
    const panel = document.getElementById('panel-exchanges');
    const cust = STATE.data.exchange_custody;
    const namedInfo = cust.named_exchanges || {};
    const clustersInfo = cust.unattributed_clusters || {};
    const clustersList = clustersInfo.clusters || [];
    const flows = STATE.data.sentio_historical.cex_flows;
    const winKey = STATE.cexWindow;
    const winLabel = winDisplayLabel(winKey);
    const summary = getCexSummary(winKey);

    const exById = {};
    (cust.exchanges || []).forEach(function (e) { exById[e.id] = e; });
    const clusterById = {};
    clustersList.forEach(function (c) { clusterById[c.id] = c; });

    const namedActiveOrder = ['kucoin', 'gate-io', 'bitfinex'];
    const namedActiveList = namedActiveOrder.map(function (id) { return exById[id]; }).filter(Boolean);
    const pendingOrder = ['binance', 'okx', 'upbit', 'bybit', 'bitvavo', 'bithumb', 'mexc'];
    const pendingList = pendingOrder.map(function (id) { return exById[id]; }).filter(Boolean);

    const allTot = summary.all_tracked_total;
    const namedTot = summary.named_total;
    const clustTot = summary.clusters_total;
    const byEx = summary.by_exchange || {};
    const maxMirror = Math.max(allTot.inflow_iota || 1, allTot.outflow_iota || 1);

    const selId = STATE.cexSelected;
    const isAllTracked = selId === 'all_tracked';
    const isNamedTotal = selId === 'named_total';
    const isClustersTotal = selId === 'clusters_total';
    const isCluster = Boolean(clusterById[selId]);
    const isNamedTracked = Boolean(exById[selId] && exById[selId].status !== 'seed_pending');

    function buildVerdictBanner(netVal) {
      const rounded = Math.round(netVal || 0);
      if (rounded < 0) {
        return '<div class="verdict-banner is-outflow" id="cex-verdict-badge"><span>' + escHtml(t('exchanges.verdictOutflow')) + '</span><span>' + escHtml(fmtSignedIota(rounded, 0)) + '</span></div>';
      }
      if (rounded > 0) {
        return '<div class="verdict-banner is-inflow" id="cex-verdict-badge"><span>' + escHtml(t('exchanges.verdictInflow')) + '</span><span>' + escHtml(fmtSignedIota(rounded, 0)) + '</span></div>';
      }
      return '<div class="verdict-banner is-flat" id="cex-verdict-badge"><span>' + escHtml(t('exchanges.verdictFlat')) + '</span><span>0 IOTA</span></div>';
    }

    function renderWalletsList(wallets) {
      if (!wallets || !wallets.length) return '';
      return (
        '<div class="cex-wallet-list">' +
          '<div class="cex-disclosure-title">' + escHtml(t('exchanges.walletsTitle')) + '</div>' +
          wallets.map(function (w) {
            const url = w.iotascan_url || ('https://iotascan.com/mainnet/account/' + w.address);
            return (
              '<div class="wallet-row">' +
                '<span><strong>' + escHtml(w.label) + '</strong> <a class="iotascan-link" href="' + escHtml(url) + '" target="_blank" rel="noopener noreferrer">' + escHtml(shortAddr(w.address)) + ' ↗</a></span>' +
                '<span class="nowrap">' + escHtml(fmtIota(w.balance_iota, 0)) + '</span>' +
              '</div>'
            );
          }).join('') +
        '</div>'
      );
    }

    let leftHtml = '';
    if (isAllTracked || isNamedTotal || isClustersTotal || isCluster || isNamedTracked) {
      let kicker = t('parity.selCombinedCustody');
      let title = '';
      let sub = '';
      let flowStats = allTot;
      let extraHtml = '';

      if (isAllTracked) {
        title = t('exchanges.allTrackedTitle');
        sub = t('exchanges.allTrackedSub', {
          w: cust.combined_wallet_count,
          bal: fmtIota(cust.combined_all_tracked_iota, 0),
          pct: fmtDec(cust.combined_pct_of_circulating, 2)
        });
        flowStats = allTot;
      } else if (isNamedTotal) {
        kicker = t('parity.selNamedExchanges');
        title = t('exchanges.namedTotalTitle');
        sub = t('exchanges.namedTotalSub', {
          v: namedInfo.verified_exchange_count || 2,
          w: namedInfo.wallet_count || 6,
          bal: fmtIota(namedInfo.total_liquid_iota, 0),
          pct: fmtDec(namedInfo.pct_of_circulating, 2)
        });
        flowStats = namedTot;
      } else if (isClustersTotal) {
        kicker = t('parity.selOnchainClusters');
        title = t('exchanges.clustersTotalTitle');
        sub = t('exchanges.clustersTotalSub', {
          c: clustersInfo.cluster_count || 5,
          w: clustersInfo.wallet_count || 21,
          bal: fmtIota(clustersInfo.total_liquid_iota, 0),
          pct: fmtDec(clustersInfo.pct_of_circulating, 2)
        });
        flowStats = clustTot;
      } else if (isCluster) {
        const cl = clusterById[selId];
        kicker = t('parity.selUnattrCluster');
        title = cl.name;
        sub = t('exchanges.clusterSub', {
          w: cl.wallet_count,
          bal: fmtIota(cl.liquid_balance_iota, 0),
          pct: fmtDec(cl.pct_of_circulating, 2)
        });
        flowStats = byEx[selId] || {};
        const hotUrl = cl.iotascan_url || ('https://iotascan.com/mainnet/account/' + cl.primary_hot_wallet);
        extraHtml =
          '<div class="cluster-fingerprint-box" id="cex-cluster-fingerprint">' +
            '<div class="cluster-fp-head">' +
              '<span class="cluster-fp-title">' + escHtml(t('exchanges.fingerprintTitle')) + '</span>' +
              '<a class="iotascan-link" href="' + escHtml(hotUrl) + '" target="_blank" rel="noopener noreferrer">' + escHtml(t('exchanges.inspectIotascan')) + '</a>' +
            '</div>' +
            '<div class="mono" style="font-size:11px;color:#000000;margin-bottom:5px;">Hot Wallet: ' + escHtml(shortAddr(cl.primary_hot_wallet)) + '</div>' +
            '<div>' + escHtml(cl.fingerprint) + '</div>' +
          '</div>' +
          renderWalletsList(cl.wallets);
      } else {
        const ex = exById[selId];
        kicker = ex.status === 'partial_legacy_only' ? t('parity.selPartialLegacy') : t('parity.selVerifiedVenue');
        title = ex.name.toUpperCase() + (ex.status === 'partial_legacy_only' ? (' ' + t('parity.partialLegacyParen')) : '');
        sub = t('exchanges.venueSub', {
          w: (ex.wallets || []).length,
          bal: fmtIota(ex.liquid_balance_iota, 0),
          pct: fmtDec(ex.pct_of_circulating, 2)
        });
        flowStats = byEx[selId] || {};
        if (ex.status === 'partial_legacy_only') {
          extraHtml =
            '<div class="binance-alert">' +
              '<strong>' + escHtml(t('exchanges.legacyNoticeTitle')) + '</strong>' +
              '<div>' + escHtml(t('exchanges.legacyNoticeBody')) + '</div>' +
            '</div>';
        }
        extraHtml += renderWalletsList(ex.wallets);
      }

      const series = getCexDailySeries(selId, winKey);
      const netVal = Number(flowStats.netflow_iota || 0);
      const netColor = netVal > 0 ? 'c-red' : netVal < 0 ? 'c-emerald' : 'c-muted';

      leftHtml =
        '<div class="cex-entity-head">' +
          '<div class="cex-entity-kicker">' + escHtml(kicker) + '</div>' +
          '<h2 class="cex-entity-title" id="cex-selected-title">' + escHtml(title) + '</h2>' +
          '<div class="cex-entity-sub">' + escHtml(sub) + '</div>' +
        '</div>' +
        buildVerdictBanner(netVal) +
        '<div class="cex-kpi-strip">' +
          '<div class="cex-kpi">' +
            '<div class="cex-kpi-label">' + escHtml(t('exchanges.kpiInflow')) + '</div>' +
            '<div class="cex-kpi-val c-red" id="cex-kpi-inflow">+' + escHtml(fmtInt(flowStats.inflow_iota || 0)) + ' <span class="cex-kpi-unit">IOTA</span></div>' +
            '<div class="cex-kpi-sub">' + fmtInt(flowStats.inflow_tx_count || 0) + ' TX</div>' +
          '</div>' +
          '<div class="cex-kpi">' +
            '<div class="cex-kpi-label">' + escHtml(t('exchanges.kpiOutflow')) + '</div>' +
            '<div class="cex-kpi-val c-emerald" id="cex-kpi-outflow">-' + escHtml(fmtInt(flowStats.outflow_iota || 0)) + ' <span class="cex-kpi-unit">IOTA</span></div>' +
            '<div class="cex-kpi-sub">' + fmtInt(flowStats.outflow_tx_count || 0) + ' TX</div>' +
          '</div>' +
          '<div class="cex-kpi">' +
            '<div class="cex-kpi-label">' + escHtml(t('exchanges.kpiNetflow')) + '</div>' +
            '<div class="cex-kpi-val ' + netColor + '" id="cex-kpi-netflow">' + escHtml((Math.round(netVal) > 0 ? '+' : Math.round(netVal) < 0 ? '-' : '') + fmtInt(Math.abs(Math.round(netVal)))) + ' <span class="cex-kpi-unit">IOTA</span></div>' +
            '<div class="cex-kpi-sub">' + escHtml(t('exchanges.excludedNote', { n: fmtInt(flowStats.excluded_internal_rebalance_tx_count || 0) })) + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="cex-chart-head">' +
          '<span>' + escHtml(t('exchanges.chartTitle', { win: winLabel })) + '</span>' +
          '<span>' + escHtml(summary.date_range_utc[0]) + ' → ' + escHtml(summary.date_range_utc[1]) + '</span>' +
        '</div>' +
        window.IOTA_CHARTS.renderExchangeNetflowChart(series, { lang: STATE.lang }) +
        '<div class="cex-chart-legend">' +
          '<span class="leg-item"><span class="ml-swatch" style="background:#15803D;"></span>' + escHtml(t('exchanges.legendOutflow')) + '</span>' +
          '<span class="leg-item"><span class="ml-swatch" style="background:#DC2626;"></span>' + escHtml(t('exchanges.legendInflow')) + '</span>' +
          '<span class="leg-item"><span class="leg-line" style="color:#1E40AF;"></span>' + escHtml(t('exchanges.legendCum')) + '</span>' +
        '</div>' +
        extraHtml +
        '<div class="cex-disclosure">' +
          '<div class="cex-disclosure-title">' + escHtml(t('exchanges.disclosureTitle')) + '</div>' +
          '<div>' + escHtml(t('exchanges.disclosureBody', {
            bal: fmtIota(cust.combined_all_tracked_iota, 0),
            pct: fmtDec(cust.combined_pct_of_circulating, 2),
            w: cust.combined_wallet_count,
            namedW: namedInfo.wallet_count || 6,
            clustW: clustersInfo.wallet_count || 21,
            excl: fmtInt(allTot.excluded_internal_rebalance_tx_count || 0),
            win: winLabel
          })) + '</div>' +
        '</div>';
    } else {
      const pEx = exById[selId];
      const hasExcl = pEx && pEx.excluded_addresses && pEx.excluded_addresses.length > 0;
      const binanceAlert = hasExcl
        ? '<div class="binance-alert">' +
            '<strong>' + escHtml(t('exchanges.binanceWarningTitle')) + '</strong>' +
            '<div>' + escHtml(t('exchanges.binanceWarningBody', { addr: shortAddr(pEx.excluded_addresses[0].address) })) + '</div>' +
          '</div>'
        : '';

      leftHtml =
        '<div class="cex-entity-head">' +
          '<div class="cex-entity-kicker">' + escHtml(t('exchanges.pendingCardKicker')) + '</div>' +
          '<h2 class="cex-entity-title" id="cex-selected-title">' + escHtml((pEx ? pEx.name : selId).toUpperCase() + ' — SEED PENDING') + '</h2>' +
          '<div class="cex-entity-sub">0 verified native L1 hot/cold wallets seeded</div>' +
        '</div>' +
        '<div class="pending-info-card">' +
          '<div style="font-size:12.5px;color:#4A4A4A;line-height:1.6;">' + escHtml(t('exchanges.pendingCardBody', { name: pEx ? pEx.name : selId })) + '</div>' +
          binanceAlert +
        '</div>' +
        '<div class="cex-disclosure">' +
          '<div class="cex-disclosure-title">' + escHtml(t('exchanges.disclosureTitle')) + '</div>' +
          '<div>' + escHtml(t('exchanges.disclosureBody', {
            bal: fmtIota(cust.combined_all_tracked_iota, 0),
            pct: fmtDec(cust.combined_pct_of_circulating, 2),
            w: cust.combined_wallet_count,
            namedW: namedInfo.wallet_count || 6,
            clustW: clustersInfo.wallet_count || 21,
            excl: fmtInt(allTot.excluded_internal_rebalance_tx_count || 0),
            win: winLabel
          })) + '</div>' +
        '</div>';
    }

    function netColorCls(v) {
      const n = Math.round(Number(v || 0));
      return n > 0 ? 'c-red' : n < 0 ? 'c-emerald' : 'c-muted';
    }

    function fmtCompactReserve(val) {
      if (val >= 1e9) return fmtDec(val / 1e9, 2) + 'B IOTA';
      if (val >= 1e6) return fmtDec(val / 1e6, 2) + 'M IOTA';
      return fmtIota(val, 0);
    }

    function fmtTableNet(v) {
      const rounded = Math.round(Number(v || 0));
      if (rounded === 0) return '0 IOTA';
      return fmtSignedIota(rounded, 0);
    }

    const masterRowHtml =
      '<tr class="cex-row master-row ' + (selId === 'all_tracked' ? 'selected' : '') + '" data-cex-id="all_tracked">' +
        '<td>' +
          '<div class="proto-name">' + escHtml(t('exchanges.masterRowName')) + '</div>' +
          '<div class="proto-sub mono" style="font-size:11px;">' + escHtml(t('exchanges.masterRowSub', { w: cust.combined_wallet_count, pct: fmtDec(cust.combined_pct_of_circulating, 2) })) + '</div>' +
        '</td>' +
        '<td class="num-col mono nowrap" style="font-size:11px;">' +
          '<div style="font-weight:600;">' + escHtml(fmtCompactReserve(cust.combined_all_tracked_iota)) + '</div>' +
          '<div style="font-size:11px;color:#737373;">' + escHtml(fmtInt(cust.combined_all_tracked_iota)) + '</div>' +
        '</td>' +
        '<td>' + window.IOTA_CHARTS.renderMirrorFlowBar(allTot.inflow_iota, allTot.outflow_iota, maxMirror) + '</td>' +
        '<td class="num-col mono nowrap ' + netColorCls(allTot.netflow_iota) + '" style="font-size:11px;font-weight:600;">' + escHtml(fmtTableNet(allTot.netflow_iota)) + '</td>' +
        '<td class="num-col nowrap"><span class="tag-badge tag-verified">' + escHtml(t('exchanges.badgeAll', { w: cust.combined_wallet_count || 27 })) + '</span></td>' +
      '</tr>';

    const namedSubtotalHtml =
      '<tr class="cex-row subtotal-row ' + (selId === 'named_total' ? 'selected' : '') + '" data-cex-id="named_total">' +
        '<td>' +
          '<div class="proto-name" style="font-size:12.5px;">' + escHtml(t('exchanges.namedTotalRow')) + '</div>' +
          '<div class="proto-sub mono">' + (namedInfo.wallet_count || 6) + ' wallets · ' + fmtDec(namedInfo.pct_of_circulating, 2) + '% circ.</div>' +
        '</td>' +
        '<td class="num-col mono nowrap" style="font-size:11px;font-weight:500;">' + escHtml(fmtCompactReserve(namedInfo.total_liquid_iota)) + '</td>' +
        '<td>' + window.IOTA_CHARTS.renderMirrorFlowBar(namedTot.inflow_iota, namedTot.outflow_iota, maxMirror) + '</td>' +
        '<td class="num-col mono nowrap ' + netColorCls(namedTot.netflow_iota) + '" style="font-size:11px;font-weight:500;">' + escHtml(fmtTableNet(namedTot.netflow_iota)) + '</td>' +
        '<td class="num-col nowrap"><span class="tag-badge tag-verified">' + escHtml(t('exchanges.badgeVerified')) + '</span></td>' +
      '</tr>';

    const namedRowsHtml = namedActiveList.map(function (ex) {
      const f = byEx[ex.id] || {};
      const isLegacy = ex.status === 'partial_legacy_only';
      const badgeCls = isLegacy ? 'tag-pending' : 'tag-verified';
      const badgeTxt = isLegacy ? t('exchanges.badgeLegacy') : t('exchanges.badgeVerified');
      return (
        '<tr class="cex-row ' + (selId === ex.id ? 'selected' : '') + '" data-cex-id="' + escHtml(ex.id) + '">' +
          '<td>' +
            '<div class="proto-name" style="font-size:12.5px;">' + escHtml(ex.name) + '</div>' +
            '<div class="proto-sub mono">' + (ex.wallets || []).length + ' ' + ((ex.wallets || []).length === 1 ? 'wallet' : 'wallets') + (isLegacy ? ' · legacy residual' : '') + '</div>' +
          '</td>' +
          '<td class="num-col mono nowrap" style="font-size:11px;">' + escHtml(fmtCompactReserve(ex.liquid_balance_iota)) + '</td>' +
          '<td>' + window.IOTA_CHARTS.renderMirrorFlowBar(f.inflow_iota || 0, f.outflow_iota || 0, maxMirror) + '</td>' +
          '<td class="num-col mono nowrap ' + netColorCls(f.netflow_iota) + '" style="font-size:11px;font-weight:500;">' + escHtml(fmtTableNet(f.netflow_iota)) + '</td>' +
          '<td class="num-col nowrap"><span class="tag-badge ' + badgeCls + '">' + escHtml(badgeTxt) + '</span></td>' +
        '</tr>'
      );
    }).join('');

    const clustersSubtotalHtml =
      '<tr class="cex-row subtotal-row ' + (selId === 'clusters_total' ? 'selected' : '') + '" data-cex-id="clusters_total">' +
        '<td>' +
          '<div class="proto-name" style="font-size:12.5px;">' + escHtml(t('exchanges.clustersTotalRow')) + '</div>' +
          '<div class="proto-sub mono">' + (clustersInfo.wallet_count || 21) + ' wallets · ' + fmtDec(clustersInfo.pct_of_circulating, 2) + '% circ.</div>' +
        '</td>' +
        '<td class="num-col mono nowrap" style="font-size:11px;font-weight:500;">' + escHtml(fmtDec(clustersInfo.total_liquid_iota / 1e6, 2) + 'M IOTA') + '</td>' +
        '<td>' + window.IOTA_CHARTS.renderMirrorFlowBar(clustTot.inflow_iota, clustTot.outflow_iota, maxMirror) + '</td>' +
        '<td class="num-col mono nowrap ' + netColorCls(clustTot.netflow_iota) + '" style="font-size:11px;font-weight:500;">' + escHtml(fmtTableNet(clustTot.netflow_iota)) + '</td>' +
        '<td class="num-col nowrap"><span class="tag-badge tag-cluster">5 CLUSTERS</span></td>' +
      '</tr>';

    const clusterRowsHtml = clustersList.map(function (cl) {
      const f = byEx[cl.id] || {};
      const shortName = cl.id.replace('cluster_', 'Cluster ').toUpperCase().replace('CLUSTER ', 'Cluster ');
      const hotUrl = cl.iotascan_url || ('https://iotascan.com/mainnet/account/' + cl.primary_hot_wallet);
      return (
        '<tr class="cex-row ' + (selId === cl.id ? 'selected' : '') + '" data-cex-id="' + escHtml(cl.id) + '">' +
          '<td>' +
            '<div class="proto-name" style="font-size:12.5px;gap:6px;">' +
              '<span>' + escHtml(shortName) + '</span>' +
              '<a class="iotascan-pill" href="' + escHtml(hotUrl) + '" target="_blank" rel="noopener noreferrer" data-stop-prop="1">iotascan ↗</a>' +
            '</div>' +
            '<div class="proto-sub mono">' + cl.wallet_count + ' wallets · ' + fmtDec(cl.pct_of_circulating, 2) + '% circ.</div>' +
          '</td>' +
          '<td class="num-col mono nowrap" style="font-size:11px;">' + escHtml(fmtCompactReserve(cl.liquid_balance_iota)) + '</td>' +
          '<td>' + window.IOTA_CHARTS.renderMirrorFlowBar(f.inflow_iota || 0, f.outflow_iota || 0, maxMirror) + '</td>' +
          '<td class="num-col mono nowrap ' + netColorCls(f.netflow_iota) + '" style="font-size:11px;font-weight:500;">' + escHtml(fmtTableNet(f.netflow_iota)) + '</td>' +
          '<td class="num-col nowrap"><span class="tag-badge tag-cluster">' + escHtml(t('exchanges.badgeCluster')) + '</span></td>' +
        '</tr>'
      );
    }).join('');

    const pendingRowsHtml = pendingList.map(function (ex) {
      const subText = ex.id === 'binance'
        ? 'Validator 131.5M IOTA excluded'
        : 'Awaiting verified L1 seed';
      return (
        '<tr class="cex-row is-pending ' + (selId === ex.id ? 'selected' : '') + '" data-cex-id="' + escHtml(ex.id) + '">' +
          '<td>' +
            '<div class="proto-name" style="font-size:12.5px;">' + escHtml(ex.name) + '</div>' +
            '<div class="proto-sub mono">' + escHtml(subText) + '</div>' +
          '</td>' +
          '<td class="num-col mono c-muted nowrap" style="font-size:11px;">—</td>' +
          '<td class="mono c-muted nowrap" style="font-size:11px;letter-spacing:0.04em;text-align:center;">— SEED PENDING —</td>' +
          '<td class="num-col mono c-muted">—</td>' +
          '<td class="num-col nowrap"><span class="tag-badge tag-pending">' + escHtml(t('exchanges.badgePending')) + '</span></td>' +
        '</tr>'
      );
    }).join('');

    const exOpenerHtml = renderSplitOpener({
      id: 'ex-split-opener',
      kicker: t('exchanges.kicker'),
      title: t('exchanges.title'),
      intro: t('w7.opExIntro'),
      facts: [
        { label: t('parity.opExTrackedReserve'), val: fmtCompactIota(cust.combined_all_tracked_iota, false), sub: t('parity.opExCircWallets', { pct: fmtDec(cust.combined_pct_of_circulating, 2), w: cust.combined_wallet_count || 27 }), cls: 'c-cobalt' },
        { label: t('parity.opExNetflowWin', { win: winLabel }), val: fmtCompactIota(allTot.netflow_iota || 0, true), sub: Number(allTot.netflow_iota || 0) < 0 ? t('parity.opExNetOutflow') : t('parity.opExNetInflow'), cls: netColorCls(allTot.netflow_iota) },
        { label: t('parity.opExInternalExcl'), val: fmtInt(allTot.excluded_internal_rebalance_tx_count || 0) + ' TX', sub: t('parity.opExSameVenueStripped'), cls: 'c-sec' }
      ],
      chartKind: 'exchanges',
      htrId: 'ex-main',
      htrTake: t('w7.htr.exTake'),
      htrBody: t('w7.htr.exBody'),
      actionsHtml:
        '<div class="seg-toggle" role="group" aria-label="Exchange flow window" id="cex-win-toggle">' +
          '<button type="button" class="seg-btn ' + (winKey === '14d' ? 'active' : '') + '" data-cex-win="14d">' + escHtml(fmtWinBadgeLocalized('14d')) + '</button>' +
          '<button type="button" class="seg-btn ' + (winKey === '30d' ? 'active' : '') + '" data-cex-win="30d">' + escHtml(fmtWinBadgeLocalized('30d')) + '</button>' +
          '<button type="button" class="seg-btn ' + (winKey === '90d' ? 'active' : '') + '" data-cex-win="90d">' + escHtml(fmtWinBadgeLocalized('90d')) + '</button>' +
          '<button type="button" class="seg-btn ' + (winKey === '180d' ? 'active' : '') + '" data-cex-win="180d">' + escHtml(fmtWinBadgeLocalized('180d')) + '</button>' +
          '<button type="button" class="seg-btn ' + (winKey === 'all' ? 'active' : '') + '" data-cex-win="all">' + escHtml(fmtWinBadgeLocalized('all')) + '</button>' +
        '</div>'
    });

    const exPendingTableHtml =
      '<div class="table-wrap">' +
        '<table class="swiss-table cex-table">' +
          '<thead><tr><th>' + escHtml(t('exchanges.colExchange')) + '</th><th class="num-col">' + escHtml(t('exchanges.colReserve')) + '</th><th style="text-align:center;">' + escHtml(t('exchanges.colMirror')) + '</th><th class="num-col">' + escHtml(t('exchanges.colNet', { win: winLabel })) + '</th><th class="num-col">' + escHtml(t('exchanges.colStatus')) + '</th></tr></thead>' +
          '<tbody>' + pendingRowsHtml + '</tbody>' +
        '</table>' +
      '</div>';

    const exColdMonitorBodyHtml = (function () {
      const cr = (flows && flows.cold_rotations) || (cust && cust.cold_rotation_detector) || null;
      if (!cr) return '';
      const byCls = cr.by_classification || {};
      const flagged = cr.flagged_events || [];
      function coldClassBadge(cls) {
        if (cls === 'staking_whale') return '<span class="tag-badge tag-verified">STAKING WHALE</span>';
        if (cls === 'foundation_ops') return '<span class="tag-badge tag-cobalt">FOUNDATION OPS</span>';
        if (cls === 'cluster_router') return '<span class="tag-badge tag-cluster">CLUSTER ROUTER</span>';
        return '<span class="tag-badge tag-pending">EXT. WITHDRAWAL</span>';
      }
      return (
        '<div id="exchanges-cold-rotations">' +
          '<div class="scorecard-grid-4" style="margin-bottom:18px;">' +
            '<div class="score-card"><div class="score-kicker">' + escHtml(t('wave4Addons.cexColdKpi1')) + '</div><div class="score-val">' + fmtInt(cr.total_legs) + '<span class="score-unit">LEGS</span></div><div class="score-sub">' + escHtml(fmtCompactIota(cr.total_gross_iota, false)) + ' gross volume</div></div>' +
            '<div class="score-card accent-cobalt"><div class="score-kicker">' + escHtml(t('wave4Addons.cexColdKpi2')) + '</div><div class="score-val c-cobalt">' + fmtDec(cr.internal_share_pct, 1) + '%<span class="score-unit">' + fmtInt(cr.internal_legs) + ' LEGS</span></div><div class="score-sub">' + escHtml(fmtCompactIota(cr.internal_gross_iota, false)) + ' internal custody sweeps</div></div>' +
            '<div class="score-card accent-ochre"><div class="score-kicker">' + escHtml(t('wave4Addons.cexColdKpi3')) + '</div><div class="score-val c-ochre">' + fmtInt(cr.external_legs) + '<span class="score-unit">EVENTS</span></div><div class="score-sub">' + escHtml(fmtCompactIota(cr.external_gross_iota, false)) + ' external legs audited</div></div>' +
            '<div class="score-card accent-emerald"><div class="score-kicker">' + escHtml(t('wave4Addons.cexColdKpi4')) + '</div><div class="score-val c-emerald">' + escHtml(fmtCompactIota((byCls.staking_whale && byCls.staking_whale.volume_iota) || 0, false)) + '</div><div class="score-sub">IF Ops: ' + escHtml(fmtCompactIota((byCls.foundation_ops && byCls.foundation_ops.volume_iota) || 0, false)) + ' · Routers: ' + escHtml(fmtCompactIota((byCls.cluster_router && byCls.cluster_router.volume_iota) || 0, false)) + '</div></div>' +
          '</div>' +
          '<div class="cold-rot-explainer"><div class="mono c-cobalt" style="font-size:11px;font-weight:600;letter-spacing:0.06em;margin-bottom:4px;">' + escHtml(t('wave4Addons.cexColdExplainTitle')) + '</div><div>' + escHtml(cr.analytical_explainer || '') + '</div></div>' +
          (cr.kucoin_dec15_proof && cr.kucoin_dec15_proof.summary
            ? '<div class="kucoin-proof-box"><div class="mono c-emerald" style="font-size:11px;font-weight:600;letter-spacing:0.06em;margin-bottom:4px;">' + escHtml(t('wave4Addons.cexColdProofTitle')) + '</div><div>' + escHtml(cr.kucoin_dec15_proof.summary) + '</div></div>'
            : '') +
          '<div class="table-wrap">' +
            '<table class="swiss-table compact-table" id="cex-cold-rotations-table">' +
              '<thead><tr>' +
                '<th>' + escHtml(t('wave4Addons.cexColdColDate')) + '</th>' +
                '<th>' + escHtml(t('wave4Addons.cexColdColClass')) + '</th>' +
                '<th class="num-col">' + escHtml(t('wave4Addons.cexColdColAmt')) + '</th>' +
                '<th>' + escHtml(t('wave4Addons.cexColdColRoute')) + '</th>' +
                '<th>' + escHtml(t('wave4Addons.cexColdColProof')) + '</th>' +
                '<th class="num-col">TX</th>' +
              '</tr></thead>' +
              '<tbody>' +
                flagged.map(function (ev) {
                  return (
                    '<tr>' +
                      '<td class="mono nowrap c-sec" style="font-size:11px;">' + escHtml(fmtDateOnly(ev.ts_utc)) + '</td>' +
                      '<td class="nowrap">' + coldClassBadge(ev.classification) + '</td>' +
                      '<td class="num-col mono nowrap" style="font-weight:600;">' + escHtml(fmtIota(ev.amount_iota, 0)) + '</td>' +
                      '<td class="nowrap" style="font-size:12px;"><strong>' + escHtml(ev.from_wallet_label || ev.from_cex_id) + '</strong> → ' + escHtml(ev.to_label || shortAddr(ev.to_wallet)) + '</td>' +
                      '<td style="font-size:12px;color:#4A4A4A;max-width:320px;">' + escHtml(ev.proof_summary || '') + '</td>' +
                      '<td class="num-col nowrap"><a class="iotascan-pill" href="' + escHtml(ev.iotascan_url || ('https://iotascan.com/mainnet/tx/' + ev.digest)) + '" target="_blank" rel="noopener noreferrer">tx ↗</a></td>' +
                    '</tr>'
                  );
                }).join('') +
              '</tbody>' +
            '</table>' +
          '</div>' +
        '</div>'
      );
    })();
    const crObj = (flows && flows.cold_rotations) || (cust && cust.cold_rotation_detector) || null;

    const mobileVenuePills = [
      { id: 'all_tracked', label: t('mobile.allVenues') }
    ];
    namedActiveList.forEach(function (ex) {
      mobileVenuePills.push({ id: ex.id, label: ex.name });
    });
    if (exById.binance) {
      mobileVenuePills.push({ id: 'binance', label: exById.binance.name });
    }
    clustersList.slice(0, 5).forEach(function (cl) {
      const code = String(cl.id || '').replace(/^cluster_/i, '').toUpperCase();
      mobileVenuePills.push({ id: cl.id, label: code || cl.name });
    });

    const mobileVenueBarHtml =
      '<div class="cex-mobile-venues" role="tablist" aria-label="Exchanges" id="cex-mobile-venues">' +
        mobileVenuePills.map(function (vp) {
          const isAct = selId === vp.id;
          return '<button type="button" role="tab" class="cex-venue-pill ' + (isAct ? 'is-active' : '') + '" data-cex-id="' + escHtml(vp.id) + '" aria-selected="' + (isAct ? 'true' : 'false') + '">' + escHtml(vp.label) + '</button>';
        }).join('') +
      '</div>';

    panel.innerHTML =
      '<div class="section-block">' +
        exOpenerHtml +
        renderMobJumpRail([
          { label: t('mobile.jumpOverview'), target: '#ex-split-opener' },
          { label: t('mobile.jumpChart'), target: '#cex-left-panel' },
          { label: t('mobile.jumpLedger'), target: '#cex-venues-panel' },
          { label: t('mobile.jumpTech'), target: '#drawer-ex-cold', openDrawer: 'ex-cold' }
        ]) +
        mobileVenueBarHtml +

        '<div class="cex-split">' +
          '<div class="cex-left-panel" id="cex-left-panel">' + leftHtml + '</div>' +
          '<div class="cex-right-panel" id="cex-venues-panel">' +
            '<div class="cex-table-head-bar">' +
              '<span>' + escHtml(t('exchanges.tableTitle')) + '</span>' +
              '<span class="c-muted">' + escHtml(t('exchanges.tableRight')) + '</span>' +
            '</div>' +
            '<div class="table-wrap">' +
              '<table class="swiss-table cex-table">' +
                '<thead><tr>' +
                  '<th>' + escHtml(t('exchanges.colExchange')) + '</th>' +
                  '<th class="num-col">' + escHtml(t('exchanges.colReserve')) + '</th>' +
                  '<th style="text-align:center;">' + escHtml(t('exchanges.colMirror')) + '</th>' +
                  '<th class="num-col">' + escHtml(t('exchanges.colNet', { win: winLabel })) + '</th>' +
                  '<th class="num-col">' + escHtml(t('exchanges.colStatus')) + '</th>' +
                '</tr></thead>' +
                '<tbody>' +
                  masterRowHtml +
                  '<tr class="cex-group-row"><td colspan="5">' + escHtml(t('exchanges.grp1Header', { bal: fmtCompactIota(namedInfo.total_liquid_iota, false), w: namedInfo.wallet_count || 6 })) + '</td></tr>' +
                  namedSubtotalHtml +
                  namedRowsHtml +
                  '<tr class="cex-group-row"><td colspan="5">' + escHtml(t('exchanges.grp2Header', { bal: fmtCompactIota(clustersInfo.total_liquid_iota, false) })) + '</td></tr>' +
                  clustersSubtotalHtml +
                  clusterRowsHtml +
                '</tbody>' +
              '</table>' +
            '</div>' +
          '</div>' +
        '</div>' +

        renderProgDrawer({
          id: 'ex-pending',
          wrapperId: 'drawer-ex-pending',
          kicker: t('w7.exPendingKicker'),
          title: t('w7.exPendingTitle', { n: pendingList.length }),
          meta: t('w7.exPendingMeta'),
          bodyHtml: exPendingTableHtml
        }) +

        (exColdMonitorBodyHtml
          ? renderProgDrawer({
              id: 'ex-cold',
              wrapperId: 'drawer-ex-cold',
              kicker: t('w7.exColdKicker'),
              title: t('w7.exColdTitle'),
              meta: t('w7.exColdMeta', { legs: fmtInt(crObj ? crObj.total_legs : 0) }),
              bodyHtml: exColdMonitorBodyHtml
            })
          : '') +
      '</div>';
    ensureMobileReadoutBars(panel);
  }

  /* ------------------------------------------------------------------------
     TAB 4: WHALES — GLASSNODE WHALE WATCHER + CLICKABLE 360D WALLET DOSSIERS
     ------------------------------------------------------------------------ */
  function whaleBadgeHtml(cat) {
    if (cat === 'timelock_vesting') return '<span class="tag-badge tag-hft">' + escHtml(t('whales.whaleBadgeTimelock')) + '</span>';
    if (cat === 'foundation_ops') return '<span class="tag-badge tag-cobalt">' + escHtml(t('whales.whaleBadgeFoundationOps')) + '</span>';
    if (cat === 'large_staker') return '<span class="tag-badge tag-verified">' + escHtml(t('whales.whaleBadgeStaker')) + '</span>';
    return '<span class="tag-badge tag-watch">' + escHtml(t('whales.whaleBadgeDormant')) + '</span>';
  }

  function renderWalletDossier(w) {
    const panel = document.getElementById('panel-whales');
    const dos = w.dossier || {};
    const totalSup = STATE.data.network_and_monetary.supply.total_supply_iota || 1;
    const supPct = (Number(w.total_iota || 0) / totalSup) * 100;
    const url = w.iotascan_url || ('https://iotascan.com/mainnet/account/' + w.address);
    const partial = getPartialTodayUtc();
    const weekly = (dos.weekly_trajectory_360d || []).filter(function (p) { return !partial || p.d !== partial; });
    const ops = dos.staking_timelock_ops_360d || {};
    const cps = dos.top_counterparties || [];
    const rtx = dos.recent_txs || [];

    function horizonCard(title, inV, outV, netV) {
      const n = Number(netV || 0);
      const cls = n > 0 ? 'c-emerald' : n < 0 ? 'c-ochre' : 'c-muted';
      return (
        '<div class="horizon-card">' +
          '<div class="horizon-card-head"><span>' + escHtml(title) + '</span><span class="' + cls + '">NET</span></div>' +
          '<div class="horizon-net ' + cls + '">' + escHtml(fmtSignedIota(n, 0)) + '</div>' +
          '<div class="horizon-in-out">' +
            '<span class="c-emerald">' + escHtml(t('whales.dossier.inLbl')) + ': +' + escHtml(fmtCompactIota(inV || 0, false)) + '</span>' +
            '<span class="c-red">' + escHtml(t('whales.dossier.outLbl')) + ': -' + escHtml(fmtCompactIota(outV || 0, false)) + '</span>' +
          '</div>' +
        '</div>'
      );
    }

    const addOp = ops.add_stake || { count: 0, volume_iota: 0 };
    const wdrOp = ops.withdraw_stake || { count: 0, volume_iota: 0 };
    const unlOp = ops.timelock_unlock || { count: 0, volume_iota: 0 };
    const tlsOp = ops.timelocked_staking_ops || { count: 0, volume_iota: 0 };

    panel.innerHTML =
      '<div class="section-block" id="wallet-dossier-view" data-wallet-id="' + escHtml(w.id) + '">' +
        '<div class="dossier-topbar">' +
          '<button type="button" class="back-btn" id="btn-back-whales">' + escHtml(t('whales.dossier.backBtn')) + '</button>' +
          '<div class="dossier-breadcrumb">' + escHtml(t('whales.dossier.kicker')) + ' · ' + escHtml(w.id.toUpperCase()) + '</div>' +
        '</div>' +

        '<div class="dossier-hero">' +
          '<div class="sec-kicker">' + escHtml(t('whales.dossier.kicker')) + '</div>' +
          '<div class="dossier-title-row">' +
            '<h1 class="dossier-title">' + escHtml(w.label) + '</h1>' +
            whaleBadgeHtml(w.category) +
            '<a class="iotascan-pill" href="' + escHtml(url) + '" target="_blank" rel="noopener noreferrer">iotascan ↗</a>' +
          '</div>' +
          '<div class="mono c-sec" style="font-size:11.5px;margin-bottom:8px;word-break:break-all;">' + escHtml(w.address) + '</div>' +
          '<div style="font-size:13px;color:#4A4A4A;max-width:860px;line-height:1.55;">' + escHtml(w.note || '') + '</div>' +
        '</div>' +

        /* 4-Card Balance Breakdown */
        '<div class="scorecard-grid-4" style="margin-bottom:28px;">' +
          '<div class="score-card">' +
            '<div class="score-kicker">' + escHtml(t('whales.dossier.balLiquid')) + '</div>' +
            '<div class="score-val" style="font-size:21px;">' + escHtml(fmtCompactIota(w.liquid_iota, false)) + '</div>' +
            '<div class="score-sub mono" style="font-size:11px;">' + escHtml(fmtIota(w.liquid_iota, 0)) + '</div>' +
          '</div>' +
          '<div class="score-card accent-emerald">' +
            '<div class="score-kicker">' + escHtml(t('whales.dossier.balStaked')) + '</div>' +
            '<div class="score-val c-emerald" style="font-size:21px;">' + escHtml(fmtCompactIota(w.staked_iota, false)) + '</div>' +
            '<div class="score-sub mono" style="font-size:11px;">' + escHtml(fmtIota(w.staked_iota, 0)) + '</div>' +
          '</div>' +
          '<div class="score-card accent-cobalt">' +
            '<div class="score-kicker">' + escHtml(t('whales.dossier.balTimelock')) + '</div>' +
            '<div class="score-val c-cobalt" style="font-size:21px;">' + escHtml(fmtCompactIota(w.timelocked_iota, false)) + '</div>' +
            '<div class="score-sub mono" style="font-size:11px;">' + escHtml(fmtIota(w.timelocked_iota, 0)) + '</div>' +
          '</div>' +
          '<div class="score-card accent-ochre">' +
            '<div class="score-kicker">' + escHtml(t('whales.dossier.balTotal')) + '</div>' +
            '<div class="score-val" style="font-size:21px;">' + escHtml(fmtCompactIota(w.total_iota, false)) + '</div>' +
            '<div class="score-sub">' + escHtml(fmtDec(supPct, 2)) + '% supply · <span class="nowrap">' + escHtml(fmtDateOnly(w.last_active_utc)) + '</span></div>' +
          '</div>' +
        '</div>' +

        /* [ 01 ] 3-Horizon Flow Strip */
        '<div class="section-block compact-gap">' +
          '<div class="sec-head">' +
            '<div>' +
              '<div class="sec-kicker">' + escHtml(t('whales.dossier.horizonsKicker')) + '</div>' +
              '<h2 class="sec-title">' + escHtml(t('whales.dossier.horizonsTitle')) + '</h2>' +
            '</div>' +
          '</div>' +
          '<div class="horizon-grid-3">' +
            horizonCard(t('whales.dossier.h30'), dos.inflow_30d_iota, dos.outflow_30d_iota, dos.delta_30d_iota) +
            horizonCard(t('whales.dossier.h180'), dos.inflow_180d_iota, dos.outflow_180d_iota, dos.delta_180d_iota) +
            horizonCard(t('whales.dossier.h360'), dos.inflow_360d_iota, dos.outflow_360d_iota, dos.delta_360d_iota) +
          '</div>' +
        '</div>' +

        /* [ 02 ] 360-Day Weekly Liquid Trajectory + Staking & Timelock Ops */
        '<div class="section-block compact-gap">' +
          '<div class="sec-head">' +
            '<div>' +
              '<div class="sec-kicker">' + escHtml(t('whales.dossier.trajKicker')) + '</div>' +
              '<h2 class="sec-title">' + escHtml(t('whales.dossier.trajTitle')) + '</h2>' +
            '</div>' +
          '</div>' +
          '<div class="chart-card">' +
            window.IOTA_CHARTS.renderWalletTrajectoryChart(weekly, { lang: STATE.lang }) +
          '</div>' +
          '<div class="ops-strip-4">' +
            '<div class="ops-cell">' +
              '<div class="ops-lbl">' + escHtml(t('whales.dossier.opAddStake')) + '</div>' +
              '<div class="ops-val">' + fmtInt(addOp.count) + ' ops</div>' +
              '<div class="ops-sub">' + escHtml(fmtCompactIota(addOp.volume_iota, false)) + '</div>' +
            '</div>' +
            '<div class="ops-cell">' +
              '<div class="ops-lbl">' + escHtml(t('whales.dossier.opWithdrawStake')) + '</div>' +
              '<div class="ops-val">' + fmtInt(wdrOp.count) + ' ops</div>' +
              '<div class="ops-sub">' + escHtml(fmtCompactIota(wdrOp.volume_iota, false)) + '</div>' +
            '</div>' +
            '<div class="ops-cell">' +
              '<div class="ops-lbl">' + escHtml(t('whales.dossier.opUnlock')) + '</div>' +
              '<div class="ops-val c-cobalt">' + fmtInt(unlOp.count) + ' ops</div>' +
              '<div class="ops-sub">' + escHtml(fmtCompactIota(unlOp.volume_iota, false)) + '</div>' +
            '</div>' +
            '<div class="ops-cell">' +
              '<div class="ops-lbl">' + escHtml(t('whales.dossier.opTlStake')) + '</div>' +
              '<div class="ops-val">' + fmtInt(tlsOp.count) + ' ops</div>' +
              '<div class="ops-sub">' + escHtml(fmtCompactIota(tlsOp.volume_iota, false)) + '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        /* [ 03 ] Top Counterparties */
        '<div class="section-block compact-gap">' +
          '<div class="sec-head">' +
            '<div>' +
              '<div class="sec-kicker">' + escHtml(t('whales.dossier.cpKicker')) + '</div>' +
              '<h2 class="sec-title">' + escHtml(t('whales.dossier.cpTitle')) + '</h2>' +
            '</div>' +
          '</div>' +
          (cps.length
            ? '<div class="table-wrap">' +
                '<table class="swiss-table" id="wallet-counterparties-table">' +
                  '<thead>' +
                    '<tr>' +
                      '<th>' + escHtml(t('whales.dossier.cpColParty')) + '</th>' +
                      '<th class="num-col">' + escHtml(t('whales.dossier.cpColSent')) + '</th>' +
                      '<th class="num-col">' + escHtml(t('whales.dossier.cpColRecv')) + '</th>' +
                      '<th class="num-col">' + escHtml(t('whales.dossier.cpColNet')) + '</th>' +
                      '<th class="num-col">' + escHtml(t('whales.dossier.cpColTx')) + '</th>' +
                      '<th class="num-col">EXPLORER</th>' +
                    '</tr>' +
                  '</thead>' +
                  '<tbody>' +
                    cps.map(function (c) {
                      const cpUrl = c.iotascan_url || ('https://iotascan.com/mainnet/account/' + c.address);
                      const netCls = Number(c.net_iota || 0) >= 0 ? 'c-emerald' : 'c-red';
                      const isNamed = c.label && c.label.indexOf('0x') !== 0;
                      return (
                        '<tr>' +
                          '<td>' +
                            '<div class="proto-name" style="font-size:12.5px;">' + escHtml(isNamed ? c.label : shortAddr(c.address)) + '</div>' +
                            (isNamed ? '<div class="mono c-muted" style="font-size:11px;">' + escHtml(shortAddr(c.address)) + '</div>' : '') +
                          '</td>' +
                          '<td class="num-col mono nowrap c-red">' + escHtml(fmtIota(c.sent_to_iota, 0)) + '</td>' +
                          '<td class="num-col mono nowrap c-emerald">' + escHtml(fmtIota(c.recv_from_iota, 0)) + '</td>' +
                          '<td class="num-col mono nowrap ' + netCls + '" style="font-weight:500;">' + escHtml(fmtSignedIota(c.net_iota, 0)) + '</td>' +
                          '<td class="num-col mono nowrap">' + fmtInt(c.tx_count) + '</td>' +
                          '<td class="num-col nowrap"><a class="iotascan-pill" href="' + escHtml(cpUrl) + '" target="_blank" rel="noopener noreferrer">iotascan ↗</a></td>' +
                        '</tr>'
                      );
                    }).join('') +
                  '</tbody>' +
                '</table>' +
              '</div>'
            : '<div class="editorial-footnote" style="margin-top:0;">' + escHtml(t('whales.dossier.cpEmpty')) + '</div>') +
        '</div>' +

        /* [ 04 ] Recent Significant Transactions */
        '<div class="section-block compact-gap">' +
          '<div class="sec-head">' +
            '<div>' +
              '<div class="sec-kicker">' + escHtml(t('whales.dossier.txKicker')) + '</div>' +
              '<h2 class="sec-title">' + escHtml(t('whales.dossier.txTitle')) + '</h2>' +
            '</div>' +
          '</div>' +
          (rtx.length
            ? '<div class="table-wrap">' +
                '<table class="swiss-table" id="wallet-recent-tx-table">' +
                  '<thead>' +
                    '<tr>' +
                      '<th>' + escHtml(t('whales.dossier.txColDate')) + '</th>' +
                      '<th>' + escHtml(t('whales.dossier.txColAction')) + '</th>' +
                      '<th>' + escHtml(t('whales.dossier.txColCp')) + '</th>' +
                      '<th class="num-col">' + escHtml(t('whales.dossier.txColDelta')) + '</th>' +
                      '<th class="num-col">' + escHtml(t('whales.dossier.txColLink')) + '</th>' +
                    '</tr>' +
                  '</thead>' +
                  '<tbody>' +
                    rtx.map(function (tx) {
                      const txUrl = tx.iotascan_url || ('https://iotascan.com/mainnet/tx/' + tx.digest);
                      const d = Number(tx.delta_iota || 0);
                      const dCls = d > 0 ? 'c-emerald' : d < 0 ? 'c-red' : 'c-muted';
                      return (
                        '<tr>' +
                          '<td class="mono nowrap c-sec" style="font-size:11.5px;">' + escHtml(fmtDateWd(tx.date_utc)) + '</td>' +
                          '<td class="nowrap"><span class="tag-badge tag-watch">' + escHtml(tx.action_label || 'Transfer') + '</span></td>' +
                          '<td style="font-size:12px;">' + escHtml(tx.counterparty_label || '—') + '</td>' +
                          '<td class="num-col mono nowrap ' + dCls + '" style="font-weight:500;">' + escHtml(fmtSignedIota(d, 0)) + '</td>' +
                          '<td class="num-col nowrap"><a class="iotascan-pill" href="' + escHtml(txUrl) + '" target="_blank" rel="noopener noreferrer">tx ↗</a></td>' +
                        '</tr>'
                      );
                    }).join('') +
                  '</tbody>' +
                '</table>' +
              '</div>'
            : '<div class="editorial-footnote" style="margin-top:0;">' + escHtml(t('whales.dossier.txEmpty')) + '</div>') +
        '</div>' +
      '</div>';
    ensureMobileReadoutBars(panel);
  }

  function renderWhales() {
    const panel = document.getElementById('panel-whales');

    if (STATE.selectedWalletId) {
      const wRec = findWalletRecord(STATE.selectedWalletId);
      if (wRec) {
        renderWalletDossier(wRec);
        return;
      }
      STATE.selectedWalletId = null;
    }

    const ww = STATE.data.sentio_historical.whale_watcher || {};
    const partial = getPartialTodayUtc();
    const wWin = ['30d', '90d', '180d'].indexOf(STATE.whaleFlowWindow) !== -1 ? STATE.whaleFlowWindow : '90d';
    const wWinLbl = fmtWinBadgeLocalized(wWin);
    const sum = wWin === '180d' ? (ww.summary_180d || ww.summary_90d || {}) : wWin === '90d' ? (ww.summary_90d || {}) : (ww.summary_30d || {});
    const sumAll = ww.summary_all || null;
    const srcDaily = (Array.isArray(ww.daily_180d) && ww.daily_180d.length) ? ww.daily_180d : (ww.daily_90d || []);
    const allDaily = srcDaily.filter(function (r) { return !partial || r.d !== partial; });
    const flowDaily = wWin === '180d' ? allDaily.slice(-180) : wWin === '90d' ? allDaily.slice(-90) : allDaily.slice(-30);

    const verdict = sum.verdict || (wWin === '90d' ? ww.verdict_90d : ww.verdict_30d) || 'MIXED_BALANCED';
    let verdictCls = 'is-mixed';
    let verdictText = t('whales.verdictMixed', { win: wWinLbl });
    if (verdict === 'NET_DISTRIBUTING_TO_CEX' || verdict === 'NET_DISTRIBUTING') {
      verdictCls = 'is-inflow';
      verdictText = t('whales.verdictDist', { win: wWinLbl });
    } else if (verdict === 'NET_ACCUMULATING' || verdict === 'NET_ACCUMULATING_OFF_CEX') {
      verdictCls = 'is-outflow';
      verdictText = t('whales.verdictAccum', { win: wWinLbl });
    }
    const netW2C = Number(sum.whale_to_cex_net_iota || 0);

    // [ 02 ] Cohorts: order 6 non-CEX cohorts top-to-bottom, with Tracked CEX & Clusters as 7th reference row
    const hc = ww.holder_cohorts || { cohorts: [] };
    const nonCexCohorts = (hc.cohorts || []).filter(function (c) { return c.tier !== 'tracked_cex_clusters'; });
    const cexCohort = (hc.cohorts || []).find(function (c) { return c.tier === 'tracked_cex_clusters'; });
    const orderedCohorts = cexCohort ? nonCexCohorts.concat([cexCohort]) : nonCexCohorts;

    function fmtShiftCell(val, highlightPositive) {
      const n = Number(val || 0);
      const cls = n > 0 ? 'c-emerald' : n < 0 ? 'c-red' : 'c-muted';
      const fw = highlightPositive && n > 0 ? 'font-weight:600;' : 'font-weight:500;';
      return '<span class="' + cls + '" style="' + fw + '">' + escHtml(fmtCompactIota(n, true)) + '</span>';
    }

    // [ 03 ] Genesis Whales
    const gw = STATE.data.genesis_whales || { summary: {}, wallets: [] };
    const gwSum = gw.summary || {};
    const gwAllWallets = gw.wallets || [];
    const gwCounts = gwSum.count_by_category || {};
    const gwByCat = gwSum.iota_by_category || {};
    const supObj = STATE.data.network_and_monetary.supply || {};
    const sas = ww.staked_adjusted_summary || null;
    const totalSup = (sas && sas.total_supply_iota) || supObj.total_supply_iota || 1;
    const totalStakedIota = Number((sas && sas.total_staked_iota) || supObj.total_staked_iota || 0);
    const liquidCohortIota = Number((sas && sas.liquid_cohorts_iota) || hc.total_liquid_supply_iota || Math.max(0, totalSup - totalStakedIota));
    const nonCircIota = Number((sas && sas.residual_shared_timelock_iota) != null ? sas.residual_shared_timelock_iota : Math.max(0, totalSup - totalStakedIota - liquidCohortIota));
    const stakedSharePct = (sas && sas.staked_pct_supply != null) ? sas.staked_pct_supply : (totalStakedIota / totalSup) * 100;
    const liquidSharePct = (sas && sas.liquid_cohorts_pct_supply != null) ? sas.liquid_cohorts_pct_supply : (liquidCohortIota / totalSup) * 100;
    const nonCircSharePct = Math.max(0, 100 - stakedSharePct - liquidSharePct);
    const combinedReconciledPct = (sas && sas.combined_accounted_pct_supply != null) ? sas.combined_accounted_pct_supply : (stakedSharePct + liquidSharePct);
    const combinedReconciledIota = (sas && sas.combined_accounted_iota) || (totalStakedIota + liquidCohortIota);
    const filteredWhales = gwAllWallets.filter(function (w) {
      return STATE.whaleCategory === 'all' || w.category === STATE.whaleCategory;
    }).slice().sort(function (a, b) {
      const col = STATE.whaleSortCol || 'total';
      const dir = STATE.whaleSortDir === 'asc' ? 1 : -1;
      if (col === 'label') return (a.label || '').localeCompare(b.label || '') * dir;
      if (col === 'liquid') return (Number(a.liquid_iota || 0) - Number(b.liquid_iota || 0)) * dir;
      if (col === 'staked') return (Number(a.staked_iota || 0) - Number(b.staked_iota || 0)) * dir;
      if (col === 'timelocked') return (Number(a.timelocked_iota || 0) - Number(b.timelocked_iota || 0)) * dir;
      if (col === 'last') return String(a.last_active_utc || '').localeCompare(String(b.last_active_utc || '')) * dir;
      return (Number(a.total_iota || 0) - Number(b.total_iota || 0)) * dir;
    });

    function fmtWhaleAmt(val) {
      const n = Number(val || 0);
      if (n <= 0) return '<span class="c-muted">0</span>';
      return escHtml(fmtCompactNum(n, false));
    }

    function fmtWhaleDelta(val) {
      const r = Math.round(Number(val || 0));
      if (r === 0) return '<span class="c-muted">0</span>';
      const cls = r > 0 ? 'c-emerald' : 'c-ochre';
      return '<span class="' + cls + '">' + escHtml(fmtCompactNum(r, true)) + '</span>';
    }

    // [ 04 ] Top 20 Movements
    const top20 = ww.top_20_movements_30d || [];
    function dirBadge(ft) {
      if (ft === 'whale_to_cex') return '<span class="tag-badge tag-red">' + escHtml(t('whales.dirWhaleToCex')) + '</span>';
      if (ft === 'cex_to_whale') return '<span class="tag-badge tag-verified">' + escHtml(t('whales.dirCexToWhale')) + '</span>';
      if (ft === 'cex_to_cex_cross') return '<span class="tag-badge tag-pending">' + escHtml(t('whales.dirCexToCex')) + '</span>';
      return '<span class="tag-badge tag-watch">' + escHtml(t('whales.dirWhaleToWhale')) + '</span>';
    }

    const whalesOpenerHtml = renderSplitOpener({
      id: 'whales-split-opener',
      kicker: t('whales.s1Kicker'),
      title: t('whales.s1Title'),
      intro: t('w7.opWhalesIntro'),
      facts: [
        { label: t('parity.opWhaleNetWin', { win: wWinLbl }), val: fmtCompactIota(netW2C, true), sub: netW2C <= 0 ? t('parity.opWhaleOffCexAccum') : t('parity.opWhaleNetDeposits'), cls: netW2C <= 0 ? 'c-emerald' : 'c-red' },
        { label: t('parity.opWhaleSupplyRec'), val: fmtDec(combinedReconciledPct, 1) + '%', sub: t('parity.opWhaleStakedLiquid', { staked: fmtDec(stakedSharePct, 1), liquid: fmtDec(liquidSharePct, 1) }), cls: 'c-cobalt' },
        { label: t('parity.opWhaleGenesisWallets'), val: fmtCompactIota(gwSum.total_combined_iota || 0, false), sub: t('parity.opWhaleClickableDossiers', { n: fmtInt(gwAllWallets.length) }), cls: 'c-ink' }
      ],
      chartKind: 'whales',
      htrId: 'whales-main',
      htrTake: t('w7.htr.whalesTake'),
      htrBody: t('w7.htr.whalesBody'),
      actionsHtml:
        '<div class="seg-toggle" role="group" aria-label="Whale flow window" id="whale-flow-win-toggle">' +
          '<button type="button" class="seg-btn ' + (wWin === '30d' ? 'active' : '') + '" data-whale-flow-win="30d">' + escHtml(fmtWinBadgeLocalized('30d')) + '</button>' +
          '<button type="button" class="seg-btn ' + (wWin === '90d' ? 'active' : '') + '" data-whale-flow-win="90d">' + escHtml(fmtWinBadgeLocalized('90d')) + '</button>' +
          '<button type="button" class="seg-btn ' + (wWin === '180d' ? 'active' : '') + '" data-whale-flow-win="180d">' + escHtml(fmtWinBadgeLocalized('180d')) + '</button>' +
        '</div>'
    });

    const whalesTop20BodyHtml =
      '<div class="table-wrap" id="section-whale-top20">' +
        '<table class="swiss-table" id="whale-top20-table">' +
          '<thead><tr>' +
            '<th>' + escHtml(t('whales.mvColDate')) + '</th>' +
            '<th>' + escHtml(t('whales.mvColDir')) + '</th>' +
            '<th class="num-col">' + escHtml(t('whales.mvColAmt')) + '</th>' +
            '<th>' + escHtml(t('whales.mvColFlow')) + '</th>' +
            '<th class="num-col">' + escHtml(t('whales.mvColTx')) + '</th>' +
          '</tr></thead>' +
          '<tbody>' +
            top20.map(function (m) {
              const fromDisp = m.from_label ? ('<strong>' + escHtml(m.from_label) + '</strong>') : ('<span class="mono c-sec">' + escHtml(shortAddr(m.from_address)) + '</span>');
              const toDisp = m.to_label ? ('<strong>' + escHtml(m.to_label) + '</strong>') : ('<span class="mono c-sec">' + escHtml(shortAddr(m.to_address)) + '</span>');
              return (
                '<tr>' +
                  '<td class="mono nowrap c-sec" style="font-size:11.5px;">' + escHtml(fmtDateWd(m.date_utc)) + '</td>' +
                  '<td class="nowrap">' + dirBadge(m.flow_type) + '</td>' +
                  '<td class="num-col mono nowrap" style="font-weight:600;">' + escHtml(fmtIota(m.amount_iota, 0)) + '</td>' +
                  '<td style="font-size:12px;">' + fromDisp + ' <span class="mono c-muted">→</span> ' + toDisp + '</td>' +
                  '<td class="num-col nowrap"><a class="iotascan-pill" href="' + escHtml(m.iotascan_tx_url) + '" target="_blank" rel="noopener noreferrer">iotascan ↗</a></td>' +
                '</tr>'
              );
            }).join('') +
          '</tbody>' +
        '</table>' +
      '</div>';

    panel.innerHTML =
      /* [ 01 ] WHALE-TO-CEX FLOW REGIME */
      '<div class="section-block" id="section-whale-regime">' +
        whalesOpenerHtml +
        renderMobJumpRail([
          { label: t('mobile.jumpOverview'), target: '#section-whale-regime' },
          { label: t('mobile.jumpLedger'), target: '#section-whale-cohorts' },
          { label: t('whales.jumpGenesis'), target: '#section-genesis-whales' },
          { label: t('whales.jumpTop20'), target: '#drawer-whales-top20', openDrawer: 'whales-top20' }
        ]) +

        '<div class="verdict-banner ' + verdictCls + '" id="whale-regime-verdict" style="padding:11px 16px;font-size:12px;">' +
          '<span>' + escHtml(verdictText) + '</span>' +
          '<span>NET WHALE → CEX: ' + escHtml(fmtSignedIota(netW2C, 0)) + '</span>' +
        '</div>' +

        '<div class="scorecard-grid-4" style="margin-bottom:22px;">' +
          '<div class="score-card">' +
            '<div class="score-kicker">' + escHtml(t('whales.card1Label')) + '</div>' +
            '<div class="score-val c-red" style="font-size:21px;">' + escHtml(fmtCompactIota(sum.whale_to_cex_iota, false)) + '</div>' +
            '<div class="score-sub">' + escHtml(t('whales.card1Sub', { tx: fmtInt(sum.whale_to_cex_tx) })) + '</div>' +
          '</div>' +
          '<div class="score-card accent-emerald">' +
            '<div class="score-kicker">' + escHtml(t('whales.card2Label')) + '</div>' +
            '<div class="score-val c-emerald" style="font-size:21px;">' + escHtml(fmtCompactIota(sum.cex_to_whale_iota, false)) + '</div>' +
            '<div class="score-sub">' + escHtml(t('whales.card2Sub', { tx: fmtInt(sum.cex_to_whale_tx) })) + '</div>' +
          '</div>' +
          '<div class="score-card accent-cobalt">' +
            '<div class="score-kicker">' + escHtml(t('whales.card3Label')) + '</div>' +
            '<div class="score-val" style="font-size:21px;">' + escHtml(fmtCompactIota(sum.whale_to_whale_iota, false)) + '</div>' +
            '<div class="score-sub">' + escHtml(t('whales.card3Sub', { tx: fmtInt(sum.whale_to_whale_tx), cross: fmtCompactIota(sum.cex_to_cex_cross_iota, false) })) + '</div>' +
          '</div>' +
          '<div class="score-card accent-ochre">' +
            '<div class="score-kicker">' + escHtml(t('whales.card4Label')) + '</div>' +
            '<div class="score-val ' + (netW2C >= 0 ? 'c-red' : 'c-emerald') + '" style="font-size:21px;">' + escHtml(fmtCompactIota(netW2C, true)) + '</div>' +
            '<div class="score-sub">' + escHtml(t('whales.card4Sub', {
              intBal: fmtCompactIota(sum.excluded_cex_internal_rebalance_iota, false),
              intTx: fmtInt(sum.excluded_cex_internal_rebalance_tx),
              ssBal: fmtCompactIota(sum.excluded_single_sided_iota, false),
              ssTx: fmtInt(sum.excluded_single_sided_tx)
            })) + '</div>' +
          '</div>' +
        '</div>' +

        '<div class="chart-card">' +
          '<div class="tier2-top">' +
            '<div class="mono" style="font-size:11px;letter-spacing:0.05em;color:#525252;">' + escHtml(t('whales.chartTitle', {
              win: wWinLbl,
              start: flowDaily.length ? flowDaily[0].d : '—',
              end: flowDaily.length ? flowDaily[flowDaily.length - 1].d : '—'
            })) + '</div>' +
          '</div>' +
          window.IOTA_CHARTS.renderWhaleFlowChart(flowDaily, { lang: STATE.lang, windowLabel: wWinLbl }) +
          '<div class="chart-footnote"><span>' + escHtml(t('whales.chartNote')) + '</span>' +
            (sumAll && sumAll.date_range_utc
              ? ' <span><strong>' + escHtml(t('whales.allTimeContext', {
                  start: sumAll.date_range_utc[0],
                  end: sumAll.date_range_utc[1],
                  net: fmtCompactIota(sumAll.whale_to_cex_net_iota, true),
                  w2c: fmtCompactIota(sumAll.whale_to_cex_iota, false),
                  c2w: fmtCompactIota(sumAll.cex_to_whale_iota, false)
                })) + '</strong></span>'
              : '') +
          '</div>' +
        '</div>' +
      '</div>' +

      /* [ 02 ] FULL-CHAIN HOLDER COHORTS */
      '<div class="section-block" id="section-whale-cohorts">' +
        '<div class="sec-head">' +
          '<div>' +
            '<div class="sec-kicker">' + escHtml(t('whales.s2Kicker')) + '</div>' +
            '<h2 class="sec-title">' + escHtml(t('whales.s2Title', { wallets: fmtInt(hc.total_funded_wallets_now) })) + '</h2>' +
          '</div>' +
          '<div class="sec-right"><span>' + escHtml(t('whales.s2Right', { supply: fmtCompactIota(hc.total_liquid_supply_iota, false), date: hc.as_of_complete_utc_day })) + '</span></div>' +
        '</div>' +

        '<div class="staked-context-box" id="whale-staked-context-bar">' +
          '<div class="staked-context-head">' +
            '<span>' + escHtml(t('whales.stakedCtxTitle')) + '</span>' +
            '<span class="tag-badge tag-verified">' + escHtml(t('wave4Addons.whaleReconcileBadge', { pct: fmtDec(combinedReconciledPct, 1), comb: fmtCompactIota(combinedReconciledIota, false), tot: fmtCompactIota(totalSup, false) })) + '</span>' +
          '</div>' +
          '<div class="staked-context-bar" role="img" aria-label="Staked vs Liquid IOTA supply proportion">' +
            '<div class="staked-seg-staked" style="width:' + stakedSharePct.toFixed(2) + '%;"></div>' +
            '<div class="staked-seg-liquid" style="width:' + liquidSharePct.toFixed(2) + '%;"></div>' +
            '<div class="staked-seg-noncirc" style="width:' + nonCircSharePct.toFixed(2) + '%;"></div>' +
          '</div>' +
          '<div class="staked-context-legend">' +
            '<span class="leg-item"><span class="ml-swatch" style="background:#1E40AF;"></span>' + escHtml(t('whales.stakedCtxStaked')) + ': <strong>' + escHtml(fmtCompactIota(totalStakedIota, false)) + '</strong> (' + fmtDec(stakedSharePct, 2) + '%)</span>' +
            '<span class="leg-item"><span class="ml-swatch" style="background:#15803D;"></span>' + escHtml(t('whales.stakedCtxLiquid')) + ': <strong>' + escHtml(fmtCompactIota(liquidCohortIota, false)) + '</strong> (' + fmtDec(liquidSharePct, 2) + '%)</span>' +
            '<span class="leg-item"><span class="ml-swatch" style="background:#A3A3A3;"></span>' + escHtml(t('whales.stakedCtxNonCirc')) + ': <strong>' + escHtml(fmtCompactIota(nonCircIota, false)) + '</strong> (' + fmtDec(nonCircSharePct, 2) + '%)</span>' +
          '</div>' +
          '<div class="staked-context-note">' + escHtml(sas && sas.disclosure ? sas.disclosure : t('whales.stakedCtxNote', { stakedPct: fmtDec(stakedSharePct, 1), staked: fmtCompactIota(totalStakedIota, false) })) + '</div>' +
        '</div>' +

        '<div class="table-wrap">' +
          '<table class="swiss-table mobile-compact-table" id="whale-cohorts-table">' +
            '<thead><tr>' +
              '<th>' + escHtml(t('whales.cohColCohort')) + '</th>' +
              '<th class="num-col mob-hide">' + escHtml(t('whales.cohColWallets')) + '</th>' +
              '<th class="num-col">' + escHtml(t('whales.cohColSupply')) + '</th>' +
              '<th class="num-col">' + escHtml(t('whales.cohCol30d')) + '</th>' +
              '<th class="num-col mob-hide">' + escHtml(t('whales.cohCol90d')) + '</th>' +
              '<th class="num-col mob-hide">' + escHtml(t('whales.cohColPeak30')) + '</th>' +
              '<th class="num-col mob-hide">' + escHtml(t('whales.cohColPeak90')) + '</th>' +
            '</tr></thead>' +
            '<tbody>' +
              orderedCohorts.map(function (c) {
                const isCex = c.tier === 'tracked_cex_clusters';
                const cohDetail = buildMobDetailRowHtml([
                  { label: t('whales.cohColWallets'), val: fmtInt(c.wallets_90d) + ' → ' + fmtInt(c.wallets_30d) + ' → ' + fmtInt(c.wallets_now) },
                  { label: t('whales.cohCol90d'), html: fmtShiftCell(c.supply_shift_90d_iota, false) },
                  { label: t('whales.cohColPeak30'), html: fmtShiftCell(c.peak_net_30d_iota, !isCex) },
                  { label: t('whales.cohColPeak90'), html: fmtShiftCell(c.peak_net_90d_iota, false) }
                ]);
                return (
                  '<tr class="mob-expandable ' + (isCex ? 'cohort-ref-row' : '') + '" tabindex="0" aria-expanded="false">' +
                    '<td><div class="proto-name" style="font-size:12.5px;"><span>' + escHtml(c.label) + '</span><span class="mob-exp-chevron" aria-hidden="true">›</span>' + (isCex ? '<span class="tag-badge tag-cluster">' + escHtml(t('parity.badgeCexCustody')) + '</span>' : '') + '</div><div class="mono c-muted" style="font-size:11px;">' + escHtml(t('whales.cohActiveSub', { n: fmtInt(c.active_30d) })) + '</div></td>' +
                    '<td class="num-col mono nowrap mob-hide" style="font-size:11.5px;">' + fmtInt(c.wallets_90d) + ' → ' + fmtInt(c.wallets_30d) + ' → <strong>' + fmtInt(c.wallets_now) + '</strong></td>' +
                    '<td class="num-col mono nowrap" style="font-weight:500;">' + escHtml(fmtCompactIota(c.liquid_supply_now_iota, false)) + '</td>' +
                    '<td class="num-col mono nowrap" style="font-size:12px;">' + fmtShiftCell(c.supply_shift_30d_iota, false) + '</td>' +
                    '<td class="num-col mono nowrap mob-hide" style="font-size:12px;">' + fmtShiftCell(c.supply_shift_90d_iota, false) + '</td>' +
                    '<td class="num-col mono nowrap mob-hide" style="font-size:12px;">' + fmtShiftCell(c.peak_net_30d_iota, !isCex) + '</td>' +
                    '<td class="num-col mono nowrap mob-hide" style="font-size:12px;">' + fmtShiftCell(c.peak_net_90d_iota, false) + '</td>' +
                  '</tr>' +
                  cohDetail
                );
              }).join('') +
            '</tbody>' +
          '</table>' +
        '</div>' +
        '<div class="editorial-footnote">' + escHtml(t('whales.cohDisclosure')) + '</div>' +
      '</div>' +

      /* [ 03 ] GENESIS WHALES, FOUNDATION TIMELOCKS & LARGE STAKERS */
      '<div class="section-block" id="section-genesis-whales">' +
        '<div class="sec-head">' +
          '<div>' +
            '<div class="sec-kicker">' + escHtml(t('whales.s3Kicker')) + '</div>' +
            '<h2 class="sec-title">' + escHtml(t('whales.s3Title', { bal: fmtCompactIota(gwSum.total_combined_iota || 0, false) })) + '</h2>' +
          '</div>' +
          '<div class="sec-right">' +
            '<div class="seg-toggle" role="group" aria-label="Genesis whale category filter" id="whale-cat-toggle">' +
              '<button type="button" class="seg-btn ' + (STATE.whaleCategory === 'all' ? 'active' : '') + '" data-whale-cat="all">' + escHtml(t('whales.whaleCatAll', { n: gwAllWallets.length })) + '</button>' +
              '<button type="button" class="seg-btn ' + (STATE.whaleCategory === 'timelock_vesting' ? 'active' : '') + '" data-whale-cat="timelock_vesting">' + escHtml(t('whales.whaleCatTimelock', { n: gwCounts.timelock_vesting || 0 })) + '</button>' +
              '<button type="button" class="seg-btn ' + (STATE.whaleCategory === 'foundation_ops' ? 'active' : '') + '" data-whale-cat="foundation_ops">' + escHtml(t('whales.whaleCatFoundationOps', { n: gwCounts.foundation_ops || 0 })) + '</button>' +
              '<button type="button" class="seg-btn ' + (STATE.whaleCategory === 'large_staker' ? 'active' : '') + '" data-whale-cat="large_staker">' + escHtml(t('whales.whaleCatStaker', { n: gwCounts.large_staker || 0 })) + '</button>' +
              '<button type="button" class="seg-btn ' + (STATE.whaleCategory === 'dormant_genesis_whale' ? 'active' : '') + '" data-whale-cat="dormant_genesis_whale">' + escHtml(t('whales.whaleCatDormant', { n: gwCounts.dormant_genesis_whale || 0 })) + '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="table-wrap">' +
          '<table class="swiss-table mobile-compact-table" id="genesis-whales-table">' +
            '<thead><tr>' +
              '<th class="sortable" data-whale-sort="label">' + escHtml(t('whales.whaleColLabel')) + sortIndHtml(STATE.whaleSortCol, STATE.whaleSortDir, 'label') + '</th>' +
              '<th class="mob-hide">' + escHtml(t('whales.whaleColCat')) + '</th>' +
              '<th class="num-col sortable mob-hide" data-whale-sort="liquid">' + escHtml(t('whales.whaleColLiquid')) + sortIndHtml(STATE.whaleSortCol, STATE.whaleSortDir, 'liquid') + '</th>' +
              '<th class="num-col sortable mob-hide" data-whale-sort="staked">' + escHtml(t('whales.whaleColStaked')) + sortIndHtml(STATE.whaleSortCol, STATE.whaleSortDir, 'staked') + '</th>' +
              '<th class="num-col sortable mob-hide" data-whale-sort="timelocked">' + escHtml(t('whales.whaleColTimelock')) + sortIndHtml(STATE.whaleSortCol, STATE.whaleSortDir, 'timelocked') + '</th>' +
              '<th class="num-col sortable" data-whale-sort="total">' + escHtml(t('whales.whaleColTotal')) + sortIndHtml(STATE.whaleSortCol, STATE.whaleSortDir, 'total') + '</th>' +
              '<th class="num-col mob-hide">' + escHtml(t('whales.whaleColDelta')) + '</th>' +
              '<th class="num-col sortable" data-whale-sort="last">' + escHtml(t('whales.whaleColLast')) + sortIndHtml(STATE.whaleSortCol, STATE.whaleSortDir, 'last') + '</th>' +
            '</tr></thead>' +
            '<tbody>' +
              filteredWhales.map(function (w) {
                const url = w.iotascan_url || ('https://iotascan.com/mainnet/account/' + w.address);
                const supPct = (Number(w.total_iota || 0) / totalSup) * 100;
                const d360 = w.dossier ? w.dossier.delta_360d_iota : 0;
                const wDetail = buildMobDetailRowHtml([
                  { label: t('whales.whaleColCat'), html: whaleBadgeHtml(w.category) },
                  { label: t('whales.whaleColLiquid'), val: fmtCompactIota(w.liquid_iota || 0, false) },
                  { label: t('whales.whaleColStaked'), val: fmtCompactIota(w.staked_iota || 0, false) },
                  { label: t('whales.whaleColTimelock'), val: fmtCompactIota(w.timelocked_iota || 0, false) },
                  { label: fmtWinBadgeLocalized('30d') + ' / ' + fmtWinBadgeLocalized('180d') + ' Δ', val: fmtCompactIota(w.delta_30d_iota || 0, true) + ' · ' + fmtCompactIota(w.delta_180d_iota || 0, true) },
                  { label: fmtWinBadgeLocalized('360d') + ' Δ', val: fmtCompactIota(d360 || 0, true) }
                ], '<button type="button" class="cta-btn cta-btn-sm" data-wallet-id="' + escHtml(w.id) + '">' + escHtml(t('mobile.openDossier')) + '</button><a class="iotascan-pill" href="' + escHtml(url) + '" target="_blank" rel="noopener noreferrer" data-stop-prop="1">iotascan ↗</a>');
                return (
                  '<tr class="entity-row mob-expandable" tabindex="0" aria-expanded="false" data-wallet-id="' + escHtml(w.id) + '">' +
                    '<td><div class="proto-name" style="gap:6px;"><span>' + escHtml(w.label) + '</span><span class="mob-exp-chevron" aria-hidden="true">›</span><span class="details-cue">' + escHtml(t('realworld.detailsCue')) + '</span></div><div class="mono c-muted" style="font-size:11px;margin-top:2px;">' + escHtml(shortAddr(w.address)) + ' · <a class="iotascan-link" href="' + escHtml(url) + '" target="_blank" rel="noopener noreferrer" data-stop-prop="1">iotascan ↗</a></div></td>' +
                    '<td class="nowrap mob-hide">' + whaleBadgeHtml(w.category) + '</td>' +
                    '<td class="num-col mono nowrap mob-hide" style="font-size:11.5px;">' + fmtWhaleAmt(w.liquid_iota) + '</td>' +
                    '<td class="num-col mono nowrap mob-hide" style="font-size:11.5px;">' + fmtWhaleAmt(w.staked_iota) + '</td>' +
                    '<td class="num-col mono nowrap mob-hide" style="font-size:11.5px;">' + fmtWhaleAmt(w.timelocked_iota) + '</td>' +
                    '<td class="num-col mono nowrap"><div style="font-weight:600;font-size:11.5px;">' + escHtml(fmtCompactIota(w.total_iota, false)) + '</div><div style="font-size:11px;color:#525252;">' + fmtDec(supPct, 2) + '%</div></td>' +
                    '<td class="num-col nowrap mob-hide"><div class="delta-stack"><span><span class="c-muted">' + escHtml(fmtWinBadgeLocalized('30d')) + '</span> ' + fmtWhaleDelta(w.delta_30d_iota) + '</span><span><span class="c-muted">' + escHtml(fmtWinBadgeLocalized('180d')) + '</span> ' + fmtWhaleDelta(w.delta_180d_iota) + '</span><span><span class="c-muted">' + escHtml(fmtWinBadgeLocalized('360d')) + '</span> ' + fmtWhaleDelta(d360) + '</span></div></td>' +
                    '<td class="num-col mono nowrap c-sec" style="font-size:11.5px;">' + escHtml(fmtDateOnly(w.last_active_utc)) + '</td>' +
                  '</tr>' +
                  wDetail
                );
              }).join('') +
            '</tbody>' +
          '</table>' +
        '</div>' +

        renderProgDrawer({
          id: 'whales-top20',
          wrapperId: 'drawer-whales-top20',
          kicker: t('w7.whalesTop20Kicker'),
          title: t('w7.whalesTop20Title'),
          meta: t('w7.whalesTop20Meta'),
          bodyHtml: whalesTop20BodyHtml
        }) +
      '</div>';
    ensureMobileReadoutBars(panel);
  }

  function updateStakingCalculatorOutputs() {
    const outNom = document.getElementById('calc-out-nom');
    if (!outNom || !STATE.data) return;
    const nm = STATE.data.network_and_monetary;
    const def = nm.deflation_reality_check;
    const vals = getStakingValidators();
    const totalStake = vals.reduce(function (a, v) { return a + Number(v.staked_iota || 0); }, 0);
    const wComm = totalStake > 0
      ? vals.reduce(function (a, v) { return a + Number(v.staked_iota || 0) * Number(v.commission_rate_pct || 0); }, 0) / totalStake
      : 6.29;
    const baseNom = Number(def.nominal_staking_apy_pct || 11.53);
    const grossApy = baseNom / Math.max(0.01, (1 - wComm / 100));
    const comm = Math.max(0, Math.min(10, Number(STATE.calcCommPct || 0)));
    const stake = Math.max(0, Number(STATE.calcStakeIota || 0));
    const infl = Number(def.net_annualized_inflation_pct || 5.52);
    const spot = Number((STATE.data.market_and_derivatives && STATE.data.market_and_derivatives.spot_reference_price_usd) || 0.023);

    const adjNomApy = grossApy * (1 - comm / 100);
    const realFisherPct = (((1 + adjNomApy / 100) / (1 + infl / 100)) - 1) * 100;

    const annualNomIota = stake * (adjNomApy / 100);
    const annualDiluteIota = stake * (infl / 100);
    const annualRealIota = stake * (realFisherPct / 100);

    const nomUsd = annualNomIota * spot;
    const diluteUsd = annualDiluteIota * spot;
    const realUsd = annualRealIota * spot;

    const proofsCount = Math.floor(annualNomIota / 0.001);
    const jbPlantsYr = annualNomIota / 17.52;

    const elCommVal = document.getElementById('calc-comm-readout');
    const elNomSub = document.getElementById('calc-out-nom-sub');
    const elDil = document.getElementById('calc-out-dilute');
    const elDilSub = document.getElementById('calc-out-dilute-sub');
    const elReal = document.getElementById('calc-out-real');
    const elRealSub = document.getElementById('calc-out-real-sub');
    const elGas = document.getElementById('calc-out-gas');
    const elGasSub = document.getElementById('calc-out-gas-sub');
    const elBarInfl = document.getElementById('calc-bar-infl');
    const elBarReal = document.getElementById('calc-bar-real');
    const elBarLblL = document.getElementById('calc-bar-lbl-left');
    const elBarLblR = document.getElementById('calc-bar-lbl-right');

    if (elCommVal) elCommVal.textContent = fmtDec(comm, 1) + '%';
    outNom.textContent = '+' + fmtIota(annualNomIota, 0);
    if (elNomSub) elNomSub.textContent = t('monetary.calcOutNomSub', { apy: fmtDec(adjNomApy, 2), usd: fmtUsd(nomUsd, 0), spot: spot.toFixed(4) });
    if (elDil) elDil.textContent = '-' + fmtIota(annualDiluteIota, 0);
    if (elDilSub) elDilSub.textContent = t('monetary.calcOutDiluteSub', { infl: fmtDec(infl, 2), usd: fmtUsd(diluteUsd, 0) });
    if (elReal) elReal.textContent = (annualRealIota >= 0 ? '+' : '') + fmtIota(annualRealIota, 0);
    if (elRealSub) elRealSub.textContent = t('monetary.calcOutRealSub', { realPct: fmtDec(realFisherPct, 2), usd: fmtUsd(Math.abs(realUsd), 0) });
    if (elGas) elGas.textContent = fmtCompactCount(proofsCount) + ' PROOFS';
    if (elGasSub) elGasSub.textContent = t('monetary.calcOutGasSub', { proofs: fmtCompactCount(proofsCount), plants: fmtDec(jbPlantsYr, 0) });

    const denom = Math.max(0.1, adjNomApy);
    const inflW = Math.min(100, (infl / denom) * 100);
    const realW = Math.max(0, 100 - inflW);
    if (elBarInfl) elBarInfl.style.width = inflW.toFixed(1) + '%';
    if (elBarReal) elBarReal.style.width = realW.toFixed(1) + '%';
    if (elBarLblL) elBarLblL.textContent = t('monetary.calcBarInfl', { infl: fmtDec(infl, 2) }) + ' · ' + t('monetary.calcBarReal', { realPct: fmtDec(realFisherPct, 2) });
    if (elBarLblR) elBarLblR.textContent = t('monetary.calcBarTotal', { nom: fmtDec(adjNomApy, 2), infl: fmtDec(infl, 2) });
  }

  /* ------------------------------------------------------------------------
     TAB 5: MONETARY & STAKING —
            [ 01 ] Real Staking Yield Visual Explainer
            [ 02 ] Epoch Burn vs. Issuance + Sector/Project Burn Source Filter
            [ 02B ] Mainnet Fee & Gas Burn Leaderboard (Project | Package)
            [ 03 ] Storage Fund Trajectory
            [ 04 ] Deflation Reality Check Simulator
            [ 05 ] Validator Decentralization, Rising/Falling Movers & 60 Validators
            + Clickable Validator Dossier Subpage (#validator/<address>)
     ------------------------------------------------------------------------ */
  function updateSimulatorOutputs() {
    const def = STATE.data.network_and_monetary.deflation_reality_check;
    const dailyIssuance = def.avg_epoch_rewards_iota;
    const baseBurn = def.avg_epoch_burn_iota;
    const baseFee = 0.002;
    const baseDailyPtbs = baseBurn / baseFee;

    const mult = Math.pow(10, STATE.simLogMult);
    const projectedPtbs = baseDailyPtbs * mult;
    const projectedBurn = projectedPtbs * STATE.simFeeIota;
    const issDisplay = Math.round(dailyIssuance);
    const burnDisplay = Math.round(projectedBurn);
    const netChange = issDisplay - burnDisplay;
    const coveragePct = (projectedBurn / dailyIssuance) * 100;
    const isDeflationary = netChange <= 0;

    const multLabel = mult >= 1000
      ? Math.round(mult).toLocaleString('en-US') + '×'
      : (mult >= 10 ? Math.round(mult) + '×' : mult.toFixed(1).replace(/\.0$/, '') + '×');

    const elMult = document.getElementById('sim-mult-readout');
    const elFee = document.getElementById('sim-fee-readout');
    const elIss = document.getElementById('sim-out-issuance');
    const elBurn = document.getElementById('sim-out-burn');
    const elBurnSub = document.getElementById('sim-out-burn-sub');
    const elNet = document.getElementById('sim-out-net');
    const elNetSub = document.getElementById('sim-out-net-sub');
    const elCov = document.getElementById('sim-out-coverage');
    const elBar = document.getElementById('sim-track-fill');

    if (!elMult) return;
    elMult.textContent = multLabel + ' (' + fmtCompactCount(projectedPtbs) + ' PTB/day)';
    elFee.textContent = STATE.simFeeIota.toFixed(4) + ' IOTA';
    elIss.textContent = '+' + fmtIota(dailyIssuance, 0);
    elBurn.textContent = '-' + fmtIota(projectedBurn, 0);
    elBurnSub.textContent = fmtDec(projectedBurn / baseBurn, 1) + '× current avg burn';

    elNet.textContent = fmtSignedIota(netChange, 0);
    elNet.className = 'sim-kpi-val ' + (isDeflationary ? 'c-emerald' : 'c-ink');
    elNetSub.textContent = isDeflationary ? t('monetary.simDeflationary') : t('monetary.simInflationary');
    elNetSub.className = 'sim-kpi-sub ' + (isDeflationary ? 'c-emerald' : 'c-muted');

    elCov.textContent = (coveragePct >= 100 ? fmtDec(coveragePct, 1) : fmtDec(coveragePct, 2)) + '%';
    elCov.className = 'sim-kpi-val ' + (isDeflationary ? 'c-emerald' : 'c-cobalt');

    elBar.style.width = Math.min(100, Math.max(0.5, coveragePct)).toFixed(2) + '%';
    elBar.classList.toggle('deflationary', isDeflationary);

    document.querySelectorAll('[data-sim-fee]').forEach(function (btn) {
      const fVal = parseFloat(btn.getAttribute('data-sim-fee'));
      btn.classList.toggle('active', Math.abs(fVal - STATE.simFeeIota) < 0.0001);
    });
    document.querySelectorAll('[data-sim-mult]').forEach(function (btn) {
      const mVal = parseFloat(btn.getAttribute('data-sim-mult'));
      btn.classList.toggle('active', Math.abs(Math.log10(mVal) - STATE.simLogMult) < 0.03);
    });
  }

  function buildAllMainnetStackSeries(winEpochs) {
    const allDaily = getCompleteDailyActivity();
    const byDate = {};
    allDaily.forEach(function (r) { byDate[r.d] = r; });

    const valsHft = [];
    const valsRwp = [];
    const valsFw = [];
    const valsDefi = [];

    winEpochs.forEach(function (ep) {
      const epBurn = Number(ep.gas_burned_iota || 0);
      const dr = byDate[ep.date_utc];
      if (!dr) {
        valsHft.push(0);
        valsRwp.push(0);
        valsFw.push(0);
        valsDefi.push(epBurn);
        return;
      }
      const h = Number(dr.hft_g || 0);
      const r = Number(dr.rwp_g || 0);
      const f = Number(dr.fw_g || 0);
      const df = Number(dr.defi_g || 0);
      const sum = h + r + f + df;
      const scale = sum > 0 ? (epBurn / sum) : 0;
      if (sum > 0) {
        valsHft.push(h * scale);
        valsRwp.push(r * scale);
        valsFw.push(f * scale);
        valsDefi.push(df * scale);
      } else {
        valsHft.push(0);
        valsRwp.push(0);
        valsFw.push(0);
        valsDefi.push(epBurn);
      }
    });

    return [
      { key: 'hft', label: t('monetary.burnHft'), color: '#B45309', values: valsHft },
      { key: 'rwp', label: t('monetary.burnRwp'), color: '#15803D', values: valsRwp },
      { key: 'fw', label: t('monetary.burnFw'), color: '#1E40AF', values: valsFw },
      { key: 'defi', label: t('monetary.burnDefi'), color: '#0F766E', values: valsDefi }
    ];
  }

  function buildFilteredBurnData(sourceKey, mWin) {
    const allDaily = getCompleteDailyActivity();
    const sliceMap = { '7d': 7, '30d': 30, '90d': 90, '180d': 180 };
    const st180 = (STATE.data.sentio_historical && STATE.data.sentio_historical.daily_gas_stacked_180d) || null;
    const entityLabels = (st180 && st180.entity_labels) || {};
    const otherLabels = (st180 && st180.bucket_other_labels) || {};
    const sectorMeta = {
      hft: { field: 'hft_g', txField: 'hft', label: t('monetary.burnHft'), color: '#B45309' },
      rwp: { field: 'rwp_g', txField: 'rwp', label: t('monetary.burnRwp'), color: '#15803D' },
      fw: { field: 'fw_g', txField: 'fw', label: t('monetary.burnFw'), color: '#1E40AF' },
      defi: { field: 'defi_g', txField: 'defi', label: t('monetary.burnDefi'), color: '#0F766E' }
    };

    if (sectorMeta[sourceKey]) {
      const cfg = sectorMeta[sourceKey];
      const isFwFull = sourceKey === 'fw' && STATE.burnFwMode === 'full';
      const has180Dates = Boolean(st180 && Array.isArray(st180.dates_utc) && st180.dates_utc.length);
      const canStackWindow = mWin !== 'all' && has180Dates;

      // Full Shared-Rail Frameworks mode uses frameworks_full (up to 180D)
      if (isFwFull && has180Dates) {
        const takeN = mWin === 'all' ? st180.dates_utc.length : Math.min(sliceMap[mWin] || 90, st180.dates_utc.length);
        const startIdx = st180.dates_utc.length - takeN;
        const dates = st180.dates_utc.slice(startIdx);
        const fwFull = st180.frameworks_full || {};
        const fwDefs = [
          { key: 'iota-notarization', color: '#1E40AF' },
          { key: 'iota-identity', color: '#15803D' },
          { key: 'wot-id', color: '#B45309' },
          { key: 'iota-audit-trails', color: '#0F766E' },
          { key: 'iota-hierarchies', color: '#64748B' }
        ];
        const stackSeries = fwDefs.map(function (fd) {
          const arr = Array.isArray(fwFull[fd.key]) ? fwFull[fd.key].slice(startIdx) : dates.map(function () { return 0; });
          return {
            key: fd.key,
            label: entityLabels[fd.key] || fd.key,
            color: fd.color,
            values: arr.map(function (v) { return Number(v || 0); })
          };
        });
        const mainByDay = {};
        allDaily.forEach(function (r) { mainByDay[r.d] = Number(r.gas || 0); });
        let cum = 0;
        let mainBurn = 0;
        const chartRows = dates.map(function (d, i) {
          const g = stackSeries.reduce(function (acc, s) { return acc + Number(s.values[i] || 0); }, 0);
          cum += g;
          mainBurn += Number(mainByDay[d] || 0);
          return {
            date_utc: d,
            gas_burned_iota: g,
            cumulative_burned_iota: cum,
            raw_tx_count: 0
          };
        });
        return {
          label: cfg.label + ' — ' + t('wave4Addons.burnFwModeFull'),
          color: cfg.color,
          rows: chartRows,
          totalBurn: cum,
          avgBurn: chartRows.length ? cum / chartRows.length : 0,
          shareOfMainnetPct: mainBurn > 0 ? (cum / mainBurn) * 100 : 0,
          dateStart: dates.length ? dates[0] : '—',
          dateEnd: dates.length ? dates[dates.length - 1] : '—',
          stackSeries: stackSeries,
          note: mWin === 'all' ? t('wave4Addons.burnStackFallbackNote', { n: allDaily.length }) : null
        };
      }

      const rows = mWin === 'all' ? allDaily : allDaily.slice(-(sliceMap[mWin] || 90));
      let cum = 0;
      let mainBurn = 0;
      const chartRows = rows.map(function (r) {
        const g = Number(r[cfg.field] || 0);
        cum += g;
        mainBurn += Number(r.gas || 0);
        return {
          date_utc: r.d,
          gas_burned_iota: g,
          cumulative_burned_iota: cum,
          raw_tx_count: Number(r[cfg.txField] || 0)
        };
      });

      let stackSeries = null;
      let note = null;

      if (canStackWindow) {
        const stIdxByDate = {};
        st180.dates_utc.forEach(function (d, i) { stIdxByDate[d] = i; });

        if (sourceKey === 'hft' && st180.hft) {
          const vRmPrim = [];
          const vPyth = [];
          const vRmSec = [];
          rows.forEach(function (r) {
            const idx = stIdxByDate[r.d];
            const hftG = Number(r.hft_g || 0);
            if (idx == null) {
              vRmPrim.push(hftG);
              vPyth.push(0);
              vRmSec.push(0);
              return;
            }
            const py = Number((st180.hft['pyth-lazer'] && st180.hft['pyth-lazer'][idx]) || 0);
            const sec = Number((st180.hft['real-markets-secondary'] && st180.hft['real-markets-secondary'][idx]) || 0);
            const primStandalone = Math.max(0, hftG - py - sec);
            vRmPrim.push(primStandalone);
            vPyth.push(Math.min(py, Math.max(0, hftG - sec)));
            vRmSec.push(Math.min(sec, hftG));
          });
          stackSeries = [
            { key: 'real-markets-primary', label: entityLabels['real-markets-primary'] || 'REAL Markets (Primary)', color: '#B45309', values: vRmPrim },
            { key: 'pyth-lazer', label: entityLabels['pyth-lazer'] || 'Pyth Lazer Oracle', color: '#1E40AF', values: vPyth },
            { key: 'real-markets-secondary', label: entityLabels['real-markets-secondary'] || 'REAL Markets (Secondary)', color: '#64748B', values: vRmSec }
          ];
          note = st180.hft_non_exclusive_note || null;
        } else if (sourceKey === 'rwp' && st180.real_world) {
          const rwDefs = [
            { key: 'turingcerts', color: '#15803D' },
            { key: 'twin-immutable-proof', color: '#1E40AF' },
            { key: 'jumbo-block', color: '#0F766E' },
            { key: 'objectid', color: '#B45309' },
            { key: 'iota-trade-finance', color: '#DC2626' },
            { key: 'other', color: '#64748B', label: otherLabels.real_world || 'Other Real-World Projects' }
          ];
          stackSeries = rwDefs.map(function (rd) {
            const srcArr = st180.real_world[rd.key] || [];
            return {
              key: rd.key,
              label: rd.label || entityLabels[rd.key] || rd.key,
              color: rd.color,
              values: rows.map(function (r) {
                const idx = stIdxByDate[r.d];
                return idx != null ? Number(srcArr[idx] || 0) : 0;
              })
            };
          });
        } else if (sourceKey === 'fw' && st180.frameworks_residual) {
          const fwDefs = [
            { key: 'iota-notarization', color: '#1E40AF' },
            { key: 'iota-identity', color: '#15803D' },
            { key: 'wot-id', color: '#B45309' },
            { key: 'iota-audit-trails', color: '#0F766E' },
            { key: 'iota-hierarchies', color: '#64748B' }
          ];
          stackSeries = fwDefs.map(function (fd) {
            const srcArr = st180.frameworks_residual[fd.key] || [];
            return {
              key: fd.key,
              label: entityLabels[fd.key] || fd.key,
              color: fd.color,
              values: rows.map(function (r) {
                const idx = stIdxByDate[r.d];
                return idx != null ? Number(srcArr[idx] || 0) : 0;
              })
            };
          });
        } else if (sourceKey === 'defi' && st180.defi) {
          const dfDefs = [
            { key: 'layerzero-v2', color: '#1E40AF' },
            { key: 'tokenlabs', color: '#15803D' },
            { key: 'swirl-v2', color: '#DC2626' },
            { key: 'pools-finance', color: '#0F766E' },
            { key: 'virtue-money', color: '#B45309' },
            { key: 'other', color: '#64748B', label: otherLabels.defi || 'Native Transfers, Staking & Other DeFi/Apps' }
          ];
          stackSeries = dfDefs.map(function (dd) {
            const srcArr = st180.defi[dd.key] || [];
            return {
              key: dd.key,
              label: dd.label || entityLabels[dd.key] || dd.key,
              color: dd.color,
              values: rows.map(function (r) {
                const idx = stIdxByDate[r.d];
                return idx != null ? Number(srcArr[idx] || 0) : 0;
              })
            };
          });
          note = st180.defi_overlap_note || null;
        }
      } else if (mWin === 'all' && STATE.burnStacked) {
        note = t('wave4Addons.burnStackFallbackNote', { n: rows.length });
      }

      return {
        label: sourceKey === 'fw' ? (cfg.label + ' — ' + t('wave4Addons.burnFwModeResidual')) : cfg.label,
        color: cfg.color,
        rows: chartRows,
        totalBurn: cum,
        avgBurn: rows.length ? cum / rows.length : 0,
        shareOfMainnetPct: mainBurn > 0 ? (cum / mainBurn) * 100 : 0,
        dateStart: rows.length ? rows[0].d : '—',
        dateEnd: rows.length ? rows[rows.length - 1].d : '—',
        stackSeries: stackSeries,
        note: note
      };
    }

    // Single project filter: project:<entityId>
    const entId = sourceKey.indexOf('project:') === 0 ? sourceKey.slice('project:'.length) : sourceKey;
    const rec = findEntityRecord(entId);
    if (!rec) return null;
    const e = rec.entity;
    const datesAndVals = getCompleteEntityDatesAndSeries(e.daily_series, '180d');
    const sliceN = mWin === '7d' ? 7 : mWin === '30d' ? 30 : mWin === '90d' ? 90 : 180;
    const dates = datesAndVals.dates.slice(-sliceN);
    const txVals = datesAndVals.values.slice(-sliceN);

    // Derive exact per-TX gas burn rate from verified entity totals
    let rate = 0.001;
    if (e.tx_30d > 0 && e.gas_burned_30d_iota > 0) {
      rate = e.gas_burned_30d_iota / e.tx_30d;
    } else if (e.tx_all > 0 && e.gas_burned_all_iota > 0) {
      rate = e.gas_burned_all_iota / e.tx_all;
    }

    // Mainnet gas burn over the same dates
    const mainByDay = {};
    allDaily.forEach(function (r) { mainByDay[r.d] = Number(r.gas || 0); });

    let cum = 0;
    let mainBurn = 0;
    const chartRows = dates.map(function (d, i) {
      const tx = Number(txVals[i] || 0);
      const g = tx * rate;
      cum += g;
      mainBurn += Number(mainByDay[d] || 0);
      return {
        date_utc: d,
        gas_burned_iota: g,
        cumulative_burned_iota: cum,
        raw_tx_count: tx
      };
    });

    const exactWinBurn = mWin === '30d' && e.gas_burned_30d_iota != null
      ? Number(e.gas_burned_30d_iota)
      : mWin === '90d' && e.gas_burned_90d_iota != null
        ? Number(e.gas_burned_90d_iota)
        : mWin === '180d' && e.gas_burned_180d_iota != null
          ? Number(e.gas_burned_180d_iota)
          : mWin === 'all' && e.gas_burned_all_iota != null
            ? Number(e.gas_burned_all_iota)
            : cum;

    const mainnetMap = (STATE.data.sentio_historical.fee_attribution && STATE.data.sentio_historical.fee_attribution.mainnet_gas_burned_iota) || {};
    const denom = mWin === 'all' ? Number(mainnetMap.all || mainBurn || 1) : (mainBurn || 1);

    return {
      label: e.name,
      color: rec.kind === 'hft' ? '#B45309' : rec.kind === 'framework' ? '#1E40AF' : rec.kind === 'defi' ? '#0F766E' : '#15803D',
      rows: chartRows,
      totalBurn: exactWinBurn,
      avgBurn: dates.length ? (mWin === 'all' ? cum : exactWinBurn) / dates.length : 0,
      shareOfMainnetPct: denom > 0 ? (exactWinBurn / denom) * 100 : 0,
      dateStart: dates.length ? dates[0] : '—',
      dateEnd: dates.length ? dates[dates.length - 1] : '—',
      note: t('monetary.burnProjectAvgNote', { rate: fmtDec(rate, 4), all: fmtBurnIota(e.gas_burned_all_iota || 0) })
    };
  }

  function renderValidatorDossier(vRec) {
    const panel = document.getElementById('panel-monetary');
    const vh = getValidatorHistory() || { epochs: [], epoch_anchors: {} };
    const act = vRec.active;
    const hist = vRec.hist || {};
    const isCapped = act && Number(act.voting_power_share_pct || 0) >= 9.99;
    const url = 'https://iotascan.com/mainnet/validator/' + vRec.address;

    const epochs = vh.epochs || [];
    const series = hist.series || [];
    const anchors = vh.epoch_anchors || { d30: 554, d90: 494, d180: 404 };
    const vWin = STATE.valHistWindow;
    const minEpoch = vWin === '30d' ? (anchors.d30 || 554)
      : vWin === '90d' ? (anchors.d90 || 494)
        : vWin === '180d' ? (anchors.d180 || 404) : 1;

    const pts = [];
    for (let i = 0; i < Math.min(epochs.length, series.length); i++) {
      const ep = epochs[i];
      const val = series[i];
      if (ep.e < minEpoch) continue;
      if (val == null) continue;
      pts.push({
        e: ep.e,
        d: ep.d,
        stake_iota: Number(val),
        act_iota: Number(ep.act_iota || 0)
      });
    }

    const firstE = pts.length ? pts[0].e : 1;
    const lastE = pts.length ? pts[pts.length - 1].e : (vh.latest_epoch || 595);

    function deltaCard(lbl, val, pct) {
      if (val == null) {
        return (
          '<div class="win-kpi">' +
            '<div class="win-kpi-label">' + escHtml(lbl) + '</div>' +
            '<div class="win-kpi-val c-muted">—</div>' +
            '<div class="win-kpi-sub">N/A</div>' +
          '</div>'
        );
      }
      const n = Number(val);
      const cls = n > 0 ? 'c-emerald' : n < 0 ? 'c-red' : 'c-muted';
      return (
        '<div class="win-kpi">' +
          '<div class="win-kpi-label">' + escHtml(lbl) + '</div>' +
          '<div class="win-kpi-val ' + cls + '" style="font-size:19px;">' + escHtml(fmtCompactIota(n, true)) + '</div>' +
          '<div class="win-kpi-sub">' + escHtml(fmtSignedIota(n, 0)) + (pct != null ? ' (' + (pct >= 0 ? '+' : '') + fmtDec(pct, 2) + '%)' : '') + '</div>' +
        '</div>'
      );
    }

    const stakeNow = act ? act.staked_iota : (pts.length ? pts[pts.length - 1].stake_iota : 0);
    const commNow = act ? act.commission_rate_pct : (hist.commission_pct != null ? hist.commission_pct : null);

    panel.innerHTML =
      '<div class="section-block" id="validator-dossier-view" data-validator-addr="' + escHtml(vRec.address) + '">' +
        '<div class="dossier-topbar">' +
          '<button type="button" class="back-btn" id="btn-back-monetary">' + escHtml(t('monetary.valDossier.backBtn')) + '</button>' +
          '<div class="dossier-breadcrumb">' + escHtml(t('monetary.valDossier.kicker')) + ' · E' + firstE + '–E' + lastE + '</div>' +
        '</div>' +

        '<div class="dossier-hero">' +
          '<div class="sec-kicker">' + escHtml(t('monetary.valDossier.kicker')) + '</div>' +
          '<div class="dossier-title-row">' +
            '<h1 class="dossier-title">' + escHtml(vRec.name) + '</h1>' +
            (vRec.status === 'active'
              ? '<span class="tag-badge tag-verified">' + escHtml(t('monetary.valDossier.badgeActive')) + '</span>'
              : '<span class="tag-badge tag-pending">' + escHtml(t('monetary.valDossier.badgeInactive')) + '</span>') +
            (isCapped ? '<span class="tag-badge tag-cobalt">' + escHtml(t('monetary.valDossier.badgeCap')) + '</span>' : '') +
            '<a class="iotascan-pill" href="' + escHtml(url) + '" target="_blank" rel="noopener noreferrer">iotascan ↗</a>' +
          '</div>' +
          '<div class="mono c-sec" style="font-size:11.5px;word-break:break-all;">' + escHtml(vRec.address) + '</div>' +
        '</div>' +

        /* 4 Core Validator Cards */
        '<div class="scorecard-grid-4" style="margin-bottom:20px;">' +
          '<div class="score-card accent-cobalt">' +
            '<div class="score-kicker">' + escHtml(t('monetary.valDossier.kpiStake')) + '</div>' +
            '<div class="score-val" style="font-size:21px;">' + escHtml(fmtCompactIota(stakeNow, false)) + '</div>' +
            '<div class="score-sub">' + (act ? (fmtDec(act.stake_share_pct, 2) + '% of active stake · Rank #' + act.rank) : 'Historical / Inactive') + '</div>' +
          '</div>' +
          '<div class="score-card accent-teal">' +
            '<div class="score-kicker">' + escHtml(t('monetary.valDossier.kpiVp')) + '</div>' +
            '<div class="score-val c-cobalt" style="font-size:21px;">' + (act ? fmtDec(act.voting_power_share_pct, 2) + '%' : '0.00%') + '</div>' +
            '<div class="score-sub">' + (isCapped ? 'Capped at 10.00% BFT limit' : (act ? fmtInt(act.voting_power) + ' voting power units' : '—')) + '</div>' +
          '</div>' +
          '<div class="score-card accent-emerald">' +
            '<div class="score-kicker">' + escHtml(t('monetary.valDossier.kpiApy')) + '</div>' +
            '<div class="score-val c-emerald" style="font-size:21px;">' + (act ? fmtDec(act.apy_pct, 2) + '%' : '—') + '</div>' +
            '<div class="score-sub">Nominal delegator APY</div>' +
          '</div>' +
          '<div class="score-card">' +
            '<div class="score-kicker">' + escHtml(t('monetary.valDossier.kpiComm')) + '</div>' +
            '<div class="score-val" style="font-size:21px;">' + (commNow != null ? fmtDec(commNow, 2) + '%' : '—') + '</div>' +
            '<div class="score-sub">Validator fee on epoch rewards</div>' +
          '</div>' +
        '</div>' +

        /* 4 Horizon Stake Delta Cards (7D | 30D | 90D | 180D) */
        '<div class="win-kpi-grid-4" id="validator-delta-grid">' +
          deltaCard(t('monetary.valDossier.d7'), hist.delta_7d_iota != null ? hist.delta_7d_iota : (act ? act.delta_7d_iota : null), null) +
          deltaCard(t('monetary.valDossier.d30'), hist.delta_30d_iota != null ? hist.delta_30d_iota : (act ? act.delta_30d_iota : null), hist.delta_30d_pct) +
          deltaCard(t('monetary.valDossier.d90'), hist.delta_90d_iota != null ? hist.delta_90d_iota : (act ? act.delta_90d_iota : null), hist.delta_90d_pct) +
          deltaCard(t('monetary.valDossier.d180'), hist.delta_180d_iota, null) +
        '</div>' +

        /* Historical Staking Balance Chart */
        '<div class="section-block compact-gap">' +
          '<div class="sec-head">' +
            '<div>' +
              '<div class="sec-kicker">' + escHtml(t('monetary.valDossier.chartKicker')) + '</div>' +
              '<h2 class="sec-title">' + escHtml(t('monetary.valDossier.chartTitle', { win: winDisplayLabel(vWin), first: firstE, last: lastE })) + '</h2>' +
            '</div>' +
            '<div class="sec-right">' +
              '<div class="seg-toggle" role="group" aria-label="Validator history timeframe" id="val-hist-win-toggle">' +
                '<button type="button" class="seg-btn ' + (vWin === '30d' ? 'active' : '') + '" data-val-hist-win="30d">' + escHtml(fmtWinBadgeLocalized('30d')) + '</button>' +
                '<button type="button" class="seg-btn ' + (vWin === '90d' ? 'active' : '') + '" data-val-hist-win="90d">' + escHtml(fmtWinBadgeLocalized('90d')) + '</button>' +
                '<button type="button" class="seg-btn ' + (vWin === '180d' ? 'active' : '') + '" data-val-hist-win="180d">' + escHtml(fmtWinBadgeLocalized('180d')) + '</button>' +
                '<button type="button" class="seg-btn ' + (vWin === 'all' ? 'active' : '') + '" data-val-hist-win="all">' + escHtml(fmtWinBadgeLocalized('all')) + '</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="chart-card">' +
            '<div class="tier2-top">' +
              '<div class="mono" style="font-size:11px;letter-spacing:0.05em;color:#737373;">E' + firstE + ' (' + escHtml(pts.length ? pts[0].d : '—') + ') → E' + lastE + ' (' + escHtml(pts.length ? pts[pts.length - 1].d : '—') + ') · ' + pts.length + ' SAMPLED EPOCHS</div>' +
            '</div>' +
            window.IOTA_CHARTS.renderValidatorHistoryChart(pts, { lang: STATE.lang }) +
            '<div class="chart-footnote"><span>' + escHtml(t('monetary.valDossier.chartNote', { last: vh.latest_epoch || lastE })) + '</span></div>' +
          '</div>' +
        '</div>' +
      '</div>';
    ensureMobileReadoutBars(panel);
  }

  function renderMonetary() {
    const panel = document.getElementById('panel-monetary');

    if (STATE.selectedValidatorAddr) {
      const vRec = findValidatorRecord(STATE.selectedValidatorAddr);
      if (vRec) {
        renderValidatorDossier(vRec);
        return;
      }
      STATE.selectedValidatorAddr = null;
    }

    const nm = STATE.data.network_and_monetary;
    const def = nm.deflation_reality_check;
    const sf = nm.storage_fund;
    const sd = STATE.data.staking_and_decentralization;
    const vh = getValidatorHistory() || { top_rising_30d: [], top_falling_30d: [], top_rising_90d: [], top_falling_90d: [] };
    const trailing7 = nm.completed_epochs_7d || [];
    const tFirstE = trailing7.length ? trailing7[0].epoch_id : 589;
    const tLastE = trailing7.length ? trailing7[trailing7.length - 1].epoch_id : 595;

    const simpleRealYield = def.nominal_staking_apy_pct - def.net_annualized_inflation_pct;
    const yieldLabels = STATE.lang === 'de'
      ? {
          nonStaker: 'OHNE STAKING (0,00% NOMINAL − JÄHRL. NETTO-INFLATION)',
          nonStakerNote: 'Reale Kaufkraft-Verwässerung / Jahr',
          staker: 'AKTIVER STAKER (Ø VALIDATOR · NOMINAL-APY ABZÜGL. INFLATION)',
          inflShort: 'INFL.-ABZUG',
          realShort: 'NETTO-REALRENDITE'
        }
      : {
          nonStaker: 'NON-STAKER (0.00% NOMINAL − ANNUAL NET INFLATION)',
          nonStakerNote: 'Real purchasing-power dilution / yr',
          staker: 'ACTIVE STAKER (AVG VALIDATOR · NOMINAL APY MINUS INFLATION)',
          inflShort: 'INFL. DRAG',
          realShort: 'NET REAL YIELD'
        };

    // [ 02 ] Burn History & Burn Source Filter
    const allEpochs = getCompleteEpochHistory();
    const mWin = STATE.monetaryWindow;
    const sliceMap = { '7d': 7, '30d': 30, '90d': 90, '180d': 180 };
    const winEpochs = mWin === 'all' ? allEpochs : allEpochs.slice(-(sliceMap[mWin] || 90));
    const winStats = (nm.deflation_windows && nm.deflation_windows[mWin]) || nm.deflation_windows['90d'];

    const isBurnFiltered = STATE.burnSource !== 'all';
    const filteredBurn = isBurnFiltered ? buildFilteredBurnData(STATE.burnSource, mWin) : null;
    const ratioDec = winStats.burn_to_issuance_pct < 0.05 ? 3 : 2;

    // Single-project dropdown options (all entities with gas burn > 0)
    const projectDropdownItems = findAllEntitiesFlat()
      .filter(function (e) { return Number(e.gas_burned_all_iota || 0) > 0; })
      .sort(function (a, b) { return Number(b.gas_burned_all_iota || 0) - Number(a.gas_burned_all_iota || 0); });
    const selectedProjectVal = STATE.burnSource.indexOf('project:') === 0 ? STATE.burnSource : '';

    // [ 02B ] Mainnet Fee & Gas Burn Leaderboard
    const fa = STATE.data.sentio_historical.fee_attribution || { mainnet_gas_burned_iota: {}, by_project: [], by_package: [] };
    const lbWin = STATE.feeLbWindow;
    const lbWinLbl = winDisplayLabel(lbWin);
    const lbMode = STATE.feeLbMode;
    const lbMainnetTotal = Number((fa.mainnet_gas_burned_iota && fa.mainnet_gas_burned_iota[lbWin]) || 0);
    const gasField = 'gas_' + lbWin + '_iota';
    const txField = 'tx_' + lbWin;
    const pctField = 'pct_' + lbWin;

    const lbRaw = (lbMode === 'package' ? (fa.by_package || []) : (fa.by_project || [])).slice().sort(function (a, b) {
      return Number(b[gasField] || 0) - Number(a[gasField] || 0);
    });
    const lbNonZero = lbRaw.filter(function (r) { return Number(r[gasField] || 0) > 0 || Number(r[txField] || 0) > 0; });
    const lbVisible = STATE.feeLbShowAll ? lbNonZero : lbNonZero.slice(0, 15);

    function groupLabelBadge(grp) {
      if (grp === 'hft_fee_paying') return '<span class="tag-badge tag-hft">HFT / ORACLE</span>';
      if (grp === 'real_world_project') return '<span class="tag-badge tag-verified">REAL WORLD</span>';
      if (grp === 'iota_framework') return '<span class="tag-badge tag-cobalt">FRAMEWORK</span>';
      return '<span class="tag-badge tag-shared">DEFI / BRIDGE</span>';
    }

    // [ 03 ] Storage Fund history
    const allSf = getCompleteStorageFundHistory();
    const sfWin = STATE.storageWindow;
    const sfSliceMap = { '30d': 30, '90d': 90, '180d': 180 };
    const sfRows = sfWin === 'all' ? allSf : allSf.slice(-(sfSliceMap[sfWin] || 180));
    const sfFirst = sfRows.length ? sfRows[0] : { d: '—', balance_iota: 0, epoch: 0 };
    const sfLast = sfRows.length ? sfRows[sfRows.length - 1] : { d: '—', balance_iota: sf.total_locked_iota, epoch: sf.latest_completed_epoch_id };
    const sfNetGrowth = Number(sfLast.balance_iota || 0) - Number(sfFirst.balance_iota || 0);

    // [ 05 ] All 60 Validators + Rising/Falling Movers
    const allVals = getStakingValidators();
    const vq = (STATE.valFilter || '').trim().toLowerCase();
    const filteredVals = allVals.filter(function (v) {
      if (!vq) return true;
      return (v.name || '').toLowerCase().indexOf(vq) !== -1 || (v.address || '').toLowerCase().indexOf(vq) !== -1;
    });
    const sortedVals = filteredVals.slice().sort(function (a, b) {
      const col = STATE.valSortCol;
      const dir = STATE.valSortDir === 'asc' ? 1 : -1;
      if (col === 'name') {
        return a.name.localeCompare(b.name) * dir;
      }
      const av = a[col] == null ? -1e18 : Number(a[col]);
      const bv = b[col] == null ? -1e18 : Number(b[col]);
      return (av - bv) * dir;
    });

    function sortInd(col) {
      if (STATE.valSortCol !== col) return '';
      return '<span class="sort-ind">' + (STATE.valSortDir === 'asc' ? '▲' : '▼') + '</span>';
    }

    function fmtValDelta(val) {
      if (val == null) return '<span class="c-muted">—</span>';
      const n = Number(val);
      if (Math.abs(n) < 1) return '<span class="c-muted">0</span>';
      const cls = n > 0 ? 'c-emerald' : 'c-red';
      return '<span class="' + cls + '">' + escHtml(fmtCompactNum(n, true)) + '</span>';
    }

    const mvWin = STATE.valMoversWindow;
    const risingList = mvWin === '90d' ? (vh.top_rising_90d || []) : (vh.top_rising_30d || []);
    const fallingList = mvWin === '90d' ? (vh.top_falling_90d || []) : (vh.top_falling_30d || []);

    const topVal = allVals[0] || { name: 'Kiln', stake_share_pct: 11.33, voting_power_share_pct: 10.0 };
    const nakTip = getNakamotoTooltipData();

    // Build Burn KPI grid & chart HTML based on All Mainnet vs Filtered
    let burnKpisHtml = '';
    let burnChartHtml = '';
    const isSingleProjectBurn = STATE.burnSource.indexOf('project:') === 0;
    if (isBurnFiltered && filteredBurn) {
      const shareStr = filteredBurn.shareOfMainnetPct > 0 && filteredBurn.shareOfMainnetPct < 0.01
        ? '<0.01%'
        : fmtDec(filteredBurn.shareOfMainnetPct, filteredBurn.shareOfMainnetPct >= 1 ? 2 : 3) + '%';
      const useFilteredStack = Boolean(STATE.burnStacked && Array.isArray(filteredBurn.stackSeries) && filteredBurn.stackSeries.length);
      const filteredLegendHtml = useFilteredStack
        ? filteredBurn.stackSeries.map(function (s) {
            return '<span class="leg-item"><span class="ml-swatch" style="background:' + escHtml(s.color) + ';"></span>' + escHtml(s.label) + '</span>';
          }).join('')
        : '<span class="leg-item"><span class="ml-swatch" style="background:' + filteredBurn.color + ';"></span>' + escHtml(t('monetary.legendDailyBurn')) + '</span>';

      burnKpisHtml =
        '<div class="win-kpi">' +
          '<div class="win-kpi-label">' + escHtml(t('monetary.kpiWinBurn')) + '</div>' +
          '<div class="win-kpi-val c-ochre">🔥 ' + escHtml(fmtBurnIota(filteredBurn.totalBurn)) + '</div>' +
          '<div class="win-kpi-sub">' + escHtml(filteredBurn.label) + ' · ' + escHtml(filteredBurn.dateStart) + ' → ' + escHtml(filteredBurn.dateEnd) + '</div>' +
        '</div>' +
        '<div class="win-kpi">' +
          '<div class="win-kpi-label">' + escHtml(t('monetary.kpiAvgBurn')) + '</div>' +
          '<div class="win-kpi-val">' + escHtml(fmtBurnIota(filteredBurn.avgBurn)) + '</div>' +
          '<div class="win-kpi-sub">' + filteredBurn.rows.length + ' complete UTC days</div>' +
        '</div>' +
        '<div class="win-kpi">' +
          '<div class="win-kpi-label">' + escHtml(t('monetary.kpiShareMainnet')) + '</div>' +
          '<div class="win-kpi-val c-cobalt">' + shareStr + '</div>' +
          '<div class="win-kpi-sub">' + escHtml(t('monetary.burnFilteredShare', { pct: shareStr.replace('%', '') })) + '</div>' +
        '</div>' +
        '<div class="win-kpi">' +
          '<div class="win-kpi-label">' + escHtml(t('monetary.kpiRealYield')) + '</div>' +
          '<div class="win-kpi-val c-emerald">+' + fmtDec(winStats.real_staking_yield_pct, 2) + '%</div>' +
          '<div class="win-kpi-sub">' + escHtml(t('monetary.kpiRealYieldSub', { nom: fmtDec(winStats.nominal_staking_apy_pct, 2), infl: fmtDec(winStats.net_annualized_inflation_pct, 2) })) + '</div>' +
        '</div>';

      burnChartHtml =
        '<div class="tier2-top">' +
          '<div class="mono" style="font-size:11px;letter-spacing:0.05em;color:#737373;">' + escHtml(t('monetary.chartTitleFiltered', { source: filteredBurn.label.toUpperCase() })) + '</div>' +
          '<div class="chart-legend">' +
            filteredLegendHtml +
            '<span class="leg-item"><span class="leg-line" style="color:' + (useFilteredStack ? '#000000' : '#1E40AF') + ';"></span>' + escHtml(t('monetary.legendCumBurn')) + '</span>' +
          '</div>' +
        '</div>' +
        window.IOTA_CHARTS.renderEpochBurnChart(filteredBurn.rows, {
          filtered: true,
          barColor: filteredBurn.color,
          sourceLabel: filteredBurn.label,
          stacked: useFilteredStack,
          stackSeries: useFilteredStack ? filteredBurn.stackSeries : null,
          lang: STATE.lang
        }) +
        (filteredBurn.note ? '<div class="chart-footnote"><span>' + escHtml(filteredBurn.note) + '</span></div>' : '');
    } else {
      const allStackSeries = STATE.burnStacked ? buildAllMainnetStackSeries(winEpochs) : null;
      const allLegendHtml = allStackSeries
        ? allStackSeries.map(function (s) {
            return '<span class="leg-item"><span class="ml-swatch" style="background:' + escHtml(s.color) + ';"></span>' + escHtml(s.label) + '</span>';
          }).join('')
        : '<span class="leg-item"><span class="ml-swatch" style="background:#B45309;"></span>' + escHtml(t('monetary.legendDailyBurn')) + '</span>';

      burnKpisHtml =
        '<div class="win-kpi">' +
          '<div class="win-kpi-label">' + escHtml(t('monetary.kpiWinBurn')) + '</div>' +
          '<div class="win-kpi-val c-ochre">' + escHtml(fmtIota(winStats.total_burn_iota, 0)) + '</div>' +
          '<div class="win-kpi-sub">' + escHtml(t('monetary.kpiWinBurnSub', { start: winStats.date_range_utc[0], end: winStats.date_range_utc[1] })) + '</div>' +
        '</div>' +
        '<div class="win-kpi">' +
          '<div class="win-kpi-label">' + escHtml(t('monetary.kpiAvgBurn')) + '</div>' +
          '<div class="win-kpi-val">' + escHtml(fmtIota(winStats.avg_epoch_burn_iota, 0)) + '</div>' +
          '<div class="win-kpi-sub">' + escHtml(t('monetary.kpiAvgBurnSub', { iss: fmtIota(winStats.avg_epoch_rewards_iota, 0) })) + '</div>' +
        '</div>' +
        '<div class="win-kpi">' +
          '<div class="win-kpi-label">' + escHtml(t('monetary.kpiBurnRatio')) + '</div>' +
          '<div class="win-kpi-val c-cobalt">' + fmtDec(winStats.burn_to_issuance_pct, ratioDec) + '%</div>' +
          '<div class="win-kpi-sub">' + escHtml(t('monetary.kpiBurnRatioSub', { mult: fmtDec(winStats.burn_multiplier_needed_for_deflation, 1) })) + '</div>' +
        '</div>' +
        '<div class="win-kpi">' +
          '<div class="win-kpi-label">' + escHtml(t('monetary.kpiRealYield')) + '</div>' +
          '<div class="win-kpi-val c-emerald">+' + fmtDec(winStats.real_staking_yield_pct, 2) + '%</div>' +
          '<div class="win-kpi-sub">' + escHtml(t('monetary.kpiRealYieldSub', { nom: fmtDec(winStats.nominal_staking_apy_pct, 2), infl: fmtDec(winStats.net_annualized_inflation_pct, 2) })) + '</div>' +
        '</div>';

      burnChartHtml =
        '<div class="tier2-top">' +
          '<div class="mono" style="font-size:11px;letter-spacing:0.05em;color:#737373;">' + escHtml(t('monetary.chartTitle')) + '</div>' +
          '<div class="chart-legend">' +
            allLegendHtml +
            '<span class="leg-item"><span class="leg-line" style="color:' + (allStackSeries ? '#000000' : '#1E40AF') + ';"></span>' + escHtml(t('monetary.legendCumBurn')) + '</span>' +
          '</div>' +
        '</div>' +
        window.IOTA_CHARTS.renderEpochBurnChart(winEpochs, {
          lang: STATE.lang,
          stacked: Boolean(STATE.burnStacked),
          stackSeries: allStackSeries
        });
    }

    const monTotalStake = allVals.reduce(function (a, v) { return a + Number(v.staked_iota || 0); }, 0);
    const monWComm = monTotalStake > 0
      ? allVals.reduce(function (a, v) { return a + Number(v.staked_iota || 0) * Number(v.commission_rate_pct || 0); }, 0) / monTotalStake
      : 6.29;
    const monGrossApy = Number(def.nominal_staking_apy_pct || 11.53) / Math.max(0.01, (1 - monWComm / 100));

    const vdh = STATE.data.validator_decentralization_history || null;
    const vdhLive = (vdh && vdh.live_epoch_summary) || {};
    const nakHistHtml = (vdh && window.IOTA_CHARTS && typeof window.IOTA_CHARTS.renderNakamotoTrendChart === 'function')
      ? '<div class="nakamoto-card" id="monetary-nakamoto-wrap">' +
          '<div class="nakamoto-summary-strip">' +
            '<div>' +
              '<div class="sec-kicker" style="margin-bottom:2px;">' + escHtml(t('monetary.nakHistKicker', { first: vdh.first_epoch || 1, last: vdh.latest_completed_epoch || 595, n: vdh.epochs_count || 113, live: vdh.live_epoch || 596 })) + '</div>' +
              '<div style="font-size:15px;font-weight:500;color:#000000;">' + escHtml(t('monetary.nakHistTitle')) + '</div>' +
            '</div>' +
            '<span class="tag-badge tag-cobalt">' + escHtml(t('monetary.nakHistBadgeLive', {
              live: vdh.live_epoch || 596,
              nStake: vdhLive.nakamoto_stake || sd.nakamoto_stake,
              nVp: vdhLive.nakamoto_vp || sd.nakamoto_voting_power,
              top5: fmtDec(vdhLive.top5_stake_share_pct || 32.69, 2)
            })) + '</span>' +
          '</div>' +
          window.IOTA_CHARTS.renderNakamotoTrendChart(vdh, { lang: STATE.lang }) +
          '<div class="chart-footnote"><span>' + escHtml(t('monetary.nakHistShiftNote', {
            topName: vdhLive.top_validator_name || topVal.name,
            topStake: fmtDec(vdhLive.top_validator_stake_share_pct || topVal.stake_share_pct, 2),
            topVp: fmtDec(vdhLive.top_validator_vp_share_pct || topVal.voting_power_share_pct, 2)
          })) + '</span></div>' +
        '</div>'
      : '';

    const monOpenerHtml = renderSplitOpener({
      id: 'mon-split-opener',
      kicker: t('monetary.yKicker'),
      title: t('monetary.yTitle'),
      intro: t('w7.opMonIntro'),
      facts: [
        { label: t('w7.ed2M1Lbl'), val: '+' + fmtDec(def.real_staking_yield_pct, 2) + '%', sub: t('parity.opMonNomInfl', { nom: fmtDec(def.nominal_staking_apy_pct, 2), infl: fmtDec(def.net_annualized_inflation_pct, 2) }), cls: 'c-emerald' },
        { label: t('w7.ed2M2Lbl'), val: fmtDec(nm.supply.staking_ratio_of_total_pct, 1) + '%', sub: t('parity.opMonValNak', { n: fmtInt(sd.active_validator_count), nak: fmtInt(sd.nakamoto_voting_power) }), cls: 'c-cobalt' },
        { label: t('w7.ed2M3Lbl'), val: fmtInt(Math.round(def.avg_epoch_burn_iota)) + ' IOTA', sub: t('parity.opMonPctIssuance', { pct: fmtDec(def.burn_to_issuance_pct, 2) }), cls: 'c-ochre' }
      ],
      chartKind: 'monetary',
      htrId: 'mon-main',
      htrTake: t('w7.htr.monTake'),
      htrBody: t('w7.htr.monBody')
    });

    const isMobVal = window.innerWidth <= 640;
    const visibleVals = (vq || STATE.valShowAll || isMobVal) ? sortedVals : sortedVals.slice(0, 10);

    panel.innerHTML =
      /* SECTION 01 (#section-yield): SPLIT OPENER + REAL STAKING YIELD & CALCULATOR */
      '<div class="section-block" id="section-yield">' +
        monOpenerHtml +
        renderMobJumpRail([
          { label: t('mobile.jumpOverview'), target: '#section-yield' },
          { label: t('mobile.jumpChart'), target: '#section-burn' },
          { label: t('mobile.jumpLedger'), target: '#section-fee-leaderboard' },
          { label: t('rail.validators'), target: '#section-staking' }
        ]) +

        '<div class="yield-explainer-frame">' +
          '<div class="yield-explain-grid">' +
            '<div>' +
              window.IOTA_CHARTS.renderRealYieldExplainerChart({
                nominalApy: def.nominal_staking_apy_pct,
                inflationPct: def.net_annualized_inflation_pct,
                realYieldPct: def.real_staking_yield_pct,
                labels: yieldLabels
              }) +
            '</div>' +
            '<div class="yield-prose-box">' +
              '<p class="yield-prose-body">' + escHtml(t('monetary.yExplainBody', {
                infl: fmtDec(def.net_annualized_inflation_pct, 2),
                nom: fmtDec(def.nominal_staking_apy_pct, 2),
                fisher: fmtDec(def.real_staking_yield_pct, 2),
                simple: fmtDec(simpleRealYield, 2)
              })) + '</p>' +
              '<div class="yield-formula-pill">' + escHtml(t('monetary.yFormulaLabel', {
                nom: fmtDec(def.nominal_staking_apy_pct, 2),
                infl: fmtDec(def.net_annualized_inflation_pct, 2),
                fisher: fmtDec(def.real_staking_yield_pct, 2)
              })) + '</div>' +
              '<div class="yield-mini-cards">' +
                '<div class="yield-mini-card is-red">' +
                  '<div class="yield-mini-lbl">' + escHtml(t('monetary.yCardNonStaker')) + '</div>' +
                  '<div class="yield-mini-val c-red">-' + fmtDec(def.net_annualized_inflation_pct, 2) + '%</div>' +
                '</div>' +
                '<div class="yield-mini-card is-cobalt">' +
                  '<div class="yield-mini-lbl">' + escHtml(t('monetary.yCardNominal')) + '</div>' +
                  '<div class="yield-mini-val c-cobalt">+' + fmtDec(def.nominal_staking_apy_pct, 2) + '%</div>' +
                '</div>' +
                '<div class="yield-mini-card is-emerald">' +
                  '<div class="yield-mini-lbl">' + escHtml(t('monetary.yCardReal')) + '</div>' +
                  '<div class="yield-mini-val c-emerald">+' + fmtDec(def.real_staking_yield_pct, 2) + '%</div>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        /* [ 01B ] INTERACTIVE PERSONAL IOTA STAKING YIELD CALCULATOR */
        '<div class="staking-calc-box" id="monetary-staking-calc">' +
          '<div class="staking-calc-head">' +
            '<div>' +
              '<div class="sec-kicker" style="margin-bottom:2px;">' + escHtml(t('monetary.calcKicker')) + '</div>' +
              '<h3 class="staking-calc-title">' + escHtml(t('monetary.calcTitle')) + '</h3>' +
            '</div>' +
            '<span class="mono c-muted" style="font-size:11px;">' + escHtml(t('monetary.calcCommNote', { avg: fmtDec(monWComm, 2), gross: fmtDec(monGrossApy, 2) })) + '</span>' +
          '</div>' +
          '<div class="staking-calc-grid">' +
            '<div class="staking-calc-inputs">' +
              '<div>' +
                '<div class="sim-group-head">' +
                  '<label class="sim-label" for="calc-stake-input">' + escHtml(t('monetary.calcStakeLabel')) + '</label>' +
                '</div>' +
                '<div class="calc-input-wrap">' +
                  '<input type="number" class="calc-num-input" id="calc-stake-input" min="0" step="1000" value="' + Number(STATE.calcStakeIota || 50000) + '" aria-label="Staked IOTA amount" />' +
                  '<span class="calc-num-unit">IOTA</span>' +
                '</div>' +
                '<div class="preset-row" style="margin-top:8px;">' +
                  '<button type="button" class="preset-btn" data-calc-stake="10000">10K IOTA</button>' +
                  '<button type="button" class="preset-btn" data-calc-stake="50000">50K IOTA</button>' +
                  '<button type="button" class="preset-btn" data-calc-stake="250000">250K IOTA</button>' +
                  '<button type="button" class="preset-btn" data-calc-stake="1000000">1M IOTA</button>' +
                '</div>' +
              '</div>' +
              '<div>' +
                '<div class="sim-group-head">' +
                  '<label class="sim-label" for="calc-comm-slider">' + escHtml(t('monetary.calcCommLabel')) + '</label>' +
                  '<span class="sim-readout" id="calc-comm-readout">' + fmtDec(STATE.calcCommPct, 1) + '%</span>' +
                '</div>' +
                '<input type="range" class="swiss-range" id="calc-comm-slider" min="0" max="10" step="0.5" value="' + Number(STATE.calcCommPct) + '" />' +
                '<div class="preset-row" style="margin-top:6px;">' +
                  '<button type="button" class="preset-btn" data-calc-comm="0">0%</button>' +
                  '<button type="button" class="preset-btn" data-calc-comm="5">5%</button>' +
                  '<button type="button" class="preset-btn" data-calc-comm="10">10%</button>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="staking-calc-outputs">' +
              '<div class="staking-kpi-grid-4">' +
                '<div class="staking-kpi-card is-cobalt">' +
                  '<div class="sim-kpi-label">' + escHtml(t('monetary.calcOutNom')) + '</div>' +
                  '<div class="sim-kpi-val c-cobalt" id="calc-out-nom">—</div>' +
                  '<div class="sim-kpi-sub" id="calc-out-nom-sub">—</div>' +
                '</div>' +
                '<div class="staking-kpi-card is-red">' +
                  '<div class="sim-kpi-label">' + escHtml(t('monetary.calcOutDilute')) + '</div>' +
                  '<div class="sim-kpi-val c-red" id="calc-out-dilute">—</div>' +
                  '<div class="sim-kpi-sub" id="calc-out-dilute-sub">—</div>' +
                '</div>' +
                '<div class="staking-kpi-card is-emerald">' +
                  '<div class="sim-kpi-label">' + escHtml(t('monetary.calcOutReal')) + '</div>' +
                  '<div class="sim-kpi-val c-emerald" id="calc-out-real">—</div>' +
                  '<div class="sim-kpi-sub" id="calc-out-real-sub">—</div>' +
                '</div>' +
                '<div class="staking-kpi-card">' +
                  '<div class="sim-kpi-label">' + escHtml(t('monetary.calcOutGas')) + '</div>' +
                  '<div class="sim-kpi-val" id="calc-out-gas">—</div>' +
                  '<div class="sim-kpi-sub" id="calc-out-gas-sub">—</div>' +
                '</div>' +
              '</div>' +
              '<div class="staking-split-wrap">' +
                '<div class="staking-split-labels">' +
                  '<span id="calc-bar-lbl-left">—</span>' +
                  '<span id="calc-bar-lbl-right">—</span>' +
                '</div>' +
                '<div class="staking-split-bar" role="img" aria-label="Nominal reward split between inflation offset and net real gain">' +
                  '<div class="staking-split-infl" id="calc-bar-infl" style="width:48%;"></div>' +
                  '<div class="staking-split-real" id="calc-bar-real" style="width:52%;"></div>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +

      /* SECTION 02 (#section-burn): EPOCH BURN VS ISSUANCE + SECTOR/PROJECT FILTER */
      '<div class="section-block" id="section-burn">' +
        '<div class="sec-head">' +
          '<div>' +
            '<div class="sec-kicker">' + escHtml(t('monetary.s1Kicker')) + '</div>' +
            '<h2 class="sec-title">' + escHtml(t('monetary.s1Title')) + '</h2>' +
          '</div>' +
          '<div class="sec-right">' +
            '<span>' + escHtml(t('monetary.s1Right', { epCount: winStats.window_epochs, first: winStats.epoch_range[0], last: winStats.epoch_range[1] })) + '</span>' +
            '<div class="seg-toggle" role="group" aria-label="Monetary epoch window" id="monetary-win-toggle">' +
              '<button type="button" class="seg-btn ' + (mWin === '7d' ? 'active' : '') + '" data-mon-win="7d">' + escHtml(fmtWinBadgeLocalized('7d')) + '</button>' +
              '<button type="button" class="seg-btn ' + (mWin === '30d' ? 'active' : '') + '" data-mon-win="30d">' + escHtml(fmtWinBadgeLocalized('30d')) + '</button>' +
              '<button type="button" class="seg-btn ' + (mWin === '90d' ? 'active' : '') + '" data-mon-win="90d">' + escHtml(fmtWinBadgeLocalized('90d')) + '</button>' +
              '<button type="button" class="seg-btn ' + (mWin === '180d' ? 'active' : '') + '" data-mon-win="180d">' + escHtml(fmtWinBadgeLocalized('180d')) + '</button>' +
              '<button type="button" class="seg-btn ' + (mWin === 'all' ? 'active' : '') + '" data-mon-win="all">' + escHtml(fmtWinBadgeLocalized('all')) + '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +

        /* Burn Source Filter Bar */
        '<div class="burn-filter-bar" id="burn-source-bar">' +
          '<div class="burn-filter-left">' +
            '<span class="burn-filter-lbl">' + escHtml(t('monetary.burnFilterLabel')) + '</span>' +
            '<div class="seg-toggle" role="group" aria-label="Burn source sector" id="burn-sector-toggle">' +
              '<button type="button" class="seg-btn ' + (STATE.burnSource === 'all' ? 'active' : '') + '" data-burn-src="all">' + escHtml(t('monetary.burnAll')) + '</button>' +
              '<button type="button" class="seg-btn ' + (STATE.burnSource === 'hft' ? 'active' : '') + '" data-burn-src="hft">' + escHtml(t('monetary.burnHft')) + '</button>' +
              '<button type="button" class="seg-btn ' + (STATE.burnSource === 'rwp' ? 'active' : '') + '" data-burn-src="rwp">' + escHtml(t('monetary.burnRwp')) + '</button>' +
              '<button type="button" class="seg-btn ' + (STATE.burnSource === 'fw' ? 'active' : '') + '" data-burn-src="fw">' + escHtml(t('monetary.burnFw')) + '</button>' +
              '<button type="button" class="seg-btn ' + (STATE.burnSource === 'defi' ? 'active' : '') + '" data-burn-src="defi">' + escHtml(t('monetary.burnDefi')) + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="controls-row">' +
            (!isSingleProjectBurn
              ? '<div class="seg-toggle seg-toggle-sm" role="group" aria-label="Burn stacking mode" id="burn-stack-toggle">' +
                  '<button type="button" class="seg-btn ' + (STATE.burnStacked ? 'active' : '') + '" data-burn-stacked="1">' + escHtml(t('wave4Addons.burnModeStacked')) + '</button>' +
                  '<button type="button" class="seg-btn ' + (!STATE.burnStacked ? 'active' : '') + '" data-burn-stacked="0">' + escHtml(t('wave4Addons.burnModeTotal')) + '</button>' +
                '</div>'
              : '') +
            '<select class="swiss-select" id="burn-project-select" aria-label="Filter burn by single project">' +
              '<option value="">' + escHtml(t('monetary.burnProjectPlaceholder')) + '</option>' +
              projectDropdownItems.map(function (ent) {
                const val = 'project:' + ent.id;
                return '<option value="' + escHtml(val) + '"' + (selectedProjectVal === val ? ' selected' : '') + '>' + escHtml(ent.name) + ' (' + escHtml(fmtBurnIota(ent.gas_burned_all_iota)) + ')</option>';
              }).join('') +
            '</select>' +
          '</div>' +
        '</div>' +

        (STATE.burnSource === 'fw'
          ? '<div class="burn-fw-subbar" id="burn-fw-subbar">' +
              '<div class="seg-toggle seg-toggle-sm" role="group" aria-label="IOTA Frameworks burn scope" id="burn-fw-mode-toggle">' +
                '<button type="button" class="seg-btn ' + (STATE.burnFwMode !== 'full' ? 'active' : '') + '" data-burn-fw-mode="residual">' + escHtml(t('wave4Addons.burnFwModeResidual')) + '</button>' +
                '<button type="button" class="seg-btn ' + (STATE.burnFwMode === 'full' ? 'active' : '') + '" data-burn-fw-mode="full">' + escHtml(t('wave4Addons.burnFwModeFull')) + '</button>' +
              '</div>' +
              '<span class="burn-fw-note">' + escHtml(t('wave4Addons.burnFwExplainer')) + '</span>' +
            '</div>'
          : '') +

        '<div class="win-kpi-grid-4" id="monetary-win-kpis">' + burnKpisHtml + '</div>' +

        '<div class="chart-card" id="monetary-burn-chart-card">' + burnChartHtml + '</div>' +

        renderProgDrawer({
          id: 'mon-trailing7',
          wrapperId: 'drawer-mon-trailing7',
          kicker: t('w7.monTrailingKicker'),
          title: t('w7.monTrailingTitle', { first: tFirstE, last: tLastE }),
          meta: t('w7.monTrailingMeta'),
          bodyHtml:
            '<div class="table-wrap">' +
              '<table class="swiss-table">' +
                '<thead><tr>' +
                  '<th>' + escHtml(t('monetary.colEpoch')) + '</th>' +
                  '<th>' + escHtml(t('monetary.colDate')) + '</th>' +
                  '<th class="num-col">' + escHtml(t('monetary.colTx')) + '</th>' +
                  '<th class="num-col">' + escHtml(t('monetary.colIss')) + '</th>' +
                  '<th class="num-col">' + escHtml(t('monetary.colBurn')) + '</th>' +
                  '<th class="num-col">' + escHtml(t('monetary.colNet')) + '</th>' +
                  '<th class="num-col">' + escHtml(t('monetary.colRatio')) + '</th>' +
                  '<th class="num-col">' + escHtml(t('monetary.colStorage')) + '</th>' +
                '</tr></thead>' +
                '<tbody>' +
                  trailing7.slice().reverse().map(function (e) {
                    return (
                      '<tr>' +
                        '<td class="mono" style="font-weight:500;">E' + e.epoch_id + '</td>' +
                        '<td class="mono c-sec">' + escHtml(fmtDateWd(e.end_timestamp_utc)) + '</td>' +
                        '<td class="num-col mono">' + fmtInt(e.total_transactions) + '</td>' +
                        '<td class="num-col mono">+' + escHtml(fmtIota(e.rewards_iota, 0)) + '</td>' +
                        '<td class="num-col mono c-ochre">-' + escHtml(fmtIota(e.burn_iota, 1)) + '</td>' +
                        '<td class="num-col mono">+' + escHtml(fmtIota(e.net_issuance_iota, 0)) + '</td>' +
                        '<td class="num-col mono c-cobalt">' + fmtDec(e.burn_to_issuance_pct, 2) + '%</td>' +
                        '<td class="num-col mono c-teal">' + escHtml(fmtIota(e.storage_fund_iota, 0)) + '</td>' +
                      '</tr>'
                    );
                  }).join('') +
                '</tbody>' +
              '</table>' +
            '</div>'
        }) +
      '</div>' +

      /* SECTION 02B (#section-fee-leaderboard): MAINNET FEE & GAS BURN LEADERBOARD */
      '<div class="section-block" id="section-fee-leaderboard">' +
        '<div class="sec-head">' +
          '<div>' +
            '<div class="sec-kicker">' + escHtml(t('monetary.lbKicker')) + '</div>' +
            '<h2 class="sec-title">' + escHtml(t('monetary.lbTitle', { win: lbWinLbl })) + '</h2>' +
          '</div>' +
          '<div class="sec-right controls-row">' +
            '<div class="seg-toggle" role="group" aria-label="Fee leaderboard mode" id="fee-lb-mode-toggle">' +
              '<button type="button" class="seg-btn ' + (lbMode === 'project' ? 'active' : '') + '" data-fealb-mode="project">' + escHtml(t('monetary.lbModeProject')) + '</button>' +
              '<button type="button" class="seg-btn ' + (lbMode === 'package' ? 'active' : '') + '" data-fealb-mode="package">' + escHtml(t('monetary.lbModePackage')) + '</button>' +
            '</div>' +
            '<div class="seg-toggle" role="group" aria-label="Fee leaderboard window" id="fee-lb-win-toggle">' +
              '<button type="button" class="seg-btn ' + (lbWin === '30d' ? 'active' : '') + '" data-fealb-win="30d">' + escHtml(fmtWinBadgeLocalized('30d')) + '</button>' +
              '<button type="button" class="seg-btn ' + (lbWin === '90d' ? 'active' : '') + '" data-fealb-win="90d">' + escHtml(fmtWinBadgeLocalized('90d')) + '</button>' +
              '<button type="button" class="seg-btn ' + (lbWin === '180d' ? 'active' : '') + '" data-fealb-win="180d">' + escHtml(fmtWinBadgeLocalized('180d')) + '</button>' +
              '<button type="button" class="seg-btn ' + (lbWin === 'all' ? 'active' : '') + '" data-fealb-win="all">' + escHtml(fmtWinBadgeLocalized('all')) + '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="sub-table-bar" style="margin-top:0;">' +
          '<span>' + escHtml(t('monetary.lbMainnetMeta', { win: lbWinLbl, burn: fmtBurnIota(lbMainnetTotal) })) + '</span>' +
          '<span class="c-muted">' + lbNonZero.length + ' ACTIVE ' + (lbMode === 'package' ? 'PACKAGES' : 'PROJECTS') + '</span>' +
        '</div>' +

        '<div class="table-wrap">' +
          '<table class="swiss-table" id="fee-leaderboard-table">' +
            '<thead>' +
              '<tr>' +
                '<th>' + escHtml(t('monetary.lbColRank')) + '</th>' +
                '<th>' + escHtml(t('monetary.lbColName')) + '</th>' +
                '<th>' + escHtml(t('monetary.lbColSector')) + '</th>' +
                '<th class="num-col">' + escHtml(t('monetary.lbColTx', { win: lbWinLbl })) + '</th>' +
                '<th class="num-col">' + escHtml(t('monetary.lbColBurn')) + '</th>' +
                '<th class="num-col">' + escHtml(t('monetary.lbColShare')) + '</th>' +
              '</tr>' +
            '</thead>' +
            '<tbody>' +
              lbVisible.map(function (row, idx) {
                const gasVal = Number(row[gasField] || 0);
                const txVal = Number(row[txField] || 0);
                const pctVal = Number(row[pctField] || 0);
                const barW = Math.min(100, Math.max(pctVal > 0 ? 1.5 : 0, pctVal));
                const pctStr = pctVal > 0 && pctVal < 0.01 ? '&lt;0.01%' : fmtDec(pctVal, 2) + '%';

                if (lbMode === 'package') {
                  const isNative = row.package_id === '__native_core_0x1_0x2_0x3__';
                  const url = row.iotascan_url || (!isNative ? 'https://iotascan.com/mainnet/object/' + row.package_id : null);
                  return (
                    '<tr>' +
                      '<td class="mono c-muted">' + (idx + 1) + '</td>' +
                      '<td>' +
                        '<div class="proto-name" style="font-size:12.5px;gap:6px;">' +
                          '<span>' + escHtml(row.entity_name || row.package_id) + '</span>' +
                          (url ? '<a class="iotascan-pill" href="' + escHtml(url) + '" target="_blank" rel="noopener noreferrer">iotascan ↗</a>' : '') +
                        '</div>' +
                        '<div class="mono c-muted" style="font-size:11px;">' + escHtml(isNative ? 'Core 0x1/0x2/0x3 Native Transfers' : shortAddr(row.package_id)) + (row.co_invocation_note ? ' · Co-invoked' : '') + '</div>' +
                      '</td>' +
                      '<td class="nowrap"><span class="tag-badge tag-watch">' + escHtml(row.role || 'package') + '</span></td>' +
                      '<td class="num-col mono nowrap">' + fmtCompactCount(txVal) + '</td>' +
                      '<td class="num-col mono nowrap c-ochre" style="font-weight:500;">🔥 ' + escHtml(fmtBurnIota(gasVal)) + '</td>' +
                      '<td class="num-col mono nowrap"><span class="share-inline"><span class="share-mini-bar"><span class="share-mini-fill" style="width:' + barW.toFixed(1) + '%;background:#B45309;"></span></span><span>' + pctStr + '</span></span></td>' +
                    '</tr>'
                  );
                }

                const isRm = row.id && row.id.indexOf('real-markets') === 0;
                const hasDossier = !isRm && Boolean(findEntityRecord(row.id));
                const clickAttr = isRm
                  ? 'class="entity-row" tabindex="0" data-open-real-markets="monetary"'
                  : (hasDossier ? 'class="entity-row" tabindex="0" data-entity-id="' + escHtml(row.id) + '"' : '');
                return (
                  '<tr ' + clickAttr + '>' +
                    '<td class="mono c-muted">' + (idx + 1) + '</td>' +
                    '<td>' +
                      '<div class="proto-name" style="font-size:12.5px;">' +
                        '<span>' + escHtml(row.name) + '</span>' +
                        (isRm || hasDossier ? '<span class="details-cue">' + escHtml(isRm ? t('realworld.forensicsCue') : t('realworld.detailsCue')) + '</span>' : '') +
                      '</div>' +
                      (row.co_invocation_note ? '<div class="proto-sub" style="font-size:11px;">' + escHtml(row.co_invocation_note) + '</div>' : '') +
                    '</td>' +
                    '<td class="nowrap">' + groupLabelBadge(row.entity_group) + '</td>' +
                    '<td class="num-col mono nowrap">' + fmtCompactCount(txVal) + '</td>' +
                    '<td class="num-col mono nowrap c-ochre" style="font-weight:500;">🔥 ' + escHtml(fmtBurnIota(gasVal)) + '</td>' +
                    '<td class="num-col mono nowrap"><span class="share-inline"><span class="share-mini-bar"><span class="share-mini-fill" style="width:' + barW.toFixed(1) + '%;background:#B45309;"></span></span><span>' + pctStr + '</span></span></td>' +
                  '</tr>'
                );
              }).join('') +
            '</tbody>' +
          '</table>' +
        '</div>' +
        (lbNonZero.length > 15
          ? '<button type="button" class="expand-pkgs-btn" id="btn-toggle-fealb-all">' +
              escHtml(STATE.feeLbShowAll ? t('monetary.lbShowTop') : t('monetary.lbShowAll', { n: lbNonZero.length })) +
            '</button>'
          : '') +
        (fa.methodology_note ? '<div class="editorial-footnote">' + escHtml(fa.methodology_note) + '</div>' : '') +
      '</div>' +

      /* SECTION 02C (#monetary-gas-percentiles): COMPACT 30D/90D/180D GAS FEE PERCENTILES + DEEP-DIVE LINKS */
      (function () {
        const gp = STATE.data.network_adoption && STATE.data.network_adoption.gas_percentiles;
        if (!gp || !gp.windows) return '';
        const wRows = ['30d', '90d', '180d'].map(function (wk) {
          const w = gp.windows[wk];
          if (!w) return '';
          const org = (w.non_hft_organic && w.non_hft_organic.comp_gas_iota) || {};
          const orgNet = (w.non_hft_organic && w.non_hft_organic.net_gas_iota) || {};
          const allC = (w.all_ptb && w.all_ptb.comp_gas_iota) || {};
          return (
            '<tr>' +
              '<td class="mono" style="font-weight:600;">' + wk.toUpperCase() + '</td>' +
              '<td class="num-col mono c-emerald">' + fmtDec(org.p50, 4) + ' / ' + fmtDec(org.p95, 4) + ' / ' + fmtDec(org.p99, 4) + ' IOTA</td>' +
              '<td class="num-col mono c-cobalt">' + fmtDec(orgNet.p50, 4) + ' / ' + fmtDec(orgNet.p95, 4) + ' IOTA</td>' +
              '<td class="num-col mono c-sec">' + fmtDec(allC.p50, 4) + ' / ' + fmtDec(allC.p95, 4) + ' / ' + fmtDec(allC.p99, 4) + ' IOTA</td>' +
            '</tr>'
          );
        }).join('');
        return (
          '<div class="section-block compact-gap" id="monetary-gas-percentiles">' +
            '<div class="gas-pct-strip">' +
              '<div class="sec-head" style="margin-bottom:12px;">' +
                '<div>' +
                  '<div class="sec-kicker">' + escHtml(t('wave4Addons.monGasKicker')) + '</div>' +
                  '<h2 class="sec-title" style="font-size:19px;">' + escHtml(t('wave4Addons.monGasTitle')) + '</h2>' +
                '</div>' +
              '</div>' +
              '<div class="table-wrap">' +
                '<table class="swiss-table compact-table">' +
                  '<thead><tr>' +
                    '<th>WINDOW</th>' +
                    '<th class="num-col">ORGANIC COMP (P50 / P95 / P99)</th>' +
                    '<th class="num-col">ORGANIC NET INCL. STORAGE (P50 / P95)</th>' +
                    '<th class="num-col">ALL MAINNET PTBS COMP (P50 / P95 / P99)</th>' +
                  '</tr></thead>' +
                  '<tbody>' + wRows + '</tbody>' +
                '</table>' +
              '</div>' +
              '<div class="deepdive-hub-grid cols-2" style="margin-top:14px;">' +
                '<button type="button" class="deepdive-card" data-route-hash="#network/wallets-builders" data-origin-tab="monetary">' +
                  '<div><div class="deepdive-card-title">' + escHtml(t('wave4Addons.monGasLinkWallets')) + '</div><div class="deepdive-card-meta">27-week P50–P99 chart · IOTA & USD · TuringCerts storage note</div></div>' +
                  '<span class="deepdive-card-arrow" aria-hidden="true">→</span>' +
                '</button>' +
                '<button type="button" class="deepdive-card" data-route-hash="#defi/lst-staking" data-origin-tab="monetary">' +
                  '<div><div class="deepdive-card-title">' + escHtml(t('wave4Addons.monGasLinkLst')) + '</div><div class="deepdive-card-meta">Swirl sunset · TokenLabs · Idunn (IDUNN + BALDUR) · Swap Advisor</div></div>' +
                  '<span class="deepdive-card-arrow" aria-hidden="true">→</span>' +
                '</button>' +
              '</div>' +
            '</div>' +
          '</div>'
        );
      })() +

      /* SECTION 03 (#section-storage): HISTORICAL STORAGE FUND TRAJECTORY */
      '<div class="section-block" id="section-storage">' +
        '<div class="sec-head">' +
          '<div>' +
            '<div class="sec-kicker">' + escHtml(t('monetary.sfKicker')) + '</div>' +
            '<h2 class="sec-title">' + escHtml(t('monetary.sfTitle')) + infoBtnHtml('storage_fund') + '</h2>' +
          '</div>' +
          '<div class="sec-right">' +
            '<div class="seg-toggle" role="group" aria-label="Storage Fund timeframe" id="storage-win-toggle">' +
              '<button type="button" class="seg-btn ' + (sfWin === '30d' ? 'active' : '') + '" data-sf-win="30d">' + escHtml(fmtWinBadgeLocalized('30d')) + '</button>' +
              '<button type="button" class="seg-btn ' + (sfWin === '90d' ? 'active' : '') + '" data-sf-win="90d">' + escHtml(fmtWinBadgeLocalized('90d')) + '</button>' +
              '<button type="button" class="seg-btn ' + (sfWin === '180d' ? 'active' : '') + '" data-sf-win="180d">' + escHtml(fmtWinBadgeLocalized('180d')) + '</button>' +
              '<button type="button" class="seg-btn ' + (sfWin === 'all' ? 'active' : '') + '" data-sf-win="all">' + escHtml(fmtWinBadgeLocalized('all')) + '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="tvl-callout-grid-3">' +
          '<div class="tvl-callout">' +
            '<div class="win-kpi-label">' + escHtml(t('monetary.sfCard1')) + '</div>' +
            '<div class="win-kpi-val c-teal">' + escHtml(fmtIota(sf.total_locked_iota, 0)) + '</div>' +
            '<div class="win-kpi-sub">' + escHtml(t('monetary.sfCard1Sub', { ep: sf.latest_completed_epoch_id, net: fmtSignedIota(sf.latest_epoch_net_inflow_iota, 0) })) + '</div>' +
          '</div>' +
          '<div class="tvl-callout">' +
            '<div class="win-kpi-label">' + escHtml(t('monetary.sfCard2')) + '</div>' +
            '<div class="win-kpi-val ' + (sfNetGrowth >= 0 ? 'c-emerald' : 'c-ochre') + '">' + escHtml(fmtSignedIota(sfNetGrowth, 0)) + '</div>' +
            '<div class="win-kpi-sub">' + escHtml(t('monetary.sfCard2Sub', { start: sfFirst.d, fromVal: fmtIota(sfFirst.balance_iota, 0), end: sfLast.d })) + '</div>' +
          '</div>' +
          '<div class="tvl-callout">' +
            '<div class="win-kpi-label">' + escHtml(t('monetary.sfCard3')) + '</div>' +
            '<div class="win-kpi-val">' + escHtml(t('monetary.sfCard3Val')) + '</div>' +
            '<div class="win-kpi-sub">' + escHtml(t('monetary.sfCard3Sub')) + '</div>' +
          '</div>' +
        '</div>' +

        '<div class="chart-card">' +
          '<div class="tier2-top">' +
            '<div class="mono" style="font-size:11px;letter-spacing:0.05em;color:#737373;">' + escHtml(t('monetary.sfChartTitle', { start: sfFirst.d, end: sfLast.d, n: sfRows.length })) + '</div>' +
          '</div>' +
          window.IOTA_CHARTS.renderStorageFundChart(sfRows, { lang: STATE.lang }) +
          '<div class="chart-footnote"><span>' + escHtml(t('monetary.sfChartNote')) + '</span></div>' +
        '</div>' +
      '</div>' +

      /* SECTION 04 (#section-reality): DEFLATION REALITY CHECK SIMULATOR */
      '<div class="section-block" id="section-reality">' +
        '<div class="sec-head">' +
          '<div>' +
            '<div class="sec-kicker">' + escHtml(t('monetary.s2Kicker')) + '</div>' +
            '<h2 class="sec-title">' + escHtml(t('monetary.s2Title')) + infoBtnHtml('deflation_breakeven') + '</h2>' +
          '</div>' +
          '<div class="sec-right">' +
            '<span>' + escHtml(t('monetary.s2Right', { mult: fmtDec(def.burn_multiplier_needed_for_deflation, 1) })) + '</span>' +
          '</div>' +
        '</div>' +

        '<div class="sim-grid">' +
          '<div class="sim-controls">' +
            '<div>' +
              '<div class="sim-group-head">' +
                '<label class="sim-label" for="sim-mult-slider">' + escHtml(t('monetary.simMultLabel')) + '</label>' +
                '<span class="sim-readout" id="sim-mult-readout">1×</span>' +
              '</div>' +
              '<input type="range" class="swiss-range" id="sim-mult-slider" min="0" max="5" step="0.02" value="' + STATE.simLogMult + '" />' +
              '<div class="preset-row">' +
                '<button type="button" class="preset-btn" data-sim-mult="1">1×</button>' +
                '<button type="button" class="preset-btn" data-sim-mult="10">10×</button>' +
                '<button type="button" class="preset-btn" data-sim-mult="100">100×</button>' +
                '<button type="button" class="preset-btn" data-sim-mult="324">324× (Break-Even)</button>' +
                '<button type="button" class="preset-btn" data-sim-mult="1000">1,000×</button>' +
                '<button type="button" class="preset-btn" data-sim-mult="10000">10,000×</button>' +
              '</div>' +
            '</div>' +

            '<div>' +
              '<div class="sim-group-head">' +
                '<label class="sim-label" for="sim-fee-slider">' + escHtml(t('monetary.simFeeLabel')) + '</label>' +
                '<span class="sim-readout" id="sim-fee-readout">' + STATE.simFeeIota.toFixed(4) + ' IOTA</span>' +
              '</div>' +
              '<input type="range" class="swiss-range" id="sim-fee-slider" min="0.001" max="0.100" step="0.001" value="' + STATE.simFeeIota + '" />' +
              '<div class="preset-row">' +
                '<button type="button" class="preset-btn" data-sim-fee="0.002">' + escHtml(t('monetary.simFeeCurrent')) + '</button>' +
                '<button type="button" class="preset-btn" data-sim-fee="0.01">0.01 IOTA</button>' +
                '<button type="button" class="preset-btn" data-sim-fee="0.05">0.05 IOTA</button>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="sim-outputs">' +
            '<div class="sim-kpi-grid">' +
              '<div class="sim-kpi">' +
                '<div class="sim-kpi-label">' + escHtml(t('monetary.simIssLabel')) + '</div>' +
                '<div class="sim-kpi-val" id="sim-out-issuance">—</div>' +
                '<div class="sim-kpi-sub">7-epoch avg schedule</div>' +
              '</div>' +
              '<div class="sim-kpi">' +
                '<div class="sim-kpi-label">' + escHtml(t('monetary.simBurnLabel')) + '</div>' +
                '<div class="sim-kpi-val c-ochre" id="sim-out-burn">—</div>' +
                '<div class="sim-kpi-sub" id="sim-out-burn-sub">—</div>' +
              '</div>' +
              '<div class="sim-kpi">' +
                '<div class="sim-kpi-label">' + escHtml(t('monetary.simNetLabel')) + '</div>' +
                '<div class="sim-kpi-val" id="sim-out-net">—</div>' +
                '<div class="sim-kpi-sub" id="sim-out-net-sub">—</div>' +
              '</div>' +
              '<div class="sim-kpi">' +
                '<div class="sim-kpi-label">' + escHtml(t('monetary.simCovLabel')) + '</div>' +
                '<div class="sim-kpi-val c-cobalt" id="sim-out-coverage">—</div>' +
                '<div class="sim-kpi-sub">100.0% = net deflation</div>' +
              '</div>' +
            '</div>' +

            '<div class="sim-track-wrap">' +
              '<div class="sim-track-labels">' +
                '<span>' + escHtml(t('monetary.simTrackLeft', { cur: fmtDec(def.burn_to_issuance_pct, 2) })) + '</span>' +
                '<span>' + escHtml(t('monetary.simTrackTarget', { iss: fmtIota(def.avg_epoch_rewards_iota, 0) })) + '</span>' +
              '</div>' +
              '<div class="sim-track">' +
                '<div class="sim-track-fill" id="sim-track-fill" style="width:0.5%;"></div>' +
                '<div class="sim-track-marker"></div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="storage-note-box">' +
          '<div class="storage-note-title">' + escHtml(t('monetary.storageNoteTitle', { bal: fmtIota(sf.total_locked_iota, 0) })) + '</div>' +
          '<div>' + escHtml(t('monetary.storageNoteBody', {
            bal: fmtIota(sf.total_locked_iota, 0),
            last: sf.latest_completed_epoch_id,
            net: fmtIota(sf.latest_epoch_net_inflow_iota, 0)
          })) + '</div>' +
        '</div>' +
      '</div>' +

      /* SECTION 05 (#section-staking): VALIDATOR DECENTRALIZATION, RISING/FALLING & 60 VALIDATORS */
      '<div class="section-block" id="section-staking">' +
        '<div class="sec-head">' +
          '<div>' +
            '<div class="sec-kicker">' + escHtml(t('monetary.s3Kicker')) + '</div>' +
            '<h2 class="sec-title">' + escHtml(t('monetary.s3Title')) + '</h2>' +
          '</div>' +
          '<div class="sec-right controls-row">' +
            '<div class="seg-toggle" role="group" aria-label="Validator movers horizon" id="val-movers-toggle">' +
              '<button type="button" class="seg-btn ' + (mvWin === '30d' ? 'active' : '') + '" data-val-movers="30d">' + escHtml(t('parity.moversWin', { win: fmtWinBadgeLocalized('30d') })) + '</button>' +
              '<button type="button" class="seg-btn ' + (mvWin === '90d' ? 'active' : '') + '" data-val-movers="90d">' + escHtml(t('parity.moversWin', { win: fmtWinBadgeLocalized('90d') })) + '</button>' +
            '</div>' +
            '<input type="search" class="swiss-input" id="val-search-input" value="' + escHtml(STATE.valFilter) + '" placeholder="' + escHtml(t('monetary.valSearchPlaceholder')) + '" aria-label="Filter validators" />' +
          '</div>' +
        '</div>' +

        '<div class="scorecard-grid-4" style="margin-bottom:24px;">' +
          '<div class="score-card">' +
            '<div class="score-kicker">' + escHtml(t('monetary.dCard1')) + '</div>' +
            '<div class="score-val">' + fmtInt(sd.active_validator_count) + '</div>' +
            '<div class="score-sub">' + escHtml(t('monetary.dCard1Sub', { pv: nm.current_epoch.protocol_version })) + '</div>' +
          '</div>' +
          '<div class="score-card accent-cobalt is-help-card tip-trigger" id="staking-nakamoto-card" tabindex="0"' + buildTipAttrs(nakTip.title, nakTip.rows, nakTip.note) + '>' +
            '<div class="score-kicker">' + escHtml(t('monetary.dCard2')) + '</div>' +
            '<div class="score-val c-cobalt">' + fmtInt(sd.nakamoto_voting_power) + '</div>' +
            '<div class="score-sub">' + escHtml(t('monetary.dCard2Sub', { raw: sd.nakamoto_stake, n50: sd.nakamoto_50pct_voting_power })) + '</div>' +
          '</div>' +
          '<div class="score-card accent-teal">' +
            '<div class="score-kicker">' + escHtml(t('monetary.dCard3')) + '</div>' +
            '<div class="score-val">' + fmtDec(topVal.voting_power_share_pct, 2) + '%</div>' +
            '<div class="score-sub">' + escHtml(t('monetary.dCard3Sub', { name: topVal.name, raw: fmtDec(topVal.stake_share_pct, 2) })) + '</div>' +
          '</div>' +
          '<div class="score-card accent-emerald">' +
            '<div class="score-kicker">' + escHtml(t('monetary.dCard4')) + '</div>' +
            '<div class="score-val c-emerald">' + fmtDec(sd.stake_weighted_apy_pct, 2) + '%</div>' +
            '<div class="score-sub">' + escHtml(t('monetary.dCard4Sub', { med: fmtDec(sd.median_apy_pct, 2), min: fmtDec(sd.min_apy_pct, 2), max: fmtDec(sd.max_apy_pct, 2) })) + '</div>' +
          '</div>' +
        '</div>' +

        /* [ 05A ] HISTORICAL DECENTRALIZATION TREND CHART */
        nakHistHtml +

        /* 2-Column Top Rising vs. Top Falling Validators Strip */
        '<div class="movers-grid-2" id="validator-movers-strip">' +
          '<div class="movers-card is-rising">' +
            '<div class="movers-head"><span class="c-emerald">' + escHtml(t('monetary.moversRising', { win: fmtWinBadgeLocalized(mvWin) })) + '</span><span class="c-muted">' + escHtml(t('monetary.moversClickHint', { last: vh.latest_epoch || 595 })) + '</span></div>' +
            risingList.map(function (m) {
              return (
                '<div class="mover-row" tabindex="0" data-validator-addr="' + escHtml(m.address) + '">' +
                  '<div class="mover-left">' +
                    '<div class="mover-name"><span>' + escHtml(m.name) + '</span><span class="details-cue">' + escHtml(t('realworld.detailsCue')) + '</span></div>' +
                    '<div class="mover-sub">' + escHtml(fmtCompactIota(m.start_iota, false)) + ' → ' + escHtml(fmtCompactIota(m.end_iota, false)) + '</div>' +
                  '</div>' +
                  '<div class="mover-right">' +
                    '<div class="c-emerald" style="font-weight:600;font-size:12px;">' + escHtml(fmtCompactIota(m.delta_iota, true)) + '</div>' +
                    '<div class="c-emerald" style="font-size:11px;">+' + fmtDec(m.delta_pct || 0, 1) + '%</div>' +
                  '</div>' +
                '</div>'
              );
            }).join('') +
          '</div>' +

          '<div class="movers-card is-falling">' +
            '<div class="movers-head"><span class="c-red">' + escHtml(t('monetary.moversFalling', { win: fmtWinBadgeLocalized(mvWin) })) + '</span><span class="c-muted">' + escHtml(t('monetary.moversClickHint', { last: vh.latest_epoch || 595 })) + '</span></div>' +
            fallingList.map(function (m) {
              return (
                '<div class="mover-row" tabindex="0" data-validator-addr="' + escHtml(m.address) + '">' +
                  '<div class="mover-left">' +
                    '<div class="mover-name"><span>' + escHtml(m.name) + '</span>' + (m.status === 'inactive' ? '<span class="tag-badge tag-pending">' + escHtml(t('parity.badgeInactive')) + '</span>' : '') + '<span class="details-cue">' + escHtml(t('realworld.detailsCue')) + '</span></div>' +
                    '<div class="mover-sub">' + escHtml(fmtCompactIota(m.start_iota, false)) + ' → ' + escHtml(fmtCompactIota(m.end_iota, false)) + '</div>' +
                  '</div>' +
                  '<div class="mover-right">' +
                    '<div class="c-red" style="font-weight:600;font-size:12px;">' + escHtml(fmtCompactIota(m.delta_iota, true)) + '</div>' +
                    '<div class="c-red" style="font-size:11px;">' + fmtDec(m.delta_pct || 0, 1) + '%</div>' +
                  '</div>' +
                '</div>'
              );
            }).join('') +
          '</div>' +
        '</div>' +

        /* All 60 Validators Sortable & Clickable Table */
        '<div class="table-wrap">' +
          '<table class="swiss-table compact-table mobile-compact-table" id="validator-table">' +
            '<thead>' +
              '<tr>' +
                '<th class="sortable mob-hide" data-sort="rank">' + escHtml(t('monetary.vColRank')) + sortInd('rank') + '</th>' +
                '<th class="sortable" data-sort="name">' + escHtml(t('monetary.vColName')) + sortInd('name') + '</th>' +
                '<th class="num-col sortable" data-sort="staked_iota">' + escHtml(t('monetary.vColStaked')) + sortInd('staked_iota') + '</th>' +
                '<th class="num-col sortable mob-hide" data-sort="stake_share_pct">' + escHtml(t('monetary.vColStakeShare')) + sortInd('stake_share_pct') + '</th>' +
                '<th class="num-col sortable mob-hide" data-sort="voting_power_share_pct">' + escHtml(t('monetary.vColVp')) + sortInd('voting_power_share_pct') + '</th>' +
                '<th class="num-col sortable mob-hide" data-sort="delta_7d_iota">' + escHtml(t('monetary.vColD7')) + sortInd('delta_7d_iota') + '</th>' +
                '<th class="num-col sortable mob-hide" data-sort="delta_30d_iota">' + escHtml(t('monetary.vColD30')) + sortInd('delta_30d_iota') + '</th>' +
                '<th class="num-col sortable mob-hide" data-sort="delta_90d_iota">' + escHtml(t('monetary.vColD90')) + sortInd('delta_90d_iota') + '</th>' +
                '<th class="num-col sortable mob-hide" data-sort="commission_rate_pct">' + escHtml(t('monetary.vColComm')) + sortInd('commission_rate_pct') + '</th>' +
                '<th class="num-col sortable" data-sort="apy_pct">' + escHtml(t('monetary.vColApy')) + sortInd('apy_pct') + '</th>' +
              '</tr>' +
            '</thead>' +
            '<tbody>' +
              visibleVals.map(function (v, vIdx) {
                const barW = Math.min(100, (v.voting_power_share_pct / 12) * 100);
                const isCapped = Number(v.voting_power_share_pct || 0) >= 9.99;
                const isMobFolded = isMobVal && !vq && !STATE.valShowAll && vIdx >= 10;
                const foldCls = isMobFolded ? ' mob-folded-row' : '';
                const valDetail = buildMobDetailRowHtml([
                  { label: t('monetary.vColVp'), val: fmtDec(v.voting_power_share_pct, 2) + '%' },
                  { label: t('monetary.vColStakeShare'), val: fmtDec(v.stake_share_pct, 2) + '%' },
                  { label: t('monetary.vColComm'), val: fmtDec(v.commission_rate_pct, 1) + '%' },
                  { label: t('monetary.vColD30'), html: fmtValDelta(v.delta_30d_iota) },
                  { label: t('monetary.vColD90'), html: fmtValDelta(v.delta_90d_iota) },
                  { label: 'ID', val: shortAddr(v.address) }
                ], '<button type="button" class="cta-btn cta-btn-sm" data-validator-addr="' + escHtml(v.address) + '">' + escHtml(t('mobile.openDossier')) + '</button>', isMobFolded ? 'mob-folded-row' : '');
                return (
                  '<tr class="entity-row mob-expandable' + foldCls + '" tabindex="0" aria-expanded="false" data-validator-addr="' + escHtml(v.address) + '">' +
                    '<td class="mono c-muted mob-hide">' + v.rank + '</td>' +
                    '<td>' +
                      '<div class="proto-name" style="font-size:12px;">' +
                        '<span class="nav-lbl-mob mono c-muted">#' + v.rank + ' </span>' +
                        '<span>' + escHtml(v.name) + '</span>' +
                        '<span class="mob-exp-chevron" aria-hidden="true">›</span>' +
                        (isCapped ? '<span class="tag-badge tag-cobalt">10% CAP</span>' : '') +
                        '<span class="details-cue">' + escHtml(t('realworld.detailsCue')) + '</span>' +
                      '</div>' +
                      '<div class="mono c-muted" style="font-size:11px;">' + escHtml(shortAddr(v.address)) + '</div>' +
                    '</td>' +
                    '<td class="num-col mono nowrap">' + escHtml(fmtCompactIota(v.staked_iota, false)) + '</td>' +
                    '<td class="num-col mono nowrap mob-hide">' + fmtDec(v.stake_share_pct, 2) + '%</td>' +
                    '<td class="num-col mono nowrap mob-hide"><span class="share-inline"><span class="share-mini-bar" style="width:38px;"><span class="share-mini-fill" style="width:' + barW.toFixed(1) + '%;"></span></span><span>' + fmtDec(v.voting_power_share_pct, 2) + '%</span></span></td>' +
                    '<td class="num-col mono nowrap mob-hide">' + fmtValDelta(v.delta_7d_iota) + '</td>' +
                    '<td class="num-col mono nowrap mob-hide">' + fmtValDelta(v.delta_30d_iota) + '</td>' +
                    '<td class="num-col mono nowrap mob-hide">' + fmtValDelta(v.delta_90d_iota) + '</td>' +
                    '<td class="num-col mono nowrap c-sec mob-hide">' + fmtDec(v.commission_rate_pct, 1) + '%</td>' +
                    '<td class="num-col mono nowrap c-emerald" style="font-weight:500;">' + fmtDec(v.apy_pct, 2) + '%</td>' +
                  '</tr>' +
                  valDetail
                );
              }).join('') +
            '</tbody>' +
          '</table>' +
        '</div>' +
        (!vq && sortedVals.length > 10
          ? (isMobVal
              ? '<button type="button" class="mob-table-fold-btn" id="btn-mob-fold-validators" data-mob-fold-validators="1" data-total-validators="' + sortedVals.length + '" aria-expanded="' + (STATE.valShowAll ? 'true' : 'false') + '">' +
                  escHtml(STATE.valShowAll ? t('mobile.showTopValidators') : t('mobile.showAllValidators', { n: sortedVals.length })) +
                '</button>'
              : '<div class="show-more-row-bar">' +
                  '<span class="show-more-meta">' + escHtml(t('w7.valShowingMeta', { shown: visibleVals.length, total: sortedVals.length })) + '</span>' +
                  '<button type="button" class="rail-action-btn" id="btn-toggle-all-validators" aria-expanded="' + (STATE.valShowAll ? 'true' : 'false') + '">' +
                    escHtml(STATE.valShowAll ? t('w7.valShowTop10') : t('w7.valShowAll', { n: sortedVals.length })) +
                  '</button>' +
                '</div>')
          : '') +
      '</div>';

    updateSimulatorOutputs();
    updateStakingCalculatorOutputs();
    ensureMobileReadoutBars(panel);
  }

  /* ------------------------------------------------------------------------
     TAB 6: DEFI & MARKET — DIRECT-RPC BADGES, POOLS FINANCE AUDIT NOTE,
            REAL MARKETS FORENSICS CTA, COMBINED TVL & DERIVATIVES
     ------------------------------------------------------------------------ */
  function renderDefi() {
    const panel = document.getElementById('panel-defi');
    const df = STATE.data.defi_and_bridges;
    const mk = STATE.data.market_and_derivatives;
    const ag = mk.aggregates;
    const vaults = df.unindexed_real_markets_vaults;
    const stables = df.stablecoins_onchain;
    const rpcProtos = df.direct_rpc_protocols || {};
    const poolsAudit = df.pools_finance_rpc_audit || {};

    const dlBase = df.defillama_reported_chain_tvl_usd;
    const rmVaults = vaults.total_unindexed_usdt0_usd;
    const adjL1 = df.adjusted_chain_tvl_usd;
    const lstBreakdown = Array.isArray(df.lst_tvl_breakdown) ? df.lst_tvl_breakdown : [];
    const lstTvl = df.direct_rpc_lst_total_usd != null ? Number(df.direct_rpc_lst_total_usd) : (df.adjusted_total_defi_incl_lst_usd - adjL1);
    const grossTotal = df.adjusted_total_defi_incl_lst_usd;

    const pctDl = (dlBase / grossTotal) * 100;
    const pctRm = (rmVaults / grossTotal) * 100;
    const pctAdj = (adjL1 / grossTotal) * 100;
    const pctLst = (lstTvl / grossTotal) * 100;

    // Historical TVL 3-way view selector
    const tWin = STATE.defiTvlWindow;
    const tMode = STATE.defiTvlMode;
    const tvlSliceMap = { '30d': 30, '90d': 90, '180d': 180 };

    const allComb = getCompleteCombinedTvl();
    const allRm = getCompleteRealMarketsHistory();
    const allDl = getCompleteHistoricalTvl();

    let tvlChartSvg = '';
    let peakVal = 0;
    let peakDate = '—';
    let firstDate = '—';
    let lastDate = '—';
    let firstVal = 0;
    let lastVal = 0;
    let rowCount = 0;
    let latestSub = '';
    let chartTitle = '';
    let chartNote = '';
    let chartLegendHtml = '';
    let allDaysLabel = allComb.length;

    if (tMode === 'combined') {
      const rows = tWin === 'all' ? allComb : allComb.slice(-(tvlSliceMap[tWin] || 90));
      rowCount = rows.length;
      allDaysLabel = allComb.length;
      rows.forEach(function (r) {
        if ((r.combined_tvl_usd || 0) > peakVal) {
          peakVal = r.combined_tvl_usd || 0;
          peakDate = r.d;
        }
      });
      const f = rows[0] || { d: '—', combined_tvl_usd: 0 };
      const l = rows[rows.length - 1] || { d: '—', combined_tvl_usd: 0, defillama_tvl_usd: 0, real_markets_usdt0_usd: 0 };
      firstDate = f.d;
      lastDate = l.d;
      firstVal = Number(f.combined_tvl_usd || 0);
      lastVal = Number(l.combined_tvl_usd || 0);
      latestSub = t('defi.tvlLatestSubCombined', {
        date: lastDate,
        dl: fmtCompactUsd(l.defillama_tvl_usd),
        rm: fmtCompactUsd(l.real_markets_usdt0_usd)
      });
      chartTitle = t('defi.tvlChartTitleCombined', { start: firstDate, end: lastDate, days: rowCount });
      chartNote = t('defi.tvlNoteCombined', { vaults: fmtCompactUsd(rmVaults) });
      chartLegendHtml =
        '<div class="chart-legend">' +
          '<span class="leg-item"><span class="leg-line" style="color:#000000;"></span>' + escHtml(t('defi.tvlLegendCombined')) + '</span>' +
          '<span class="leg-item"><span class="leg-line" style="color:#1E40AF;"></span>' + escHtml(t('defi.tvlLegendRm')) + '</span>' +
          '<span class="leg-item"><span class="leg-line dashed" style="color:#0F766E;"></span>' + escHtml(t('defi.tvlLegendDl')) + '</span>' +
        '</div>';
      tvlChartSvg = window.IOTA_CHARTS.renderCombinedTvlChart(rows, { lang: STATE.lang });
    } else if (tMode === 'real_markets') {
      const rows = tWin === 'all' ? allRm : allRm.slice(-(tvlSliceMap[tWin] || 90));
      rowCount = rows.length;
      allDaysLabel = allRm.length;
      rows.forEach(function (r) {
        if ((r.balance_usd || 0) > peakVal) {
          peakVal = r.balance_usd || 0;
          peakDate = r.d;
        }
      });
      const f = rows[0] || { d: '—', balance_usd: 0 };
      const l = rows[rows.length - 1] || { d: '—', balance_usd: 0, primary_usd: 0, secondary_usd: 0 };
      firstDate = f.d;
      lastDate = l.d;
      firstVal = Number(f.balance_usd || 0);
      lastVal = Number(l.balance_usd || 0);
      latestSub = t('defi.tvlLatestSubRm', {
        date: lastDate,
        prim: fmtCompactUsd(l.primary_usd),
        sec: fmtCompactUsd(l.secondary_usd)
      });
      chartTitle = t('defi.tvlChartTitleRm', { start: firstDate, end: lastDate, days: rowCount });
      chartNote = t('defi.tvlNoteRm');
      chartLegendHtml =
        '<div class="chart-legend">' +
          '<span class="leg-item"><span class="leg-line" style="color:#1E40AF;"></span>' + escHtml(t('defi.tvlLegendRm')) + '</span>' +
        '</div>';
      tvlChartSvg = window.IOTA_CHARTS.renderRealMarketsVaultChart(rows, { lang: STATE.lang });
    } else {
      const rows = tWin === 'all' ? allDl : allDl.slice(-(tvlSliceMap[tWin] || 90));
      rowCount = rows.length;
      allDaysLabel = allDl.length;
      rows.forEach(function (r) {
        if ((r.tvl_usd || 0) > peakVal) {
          peakVal = r.tvl_usd || 0;
          peakDate = r.date_utc;
        }
      });
      const f = rows[0] || { date_utc: '—', tvl_usd: 0 };
      const l = rows[rows.length - 1] || { date_utc: '—', tvl_usd: 0 };
      firstDate = f.date_utc;
      lastDate = l.date_utc;
      firstVal = Number(f.tvl_usd || 0);
      lastVal = Number(l.tvl_usd || 0);
      latestSub = t('defi.tvlLatestSubDl', { date: lastDate });
      chartTitle = t('defi.tvlChartTitleDl', { start: firstDate, end: lastDate, days: rowCount });
      chartNote = t('defi.tvlNoteDl', { vaults: fmtCompactUsd(rmVaults) });
      chartLegendHtml =
        '<div class="chart-legend">' +
          '<span class="leg-item"><span class="leg-line" style="color:#0F766E;"></span>' + escHtml(t('defi.tvlLegendDl')) + '</span>' +
        '</div>';
      tvlChartSvg = window.IOTA_CHARTS.renderHistoricalTvlChart(rows, { lang: STATE.lang });
    }

    const deltaUsd = lastVal - firstVal;
    const deltaPct = firstVal > 0 ? (deltaUsd / firstVal) * 100 : null;
    const deltaCls = deltaUsd >= 0 ? 'c-emerald' : 'c-red';

    // Build DeFi protocol rows with live Direct-RPC badges & metadata
    const directRpcLabel = t('parity.badgeDirectRpc');
    const protoRows = [
      {
        name: 'REAL Markets',
        sub: t('parity.rmVaultSplitSub', { prim: fmtUsd(vaults.primary_vault_usdt0_usd, 0), sec: fmtUsd(vaults.secondary_vault_usdt0_usd, 0) }),
        category: 'Perps Vault',
        source: directRpcLabel,
        badgeCls: 'tag-verified',
        tvl: rmVaults,
        clickableRm: true
      }
    ].concat((df.defillama_protocols || []).map(function (p) {
      let name = p.name;
      let sub = p.slug;
      let source = 'DEFILLAMA';
      let badgeCls = 'tag-watch';

      let routeHash = null;
      let entityId = null;
      let tvlOverride = null;
      let catOverride = null;
      if (p.slug === 'swirl') {
        const sw = rpcProtos.swirl || p;
        name = 'Swirl (stIOTA)';
        const rate = sw.exchange_rate_iota_per_stiota != null ? fmtDec(sw.exchange_rate_iota_per_stiota, 4) : '1.1960';
        sub = rate + ' IOTA/stIOTA · ' + fmtCompactIota(sw.underlying_iota || 0, false);
        source = directRpcLabel;
        badgeCls = 'tag-verified';
        routeHash = '#defi/lst-staking';
      } else if (p.slug === 'tokenlabs') {
        const tl = rpcProtos.tokenlabs || p;
        const tlLive = STATE.data && STATE.data.tokenlabs_live;
        const tlNet = tlLive && tlLive.tvl_reconciliation && tlLive.tvl_reconciliation.net_unduplicated_tvl_usd;
        const tlPools = tlLive && tlLive.forge_amm && Array.isArray(tlLive.forge_amm.pools) ? tlLive.forge_amm.pools.length : 2;
        const tlFarms = tlLive && tlLive.tln_farming_hub && Array.isArray(tlLive.tln_farming_hub.pools) ? tlLive.tln_farming_hub.pools.length : 8;
        const tlTokens = tlLive && tlLive.forge_launchpad && tlLive.forge_launchpad.total_tokens_launched != null ? tlLive.forge_launchpad.total_tokens_launched : 86;
        name = 'TokenLabs (vIOTA · Farms · FORGE)';
        catOverride = 'DeFi Suite · LST';
        sub = fmtCompactIota(tl.underlying_iota || 0, false) + ' vIOTA · ' + tlFarms + ' Farms · ' + tlPools + ' AMM Pools · ' + tlTokens + ' FORGE Tokens';
        source = directRpcLabel;
        badgeCls = 'tag-verified';
        entityId = 'tokenlabs';
        if (typeof tlNet === 'number' && isFinite(tlNet) && tlNet > 0) tvlOverride = tlNet;
      } else if (p.slug === 'virtue') {
        const vt = rpcProtos.virtue || p;
        name = 'Virtue (VUSD)';
        const cols = (vt.collateral_breakdown || []).slice().sort(function (a, b) { return (b.value_usd || 0) - (a.value_usd || 0); });
        sub = cols.length
          ? cols.map(function (c) { return c.asset + ' ' + fmtCompactUsd(c.value_usd); }).join(' · ')
          : '4 live collateral vaults';
        source = directRpcLabel;
        badgeCls = 'tag-verified';
        routeHash = '#defi/vusd-peg';
      } else if (p.slug === 'pools-finance') {
        source = 'DEFILLAMA + RPC AUDIT';
        badgeCls = 'tag-pending';
        sub = 'RPC major pools ' + fmtCompactUsd(poolsAudit.direct_rpc_major_tvl_usd || 413641) + ' (+' + fmtCompactUsd(poolsAudit.omitted_major_pools_usd || 210566) + ')';
        routeHash = '#defi/pools-finance';
      }

      return {
        name: name,
        sub: sub,
        category: catOverride || p.category,
        source: source,
        badgeCls: badgeCls,
        tvl: tvlOverride != null ? tvlOverride : p.tvl_usd,
        clickableRm: false,
        routeHash: routeHash,
        entityId: entityId
      };
    }));

    // Add Idunn Staking (IDUNN + BALDUR) Direct-RPC row from lst_tvl_breakdown
    const idunnItems = lstBreakdown.filter(function (x) { return x && String(x.id || '').indexOf('idunn') === 0; });
    if (idunnItems.length) {
      const idunnUsd = idunnItems.reduce(function (acc, x) { return acc + Number(x.tvl_usd || 0); }, 0);
      const idunnSub = idunnItems.map(function (x) {
        return x.symbol + ' ' + fmtCompactUsd(x.tvl_usd) + ' (' + fmtCompactIota(x.tvl_iota, false) + ')';
      }).join(' · ');
      protoRows.push({
        name: 'Idunn Staking (IDUNN + BALDUR)',
        sub: idunnSub,
        category: 'Liquid Staking',
        source: directRpcLabel,
        badgeCls: 'tag-verified',
        tvl: idunnUsd,
        clickableRm: false,
        routeHash: '#defi/lst-staking'
      });
    }
    protoRows.sort(function (a, b) { return Number(b.tvl || 0) - Number(a.tvl || 0); });

    const virtueRow = (df.defillama_protocols || []).find(function (p) { return p.slug === 'virtue'; });
    const virtueCdpTvl = virtueRow ? virtueRow.tvl_usd : 131702;
    const vusdSpot = poolsAudit.vusd_amm_spot_price_usd != null ? fmtDec(poolsAudit.vusd_amm_spot_price_usd, 4) : '0.6325';

    const venueOrder = ['binance', 'okx', 'bybit', 'bitfinex'];
    const venueNames = { binance: 'Binance', okx: 'OKX', bybit: 'Bybit', bitfinex: 'Bitfinex' };
    const totalOiIota = ag.total_tracked_perp_oi_iota || 0;
    const refChg = mk.venues.okx && mk.venues.okx.spot_change_24h_pct != null ? mk.venues.okx.spot_change_24h_pct : 0;
    const oiAnnFunding = (ag.oi_weighted_funding_rate_8h_pct || 0) * 3 * 365;

    // [ 01B ] DeFi project share donut — analogous to Real World [ 01B ]
    const defiEa = ((STATE.data.sentio_historical.entity_attribution || {}).defi_bridge_infra || []).slice();
    const dDonutWin = STATE.defiDonutWindow || '90d';
    const dDonutWinLabel = winDisplayLabel(dDonutWin);
    const exclLz = STATE.defiDonutMode === 'excl_layerzero';
    const defiSorted = defiEa.sort(function (a, b) { return entityTxForWin(b, dDonutWin) - entityTxForWin(a, dDonutWin); });
    const defiDonutCandidates = defiSorted.filter(function (p) {
      if (exclLz && p.id === 'layerzero-v2') return false;
      return entityTxForWin(p, dDonutWin) > 0;
    });
    const defiDonutTotal = defiDonutCandidates.reduce(function (acc, p) { return acc + entityTxForWin(p, dDonutWin); }, 0);
    const defiDonutSlices = defiDonutCandidates.map(function (p, idx) {
      const tx = entityTxForWin(p, dDonutWin);
      const splitWin = entitySplitForWin(p, dDonutWin);
      return {
        id: p.id,
        name: p.name,
        tx: tx,
        sharePct: defiDonutTotal > 0 ? (tx / defiDonutTotal) * 100 : 0,
        color: DONUT_PALETTE[idx % DONUT_PALETTE.length],
        splitNote: splitLabelForEntity(p),
        dedTx: splitWin.ded,
        srTx: splitWin.sr,
        gas: entityGasForWin(p, dDonutWin),
        tip: attrTipForEntity(p, dDonutWin)
      };
    });
    const defiTableSlices = defiDonutSlices.slice().sort(function (a, b) {
      const col = STATE.defiDonutSortCol || 'tx';
      const dir = STATE.defiDonutSortDir === 'asc' ? 1 : -1;
      if (col === 'name') return (a.name || '').localeCompare(b.name || '') * dir;
      if (col === 'share') return (a.sharePct - b.sharePct) * dir;
      if (col === 'gas') return (a.gas - b.gas) * dir;
      return (a.tx - b.tx) * dir;
    });
    const defiDonutSection =
      '<div class="section-block compact-gap" id="section-defi-donut">' +
        '<div class="sec-head">' +
          '<div>' +
            '<div class="sec-kicker">' + escHtml(t('defi.donutKicker')) + '</div>' +
            '<h2 class="sec-title">' + escHtml(t('defi.donutTitle', { winLabel: dDonutWinLabel })) + '</h2>' +
          '</div>' +
          '<div class="sec-right">' +
            '<div class="controls-row">' +
              '<div class="seg-toggle" role="group" aria-label="DeFi donut timeframe" id="defi-donut-win-toggle">' +
                '<button type="button" class="seg-btn ' + (dDonutWin === '30d' ? 'active' : '') + '" data-defi-donut-win="30d">' + escHtml(fmtWinBadgeLocalized('30d')) + '</button>' +
                '<button type="button" class="seg-btn ' + (dDonutWin === '90d' ? 'active' : '') + '" data-defi-donut-win="90d">' + escHtml(fmtWinBadgeLocalized('90d')) + '</button>' +
                '<button type="button" class="seg-btn ' + (dDonutWin === '180d' ? 'active' : '') + '" data-defi-donut-win="180d">' + escHtml(fmtWinBadgeLocalized('180d')) + '</button>' +
                '<button type="button" class="seg-btn ' + (dDonutWin === '360d' ? 'active' : '') + '" data-defi-donut-win="360d">' + escHtml(fmtWinBadgeLocalized('360d')) + '</button>' +
                '<button type="button" class="seg-btn ' + (dDonutWin === 'all' ? 'active' : '') + '" data-defi-donut-win="all">' + escHtml(fmtWinBadgeLocalized('all')) + '</button>' +
              '</div>' +
              '<div class="seg-toggle" role="group" aria-label="DeFi donut scope" id="defi-donut-mode-toggle">' +
                '<button type="button" class="seg-btn ' + (!exclLz ? 'active' : '') + '" data-defi-donut-mode="all">' + escHtml(t('defi.donutModeAll')) + '</button>' +
                '<button type="button" class="seg-btn ' + (exclLz ? 'active' : '') + '" data-defi-donut-mode="excl_layerzero">' + escHtml(t('defi.donutModeExcl')) + '</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="donut-frame">' +
          '<div class="donut-svg-wrap">' +
            window.IOTA_CHARTS.renderRealWorldDonutChart(defiDonutSlices, {
              total: defiDonutTotal,
              centerTop: t(exclLz ? 'defi.donutCenterExcl' : 'defi.donutCenterAll', { winLabel: dDonutWinLabel }),
              centerSub: t('defi.donutActiveCount', { n: defiDonutSlices.length }),
              clickNote: t('realworld.donutClickNote')
            }) +
          '</div>' +
          '<div class="table-wrap">' +
            (defiTableSlices.length
              ? '<table class="donut-legend-table" id="defi-donut-table">' +
                  '<thead><tr>' +
                    '<th class="sortable" data-defi-sort="name">' + escHtml(t('realworld.donutColProject')) + sortIndHtml(STATE.defiDonutSortCol, STATE.defiDonutSortDir, 'name') + '</th>' +
                    '<th class="sortable" data-defi-sort="tx" style="text-align:right;">' + escHtml(t('realworld.donutColTx', { winLabel: dDonutWinLabel })) + sortIndHtml(STATE.defiDonutSortCol, STATE.defiDonutSortDir, 'tx') + '</th>' +
                    '<th class="sortable" data-defi-sort="share" style="text-align:right;">' + escHtml(t('realworld.donutColShare')) + sortIndHtml(STATE.defiDonutSortCol, STATE.defiDonutSortDir, 'share') + '</th>' +
                    '<th class="sortable" data-defi-sort="gas" style="text-align:right;">' + escHtml(t('defi.donutColGas', { gasLabel: dDonutWinLabel })) + sortIndHtml(STATE.defiDonutSortCol, STATE.defiDonutSortDir, 'gas') + '</th>' +
                    '<th>' + escHtml(t('realworld.donutColSplit')) + '</th>' +
                  '</tr></thead>' +
                  '<tbody>' +
                    defiTableSlices.map(function (s) {
                      const shareStr = s.sharePct > 0 && s.sharePct < 0.01 ? '<0.01%' : fmtDec(s.sharePct, 2) + '%';
                      return (
                        '<tr data-entity-id="' + escHtml(s.id) + '">' +
                          '<td><div style="display:flex;align-items:center;">' +
                            '<span class="donut-dot" style="background:' + s.color + ';"></span>' +
                            '<span style="font-weight:500;">' + escHtml(s.name) + '</span>' +
                            '<span class="details-cue">' + escHtml(t('realworld.detailsCue')) + '</span>' +
                          '</div></td>' +
                          '<td class="mono nowrap" style="text-align:right;font-weight:500;">' + fmtInt(s.tx) + '</td>' +
                          '<td class="mono nowrap" style="text-align:right;color:#4A4A4A;">' + shareStr + '</td>' +
                          '<td class="mono nowrap c-ochre" style="text-align:right;font-size:12px;">' + escHtml(fmtBurnIota(s.gas)) + '</td>' +
                          '<td class="mono nowrap tip-trigger" tabindex="0" style="font-size:11px;color:#737373;"' + buildTipAttrs(s.tip.title, s.tip.rows, s.tip.note) + '>' + escHtml(s.splitNote) + '</td>' +
                        '</tr>'
                      );
                    }).join('') +
                  '</tbody></table>'
              : '<div class="mono c-muted" style="padding:20px 0;">' + escHtml(t('defi.donutEmpty')) + '</div>') +
          '</div>' +
        '</div>' +
        '<div class="mono c-muted" style="font-size:11px;margin-top:12px;line-height:1.5;">' + escHtml(t('defi.donutNote')) + '</div>' +
      '</div>';

    // [ 01C ] Wave-3 Protocol Deep-Dive Accordions (Pools 14, Virtue 4 vaults + VUSD depeg, LST, Echo iBTC)
    const dd = STATE.data.defi_deep_dive || null;
    let defiDeepDiveSection = '';
    let usdt0BridgeSection = '';
    let emergingEcoSection = '';

    if (dd) {
      const pf = dd.pools_finance || {};
      const pfPools = pf.pools || [];
      const pfSwap = pf.swap_volume_30d || {};
      const vm = dd.virtue_money || {};
      const vmVaults = vm.vaults || [];
      const vmSp = vm.stability_pool || {};
      const vmPeg = vm.vusd_peg_audit || {};
      const lst = dd.lst_comparison || {};
      const lstProtos = lst.protocols || [];
      const ibtc = dd.echo_ibtc || {};
      const acc = STATE.defiAccOpen || {};

      function fmtResAmt(n) {
        const v = Number(n || 0);
        if (v >= 1e6) return (v / 1e6).toFixed(2) + 'M';
        if (v >= 1e3) return (v / 1e3).toFixed(1) + 'K';
        if (v >= 1) return fmtDec(v, 2);
        return v > 0 ? v.toFixed(4) : '0';
      }

      const lstCombTvl = lstProtos.reduce(function (a, p) { return a + Number(p.tvl_usd || 0); }, 0);
      const lstCombHolders = lstProtos.reduce(function (a, p) { return a + Number(p.wallet_holders_gt0 || 0); }, 0);

      defiDeepDiveSection =
        '<div class="section-block" id="section-defi-deepdive">' +
          '<div class="sec-head">' +
            '<div>' +
              '<div class="sec-kicker">' + escHtml(t('defi.ddKicker')) + '</div>' +
              '<h2 class="sec-title">' + escHtml(t('defi.ddTitle')) + '</h2>' +
            '</div>' +
          '</div>' +
          '<div class="defi-acc-stack">' +

            /* Accordion 1: Pools Finance */
            '<div class="defi-accordion" id="defi-acc-pools">' +
              '<button type="button" class="defi-acc-btn" data-defi-acc="pools" aria-expanded="' + (acc.pools ? 'true' : 'false') + '">' +
                '<div class="defi-acc-left">' +
                  '<div class="defi-acc-title"><span>' + escHtml(t('defi.ddPoolsTitle', { n: pf.total_pools || pfPools.length })) + '</span><span class="tag-badge tag-verified">' + escHtml(t('parity.badgeDirectRpc')) + '</span></div>' +
                  '<div class="defi-acc-sub">' + escHtml(t('defi.ddPoolsSub')) + '</div>' +
                '</div>' +
                '<div class="defi-acc-right">' +
                  '<span class="defi-acc-metric">' + escHtml(t('defi.ddPoolsMeta', { mtm: fmtCompactUsd(pf.mtm_tvl_usd), vol: fmtCompactUsd(pfSwap.total_volume_usd_30d), swaps: fmtInt(pfSwap.total_swaps_30d) })) + '</span>' +
                  '<span class="defi-acc-chev" aria-hidden="true">' + (acc.pools ? '−' : '+') + '</span>' +
                '</div>' +
              '</button>' +
              '<div class="defi-acc-body" id="defi-acc-body-pools"' + (acc.pools ? '' : ' hidden') + '>' +
                '<div class="defi-val-strip-3">' +
                  '<div class="defi-val-cell">' +
                    '<div class="win-kpi-label">' + escHtml(t('defi.ddPoolsValDl')) + '</div>' +
                    '<div class="win-kpi-val" style="font-size:19px;">' + escHtml(fmtUsd(pf.defillama_tvl_usd, 0)) + '</div>' +
                    '<div class="win-kpi-sub">DefiLlama API baseline</div>' +
                  '</div>' +
                  '<div class="defi-val-cell" style="border-left:2px solid #15803D;">' +
                    '<div class="win-kpi-label">' + escHtml(t('defi.ddPoolsValMtm')) + '</div>' +
                    '<div class="win-kpi-val c-emerald" style="font-size:19px;">' + escHtml(fmtUsd(pf.mtm_tvl_usd, 0)) + '</div>' +
                    '<div class="win-kpi-sub">' + escHtml(t('defi.ddPoolsValMtmSub', { omit: fmtCompactUsd(pf.omitted_vs_defillama_mtm_usd), spot: fmtDec(pf.vusd_amm_spot_price_usd, 4) })) + '</div>' +
                  '</div>' +
                  '<div class="defi-val-cell">' +
                    '<div class="win-kpi-label">' + escHtml(t('defi.ddPoolsValPar')) + '</div>' +
                    '<div class="win-kpi-val c-ochre" style="font-size:19px;">' + escHtml(fmtUsd(pf.par_tvl_usd, 0)) + '</div>' +
                    '<div class="win-kpi-sub">' + escHtml(t('defi.ddPoolsValParSub', { depeg: fmtDec(Math.abs(pf.vusd_depeg_pct || 40.7), 1) })) + '</div>' +
                  '</div>' +
                '</div>' +
                '<div class="table-wrap">' +
                  '<table class="swiss-table compact-table" id="defi-pools14-table">' +
                    '<thead><tr>' +
                      '<th>' + escHtml(t('defi.ddColPair')) + '</th>' +
                      '<th>' + escHtml(t('defi.ddColReserves')) + '</th>' +
                      '<th class="num-col">' + escHtml(t('defi.ddColMtm')) + '</th>' +
                      '<th class="num-col">' + escHtml(t('defi.ddColSwaps')) + '</th>' +
                      '<th class="num-col">' + escHtml(t('defi.ddColVol')) + '</th>' +
                      '<th class="num-col">' + escHtml(t('defi.ddColSpot')) + '</th>' +
                      '<th class="num-col">' + escHtml(t('defi.ddColFee')) + '</th>' +
                      '<th class="num-col">EXPLORER</th>' +
                    '</tr></thead>' +
                    '<tbody>' +
                      pfPools.map(function (pl) {
                        const pegDev = pl.peg_deviation_pct != null ? Number(pl.peg_deviation_pct) : null;
                        const pegCls = pegDev != null && Math.abs(pegDev) > 5 ? 'c-red' : 'c-sec';
                        return (
                          '<tr>' +
                            '<td class="nowrap"><strong style="font-weight:500;">' + escHtml(pl.pair) + '</strong>' + (pl.is_stable ? ' <span class="tag-badge tag-watch">STABLE</span>' : '') + '</td>' +
                            '<td class="mono c-sec nowrap" style="font-size:11px;">' + escHtml(fmtResAmt(pl.reserve_a) + ' ' + pl.coin_a_symbol + ' / ' + fmtResAmt(pl.reserve_b) + ' ' + pl.coin_b_symbol) + '</td>' +
                            '<td class="num-col mono nowrap" style="font-weight:500;">' + escHtml(fmtUsd(pl.mtm_tvl_usd, 0)) + '</td>' +
                            '<td class="num-col mono nowrap">' + fmtInt(pl.swaps_30d) + '</td>' +
                            '<td class="num-col mono nowrap c-cobalt">' + escHtml(fmtUsd(pl.volume_30d_usd, 0)) + '</td>' +
                            '<td class="num-col mono nowrap ' + pegCls + '" style="font-size:11px;">' + escHtml(pl.spot_price_label || '—') + (pegDev != null ? ' (' + (pegDev > 0 ? '+' : '') + fmtDec(pegDev, 1) + '%)' : '') + '</td>' +
                            '<td class="num-col mono nowrap c-sec">' + fmtDec(pl.trade_fee_pct, 2) + '%</td>' +
                            '<td class="num-col nowrap"><a class="iotascan-pill" href="' + escHtml(pl.iotascan_url || ('https://iotascan.com/mainnet/object/' + pl.pool_id)) + '" target="_blank" rel="noopener noreferrer">iotascan ↗</a></td>' +
                          '</tr>'
                        );
                      }).join('') +
                    '</tbody>' +
                  '</table>' +
                '</div>' +
              '</div>' +
            '</div>' +

            /* Accordion 2: Virtue Money */
            '<div class="defi-accordion" id="defi-acc-virtue">' +
              '<button type="button" class="defi-acc-btn" data-defi-acc="virtue" aria-expanded="' + (acc.virtue ? 'true' : 'false') + '">' +
                '<div class="defi-acc-left">' +
                  '<div class="defi-acc-title"><span>' + escHtml(t('defi.ddVirtueTitle')) + '</span><span class="tag-badge tag-red">' + escHtml(t('parity.badgeVusdDepeg')) + '</span></div>' +
                  '<div class="defi-acc-sub">' + escHtml(t('defi.ddVirtueSub')) + '</div>' +
                '</div>' +
                '<div class="defi-acc-right">' +
                  '<span class="defi-acc-metric">' + escHtml(t('defi.ddVirtueMeta', { col: fmtCompactUsd(vm.total_collateral_tvl_usd), cr: fmtDec(vm.aggregate_cr_pct, 1), spot: fmtDec(vmPeg.amm_spot_price_usd, 4) })) + '</span>' +
                  '<span class="defi-acc-chev" aria-hidden="true">' + (acc.virtue ? '−' : '+') + '</span>' +
                '</div>' +
              '</button>' +
              '<div class="defi-acc-body" id="defi-acc-body-virtue"' + (acc.virtue ? '' : ' hidden') + '>' +
                '<div class="depeg-alert-box">' +
                  '<div class="depeg-alert-title">' + escHtml(t('defi.ddVirtueAlertTitle')) + '</div>' +
                  '<div>' + escHtml(t('defi.ddVirtueAlertBody', {
                    supply: fmtCompactUsd(vmPeg.treasury_cap_supply_usd),
                    debt: fmtCompactUsd(vmPeg.active_vault_debt_usd),
                    gap: fmtCompactUsd(vmPeg.unbacked_supply_gap_usd),
                    wallet: shortAddr(vmPeg.incident_wallet_address),
                    held: fmtCompactUsd(vmPeg.incident_wallet_vusd_usd),
                    share: fmtDec(vmPeg.incident_wallet_share_pct, 1),
                    spot: fmtDec(vmPeg.amm_spot_price_usd, 4),
                    depeg: fmtDec(Math.abs(vmPeg.depeg_pct || 40.7), 1)
                  })) + '</div>' +
                '</div>' +
                '<div class="table-wrap">' +
                  '<table class="swiss-table compact-table" id="defi-virtue-vaults-table">' +
                    '<thead><tr>' +
                      '<th>' + escHtml(t('defi.ddVColAsset')) + '</th>' +
                      '<th class="num-col">' + escHtml(t('defi.ddVColAmount')) + '</th>' +
                      '<th class="num-col">' + escHtml(t('defi.ddVColVal')) + '</th>' +
                      '<th class="num-col">' + escHtml(t('defi.ddVColDebt')) + '</th>' +
                      '<th class="num-col">' + escHtml(t('defi.ddVColCr')) + '</th>' +
                      '<th class="num-col">' + escHtml(t('defi.ddVColPos')) + '</th>' +
                      '<th class="num-col">EXPLORER</th>' +
                    '</tr></thead>' +
                    '<tbody>' +
                      vmVaults.map(function (v) {
                        const crBadge = v.is_under_mcr
                          ? '<span class="tag-badge tag-red">' + escHtml(t('defi.ddUnderMcr', { cr: fmtDec(v.cr_pct, 1), mcr: fmtInt(v.min_cr_pct) })) + '</span>'
                          : '<span class="mono c-emerald" style="font-weight:500;">' + fmtDec(v.cr_pct, 1) + '% <span class="c-muted" style="font-weight:400;">(min ' + fmtInt(v.min_cr_pct) + '%)</span></span>';
                        return (
                          '<tr>' +
                            '<td class="nowrap"><strong>' + escHtml(v.asset) + '</strong>' + (v.is_cap_paused ? ' <span class="tag-badge tag-pending">CAP PAUSED</span>' : '') + '</td>' +
                            '<td class="num-col mono nowrap">' + escHtml(fmtResAmt(v.amount) + ' ' + v.asset) + '</td>' +
                            '<td class="num-col mono nowrap" style="font-weight:500;">' + escHtml(fmtUsd(v.value_usd, 0)) + '</td>' +
                            '<td class="num-col mono nowrap">' + escHtml(fmtUsd(v.vusd_minted_usd, 0)) + '</td>' +
                            '<td class="num-col nowrap">' + crBadge + '</td>' +
                            '<td class="num-col mono nowrap">' + fmtInt(v.open_positions) + '</td>' +
                            '<td class="num-col nowrap"><a class="iotascan-pill" href="' + escHtml(v.iotascan_url || '#') + '" target="_blank" rel="noopener noreferrer">iotascan ↗</a></td>' +
                          '</tr>'
                        );
                      }).join('') +
                    '</tbody>' +
                  '</table>' +
                '</div>' +
                '<div class="stability-strip">' +
                  '<div>' +
                    '<div class="mono c-cobalt" style="font-size:11px;font-weight:600;letter-spacing:0.05em;margin-bottom:2px;">' + escHtml(t('defi.ddStabilityTitle')) + '</div>' +
                    '<div>' + escHtml(t('defi.ddStabilityBody', {
                      face: fmtCompactUsd(vmSp.vusd_balance_face_usd),
                      mtm: fmtCompactUsd(vmSp.vusd_balance_mtm_usd),
                      spot: fmtDec(vmPeg.amm_spot_price_usd, 4),
                      pos: fmtInt(vmSp.positions_count),
                      fee: fmtDec(vmSp.fee_rate_pct, 1),
                      reb: fmtDec(vmSp.rebate_rate_pct, 1)
                    })) + '</div>' +
                  '</div>' +
                  (vmSp.iotascan_url ? '<a class="iotascan-pill" href="' + escHtml(vmSp.iotascan_url) + '" target="_blank" rel="noopener noreferrer">StabilityPool ↗</a>' : '') +
                '</div>' +
              '</div>' +
            '</div>' +

            /* Accordion 3: Swirl vs TokenLabs LST Comparison */
            '<div class="defi-accordion" id="defi-acc-lst">' +
              '<button type="button" class="defi-acc-btn" data-defi-acc="lst" aria-expanded="' + (acc.lst ? 'true' : 'false') + '">' +
                '<div class="defi-acc-left">' +
                  '<div class="defi-acc-title"><span>' + escHtml(t('defi.ddLstTitle')) + '</span><span class="tag-badge tag-cobalt">' + escHtml(t('parity.badgeLstYield')) + '</span></div>' +
                  '<div class="defi-acc-sub">' + escHtml(t('defi.ddLstSub', { nativeApy: fmtDec(lst.native_staking_apy_pct || 11.53, 2) })) + '</div>' +
                '</div>' +
                '<div class="defi-acc-right">' +
                  '<span class="defi-acc-metric">' + escHtml(t('defi.ddLstMeta', { tvl: fmtCompactUsd(lstCombTvl), holders: fmtInt(lstCombHolders) })) + '</span>' +
                  '<span class="defi-acc-chev" aria-hidden="true">' + (acc.lst ? '−' : '+') + '</span>' +
                '</div>' +
              '</button>' +
              '<div class="defi-acc-body" id="defi-acc-body-lst"' + (acc.lst ? '' : ' hidden') + '>' +
                '<div class="table-wrap">' +
                  '<table class="swiss-table compact-table" id="defi-lst-table">' +
                    '<thead><tr>' +
                      '<th>' + escHtml(t('defi.ddLstColProto')) + '</th>' +
                      '<th>' + escHtml(t('defi.ddLstColLaunch')) + '</th>' +
                      '<th class="num-col">' + escHtml(t('defi.ddLstColRate')) + '</th>' +
                      '<th class="num-col">' + escHtml(t('defi.ddLstColPeg')) + '</th>' +
                      '<th class="num-col">' + escHtml(t('defi.ddLstColApy')) + '</th>' +
                      '<th class="num-col">' + escHtml(t('defi.ddLstColFee')) + '</th>' +
                      '<th class="num-col">' + escHtml(t('defi.ddLstColTvl')) + '</th>' +
                      '<th class="num-col">' + escHtml(t('defi.ddLstColVirtue')) + '</th>' +
                    '</tr></thead>' +
                    '<tbody>' +
                      lstProtos.map(function (lp) {
                        const sp = Number(lp.vs_native_apy_spread_pct || 0);
                        const spCls = sp >= 0 ? 'c-emerald' : 'c-ochre';
                        return (
                          '<tr>' +
                            '<td class="nowrap"><strong>' + escHtml(lp.name) + ' (' + escHtml(lp.symbol) + ')</strong><div class="mono c-muted" style="font-size:11px;">' + escHtml(fmtCompactIota(lp.underlying_iota, false)) + '</div></td>' +
                            '<td class="mono c-sec nowrap">' + escHtml(lp.launch_date_utc) + ' (' + fmtInt(lp.days_live) + 'd)</td>' +
                            '<td class="num-col mono nowrap">' + fmtDec(lp.exchange_rate_iota, 4) + ' IOTA</td>' +
                            '<td class="num-col mono nowrap c-sec">' + (lp.amm_peg_deviation_pct > 0 ? '+' : '') + fmtDec(lp.amm_peg_deviation_pct, 2) + '%</td>' +
                            '<td class="num-col mono nowrap ' + spCls + '" style="font-weight:600;">' + fmtDec(lp.implied_apy_since_launch_pct, 2) + '% <span style="font-weight:400;font-size:11px;">(' + (sp >= 0 ? '+' : '') + fmtDec(sp, 2) + '%)</span></td>' +
                            '<td class="num-col mono nowrap">' + fmtDec(lp.base_reward_fee_pct, 0) + '%</td>' +
                            '<td class="num-col mono nowrap">' + escHtml(fmtCompactUsd(lp.tvl_usd)) + ' · ' + fmtInt(lp.wallet_holders_gt0) + '</td>' +
                            '<td class="num-col mono nowrap">' + fmtDec(lp.virtue_vault_supply_share_pct, 1) + '%</td>' +
                          '</tr>'
                        );
                      }).join('') +
                    '</tbody>' +
                  '</table>' +
                '</div>' +
              '</div>' +
            '</div>' +

            /* Accordion 4: Echo iBTC Bridge Status Alert */
            '<div class="defi-accordion" id="defi-acc-ibtc">' +
              '<button type="button" class="defi-acc-btn" data-defi-acc="ibtc" aria-expanded="' + (acc.ibtc ? 'true' : 'false') + '">' +
                '<div class="defi-acc-left">' +
                  '<div class="defi-acc-title"><span>' + escHtml(t('defi.ddIbtcTitle')) + '</span><span class="tag-badge tag-red">' + escHtml(t('defi.ddIbtcBadge')) + '</span></div>' +
                  '<div class="defi-acc-sub">' + escHtml(t('defi.ddIbtcSub')) + '</div>' +
                '</div>' +
                '<div class="defi-acc-right">' +
                  '<span class="defi-acc-metric">' + escHtml(t('defi.ddIbtcMeta', { supply: fmtDec(ibtc.supply_ibtc, 4), usd: fmtUsd(ibtc.supply_usd, 0), holders: fmtInt(ibtc.wallet_holders_gt0) })) + '</span>' +
                  '<span class="defi-acc-chev" aria-hidden="true">' + (acc.ibtc ? '−' : '+') + '</span>' +
                '</div>' +
              '</button>' +
              '<div class="defi-acc-body" id="defi-acc-body-ibtc"' + (acc.ibtc ? '' : ' hidden') + '>' +
                '<div class="ibtc-frozen-box">' +
                  '<div class="depeg-alert-title">⚠ ' + escHtml(t('defi.ddIbtcBadge')) + '</div>' +
                  '<div style="font-size:12.5px;color:#333333;line-height:1.55;">' + escHtml(t('defi.ddIbtcBody', {
                    frozen: fmtUtcStamp(ibtc.frozen_since_utc),
                    lastClaim: fmtDateOnly(ibtc.last_claim_utc),
                    claims: fmtInt(ibtc.claims_count_all),
                    lastWdr: fmtDateOnly(ibtc.last_withdraw_utc),
                    wdrs: fmtInt(ibtc.withdraws_count_all),
                    vShare: fmtDec(ibtc.virtue_vault_share_pct, 1),
                    vAmt: fmtDec(ibtc.virtue_vault_ibtc, 4)
                  })) + '</div>' +
                '</div>' +
              '</div>' +
            '</div>' +

          '</div>' +
        '</div>';

      // [ 02B ] USDT0 LayerZero OFT Bridge Flow Panel
      const ub = dd.usdt0_bridge || null;
      if (ub) {
        const bWin = STATE.bridgeWin || '90d';
        const bWinLbl = winDisplayLabel(bWin);
        const bw = (ub.windows && ub.windows[bWin]) || (ub.windows && ub.windows.all) || {};
        const bridgeDays = bWin === '30d' ? 30 : bWin === '90d' ? 90 : null;
        const netCls = Number(bw.net_usd || 0) >= 0 ? 'c-emerald' : 'c-red';
        const bridgeSvg = (window.IOTA_CHARTS && typeof window.IOTA_CHARTS.renderBridgeNetflowChart === 'function')
          ? window.IOTA_CHARTS.renderBridgeNetflowChart(ub, { lang: STATE.lang, windowDays: bridgeDays })
          : '';
        usdt0BridgeSection =
          '<div class="section-block" id="defi-usdt0-bridge">' +
            '<div class="sec-head">' +
              '<div>' +
                '<div class="sec-kicker">' + escHtml(t('defi.brKicker')) + '</div>' +
                '<h2 class="sec-title">' + escHtml(t('defi.brTitle')) + '</h2>' +
              '</div>' +
              '<div class="sec-right controls-row">' +
                '<span class="tag-badge tag-cobalt">' + escHtml(t('defi.brEthBadge')) + '</span>' +
                '<div class="seg-toggle seg-toggle-sm" role="group" aria-label="USDT0 bridge window" id="defi-bridge-win-toggle">' +
                  '<button type="button" class="seg-btn ' + (bWin === '30d' ? 'active' : '') + '" data-bridge-win="30d">' + escHtml(fmtWinBadgeLocalized('30d')) + '</button>' +
                  '<button type="button" class="seg-btn ' + (bWin === '90d' ? 'active' : '') + '" data-bridge-win="90d">' + escHtml(fmtWinBadgeLocalized('90d')) + '</button>' +
                  '<button type="button" class="seg-btn ' + (bWin === 'all' ? 'active' : '') + '" data-bridge-win="all">' + escHtml(fmtWinBadgeLocalized('all')) + '</button>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="scorecard-grid-4" style="margin-bottom:20px;">' +
              '<div class="score-card accent-cobalt">' +
                '<div class="score-kicker">' + escHtml(t('defi.brKpiSupply')) + '</div>' +
                '<div class="score-val c-cobalt">' + escHtml(fmtCompactUsd(ub.live_supply_usd)) + '</div>' +
                '<div class="score-sub">' + escHtml(t('defi.brKpiSupplySub', { rmShare: fmtDec(ub.real_markets_vault_share_pct, 1), holders: fmtInt(ub.wallet_holders_gt0), nonDust: fmtInt(ub.wallet_holders_non_dust) })) + '</div>' +
              '</div>' +
              '<div class="score-card accent-emerald">' +
                '<div class="score-kicker">' + escHtml(t('defi.brKpiIn', { win: bWinLbl })) + '</div>' +
                '<div class="score-val c-emerald">+' + escHtml(fmtCompactUsd(bw.in_usd)) + '</div>' +
                '<div class="score-sub">' + escHtml(t('defi.brKpiInSub', { tx: fmtInt(bw.in_tx) })) + '</div>' +
              '</div>' +
              '<div class="score-card">' +
                '<div class="score-kicker">' + escHtml(t('defi.brKpiOut', { win: bWinLbl })) + '</div>' +
                '<div class="score-val c-red">-' + escHtml(fmtCompactUsd(bw.out_usd)) + '</div>' +
                '<div class="score-sub">' + escHtml(t('defi.brKpiOutSub', { tx: fmtInt(bw.out_tx) })) + '</div>' +
              '</div>' +
              '<div class="score-card accent-teal">' +
                '<div class="score-kicker">' + escHtml(t('defi.brKpiNet', { win: bWinLbl })) + '</div>' +
                '<div class="score-val ' + netCls + '">' + (Number(bw.net_usd || 0) >= 0 ? '+' : '') + escHtml(fmtCompactUsd(bw.net_usd)) + '</div>' +
                '<div class="score-sub">' + escHtml(t('defi.brKpiNetSub')) + '</div>' +
              '</div>' +
            '</div>' +
            '<div class="chart-card">' +
              '<div class="tier2-top">' +
                '<div class="mono" style="font-size:11px;letter-spacing:0.05em;color:#737373;">' + escHtml(t('defi.brChartTitle', { win: bWinLbl })) + '</div>' +
              '</div>' +
              bridgeSvg +
              '<div class="chart-footnote"><span>' + escHtml(t('defi.brChartNote')) + '</span></div>' +
            '</div>' +
          '</div>';
      }

      // [ 02C ] Emerging DeFi & Ecosystem Pulse (IOTA Names .iota + 5 Protocols)
      const em = dd.emerging_ecosystem || null;
      const ecoNames = STATE.data.ecosystem_iota_names || (em && em.iota_names) || null;
      if (em) {
        const names = Object.assign({}, em.iota_names || {}, ecoNames || {});
        const emProtos = em.protocols || [];
        emergingEcoSection =
          '<div class="section-block" id="defi-emerging-ecosystem">' +
            '<div class="sec-head">' +
              '<div>' +
                '<div class="sec-kicker">' + escHtml(t('defi.emKicker')) + '</div>' +
                '<h2 class="sec-title">' + escHtml(t('defi.emTitle')) + '</h2>' +
              '</div>' +
              '<div class="sec-right"><button type="button" class="cta-btn cta-btn-sm" data-route-hash="#ecosystem/iota-names" data-origin-tab="defi">' + escHtml(t('defi.hubNamesTitle')) + ' →</button></div>' +
            '</div>' +
            '<div class="emerging-layout">' +
              '<div class="iota-names-card">' +
                '<div class="emerging-proto-head">' +
                  '<div>' +
                    '<div class="emerging-proto-name" style="font-size:15px;">' + escHtml(t('defi.emNamesTitle')) + '</div>' +
                    '<div class="proto-sub">' + escHtml(t('defi.emNamesSub')) + '</div>' +
                  '</div>' +
                  '<button type="button" class="cta-btn cta-btn-sm" data-route-hash="#ecosystem/iota-names" data-origin-tab="defi">' + escHtml(t('defi.hubOpenPage')) + '</button>' +
                '</div>' +
                '<div class="iota-names-kpis">' +
                  '<div class="iota-names-cell"><div class="win-kpi-label">' + escHtml(t('defi.emNamesActive')) + '</div><div class="mono c-cobalt" style="font-size:18px;font-weight:600;">' + fmtInt(names.active_total || names.active_names) + '</div></div>' +
                  '<div class="iota-names-cell"><div class="win-kpi-label">' + escHtml(t('defi.emNamesRegs')) + '</div><div class="mono" style="font-size:18px;font-weight:600;">' + fmtInt(names.user_register_txs) + '</div></div>' +
                  '<div class="iota-names-cell"><div class="win-kpi-label">' + escHtml(t('defi.emNamesRenews')) + '</div><div class="mono c-emerald" style="font-size:18px;font-weight:600;">' + fmtInt(names.renewal_txs) + '</div></div>' +
                  '<div class="iota-names-cell"><div class="win-kpi-label">' + escHtml(t('defi.emNamesUpdates')) + '</div><div class="mono" style="font-size:18px;font-weight:600;">' + fmtInt(names.target_address_set_events) + '</div></div>' +
                '</div>' +
                '<div class="mono c-muted" style="font-size:11px;letter-spacing:0.05em;margin-bottom:4px;">' + escHtml(t('defi.emNamesSparkLbl')) + '</div>' +
                renderIotaNamesMonthlySpark(names.monthly_series || []) +
              '</div>' +
              '<div class="emerging-proto-grid">' +
                emProtos.map(function (ep) {
                  const hasDossier = Boolean(findEntityRecord(ep.id));
                  const statusCls = ep.status === 'watchlist_early_prototype' ? 'tag-watch' : (ep.status === 'verified_live_shared_rail' ? 'tag-shared' : 'tag-verified');
                  const statusLbl = ep.status === 'watchlist_early_prototype' ? 'WATCHLIST' : (ep.status === 'verified_live_shared_rail' ? 'SHARED RAIL' : t('parity.verifiedLive'));
                  const pkgUrl = ep.gate_state && ep.gate_state.iotascan_url
                    ? ep.gate_state.iotascan_url
                    : (ep.packages && ep.packages[0] ? 'https://iotascan.com/mainnet/object/' + ep.packages[0] : null);
                  const gateLine = ep.gate_state
                    ? '<div class="mono c-cobalt" style="font-size:11px;">' + escHtml(t('defi.emGateApproved', {
                        n: fmtInt(ep.gate_state.approved_count),
                        paid: fmtCompactIota(ep.gate_state.approved_amount_iota, false),
                        res: fmtCompactIota(ep.gate_state.reserve_iota, false)
                      })) + '</div>'
                    : '';
                  return (
                    '<div class="emerging-proto-card ' + (hasDossier ? 'is-clickable' : '') + '"' + (hasDossier ? ' tabindex="0" data-entity-id="' + escHtml(ep.id) + '"' : '') + '>' +
                      '<div>' +
                        '<div class="emerging-proto-head">' +
                          '<div class="emerging-proto-name">' + escHtml(ep.name) + '</div>' +
                          '<span class="tag-badge ' + statusCls + '">' + escHtml(statusLbl) + '</span>' +
                        '</div>' +
                        '<div class="mono c-muted" style="font-size:11px;margin:2px 0 6px;">' + escHtml(ep.category) + '</div>' +
                        '<div class="emerging-proto-desc">' + escHtml(ep.summary) + '</div>' +
                        gateLine +
                      '</div>' +
                      '<div class="emerging-proto-foot">' +
                        '<span><strong>' + fmtInt(ep.tx_all) + ' TX</strong> (30D: ' + fmtInt(ep.tx_30d) + ')</span>' +
                        (pkgUrl ? '<a class="iotascan-pill" href="' + escHtml(pkgUrl) + '" target="_blank" rel="noopener noreferrer" data-stop-prop="1">iotascan ↗</a>' : '') +
                      '</div>' +
                    '</div>'
                  );
                }).join('') +
              '</div>' +
            '</div>' +
          '</div>';
      }
    }

    const defiOpenerHtml = renderSplitOpener({
      id: 'defi-split-opener',
      kicker: t('defi.s1Kicker'),
      title: t('defi.s1Title'),
      intro: t('w7.opDefiIntro'),
      facts: [
        { label: t('w7.ed3M1Lbl'), val: fmtCompactUsd(adjL1), sub: t('parity.opDefiVsDl', { gap: fmtDec(df.defillama_tvl_gap_pct, 0) }), cls: 'c-cobalt' },
        { label: t('w7.ed3M2Lbl'), val: fmtCompactUsd(lstTvl), sub: t('parity.opDefi4Lsts'), cls: 'c-teal' },
        { label: t('parity.opDefiStablecoins'), val: fmtCompactUsd(stables.combined_tracked_stablecoins_usd), sub: t('parity.opDefiUsdt0VusdRpc'), cls: 'c-ink' }
      ],
      chartKind: 'defi',
      htrId: 'defi-main',
      htrTake: t('w7.htr.defiTake'),
      htrBody: t('w7.htr.defiBody'),
      actionsHtml: '<button type="button" class="cta-btn cta-btn-sm" id="btn-open-real-markets-defi" data-open-real-markets="defi">' + escHtml(t('defi.rmForensicsCta')) + '</button>'
    });

    const defiDerivsBodyHtml =
      '<div id="defi-sec-derivatives">' +
        '<div class="scorecard-grid-4" style="margin-bottom:22px;">' +
          '<div class="score-card"><div class="score-kicker">' + escHtml(t('defi.mCard1')) + '</div><div class="score-val">$' + Number(mk.spot_reference_price_usd).toFixed(5) + '</div><div class="score-sub">' + escHtml(t('defi.mCard1Sub', { chg: fmtDec(refChg, 2) })) + '</div></div>' +
          '<div class="score-card accent-cobalt"><div class="score-kicker">' + escHtml(t('defi.mCard2')) + '</div><div class="score-val c-cobalt">' + escHtml(fmtCompactIota(totalOiIota, false)) + '</div><div class="score-sub">' + escHtml(t('defi.mCard2Sub', { usd: fmtCompactUsd(ag.total_tracked_perp_oi_usd) })) + '</div></div>' +
          '<div class="score-card accent-teal"><div class="score-kicker">' + escHtml(t('defi.mCard3')) + '</div><div class="score-val">' + escHtml(fmtCompactUsd(ag.total_tracked_spot_volume_24h_usd + ag.total_tracked_perp_volume_24h_usd)) + '</div><div class="score-sub">' + escHtml(t('defi.mCard3Sub', { spot: fmtCompactUsd(ag.total_tracked_spot_volume_24h_usd), perp: fmtCompactUsd(ag.total_tracked_perp_volume_24h_usd) })) + '</div></div>' +
          '<div class="score-card accent-ochre"><div class="score-kicker">' + escHtml(t('defi.mCard4')) + '</div><div class="score-val ' + (ag.oi_weighted_funding_rate_8h_pct < 0 ? 'c-ochre' : 'c-emerald') + '">' + (ag.oi_weighted_funding_rate_8h_pct > 0 ? '+' : '') + fmtDec(ag.oi_weighted_funding_rate_8h_pct, 4) + '%</div><div class="score-sub">' + escHtml(t('defi.mCard4Sub', { ann: fmtDec(oiAnnFunding, 1) })) + '</div></div>' +
        '</div>' +
        '<div class="table-wrap">' +
          '<table class="swiss-table">' +
            '<thead><tr>' +
              '<th>' + escHtml(t('defi.colVenue')) + '</th>' +
              '<th>' + escHtml(t('defi.colScope')) + '</th>' +
              '<th class="num-col">' + escHtml(t('defi.colSpotPrice')) + '</th>' +
              '<th class="num-col">' + escHtml(t('defi.colSpotVol')) + '</th>' +
              '<th class="num-col">' + escHtml(t('defi.colPerpVol')) + '</th>' +
              '<th class="num-col">' + escHtml(t('defi.colOi')) + '</th>' +
              '<th class="num-col">' + escHtml(t('defi.colFunding')) + '</th>' +
            '</tr></thead>' +
            '<tbody>' +
              venueOrder.map(function (vk) {
                const v = mk.venues[vk];
                if (!v) return '';
                const oiShare = totalOiIota > 0 ? ((v.perp_open_interest_iota || 0) / totalOiIota) * 100 : 0;
                const fundCls = (v.funding_rate_8h_pct || 0) >= 0 ? 'c-emerald' : 'c-ochre';
                const spotHtml = v.spot_listed && v.spot_price_usd != null
                  ? '$' + Number(v.spot_price_usd).toFixed(4) + (v.spot_change_24h_pct != null ? ' <span class="' + (v.spot_change_24h_pct < 0 ? 'c-red' : 'c-emerald') + '" style="font-size:11px;">(' + (v.spot_change_24h_pct > 0 ? '+' : '') + fmtDec(v.spot_change_24h_pct, 2) + '%)</span>' : '')
                  : '<span class="c-muted">—</span>';
                return (
                  '<tr>' +
                    '<td style="font-weight:500;">' + escHtml(venueNames[vk]) + '</td>' +
                    '<td><span class="tag-badge ' + (v.spot_listed ? 'tag-verified' : 'tag-watch') + '">' + (v.spot_listed ? 'SPOT + PERP' : 'PERP ONLY') + '</span></td>' +
                    '<td class="num-col mono">' + spotHtml + '</td>' +
                    '<td class="num-col mono">' + (v.spot_listed ? escHtml(fmtUsd(v.spot_volume_24h_usd, 0)) : '<span class="c-muted">—</span>') + '</td>' +
                    '<td class="num-col mono">' + (v.perp_volume_24h_usd != null ? escHtml(fmtUsd(v.perp_volume_24h_usd, 0)) : '<span class="c-muted">—</span>') + '</td>' +
                    '<td class="num-col mono"><div style="font-weight:500;">' + escHtml(fmtIota(v.perp_open_interest_iota, 0)) + '</div><div style="font-size:11px;color:#525252;">' + escHtml(fmtUsd(v.perp_open_interest_usd, 0)) + ' · ' + fmtDec(oiShare, 1) + '%</div></td>' +
                    '<td class="num-col mono ' + fundCls + '"><div>' + ((v.funding_rate_8h_pct || 0) > 0 ? '+' : '') + fmtDec(v.funding_rate_8h_pct, 4) + '%</div><div style="font-size:11px;color:#525252;">(' + ((v.funding_rate_annualized_pct || 0) > 0 ? '+' : '') + fmtDec(v.funding_rate_annualized_pct, 1) + '% ann.)</div></td>' +
                  '</tr>'
                );
              }).join('') +
            '</tbody>' +
            '<tfoot><tr>' +
              '<td colspan="3">' + escHtml(t('defi.totalVenues')) + '</td>' +
              '<td class="num-col mono">' + escHtml(fmtUsd(ag.total_tracked_spot_volume_24h_usd, 0)) + '</td>' +
              '<td class="num-col mono">' + escHtml(fmtUsd(ag.total_tracked_perp_volume_24h_usd, 0)) + '</td>' +
              '<td class="num-col mono">' + escHtml(fmtIota(ag.total_tracked_perp_oi_iota, 0)) + ' <span style="font-weight:400;color:#4A4A4A;">(' + escHtml(fmtUsd(ag.total_tracked_perp_oi_usd, 0)) + ')</span></td>' +
              '<td class="num-col mono">' + fmtDec(ag.oi_weighted_funding_rate_8h_pct, 4) + '%</td>' +
            '</tr></tfoot>' +
          '</table>' +
        '</div>' +
      '</div>';

    panel.innerHTML =
      /* SECTION 01: SPLIT OPENER + TRANSPARENT TVL RECONCILIATION */
      '<div class="section-block" id="defi-sec-tvl-audit">' +
        defiOpenerHtml +
        renderMobJumpRail([
          { label: t('mobile.jumpOverview'), target: '#defi-sec-tvl-audit' },
          { label: t('mobile.jumpLedger'), target: '#defi-protocols-table' },
          { label: t('mobile.jumpChart'), target: '#section-defi-tvl' },
          { label: t('mobile.jumpTech'), target: '#drawer-defi-accordions', openDrawer: 'defi-accordions' }
        ]) +

        '<div class="reconcile-box">' +
          '<div class="rec-row">' +
            '<div class="rec-label">' + escHtml(t('defi.recDefillama')) + '</div>' +
            '<div class="rec-bar-track"><div class="rec-bar-seg" style="left:0;width:' + pctDl.toFixed(2) + '%;background:#8A8A8A;"></div></div>' +
            '<div class="rec-val">' + escHtml(fmtUsd(dlBase, 0)) + '</div>' +
          '</div>' +
          '<div class="rec-row">' +
            '<div class="rec-label c-cobalt">' + escHtml(t('defi.recVaults', { gap: fmtDec(df.defillama_tvl_gap_pct, 1) })) + '</div>' +
            '<div class="rec-bar-track"><div class="rec-bar-seg" style="left:' + pctDl.toFixed(2) + '%;width:' + pctRm.toFixed(2) + '%;background:#1E40AF;"></div></div>' +
            '<div class="rec-val c-cobalt">+' + escHtml(fmtUsd(rmVaults, 0)) + '</div>' +
          '</div>' +
          '<div class="rec-row is-subtotal">' +
            '<div class="rec-label">' + escHtml(t('defi.recAdj')) + '</div>' +
            '<div class="rec-bar-track"><div class="rec-bar-seg" style="left:0;width:' + pctAdj.toFixed(2) + '%;background:#000000;"></div></div>' +
            '<div class="rec-val">' + escHtml(fmtUsd(adjL1, 0)) + '</div>' +
          '</div>' +
          '<div class="rec-row">' +
            '<div class="rec-label c-teal">' + escHtml(t('wave4Addons.recLstAll')) + '</div>' +
            '<div class="rec-bar-track"><div class="rec-bar-seg" style="left:' + pctAdj.toFixed(2) + '%;width:' + pctLst.toFixed(2) + '%;background:#0F766E;"></div></div>' +
            '<div class="rec-val c-teal">+' + escHtml(fmtUsd(lstTvl, 0)) + '</div>' +
          '</div>' +
          (lstBreakdown.length
            ? '<div class="rec-lst-breakdown" id="defi-rec-lst-breakdown"><span class="c-muted">' + escHtml(t('wave4Addons.lstAll4Note')) + '</span> ' +
                lstBreakdown.map(function (item) { return '<strong>' + escHtml(item.symbol) + '</strong> ' + escHtml(fmtCompactUsd(item.tvl_usd)); }).join(' · ') +
              '</div>'
            : '') +
          '<div class="rec-row is-total">' +
            '<div class="rec-label">' + escHtml(t('defi.recGross')) + '</div>' +
            '<div class="rec-bar-track"><div class="rec-bar-seg" style="left:0;width:100%;background:#1E40AF;opacity:0.25;"></div><div class="rec-bar-seg" style="left:0;width:' + pctAdj.toFixed(2) + '%;background:#000000;"></div></div>' +
            '<div class="rec-val">' + escHtml(fmtUsd(grossTotal, 0)) + '</div>' +
          '</div>' +
        '</div>' +

        '<div class="defi-grid-2">' +
          '<div class="sub-panel">' +
            '<div class="sub-panel-title">' + escHtml(t('defi.protoTitle')) + '</div>' +
            '<div class="table-wrap">' +
              '<table class="swiss-table cex-table mobile-compact-table" id="defi-protocols-table">' +
                '<thead><tr><th>' + escHtml(t('defi.colProto')) + '</th><th>' + escHtml(t('defi.colCat')) + '</th><th class="mob-hide">' + escHtml(t('defi.colSource')) + '</th><th class="num-col">' + escHtml(t('defi.colTvl')) + '</th></tr></thead>' +
                '<tbody>' +
                  protoRows.map(function (p) {
                    const rowAttrs = p.clickableRm
                      ? 'class="entity-row mob-expandable" tabindex="0" aria-expanded="false" data-open-real-markets="defi"'
                      : (p.entityId
                          ? 'class="entity-row mob-expandable" tabindex="0" aria-expanded="false" data-entity-id="' + escHtml(p.entityId) + '"'
                          : (p.routeHash ? 'class="entity-row mob-expandable" tabindex="0" aria-expanded="false" data-route-hash="' + escHtml(p.routeHash) + '" data-origin-tab="defi"' : 'class="mob-expandable" tabindex="0" aria-expanded="false"'));
                    const cueHtml = p.clickableRm
                      ? '<span class="details-cue">' + escHtml(t('realworld.forensicsCue')) + '</span>'
                      : ((p.entityId || p.routeHash) ? '<span class="details-cue">' + escHtml(t('realworld.detailsCue')) + '</span>' : '');
                    const actBtnHtml = p.clickableRm
                      ? '<button type="button" class="cta-btn cta-btn-sm" data-open-real-markets="defi">' + escHtml(t('mobile.openDossier')) + '</button>'
                      : (p.entityId
                          ? '<button type="button" class="cta-btn cta-btn-sm" data-entity-id="' + escHtml(p.entityId) + '">' + escHtml(t('mobile.openDossier')) + '</button>'
                          : (p.routeHash ? '<button type="button" class="cta-btn cta-btn-sm" data-route-hash="' + escHtml(p.routeHash) + '" data-origin-tab="defi">' + escHtml(t('mobile.openDossier')) + '</button>' : ''));
                    const pDetail = buildMobDetailRowHtml([
                      { label: t('defi.colSource'), html: '<span class="tag-badge ' + p.badgeCls + '">' + escHtml(p.source) + '</span>' },
                      { label: t('defi.colNotes'), val: p.sub || '—' }
                    ], actBtnHtml);
                    return (
                      '<tr ' + rowAttrs + '>' +
                        '<td><div class="proto-name" style="font-size:12.5px;"><span>' + escHtml(p.name) + '</span><span class="mob-exp-chevron" aria-hidden="true">›</span>' + cueHtml + '</div><div class="proto-sub" style="font-size:11px;">' + escHtml(p.sub) + '</div></td>' +
                        '<td class="c-sec nowrap" style="font-size:12px;">' + escHtml(p.category) + '</td>' +
                        '<td class="nowrap mob-hide"><span class="tag-badge ' + p.badgeCls + '">' + escHtml(p.source) + '</span></td>' +
                        '<td class="num-col mono nowrap" style="font-weight:500;">' + escHtml(fmtUsd(p.tvl, 0)) + '</td>' +
                      '</tr>' +
                      pDetail
                    );
                  }).join('') +
                '</tbody>' +
              '</table>' +
            '</div>' +
          '</div>' +

          '<div class="sub-panel">' +
            '<div class="sub-panel-title">' + escHtml(t('defi.stableTitle')) + '</div>' +
            '<div class="table-wrap">' +
              '<table class="swiss-table cex-table">' +
                '<thead><tr><th>' + escHtml(t('defi.colAsset')) + '</th><th class="num-col">' + escHtml(t('defi.colSupply')) + '</th><th>' + escHtml(t('defi.colNotes')) + '</th></tr></thead>' +
                '<tbody>' +
                  '<tr><td><div class="proto-name">USDT0</div><div class="proto-sub mono" style="font-size:11px;">LayerZero OFT</div></td><td class="num-col mono" style="font-weight:500;">' + escHtml(fmtUsd(stables.usdt0.supply_usd, 0)) + '</td><td style="font-size:12.5px;color:#4A4A4A;">' + escHtml(t('defi.usdt0Note', { pct: fmtDec(stables.usdt0.real_markets_vault_share_pct, 2) })) + '</td></tr>' +
                  '<tr><td><div class="proto-name">VUSD</div><div class="proto-sub mono" style="font-size:11px;">Virtue Money CDP</div></td><td class="num-col mono" style="font-weight:500;">' + escHtml(fmtUsd(stables.vusd.supply_usd, 0)) + '</td><td style="font-size:12.5px;color:#B45309;">' + escHtml(t('defi.vusdNote', { cdp: fmtUsd(virtueCdpTvl, 0), spot: vusdSpot })) + '</td></tr>' +
                '</tbody>' +
                '<tfoot><tr><td>' + escHtml(t('defi.combinedStable')) + '</td><td class="num-col mono">' + escHtml(fmtUsd(stables.combined_tracked_stablecoins_usd, 0)) + '</td><td class="mono c-muted" style="font-size:11px;">ON-CHAIN RPC SUPPLY</td></tr></tfoot>' +
              '</table>' +
            '</div>' +
          '</div>' +
        '</div>' +

        /* 6-Card Dedicated DeFi, Bridge & Ecosystem Deep-Dive Hub */
        '<div class="deepdive-hub-strip" id="defi-deepdive-hub">' +
          '<div class="deepdive-hub-head"><span>' + escHtml(t('defi.hubKicker')) + '</span></div>' +
          '<div class="deepdive-hub-grid">' +
            '<button type="button" class="deepdive-card" data-route-hash="#defi/lst-staking" data-origin-tab="defi"><div><div class="deepdive-card-title">' + escHtml(t('defi.hubLstTitle')) + '</div><div class="deepdive-card-meta">' + escHtml(t('defi.hubLstMeta')) + '</div></div><span class="deepdive-card-arrow" aria-hidden="true">→</span></button>' +
            '<button type="button" class="deepdive-card" data-open-real-markets="defi"><div><div class="deepdive-card-title">' + escHtml(t('defi.hubRmTitle')) + '</div><div class="deepdive-card-meta">' + escHtml(t('defi.hubRmMeta')) + '</div></div><span class="deepdive-card-arrow" aria-hidden="true">→</span></button>' +
            '<button type="button" class="deepdive-card" data-route-hash="#defi/pools-finance" data-origin-tab="defi"><div><div class="deepdive-card-title">' + escHtml(t('defi.hubPoolsTitle')) + '</div><div class="deepdive-card-meta">' + escHtml(t('defi.hubPoolsMeta', { vol: fmtCompactUsd((dd && dd.pools_finance && dd.pools_finance.total_volume_all_time_usd) || 35015982) })) + '</div></div><span class="deepdive-card-arrow" aria-hidden="true">→</span></button>' +
            '<button type="button" class="deepdive-card" data-route-hash="#defi/vusd-peg" data-origin-tab="defi"><div><div class="deepdive-card-title">' + escHtml(t('defi.hubVusdTitle')) + '</div><div class="deepdive-card-meta">' + escHtml(t('defi.hubVusdMeta', { days: (dd && dd.vusd_peg_history && dd.vusd_peg_history.active_days) || 494 })) + '</div></div><span class="deepdive-card-arrow" aria-hidden="true">→</span></button>' +
            '<button type="button" class="deepdive-card" data-route-hash="#bridge/usdt0" data-origin-tab="defi"><div><div class="deepdive-card-title">' + escHtml(t('defi.hubUsdt0Title')) + '</div><div class="deepdive-card-meta">' + escHtml(t('defi.hubUsdt0Meta', { sup: fmtCompactUsd(stables.usdt0.supply_usd) })) + '</div></div><span class="deepdive-card-arrow" aria-hidden="true">→</span></button>' +
            '<button type="button" class="deepdive-card" data-route-hash="#ecosystem/iota-names" data-origin-tab="exchanges"><div><div class="deepdive-card-title">' + escHtml(t('defi.hubNamesTitle')) + '</div><div class="deepdive-card-meta">' + escHtml(t('defi.hubNamesMeta', { active: fmtInt((STATE.data.ecosystem_iota_names && STATE.data.ecosystem_iota_names.active_total) || 3111) })) + '</div></div><span class="deepdive-card-arrow" aria-hidden="true">→</span></button>' +
            (function () {
              const tlLive = STATE.data && STATE.data.tokenlabs_live;
              const tlNet = (tlLive && tlLive.tvl_reconciliation && tlLive.tvl_reconciliation.net_unduplicated_tvl_usd) || 294110;
              const tlTokens = (tlLive && tlLive.forge_launchpad && tlLive.forge_launchpad.total_tokens_launched) || 86;
              return '<button type="button" class="deepdive-card" data-entity-id="tokenlabs"><div><div class="deepdive-card-title">TokenLabs Suite (Swaps · Farms · FORGE)</div><div class="deepdive-card-meta">' + escHtml(fmtCompactUsd(tlNet)) + ' Net TVL · 8 Farms · 2 AMM Pools · ' + fmtInt(tlTokens) + ' FORGE Tokens</div></div><span class="deepdive-card-arrow" aria-hidden="true">→</span></button>';
            })() +
          '</div>' +
        '</div>' +
      '</div>' +

      /* WAVE 6+7 SWISS GALLERY 2.0 FLAGSHIPS: LIVE VIRTUE vUSD PRICE-LADDER & TOKENLABS DEFI SUITE */
      '<div id="sw2-defi-virtue-mount" class="sw2-host-band"></div>' +
      '<div id="sw2-defi-tokenlabs-mount" class="sw2-host-band"></div>' +

      /* SECTION 02: HISTORICAL DEFI TVL TRAJECTORY */
      '<div class="section-block" id="section-defi-tvl">' +
        '<div class="sec-head">' +
          '<div>' +
            '<div class="sec-kicker">' + escHtml(t('defi.s2Kicker')) + '</div>' +
            '<h2 class="sec-title">' + escHtml(t('defi.s2Title')) + '</h2>' +
          '</div>' +
          '<div class="sec-right">' +
            '<div class="seg-toggle" role="group" aria-label="Historical TVL window" id="defi-tvl-win-toggle">' +
              '<button type="button" class="seg-btn ' + (tWin === '30d' ? 'active' : '') + '" data-tvl-win="30d">' + escHtml(fmtWinBadgeLocalized('30d')) + '</button>' +
              '<button type="button" class="seg-btn ' + (tWin === '90d' ? 'active' : '') + '" data-tvl-win="90d">' + escHtml(fmtWinBadgeLocalized('90d')) + '</button>' +
              '<button type="button" class="seg-btn ' + (tWin === '180d' ? 'active' : '') + '" data-tvl-win="180d">' + escHtml(fmtWinBadgeLocalized('180d')) + '</button>' +
              '<button type="button" class="seg-btn ' + (tWin === 'all' ? 'active' : '') + '" data-tvl-win="all">' + escHtml(fmtWinBadgeLocalized('all')) + '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="tvl-mode-bar">' +
          '<div class="seg-toggle" role="group" aria-label="TVL series mode" id="defi-tvl-mode-toggle">' +
            '<button type="button" class="seg-btn ' + (tMode === 'combined' ? 'active' : '') + '" data-tvl-mode="combined">' + escHtml(t('defi.tvlModeCombined')) + '</button>' +
            '<button type="button" class="seg-btn ' + (tMode === 'real_markets' ? 'active' : '') + '" data-tvl-mode="real_markets">' + escHtml(t('defi.tvlModeRealMarkets')) + '</button>' +
            '<button type="button" class="seg-btn ' + (tMode === 'defillama' ? 'active' : '') + '" data-tvl-mode="defillama">' + escHtml(t('defi.tvlModeDefillama')) + '</button>' +
          '</div>' +
          chartLegendHtml +
        '</div>' +

        '<div class="tvl-callout-grid-3">' +
          '<div class="tvl-callout"><div class="win-kpi-label">' + escHtml(t('defi.tvlPeakLabel')) + '</div><div class="win-kpi-val c-teal">' + escHtml(fmtCompactUsd(peakVal)) + '</div><div class="win-kpi-sub">' + escHtml(fmtUsd(peakVal, 0)) + ' · ' + escHtml(peakDate) + '</div></div>' +
          '<div class="tvl-callout"><div class="win-kpi-label">' + escHtml(t('defi.tvlCurrentLabel')) + '</div><div class="win-kpi-val c-cobalt">' + escHtml(fmtUsd(lastVal, 0)) + '</div><div class="win-kpi-sub">' + escHtml(latestSub) + '</div></div>' +
          '<div class="tvl-callout"><div class="win-kpi-label">' + escHtml(t('defi.tvlDeltaLabel')) + '</div><div class="win-kpi-val ' + deltaCls + '">' + (deltaUsd >= 0 ? '+' : '') + escHtml(fmtCompactUsd(deltaUsd)) + '</div><div class="win-kpi-sub">' + (deltaPct !== null ? ((deltaPct >= 0 ? '+' : '') + fmtDec(deltaPct, 1) + '% vs. ' + firstDate) : ('from $0 on ' + firstDate)) + '</div></div>' +
        '</div>' +

        '<div class="chart-card">' +
          '<div class="tier2-top"><div class="mono" style="font-size:11px;letter-spacing:0.05em;color:#525252;">' + escHtml(chartTitle) + '</div></div>' +
          tvlChartSvg +
          '<div class="chart-footnote"><span>' + escHtml(chartNote) + '</span></div>' +
        '</div>' +

        /* PROGRESSIVE DISCLOSURE DRAWERS: PROTOCOL AUDITS + CEX DERIVATIVES */
        (defiDeepDiveSection
          ? renderProgDrawer({
              id: 'defi-accordions',
              wrapperId: 'drawer-defi-accordions',
              kicker: t('w7.defiAccKicker'),
              title: t('w7.defiAccTitle'),
              meta: t('w7.defiAccMeta'),
              bodyHtml: defiDonutSection + defiDeepDiveSection
            })
          : '') +
        renderProgDrawer({
          id: 'defi-derivs',
          wrapperId: 'drawer-defi-derivs',
          kicker: t('w7.defiDerivsKicker'),
          title: t('w7.defiDerivsTitle'),
          meta: t('w7.defiDerivsMeta'),
          bodyHtml: defiDerivsBodyHtml
        }) +
      '</div>';
    ensureMobileReadoutBars(panel);
    mountSw2Module(panel.querySelector('#sw2-defi-virtue-mount'), 'renderVirtueStressTest');
    mountSw2Module(panel.querySelector('#sw2-defi-tokenlabs-mount'), 'renderTokenLabsExplorer');
    bindSw2Glossary(panel);
  }

  /* ------------------------------------------------------------------------
     WAVE 4: 7 BOOKMARKABLE DEDICATED DEEP-DIVE SUBPAGES (#panel-deepdive)
       1. #bridge/usdt0             (USDT0 LayerZero OFT Bridge Analytics)
       2. #defi/vusd-peg            (VUSD Historical Peg & Depeg Forensics)
       3. #defi/pools-finance       (Pools Finance All-Time DEX & 14 Pools)
       4. #defi/lst-staking         (Swirl Sunset, TokenLabs, Idunn & Swap Advisor)
       5. #network/wallets-builders (Active Wallets, Move Builders & Gas Percentiles)
       6. #network/gasless-ux       (Gasless UX & Top 20 Gas-Station Sponsors)
       7. #ecosystem/iota-names     (.iota Names, Q1-2027 Cliff & Genesis Auctions)
     ------------------------------------------------------------------------ */
  const DEEP_DIVE_ROUTES = {
    '#bridge/usdt0': { origin: 'defi' },
    '#defi/vusd-peg': { origin: 'defi' },
    '#defi/pools-finance': { origin: 'defi' },
    '#defi/lst-staking': { origin: 'defi' },
    '#network/wallets-builders': { origin: 'exchanges' },
    '#network/gasless-ux': { origin: 'exchanges' },
    '#ecosystem/iota-names': { origin: 'exchanges' }
  };

  function getDeepDiveBackLabel(originTab) {
    if (originTab === 'overview') return t('deepdives.backOverview');
    if (originTab === 'monetary') return t('deepdives.backMonetary');
    if (originTab === 'realworld') return t('deepdives.backRealWorld');
    return t('deepdives.backDefi');
  }

  function updateLstSwapAdvisor() {
    const ammOutEl = document.getElementById('lst-adv-amm-out');
    if (!ammOutEl || !STATE.data) return;
    const dd = STATE.data.defi_deep_dive || {};
    const pf = dd.pools_finance || {};
    const lstComp = dd.lst_comparison || {};
    const lstA = dd.lst_staking_analytics || {};
    const idunn = lstA.idunn_staking || {};
    const spotUsd = Number((STATE.data.market_and_derivatives && STATE.data.market_and_derivatives.spot_reference_price_usd) || 0.0242);

    const asset = STATE.lstAdvAsset || 'stIOTA';
    const dir = STATE.lstAdvDir || 'sell';
    const sizeIota = Math.max(100, Number(STATE.lstAdvSizeIota || 100000));

    const rateMap = { stIOTA: 1.199305, vIOTA: 1.09417, IDUNN: 1.005792, BALDUR: 1.0 };
    (lstComp.protocols || []).forEach(function (p) {
      if (p.symbol && p.exchange_rate_iota) rateMap[p.symbol] = Number(p.exchange_rate_iota);
    });
    (idunn.pools || []).forEach(function (p) {
      if (p.symbol && p.exchange_rate_iota) rateMap[p.symbol] = Number(p.exchange_rate_iota);
    });
    const protoRate = rateMap[asset] || 1.0;

    // Locate live Pools Finance constant-product pool (if any)
    const pool = (pf.pools || []).find(function (pl) {
      return (pl.coin_a_symbol === 'IOTA' && pl.coin_b_symbol === asset) ||
             (pl.coin_b_symbol === 'IOTA' && pl.coin_a_symbol === asset);
    }) || null;

    const ammSubEl = document.getElementById('lst-adv-amm-sub');
    const dirOutEl = document.getElementById('lst-adv-dir-out');
    const dirSubEl = document.getElementById('lst-adv-dir-sub');
    const verdEl = document.getElementById('lst-adv-verdict');
    const ammCardEl = document.getElementById('lst-adv-amm-card');
    const dirCardEl = document.getElementById('lst-adv-dir-card');

    const isBuy = dir === 'buy';
    const isIdunn = asset === 'IDUNN' || asset === 'BALDUR';
    const usdEquiv = sizeIota * spotUsd;
    const directOut = isBuy
      ? (sizeIota / protoRate)
      : (isIdunn ? (sizeIota * (1 - 0.001)) : sizeIota);
    const outUnit = isBuy ? asset : 'IOTA';

    if (dirOutEl) dirOutEl.textContent = fmtDec(directOut, 1) + ' ' + outUnit;
    if (dirSubEl) {
      dirSubEl.textContent = isIdunn
        ? ('0% slippage · ' + (isBuy ? '0% mint fee' : '0.10% instant exit fee') + ' · ≈ ' + fmtUsd(usdEquiv, 0) + ' trade')
        : ('0% slippage · Rate ' + fmtDec(protoRate, 4) + ' IOTA/' + asset + ' · ' + (isBuy ? '0% mint fee' : '0% epoch unstake / tiny instant fee'));
    }

    if (!pool) {
      ammOutEl.textContent = 'NO AMM POOL';
      if (ammSubEl) ammSubEl.textContent = asset + ' settles natively via immutable Idunn core contracts (0% slippage).';
      if (verdEl) verdEl.textContent = t('deepdives.lst.advVerdictDirectOnly');
      if (ammCardEl) { ammCardEl.classList.remove('is-winner'); ammCardEl.classList.add('is-worse'); }
      if (dirCardEl) { dirCardEl.classList.add('is-winner'); dirCardEl.classList.remove('is-worse'); }
      return;
    }

    const resIota = pool.coin_a_symbol === 'IOTA' ? Number(pool.reserve_a || 0) : Number(pool.reserve_b || 0);
    const resLst = pool.coin_a_symbol === asset ? Number(pool.reserve_a || 0) : Number(pool.reserve_b || 0);
    const fee = Number(pool.trade_fee_pct || 0.3) / 100;
    let ammOut = 0;
    let impactPct = 0;
    if (isBuy) {
      const dxEff = sizeIota * (1 - fee);
      ammOut = (resLst * dxEff) / Math.max(1e-9, resIota + dxEff);
      const spotNoSlip = (resLst / Math.max(1e-9, resIota)) * sizeIota;
      impactPct = spotNoSlip > 0 ? Math.max(0, (1 - ammOut / spotNoSlip) * 100) : 0;
    } else {
      const dxLst = sizeIota / protoRate;
      const dxEff = dxLst * (1 - fee);
      ammOut = (resIota * dxEff) / Math.max(1e-9, resLst + dxEff);
      const spotNoSlip = (resIota / Math.max(1e-9, resLst)) * dxLst;
      impactPct = spotNoSlip > 0 ? Math.max(0, (1 - ammOut / spotNoSlip) * 100) : 0;
    }

    const diffAmt = Math.abs(directOut - ammOut);
    const savePct = directOut > 0 ? ((directOut - ammOut) / directOut) * 100 : 0;
    const directWins = directOut >= ammOut;

    ammOutEl.textContent = fmtDec(ammOut, 1) + ' ' + outUnit;
    if (ammSubEl) {
      ammSubEl.textContent = 'Pool fee ' + fmtDec(fee * 100, 2) + '% · Price impact ' + fmtDec(impactPct, 2) + '% · Pool TVL ' + fmtUsd(pool.mtm_tvl_usd, 0);
    }
    if (ammCardEl) {
      ammCardEl.classList.toggle('is-winner', !directWins);
      ammCardEl.classList.toggle('is-worse', directWins);
    }
    if (dirCardEl) {
      dirCardEl.classList.toggle('is-winner', directWins);
      dirCardEl.classList.toggle('is-worse', !directWins);
    }
    if (verdEl) {
      const saveStr = fmtDec(diffAmt, 1) + ' ' + outUnit;
      verdEl.textContent = directWins
        ? t('deepdives.lst.advVerdictDirect', { pct: fmtDec(Math.abs(savePct), 2), save: saveStr })
        : t('deepdives.lst.advVerdictAmm', { pct: fmtDec(Math.abs(savePct), 2), save: saveStr });
    }
  }

  function renderDeepDivePage() {
    const panel = document.getElementById('panel-deepdive');
    if (!panel || !STATE.data || !STATE.activeDeepDive) return;
    const route = STATE.activeDeepDive;
    const backLbl = getDeepDiveBackLabel(STATE.deepDiveOriginTab);
    const dd = STATE.data.defi_deep_dive || {};
    const na = STATE.data.network_adoption || {};
    const gs = STATE.data.gas_sponsorship || {};
    const ecoNames = STATE.data.ecosystem_iota_names || (dd.emerging_ecosystem && dd.emerging_ecosystem.iota_names) || {};

    function pageTopbar(crumb) {
      return (
        '<div class="dossier-topbar">' +
          '<button type="button" class="back-btn" id="btn-back-deepdive">' + escHtml(backLbl) + '</button>' +
          '<div class="dossier-breadcrumb">' + escHtml(crumb) + '</div>' +
        '</div>'
      );
    }

    /* 1. #bridge/usdt0 */
    if (route === '#bridge/usdt0') {
      const ub = dd.usdt0_bridge || {};
      const ibtc = dd.echo_ibtc || {};
      const bWin = STATE.bridgeWin || '90d';
      const bWinLbl = winDisplayLabel(bWin);
      const bw = (ub.windows && ub.windows[bWin]) || (ub.windows && ub.windows.all) || {};
      const bridgeDays = bWin === '30d' ? 30 : bWin === '90d' ? 90 : null;
      const netCls = Number(bw.net_usd || 0) >= 0 ? 'c-emerald' : 'c-red';
      const bridgeSvg = (window.IOTA_CHARTS && typeof window.IOTA_CHARTS.renderBridgeNetflowChart === 'function')
        ? window.IOTA_CHARTS.renderBridgeNetflowChart(ub, { lang: STATE.lang, windowDays: bridgeDays })
        : '';
      const txFlt = STATE.usdt0TxFilter || 'all';
      const txsAll = ub.largest_transfers || [];
      const txsIn = ub.largest_transfers_in || [];
      const txsOut = ub.largest_transfers_out || [];
      const shownTxs = txFlt === 'in' ? txsIn : txFlt === 'out' ? txsOut : txsAll;

      const allBridgers = ub.top_bridgers || [];
      const visBridgers = STATE.usdt0ShowAll ? allBridgers : allBridgers.slice(0, 8);
      const visTxs = STATE.usdt0ShowAll ? shownTxs : shownTxs.slice(0, 8);

      panel.innerHTML =
        '<div class="section-block" id="deepdive-usdt0">' +
          renderSplitOpener({
            id: 'usdt0-split-opener',
            plate: DEEPDIVE_PLATES['#bridge/usdt0'],
            kicker: t('deepdives.usdt0.kicker'),
            title: t('deepdives.usdt0.title'),
            badgeHtml: '<span class="tag-badge tag-cobalt">' + escHtml(t('defi.brEthBadge')) + '</span>',
            intro: t('w7.opUsdt0Intro'),
            facts: [
              { label: t('defi.brKpiSupply'), val: fmtCompactUsd(ub.live_supply_usd), sub: t('parity.opUsdt0InRm', { pct: fmtDec(ub.real_markets_vault_share_pct, 1) }), cls: 'c-cobalt' },
              { label: t('defi.brKpiNet', { win: bWinLbl }), val: (Number(bw.net_usd || 0) >= 0 ? '+' : '') + fmtCompactUsd(bw.net_usd), sub: t('parity.opUsdt0Bridgers', { n: fmtInt(ub.unique_users_all) }), cls: netCls },
              { label: t('parity.opUsdt0Top2Share'), val: fmtDec(ub.top2_inbound_share_pct, 1) + '%', sub: t('parity.opUsdt0OfInflows'), cls: 'c-ink' }
            ],
            chartKind: 'usdt0',
            htrId: 'dd-usdt0',
            htrTake: t('w7.htr.usdt0Take'),
            htrBody: t('w7.htr.usdt0Body')
          }) +
          '<div class="chart-card" style="margin-bottom:26px;">' +
            '<div class="tier2-top">' +
              '<div class="mono" style="font-size:11px;letter-spacing:0.05em;color:#525252;">' + escHtml(t('defi.brChartTitle', { win: bWinLbl })) + '</div>' +
              '<div class="seg-toggle seg-toggle-sm" role="group" aria-label="USDT0 bridge window" id="usdt0-window-toggle">' +
                '<button type="button" class="seg-btn ' + (bWin === '30d' ? 'active' : '') + '" data-bridge-win="30d">' + escHtml(fmtWinBadgeLocalized('30d')) + '</button>' +
                '<button type="button" class="seg-btn ' + (bWin === '90d' ? 'active' : '') + '" data-bridge-win="90d">' + escHtml(fmtWinBadgeLocalized('90d')) + '</button>' +
                '<button type="button" class="seg-btn ' + (bWin === 'all' ? 'active' : '') + '" data-bridge-win="all">' + escHtml(fmtWinBadgeLocalized('all')) + '</button>' +
              '</div>' +
            '</div>' +
            bridgeSvg +
            '<div class="chart-footnote"><span>' + escHtml(t('defi.brChartNote')) + '</span></div>' +
          '</div>' +
          '<div class="section-block compact-gap">' +
            '<div class="sec-head"><div><div class="sec-kicker">' + escHtml(t('deepdives.usdt0.topBridgersKicker')) + '</div><h2 class="sec-title">' + escHtml(t('deepdives.usdt0.topBridgersTitle')) + '</h2></div></div>' +
            '<p style="font-size:14px;color:#4A4A4A;margin:-10px 0 14px;">' + escHtml(t('deepdives.usdt0.topBridgersSub', { top2: fmtDec(ub.top2_inbound_share_pct, 2), top5: fmtDec(ub.top5_inbound_share_pct, 2) })) + '</p>' +
            '<div class="table-wrap">' +
              '<table class="swiss-table compact-table" id="usdt0-top-bridgers-table">' +
                '<thead><tr><th>' + escHtml(t('deepdives.usdt0.colRank')) + '</th><th>' + escHtml(t('deepdives.usdt0.colAddr')) + '</th><th class="num-col">' + escHtml(t('deepdives.usdt0.colIn')) + '</th><th class="num-col">' + escHtml(t('deepdives.usdt0.colOut')) + '</th><th class="num-col">' + escHtml(t('deepdives.usdt0.colNet')) + '</th><th class="num-col">' + escHtml(t('deepdives.usdt0.colTx')) + '</th><th class="num-col">' + escHtml(t('deepdives.usdt0.colLast')) + '</th></tr></thead>' +
                '<tbody>' +
                  visBridgers.map(function (b, i) {
                    const nCls = Number(b.net_usd || 0) >= 0 ? 'c-emerald' : 'c-red';
                    return (
                      '<tr>' +
                        '<td class="mono c-muted">' + (i + 1) + '</td>' +
                        '<td><div class="proto-name" style="font-size:12px;gap:6px;"><a class="iotascan-link" href="' + escHtml(b.iotascan_url || ('https://iotascan.com/mainnet/account/' + b.user_address)) + '" target="_blank" rel="noopener noreferrer">' + escHtml(shortAddr(b.user_address)) + ' ↗</a>' + (b.is_real_markets_depositor ? '<span class="tag-badge tag-cobalt">' + escHtml(t('deepdives.usdt0.rmDepositorBadge')) + '</span>' : '') + '</div>' + (b.label ? '<div class="proto-sub" style="font-size:11px;">' + escHtml(b.label) + '</div>' : '') + '</td>' +
                        '<td class="num-col mono nowrap c-emerald">+' + escHtml(fmtUsd(b.in_usd, 0)) + '</td>' +
                        '<td class="num-col mono nowrap c-red">-' + escHtml(fmtUsd(b.out_usd, 0)) + '</td>' +
                        '<td class="num-col mono nowrap ' + nCls + '" style="font-weight:600;">' + (Number(b.net_usd || 0) >= 0 ? '+' : '') + escHtml(fmtUsd(b.net_usd, 0)) + '</td>' +
                        '<td class="num-col mono nowrap c-sec">' + fmtInt(b.in_tx) + ' / ' + fmtInt(b.out_tx) + '</td>' +
                        '<td class="num-col mono nowrap c-sec">' + escHtml(fmtDateOnly(b.last_ts_utc)) + '</td>' +
                      '</tr>'
                    );
                  }).join('') +
                '</tbody>' +
              '</table>' +
            '</div>' +
            (allBridgers.length > 8
              ? '<div class="show-more-row-bar"><span class="show-more-meta">' + visBridgers.length + ' / ' + allBridgers.length + '</span><button type="button" class="rail-action-btn" id="btn-toggle-usdt0-rows">' + escHtml(STATE.usdt0ShowAll ? t('w7.showTopRows', { k: 8 }) : t('w7.showAllRows', { n: allBridgers.length })) + '</button></div>'
              : '') +
          '</div>' +
          '<div class="section-block compact-gap">' +
            '<div class="sec-head">' +
              '<div><div class="sec-kicker">' + escHtml(t('deepdives.usdt0.transfersKicker')) + '</div><h2 class="sec-title">' + escHtml(t('deepdives.usdt0.transfersTitle')) + '</h2></div>' +
              '<div class="sec-right"><div class="seg-toggle seg-toggle-sm" role="group" aria-label="USDT0 transfer direction filter" id="usdt0-tx-filter-toggle">' +
                '<button type="button" class="seg-btn ' + (txFlt === 'all' ? 'active' : '') + '" data-usdt0-tx-filter="all">' + escHtml(t('deepdives.usdt0.filterAll', { n: txsAll.length })) + '</button>' +
                '<button type="button" class="seg-btn ' + (txFlt === 'in' ? 'active' : '') + '" data-usdt0-tx-filter="in">' + escHtml(t('deepdives.usdt0.filterIn', { n: txsIn.length })) + '</button>' +
                '<button type="button" class="seg-btn ' + (txFlt === 'out' ? 'active' : '') + '" data-usdt0-tx-filter="out">' + escHtml(t('deepdives.usdt0.filterOut', { n: txsOut.length })) + '</button>' +
              '</div></div>' +
            '</div>' +
            '<div class="table-wrap">' +
              '<table class="swiss-table compact-table" id="usdt0-largest-tx-table">' +
                '<thead><tr><th>' + escHtml(t('deepdives.usdt0.colTime')) + '</th><th>' + escHtml(t('deepdives.usdt0.colDir')) + '</th><th class="num-col">' + escHtml(t('deepdives.usdt0.colAmt')) + '</th><th>' + escHtml(t('deepdives.usdt0.colChain')) + '</th><th>' + escHtml(t('deepdives.usdt0.colUser')) + '</th><th class="num-col">TX</th></tr></thead>' +
                '<tbody>' +
                  visTxs.map(function (tx) {
                    const isIn = tx.direction === 'in';
                    return '<tr><td class="mono nowrap c-sec" style="font-size:11px;">' + escHtml(fmtUtcStamp(tx.ts_utc)) + '</td><td class="nowrap"><span class="tag-badge ' + (isIn ? 'tag-verified' : 'tag-red') + '">' + (isIn ? 'INBOUND' : 'OUTBOUND') + '</span></td><td class="num-col mono nowrap ' + (isIn ? 'c-emerald' : 'c-red') + '" style="font-weight:600;">' + escHtml(fmtUsd(tx.amount_usd, 2)) + '</td><td class="nowrap" style="font-size:12px;">' + escHtml(tx.chain_name || 'Ethereum Mainnet') + ' <span class="mono c-muted">(EID ' + fmtInt(tx.peer_eid || 30101) + ')</span></td><td class="mono nowrap"><a class="iotascan-link" href="https://iotascan.com/mainnet/account/' + escHtml(tx.user_address) + '" target="_blank" rel="noopener noreferrer">' + escHtml(shortAddr(tx.user_address)) + ' ↗</a></td><td class="num-col nowrap"><a class="iotascan-pill" href="' + escHtml(tx.iotascan_url || ('https://iotascan.com/mainnet/tx/' + tx.digest)) + '" target="_blank" rel="noopener noreferrer">tx ↗</a></td></tr>';
                  }).join('') +
                '</tbody>' +
              '</table>' +
            '</div>' +
          '</div>' +
          '<div class="ibtc-frozen-box" style="margin-top:22px;">' +
            '<div class="depeg-alert-title">⚠ ' + escHtml(t('deepdives.usdt0.ibtcContrastTitle')) + '</div>' +
            '<div style="font-size:14px;color:#333333;line-height:1.58;">' + escHtml(t('deepdives.usdt0.ibtcContrastBody', { frozen: fmtUtcStamp(ibtc.frozen_since_utc), supply: fmtDec(ibtc.supply_ibtc, 4), usd: fmtUsd(ibtc.supply_usd, 0), holders: fmtInt(ibtc.wallet_holders_gt0) })) + '</div>' +
          '</div>' +
        '</div>';
      ensureMobileReadoutBars(panel);
      initHeroPlateVideos(panel);
      return;
    }

    /* 2. #defi/vusd-peg */
    if (route === '#defi/vusd-peg') {
      const vp = dd.vusd_peg_history || {};
      const vm = dd.virtue_money || {};
      const vmPeg = vm.vusd_peg_audit || {};
      const vmVaults = vm.vaults || [];
      const vmSp = vm.stability_pool || {};
      const topHolders = vmPeg.top_holders || [];
      const qMode = STATE.vusdQuoteMode || 'usd';
      const pegSvg = (window.IOTA_CHARTS && typeof window.IOTA_CHARTS.renderVusdPegHistoryChart === 'function')
        ? window.IOTA_CHARTS.renderVusdPegHistoryChart(vp, { lang: STATE.lang, quote: qMode })
        : '';

      panel.innerHTML =
        '<div class="section-block" id="deepdive-vusd-peg">' +
          renderSplitOpener({
            id: 'vusd-split-opener',
            plate: DEEPDIVE_PLATES['#defi/vusd-peg'],
            kicker: t('deepdives.vusd.kicker'),
            title: t('deepdives.vusd.title'),
            badgeHtml: '<span class="tag-badge tag-red">' + escHtml(t('parity.badgeVusdDepegged', { price: fmtDec(vp.latest_usd, 4) })) + '</span>',
            intro: t('w7.opVusdIntro'),
            facts: [
              { label: t('deepdives.vusd.kpiLatest'), val: '$' + fmtDec(vp.latest_usd, 4), sub: fmtDec(vp.latest_iota, 2) + ' IOTA / VUSD', cls: 'c-red' },
              { label: t('deepdives.vusd.kpiPre', { n: fmtInt(vp.pre_depeg_days) }), val: '$' + fmtDec(vp.pre_depeg_avg_usd, 4), sub: t('parity.opVusdPreAug'), cls: 'c-emerald' },
              { label: t('parity.opVusdVaultCr'), val: fmtDec(vm.aggregate_cr_pct, 1) + '%', sub: t('parity.opVusdVaultBacking'), cls: 'c-cobalt' }
            ],
            chartKind: 'vusd',
            htrId: 'dd-vusd',
            htrTake: t('w7.htr.vusdTake'),
            htrBody: t('w7.htr.vusdBody')
          }) +
          '<div id="sw2-vusd-stress-mount" class="sw2-host-band"></div>' +
          '<div class="section-block compact-gap">' +
            '<div class="sec-head">' +
              '<div><div class="sec-kicker">' + escHtml(t('deepdives.vusd.chartKicker')) + '</div><h2 class="sec-title">' + escHtml(t(qMode === 'iota' ? 'deepdives.vusd.chartTitleIota' : 'deepdives.vusd.chartTitleUsd')) + '</h2></div>' +
              '<div class="sec-right">' +
                '<div class="seg-toggle" role="group" aria-label="VUSD quote currency" id="vusd-quote-toggle">' +
                  '<button type="button" class="seg-btn ' + (qMode === 'usd' ? 'active' : '') + '" data-vusd-quote="usd">' + escHtml(t('deepdives.vusd.modeUsd')) + '</button>' +
                  '<button type="button" class="seg-btn ' + (qMode === 'iota' ? 'active' : '') + '" data-vusd-quote="iota">' + escHtml(t('deepdives.vusd.modeIota')) + '</button>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="chart-card">' + pegSvg + '</div>' +
            (vp.usdt0_vusd_caveat
              ? '<div class="honesty-callout"><strong>' + escHtml(t('deepdives.vusd.caveatTitle')) + '</strong> ' + escHtml(vp.usdt0_vusd_caveat) + '</div>'
              : '') +
          '</div>' +
          '<div class="section-block compact-gap">' +
            '<div class="sec-head"><div><div class="sec-kicker">' + escHtml(t('deepdives.vusd.holdersKicker')) + '</div><h2 class="sec-title">' + escHtml(t('deepdives.vusd.holdersTitle')) + '</h2></div></div>' +
            '<div class="depeg-alert-box">' +
              '<div class="depeg-alert-title">' + escHtml(t('defi.ddVirtueAlertTitle')) + '</div>' +
              '<div>' + escHtml(t('defi.ddVirtueAlertBody', {
                supply: fmtCompactUsd(vmPeg.treasury_cap_supply_usd),
                debt: fmtCompactUsd(vmPeg.active_vault_debt_usd),
                gap: fmtCompactUsd(vmPeg.unbacked_supply_gap_usd),
                wallet: shortAddr(vmPeg.incident_wallet_address),
                held: fmtCompactUsd(vmPeg.incident_wallet_vusd_usd),
                share: fmtDec(vmPeg.incident_wallet_share_pct, 1),
                spot: fmtDec(vmPeg.amm_spot_price_usd, 4),
                depeg: fmtDec(Math.abs(vmPeg.depeg_pct || 40.7), 1)
              })) + '</div>' +
            '</div>' +
            '<div class="table-wrap">' +
              '<table class="swiss-table compact-table" id="vusd-top-holders-table">' +
                '<thead><tr><th>#</th><th>' + escHtml(t('deepdives.vusd.colHolder')) + '</th><th class="num-col">' + escHtml(t('deepdives.vusd.colBal')) + '</th><th class="num-col">' + escHtml(t('deepdives.vusd.colShare')) + '</th><th class="num-col">' + escHtml(t('deepdives.vusd.colActive')) + '</th></tr></thead>' +
                '<tbody>' +
                  topHolders.slice(0, 10).map(function (h, i) {
                    return (
                      '<tr>' +
                        '<td class="mono c-muted">' + (i + 1) + '</td>' +
                        '<td>' +
                          '<div class="proto-name" style="font-size:12px;gap:6px;"><a class="iotascan-link" href="' + escHtml(h.iotascan_url || ('https://iotascan.com/mainnet/account/' + h.address)) + '" target="_blank" rel="noopener noreferrer">' + escHtml(shortAddr(h.address)) + ' ↗</a>' + (i === 0 ? '<span class="tag-badge tag-red">AUG 28 INCIDENT</span>' : '') + '</div>' +
                          (h.label ? '<div class="proto-sub" style="font-size:11px;">' + escHtml(h.label) + '</div>' : '') +
                        '</td>' +
                        '<td class="num-col mono nowrap" style="font-weight:600;">' + escHtml(fmtUsd(h.balance_vusd, 0)) + '</td>' +
                        '<td class="num-col mono nowrap ' + (i === 0 ? 'c-red' : '') + '" style="font-weight:600;">' + fmtDec(h.share_pct, 2) + '%</td>' +
                        '<td class="num-col mono nowrap c-sec">' + escHtml(fmtDateOnly(h.first_ts_utc)) + ' → ' + escHtml(fmtDateOnly(h.last_ts_utc)) + '</td>' +
                      '</tr>'
                    );
                  }).join('') +
                '</tbody>' +
              '</table>' +
            '</div>' +
          '</div>' +
          '<div class="section-block compact-gap">' +
            '<div class="sec-head"><div><div class="sec-kicker">' + escHtml(t('deepdives.vusd.vaultsKicker')) + '</div><h2 class="sec-title">' + escHtml(t('deepdives.vusd.vaultsTitle', { cr: fmtDec(vm.aggregate_cr_pct, 1) })) + '</h2></div></div>' +
            '<div class="table-wrap">' +
              '<table class="swiss-table compact-table">' +
                '<thead><tr><th>' + escHtml(t('defi.ddVColAsset')) + '</th><th class="num-col">' + escHtml(t('defi.ddVColAmount')) + '</th><th class="num-col">' + escHtml(t('defi.ddVColVal')) + '</th><th class="num-col">' + escHtml(t('defi.ddVColDebt')) + '</th><th class="num-col">' + escHtml(t('defi.ddVColCr')) + '</th><th class="num-col">' + escHtml(t('defi.ddVColPos')) + '</th><th class="num-col">EXPLORER</th></tr></thead>' +
                '<tbody>' +
                  vmVaults.map(function (v) {
                    const crBadge = v.is_under_mcr
                      ? '<span class="tag-badge tag-red">' + escHtml(t('defi.ddUnderMcr', { cr: fmtDec(v.cr_pct, 1), mcr: fmtInt(v.min_cr_pct) })) + '</span>'
                      : '<span class="mono c-emerald" style="font-weight:500;">' + fmtDec(v.cr_pct, 1) + '% <span class="c-muted" style="font-weight:400;">(min ' + fmtInt(v.min_cr_pct) + '%)</span></span>';
                    return (
                      '<tr>' +
                        '<td class="nowrap"><strong>' + escHtml(v.asset) + '</strong>' + (v.is_cap_paused ? ' <span class="tag-badge tag-pending">CAP PAUSED</span>' : '') + '</td>' +
                        '<td class="num-col mono nowrap">' + escHtml(fmtCompactNum(v.amount, false) + ' ' + v.asset) + '</td>' +
                        '<td class="num-col mono nowrap" style="font-weight:500;">' + escHtml(fmtUsd(v.value_usd, 0)) + '</td>' +
                        '<td class="num-col mono nowrap">' + escHtml(fmtUsd(v.vusd_minted_usd, 0)) + '</td>' +
                        '<td class="num-col nowrap">' + crBadge + '</td>' +
                        '<td class="num-col mono nowrap">' + fmtInt(v.open_positions) + '</td>' +
                        '<td class="num-col nowrap"><a class="iotascan-pill" href="' + escHtml(v.iotascan_url || '#') + '" target="_blank" rel="noopener noreferrer">iotascan ↗</a></td>' +
                      '</tr>'
                    );
                  }).join('') +
                '</tbody>' +
              '</table>' +
            '</div>' +
            '<div class="stability-strip">' +
              '<div><div class="mono c-cobalt" style="font-size:11px;font-weight:600;letter-spacing:0.05em;margin-bottom:2px;">' + escHtml(t('defi.ddStabilityTitle')) + '</div><div>' + escHtml(t('defi.ddStabilityBody', { face: fmtCompactUsd(vmSp.vusd_balance_face_usd), mtm: fmtCompactUsd(vmSp.vusd_balance_mtm_usd), spot: fmtDec(vmPeg.amm_spot_price_usd, 4), pos: fmtInt(vmSp.positions_count), fee: fmtDec(vmSp.fee_rate_pct, 1), reb: fmtDec(vmSp.rebate_rate_pct, 1) })) + '</div></div>' +
              (vmSp.iotascan_url ? '<a class="iotascan-pill" href="' + escHtml(vmSp.iotascan_url) + '" target="_blank" rel="noopener noreferrer">StabilityPool ↗</a>' : '') +
            '</div>' +
          '</div>' +
        '</div>';
      ensureMobileReadoutBars(panel);
      initHeroPlateVideos(panel);
      mountSw2Module(panel.querySelector('#sw2-vusd-stress-mount'), 'renderVirtueStressTest');
      bindSw2Glossary(panel);
      return;
    }

    /* 3. #defi/pools-finance */
    if (route === '#defi/pools-finance') {
      const pf = dd.pools_finance || {};
      const pfSwap = pf.swap_volume_30d || {};
      const allMap = {};
      (pf.by_pool_all_time || []).forEach(function (r) { allMap[r.pool_id] = r; });
      const topAll = (pf.by_pool_all_time || [])[0] || { pair: 'stIOTA/VUSD', share_pct: 70.34, volume_usd_all: 24628932 };
      const range = pf.all_time_date_range_utc || ['2025-07-07', '2026-12-21'];
      const mergedPools = (pf.pools || []).map(function (pl) {
        const al = allMap[pl.pool_id] || {};
        return Object.assign({}, pl, {
          volume_usd_all: Number(al.volume_usd_all || 0),
          share_pct_all: Number(al.share_pct || 0),
          swaps_all: Number(al.swaps_all || 0)
        });
      }).sort(function (a, b) {
        const col = STATE.poolsSortCol || 'mtm';
        const dir = STATE.poolsSortDir === 'asc' ? 1 : -1;
        if (col === 'pair') return String(a.pair || '').localeCompare(String(b.pair || '')) * dir;
        if (col === 'swaps30') return (Number(a.swaps_30d || 0) - Number(b.swaps_30d || 0)) * dir;
        if (col === 'vol30') return (Number(a.volume_30d_usd || 0) - Number(b.volume_30d_usd || 0)) * dir;
        if (col === 'volAll') return (a.volume_usd_all - b.volume_usd_all) * dir;
        return (Number(a.mtm_tvl_usd || 0) - Number(b.mtm_tvl_usd || 0)) * dir;
      });
      const volSvg = (window.IOTA_CHARTS && typeof window.IOTA_CHARTS.renderAllTimeDexVolumeChart === 'function')
        ? window.IOTA_CHARTS.renderAllTimeDexVolumeChart(STATE.data, { lang: STATE.lang, source: 'pools' })
        : '';

      const visPools = STATE.poolsShowAll ? mergedPools : mergedPools.slice(0, 8);
      panel.innerHTML =
        '<div class="section-block" id="deepdive-pools-finance">' +
          renderSplitOpener({
            id: 'pools-split-opener',
            plate: DEEPDIVE_PLATES['#defi/pools-finance'],
            kicker: t('deepdives.pools.kicker'),
            title: t('deepdives.pools.title'),
            badgeHtml: '<span class="tag-badge tag-verified">' + escHtml(t('parity.badgeDirectRpcPools')) + '</span>',
            intro: t('w7.opPoolsIntro'),
            facts: [
              { label: t('deepdives.pools.kpiVolAll'), val: fmtCompactUsd(pf.total_volume_all_time_usd), sub: t('parity.opPoolsSwaps', { n: fmtInt(pf.total_swaps_all_time) }), cls: 'c-cobalt' },
              { label: t('deepdives.pools.kpiMtm'), val: fmtCompactUsd(pf.mtm_tvl_usd), sub: 'DefiLlama ' + fmtCompactUsd(pf.defillama_tvl_usd), cls: 'c-emerald' },
              { label: t('deepdives.pools.kpiVol30'), val: fmtCompactUsd(pfSwap.total_volume_usd_30d), sub: t('parity.opPoolsSwaps30d', { n: fmtInt(pfSwap.total_swaps_30d) }), cls: 'c-ink' }
            ],
            chartKind: 'pools',
            htrId: 'dd-pools',
            htrTake: t('w7.htr.poolsTake'),
            htrBody: t('w7.htr.poolsBody')
          }) +
          '<div class="section-block compact-gap">' +
            '<div class="sec-head"><div><div class="sec-kicker">' + escHtml(t('deepdives.pools.chartKicker')) + '</div><h2 class="sec-title">' + escHtml(t('deepdives.pools.chartTitle', { start: range[0], end: range[1] })) + '</h2></div></div>' +
            '<div class="chart-card">' + volSvg + '</div>' +
          '</div>' +
          '<div class="section-block compact-gap">' +
            '<div class="sec-head"><div><div class="sec-kicker">' + escHtml(t('deepdives.pools.auditKicker')) + '</div><h2 class="sec-title">' + escHtml(t('deepdives.pools.auditTitle')) + '</h2></div></div>' +
            '<div class="table-wrap">' +
              '<table class="swiss-table compact-table" id="pools-price-audit-table">' +
                '<thead><tr><th>' + escHtml(t('defi.ddColPair')) + '</th><th>' + escHtml(t('defi.ddColSpot')) + '</th><th>' + escHtml(t('deepdives.pools.colRef')) + '</th><th class="num-col">' + escHtml(t('deepdives.pools.colDev')) + '</th><th class="num-col">' + escHtml(t('defi.ddColMtm')) + '</th><th class="num-col">' + escHtml(t('defi.ddColSwaps')) + '</th></tr></thead>' +
                '<tbody>' +
                  (pf.price_audit || []).map(function (pa) {
                    const dev = Number(pa.deviation_pct || 0);
                    const cls = Math.abs(dev) > 5 ? 'c-red' : (Math.abs(dev) > 1 ? 'c-ochre' : 'c-emerald');
                    return '<tr><td><strong>' + escHtml(pa.pair) + '</strong></td><td class="mono">' + escHtml(pa.amm_spot_label) + '</td><td class="mono c-sec">' + escHtml(pa.reference_label) + '</td><td class="num-col mono nowrap ' + cls + '" style="font-weight:600;">' + (dev > 0 ? '+' : '') + fmtDec(dev, 2) + '%</td><td class="num-col mono nowrap">' + escHtml(fmtUsd(pa.mtm_tvl_usd, 0)) + '</td><td class="num-col mono nowrap">' + fmtInt(pa.swaps_30d) + '</td></tr>';
                  }).join('') +
                '</tbody>' +
              '</table>' +
            '</div>' +
          '</div>' +
          '<div class="section-block compact-gap">' +
            '<div class="sec-head"><div><div class="sec-kicker">' + escHtml(t('deepdives.pools.poolsKicker')) + '</div><h2 class="sec-title">' + escHtml(t('deepdives.pools.poolsTitle')) + '</h2></div></div>' +
            '<div class="table-wrap">' +
              '<table class="swiss-table compact-table" id="pools-all14-sortable-table">' +
                '<thead><tr>' +
                  '<th class="sortable" data-pools-sort="pair">' + escHtml(t('defi.ddColPair')) + sortIndHtml(STATE.poolsSortCol, STATE.poolsSortDir, 'pair') + '</th>' +
                  '<th>' + escHtml(t('defi.ddColReserves')) + '</th>' +
                  '<th class="num-col sortable" data-pools-sort="mtm">' + escHtml(t('defi.ddColMtm')) + sortIndHtml(STATE.poolsSortCol, STATE.poolsSortDir, 'mtm') + '</th>' +
                  '<th class="num-col sortable" data-pools-sort="swaps30">' + escHtml(t('defi.ddColSwaps')) + sortIndHtml(STATE.poolsSortCol, STATE.poolsSortDir, 'swaps30') + '</th>' +
                  '<th class="num-col sortable" data-pools-sort="vol30">' + escHtml(t('defi.ddColVol')) + sortIndHtml(STATE.poolsSortCol, STATE.poolsSortDir, 'vol30') + '</th>' +
                  '<th class="num-col sortable" data-pools-sort="volAll">' + escHtml(t('deepdives.pools.colVolAll')) + sortIndHtml(STATE.poolsSortCol, STATE.poolsSortDir, 'volAll') + '</th>' +
                  '<th class="num-col">' + escHtml(t('defi.ddColFee')) + '</th>' +
                  '<th class="num-col">EXPLORER</th>' +
                '</tr></thead>' +
                '<tbody>' +
                  visPools.map(function (pl) {
                    return '<tr><td class="nowrap"><strong>' + escHtml(pl.pair) + '</strong></td><td class="mono c-sec nowrap" style="font-size:11px;">' + escHtml(fmtCompactNum(pl.reserve_a, false) + ' ' + pl.coin_a_symbol + ' / ' + fmtCompactNum(pl.reserve_b, false) + ' ' + pl.coin_b_symbol) + '</td><td class="num-col mono nowrap" style="font-weight:500;">' + escHtml(fmtUsd(pl.mtm_tvl_usd, 0)) + '</td><td class="num-col mono nowrap">' + fmtInt(pl.swaps_30d) + '</td><td class="num-col mono nowrap c-cobalt">' + escHtml(fmtUsd(pl.volume_30d_usd, 0)) + '</td><td class="num-col mono nowrap">' + escHtml(fmtCompactUsd(pl.volume_usd_all)) + ' <span class="c-muted" style="font-size:11px;">(' + fmtDec(pl.share_pct_all, 1) + '%)</span></td><td class="num-col mono nowrap c-sec">' + fmtDec(pl.trade_fee_pct, 2) + '%</td><td class="num-col nowrap"><a class="iotascan-pill" href="' + escHtml(pl.iotascan_url || ('https://iotascan.com/mainnet/object/' + pl.pool_id)) + '" target="_blank" rel="noopener noreferrer">iotascan ↗</a></td></tr>';
                  }).join('') +
                '</tbody>' +
              '</table>' +
            '</div>' +
            (mergedPools.length > 8
              ? '<div class="show-more-row-bar"><span class="show-more-meta">' + visPools.length + ' / ' + mergedPools.length + ' pools</span><button type="button" class="rail-action-btn" id="btn-toggle-pools-rows">' + escHtml(STATE.poolsShowAll ? t('w7.showTopRows', { k: 8 }) : t('w7.showAllRows', { n: mergedPools.length })) + '</button></div>'
              : '') +
          '</div>' +
        '</div>';
      ensureMobileReadoutBars(panel);
      initHeroPlateVideos(panel);
      return;
    }

    /* 4. #defi/lst-staking */
    if (route === '#defi/lst-staking') {
      const lstA = dd.lst_staking_analytics || {};
      const sw = lstA.swirl_sunset || {};
      const idunn = lstA.idunn_staking || {};
      const pvp = lstA.pool_vs_provider || [];
      const lstMode = STATE.lstChartMode || 'rate';
      const lstWin = STATE.lstFlowWin || 'all';
      const lstSvg = (window.IOTA_CHARTS && typeof window.IOTA_CHARTS.renderLstExchangeRateChart === 'function')
        ? window.IOTA_CHARTS.renderLstExchangeRateChart(lstA, { lang: STATE.lang, mode: lstMode, window: lstWin })
        : '';
      const lstChartTitle = lstMode === 'tvl'
        ? t(lstWin === 'recent' ? 'wave4Addons.lstFlowTitleRecent' : 'wave4Addons.lstFlowTitleAll')
        : t('deepdives.lst.chartTitleRate');
      const spotUsd = Number((STATE.data.market_and_derivatives && STATE.data.market_and_derivatives.spot_reference_price_usd) || 0.0242);
      const sz1k = Math.round(1000 / Math.max(0.001, spotUsd));
      const sz10k = Math.round(10000 / Math.max(0.001, spotUsd));

      const lstTotUsd = STATE.data.defi_and_bridges && STATE.data.defi_and_bridges.direct_rpc_lst_total_usd
        ? Number(STATE.data.defi_and_bridges.direct_rpc_lst_total_usd)
        : 0;
      panel.innerHTML =
        '<div class="section-block" id="deepdive-lst-staking">' +
          renderSplitOpener({
            id: 'lst-split-opener',
            plate: DEEPDIVE_PLATES['#defi/lst-staking'],
            kicker: t('deepdives.lst.kicker'),
            title: t('deepdives.lst.title'),
            badgeHtml: '<span class="tag-badge tag-cobalt">' + escHtml(t('parity.badge4Lsts')) + '</span>',
            intro: t('w7.opLstIntro'),
            facts: [
              { label: t('w7.ed3M2Lbl'), val: fmtCompactUsd(lstTotUsd), sub: 'stIOTA · vIOTA · IDUNN · BALDUR', cls: 'c-cobalt' },
              { label: t('deepdives.lst.sunsetM2'), val: fmtCompactIota(sw.remaining_underlying_iota, false), sub: t('parity.opLstSwirlRem'), cls: 'c-ochre' },
              { label: t('deepdives.lst.sunsetM3'), val: fmtCompactIota(sw.tokenlabs_nov_dec_net_inflow_iota, true), sub: t('parity.opLstTlNetFlow'), cls: 'c-emerald' }
            ],
            chartKind: 'lst',
            htrId: 'dd-lst',
            htrTake: t('w7.htr.lstTake'),
            htrBody: t('w7.htr.lstBody')
          }) +

          /* Swirl Sunset Alert Card */
          '<div class="sunset-alert-box" id="lst-swirl-sunset-card">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:8px;">' +
              '<div class="depeg-alert-title" style="margin:0;">⚠ ' + escHtml(t('deepdives.lst.sunsetTitle')) + '</div>' +
              '<span class="tag-badge tag-pending">' + escHtml(t('deepdives.lst.sunsetBadgePausedFalse')) + '</span>' +
            '</div>' +
            '<div style="font-size:12.5px;color:#333333;line-height:1.55;">' + escHtml(sw.press_vs_onchain_note || '') + '</div>' +
            '<div class="sunset-meta-row">' +
              '<div class="sunset-meta-cell"><div class="win-kpi-label">' + escHtml(t('deepdives.lst.sunsetM1')) + '</div><div class="mono c-red" style="font-size:16px;font-weight:600;">' + escHtml(fmtCompactIota(sw.nov_dec_net_outflow_iota, true)) + '</div></div>' +
              '<div class="sunset-meta-cell"><div class="win-kpi-label">' + escHtml(t('deepdives.lst.sunsetM2')) + '</div><div class="mono" style="font-size:16px;font-weight:600;">' + escHtml(fmtCompactIota(sw.remaining_underlying_iota, false)) + '</div></div>' +
              '<div class="sunset-meta-cell"><div class="win-kpi-label">' + escHtml(t('deepdives.lst.sunsetM3')) + '</div><div class="mono c-emerald" style="font-size:16px;font-weight:600;">' + escHtml(fmtCompactIota(sw.tokenlabs_nov_dec_net_inflow_iota, true)) + '</div></div>' +
              '<div class="sunset-meta-cell"><div class="win-kpi-label">' + escHtml(t('deepdives.lst.sunsetM4')) + '</div><div class="mono c-cobalt" style="font-size:16px;font-weight:600;">' + escHtml(fmtCompactIota(sw.all_time_fees_collected_iota, false)) + '</div></div>' +
            '</div>' +
            '<div style="font-size:11.5px;color:#525252;margin-top:6px;"><strong>' + escHtml(t('deepdives.lst.sunsetPeakTitle')) + '</strong> ' +
              (sw.peak_exit_days || []).slice(0, 4).map(function (d) { return d.d + ' (' + fmtCompactIota(d.net_iota, true) + ')'; }).join(' · ') +
            '</div>' +
            '<div style="font-size:11.5px;color:#525252;margin-top:6px;">' + escHtml(sw.iota_evm_distinction_note || '') + '</div>' +
          '</div>' +

          /* Idunn Staking (IDUNN & BALDUR) Challenger Card */
          '<div class="idunn-card" id="lst-idunn-card">' +
            '<div style="display:flex;align-items:flex-start;justify-content:space-between;flex-wrap:wrap;gap:10px;">' +
              '<div>' +
                '<div class="sec-kicker" style="color:#15803D;margin-bottom:2px;">' + escHtml(t('deepdives.lst.idunnKicker')) + '</div>' +
                '<h2 style="margin:0 0 4px;font-size:18px;font-weight:500;">' + escHtml(t('deepdives.lst.idunnTitle')) + '</h2>' +
                '<div class="mono c-emerald" style="font-size:11.5px;font-weight:500;">' + escHtml(t('deepdives.lst.idunnCombined', {
                  iota: fmtCompactIota(idunn.combined_tvl_iota, false),
                  usd: fmtCompactUsd(idunn.combined_tvl_usd),
                  pct: fmtDec(idunn.pct_of_swirl_tvl, 1),
                  rfee: fmtDec(idunn.reward_fee_pct, 1),
                  efee: fmtDec(idunn.instant_exit_fee_pct, 1)
                })) + '</div>' +
              '</div>' +
              '<div class="controls-row">' +
                '<a class="dossier-ext-link" href="' + escHtml(idunn.website || 'https://idunnstaking.com/') + '" target="_blank" rel="noopener noreferrer">idunnstaking.com ↗</a>' +
                '<a class="dossier-ext-link" href="' + escHtml(idunn.x_url || 'https://x.com/Idunnstaking') + '" target="_blank" rel="noopener noreferrer">@Idunnstaking ↗</a>' +
                '<button type="button" class="cta-btn cta-btn-sm" data-entity-id="idunn-staking">Dossier →</button>' +
              '</div>' +
            '</div>' +
            '<p style="font-size:12px;color:#4A4A4A;margin:10px 0 4px;line-height:1.5;">' + escHtml(idunn.architecture_note || '') + '</p>' +
            '<p style="font-size:11.5px;color:#737373;margin:0;line-height:1.45;">' + escHtml(idunn.operator_note || '') + '</p>' +
            '<div class="idunn-pool-grid-2">' +
              (idunn.pools || []).map(function (ip) {
                return (
                  '<div class="idunn-pool-card">' +
                    '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">' +
                      '<strong style="font-size:15px;">' + escHtml(ip.symbol) + '</strong>' +
                      '<a class="iotascan-pill" href="' + escHtml(ip.iotascan_url || '#') + '" target="_blank" rel="noopener noreferrer">Pool ↗</a>' +
                    '</div>' +
                    '<div class="mono c-emerald" style="font-size:17px;font-weight:600;margin-bottom:3px;">' + escHtml(fmtIota(ip.total_staked_iota, 0)) + ' <span class="c-muted" style="font-size:11px;font-weight:400;">(' + escHtml(fmtUsd(ip.tvl_usd, 0)) + ')</span></div>' +
                    '<div class="mono c-sec" style="font-size:11px;margin-bottom:6px;">' + escHtml(t('deepdives.lst.idunnSlots', { n: fmtInt(ip.validator_slots), rate: fmtDec(ip.exchange_rate_iota, 4), date: ip.launch_date_utc })) + '</div>' +
                    '<div style="font-size:11.5px;color:#4A4A4A;">' + escHtml(ip.strategy || '') + '</div>' +
                  '</div>'
                );
              }).join('') +
            '</div>' +
          '</div>' +

          /* [ 01 ] Historical Exchange Rate & Net Flow Chart */
          '<div class="section-block compact-gap">' +
            '<div class="sec-head">' +
              '<div><div class="sec-kicker">' + escHtml(t('deepdives.lst.chartKicker')) + '</div><h2 class="sec-title">' + escHtml(lstChartTitle) + '</h2></div>' +
              '<div class="sec-right controls-row">' +
                (lstMode === 'tvl'
                  ? '<div class="seg-toggle seg-toggle-sm" role="group" aria-label="LST net flow window" id="lst-flow-window-toggle">' +
                      '<button type="button" class="seg-btn ' + (lstWin === 'all' ? 'active' : '') + '" data-lst-flow-win="all">' + escHtml(t('wave4Addons.lstFlowAll')) + '</button>' +
                      '<button type="button" class="seg-btn ' + (lstWin === 'recent' ? 'active' : '') + '" data-lst-flow-win="recent">' + escHtml(t('wave4Addons.lstFlowRecent')) + '</button>' +
                    '</div>'
                  : '') +
                '<div class="seg-toggle" role="group" aria-label="LST chart view" id="lst-chart-mode-toggle">' +
                  '<button type="button" class="seg-btn ' + (lstMode === 'rate' ? 'active' : '') + '" data-lst-mode="rate">' + escHtml(t('deepdives.lst.modeRate')) + '</button>' +
                  '<button type="button" class="seg-btn ' + (lstMode === 'tvl' ? 'active' : '') + '" data-lst-mode="tvl">' + escHtml(t('deepdives.lst.modeTvl')) + '</button>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="chart-card">' +
              lstSvg +
              '<div class="chart-footnote"><span>' + escHtml(t('wave4Addons.lstFlowFootNote')) + '</span></div>' +
            '</div>' +
          '</div>' +

          /* [ 02 ] Interactive AMM vs Direct Provider Swap / Unstake Advisor */
          '<div class="section-block compact-gap">' +
            '<div class="advisor-box" id="lst-swap-advisor">' +
              '<div class="sec-head" style="margin-bottom:12px;">' +
                '<div><div class="sec-kicker">' + escHtml(t('deepdives.lst.advKicker')) + '</div><h2 class="sec-title" style="font-size:19px;">' + escHtml(t('deepdives.lst.advTitle')) + '</h2><p style="font-size:12px;color:#4A4A4A;margin:4px 0 0;">' + escHtml(t('deepdives.lst.advSub')) + '</p></div>' +
              '</div>' +
              '<div class="advisor-controls">' +
                '<div class="seg-toggle seg-toggle-sm" role="group" aria-label="LST asset selector" id="lst-adv-asset-toggle">' +
                  '<button type="button" class="seg-btn ' + (STATE.lstAdvAsset === 'stIOTA' ? 'active' : '') + '" data-lst-adv-asset="stIOTA">stIOTA (Swirl)</button>' +
                  '<button type="button" class="seg-btn ' + (STATE.lstAdvAsset === 'vIOTA' ? 'active' : '') + '" data-lst-adv-asset="vIOTA">vIOTA (TokenLabs)</button>' +
                  '<button type="button" class="seg-btn ' + (STATE.lstAdvAsset === 'IDUNN' ? 'active' : '') + '" data-lst-adv-asset="IDUNN">IDUNN</button>' +
                  '<button type="button" class="seg-btn ' + (STATE.lstAdvAsset === 'BALDUR' ? 'active' : '') + '" data-lst-adv-asset="BALDUR">BALDUR</button>' +
                '</div>' +
                '<div class="seg-toggle seg-toggle-sm" role="group" aria-label="Swap direction" id="lst-adv-dir-toggle">' +
                  '<button type="button" class="seg-btn ' + (STATE.lstAdvDir === 'buy' ? 'active' : '') + '" data-lst-adv-dir="buy">' + escHtml(t('deepdives.lst.advDirBuy')) + '</button>' +
                  '<button type="button" class="seg-btn ' + (STATE.lstAdvDir === 'sell' ? 'active' : '') + '" data-lst-adv-dir="sell">' + escHtml(t('deepdives.lst.advDirSell')) + '</button>' +
                '</div>' +
                '<div class="controls-row">' +
                  '<button type="button" class="preset-btn" data-lst-adv-size="10000">10K IOTA</button>' +
                  '<button type="button" class="preset-btn" data-lst-adv-size="100000">100K IOTA</button>' +
                  '<button type="button" class="preset-btn" data-lst-adv-size="' + sz1k + '">$1K</button>' +
                  '<button type="button" class="preset-btn" data-lst-adv-size="' + sz10k + '">$10K</button>' +
                  '<input type="number" class="swiss-input" id="lst-adv-custom-input" min="100" step="1000" value="' + Number(STATE.lstAdvSizeIota || 100000) + '" aria-label="' + escHtml(t('deepdives.lst.advCustomLbl')) + '" />' +
                '</div>' +
              '</div>' +
              '<div class="advisor-grid-2">' +
                '<div class="advisor-card" id="lst-adv-amm-card">' +
                  '<div class="win-kpi-label">' + escHtml(t('deepdives.lst.advAmmTitle')) + '</div>' +
                  '<div class="win-kpi-val" id="lst-adv-amm-out" style="font-size:21px;">—</div>' +
                  '<div class="win-kpi-sub" id="lst-adv-amm-sub">—</div>' +
                '</div>' +
                '<div class="advisor-card" id="lst-adv-dir-card">' +
                  '<div class="win-kpi-label">' + escHtml(t('deepdives.lst.advDirectTitle')) + '</div>' +
                  '<div class="win-kpi-val c-emerald" id="lst-adv-dir-out" style="font-size:21px;">—</div>' +
                  '<div class="win-kpi-sub" id="lst-adv-dir-sub">—</div>' +
                '</div>' +
              '</div>' +
              '<div class="advisor-verdict" id="lst-adv-verdict">—</div>' +
            '</div>' +
            '<div class="sub-panel">' +
              '<div class="sub-panel-title">' + escHtml(t('deepdives.lst.advMatrixTitle')) + '</div>' +
              '<div class="table-wrap">' +
                '<table class="swiss-table compact-table" id="lst-benchmark-matrix">' +
                  '<thead><tr><th>PAIR / ASSET</th><th>DIRECTION</th><th>SIZE</th><th class="num-col">AMM OUT</th><th class="num-col">DIRECT OUT</th><th class="num-col">AMM VS DIRECT</th><th class="num-col">VERDICT</th></tr></thead>' +
                  '<tbody>' +
                    pvp.map(function (r) {
                      const dlt = r.amm_vs_direct_delta_pct != null ? Number(r.amm_vs_direct_delta_pct) : null;
                      return (
                        '<tr>' +
                          '<td class="nowrap"><strong>' + escHtml(r.pair || r.asset) + '</strong></td>' +
                          '<td class="mono c-sec nowrap" style="font-size:11px;">' + escHtml(r.direction) + '</td>' +
                          '<td class="mono nowrap">' + escHtml(r.size_label) + '</td>' +
                          '<td class="num-col mono nowrap">' + (r.amm_out != null ? fmtDec(r.amm_out, 1) : '—') + '</td>' +
                          '<td class="num-col mono nowrap c-emerald">' + (r.direct_out != null ? fmtDec(r.direct_out, 1) : '—') + '</td>' +
                          '<td class="num-col mono nowrap ' + (dlt != null && dlt < -5 ? 'c-red' : 'c-sec') + '">' + (dlt != null ? (dlt > 0 ? '+' : '') + fmtDec(dlt, 2) + '%' : '—') + '</td>' +
                          '<td class="num-col nowrap"><span class="tag-badge ' + (String(r.verdict || '').indexOf('Direct') !== -1 || String(r.verdict || '').indexOf('0%') !== -1 ? 'tag-verified' : 'tag-pending') + '">' + escHtml(r.verdict) + '</span></td>' +
                        '</tr>'
                      );
                    }).join('') +
                  '</tbody>' +
                '</table>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';
      updateLstSwapAdvisor();
      ensureMobileReadoutBars(panel);
      initHeroPlateVideos(panel);
      return;
    }

    /* 5. #network/wallets-builders */
    if (route === '#network/wallets-builders') {
      const as = na.active_senders || {};
      const md = na.move_deployments || {};
      const gp = na.gas_percentiles || {};
      const txe = na.tx_economics || {};
      const txWin = ['30d', '90d', '180d'].indexOf(STATE.txEconWin) !== -1 ? STATE.txEconWin : '90d';
      const txWinLbl = fmtWinBadgeLocalized(txWin);
      const txWinDays = txWin === '30d' ? 30 : txWin === '180d' ? 180 : 90;
      const txWinSum = txe['window_' + txWin] || txe.window_90d || txe.window_30d || {};
      const txWinRange = Array.isArray(txWinSum.date_range_utc) ? txWinSum.date_range_utc : ['—', '—'];
      const aMode = STATE.adoptionChartMode === 'deploys' ? 'deploys' : 'wallets';
      const adoptSvg = (window.IOTA_CHARTS && typeof window.IOTA_CHARTS.renderAdoptionMomentumChart === 'function')
        ? window.IOTA_CHARTS.renderAdoptionMomentumChart(STATE.data, {
            lang: STATE.lang,
            mode: aMode,
            scope: STATE.dauScope || 'organic',
            cadence: STATE.dauCadence || 'daily',
            windowDays: (STATE.dauCadence === 'weekly') ? (Number(STATE.dauWinWeeks || 26) === 26 ? 180 : 90) : Number(STATE.dauWinDays || 90),
            windowWeeks: Number(STATE.dauWinWeeks || 26),
            window: (STATE.dauCadence === 'weekly') ? (Number(STATE.dauWinWeeks || 26) + 'w') : (Number(STATE.dauWinDays || 90) + 'd')
          })
        : '';
      const txEconSvg = (window.IOTA_CHARTS && typeof window.IOTA_CHARTS.renderAdoptionMomentumChart === 'function')
        ? window.IOTA_CHARTS.renderAdoptionMomentumChart(STATE.data, {
            lang: STATE.lang,
            mode: 'tx_economics',
            window: txWin,
            windowDays: txWinDays
          })
        : '';
      const gasSvg = (window.IOTA_CHARTS && typeof window.IOTA_CHARTS.renderGasPercentilesChart === 'function')
        ? window.IOTA_CHARTS.renderGasPercentilesChart(gp, { lang: STATE.lang, scope: STATE.gasScope, gasType: STATE.gasType, unit: STATE.gasUnit, windowWeeks: STATE.gasWinWeeks })
        : '';

      const pctRows = [];
      ['30d', '90d', '180d'].forEach(function (wk) {
        const w = gp.windows && gp.windows[wk];
        if (!w) return;
        [
          { lbl: wk.toUpperCase() + ' · Organic Non-HFT (Comp)', tx: w.organic_tx, iota: w.non_hft_organic.comp_gas_iota, usd: w.non_hft_organic.comp_gas_usd, cls: 'c-emerald' },
          { lbl: wk.toUpperCase() + ' · Organic Non-HFT (Net incl. Storage)', tx: w.organic_tx, iota: w.non_hft_organic.net_gas_iota, usd: w.non_hft_organic.net_gas_usd, cls: 'c-cobalt' },
          { lbl: wk.toUpperCase() + ' · All Mainnet PTBs (Comp)', tx: w.ptb_tx, iota: w.all_ptb.comp_gas_iota, usd: w.all_ptb.comp_gas_usd, cls: 'c-sec' }
        ].forEach(function (row) {
          pctRows.push(
            '<tr>' +
              '<td style="font-weight:500;">' + escHtml(row.lbl) + '</td>' +
              '<td class="num-col mono nowrap">' + fmtCompactCount(row.tx) + '</td>' +
              '<td class="num-col mono nowrap ' + row.cls + '">' + fmtDec(row.iota.p50, 4) + ' IOTA <span class="c-muted">($' + fmtDec(row.usd.p50, 5) + ')</span></td>' +
              '<td class="num-col mono nowrap">' + fmtDec(row.iota.p75, 4) + ' IOTA</td>' +
              '<td class="num-col mono nowrap">' + fmtDec(row.iota.p95, 4) + ' IOTA <span class="c-muted">($' + fmtDec(row.usd.p95, 5) + ')</span></td>' +
              '<td class="num-col mono nowrap">' + fmtDec(row.iota.p99, 4) + ' IOTA <span class="c-muted">($' + fmtDec(row.usd.p99, 5) + ')</span></td>' +
            '</tr>'
          );
        });
      });

      const soW = as.summary_organic || {};
      panel.innerHTML =
        '<div class="section-block" id="deepdive-wallets-builders">' +
          renderSplitOpener({
            id: 'wallets-split-opener',
            kicker: t('deepdives.wallets.kicker'),
            title: t('deepdives.wallets.title'),
            badgeHtml: '<span class="tag-badge tag-verified">' + escHtml(t('parity.badgeFlatGas')) + '</span><span class="tag-badge tag-cobalt">' + escHtml(t('parity.badgeMovePkgs', { n: fmtInt(md.total_packages_published_all_time) })) + '</span>',
            intro: t('w7.opWalletsIntro'),
            facts: [
              { label: t('parity.opWalletsOrgMau'), val: fmtInt(soW.mau_organic_30d || as.active_30d_excl_turingcerts), sub: t('parity.opWalletsExclTc'), cls: 'c-emerald' },
              { label: t('parity.opWalletsMovePkgs'), val: fmtInt(md.total_packages_published_all_time), sub: t('parity.opWalletsPublishedAll'), cls: 'c-cobalt' },
              { label: t('parity.opWalletsMedGas'), val: '0.0010 IOTA', sub: t('parity.opWalletsFlatComp'), cls: 'c-ink' }
            ],
            chartKind: 'wallets',
            htrId: 'dd-wallets',
            htrTake: t('w7.htr.walletsTake'),
            htrBody: t('w7.htr.walletsBody')
          }) +
          buildOrganicDauCardsHtml(as) +
          buildOrganicPeakCalloutHtml(as) +
          '<div class="section-block compact-gap">' +
            '<div class="sec-head">' +
              '<div><div class="sec-kicker">' + escHtml(t('deepdives.wallets.chartKicker')) + '</div><h2 class="sec-title">' + escHtml(aMode === 'deploys' ? t('overview.pulseChartTitleDeploys') : getDauChartTitle()) + '</h2></div>' +
              '<div class="sec-right"><div class="seg-toggle seg-toggle-sm" role="group"><button type="button" class="seg-btn ' + (aMode === 'wallets' ? 'active' : '') + '" data-adopt-mode="wallets">' + escHtml(t('overview.pulseModeWallets')) + '</button><button type="button" class="seg-btn ' + (aMode === 'deploys' ? 'active' : '') + '" data-adopt-mode="deploys">' + escHtml(t('overview.pulseModeDeploys')) + '</button></div></div>' +
            '</div>' +
            '<div class="chart-card">' +
              (aMode === 'wallets' ? buildDauControlsBarHtml() : '') +
              adoptSvg +
            '</div>' +
          '</div>' +
          '<div class="section-block compact-gap" id="wallets-txecon-section">' +
            '<div class="sec-head">' +
              '<div><div class="sec-kicker">' + escHtml(t('deepdives.wallets.txEconKicker')) + '</div><h2 class="sec-title">' + escHtml(t('deepdives.wallets.txEconTitle', { win: txWinLbl })) + '</h2></div>' +
              '<div class="sec-right controls-row">' +
                '<div class="seg-toggle seg-toggle-sm" role="group" aria-label="TX economics timeframe" id="txecon-window-toggle">' +
                  '<button type="button" class="seg-btn ' + (txWin === '30d' ? 'active' : '') + '" data-txecon-win="30d">' + escHtml(fmtWinBadgeLocalized('30d')) + '</button>' +
                  '<button type="button" class="seg-btn ' + (txWin === '90d' ? 'active' : '') + '" data-txecon-win="90d">' + escHtml(fmtWinBadgeLocalized('90d')) + '</button>' +
                  '<button type="button" class="seg-btn ' + (txWin === '180d' ? 'active' : '') + '" data-txecon-win="180d">' + escHtml(fmtWinBadgeLocalized('180d')) + '</button>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="scorecard-grid-4" id="txecon-kpi-grid" style="margin-bottom:16px;">' +
              '<div class="score-card accent-emerald"><div class="score-kicker">' + escHtml(t('deepdives.wallets.txEconKpi1', { win: txWinLbl })) + '</div><div class="score-val c-emerald">' + fmtDec(txWinSum.ptb_success_rate_pct || 0, 2) + '%</div><div class="score-sub">' + fmtCompactCount(txWinSum.ptb_success_tx || 0) + ' / ' + fmtCompactCount(txWinSum.fee_paying_ptb_tx || 0) + ' PTBs</div></div>' +
              '<div class="score-card accent-cobalt"><div class="score-kicker">' + escHtml(t('deepdives.wallets.txEconKpi2', { win: txWinLbl })) + '</div><div class="score-val c-cobalt">' + fmtDec(txWinSum.gasless_ptb_pct || 0, 2) + '%</div><div class="score-sub">' + fmtCompactCount(txWinSum.gasless_ptb_tx || 0) + ' gas-sponsored PTBs</div></div>' +
              '<div class="score-card accent-teal"><div class="score-kicker">' + escHtml(t('deepdives.wallets.txEconKpi3')) + '</div><div class="score-val">' + fmtDec(txWinSum.avg_daily_ptb_tps || 0, 2) + '<span class="score-unit">/ ' + fmtDec(txWinSum.peak_daily_ptb_tps || 0, 2) + '</span></div><div class="score-sub">Peak ' + escHtml(txWinSum.peak_ptb_day_utc || '—') + ' · Total ' + fmtDec(txWinSum.avg_daily_total_tps || 0, 1) + ' TPS</div></div>' +
              '<div class="score-card accent-ochre"><div class="score-kicker">' + escHtml(t('deepdives.wallets.txEconKpi4')) + '</div><div class="score-val">' + fmtDec(txWinSum.median_comp_gas_iota || 0, 4) + '<span class="score-unit">IOTA</span></div><div class="score-sub">P95: ' + fmtDec(txWinSum.p95_comp_gas_iota || 0, 4) + ' IOTA ($' + fmtDec(txWinSum.median_comp_gas_usd || 0, 5) + ')</div></div>' +
            '</div>' +
            '<div class="chart-card">' +
              txEconSvg +
              '<div class="chart-footnote"><span>' + escHtml(t('deepdives.wallets.txEconChartNote', { start: txWinRange[0], end: txWinRange[1], days: txWinSum.days_covered || txWinDays })) + '</span></div>' +
            '</div>' +
          '</div>' +
          '<div class="section-block compact-gap" id="wallets-gas-percentiles-section">' +
            '<div class="sec-head">' +
              '<div><div class="sec-kicker">' + escHtml(t('deepdives.wallets.gasKicker')) + '</div><h2 class="sec-title">' + escHtml(t('deepdives.wallets.gasTitle')) + '</h2></div>' +
              '<div class="sec-right controls-row">' +
                '<div class="seg-toggle seg-toggle-sm" role="group" id="gas-scope-toggle">' +
                  '<button type="button" class="seg-btn ' + (STATE.gasScope === 'organic' ? 'active' : '') + '" data-gas-scope="organic">' + escHtml(t('deepdives.wallets.scopeOrganic')) + '</button>' +
                  '<button type="button" class="seg-btn ' + (STATE.gasScope === 'all_ptb' ? 'active' : '') + '" data-gas-scope="all_ptb">' + escHtml(t('deepdives.wallets.scopeAll')) + '</button>' +
                '</div>' +
                '<div class="seg-toggle seg-toggle-sm" role="group" id="gas-type-toggle">' +
                  '<button type="button" class="seg-btn ' + (STATE.gasType === 'comp' ? 'active' : '') + '" data-gas-type="comp">' + escHtml(t('deepdives.wallets.typeComp')) + '</button>' +
                  '<button type="button" class="seg-btn ' + (STATE.gasType === 'net' ? 'active' : '') + '" data-gas-type="net">' + escHtml(t('deepdives.wallets.typeNet')) + '</button>' +
                '</div>' +
                '<div class="seg-toggle seg-toggle-sm" role="group" id="gas-unit-toggle">' +
                  '<button type="button" class="seg-btn ' + (STATE.gasUnit === 'iota' ? 'active' : '') + '" data-gas-unit="iota">' + escHtml(t('deepdives.wallets.unitIota')) + '</button>' +
                  '<button type="button" class="seg-btn ' + (STATE.gasUnit === 'usd' ? 'active' : '') + '" data-gas-unit="usd">' + escHtml(t('deepdives.wallets.unitUsd')) + '</button>' +
                '</div>' +
                '<div class="seg-toggle seg-toggle-sm" role="group" id="gas-weeks-toggle">' +
                  '<button type="button" class="seg-btn ' + (STATE.gasWinWeeks === 13 ? 'active' : '') + '" data-gas-weeks="13">' + escHtml(t('deepdives.wallets.win90')) + '</button>' +
                  '<button type="button" class="seg-btn ' + (STATE.gasWinWeeks === 27 ? 'active' : '') + '" data-gas-weeks="27">' + escHtml(t('deepdives.wallets.win180')) + '</button>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="chart-card" style="margin-bottom:18px;">' + gasSvg + '</div>' +
            '<div class="table-wrap">' +
              '<table class="swiss-table compact-table" id="gas-percentiles-table">' +
                '<thead><tr><th>' + escHtml(t('deepdives.wallets.colWin')) + '</th><th class="num-col">' + escHtml(t('deepdives.wallets.colTx')) + '</th><th class="num-col">P50 (MEDIAN)</th><th class="num-col">P75</th><th class="num-col">P95</th><th class="num-col">P99</th></tr></thead>' +
                '<tbody>' + pctRows.join('') + '</tbody>' +
              '</table>' +
            '</div>' +
            (gp.storage_tail_note ? '<div class="editorial-footnote">' + escHtml(gp.storage_tail_note) + '</div>' : '') +
          '</div>' +
        '</div>';
      ensureMobileReadoutBars(panel);
      return;
    }

    /* 6. #network/gasless-ux */
    if (route === '#network/gasless-ux') {
      const gs30 = gs.summary_30d || {};
      const gChartWin = ['30d', '90d', '180d', 'all'].indexOf(STATE.gaslessChartWin) !== -1 ? STATE.gaslessChartWin : '90d';
      const gChartWinLbl = fmtWinBadgeLocalized(gChartWin);
      const gChartDays = gChartWin === '30d' ? 30 : gChartWin === '90d' ? 90 : gChartWin === '180d' ? 180 : null;
      const gsChartSum = gChartWin === '30d'
        ? gs30
        : gChartWin === '90d'
          ? (gs.summary_90d || gs30)
          : gChartWin === '180d'
            ? (gs.summary_180d || gs30)
            : (gs.summary_all_time || gs30);
      const gWin = STATE.gaslessWin || '30d';
      const gWinLbl = winDisplayLabel(gWin);
      const rawRows = ((gs.by_project_windows && gs.by_project_windows[gWin]) || gs.by_project || []).map(function (r) {
        return {
          id: r.id,
          name: r.name,
          entity_group: r.entity_group,
          tx_total: Number(r.tx_total != null ? r.tx_total : (r.tx_30d || 0)),
          sponsored_tx: Number(r.sponsored_tx != null ? r.sponsored_tx : (r.sponsored_tx_30d || 0)),
          sponsored_pct: Number(r.sponsored_pct != null ? r.sponsored_pct : (r.sponsored_pct_30d || 0)),
          unique_users: Number(r.unique_sponsored_users != null ? r.unique_sponsored_users : (r.unique_senders_30d || 0)),
          net_sub_iota: Number(r.net_gas_subsidy_iota || 0),
          net_sub_usd: Number(r.net_gas_subsidy_usd || 0)
        };
      }).sort(function (a, b) {
        const col = STATE.gaslessSortCol || 'sponsored_tx';
        const dir = STATE.gaslessSortDir === 'asc' ? 1 : -1;
        if (col === 'name') return String(a.name || '').localeCompare(String(b.name || '')) * dir;
        return (Number(a[col] || 0) - Number(b[col] || 0)) * dir;
      });
      const gaslessSvg = (window.IOTA_CHARTS && typeof window.IOTA_CHARTS.renderAdoptionMomentumChart === 'function')
        ? window.IOTA_CHARTS.renderAdoptionMomentumChart(STATE.data, { lang: STATE.lang, mode: 'gasless', window: gChartWin, windowDays: gChartDays })
        : '';

      const allSponsors = gs.top_sponsors || [];
      const visSponsors = STATE.gaslessShowAll ? allSponsors : allSponsors.slice(0, 8);
      panel.innerHTML =
        '<div class="section-block" id="deepdive-gasless-ux">' +
          renderSplitOpener({
            id: 'gasless-split-opener',
            kicker: t('deepdives.gasless.kicker'),
            title: t('deepdives.gasless.title'),
            badgeHtml: '<span class="tag-badge tag-verified">' + escHtml(t('parity.badgeRwGasless', { pct: fmtDec(gs30.real_world_gasless_pct, 2) })) + '</span>',
            intro: t('w7.opGaslessIntro'),
            facts: [
              { label: t('deepdives.gasless.kpiRw'), val: fmtDec(gs30.real_world_gasless_pct, 2) + '%', sub: t('parity.opGaslessSponRw', { n: fmtInt(gs30.real_world_gasless_tx) }), cls: 'c-emerald' },
              { label: t('deepdives.gasless.kpiSub'), val: fmtUsd(gs.real_world_30d_subsidy_usd || 40.26, 2), sub: t('parity.opGaslessPer30d', { val: fmtIota(gs.real_world_30d_subsidy_iota || 1664, 0) }), cls: 'c-ochre' },
              { label: t('deepdives.gasless.kpiMainnetDyn', { win: gChartWinLbl }), val: fmtDec(gsChartSum.gasless_ptb_pct, 2) + '%', sub: t('parity.opGaslessOrganicPct', { pct: fmtDec(gsChartSum.organic_gasless_pct, 1) }), cls: 'c-cobalt' }
            ],
            chartKind: 'gasless',
            htrId: 'dd-gasless',
            htrTake: t('w7.htr.gaslessTake'),
            htrBody: t('w7.htr.gaslessBody')
          }) +
          '<div class="section-block compact-gap" id="gasless-chart-section">' +
            '<div class="sec-head">' +
              '<div><div class="sec-kicker">' + escHtml(t('deepdives.gasless.chartKicker', { win: gChartWinLbl })) + '</div><h2 class="sec-title">' + escHtml(t('deepdives.gasless.chartTitle', { win: gChartWinLbl })) + '</h2></div>' +
              '<div class="sec-right controls-row">' +
                '<div class="seg-toggle seg-toggle-sm" role="group" aria-label="Gasless chart timeframe" id="gasless-window-toggle">' +
                  '<button type="button" class="seg-btn ' + (gChartWin === '30d' ? 'active' : '') + '" data-gasless-chart-win="30d">' + escHtml(fmtWinBadgeLocalized('30d')) + '</button>' +
                  '<button type="button" class="seg-btn ' + (gChartWin === '90d' ? 'active' : '') + '" data-gasless-chart-win="90d">' + escHtml(fmtWinBadgeLocalized('90d')) + '</button>' +
                  '<button type="button" class="seg-btn ' + (gChartWin === '180d' ? 'active' : '') + '" data-gasless-chart-win="180d">' + escHtml(fmtWinBadgeLocalized('180d')) + '</button>' +
                  '<button type="button" class="seg-btn ' + (gChartWin === 'all' ? 'active' : '') + '" data-gasless-chart-win="all">' + escHtml(fmtWinBadgeLocalized('all')) + '</button>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="chart-card" style="margin-bottom:26px;">' +
              '<div class="tier2-top"><div class="mono" style="font-size:11px;letter-spacing:0.04em;color:#525252;">' + escHtml(t('deepdives.gasless.chartMeta', { allPct: fmtDec(gsChartSum.gasless_ptb_pct, 2), orgPct: fmtDec(gsChartSum.organic_gasless_pct, 2), spon: fmtCompactCount(gsChartSum.gasless_ptb_tx || 0), tot: fmtCompactCount(gsChartSum.fee_paying_ptb_tx || 0) })) + '</div></div>' +
              gaslessSvg +
              (gChartWin === 'all' ? '<div class="chart-footnote"><span>' + escHtml(t('deepdives.gasless.chartAllNote')) + '</span></div>' : '') +
            '</div>' +
          '</div>' +
          '<div class="section-block compact-gap">' +
            '<div class="sec-head">' +
              '<div><div class="sec-kicker">' + escHtml(t('deepdives.gasless.whoUsesKicker')) + '</div><h2 class="sec-title">' + escHtml(t('deepdives.gasless.whoUsesTitle', { win: gWinLbl })) + '</h2></div>' +
              '<div class="sec-right"><div class="seg-toggle seg-toggle-sm" role="group" id="gasless-win-toggle">' +
                '<button type="button" class="seg-btn ' + (gWin === '30d' ? 'active' : '') + '" data-gasless-win="30d">' + escHtml(fmtWinBadgeLocalized('30d')) + '</button>' +
                '<button type="button" class="seg-btn ' + (gWin === '90d' ? 'active' : '') + '" data-gasless-win="90d">' + escHtml(fmtWinBadgeLocalized('90d')) + '</button>' +
                '<button type="button" class="seg-btn ' + (gWin === 'all' ? 'active' : '') + '" data-gasless-win="all">' + escHtml(fmtWinBadgeLocalized('all')) + '</button>' +
              '</div></div>' +
            '</div>' +
            '<div class="table-wrap">' +
              '<table class="swiss-table compact-table" id="gasless-projects-table">' +
                '<thead><tr>' +
                  '<th class="sortable" data-gasless-sort="name">' + escHtml(t('deepdives.gasless.colProject')) + sortIndHtml(STATE.gaslessSortCol, STATE.gaslessSortDir, 'name') + '</th>' +
                  '<th class="num-col sortable" data-gasless-sort="tx_total">' + escHtml(t('deepdives.gasless.colTotalTx')) + sortIndHtml(STATE.gaslessSortCol, STATE.gaslessSortDir, 'tx_total') + '</th>' +
                  '<th class="num-col sortable" data-gasless-sort="sponsored_tx">' + escHtml(t('deepdives.gasless.colSponTx')) + sortIndHtml(STATE.gaslessSortCol, STATE.gaslessSortDir, 'sponsored_tx') + '</th>' +
                  '<th class="num-col sortable" data-gasless-sort="sponsored_pct">' + escHtml(t('deepdives.gasless.colSponPct')) + sortIndHtml(STATE.gaslessSortCol, STATE.gaslessSortDir, 'sponsored_pct') + '</th>' +
                  '<th class="num-col sortable" data-gasless-sort="unique_users">' + escHtml(t('deepdives.gasless.colUsers')) + sortIndHtml(STATE.gaslessSortCol, STATE.gaslessSortDir, 'unique_users') + '</th>' +
                  '<th class="num-col sortable" data-gasless-sort="net_sub_iota">' + escHtml(t('deepdives.gasless.colSubIota')) + sortIndHtml(STATE.gaslessSortCol, STATE.gaslessSortDir, 'net_sub_iota') + '</th>' +
                '</tr></thead>' +
                '<tbody>' +
                  rawRows.map(function (r) {
                    const hasDossier = Boolean(findEntityRecord(r.id));
                    return '<tr' + (hasDossier ? ' class="entity-row" tabindex="0" data-entity-id="' + escHtml(r.id) + '"' : '') + '><td><div class="proto-name" style="font-size:12.5px;"><span>' + escHtml(r.name) + '</span>' + (hasDossier ? '<span class="details-cue">' + escHtml(t('realworld.detailsCue')) + '</span>' : '') + '</div></td><td class="num-col mono nowrap">' + fmtCompactCount(r.tx_total) + '</td><td class="num-col mono nowrap" style="font-weight:500;">' + fmtCompactCount(r.sponsored_tx) + '</td><td class="num-col nowrap">' + gaslessBadgeHtml(r.sponsored_pct, r.tx_total) + '</td><td class="num-col mono nowrap">' + fmtInt(r.unique_users) + '</td><td class="num-col mono nowrap c-ochre">' + escHtml(fmtBurnIota(r.net_sub_iota)) + ' <span class="c-muted">(' + escHtml(fmtUsd(r.net_sub_usd, 2)) + ')</span></td></tr>';
                  }).join('') +
                '</tbody>' +
              '</table>' +
            '</div>' +
          '</div>' +
          '<div class="section-block compact-gap">' +
            '<div class="sec-head"><div><div class="sec-kicker">' + escHtml(t('deepdives.gasless.whoPaysKicker')) + '</div><h2 class="sec-title">' + escHtml(t('deepdives.gasless.whoPaysTitle')) + '</h2></div></div>' +
            '<div class="table-wrap">' +
              '<table class="swiss-table compact-table" id="gasless-top-sponsors-table">' +
                '<thead><tr><th>#</th><th>' + escHtml(t('deepdives.gasless.colSponsor')) + '</th><th>' + escHtml(t('deepdives.gasless.colCat')) + '</th><th class="num-col">' + escHtml(t('deepdives.gasless.colSponAll')) + '</th><th class="num-col">' + escHtml(t('deepdives.gasless.colSpon30')) + '</th><th class="num-col">' + escHtml(t('deepdives.gasless.colUsers')) + '</th><th class="num-col">' + escHtml(t('deepdives.gasless.colGasAll')) + '</th></tr></thead>' +
                '<tbody>' +
                  visSponsors.map(function (sp) {
                    return '<tr><td class="mono c-muted">' + fmtInt(sp.rank) + '</td><td><div class="proto-name" style="font-size:12px;gap:6px;"><span>' + escHtml(sp.attributed_project || shortAddr(sp.gas_owner)) + '</span><a class="iotascan-pill" href="' + escHtml(sp.iotascan_url || ('https://iotascan.com/mainnet/account/' + sp.gas_owner)) + '" target="_blank" rel="noopener noreferrer">iotascan ↗</a></div><div class="mono c-muted" style="font-size:11px;">' + escHtml(shortAddr(sp.gas_owner)) + '</div></td><td class="nowrap"><span class="tag-badge ' + (sp.category === 'real_world' ? 'tag-verified' : sp.category === 'hft_perps' ? 'tag-hft' : 'tag-watch') + '">' + escHtml(String(sp.category || '').toUpperCase()) + '</span></td><td class="num-col mono nowrap" style="font-weight:500;">' + fmtCompactCount(sp.sponsored_tx_all) + '</td><td class="num-col mono nowrap">' + fmtCompactCount(sp.sponsored_tx_30d) + '</td><td class="num-col mono nowrap">' + fmtInt(sp.unique_users_all) + '</td><td class="num-col mono nowrap c-ochre">' + escHtml(fmtBurnIota(sp.comp_gas_iota)) + ' / ' + escHtml(fmtBurnIota(sp.net_gas_iota)) + '</td></tr>';
                  }).join('') +
                '</tbody>' +
              '</table>' +
            '</div>' +
            (allSponsors.length > 8
              ? '<div class="show-more-row-bar"><span class="show-more-meta">' + visSponsors.length + ' / ' + allSponsors.length + ' sponsors</span><button type="button" class="rail-action-btn" id="btn-toggle-gasless-rows">' + escHtml(STATE.gaslessShowAll ? t('w7.showTopRows', { k: 8 }) : t('w7.showAllRows', { n: allSponsors.length })) + '</button></div>'
              : '') +
          '</div>' +
        '</div>';
      ensureMobileReadoutBars(panel);
      return;
    }

    /* 7. #ecosystem/iota-names */
    if (route === '#ecosystem/iota-names') {
      const nView = STATE.namesChartView || 'quarterly';
      const rb = ecoNames.revenue_breakdown || {};
      const ss = ecoNames.sales_summary || {};
      const namesSvg = (window.IOTA_CHARTS && typeof window.IOTA_CHARTS.renderIotaNamesExpirationChart === 'function')
        ? window.IOTA_CHARTS.renderIotaNamesExpirationChart(ecoNames, { lang: STATE.lang, view: nView })
        : '';

      panel.innerHTML =
        '<div class="section-block" id="deepdive-iota-names">' +
          renderSplitOpener({
            id: 'names-split-opener',
            plate: DEEPDIVE_PLATES['#ecosystem/iota-names'],
            kicker: t('deepdives.names.kicker'),
            title: t('deepdives.names.title'),
            badgeHtml: '<span class="tag-badge tag-cobalt">' + escHtml(t('parity.badgeLiveNames', { n: fmtInt(ecoNames.active_total) })) + '</span>',
            intro: t('w7.opNamesIntro'),
            facts: [
              { label: t('deepdives.names.kpiActive'), val: fmtInt(ecoNames.active_total), sub: t('parity.opNamesTopSub', { top: fmtInt(ecoNames.top_level_count), sub: fmtInt(ecoNames.subnames_count) }), cls: 'c-cobalt' },
              { label: t('deepdives.names.kpiRev'), val: fmtCompactIota(ecoNames.primary_revenue_iota, false), sub: t('parity.opNamesPrimary', { val: fmtCompactUsd(ecoNames.primary_revenue_usd) }), cls: 'c-emerald' },
              { label: t('deepdives.names.kpiCliff'), val: fmtDec(ecoNames.q1_2027_cliff_share_pct, 1) + '%', sub: t('parity.opNamesExpireQ1', { n: fmtInt(ecoNames.q1_2027_cliff_count) }), cls: 'c-red' }
            ],
            chartKind: 'names',
            htrId: 'dd-names',
            htrTake: t('w7.htr.namesTake'),
            htrBody: t('w7.htr.namesBody')
          }) +
          '<div class="names-cliff-alert">' +
            '<strong class="mono c-ochre" style="font-size:11px;letter-spacing:0.05em;">' + escHtml(t('deepdives.names.cliffBannerTitle')) + '</strong> ' +
            '<span>' + escHtml(t('deepdives.names.cliffBannerBody', { cnt: fmtInt(ecoNames.q1_2027_cliff_count), tot: fmtInt(ecoNames.active_total), pct: fmtDec(ecoNames.q1_2027_cliff_share_pct, 1) })) + '</span>' +
          '</div>' +
          '<div class="section-block compact-gap">' +
            '<div class="sec-head">' +
              '<div><div class="sec-kicker">' + escHtml(t('deepdives.names.chartKicker')) + '</div><h2 class="sec-title">' + escHtml(t(nView === 'length' ? 'deepdives.names.chartTitleL' : 'deepdives.names.chartTitleQ')) + '</h2></div>' +
              '<div class="sec-right"><div class="seg-toggle" role="group" id="names-view-toggle">' +
                '<button type="button" class="seg-btn ' + (nView === 'quarterly' ? 'active' : '') + '" data-names-view="quarterly">' + escHtml(t('deepdives.names.modeQuarterly')) + '</button>' +
                '<button type="button" class="seg-btn ' + (nView === 'length' ? 'active' : '') + '" data-names-view="length">' + escHtml(t('deepdives.names.modeLength')) + '</button>' +
              '</div></div>' +
            '</div>' +
            '<div class="chart-card">' + namesSvg + '</div>' +
          '</div>' +
          '<div class="subpage-grid-2" style="margin-top:24px;">' +
            '<div class="sub-panel">' +
              '<div class="sub-panel-title">' + escHtml(t('deepdives.names.auctionsTitle')) + '</div>' +
              '<div class="table-wrap">' +
                '<table class="swiss-table compact-table mobile-compact-table" id="names-top-auctions-table">' +
                  '<thead><tr><th class="mob-hide">#</th><th>' + escHtml(t('deepdives.names.colName')) + '</th><th class="num-col">' + escHtml(t('deepdives.names.colBid')) + '</th><th>' + escHtml(t('deepdives.names.colWinner')) + '</th><th class="num-col mob-hide">TX</th></tr></thead>' +
                  '<tbody>' +
                    (ecoNames.top_auction_wins || []).map(function (a) {
                      const txUrl = a.iotascan_url || ('https://iotascan.com/mainnet/tx/' + a.digest);
                      const winUrl = 'https://iotascan.com/mainnet/account/' + a.winner;
                      const aucDetail = buildMobDetailRowHtml([
                        { label: '#', val: '#' + fmtInt(a.rank) },
                        { label: t('deepdives.names.colBid'), val: fmtIota(a.winning_bid_iota, 0) + ' (' + fmtUsd(a.winning_bid_usd, 0) + ')' },
                        { label: t('deepdives.names.colWinner'), val: shortAddr(a.winner) }
                      ], '<a class="iotascan-pill" href="' + escHtml(txUrl) + '" target="_blank" rel="noopener noreferrer">tx ↗</a><a class="iotascan-pill" href="' + escHtml(winUrl) + '" target="_blank" rel="noopener noreferrer">wallet ↗</a>');
                      return (
                        '<tr class="mob-expandable" tabindex="0" aria-expanded="false">' +
                          '<td class="mono c-muted mob-hide">' + fmtInt(a.rank) + '</td>' +
                          '<td class="mono nowrap" style="font-weight:600;color:#1E40AF;">' + escHtml(a.name) + '<span class="mob-exp-chevron" aria-hidden="true">›</span></td>' +
                          '<td class="num-col mono nowrap" style="font-weight:600;">' + escHtml(fmtIota(a.winning_bid_iota, 0)) + ' <span class="c-muted" style="font-weight:400;">(' + escHtml(fmtUsd(a.winning_bid_usd, 0)) + ')</span></td>' +
                          '<td class="mono nowrap"><a class="iotascan-link" href="' + escHtml(winUrl) + '" target="_blank" rel="noopener noreferrer">' + escHtml(tinyAddr(a.winner)) + ' ↗</a></td>' +
                          '<td class="num-col nowrap mob-hide"><a class="iotascan-pill" href="' + escHtml(txUrl) + '" target="_blank" rel="noopener noreferrer">tx ↗</a></td>' +
                        '</tr>' +
                        aucDetail
                      );
                    }).join('') +
                  '</tbody>' +
                '</table>' +
              '</div>' +
            '</div>' +
            '<div>' +
              '<div class="sub-panel" style="margin-bottom:16px;">' +
                '<div class="sub-panel-title">' + escHtml(t('defi.emNamesSparkLbl')) + '</div>' +
                renderIotaNamesMonthlySpark(ecoNames.monthly_series || []) +
              '</div>' +
              '<div class="sub-panel" style="margin-bottom:16px;">' +
                '<div class="sub-panel-title">' + escHtml(t('deepdives.names.subnamesTitle', { n: fmtInt(ecoNames.subnames_count) })) + '</div>' +
                '<div class="table-wrap">' +
                  '<table class="swiss-table compact-table">' +
                    '<thead><tr><th>PARENT DOMAIN</th><th class="num-col">ACTIVE SUBNAMES</th></tr></thead>' +
                    '<tbody>' +
                      (ecoNames.top_subname_parents || []).slice(0, 8).map(function (sp) {
                        return '<tr><td class="mono" style="font-weight:500;">' + escHtml(sp.parent_domain) + '</td><td class="num-col mono c-cobalt" style="font-weight:600;">' + fmtInt(sp.subnames_count) + '</td></tr>';
                      }).join('') +
                    '</tbody>' +
                  '</table>' +
                '</div>' +
              '</div>' +
              '<div class="honesty-callout" style="margin:0;">' +
                '<strong>' + escHtml(t('deepdives.names.secHonestyTitle')) + '</strong>' +
                '<div style="margin-top:4px;">' + escHtml(ss.honesty_note || '') + '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          (ecoNames.treasury_note ? '<div class="editorial-footnote">' + escHtml(ecoNames.treasury_note) + '</div>' : '') +
        '</div>';
      ensureMobileReadoutBars(panel);
      initHeroPlateVideos(panel);
    }
  }

  /* ------------------------------------------------------------------------
     Tab Switching, Hash Routing (#project, #real-markets, #wallet, #validator,
     plus 7 Wave-4 Dedicated Deep-Dive Subpages)
     ------------------------------------------------------------------------ */
  function syncPanelVisibility() {
    const rmPanel = document.getElementById('panel-real-markets');
    const ddPanel = document.getElementById('panel-deepdive');
    const showRm = STATE.realMarketsOpen;
    const showDd = Boolean(!showRm && STATE.activeDeepDive);
    const activeChapter = getActiveTopChapter();

    document.querySelectorAll('#main-tabs .nav-tab').forEach(function (btn) {
      const tab = btn.getAttribute('data-tab');
      const isAct = tab === activeChapter;
      btn.classList.toggle('active', isAct);
      btn.setAttribute('aria-selected', isAct ? 'true' : 'false');
    });

    VALID_TABS.forEach(function (id) {
      const panel = document.getElementById('panel-' + id);
      if (panel) {
        const isAct = !showRm && !showDd && id === STATE.activeTab;
        panel.hidden = !isAct;
        panel.classList.toggle('active', isAct);
      }
    });

    if (rmPanel) {
      rmPanel.hidden = !showRm;
      rmPanel.classList.toggle('active', showRm);
    }
    if (ddPanel) {
      ddPanel.hidden = !showDd;
      ddPanel.classList.toggle('active', showDd);
    }

    renderSubpageNavBar();
    syncMobileHeaderHeight();
    initHeroPlateVideos(document);
  }

  function setActiveTab(tabId, opts) {
    stopHeroReplay(false);
    if (VALID_TABS.indexOf(tabId) === -1) tabId = 'overview';
    STATE.activeTab = tabId;
    STATE.realMarketsOpen = false;
    STATE.activeDeepDive = null;

    const clearAll = Boolean(opts && opts.clearDossier);
    if (tabId !== 'realworld' || clearAll) {
      if (STATE.selectedEntityId) {
        STATE.selectedEntityId = null;
        renderRealWorld();
      }
    }
    if (tabId !== 'whales' || clearAll) {
      if (STATE.selectedWalletId) {
        STATE.selectedWalletId = null;
        renderWhales();
      }
    }
    if (tabId !== 'monetary' || clearAll) {
      if (STATE.selectedValidatorAddr) {
        STATE.selectedValidatorAddr = null;
        renderMonetary();
      }
    }

    if (clearAll && window.location.hash && (
      window.location.hash.indexOf('#project/') === 0 ||
      window.location.hash.indexOf('#wallet/') === 0 ||
      window.location.hash.indexOf('#validator/') === 0 ||
      window.location.hash.indexOf('#realworld/outlook') === 0 ||
      window.location.hash === '#real-markets' ||
      Boolean(DEEP_DIVE_ROUTES[window.location.hash])
    )) {
      window.location.hash = '#' + tabId;
    }

    syncPanelVisibility();
    hideTooltip();
    closeInfoPopover();
  }

  function openDeepDive(routeHash, originTab, updateHash) {
    stopHeroReplay(false);
    const def = DEEP_DIVE_ROUTES[routeHash];
    if (!def) return;
    STATE.realMarketsOpen = false;
    STATE.activeDeepDive = routeHash;
    STATE.deepDiveOriginTab = (originTab && VALID_TABS.indexOf(originTab) !== -1) ? originTab : def.origin;
    renderDeepDivePage();
    syncPanelVisibility();
    if (updateHash !== false && window.location.hash !== routeHash) {
      window.location.hash = routeHash;
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
    hideTooltip();
    closeInfoPopover();
  }

  function closeDeepDive(updateHash) {
    const dest = STATE.deepDiveOriginTab || 'defi';
    STATE.activeDeepDive = null;
    STATE.activeTab = dest;
    syncPanelVisibility();
    if (updateHash !== false && DEEP_DIVE_ROUTES[window.location.hash]) {
      window.location.hash = '#' + dest;
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
    hideTooltip();
    closeInfoPopover();
  }

  function openEntityDossier(entityId, updateHash, opts) {
    stopHeroReplay(false);
    if (!findEntityRecord(entityId)) return;
    const tradeId = (opts && opts.tradeId) ? String(opts.tradeId) : null;
    STATE.realMarketsOpen = false;
    STATE.activeDeepDive = null;
    STATE.selectedEntityId = entityId;
    STATE.dossierShowAllPkgs = false;
    STATE.activeTab = 'realworld';

    if (entityId === 'salus-platform' && tradeId) {
      STATE.selectedSalusTradeId = tradeId;
      STATE.salusExpandedTrades[tradeId] = true;
      const st = STATE.data && STATE.data.salus_trades;
      if (st && Array.isArray(st.v2_trades)) {
        const hit = st.v2_trades.find(function (tr) { return tr && tr.object_id === tradeId; });
        if (hit && hit.is_likely_test) STATE.salusShowTest = true;
      }
    } else {
      STATE.selectedSalusTradeId = null;
    }

    renderRealWorld();
    syncPanelVisibility();
    if (updateHash !== false) {
      const nextHash = '#project/' + encodeURIComponent(entityId) + (tradeId ? ('?trade=' + encodeURIComponent(tradeId)) : '');
      if (window.location.hash !== nextHash) window.location.hash = nextHash;
    }
    if (entityId === 'salus-platform' && tradeId) {
      const card = document.querySelector('[data-salus-trade-id="' + tradeId.replace(/"/g, '') + '"]');
      if (card && typeof card.scrollIntoView === 'function') {
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    hideTooltip();
    closeInfoPopover();
    closeSalusAlertPopover();
  }

  function closeEntityDossier(updateHash) {
    STATE.selectedEntityId = null;
    STATE.selectedSalusTradeId = null;
    STATE.dossierShowAllPkgs = false;
    renderRealWorld();
    syncPanelVisibility();
    if (updateHash !== false && window.location.hash.indexOf('#project/') === 0) {
      window.location.hash = '#realworld';
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
    hideTooltip();
    closeInfoPopover();
  }

  function openRealMarketsForensics(originTab, updateHash) {
    stopHeroReplay(false);
    if (originTab && VALID_TABS.indexOf(originTab) !== -1) {
      STATE.rmOriginTab = originTab;
    }
    STATE.activeDeepDive = null;
    STATE.realMarketsOpen = true;
    renderRealMarketsForensics();
    syncPanelVisibility();
    if (updateHash !== false && window.location.hash !== '#real-markets') {
      window.location.hash = '#real-markets';
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
    hideTooltip();
    closeInfoPopover();
  }

  function closeRealMarketsForensics(updateHash) {
    STATE.realMarketsOpen = false;
    const dest = STATE.rmOriginTab || 'defi';
    STATE.activeTab = dest;
    syncPanelVisibility();
    if (updateHash !== false && window.location.hash === '#real-markets') {
      window.location.hash = '#' + dest;
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
    hideTooltip();
    closeInfoPopover();
  }

  function openWalletDossier(walletId, updateHash) {
    stopHeroReplay(false);
    if (!findWalletRecord(walletId)) return;
    STATE.realMarketsOpen = false;
    STATE.activeDeepDive = null;
    STATE.selectedWalletId = walletId;
    STATE.activeTab = 'whales';
    renderWhales();
    syncPanelVisibility();
    if (updateHash !== false) {
      const nextHash = '#wallet/' + encodeURIComponent(walletId);
      if (window.location.hash !== nextHash) window.location.hash = nextHash;
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
    hideTooltip();
    closeInfoPopover();
  }

  function closeWalletDossier(updateHash) {
    STATE.selectedWalletId = null;
    renderWhales();
    syncPanelVisibility();
    if (updateHash !== false && window.location.hash.indexOf('#wallet/') === 0) {
      window.location.hash = '#whales';
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
    hideTooltip();
    closeInfoPopover();
  }

  function openValidatorDossier(address, updateHash) {
    stopHeroReplay(false);
    if (!findValidatorRecord(address)) return;
    STATE.realMarketsOpen = false;
    STATE.activeDeepDive = null;
    STATE.selectedValidatorAddr = address;
    STATE.activeTab = 'monetary';
    renderMonetary();
    syncPanelVisibility();
    if (updateHash !== false) {
      const nextHash = '#validator/' + encodeURIComponent(address);
      if (window.location.hash !== nextHash) window.location.hash = nextHash;
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
    hideTooltip();
    closeInfoPopover();
  }

  function closeValidatorDossier(updateHash) {
    STATE.selectedValidatorAddr = null;
    renderMonetary();
    syncPanelVisibility();
    if (updateHash !== false && window.location.hash.indexOf('#validator/') === 0) {
      window.location.hash = '#monetary';
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
    hideTooltip();
  }

  function syncFromHash() {
    if (!STATE.data) return;
    const h = window.location.hash || '';
    const parsed = parseHashRoute(h);
    const hPath = parsed.path;
    if (hPath === '#real-markets') {
      openRealMarketsForensics(STATE.rmOriginTab || 'defi', false);
      return;
    }
    if (DEEP_DIVE_ROUTES[hPath]) {
      openDeepDive(hPath, DEEP_DIVE_ROUTES[hPath].origin, false);
      return;
    }
    if (hPath.indexOf('#project/') === 0) {
      const id = decodeURIComponent(hPath.slice('#project/'.length));
      const tradeId = parsed.params.trade || null;
      if (id && findEntityRecord(id)) {
        openEntityDossier(id, false, tradeId ? { tradeId: tradeId } : null);
        return;
      }
    }
    if (h.indexOf('#wallet/') === 0) {
      const wid = decodeURIComponent(h.slice('#wallet/'.length));
      if (wid && findWalletRecord(wid)) {
        openWalletDossier(wid, false);
        return;
      }
    }
    if (h.indexOf('#validator/') === 0) {
      const addr = decodeURIComponent(h.slice('#validator/'.length));
      if (addr && findValidatorRecord(addr)) {
        openValidatorDossier(addr, false);
        return;
      }
    }

    if (h.indexOf('#realworld/outlook') === 0 || h.indexOf('#outlook') === 0) {
      if (window.IOTA_PROJECTION && typeof window.IOTA_PROJECTION.decodeScenarioParams === 'function') {
        const decoded = window.IOTA_PROJECTION.decodeScenarioParams(h);
        if (decoded) {
          STATE.projPreset = decoded.preset;
          STATE.projBaselineWin = decoded.baselineWindow;
          STATE.projExclTc = Boolean(decoded.excludeTuringCerts);
          STATE.projFeeMode = decoded.feeMode || 'observed';
          STATE.projInputs = Object.assign({}, decoded.inputs);
        }
      }
      STATE.realMarketsOpen = false;
      STATE.activeDeepDive = null;
      STATE.selectedEntityId = null;
      STATE.activeTab = 'realworld';
      STATE.openDrawers['rw-outlook'] = true;
      renderRealWorld();
      syncPanelVisibility();
      const target = document.getElementById('section-rw-outlook');
      if (target) {
        setTimeout(function () { target.scrollIntoView({ behavior: 'auto', block: 'start' }); }, 30);
      }
      return;
    }

    STATE.realMarketsOpen = false;
    STATE.activeDeepDive = null;
    if (STATE.selectedEntityId) { STATE.selectedEntityId = null; renderRealWorld(); }
    if (STATE.selectedWalletId) { STATE.selectedWalletId = null; renderWhales(); }
    if (STATE.selectedValidatorAddr) { STATE.selectedValidatorAddr = null; renderMonetary(); }

    if (h && h.length > 1) {
      const tab = h.slice(1);
      if (VALID_TABS.indexOf(tab) !== -1) {
        setActiveTab(tab);
        return;
      }
    }
    syncPanelVisibility();
  }

  function jumpToTabAndSection(tabId, sectionSelector) {
    if (sectionSelector === '#section-rw-outlook') {
      STATE.openDrawers['rw-outlook'] = true;
    } else if (sectionSelector === '#rw-section-radar') {
      STATE.openDrawers['rw-hft-radar'] = true;
    } else if (sectionSelector === '#rw-project-comparator') {
      STATE.openDrawers['rw-comparator'] = true;
    } else if (sectionSelector === '#exchanges-cold-rotations') {
      STATE.openDrawers['ex-cold'] = true;
    } else if (sectionSelector === '#section-defi-deepdive') {
      STATE.openDrawers['defi-accordions'] = true;
    } else if (sectionSelector === '#defi-sec-derivatives') {
      STATE.openDrawers['defi-derivs'] = true;
    }
    setActiveTab(tabId, { clearDossier: true });
    if (sectionSelector === '#section-rw-outlook' || sectionSelector === '#rw-section-radar' || sectionSelector === '#rw-project-comparator') {
      renderRealWorld();
    } else if (sectionSelector === '#exchanges-cold-rotations') {
      renderExchanges();
    } else if (sectionSelector === '#section-defi-deepdive' || sectionSelector === '#defi-sec-derivatives') {
      renderDefi();
    }
    if (sectionSelector) {
      const target = document.querySelector(sectionSelector);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        target.classList.add('drill-flash');
        setTimeout(function () { target.classList.remove('drill-flash'); }, 1200);
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function mountSw2Module(el, fnName, opts) {
    if (!el || !STATE.data) return;
    var sw2 = window.IotaSw2;
    if (!sw2 || typeof sw2[fnName] !== 'function') return;
    try {
      sw2[fnName](el, STATE.data, opts);
    } catch (err) {
      if (window.console && console.warn) {
        console.warn('[IotaSw2] Failed to mount ' + fnName + ':', err);
      }
    }
  }

  function bindSw2Glossary(rootEl) {
    var sw2 = window.IotaSw2;
    if (sw2 && typeof sw2.bindGlossary === 'function') {
      sw2.bindGlossary(rootEl || document.querySelector('main.stage') || document.body, STATE.data);
    }
  }

  function renderAll() {
    closeInfoPopover();
    if (window.IotaSw2 && typeof window.IotaSw2.closeGlossary === 'function') {
      window.IotaSw2.closeGlossary();
    }
    if (window.IotaSw2 && typeof window.IotaSw2.closeProofCard === 'function') {
      window.IotaSw2.closeProofCard();
    }
    renderHeader();
    renderOverview();
    renderRealWorld();
    renderExchanges();
    renderWhales();
    renderMonetary();
    renderDefi();
    if (STATE.realMarketsOpen) {
      renderRealMarketsForensics();
    }
    if (STATE.activeDeepDive) {
      renderDeepDivePage();
    }
    syncPanelVisibility();
    bindSw2Glossary(document.querySelector('main.stage') || document.body);
  }

  /* ------------------------------------------------------------------------
     Floating Swiss Tooltip Controller
     ------------------------------------------------------------------------ */
  const tooltipEl = document.getElementById('svg-tooltip');

  function hideTooltip() {
    if (tooltipEl) tooltipEl.hidden = true;
  }

  function showTooltip(hitEl, evt) {
    if (!tooltipEl) return;
    const title = hitEl.getAttribute('data-tip-title') || '';
    const note = hitEl.getAttribute('data-tip-note') || '';
    let rows = [];
    try {
      rows = JSON.parse(hitEl.getAttribute('data-tip-rows') || '[]');
    } catch (e) {
      rows = [];
    }
    if (!title && !rows.length && !note) return;

    const rowsHtml = rows.map(function (r) {
      if (r[0] === '---') {
        return '<div class="tip-divider"></div>';
      }
      if (!r[1]) {
        return '<div class="tip-row" style="margin-top:4px;"><span style="font-size:11px;font-weight:600;letter-spacing:0.05em;color:' + escHtml(r[2] || '#737373') + ';">' + escHtml(r[0]) + '</span></div>';
      }
      return (
        '<div class="tip-row">' +
          '<span class="tip-k">' + escHtml(r[0]) + '</span>' +
          '<span class="tip-v" style="color:' + escHtml(r[2] || '#000000') + ';">' + escHtml(r[1]) + '</span>' +
        '</div>'
      );
    }).join('');

    tooltipEl.innerHTML =
      (title ? '<div class="tip-title">' + escHtml(title) + '</div>' : '') +
      rowsHtml +
      (note ? '<div class="tip-note">' + escHtml(note) + '</div>' : '');

    tooltipEl.hidden = false;
    positionTooltip(evt, hitEl);
  }

  function positionTooltip(evt, hitEl) {
    if (!tooltipEl || tooltipEl.hidden) return;
    const pad = 14;
    const rect = tooltipEl.getBoundingClientRect();
    let cx = evt && typeof evt.clientX === 'number' ? evt.clientX : null;
    let cy = evt && typeof evt.clientY === 'number' ? evt.clientY : null;
    if (cx === null || cy === null) {
      const hr = hitEl.getBoundingClientRect();
      cx = hr.left + hr.width / 2;
      cy = hr.bottom + 8;
    }

    let left = cx + pad;
    let top = cy + pad;
    const heroBarPane = (hitEl && hitEl.closest && window.innerWidth > 900) ? hitEl.closest('.hero-bar-pane') : null;
    if (heroBarPane) {
      const barRect = heroBarPane.getBoundingClientRect();
      // Prefer positioning left/above cursor so tooltip never obscures the coupled Live Pie pane
      if (cx - rect.width - pad >= 12) {
        left = cx - rect.width - pad;
      } else {
        left = Math.min(cx + pad, Math.max(12, barRect.right - rect.width - 8));
      }
      if (cy - rect.height - pad >= 12) {
        top = cy - rect.height - pad;
      }
    } else {
      if (left + rect.width > window.innerWidth - 12) {
        left = cx - rect.width - pad;
      }
    }
    if (left < 12) left = 12;
    if (top + rect.height > window.innerHeight - 12) {
      top = cy - rect.height - pad;
    }
    if (top < 12) top = 12;
    tooltipEl.style.left = Math.round(left) + 'px';
    tooltipEl.style.top = Math.round(top) + 'px';
  }

  /* ------------------------------------------------------------------------
     Global Event Delegation
     ------------------------------------------------------------------------ */
  function bindEvents() {
    const teleValBtn = document.getElementById('telemetry-validators');
    if (teleValBtn) {
      teleValBtn.addEventListener('click', function () {
        jumpToTabAndSection('monetary', '#section-staking');
      });
    }

    document.getElementById('main-tabs').addEventListener('click', function (e) {
      const btn = e.target.closest('.nav-tab');
      if (!btn) return;
      const tab = btn.getAttribute('data-tab');
      setActiveTab(tab, { clearDossier: true });
      window.scrollTo({ top: 0, behavior: 'auto' });
    });

    const subBar = document.getElementById('subpage-nav-bar');
    if (subBar) {
      subBar.addEventListener('click', function (e) {
        const backBtn = e.target.closest('[data-sub-back]');
        if (backBtn) {
          const bKind = backBtn.getAttribute('data-sub-back');
          if (bKind === 'realworld') closeEntityDossier(true);
          else if (bKind === 'whales') closeWalletDossier(true);
          else if (bKind === 'monetary') closeValidatorDossier(true);
          return;
        }
        const subRoute = e.target.closest('[data-sub-route]');
        if (subRoute) {
          const rh = subRoute.getAttribute('data-sub-route');
          if (rh === '#real-markets') {
            openRealMarketsForensics('defi', true);
          } else if (DEEP_DIVE_ROUTES[rh]) {
            openDeepDive(rh, DEEP_DIVE_ROUTES[rh].origin, true);
          }
          return;
        }
        const subTab = e.target.closest('[data-sub-tab]');
        if (subTab) {
          const tab = subTab.getAttribute('data-sub-tab');
          setActiveTab(tab, { clearDossier: true });
          window.scrollTo({ top: 0, behavior: 'auto' });
        }
      });
    }

    document.getElementById('brand-home').addEventListener('click', function (e) {
      e.preventDefault();
      setActiveTab('overview', { clearDossier: true });
      window.scrollTo({ top: 0, behavior: 'auto' });
    });

    document.getElementById('lang-toggle').addEventListener('click', function (e) {
      const btn = e.target.closest('[data-lang]');
      if (!btn) return;
      const next = btn.getAttribute('data-lang');
      if (next && next !== STATE.lang) {
        stopHeroReplay(false);
        STATE.lang = next;
        document.documentElement.lang = next;
        renderAll();
      }
    });

    const btnExportDesk = document.getElementById('btn-export-json');
    if (btnExportDesk) btnExportDesk.addEventListener('click', exportSnapshotJson);
    const btnExportMob = document.getElementById('btn-export-json-mobile');
    if (btnExportMob) btnExportMob.addEventListener('click', exportSnapshotJson);

    // Global Quick-Jump Search Modal Triggers & Keyboard Shortcuts (/)
    const quickSearchBtn = document.getElementById('btn-quick-search');
    if (quickSearchBtn) {
      quickSearchBtn.addEventListener('click', openQuickSearch);
    }
    const closeQuickBtn = document.getElementById('btn-close-quick-search');
    if (closeQuickBtn) {
      closeQuickBtn.addEventListener('click', closeQuickSearch);
    }
    const qModal = document.getElementById('quick-search-modal');
    if (qModal) {
      qModal.addEventListener('click', function (e) {
        if (e.target === qModal) {
          closeQuickSearch();
          return;
        }
        const itemBtn = e.target.closest('[data-qsearch-idx]');
        if (itemBtn) {
          const idx = parseInt(itemBtn.getAttribute('data-qsearch-idx'), 10);
          if (!Number.isNaN(idx) && CURRENT_SEARCH_RESULTS[idx]) {
            activateQuickSearchItem(CURRENT_SEARCH_RESULTS[idx]);
          }
        }
      });
    }
    const qInput = document.getElementById('quick-search-input');
    if (qInput) {
      qInput.addEventListener('input', function (e) {
        STATE.quickSearchQuery = e.target.value;
        STATE.quickSearchIdx = 0;
        renderQuickSearchResults();
      });
      qInput.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
          e.preventDefault();
          closeQuickSearch();
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          if (CURRENT_SEARCH_RESULTS.length) {
            STATE.quickSearchIdx = (STATE.quickSearchIdx + 1) % CURRENT_SEARCH_RESULTS.length;
            renderQuickSearchResults();
          }
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          if (CURRENT_SEARCH_RESULTS.length) {
            STATE.quickSearchIdx = (STATE.quickSearchIdx - 1 + CURRENT_SEARCH_RESULTS.length) % CURRENT_SEARCH_RESULTS.length;
            renderQuickSearchResults();
          }
        } else if (e.key === 'Enter') {
          e.preventDefault();
          if (CURRENT_SEARCH_RESULTS[STATE.quickSearchIdx]) {
            activateQuickSearchItem(CURRENT_SEARCH_RESULTS[STATE.quickSearchIdx]);
          }
        }
      });
    }

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (STATE.quickSearchOpen) closeQuickSearch();
        if (STATE.activeExplainerKey) closeInfoPopover();
        if (STATE.salusAlertsOpen) closeSalusAlertPopover();
        if (
          STATE.activeTab === 'overview' &&
          !STATE.realMarketsOpen &&
          !STATE.activeDeepDive &&
          STATE.heroLens === 'activity90d' &&
          STATE.heroSeriesCache &&
          STATE.heroSeriesCache.pts &&
          STATE.heroSeriesCache.pts.length
        ) {
          const lastIdx = STATE.heroSeriesCache.pts.length - 1;
          if (STATE.heroActivity.isReplaying || STATE.heroActivity.isPinned || STATE.heroActivity.selectedDayIdx !== lastIdx) {
            stopHeroReplay(false);
            STATE.heroActivity.isPinned = false;
            setHeroFocusSource(null);
            syncHeroReplayButtonUi();
            updateHeroDayInPlace(lastIdx);
          }
        }
        return;
      }
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
      const isEditable = tag === 'input' || tag === 'textarea' || tag === 'select' || Boolean(e.target && e.target.isContentEditable);
      if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (isEditable) return;
        e.preventDefault();
        openQuickSearch();
        return;
      }
      if (
        !isEditable &&
        !STATE.quickSearchOpen &&
        !STATE.salusAlertsOpen &&
        !e.ctrlKey && !e.metaKey && !e.altKey &&
        STATE.activeTab === 'overview' &&
        !STATE.realMarketsOpen &&
        !STATE.activeDeepDive &&
        STATE.heroLens === 'activity90d' &&
        STATE.heroSeriesCache &&
        STATE.heroSeriesCache.pts &&
        STATE.heroSeriesCache.pts.length
      ) {
        const inHero = Boolean(e.target && e.target.closest && e.target.closest('#hero-instrument-frame'));
        const inOtherTablist = Boolean(e.target && e.target.closest && e.target.closest('[role="tablist"]:not(#hero-lens-tabs)'));
        if (e.key === 'ArrowLeft' && !inOtherTablist) {
          e.preventDefault();
          stopHeroReplay(true);
          const cur = STATE.heroActivity.selectedDayIdx != null ? STATE.heroActivity.selectedDayIdx : (STATE.heroSeriesCache.pts.length - 1);
          updateHeroDayInPlace(Math.max(0, cur - 1));
          return;
        }
        if (e.key === 'ArrowRight' && !inOtherTablist) {
          e.preventDefault();
          stopHeroReplay(true);
          const cur = STATE.heroActivity.selectedDayIdx != null ? STATE.heroActivity.selectedDayIdx : (STATE.heroSeriesCache.pts.length - 1);
          updateHeroDayInPlace(Math.min(STATE.heroSeriesCache.pts.length - 1, cur + 1));
          return;
        }
        if (e.key === 'Home' && inHero) {
          e.preventDefault();
          stopHeroReplay(true);
          updateHeroDayInPlace(0);
          return;
        }
        if (e.key === 'End' && inHero) {
          e.preventDefault();
          stopHeroReplay(true);
          STATE.heroActivity.isPinned = false;
          updateHeroDayInPlace(STATE.heroSeriesCache.pts.length - 1);
          return;
        }
      }
    });

    // Global Unified Notification Center, Copy Feed URL, & Inline ⓘ Popover Click Delegation
    document.addEventListener('click', function (e) {
      const bellBtn = e.target.closest('#btn-salus-alerts');
      if (bellBtn) {
        e.stopPropagation();
        STATE.salusAlertsOpen = !STATE.salusAlertsOpen;
        renderSalusAlertBell();
        return;
      }
      if (e.target.closest('#btn-signals-open-center')) {
        e.stopPropagation();
        STATE.salusAlertsOpen = true;
        renderSalusAlertBell();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const alertFltBtn = e.target.closest('[data-site-alert-filter]');
      if (alertFltBtn) {
        e.stopPropagation();
        STATE.siteAlertFilter = alertFltBtn.getAttribute('data-site-alert-filter') || 'all';
        renderSalusAlertBell();
        return;
      }
      if (e.target.closest('#btn-salus-alerts-mark-read')) {
        e.stopPropagation();
        markSalusEventsRead(getSiteAlertItems().map(function (it) { return it.id; }));
        renderSalusAlertBell();
        return;
      }
      if (e.target.closest('#btn-salus-push-toggle')) {
        e.stopPropagation();
        toggleSalusPushAlerts();
        return;
      }
      const siteAlertRow = e.target.closest('[data-site-alert-route]');
      if (siteAlertRow) {
        e.stopPropagation();
        const rh = siteAlertRow.getAttribute('data-site-alert-route');
        const aid = siteAlertRow.getAttribute('data-site-alert-id');
        if (aid) markSalusEventsRead([aid]);
        STATE.salusAlertsOpen = false;
        renderSalusAlertBell();
        navigateToRouteHash(rh);
        return;
      }
      const copyFeedBtn = e.target.closest('[data-copy-feed]');
      if (copyFeedBtn) {
        e.stopPropagation();
        const kind = copyFeedBtn.getAttribute('data-copy-feed');
        const statusId = copyFeedBtn.getAttribute('data-copy-status-id');
        copyTextWithConfirm(getSalusFeedAbsoluteUrl(kind), statusId);
        return;
      }
      if (STATE.salusAlertsOpen && !e.target.closest('#salus-alert-bell-wrap')) {
        closeSalusAlertPopover();
      }

      const closePopBtn = e.target.closest('#info-popover-close');
      if (closePopBtn) {
        closeInfoPopover();
        return;
      }
      const infoBtn = e.target.closest('.info-btn[data-explainer]');
      if (infoBtn) {
        e.stopPropagation();
        openInfoPopover(infoBtn, infoBtn.getAttribute('data-explainer'));
        return;
      }
      if (STATE.activeExplainerKey && !e.target.closest('#info-popover')) {
        closeInfoPopover();
      }

      // Mobile/Touch Tap-to-Toggle for inline non-chart .tip-trigger elements
      const inlineTip = e.target.closest('.tip-trigger');
      if (inlineTip && !inlineTip.closest('svg') && isMobileOrTouchContext(e)) {
        if (tooltipEl && !tooltipEl.hidden && tooltipEl.dataset.activeTriggerId && inlineTip.dataset.tipUid === tooltipEl.dataset.activeTriggerId) {
          hideTooltip();
          delete tooltipEl.dataset.activeTriggerId;
        } else {
          if (!inlineTip.dataset.tipUid) inlineTip.dataset.tipUid = 'tip-' + Math.random().toString(36).slice(2, 9);
          showTooltip(inlineTip, null);
          if (tooltipEl) tooltipEl.dataset.activeTriggerId = inlineTip.dataset.tipUid;
        }
        return;
      }
      if (tooltipEl && !tooltipEl.hidden && !e.target.closest('#svg-tooltip') && !e.target.closest('.tip-trigger')) {
        hideTooltip();
        delete tooltipEl.dataset.activeTriggerId;
      }
    });

    window.addEventListener('hashchange', syncFromHash);

    document.querySelector('.stage').addEventListener('click', function (e) {
      if (e.target.closest('.info-btn')) return;
      if (e.target.closest('a[data-stop-prop]') || e.target.closest('a.iotascan-pill') || e.target.closest('a.iotascan-link') || e.target.closest('a.dossier-ext-link')) {
        return;
      }

      // R03: Mobile Chart Readout Bar clear & donut dossier action button
      const crbClear = e.target.closest('.crb-clear, .chart-readout-clear');
      if (crbClear) {
        const bar = crbClear.closest('.chart-readout-bar');
        resetReadoutBar(bar, findSvgForReadoutBar(bar));
        return;
      }
      const crbAction = e.target.closest('.crb-action[data-crb-entity-id]');
      if (crbAction) {
        const eid = crbAction.getAttribute('data-crb-entity-id');
        if (eid) openEntityDossier(eid, true);
        return;
      }

      // R06: Clamped Dossier Story Toggle
      const storyBtn = e.target.closest('.mob-story-toggle[data-story-toggle]');
      if (storyBtn) {
        const targetId = storyBtn.getAttribute('data-story-toggle');
        const storyEl = targetId ? document.getElementById(targetId) : null;
        if (storyEl) {
          const clampedNow = storyEl.classList.toggle('is-clamped');
          storyBtn.setAttribute('aria-expanded', clampedNow ? 'false' : 'true');
          storyBtn.textContent = clampedNow ? t('mobile.readFullStory') : t('mobile.collapseStory');
        }
        return;
      }

      // R05: Mobile Validator Table Fold Button (Rows 11-60)
      const mobFoldBtn = e.target.closest('.mob-table-fold-btn[data-mob-fold-validators]');
      if (mobFoldBtn) {
        STATE.valShowAll = !STATE.valShowAll;
        const tbl = document.getElementById('validator-table');
        if (tbl) {
          const primaryRows = Array.from(tbl.querySelectorAll('tbody > tr.mob-expandable'));
          primaryRows.forEach(function (tr, idx) {
            if (idx >= 10) {
              tr.classList.toggle('mob-folded-row', !STATE.valShowAll);
              const detailTr = tr.nextElementSibling;
              if (detailTr && detailTr.classList.contains('mob-detail-row')) {
                detailTr.classList.toggle('mob-folded-row', !STATE.valShowAll);
                if (!STATE.valShowAll) {
                  tr.classList.remove('is-expanded');
                  tr.setAttribute('aria-expanded', 'false');
                  detailTr.classList.remove('is-open');
                }
              }
            }
          });
        }
        const totN = parseInt(mobFoldBtn.getAttribute('data-total-validators') || '60', 10);
        mobFoldBtn.setAttribute('aria-expanded', STATE.valShowAll ? 'true' : 'false');
        mobFoldBtn.textContent = STATE.valShowAll ? t('mobile.showTopValidators') : t('mobile.showAllValidators', { n: totN });
        return;
      }

      // R05: Mobile Exchanges Venue Pill Selector
      const cexPill = e.target.closest('.cex-venue-pill[data-cex-id]');
      if (cexPill) {
        const nextId = cexPill.getAttribute('data-cex-id');
        if (nextId) {
          STATE.cexSelected = nextId;
          renderExchanges();
          const leftP = document.getElementById('cex-left-panel');
          if (leftP) {
            leftP.classList.add('cex-flash');
            setTimeout(function () { leftP.classList.remove('cex-flash'); }, 360);
          }
          const actPill = document.querySelector('#cex-mobile-venues .cex-venue-pill.is-active');
          if (actPill && typeof actPill.scrollIntoView === 'function') {
            actPill.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
          }
        }
        return;
      }

      // R05: Mobile 3-Column Tap-to-Expand Table Rows (<= 640px only; desktop preserves direct navigation)
      if (window.innerWidth <= 640 && !e.target.closest('.mob-detail-card')) {
        const expRow = e.target.closest('.mobile-compact-table tr.mob-expandable');
        if (expRow && !e.target.closest('a, button')) {
          const isOpen = expRow.classList.toggle('is-expanded');
          expRow.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
          const detailRow = expRow.nextElementSibling;
          if (detailRow && detailRow.classList.contains('mob-detail-row')) {
            detailRow.classList.toggle('is-open', isOpen);
          }
          return;
        }
      }

      // Wave 10: Commanding Hero Activity Scope, Replay, Source Filter, Day Navigation & Pinning
      const heroScopeBtn = e.target.closest('#hero-scope-toggle [data-hero-scope]');
      if (heroScopeBtn) {
        const nextScope = heroScopeBtn.getAttribute('data-hero-scope');
        if (nextScope === 'all' || nextScope === 'organic') {
          stopHeroReplay(false);
          STATE.heroActivity.hoveredSource = null;
          STATE.heroActivity.scope = nextScope;
          if (nextScope === 'organic') {
            STATE.heroActivity.enabled.hft = false;
            if (!STATE.heroActivity.enabled.defi && !STATE.heroActivity.enabled.rwp && !STATE.heroActivity.enabled.fw) {
              STATE.heroActivity.enabled.defi = true;
              STATE.heroActivity.enabled.rwp = true;
              STATE.heroActivity.enabled.fw = true;
            }
          } else {
            STATE.heroActivity.enabled = { hft: true, defi: true, rwp: true, fw: true };
          }
          renderHeroDockInPlace();
        }
        return;
      }
      if (e.target.closest('#btn-hero-replay')) {
        startHeroReplay();
        return;
      }
      const heroSrcChip = e.target.closest('#hero-source-filter-bar .hero-src-chip[data-source-key]');
      if (heroSrcChip) {
        const key = heroSrcChip.getAttribute('data-source-key');
        if (key && Object.prototype.hasOwnProperty.call(STATE.heroActivity.enabled, key)) {
          stopHeroReplay(false);
          STATE.heroActivity.hoveredSource = null;
          const nextEn = Object.assign({}, STATE.heroActivity.enabled);
          nextEn[key] = !nextEn[key];
          if (!nextEn.hft && !nextEn.defi && !nextEn.rwp && !nextEn.fw) {
            STATE.heroActivity.enabled = { hft: true, defi: true, rwp: true, fw: true };
            STATE.heroActivity.scope = 'all';
          } else {
            STATE.heroActivity.enabled = nextEn;
            STATE.heroActivity.scope = nextEn.hft ? 'all' : 'organic';
          }
          renderHeroDockInPlace();
        }
        return;
      }
      if (e.target.closest('#btn-hero-day-prev')) {
        if (STATE.heroSeriesCache && STATE.heroSeriesCache.pts && STATE.heroSeriesCache.pts.length) {
          stopHeroReplay(true);
          const cur = STATE.heroActivity.selectedDayIdx != null ? STATE.heroActivity.selectedDayIdx : (STATE.heroSeriesCache.pts.length - 1);
          updateHeroDayInPlace(Math.max(0, cur - 1));
        }
        return;
      }
      if (e.target.closest('#btn-hero-day-next')) {
        if (STATE.heroSeriesCache && STATE.heroSeriesCache.pts && STATE.heroSeriesCache.pts.length) {
          stopHeroReplay(true);
          const cur = STATE.heroActivity.selectedDayIdx != null ? STATE.heroActivity.selectedDayIdx : (STATE.heroSeriesCache.pts.length - 1);
          updateHeroDayInPlace(Math.min(STATE.heroSeriesCache.pts.length - 1, cur + 1));
        }
        return;
      }
      if (e.target.closest('#btn-hero-day-reset')) {
        if (STATE.heroSeriesCache && STATE.heroSeriesCache.pts && STATE.heroSeriesCache.pts.length) {
          stopHeroReplay(false);
          STATE.heroActivity.isPinned = false;
          setHeroFocusSource(null);
          syncHeroReplayButtonUi();
          updateHeroDayInPlace(STATE.heroSeriesCache.pts.length - 1);
        }
        return;
      }
      const heroBarHit = e.target.closest('#hero-live-chart-svg svg.hero-lens-activity90d .chart-hit[data-day-idx]');
      if (heroBarHit && !isMobileOrTouchContext(e) && !LAST_POINTER_WAS_TOUCH) {
        const dIdx = parseInt(heroBarHit.getAttribute('data-day-idx'), 10);
        if (!Number.isNaN(dIdx)) {
          stopHeroReplay(false);
          syncHeroReplayButtonUi();
          if (STATE.heroActivity.isPinned && STATE.heroActivity.selectedDayIdx === dIdx) {
            STATE.heroActivity.isPinned = false;
          } else {
            STATE.heroActivity.isPinned = true;
          }
          updateHeroDayInPlace(dIdx);
        }
        return;
      }
      const heroPieSlice = e.target.closest('#hero-pie-svg-wrap .hero-pie-slice[data-source-key]');
      if (heroPieSlice) {
        const sKey = heroPieSlice.getAttribute('data-source-key');
        const pieSvg = heroPieSlice.closest('svg.hero-pie-svg');
        if (sKey && pieSvg && heroPieSlice.getAttribute('data-visible') === '1') {
          const alreadyAct = heroPieSlice.classList.contains('is-active') && STATE.heroActivity.hoveredSource === sKey;
          pieSvg.querySelectorAll('.hero-pie-slice.is-active').forEach(function (sl) { sl.classList.remove('is-active'); });
          if (alreadyAct) {
            setHeroFocusSource(null);
          } else {
            heroPieSlice.classList.add('is-active');
            setHeroFocusSource(sKey);
          }
        }
        return;
      }
      const heroPieRow = e.target.closest('#hero-pie-rows .hero-pie-row[data-source-key]');
      if (heroPieRow) {
        const sKey = heroPieRow.getAttribute('data-source-key');
        if (sKey && STATE.heroSeriesCache && STATE.heroSeriesCache.enabled[sKey]) {
          const nextFocus = STATE.heroActivity.hoveredSource === sKey ? null : sKey;
          setHeroFocusSource(nextFocus);
        }
        return;
      }

      // Wave 7B: Interactive Monolith & 90D Hero Lens Switcher + Chapter Jump Links
      const heroJumpBtn = e.target.closest('[data-hero-jump-tab]');
      if (heroJumpBtn) {
        if (window.innerWidth <= 640 && heroJumpBtn.closest('.hero-callout-card')) {
          const card = heroJumpBtn.closest('.hero-callout-card[data-hero-lens]');
          const nextLens = card && card.getAttribute('data-hero-lens');
          if (nextLens) {
            setHeroLensInPlace(nextLens);
            const dockEl = document.getElementById('hero-live-chart-dock');
            if (dockEl && typeof dockEl.scrollIntoView === 'function') {
              dockEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
          }
          return;
        }
        e.stopPropagation();
        const tab = heroJumpBtn.getAttribute('data-hero-jump-tab');
        if (tab) {
          setActiveTab(tab, { clearDossier: true });
          window.scrollTo({ top: 0, behavior: 'auto' });
        }
        return;
      }
      const heroWinBtn = e.target.closest('[data-hero-window]');
      if (heroWinBtn) {
        const nextW = heroWinBtn.getAttribute('data-hero-window');
        if (nextW && STATE.heroLens && STATE.heroWindows) {
          stopHeroReplay(false);
          if (STATE.heroLens === 'activity90d') {
            const prevS = STATE.heroSeriesCache;
            const prevPts = (prevS && prevS.pts) || [];
            const prevIdx = STATE.heroActivity.selectedDayIdx;
            const wasLatest = prevIdx == null || !prevPts.length || prevIdx >= prevPts.length - 1;
            const prevDate = (!wasLatest && prevPts[prevIdx]) ? prevPts[prevIdx].d : null;
            STATE.heroWindows[STATE.heroLens] = nextW;
            if (wasLatest) {
              STATE.heroActivity.selectedDayIdx = null;
            } else if (prevDate) {
              const charts = getChartsApi();
              const probe = (charts && typeof charts.getHeroActivitySeries === 'function')
                ? charts.getHeroActivitySeries(STATE.data, { window: nextW, scope: STATE.heroActivity.scope, enabled: STATE.heroActivity.enabled, lang: STATE.lang })
                : null;
              let matchedIdx = -1;
              if (probe && probe.pts) {
                for (let k = 0; k < probe.pts.length; k++) {
                  if (probe.pts[k].d === prevDate) { matchedIdx = k; break; }
                }
              }
              if (matchedIdx >= 0) {
                STATE.heroActivity.selectedDayIdx = matchedIdx;
              } else {
                STATE.heroActivity.selectedDayIdx = null;
                STATE.heroActivity.isPinned = false;
              }
            }
          } else {
            STATE.heroWindows[STATE.heroLens] = nextW;
          }
          setHeroLensInPlace(STATE.heroLens);
        }
        return;
      }
      const heroLensEl = e.target.closest('[data-hero-lens]');
      if (heroLensEl && !heroLensEl.classList.contains('hero-leader-line')) {
        const nextLens = heroLensEl.getAttribute('data-hero-lens');
        if (nextLens) {
          setHeroLensInPlace(nextLens);
          if (window.innerWidth <= 640 && heroLensEl.classList.contains('hero-callout-card')) {
            const dockEl = document.getElementById('hero-live-chart-dock');
            if (dockEl && typeof dockEl.scrollIntoView === 'function') {
              dockEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
          }
        }
        return;
      }

      // Wave 7: Universal R05-B 'How to Read' & Progressive Disclosure Drawers
      const howReadBtn = e.target.closest('[data-howread-toggle]');
      if (howReadBtn) {
        const hid = howReadBtn.getAttribute('data-howread-toggle');
        if (hid) {
          const key = 'htr:' + hid;
          STATE.openDrawers[key] = !STATE.openDrawers[key];
          const isOpen = Boolean(STATE.openDrawers[key]);
          howReadBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
          howReadBtn.textContent = isOpen ? t('w7.howReadClose') : t('w7.howReadOpen');
          const body = document.getElementById('howread-body-' + hid);
          if (body) body.hidden = !isOpen;
        }
        return;
      }
      const progBtn = e.target.closest('[data-prog-drawer]');
      if (progBtn) {
        const pid = progBtn.getAttribute('data-prog-drawer');
        if (pid) {
          STATE.openDrawers[pid] = !STATE.openDrawers[pid];
          const isOpen = Boolean(STATE.openDrawers[pid]);
          progBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
          const cue = progBtn.querySelector('.prog-drawer-cue');
          if (cue) cue.textContent = isOpen ? t('w7.drawerCollapse') : t('w7.drawerExpand');
          const body = document.getElementById('prog-body-' + pid);
          if (body) body.hidden = !isOpen;
        }
        return;
      }
      if (e.target.closest('#btn-toggle-all-validators')) {
        STATE.valShowAll = !STATE.valShowAll;
        renderMonetary();
        return;
      }
      if (e.target.closest('#btn-toggle-usdt0-rows')) {
        STATE.usdt0ShowAll = !STATE.usdt0ShowAll;
        renderDeepDivePage();
        return;
      }
      if (e.target.closest('#btn-toggle-pools-rows')) {
        STATE.poolsShowAll = !STATE.poolsShowAll;
        renderDeepDivePage();
        return;
      }
      if (e.target.closest('#btn-toggle-gasless-rows')) {
        STATE.gaslessShowAll = !STATE.gaslessShowAll;
        renderDeepDivePage();
        return;
      }

      // Sticky Section-Jump Pill Bar (Desktop + Mobile .mob-jump-rail)
      const scrollBtn = e.target.closest('[data-scroll-target]');
      if (scrollBtn) {
        const rail = scrollBtn.closest('.mob-jump-rail');
        if (rail) {
          rail.querySelectorAll('.mob-jump-pill').forEach(function (p) {
            p.classList.toggle('is-active', p === scrollBtn);
          });
        }
        const openDrawerId = scrollBtn.getAttribute('data-jump-open-drawer');
        if (openDrawerId && !STATE.openDrawers[openDrawerId]) {
          STATE.openDrawers[openDrawerId] = true;
          const dBtn = document.querySelector('[data-prog-drawer="' + openDrawerId.replace(/"/g, '') + '"]');
          const dBody = document.getElementById('prog-body-' + openDrawerId);
          if (dBtn) {
            dBtn.setAttribute('aria-expanded', 'true');
            const cue = dBtn.querySelector('.prog-drawer-cue');
            if (cue) cue.textContent = t('w7.drawerCollapse');
          }
          if (dBody) dBody.hidden = false;
        }
        const sel = scrollBtn.getAttribute('data-scroll-target');
        if (sel === '#top') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else if (sel) {
          const el = document.querySelector(sel);
          if (el) {
            if (window.innerWidth <= 640) {
              const hdr = document.getElementById('site-header');
              const offset = (hdr ? hdr.getBoundingClientRect().height : 82) + (rail ? rail.getBoundingClientRect().height : 46) + 10;
              const y = Math.max(0, window.scrollY + el.getBoundingClientRect().top - offset);
              window.scrollTo({ top: y, behavior: 'smooth' });
            } else {
              el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
          }
        }
        return;
      }

      // Interactive 4-Layer Ecosystem Stack Diagram Nodes (check data-route-hash first!)
      const ecoNode = e.target.closest('.eco-stack-node');
      if (ecoNode) {
        const routeHash = ecoNode.getAttribute('data-route-hash');
        if (routeHash) {
          if (routeHash === '#real-markets') {
            openRealMarketsForensics('overview', true);
          } else if (DEEP_DIVE_ROUTES[routeHash]) {
            openDeepDive(routeHash, 'overview', true);
          }
          return;
        }
        const projId = ecoNode.getAttribute('data-project-id');
        const navTarget = ecoNode.getAttribute('data-nav-target');
        if (projId) {
          if (projId.indexOf('real-markets') === 0) {
            openRealMarketsForensics('overview', true);
          } else if (findEntityRecord(projId)) {
            openEntityDossier(projId, true);
          }
          return;
        }
        if (navTarget) {
          setActiveTab(navTarget, { clearDossier: true });
          window.scrollTo({ top: 0, behavior: 'auto' });
          return;
        }
      }

      // Dedicated Wave-4 Deep-Dive Route Triggers & Back Button
      if (e.target.closest('#btn-back-deepdive')) {
        closeDeepDive(true);
        return;
      }
      const routeBtn = e.target.closest('[data-route-hash]');
      if (routeBtn) {
        const rh = routeBtn.getAttribute('data-route-hash');
        const orig = routeBtn.getAttribute('data-origin-tab') || STATE.activeTab || 'defi';
        if (rh === '#real-markets') {
          openRealMarketsForensics(orig, true);
        } else if (DEEP_DIVE_ROUTES[rh]) {
          openDeepDive(rh, orig, true);
        }
        return;
      }

      // Live On-Chain Signal Feed & Salus Trade Ledger Controls
      const salusTradeTargetBtn = e.target.closest('[data-salus-trade-target]');
      if (salusTradeTargetBtn) {
        openEntityDossier('salus-platform', true, { tradeId: salusTradeTargetBtn.getAttribute('data-salus-trade-target') });
        return;
      }
      const salusV2FltBtn = e.target.closest('[data-salus-v2-filter]');
      if (salusV2FltBtn) {
        STATE.salusShowTest = salusV2FltBtn.getAttribute('data-salus-v2-filter') === 'all';
        renderRealWorld();
        return;
      }
      const salusToggleTradeBtn = e.target.closest('[data-salus-toggle-trade]');
      if (salusToggleTradeBtn) {
        const oid = salusToggleTradeBtn.getAttribute('data-salus-toggle-trade');
        if (oid) {
          const curOpen = salusToggleTradeBtn.getAttribute('aria-expanded') === 'true';
          STATE.salusExpandedTrades[oid] = !curOpen;
          renderRealWorld();
        }
        return;
      }
      const salusTogglePrevBtn = e.target.closest('[data-salus-toggle-preview]');
      if (salusTogglePrevBtn) {
        const oid = salusTogglePrevBtn.getAttribute('data-salus-toggle-preview');
        if (oid) {
          STATE.salusPreviewIframes[oid] = !STATE.salusPreviewIframes[oid];
          if (STATE.salusPreviewIframes[oid]) STATE.salusExpandedTrades[oid] = true;
          renderRealWorld();
        }
        return;
      }
      if (e.target.closest('#btn-salus-v1-toggle')) {
        STATE.salusV1Expanded = !STATE.salusV1Expanded;
        renderRealWorld();
        return;
      }
      const salusV1FltBtn = e.target.closest('[data-salus-v1-filter]');
      if (salusV1FltBtn) {
        STATE.salusV1Filter = salusV1FltBtn.getAttribute('data-salus-v1-filter') || 'all';
        renderRealWorld();
        return;
      }
      const sigFltBtn = e.target.closest('[data-sig-filter]');
      if (sigFltBtn) {
        STATE.signalFilter = sigFltBtn.getAttribute('data-sig-filter');
        STATE.signalExpanded = false;
        renderOverview();
        return;
      }
      if (e.target.closest('#btn-signals-toggle-expand')) {
        STATE.signalExpanded = !STATE.signalExpanded;
        renderOverview();
        return;
      }
      if (e.target.closest('#btn-signals-mark-read')) {
        const allSigs = computeOnChainSignals(STATE.data, STATE.lang);
        markAllSignalsRead(allSigs.map(function (s) { return s.id; }));
        renderOverview();
        return;
      }

      // Overview & Wallets Deep-Dive Adoption Momentum Chart Mode & Sustainable DAU Toggles
      const adoptModeBtn = e.target.closest('[data-adopt-mode]');
      if (adoptModeBtn) {
        STATE.adoptionChartMode = adoptModeBtn.getAttribute('data-adopt-mode');
        if (STATE.activeDeepDive === '#network/wallets-builders') {
          renderDeepDivePage();
        } else {
          renderOverview();
        }
        return;
      }
      const dauScopeBtn = e.target.closest('[data-dau-scope]');
      if (dauScopeBtn) {
        STATE.dauScope = dauScopeBtn.getAttribute('data-dau-scope');
        if (STATE.activeDeepDive === '#network/wallets-builders') {
          renderDeepDivePage();
        } else {
          renderOverview();
        }
        return;
      }
      const dauCadBtn = e.target.closest('[data-dau-cadence]');
      if (dauCadBtn) {
        STATE.dauCadence = dauCadBtn.getAttribute('data-dau-cadence');
        if (STATE.activeDeepDive === '#network/wallets-builders') {
          renderDeepDivePage();
        } else {
          renderOverview();
        }
        return;
      }
      const dauWinBtn = e.target.closest('[data-dau-win]');
      if (dauWinBtn) {
        STATE.dauWinDays = parseInt(dauWinBtn.getAttribute('data-dau-win'), 10) || 90;
        if (STATE.activeDeepDive === '#network/wallets-builders') {
          renderDeepDivePage();
        } else {
          renderOverview();
        }
        return;
      }
      const dauWeeksBtn = e.target.closest('[data-dau-weeks]');
      if (dauWeeksBtn) {
        STATE.dauWinWeeks = parseInt(dauWeeksBtn.getAttribute('data-dau-weeks'), 10) || 26;
        if (STATE.activeDeepDive === '#network/wallets-builders') {
          renderDeepDivePage();
        } else {
          renderOverview();
        }
        return;
      }
      const txEconWinBtn = e.target.closest('[data-txecon-win]');
      if (txEconWinBtn) {
        STATE.txEconWin = txEconWinBtn.getAttribute('data-txecon-win') || '90d';
        renderDeepDivePage();
        return;
      }

      // Wave-4 Deep-Dive & REAL Markets Subpage Controls
      const rmCoinBtn = e.target.closest('[data-rm-coin-metric]');
      if (rmCoinBtn) {
        STATE.rmCoinMetric = rmCoinBtn.getAttribute('data-rm-coin-metric');
        renderRealMarketsForensics();
        return;
      }
      const rmMktSortTh = e.target.closest('th[data-rm-mkt-sort]');
      if (rmMktSortTh) {
        const col = rmMktSortTh.getAttribute('data-rm-mkt-sort');
        if (STATE.rmMktSortCol === col) {
          STATE.rmMktSortDir = STATE.rmMktSortDir === 'asc' ? 'desc' : 'asc';
        } else {
          STATE.rmMktSortCol = col;
          STATE.rmMktSortDir = col === 'symbol' ? 'asc' : 'desc';
        }
        renderRealMarketsForensics();
        return;
      }
      const usdt0FltBtn = e.target.closest('[data-usdt0-tx-filter]');
      if (usdt0FltBtn) {
        STATE.usdt0TxFilter = usdt0FltBtn.getAttribute('data-usdt0-tx-filter');
        renderDeepDivePage();
        return;
      }
      const vusdQBtn = e.target.closest('[data-vusd-quote]');
      if (vusdQBtn) {
        STATE.vusdQuoteMode = vusdQBtn.getAttribute('data-vusd-quote');
        renderDeepDivePage();
        return;
      }
      const poolsSortTh = e.target.closest('th[data-pools-sort]');
      if (poolsSortTh) {
        const col = poolsSortTh.getAttribute('data-pools-sort');
        if (STATE.poolsSortCol === col) {
          STATE.poolsSortDir = STATE.poolsSortDir === 'asc' ? 'desc' : 'asc';
        } else {
          STATE.poolsSortCol = col;
          STATE.poolsSortDir = col === 'pair' ? 'asc' : 'desc';
        }
        renderDeepDivePage();
        return;
      }
      const lstModeBtn = e.target.closest('[data-lst-mode]');
      if (lstModeBtn) {
        STATE.lstChartMode = lstModeBtn.getAttribute('data-lst-mode');
        renderDeepDivePage();
        return;
      }
      const lstFlowWinBtn = e.target.closest('[data-lst-flow-win]');
      if (lstFlowWinBtn) {
        STATE.lstFlowWin = lstFlowWinBtn.getAttribute('data-lst-flow-win');
        renderDeepDivePage();
        return;
      }
      const lstAdvAssetBtn = e.target.closest('[data-lst-adv-asset]');
      if (lstAdvAssetBtn) {
        STATE.lstAdvAsset = lstAdvAssetBtn.getAttribute('data-lst-adv-asset');
        document.querySelectorAll('#lst-adv-asset-toggle .seg-btn').forEach(function (b) {
          b.classList.toggle('active', b.getAttribute('data-lst-adv-asset') === STATE.lstAdvAsset);
        });
        updateLstSwapAdvisor();
        return;
      }
      const lstAdvDirBtn = e.target.closest('[data-lst-adv-dir]');
      if (lstAdvDirBtn) {
        STATE.lstAdvDir = lstAdvDirBtn.getAttribute('data-lst-adv-dir');
        document.querySelectorAll('#lst-adv-dir-toggle .seg-btn').forEach(function (b) {
          b.classList.toggle('active', b.getAttribute('data-lst-adv-dir') === STATE.lstAdvDir);
        });
        updateLstSwapAdvisor();
        return;
      }
      const lstAdvSizeBtn = e.target.closest('[data-lst-adv-size]');
      if (lstAdvSizeBtn) {
        const sz = parseFloat(lstAdvSizeBtn.getAttribute('data-lst-adv-size'));
        if (!Number.isNaN(sz)) {
          STATE.lstAdvSizeIota = sz;
          const inp = document.getElementById('lst-adv-custom-input');
          if (inp) inp.value = String(sz);
          updateLstSwapAdvisor();
        }
        return;
      }
      const gasScopeBtn = e.target.closest('[data-gas-scope]');
      if (gasScopeBtn) {
        STATE.gasScope = gasScopeBtn.getAttribute('data-gas-scope');
        renderDeepDivePage();
        return;
      }
      const gasTypeBtn = e.target.closest('[data-gas-type]');
      if (gasTypeBtn) {
        STATE.gasType = gasTypeBtn.getAttribute('data-gas-type');
        renderDeepDivePage();
        return;
      }
      const gasUnitBtn = e.target.closest('[data-gas-unit]');
      if (gasUnitBtn) {
        STATE.gasUnit = gasUnitBtn.getAttribute('data-gas-unit');
        renderDeepDivePage();
        return;
      }
      const gasWeeksBtn = e.target.closest('[data-gas-weeks]');
      if (gasWeeksBtn) {
        STATE.gasWinWeeks = parseInt(gasWeeksBtn.getAttribute('data-gas-weeks'), 10) || 27;
        renderDeepDivePage();
        return;
      }
      const gaslessChartWinBtn = e.target.closest('[data-gasless-chart-win]');
      if (gaslessChartWinBtn) {
        STATE.gaslessChartWin = gaslessChartWinBtn.getAttribute('data-gasless-chart-win') || '90d';
        renderDeepDivePage();
        return;
      }
      const gaslessWinBtn = e.target.closest('[data-gasless-win]');
      if (gaslessWinBtn) {
        STATE.gaslessWin = gaslessWinBtn.getAttribute('data-gasless-win');
        renderDeepDivePage();
        return;
      }
      const gaslessSortTh = e.target.closest('th[data-gasless-sort]');
      if (gaslessSortTh) {
        const col = gaslessSortTh.getAttribute('data-gasless-sort');
        if (STATE.gaslessSortCol === col) {
          STATE.gaslessSortDir = STATE.gaslessSortDir === 'asc' ? 'desc' : 'asc';
        } else {
          STATE.gaslessSortCol = col;
          STATE.gaslessSortDir = col === 'name' ? 'asc' : 'desc';
        }
        renderDeepDivePage();
        return;
      }
      const namesViewBtn = e.target.closest('[data-names-view]');
      if (namesViewBtn) {
        STATE.namesChartView = namesViewBtn.getAttribute('data-names-view');
        renderDeepDivePage();
        return;
      }

      // Overview toggles + Coverage Meter toggles
      const covWinBtn = e.target.closest('[data-cov-win]');
      if (covWinBtn) {
        STATE.covWindow = covWinBtn.getAttribute('data-cov-win');
        renderOverview();
        return;
      }
      if (e.target.closest('#btn-toggle-cov-sr')) {
        STATE.covSharedExpanded = !STATE.covSharedExpanded;
        renderOverview();
        return;
      }
      const winBtn = e.target.closest('[data-win]');
      if (winBtn) {
        STATE.overviewWindow = winBtn.getAttribute('data-win');
        renderOverview();
        return;
      }
      const ovModeBtn = e.target.closest('[data-ov-mode]');
      if (ovModeBtn) {
        STATE.overviewMode = ovModeBtn.getAttribute('data-ov-mode');
        renderOverview();
        return;
      }
      if (e.target.closest('#btn-hft-ref')) {
        STATE.showHftRef = !STATE.showHftRef;
        renderOverview();
        return;
      }

      // Jump triggers
      const jumpEl = e.target.closest('[data-jump-tab]');
      if (jumpEl) {
        jumpToTabAndSection(jumpEl.getAttribute('data-jump-tab'), jumpEl.getAttribute('data-jump-section'));
        return;
      }

      // Open / Close REAL Markets Forensics (#real-markets)
      const openRmEl = e.target.closest('[data-open-real-markets]');
      if (openRmEl) {
        openRealMarketsForensics(openRmEl.getAttribute('data-open-real-markets') || STATE.activeTab, true);
        return;
      }
      if (e.target.closest('#btn-back-real-markets')) {
        closeRealMarketsForensics(true);
        return;
      }
      const rmModeBtn = e.target.closest('[data-rm-mode]');
      if (rmModeBtn) {
        STATE.rmChartMode = rmModeBtn.getAttribute('data-rm-mode');
        renderRealMarketsForensics();
        return;
      }
      const rmWinBtn = e.target.closest('[data-rm-window]');
      if (rmWinBtn) {
        STATE.rmForensicsWin = rmWinBtn.getAttribute('data-rm-window') || '90d';
        renderRealMarketsForensics();
        return;
      }
      const rmAtWinBtn = e.target.closest('[data-rm-alltime-win]');
      if (rmAtWinBtn) {
        STATE.rmAllTimeWin = rmAtWinBtn.getAttribute('data-rm-alltime-win') || '90d';
        renderRealMarketsForensics();
        return;
      }

      // Project Dossier controls
      if (e.target.closest('#btn-back-realworld')) {
        closeEntityDossier(true);
        return;
      }
      const dosWinBtn = e.target.closest('[data-dossier-win]');
      if (dosWinBtn) {
        STATE.dossierWindow = dosWinBtn.getAttribute('data-dossier-win');
        renderRealWorld();
        return;
      }
      const dosModeBtn = e.target.closest('[data-dossier-mode]');
      if (dosModeBtn) {
        STATE.dossierMode = dosModeBtn.getAttribute('data-dossier-mode');
        renderRealWorld();
        return;
      }
      if (e.target.closest('#btn-toggle-all-pkgs')) {
        STATE.dossierShowAllPkgs = !STATE.dossierShowAllPkgs;
        renderRealWorld();
        return;
      }

      // Real World toggles & Entity click
      const donutModeBtn = e.target.closest('[data-donut-mode]');
      if (donutModeBtn) {
        STATE.rwDonutMode = donutModeBtn.getAttribute('data-donut-mode');
        renderRealWorld();
        return;
      }
      const donutWinBtn = e.target.closest('[data-donut-win]');
      if (donutWinBtn) {
        STATE.rwDonutWindow = donutWinBtn.getAttribute('data-donut-win');
        renderRealWorld();
        return;
      }
      const defiDonutWinBtn = e.target.closest('[data-defi-donut-win]');
      if (defiDonutWinBtn) {
        STATE.defiDonutWindow = defiDonutWinBtn.getAttribute('data-defi-donut-win');
        renderDefi();
        return;
      }
      const defiDonutModeBtn = e.target.closest('[data-defi-donut-mode]');
      if (defiDonutModeBtn) {
        STATE.defiDonutMode = defiDonutModeBtn.getAttribute('data-defi-donut-mode');
        renderDefi();
        return;
      }
      const rwWinBtn = e.target.closest('[data-rw-win]');
      if (rwWinBtn) {
        STATE.rwWindow = rwWinBtn.getAttribute('data-rw-win');
        renderRealWorld();
        return;
      }
      const rwStageBtn = e.target.closest('[data-rw-stage]');
      if (rwStageBtn) {
        STATE.rwStageFilter = rwStageBtn.getAttribute('data-rw-stage');
        renderRealWorld();
        return;
      }
      const fwChartModeBtn = e.target.closest('[data-fw-chart-mode]');
      if (fwChartModeBtn) {
        STATE.fwChartMode = fwChartModeBtn.getAttribute('data-fw-chart-mode');
        renderRealWorld();
        return;
      }
      const fwChartWinBtn = e.target.closest('[data-fw-chart-win]');
      if (fwChartWinBtn) {
        STATE.fwChartWinDays = parseInt(fwChartWinBtn.getAttribute('data-fw-chart-win'), 10) || 90;
        renderRealWorld();
        return;
      }
      const rwSortTh = e.target.closest('th[data-rw-sort]');
      if (rwSortTh) {
        const col = rwSortTh.getAttribute('data-rw-sort');
        if (STATE.rwSortCol === col) {
          STATE.rwSortDir = STATE.rwSortDir === 'asc' ? 'desc' : 'asc';
        } else {
          STATE.rwSortCol = col;
          STATE.rwSortDir = col === 'name' ? 'asc' : 'desc';
        }
        renderRealWorld();
        return;
      }
      if (e.target.closest('#btn-comp-swap')) {
        const tmp = STATE.compLeftId;
        STATE.compLeftId = STATE.compRightId;
        STATE.compRightId = tmp;
        renderRealWorld();
        return;
      }
      const defiSortTh = e.target.closest('th[data-defi-sort]');
      if (defiSortTh) {
        const col = defiSortTh.getAttribute('data-defi-sort');
        if (STATE.defiDonutSortCol === col) {
          STATE.defiDonutSortDir = STATE.defiDonutSortDir === 'asc' ? 'desc' : 'asc';
        } else {
          STATE.defiDonutSortCol = col;
          STATE.defiDonutSortDir = col === 'name' ? 'asc' : 'desc';
        }
        renderDefi();
        return;
      }
      const whaleSortTh = e.target.closest('th[data-whale-sort]');
      if (whaleSortTh) {
        const col = whaleSortTh.getAttribute('data-whale-sort');
        if (STATE.whaleSortCol === col) {
          STATE.whaleSortDir = STATE.whaleSortDir === 'asc' ? 'desc' : 'asc';
        } else {
          STATE.whaleSortCol = col;
          STATE.whaleSortDir = col === 'label' ? 'asc' : 'desc';
        }
        renderWhales();
        return;
      }
      const calcStakeBtn = e.target.closest('[data-calc-stake]');
      if (calcStakeBtn) {
        const amt = parseFloat(calcStakeBtn.getAttribute('data-calc-stake'));
        if (!Number.isNaN(amt)) {
          STATE.calcStakeIota = amt;
          const inp = document.getElementById('calc-stake-input');
          if (inp) inp.value = String(amt);
          updateStakingCalculatorOutputs();
        }
        return;
      }
      const calcCommBtn = e.target.closest('[data-calc-comm]');
      if (calcCommBtn) {
        const c = parseFloat(calcCommBtn.getAttribute('data-calc-comm'));
        if (!Number.isNaN(c)) {
          STATE.calcCommPct = c;
          const sl = document.getElementById('calc-comm-slider');
          if (sl) sl.value = String(c);
          updateStakingCalculatorOutputs();
        }
        return;
      }
      const defiAccBtn = e.target.closest('[data-defi-acc]');
      if (defiAccBtn) {
        const key = defiAccBtn.getAttribute('data-defi-acc');
        if (key) {
          STATE.defiAccOpen[key] = !STATE.defiAccOpen[key];
          const isOpen = Boolean(STATE.defiAccOpen[key]);
          defiAccBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
          const chev = defiAccBtn.querySelector('.defi-acc-chev');
          if (chev) chev.textContent = isOpen ? '−' : '+';
          const body = document.getElementById('defi-acc-body-' + key);
          if (body) body.hidden = !isOpen;
        }
        return;
      }
      const bridgeWinBtn = e.target.closest('[data-bridge-win]');
      if (bridgeWinBtn) {
        STATE.bridgeWin = bridgeWinBtn.getAttribute('data-bridge-win');
        if (STATE.activeDeepDive === '#bridge/usdt0') {
          renderDeepDivePage();
        } else {
          renderDefi();
        }
        return;
      }

      // 2027-2028 Real-World TX Projection Simulator controls
      const projPresetBtn = e.target.closest('[data-proj-preset]');
      if (projPresetBtn && window.IOTA_PROJECTION) {
        const nextPreset = projPresetBtn.getAttribute('data-proj-preset');
        STATE.projPreset = nextPreset;
        if (nextPreset === 'conservative' || nextPreset === 'base' || nextPreset === 'ambitious') {
          STATE.projInputs = window.IOTA_PROJECTION.getPresetInputs(nextPreset);
        }
        renderRealWorld();
        if (window.location.hash && window.location.hash.indexOf('#realworld/outlook') === 0 && window.history && window.history.replaceState) {
          try { window.history.replaceState(null, '', window.IOTA_PROJECTION.encodeScenarioHash(getProjectionState())); } catch (err) {}
        }
        return;
      }
      const projWinBtn = e.target.closest('[data-proj-win]');
      if (projWinBtn) {
        STATE.projBaselineWin = projWinBtn.getAttribute('data-proj-win');
        renderRealWorld();
        return;
      }
      const projScopeBtn = e.target.closest('[data-proj-scope]');
      if (projScopeBtn) {
        STATE.projExclTc = projScopeBtn.getAttribute('data-proj-scope') === 'excl_tc';
        renderRealWorld();
        return;
      }
      const projFeeBtn = e.target.closest('[data-proj-fee]');
      if (projFeeBtn) {
        STATE.projFeeMode = projFeeBtn.getAttribute('data-proj-fee');
        renderRealWorld();
        return;
      }
      if (e.target.closest('#btn-copy-scenario-link') && window.IOTA_PROJECTION) {
        const nextHash = window.IOTA_PROJECTION.encodeScenarioHash(getProjectionState());
        if (window.location.hash !== nextHash) {
          if (window.history && window.history.replaceState) {
            try { window.history.replaceState(null, '', nextHash); } catch (err) { window.location.hash = nextHash; }
          } else {
            window.location.hash = nextHash;
          }
        }
        const fullUrl = window.location.href;
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          navigator.clipboard.writeText(fullUrl).catch(function () {});
        }
        const statusEl = document.getElementById('proj-copy-status');
        if (statusEl) {
          statusEl.hidden = false;
          setTimeout(function () { if (statusEl) statusEl.hidden = true; }, 2200);
        }
        return;
      }
      if (e.target.closest('#btn-export-proj-csv') && window.IOTA_PROJECTION) {
        const model = window.IOTA_PROJECTION.computeProjectionModel(STATE.data, getProjectionState());
        const csv = window.IOTA_PROJECTION.toCsv(model, STATE.lang);
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'iota-realworld-outlook-' + STATE.projPreset + '.csv';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        return;
      }
      const entityEl = e.target.closest('[data-entity-id]');
      if (
        entityEl &&
        entityEl.isConnected &&
        !entityEl.classList.contains('sw2-dir-row') &&
        !entityEl.classList.contains('sw2-ledger-row') &&
        !entityEl.closest('[data-sw2-module], .sw2-section, .sw2-host-band')
      ) {
        const eid = entityEl.getAttribute('data-entity-id');
        if (entityEl.classList.contains('hero-driver-chip')) {
          e.preventDefault();
        }
        if (entityEl.classList.contains('donut-slice') && (window.innerWidth <= 640 || LAST_POINTER_WAS_TOUCH)) {
          const svg = entityEl.closest('svg');
          if (svg && svg.dataset.previewEntityId !== eid) {
            clearOtherActiveCharts(svg);
            svg.classList.add('is-touch-scrub');
            svg.dataset.previewEntityId = eid;
            svg.querySelectorAll('.donut-slice.is-active').forEach(function (sl) { sl.classList.remove('is-active'); });
            entityEl.classList.add('is-active');
            const bar = findReadoutBarForSvg(svg);
            if (bar) populateReadoutBar(bar, entityEl, { donutEntityId: eid });
            hideTooltip();
            return;
          }
        }
        openEntityDossier(eid, true);
        return;
      }

      // Exchanges controls
      const cexWinBtn = e.target.closest('[data-cex-win]');
      if (cexWinBtn) {
        STATE.cexWindow = cexWinBtn.getAttribute('data-cex-win');
        renderExchanges();
        return;
      }
      const cexRow = e.target.closest('tr[data-cex-id]');
      if (cexRow) {
        STATE.cexSelected = cexRow.getAttribute('data-cex-id');
        renderExchanges();
        if (window.innerWidth <= 760) {
          const leftP = document.getElementById('cex-left-panel');
          if (leftP) {
            leftP.scrollIntoView({ behavior: 'smooth', block: 'start' });
            leftP.classList.add('cex-flash');
            setTimeout(function () { leftP.classList.remove('cex-flash'); }, 450);
          }
        }
        return;
      }

      // Whales controls & Wallet Dossier
      const wfWinBtn = e.target.closest('[data-whale-flow-win]');
      if (wfWinBtn) {
        STATE.whaleFlowWindow = wfWinBtn.getAttribute('data-whale-flow-win');
        renderWhales();
        return;
      }
      const whaleCatBtn = e.target.closest('[data-whale-cat]');
      if (whaleCatBtn) {
        STATE.whaleCategory = whaleCatBtn.getAttribute('data-whale-cat');
        renderWhales();
        return;
      }
      if (e.target.closest('#btn-back-whales')) {
        closeWalletDossier(true);
        return;
      }
      const walletRow = e.target.closest('[data-wallet-id]');
      if (walletRow && !walletRow.matches('#wallet-dossier-view')) {
        openWalletDossier(walletRow.getAttribute('data-wallet-id'), true);
        return;
      }

      // Monetary & Staking controls & Validator Dossier
      const monWinBtn = e.target.closest('[data-mon-win]');
      if (monWinBtn) {
        STATE.monetaryWindow = monWinBtn.getAttribute('data-mon-win');
        renderMonetary();
        return;
      }
      const burnSrcBtn = e.target.closest('[data-burn-src]');
      if (burnSrcBtn) {
        STATE.burnSource = burnSrcBtn.getAttribute('data-burn-src');
        renderMonetary();
        return;
      }
      const burnStackBtn = e.target.closest('[data-burn-stacked]');
      if (burnStackBtn) {
        STATE.burnStacked = burnStackBtn.getAttribute('data-burn-stacked') === '1';
        renderMonetary();
        return;
      }
      const burnFwBtn = e.target.closest('[data-burn-fw-mode]');
      if (burnFwBtn) {
        STATE.burnFwMode = burnFwBtn.getAttribute('data-burn-fw-mode');
        renderMonetary();
        return;
      }
      const lbModeBtn = e.target.closest('[data-fealb-mode]');
      if (lbModeBtn) {
        STATE.feeLbMode = lbModeBtn.getAttribute('data-fealb-mode');
        STATE.feeLbShowAll = false;
        renderMonetary();
        return;
      }
      const lbWinBtn = e.target.closest('[data-fealb-win]');
      if (lbWinBtn) {
        STATE.feeLbWindow = lbWinBtn.getAttribute('data-fealb-win');
        renderMonetary();
        return;
      }
      if (e.target.closest('#btn-toggle-fealb-all')) {
        STATE.feeLbShowAll = !STATE.feeLbShowAll;
        renderMonetary();
        return;
      }
      const sfWinBtn = e.target.closest('[data-sf-win]');
      if (sfWinBtn) {
        STATE.storageWindow = sfWinBtn.getAttribute('data-sf-win');
        renderMonetary();
        return;
      }
      const multPreset = e.target.closest('[data-sim-mult]');
      if (multPreset) {
        const m = parseFloat(multPreset.getAttribute('data-sim-mult'));
        STATE.simLogMult = Math.log10(m);
        const slider = document.getElementById('sim-mult-slider');
        if (slider) slider.value = String(STATE.simLogMult);
        updateSimulatorOutputs();
        return;
      }
      const feePreset = e.target.closest('[data-sim-fee]');
      if (feePreset) {
        const f = parseFloat(feePreset.getAttribute('data-sim-fee'));
        STATE.simFeeIota = f;
        const slider = document.getElementById('sim-fee-slider');
        if (slider) slider.value = String(STATE.simFeeIota);
        updateSimulatorOutputs();
        return;
      }
      const valMoversBtn = e.target.closest('[data-val-movers]');
      if (valMoversBtn) {
        STATE.valMoversWindow = valMoversBtn.getAttribute('data-val-movers');
        renderMonetary();
        return;
      }
      const sortTh = e.target.closest('th[data-sort]');
      if (sortTh) {
        const col = sortTh.getAttribute('data-sort');
        if (STATE.valSortCol === col) {
          STATE.valSortDir = STATE.valSortDir === 'asc' ? 'desc' : 'asc';
        } else {
          STATE.valSortCol = col;
          STATE.valSortDir = col === 'rank' || col === 'name' ? 'asc' : 'desc';
        }
        renderMonetary();
        return;
      }
      if (e.target.closest('#btn-back-monetary')) {
        closeValidatorDossier(true);
        return;
      }
      const valHistBtn = e.target.closest('[data-val-hist-win]');
      if (valHistBtn) {
        STATE.valHistWindow = valHistBtn.getAttribute('data-val-hist-win');
        renderMonetary();
        return;
      }
      const valClick = e.target.closest('[data-validator-addr]');
      if (valClick && !valClick.matches('#validator-dossier-view')) {
        openValidatorDossier(valClick.getAttribute('data-validator-addr'), true);
        return;
      }

      // DeFi TVL toggles
      const tvlWinBtn = e.target.closest('[data-tvl-win]');
      if (tvlWinBtn) {
        STATE.defiTvlWindow = tvlWinBtn.getAttribute('data-tvl-win');
        renderDefi();
        return;
      }
      const tvlModeBtn = e.target.closest('[data-tvl-mode]');
      if (tvlModeBtn) {
        STATE.defiTvlMode = tvlModeBtn.getAttribute('data-tvl-mode');
        renderDefi();
        return;
      }
    });

    // Select dropdown change (Single Project Burn Source & Real-World Comparator)
    document.querySelector('.stage').addEventListener('change', function (e) {
      if (e.target.id === 'burn-project-select') {
        STATE.burnSource = e.target.value || 'all';
        renderMonetary();
      } else if (e.target.id === 'comp-select-left') {
        STATE.compLeftId = e.target.value;
        renderRealWorld();
      } else if (e.target.id === 'comp-select-right') {
        STATE.compRightId = e.target.value;
        renderRealWorld();
      }
    });

    // Wave 7B + Wave 10: Synchronized Hover Highlight across Crosshair Pin/Card & Bidirectional Hero Source Focus
    document.querySelector('.stage').addEventListener('mouseover', function (e) {
      const stage = document.getElementById('hero-monolith-stage');
      if (stage) {
        const hit = e.target.closest('.hero-crosshair-pin[data-hero-lens], .hero-callout-card[data-hero-lens]');
        if (hit) {
          stage.setAttribute('data-hover-lens', hit.getAttribute('data-hero-lens'));
        } else if (stage.hasAttribute('data-hover-lens')) {
          stage.removeAttribute('data-hover-lens');
        }
      }
      if (window.innerWidth > 640 && !LAST_POINTER_WAS_TOUCH) {
        const focusEl = e.target.closest('.hero-pie-slice[data-source-key], .hero-pie-row[data-source-key], .hero-src-chip[data-source-key]');
        if (focusEl && focusEl.closest('#hero-live-chart-dock')) {
          const sKey = focusEl.getAttribute('data-source-key');
          const isSlice = focusEl.classList.contains('hero-pie-slice');
          const visibleOk = !isSlice || focusEl.getAttribute('data-visible') === '1';
          if (sKey && visibleOk && STATE.heroSeriesCache && STATE.heroSeriesCache.enabled && STATE.heroSeriesCache.enabled[sKey]) {
            if (STATE.heroActivity.hoveredSource !== sKey) {
              setHeroFocusSource(sKey);
            }
          } else if (STATE.heroActivity.hoveredSource) {
            setHeroFocusSource(null);
          }
        } else if (STATE.heroActivity.hoveredSource) {
          setHeroFocusSource(null);
        }
      }
    });
    document.querySelector('.stage').addEventListener('mouseleave', function () {
      const stage = document.getElementById('hero-monolith-stage');
      if (stage) stage.removeAttribute('data-hover-lens');
      if (STATE.heroActivity.hoveredSource) setHeroFocusSource(null);
    });

    // Keyboard activation for clickable rows & Ecosystem Stack SVG nodes
    document.querySelector('.stage').addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        const heroCard = e.target.closest('.hero-callout-card[data-hero-lens]');
        if (heroCard && !e.target.closest('.hero-callout-jump')) {
          e.preventDefault();
          setHeroLensInPlace(heroCard.getAttribute('data-hero-lens'));
          return;
        }
        const ecoNode = e.target.closest('.eco-stack-node');
        if (ecoNode) {
          e.preventDefault();
          const routeHash = ecoNode.getAttribute('data-route-hash');
          if (routeHash) {
            if (routeHash === '#real-markets') {
              openRealMarketsForensics('overview', true);
            } else if (DEEP_DIVE_ROUTES[routeHash]) {
              openDeepDive(routeHash, 'overview', true);
            }
            return;
          }
          const projId = ecoNode.getAttribute('data-project-id');
          const navTarget = ecoNode.getAttribute('data-nav-target');
          if (projId) {
            if (projId.indexOf('real-markets') === 0) {
              openRealMarketsForensics('overview', true);
            } else if (findEntityRecord(projId)) {
              openEntityDossier(projId, true);
            }
          } else if (navTarget) {
            setActiveTab(navTarget, { clearDossier: true });
            window.scrollTo({ top: 0, behavior: 'auto' });
          }
          return;
        }
        const rmEl = e.target.closest('tr[data-open-real-markets]');
        if (rmEl) {
          e.preventDefault();
          openRealMarketsForensics(rmEl.getAttribute('data-open-real-markets'), true);
          return;
        }
        const routeRow = e.target.closest('tr[data-route-hash]');
        if (routeRow) {
          e.preventDefault();
          const rh = routeRow.getAttribute('data-route-hash');
          const orig = routeRow.getAttribute('data-origin-tab') || STATE.activeTab || 'defi';
          if (rh === '#real-markets') {
            openRealMarketsForensics(orig, true);
          } else if (DEEP_DIVE_ROUTES[rh]) {
            openDeepDive(rh, orig, true);
          }
          return;
        }
        const entityEl = e.target.closest('[data-entity-id]');
        if (
          entityEl &&
          entityEl.isConnected &&
          !entityEl.classList.contains('sw2-dir-row') &&
          !entityEl.classList.contains('sw2-ledger-row') &&
          !entityEl.closest('[data-sw2-module], .sw2-section, .sw2-host-band') &&
          (entityEl.tagName === 'TR' || entityEl.classList.contains('emerging-proto-card'))
        ) {
          e.preventDefault();
          openEntityDossier(entityEl.getAttribute('data-entity-id'), true);
          return;
        }
        const walletEl = e.target.closest('tr[data-wallet-id]');
        if (walletEl) {
          e.preventDefault();
          openWalletDossier(walletEl.getAttribute('data-wallet-id'), true);
          return;
        }
        const valEl = e.target.closest('[data-validator-addr]');
        if (valEl && !valEl.matches('#validator-dossier-view')) {
          e.preventDefault();
          openValidatorDossier(valEl.getAttribute('data-validator-addr'), true);
        }
      }
    });

    // Search filters & simulator range sliders
    document.querySelector('.stage').addEventListener('input', function (e) {
      if (e.target.id === 'rw-search-input') {
        const pos = e.target.selectionStart;
        STATE.rwFilter = e.target.value;
        renderRealWorld();
        const fresh = document.getElementById('rw-search-input');
        if (fresh) {
          fresh.focus();
          if (pos != null) fresh.setSelectionRange(pos, pos);
        }
        return;
      }
      if (e.target.id === 'val-search-input') {
        const pos = e.target.selectionStart;
        STATE.valFilter = e.target.value;
        renderMonetary();
        const fresh = document.getElementById('val-search-input');
        if (fresh) {
          fresh.focus();
          if (pos != null) fresh.setSelectionRange(pos, pos);
        }
        return;
      }
      if (e.target.id === 'lst-adv-custom-input') {
        const val = parseFloat(e.target.value);
        STATE.lstAdvSizeIota = Number.isNaN(val) ? 10000 : Math.max(100, val);
        updateLstSwapAdvisor();
        return;
      }
      if (e.target.id === 'calc-stake-input') {
        const val = parseFloat(e.target.value);
        STATE.calcStakeIota = Number.isNaN(val) ? 0 : Math.max(0, val);
        updateStakingCalculatorOutputs();
        return;
      }
      if (e.target.id === 'calc-comm-slider') {
        const val = parseFloat(e.target.value);
        STATE.calcCommPct = Number.isNaN(val) ? 5 : val;
        updateStakingCalculatorOutputs();
        return;
      }
      if (e.target.id === 'sim-mult-slider') {
        STATE.simLogMult = parseFloat(e.target.value);
        updateSimulatorOutputs();
        return;
      }
      if (e.target.id === 'sim-fee-slider') {
        STATE.simFeeIota = parseFloat(e.target.value);
        updateSimulatorOutputs();
        return;
      }
      if (e.target.classList && e.target.classList.contains('proj-slider')) {
        const key = e.target.getAttribute('data-proj-key');
        if (key) {
          ensureProjectionInputs();
          STATE.projInputs[key] = parseFloat(e.target.value);
          STATE.projPreset = 'custom';
          updateProjectionSimulatorInPlace();
        }
        return;
      }
    });

    // R03: Delegated Touch-Scrub Controller for Mobile & Touch Charts
    bindChartScrub();

    // Breakpoint-Crossing Resize & Orientation Handler (180ms debounced)
    let resizeTimer = null;
    function handleViewportResize() {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        syncMobileHeaderHeight();
        if (!STATE.data) return;
        const charts = window.IOTACharts || window.IOTA_CHARTS;
        const nextBp = (charts && typeof charts.getChartBp === 'function')
          ? charts.getChartBp()
          : (window.innerWidth <= 640 ? 'mob' : window.innerWidth <= 900 ? 'mid' : 'desk');
        const nextBucket = Math.round(window.innerWidth / 48);
        const bpChanged = nextBp !== STATE.chartBp;
        const mobBucketChanged = nextBp === 'mob' && nextBucket !== STATE.chartWidthBucket;
        if (bpChanged || mobBucketChanged) {
          STATE.chartBp = nextBp;
          STATE.chartWidthBucket = nextBucket;
          const savedY = window.scrollY;
          if (STATE.realMarketsOpen) {
            renderRealMarketsForensics();
          } else if (STATE.activeDeepDive) {
            renderDeepDivePage();
          } else if (STATE.activeTab === 'overview') {
            renderOverview();
          } else if (STATE.activeTab === 'realworld') {
            renderRealWorld();
          } else if (STATE.activeTab === 'exchanges') {
            renderExchanges();
          } else if (STATE.activeTab === 'whales') {
            renderWhales();
          } else if (STATE.activeTab === 'monetary') {
            renderMonetary();
          } else if (STATE.activeTab === 'defi') {
            renderDefi();
          }
          applyI18n();
          window.requestAnimationFrame(function () {
            window.scrollTo(0, savedY);
          });
        }
      }, 180);
    }
    window.addEventListener('resize', handleViewportResize, { passive: true });
    window.addEventListener('orientationchange', handleViewportResize, { passive: true });

    // Restore fine-pointer mouse mode on hybrid touch+mouse desktop screens
    document.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'mouse' && window.innerWidth > 640 && e.buttons === 0) {
        if (LAST_POINTER_WAS_TOUCH) LAST_POINTER_WAS_TOUCH = false;
        const hoveredSvg = e.target && e.target.closest ? e.target.closest('svg.is-touch-scrub') : null;
        if (hoveredSvg) {
          resetReadoutBar(findReadoutBarForSvg(hoveredSvg), hoveredSvg);
        }
      }
    }, { passive: true });

    // Universal Swiss Tooltip (Desktop Fine Pointer Hover) + Coupled Hero Bar-to-Pie Live Sync
    document.addEventListener('mousemove', function (e) {
      if (window.innerWidth <= 640 || LAST_POINTER_WAS_TOUCH) return;
      const hit = e.target.closest('.tip-trigger, .chart-hit');
      if (hit) {
        if (
          hit.hasAttribute('data-day-idx') &&
          hit.closest &&
          hit.closest('#hero-live-chart-svg svg.hero-lens-activity90d')
        ) {
          const dIdx = parseInt(hit.getAttribute('data-day-idx'), 10);
          if (!Number.isNaN(dIdx)) {
            if (STATE.heroActivity.isReplaying) stopHeroReplay(true);
            if (!STATE.heroActivity.isPinned && dIdx !== STATE.heroActivity.selectedDayIdx) {
              scheduleHeroDayUpdate(dIdx);
            }
          }
        }
        showTooltip(hit, e);
      } else {
        hideTooltip();
      }
    });
    document.addEventListener('focusin', function (e) {
      if (window.innerWidth <= 640) return;
      const hit = e.target.closest('.tip-trigger');
      if (hit) showTooltip(hit, null);
    });
    document.addEventListener('focusout', function (e) {
      if (e.target.closest('.tip-trigger')) hideTooltip();
    });
    document.addEventListener('mouseleave', hideTooltip);
  }

  /* ------------------------------------------------------------------------
     Bootstrap
     ------------------------------------------------------------------------ */
  function init() {
    document.documentElement.lang = STATE.lang;
    bindEvents();
    syncMobileHeaderHeight();
    loadSnapshot().then(function (data) {
      if (!data) {
        document.getElementById('panel-overview').innerHTML =
          '<div class="editorial-footnote">Unable to load snapshot data. Ensure web/data/snapshot.json or web/data/snapshot.js is present.</div>';
        return;
      }
      STATE.data = data;
      restoreSalusPushState();
      renderAll();
      if (window.location.hash && window.location.hash.length > 1) {
        syncFromHash();
      } else {
        setActiveTab('overview');
      }
      syncMobileHeaderHeight();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
