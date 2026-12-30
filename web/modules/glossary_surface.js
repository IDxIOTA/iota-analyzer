/* ============================================================================
 * IOTA Analyzer — Unified Plain-English Glossary Surface (Locked R04-B Winner)
 * Owned by: ux-flow-designer (Wave 5)
 *
 * Exposes:
 *   window.IotaSw2.Glossary         — 32 plain-English terms + alias resolver
 *   window.IotaSw2.termHtml(k, lbl) — Safe dotted-underline trigger helper
 *   window.IotaSw2.bindGlossary(el, snapshot) — Delegated hover/tap binder
 *   window.IotaSw2.openGlossary(key, triggerEl, snapshot)
 *   window.IotaSw2.closeGlossary()
 *
 * UX Rules Enforced:
 *   - Plain English first (18-26 words/definition), strictly whole IOTA units.
 *   - Desktop (hover: hover && pointer: fine && vw > 640px):
 *       160ms intent delay -> clamped floating card (>=12px from edges) +
 *       150ms pointer grace bridge + keyboard Focus/Enter/Escape.
 *   - Mobile (touch / coarse pointer / vw <= 640px):
 *       Scroll-safe tap gate (|dx| < 8px && |dy| < 8px on pointerup) ->
 *       thumb-zone Bottom Sheet over light scrim (rgba(0,0,0,0.22)).
 *   - Strict chart-scrub mutual exclusion: ignores triggers inside SVG charts
 *     and auto-closes on `sw2:chart-scrub-start` or `hashchange`.
 * ============================================================================ */
(function () {
  'use strict';

  var Sw2 = (window.IotaSw2 = window.IotaSw2 || {});

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmtNum(n, dec) {
    if (typeof n !== 'number' || !isFinite(n)) return null;
    return n.toLocaleString('en-US', {
      minimumFractionDigits: dec || 0,
      maximumFractionDigits: dec || 0,
    });
  }

  /* ---- Canonical Plain-English Dictionary (32 Verified Terms, Strictly IOTA) ---- */
  var TERMS = {
    automated_orderbook_updates: {
      title: 'Automated Orderbook Updates',
      category: 'Paid High-Frequency Markets',
      alias: 'Protocol term: "cranks"',
      body: 'Background server transactions that keep live market prices and order books fresh on REAL Markets. They pay real IOTA fees even when no human trades.',
      route: '#real-markets',
      routeLabel: 'Inspect Paid Markets',
      metric: function (snap) {
        var b = snap && snap.sentio_historical && snap.sentio_historical.overview_bucket_breakdown && snap.sentio_historical.overview_bucket_breakdown['30d'];
        var hft = b && b.hft_fee_paying;
        if (hft && hft.gas_burned_iota) {
          return '30D paid HFT burn: ' + fmtNum(Math.round(hft.gas_burned_iota)) + ' IOTA';
        }
        return null;
      },
    },
    paid_transactions: {
      title: 'Paid Transactions',
      category: 'Network Activity',
      alias: 'IOTA term: Programmable Transaction Block',
      body: 'User, app, or market transactions that pay a small IOTA network fee, cleanly separated from free background sync messages exchanged between validators.',
    },
    hft_fee_paying: {
      title: 'Paid High-Frequency Markets',
      category: 'Economic Classification',
      alias: 'Neutral label: [ HFT · FEE-PAYING ]',
      body: 'Automated trading engines and live price feeds that pay real IOTA network fees. Shown separately from everyday humans so scale differences stay honest.',
      route: '#real-markets',
      routeLabel: 'Inspect Markets',
    },
    validator_heartbeat: {
      title: 'Validator Heartbeat (0 Fee)',
      category: 'Network Consensus',
      alias: 'System checkpoint sync',
      body: 'Free automatic sync messages exchanged by IOTA validators every second to agree on ledger order. Excluded from paid economic activity because they cost 0 IOTA.',
    },
    real_staking_yield: {
      title: 'Real Staking Yield (After Inflation)',
      category: 'Token Economics',
      alias: 'Inflation-adjusted staking return',
      body: 'Your true yearly gain in share of total IOTA supply after subtracting new token issuance from headline staking rewards.',
      route: '#monetary',
      routeLabel: 'Open Supply & Staking',
    },
    storage_fund: {
      title: 'Refundable Storage Deposit',
      category: 'IOTA Storage Fund',
      alias: 'IOTA Storage Fund',
      body: 'A small IOTA deposit locked while data lives on-chain and refunded when deleted. Real-world certificates drive most permanent storage growth, separate from burned fees.',
      route: '#monetary',
      routeLabel: 'Inspect Storage Fund',
    },
    shared_rails: {
      title: 'Shared IOTA Modules',
      category: 'Real-World Infrastructure',
      alias: 'IOTA Notarization & Identity modules',
      body: 'Built-in IOTA Foundation tools for digital proofs and identities shared by many companies, separated per organization using verified sponsor wallets.',
      route: '#realworld',
      routeLabel: 'Explore Real-World Apps',
    },
    gas_sponsorship: {
      title: 'Gasless Onboarding (Fee-Free for Users)',
      category: 'User Experience',
      alias: 'Sponsored transactions',
      body: 'The app pays the tiny ~0.001 IOTA fee in the background so everyday users and companies can interact with IOTA without ever buying tokens first.',
      metric: function (snap) {
        var mg = snap && snap.macro_guardrails && snap.macro_guardrails.gasless_unit_economics;
        if (mg && typeof mg.monthly_total_cost_usd === 'number') {
          return 'Enterprise 30D gas cost: $' + mg.monthly_total_cost_usd.toFixed(2) + '/mo';
        }
        return null;
      },
    },
    verified_tvl: {
      title: 'Verified On-Chain Value',
      category: 'Capital & Liquidity',
      alias: 'Direct chain balance vs. face value',
      body: 'Dollar value held inside IOTA DeFi vaults and liquid staking read directly from the chain using live market prices, including vaults missed by third-party trackers.',
      route: '#defi',
      routeLabel: 'Open DeFi Capital',
    },
    liquid_staking: {
      title: 'Liquid Staking',
      category: 'Staking & DeFi',
      alias: 'vIOTA · stIOTA · IDUNN · BALDUR',
      body: 'Receipt tokens that earn IOTA staking rewards automatically in the background while remaining freely usable for swaps or collateral inside DeFi apps.',
      route: '#defi',
      routeLabel: 'Inspect Liquid Staking',
    },
    orderbook_settlement: {
      title: 'Orderbook + On-Chain Settlement',
      category: 'Perpetual Futures',
      alias: 'Hybrid matching & IOTA settlement',
      body: 'Buy and sell orders match quickly off-chain, then settle final balances and fees onto IOTA Mainnet using dedicated automated settlement servers.',
      route: '#real-markets',
      routeLabel: 'Open REAL Markets',
    },
    usdt0_bridge: {
      title: 'Ethereum ↔ IOTA Bridge (USDT0)',
      category: 'Cross-Chain Capital',
      alias: 'LayerZero bridged USDT0',
      body: 'Direct cross-chain bridge moving USDT0 dollar stablecoins between Ethereum and IOTA Mainnet without routing funds through a centralized exchange.',
    },
    collateral_vault: {
      title: 'Collateral Vault',
      category: 'Virtue Money (vUSD)',
      alias: 'Collateralized Debt Position',
      body: 'A smart-contract vault where a user locks IOTA or liquid-staked tokens as security to borrow vUSD stablecoins while keeping exposure to IOTA.',
      route: '#defi/vusd-peg',
      routeLabel: 'Open vUSD Stress Test',
    },
    collateral_ratio: {
      title: 'Minimum Safety Ratio (110%)',
      category: 'Virtue Money Risk',
      alias: 'Collateral Ratio / Liquidation floor',
      body: 'The safety cushion between locked collateral value and borrowed vUSD. If IOTA drops so collateral falls below 110% of debt, the vault is liquidated.',
      route: '#defi/vusd-peg',
      routeLabel: 'Test Price Drops',
    },
    stability_pool: {
      title: 'Stability Pool (Earn Buffer)',
      category: 'Virtue Money Risk',
      alias: 'Virtue Earn Pool',
      body: 'A shared reserve of deposited vUSD that automatically absorbs liquidated vault debt during sharp IOTA price drops in exchange for discounted collateral.',
      route: '#defi/vusd-peg',
      routeLabel: 'Inspect Earn Buffer',
      metric: function (snap) {
        var ep = snap && snap.virtue_risk_live && snap.virtue_risk_live.earn_pool;
        if (ep && typeof ep.total_earn_vusd === 'number') {
          return 'Live Earn buffer: $' + fmtNum(Math.round(ep.total_earn_vusd));
        }
        return null;
      },
    },
    liquidation_wall: {
      title: 'Liquidation Price Wall',
      category: 'DeFi Risk Stress Test',
      alias: 'Cumulative debt-at-risk curve',
      body: 'Shows how much borrowed vUSD would automatically trigger liquidation at each IOTA price drop, compared directly against the live Earn buffer reserve.',
      route: '#defi/vusd-peg',
      routeLabel: 'Run Stress Test',
    },
    vusd_peg: {
      title: 'vUSD Market Price vs. $1 Target',
      category: 'Stablecoin Health',
      alias: 'vUSD peg status',
      body: 'vUSD is designed to track $1.00, but trades at a market discount after past stress events. Live dashboards always show actual trading value alongside face debt.',
      route: '#defi/vusd-peg',
      routeLabel: 'Inspect vUSD History',
    },
    exchange_netflow: {
      title: 'Exchange Flow (Inflow vs. Outflow)',
      category: 'Capital Flows',
      alias: 'Net exchange movement in IOTA',
      body: 'Tracks whether IOTA is leaving major exchanges into private wallets (negative netflow) or entering exchanges, excluding internal wallet shuffles.',
      route: '#exchanges',
      routeLabel: 'Open Exchange Flows',
    },
    epoch: {
      title: 'Network Epoch (24-Hour Cycle)',
      category: 'Network Rhythm',
      alias: 'Daily validator & reward cycle',
      body: 'One complete 24-hour cycle on IOTA Mainnet during which validator sets stay fixed and staking rewards are calculated and distributed in IOTA.',
    },
    decentralization_score: {
      title: 'Decentralization Score',
      category: 'Validator Security',
      alias: 'Minimum stalling validators',
      body: 'The smallest number of top validators out of 60 that would need to act together to halt block agreement. Higher numbers mean broader network resilience.',
    },
    voting_power_cap: {
      title: '10% Voting-Power Cap',
      category: 'Validator Economics',
      alias: 'Protocol stake concentration guardrail',
      body: 'IOTA caps any single validator at 10% of consensus voting power. Delegators staking above that cap earn noticeably lower staking yield per IOTA.',
      route: '#monetary',
      routeLabel: 'Check Validator Yields',
    },
    dwr: {
      title: 'Digital Warehouse Receipt',
      category: 'Salus Critical Minerals',
      alias: 'Trade document: DWR',
      body: 'An official on-chain certificate proving a verified physical mineral shipment passed warehouse weighing and inspection, anchored with a tamper-proof cryptographic hash.',
      route: '#project/salus-platform',
      routeLabel: 'Inspect Salus Shipments',
    },
    fhc: {
      title: 'Financing Certificate',
      category: 'Salus Trade Finance',
      alias: 'Trade document: FHC',
      body: 'An on-chain record confirming a trade-finance lender funded an inspected mineral shipment, while keeping private buyer prices and invoices confidential off-chain.',
      route: '#project/salus-platform',
      routeLabel: 'Inspect Salus Shipments',
    },
    sd_jwt: {
      title: 'Selective-Disclosure Credential',
      category: 'Privacy-Preserving Proofs',
      alias: 'Standard: SD-JWT',
      body: 'A digital credential format that lets an insurer or university prove a document is genuine on IOTA without ever exposing customer names or personal data on-chain.',
      route: '#project/turingcerts',
      routeLabel: 'Inspect TuringCerts',
    },
    did: {
      title: 'Decentralized Digital Identity',
      category: 'On-Chain Identity',
      alias: 'W3C Decentralized Identifier',
      body: 'A tamper-proof digital ID anchored on IOTA that lets companies or people cryptographically sign documents and prove authenticity without relying on a central login.',
    },
    linked_domains: {
      title: 'Two-Way Website Verification',
      category: 'Cryptographic Proof',
      alias: 'W3C LinkedDomains (.well-known)',
      body: 'A two-way proof where an on-chain identity points to a company website and that website hosts a matching signed file proving the organization controls the wallet.',
      route: '#project/turingcerts',
      routeLabel: 'Inspect Verified Companies',
    },
    open_interest: {
      title: 'Open Interest',
      category: 'Perpetual Futures',
      alias: 'Active open contracts',
      body: 'The total dollar value of currently open long and short futures positions on a market, measuring active trader commitment rather than rapid wash volume.',
      route: '#real-markets',
      routeLabel: 'Inspect Live Markets',
    },
    circadian_proof: {
      title: '24-Hour World-Clock Proof',
      category: 'Human Activity Verification',
      alias: 'Hourly UTC circadian rhythm',
      body: 'Real people sleep at night and wake in European and US hours, creating sharp daily waves—while automated trading servers stay completely flat across all 24 hours.',
    },
    self_signed: {
      title: 'Self-Signed Human Wallets',
      category: 'Human Wallet Taxonomy',
      alias: 'Core everyday humans',
      body: 'Individual wallets that pay their own small IOTA network fee for swaps, staking, or transfers—filtered cleanly from 1-TX certificate recipients and automated servers.',
    },
    timelock_unlock: {
      title: 'Timelock Vesting Claims',
      category: 'Native IOTA Activity',
      alias: 'Scheduled token unlocks',
      body: 'One-off transactions where holders claim scheduled unlocked IOTA tokens. Counted separately from everyday users so periodic unlock spikes do not distort daily adoption.',
    },
    credential_drop: {
      title: '1-TX Credential Recipients',
      category: 'Enterprise Issuance',
      alias: 'Passive certificate holder DIDs',
      body: 'Fresh wallets automatically created when an institution like an insurer or university issues a single digital certificate. They prove enterprise scale, not daily retail trading.',
    },
    dpp: {
      title: 'Digital Product Passport',
      category: 'Real-World Compliance',
      alias: 'EU Battery & Product Passport',
      body: 'A verifiable lifecycle record for physical goods such as EV batteries, vehicles, or industrial parts—proving origin, repairs, and recycling compliance on IOTA.',
      route: '#realworld',
      routeLabel: 'Explore Product Passports',
    },
    bonding_curve: {
      title: 'Bonding Curve Launchpad',
      category: 'TokenLabs FORGE',
      alias: 'Automated launch pricing curve',
      body: 'A smart-contract pricing curve that automatically raises a new token’s price in IOTA as people buy and lowers it when they sell—before any exchange pool exists.',
      route: '#project/tokenlabs',
      routeLabel: 'Open TokenLabs',
    },
    graduation: {
      title: 'Bonding-Curve Graduation',
      category: 'TokenLabs FORGE',
      alias: 'Automatic AMM pool creation',
      body: 'Once a launchpad token collects its full IOTA reserve target (such as 25,000 IOTA), its liquidity moves permanently into an open trading pool and the LP tokens are burned.',
      route: '#project/tokenlabs',
      routeLabel: 'Inspect Launchpad',
    },
    impermanent_loss: {
      title: 'Pool Price-Drift Risk (Impermanent Loss)',
      category: 'Liquidity Pools',
      alias: 'DeFi term: Impermanent Loss',
      body: 'When two pooled tokens move sharply apart in price, automated rebalancing leaves liquidity providers with slightly less dollar value than simply holding both tokens separately.',
      route: '#defi',
      routeLabel: 'Explore DeFi Pools',
    },
    net_unduplicated_tvl: {
      title: 'Net Unduplicated Protocol Value',
      category: 'Honest TVL Accounting',
      alias: 'Zero double-counting TVL',
      body: 'Counts each deposited IOTA or dollar token strictly once across staking, swaps, and farms—excluding receipt tokens like vIOTA that are re-staked inside farms.',
      route: '#defi',
      routeLabel: 'Inspect DeFi Capital',
    },
    en_18223_dpp: {
      title: 'EN 18223 Standard Battery Passport',
      category: 'EU Battery Regulation',
      alias: 'SHA-256 hash-matched EU passport',
      body: 'The European battery passport standard allowing public technical specs (like kWh capacity and mass) to be mathematically matched byte-for-byte against an on-chain IOTA hash.',
      route: '#realworld',
      routeLabel: 'Inspect Orobo Passports',
    },
    dst_signature: {
      title: 'Daylight Saving Time Clock Signature',
      category: 'Corridor Forensics (Tier 2)',
      alias: 'UTC clock-shift fingerprint',
      body: 'Comparing transaction hours before and after European clock changes reveals whether a trade server follows European summer/winter time or a fixed non-DST region like East Africa.',
      route: '#project/twin-immutable-proof',
      routeLabel: 'Inspect TWIN Forensics',
    },
    multi_tenant_node: {
      title: 'Multi-Tenant Trade Node',
      category: 'TWIN Privacy Architecture',
      alias: 'Shared operator wallet',
      body: 'A single trade server that signs encrypted hashes for multiple organizations and corridors using one wallet, intentionally hiding individual company identities from public view.',
      route: '#project/twin-immutable-proof',
      routeLabel: 'Inspect TWIN Node',
    },
    pro_rata_earn: {
      title: 'Pro-Rata Stability Pool Absorption',
      category: 'Virtue Money Risk',
      alias: 'Simultaneous proportional share',
      body: 'Every Earn depositor absorbs every vault liquidation simultaneously in proportion to their share of the pool—large whales and retail depositors take the exact same percentage hit.',
      route: '#defi/vusd-peg',
      routeLabel: 'Test vUSD Price Ladder',
    },
  };

  var ALIASES = {
    cranks: 'automated_orderbook_updates',
    crank: 'automated_orderbook_updates',
    ptb: 'paid_transactions',
    ptbs: 'paid_transactions',
    paid_hft: 'hft_fee_paying',
    hft: 'hft_fee_paying',
    consensus: 'validator_heartbeat',
    consensus_noise: 'validator_heartbeat',
    fisher_yield: 'real_staking_yield',
    real_yield: 'real_staking_yield',
    storage_deposit: 'storage_fund',
    shared_modules: 'shared_rails',
    gasless: 'gas_sponsorship',
    gasless_onboarding: 'gas_sponsorship',
    sponsored: 'gas_sponsorship',
    mtm_tvl: 'verified_tvl',
    tvl: 'verified_tvl',
    lst: 'liquid_staking',
    lsts: 'liquid_staking',
    clob: 'orderbook_settlement',
    sequencer: 'orderbook_settlement',
    layerzero_oft: 'usdt0_bridge',
    usdt0: 'usdt0_bridge',
    cdp: 'collateral_vault',
    mcr: 'collateral_ratio',
    cr: 'collateral_ratio',
    earn_pool: 'stability_pool',
    virtue_earn: 'stability_pool',
    price_wall: 'liquidation_wall',
    liquidation_cliff: 'liquidation_wall',
    vusd: 'vusd_peg',
    cex_netflow: 'exchange_netflow',
    nakamoto: 'decentralization_score',
    vp_cap: 'voting_power_cap',
    '10pct_cap': 'voting_power_cap',
    digital_warehouse_receipt: 'dwr',
    financing_certificate: 'fhc',
    selective_disclosure: 'sd_jwt',
    decentralized_id: 'did',
    well_known: 'linked_domains',
    oi: 'open_interest',
    world_clock: 'circadian_proof',
    core_humans: 'self_signed',
    timelock: 'timelock_unlock',
    '1tx_did': 'credential_drop',
    digital_product_passport: 'dpp',
    'bonding-curve': 'bonding_curve',
    forge_curve: 'bonding_curve',
    token_graduation: 'graduation',
    forge_graduation: 'graduation',
    'impermanent-loss': 'impermanent_loss',
    il: 'impermanent_loss',
    'net-unduplicated-tvl': 'net_unduplicated_tvl',
    unduplicated_tvl: 'net_unduplicated_tvl',
    'en-18223-dpp': 'en_18223_dpp',
    en18223: 'en_18223_dpp',
    'dst-signature': 'dst_signature',
    dst_step: 'dst_signature',
    'multi-tenant-node': 'multi_tenant_node',
    twin_tenant: 'multi_tenant_node',
    'pro-rata-earn': 'pro_rata_earn',
    pro_rata_stability_pool: 'pro_rata_earn',
  };

  function resolveTerm(rawKey) {
    if (!rawKey) return null;
    var norm = String(rawKey).trim().toLowerCase().replace(/[\s-]+/g, '_');
    var key = TERMS[norm] ? norm : ALIASES[norm];
    return key && TERMS[key] ? { key: key, entry: TERMS[key] } : null;
  }

  function isDesktopHoverMode() {
    return (
      window.innerWidth > 640 &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(hover: hover) and (pointer: fine)').matches
    );
  }

  /* ---- Singleton Surface DOM (Desktop Popover + Mobile Bottom Sheet) ---- */
  var state = {
    popover: null,
    scrim: null,
    sheet: null,
    activeTrigger: null,
    pinned: false,
    openedAt: 0,
    openTimer: null,
    closeTimer: null,
    snapshot: null,
    boundRoots: typeof WeakSet === 'function' ? new WeakSet() : null,
    globalListenersBound: false,
  };

  function ensureSurfaceDom() {
    if (!state.popover) {
      var pop = document.createElement('div');
      pop.id = 'sw2-glossary-popover';
      pop.className = 'sw2-gloss-popover';
      pop.setAttribute('role', 'dialog');
      pop.setAttribute('aria-live', 'polite');
      pop.addEventListener('pointerenter', function () {
        clearTimeout(state.closeTimer);
      });
      pop.addEventListener('pointerleave', function () {
        if (!state.pinned) scheduleClose(150);
      });
      document.body.appendChild(pop);
      state.popover = pop;
    }

    if (!state.scrim) {
      var scrim = document.createElement('div');
      scrim.id = 'sw2-glossary-scrim';
      scrim.className = 'sw2-gloss-scrim';
      scrim.setAttribute('role', 'presentation');

      var sheet = document.createElement('div');
      sheet.id = 'sw2-glossary-sheet';
      sheet.className = 'sw2-gloss-sheet';
      sheet.setAttribute('role', 'dialog');
      sheet.setAttribute('aria-modal', 'true');

      scrim.appendChild(sheet);
      var scrimDownOnBackdrop = false;
      scrim.addEventListener('pointerdown', function (ev) {
        scrimDownOnBackdrop = ev.target === scrim;
      });
      scrim.addEventListener('click', function (ev) {
        if (Date.now() - state.openedAt < 350) return;
        if (ev.target === scrim && scrimDownOnBackdrop) closeGlossary();
        scrimDownOnBackdrop = false;
      });

      document.body.appendChild(scrim);
      state.scrim = scrim;
      state.sheet = sheet;
    }
  }

  function renderCardContent(termObj, triggerEl, snapshot) {
    var entry = termObj.entry;
    var snap = snapshot || state.snapshot;
    var customMetric = triggerEl && triggerEl.getAttribute('data-metric');
    var liveMetric = customMetric || (typeof entry.metric === 'function' ? entry.metric(snap) : null);
    var route = (triggerEl && triggerEl.getAttribute('data-route')) || entry.route || '';
    var routeLabel = (triggerEl && triggerEl.getAttribute('data-route-label')) || entry.routeLabel || 'Explore →';

    var footParts = [];
    if (liveMetric) {
      footParts.push('<span class="sw2-mono" style="color:#52525b;">' + escHtml(liveMetric) + '</span>');
    } else if (entry.alias) {
      footParts.push('<span class="sw2-gloss-alias">' + escHtml(entry.alias) + '</span>');
    }
    if (route) {
      footParts.push(
        '<a class="sw2-gloss-action" href="' + escHtml(route) + '">' +
          escHtml(routeLabel.indexOf('→') >= 0 ? routeLabel : routeLabel + ' →') +
        '</a>'
      );
    }

    var aliasLine = liveMetric && entry.alias
      ? '<div class="sw2-gloss-alias" style="margin-top:6px;">' + escHtml(entry.alias) + '</div>'
      : '';

    return (
      '<div class="sw2-gloss-head">' +
        '<div>' +
          '<div class="sw2-gloss-kicker">' + escHtml('Plain-English Explainer · ' + entry.category) + '</div>' +
          '<div class="sw2-gloss-title">' + escHtml(entry.title) + '</div>' +
        '</div>' +
        '<button type="button" class="sw2-gloss-close" aria-label="Close explainer">×</button>' +
      '</div>' +
      '<p class="sw2-gloss-body">' + escHtml(entry.body) + '</p>' +
      aliasLine +
      (footParts.length ? '<div class="sw2-gloss-foot">' + footParts.join('') + '</div>' : '')
    );
  }

  function positionPopover(triggerEl) {
    if (!state.popover || !triggerEl) return;
    var pop = state.popover;
    var rect = triggerEl.getBoundingClientRect();
    var pad = 12;
    var vw = window.innerWidth;
    var vh = window.innerHeight;

    pop.style.left = '-9999px';
    pop.style.top = '-9999px';
    pop.classList.add('is-open');

    var pw = pop.offsetWidth || 320;
    var ph = pop.offsetHeight || 160;

    var left = rect.left + rect.width / 2 - pw / 2;
    left = Math.max(pad, Math.min(left, vw - pw - pad));

    var top = rect.bottom + 10;
    if (top + ph + pad > vh) {
      var above = rect.top - ph - 10;
      top = above >= pad ? above : Math.max(pad, vh - ph - pad);
    }

    pop.style.left = Math.round(left) + 'px';
    pop.style.top = Math.round(top) + 'px';
  }

  function scheduleClose(ms) {
    clearTimeout(state.closeTimer);
    state.closeTimer = setTimeout(function () {
      closeGlossary();
    }, ms);
  }

  function closeGlossary() {
    clearTimeout(state.openTimer);
    clearTimeout(state.closeTimer);
    if (state.activeTrigger) {
      state.activeTrigger.classList.remove('is-open');
      state.activeTrigger.setAttribute('aria-expanded', 'false');
    }
    state.activeTrigger = null;
    state.pinned = false;
    if (state.popover) state.popover.classList.remove('is-open');
    if (state.scrim) state.scrim.classList.remove('is-open');
  }

  function openGlossary(termKey, triggerEl, snapshot, options) {
    var resolved = resolveTerm(termKey);
    if (!resolved) return false;
    ensureSurfaceDom();
    clearTimeout(state.openTimer);
    clearTimeout(state.closeTimer);

    if (state.activeTrigger && state.activeTrigger !== triggerEl) {
      state.activeTrigger.classList.remove('is-open');
      state.activeTrigger.setAttribute('aria-expanded', 'false');
    }
    state.activeTrigger = triggerEl || null;
    state.pinned = Boolean(options && options.pinned);
    state.openedAt = Date.now();
    if (snapshot) state.snapshot = snapshot;

    if (triggerEl) {
      triggerEl.classList.add('is-open');
      triggerEl.setAttribute('aria-expanded', 'true');
    }

    var html = renderCardContent(resolved, triggerEl, snapshot);
    var forceMobile = Boolean(options && options.forceMobile);
    var useDesktop = !forceMobile && isDesktopHoverMode();

    if (useDesktop) {
      state.scrim.classList.remove('is-open');
      state.popover.innerHTML = html;
      state.popover.setAttribute('data-active-term', resolved.key);
      var closeBtn = state.popover.querySelector('.sw2-gloss-close');
      if (closeBtn) closeBtn.addEventListener('click', closeGlossary);
      var actLink = state.popover.querySelector('.sw2-gloss-action');
      if (actLink) actLink.addEventListener('click', closeGlossary);
      positionPopover(triggerEl);
    } else {
      state.popover.classList.remove('is-open');
      state.sheet.innerHTML = html;
      state.sheet.setAttribute('data-active-term', resolved.key);
      var closeSheetBtn = state.sheet.querySelector('.sw2-gloss-close');
      if (closeSheetBtn) closeSheetBtn.addEventListener('click', closeGlossary);
      var actSheetLink = state.sheet.querySelector('.sw2-gloss-action');
      if (actSheetLink) actSheetLink.addEventListener('click', closeGlossary);
      state.scrim.classList.add('is-open');
    }

    try {
      document.dispatchEvent(new CustomEvent('sw2:glossary-open', { detail: { term: resolved.key } }));
    } catch (_) {}
    return true;
  }

  function findTrigger(target) {
    if (!target || typeof target.closest !== 'function') return null;
    // Strict spatial exclusion: NEVER activate glossary triggers inside SVG charts
    if (target.closest('svg.chart-svg, svg.sw2-chart-svg')) return null;
    return target.closest('.sw2-term[data-term], .sw2-help-btn[data-term], .term-tip[data-term]');
  }

  function ensureGlobalListeners() {
    if (state.globalListenersBound) return;
    state.globalListenersBound = true;

    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') closeGlossary();
    });

    document.addEventListener('click', function (ev) {
      if (!state.activeTrigger) return;
      if (Date.now() - state.openedAt < 350) return;
      var t = ev.target;
      if (state.popover && state.popover.contains(t)) return;
      if (state.sheet && state.sheet.contains(t)) return;
      if (findTrigger(t) === state.activeTrigger) return;
      closeGlossary();
    });

    window.addEventListener('hashchange', closeGlossary);
    window.addEventListener('resize', function () {
      if (state.activeTrigger && state.popover && state.popover.classList.contains('is-open')) {
        if (isDesktopHoverMode()) positionPopover(state.activeTrigger);
        else closeGlossary();
      }
    });

    // Mutual exclusion with mobile chart touch scrubbing
    document.addEventListener('sw2:chart-scrub-start', closeGlossary);
  }

  function bindGlossary(rootEl, snapshot) {
    var root = rootEl || document;
    if (snapshot) state.snapshot = snapshot;
    ensureGlobalListeners();

    if (state.boundRoots && state.boundRoots.has(root)) return;
    if (state.boundRoots) state.boundRoots.add(root);

    var touchStart = null;

    // Desktop Hover (160ms intent delay + 150ms grace bridge)
    root.addEventListener('pointerover', function (ev) {
      if (ev.pointerType && ev.pointerType !== 'mouse') return;
      if (!isDesktopHoverMode()) return;
      var trigger = findTrigger(ev.target);
      if (!trigger) return;
      clearTimeout(state.closeTimer);
      clearTimeout(state.openTimer);
      if (state.activeTrigger === trigger && state.popover && state.popover.classList.contains('is-open')) {
        return;
      }
      state.openTimer = setTimeout(function () {
        openGlossary(trigger.getAttribute('data-term'), trigger, state.snapshot, { pinned: false });
      }, 160);
    });

    root.addEventListener('pointerout', function (ev) {
      if (ev.pointerType && ev.pointerType !== 'mouse') return;
      var trigger = findTrigger(ev.target);
      if (!trigger) return;
      if (ev.relatedTarget && trigger.contains(ev.relatedTarget)) return;
      clearTimeout(state.openTimer);
      if (!state.pinned && state.activeTrigger === trigger) {
        scheduleClose(150);
      }
    });

    // Mobile & Touch Scroll-Safe Tap Gate (|dx| < 8px && |dy| < 8px)
    root.addEventListener('pointerdown', function (ev) {
      var trigger = findTrigger(ev.target);
      if (!trigger) {
        touchStart = null;
        return;
      }
      touchStart = {
        x: ev.clientX,
        y: ev.clientY,
        trigger: trigger,
        pointerType: ev.pointerType || 'mouse',
      };
    });

    root.addEventListener('pointerup', function (ev) {
      if (!touchStart) return;
      var st = touchStart;
      touchStart = null;
      var trigger = findTrigger(ev.target);
      if (!trigger || trigger !== st.trigger) return;
      var dx = Math.abs(ev.clientX - st.x);
      var dy = Math.abs(ev.clientY - st.y);
      if (dx >= 8 || dy >= 8) return; // Aborted: user was scrolling!

      if (st.pointerType === 'touch' || !isDesktopHoverMode()) {
        ev.preventDefault();
        openGlossary(trigger.getAttribute('data-term'), trigger, state.snapshot, {
          pinned: true,
          forceMobile: true,
        });
      }
    });

    // Click (Desktop pin toggle + keyboard activation)
    root.addEventListener('click', function (ev) {
      var trigger = findTrigger(ev.target);
      if (!trigger) return;
      if (!isDesktopHoverMode()) {
        // Handled cleanly on touch pointerup; fallback for synthetic click tests
        if (ev.detail === 0 || !state.scrim || !state.scrim.classList.contains('is-open')) {
          openGlossary(trigger.getAttribute('data-term'), trigger, state.snapshot, {
            pinned: true,
            forceMobile: true,
          });
        }
        return;
      }
      ev.stopPropagation();
      if (state.activeTrigger === trigger && state.pinned) {
        closeGlossary();
      } else {
        openGlossary(trigger.getAttribute('data-term'), trigger, state.snapshot, { pinned: true });
      }
    });

    // Keyboard accessibility (Enter / Space)
    root.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Enter' && ev.key !== ' ') return;
      var trigger = findTrigger(ev.target);
      if (!trigger) return;
      ev.preventDefault();
      openGlossary(trigger.getAttribute('data-term'), trigger, state.snapshot, { pinned: true });
    });
  }

  function termHtml(termKey, label, extra) {
    var resolved = resolveTerm(termKey);
    var key = resolved ? resolved.key : String(termKey || '');
    var txt = label || (resolved ? resolved.entry.title : key);
    var extraAttr = extra ? ' ' + extra : '';
    return (
      '<button type="button" class="sw2-term" data-term="' +
      escHtml(key) +
      '" aria-expanded="false"' +
      extraAttr +
      '>' +
      escHtml(txt) +
      '</button>'
    );
  }

  Sw2.Glossary = {
    terms: TERMS,
    aliases: ALIASES,
    resolve: resolveTerm,
    count: Object.keys(TERMS).length,
  };
  Sw2.termHtml = termHtml;
  Sw2.bindGlossary = bindGlossary;
  Sw2.openGlossary = openGlossary;
  Sw2.closeGlossary = closeGlossary;
})();
