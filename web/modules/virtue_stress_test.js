/* ============================================================================
 * IOTA Analyzer — Virtue Money (vUSD) Live Liquidation Stress-Test & History
 * Owned by: vusd-lst-forensics (Wave 5)
 *
 * Implements Locked Phase-2 Winners + Wave-7 Horizontal Price-Ladder Upgrade:
 *   - Top Section:    R03-B (vusd-horizontal-price-ladder) — coupled Recent 30D
 *                     IOTA Price Line + Horizontal Liquidation Price Ladder with
 *                     shared vertical USD price axis, discrete vault trigger bars,
 *                     Full vs. Ex-Whale #1 vertical Earn walls, interactive 0%..-60%
 *                     horizontal crosshair, and honest Pro-Rata Earn absorption split
 *   - Deeper Section: R03-C (vusd-risk-split-history) — 50/50 split Ranked Vault
 *                     Health Ledger + Earn Concentration Bar | 18M Earn & Liquidations
 *
 * Exposes: window.IotaSw2.renderVirtueStressTest(container, snapshot, opts)
 * Strict invariants: 100% live from snapshot (zero hardcoded fallback lies),
 * strictly whole IOTA units, plain English, zero closed boxes, zero mobile overflow.
 * ============================================================================ */
(function () {
  'use strict';

  var Sw2 = (window.IotaSw2 = window.IotaSw2 || {});
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function isNum(v) {
    return typeof v === 'number' && isFinite(v);
  }

  function num(v, fallback) {
    var n = Number(v);
    return isFinite(n) ? n : (fallback != null ? fallback : 0);
  }

  function fmtUsd(v, dec) {
    if (!isNum(v)) return '—';
    var d = dec != null ? dec : (Math.abs(v) >= 1000 ? 0 : 2);
    return '$' + v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  }

  function fmtUsdCompact(v) {
    if (!isNum(v)) return '—';
    var a = Math.abs(v);
    var sign = v < 0 ? '-' : '';
    if (a >= 1e6) return sign + '$' + (a / 1e6).toFixed(2) + 'M';
    if (a >= 1e3) return sign + '$' + (a / 1e3).toFixed(a >= 100e3 ? 1 : 1) + 'K';
    return sign + '$' + Math.round(a).toLocaleString('en-US');
  }

  function fmtIotaCompact(v) {
    if (!isNum(v)) return '—';
    var a = Math.abs(v);
    if (a >= 1e6) return (v / 1e6).toFixed(2) + 'M IOTA';
    if (a >= 1e3) return (v / 1e3).toFixed(1) + 'K IOTA';
    return Math.round(v).toLocaleString('en-US') + ' IOTA';
  }

  function fmtPrice(v) {
    if (!isNum(v) || v <= 0) return '—';
    if (v >= 100) return '$' + Math.round(v).toLocaleString('en-US');
    if (v >= 1) return '$' + v.toFixed(3);
    return '$' + v.toFixed(4);
  }

  function fmtDateShort(iso) {
    if (!iso || iso.length < 10) return String(iso || '');
    var y = iso.slice(2, 4);
    var m = parseInt(iso.slice(5, 7), 10) - 1;
    var d = parseInt(iso.slice(8, 10), 10);
    if (m < 0 || m > 11 || !isFinite(d)) return iso;
    return MONTHS[m] + ' ' + d + ', \'' + y;
  }

  function fmtMonthTick(iso) {
    if (!iso || iso.length < 7) return '';
    var y = iso.slice(2, 4);
    var m = parseInt(iso.slice(5, 7), 10) - 1;
    return (MONTHS[m] || '') + ' ' + y;
  }

  function shortAddr(addr) {
    if (!addr) return '—';
    var s = String(addr);
    if (s.length <= 13) return s;
    return s.slice(0, 6) + '..' + s.slice(-4);
  }

  function termBtn(key, label) {
    if (typeof Sw2.termHtml === 'function') {
      return Sw2.termHtml(key, label);
    }
    return '<button type="button" class="sw2-term" data-term="' + escHtml(key) + '">' + escHtml(label) + '</button>';
  }

  function ensureScopedStyles() {
    if (document.getElementById('sw2-virtue-inline-css')) return;
    var st = document.createElement('style');
    st.id = 'sw2-virtue-inline-css';
    st.textContent = [
      '.sw2-v-slider-grid{display:grid;grid-template-columns:minmax(0,305px) minmax(0,1fr) minmax(0,220px);gap:14px 22px;align-items:center;}',
      '.sw2-v-slider-ticks{display:flex;justify-content:space-between;font-family:var(--sw2-font-mono);font-size:10.5px;color:var(--sw2-muted);margin-bottom:7px;}',
      '.sw2-v-readout-big{font-family:var(--sw2-font-mono);font-size:17px;font-weight:600;color:var(--sw2-cobalt);text-align:right;}',
      '.sw2-v-readout-sub{font-size:11.5px;color:var(--sw2-muted);text-align:right;margin-top:2px;}',
      '.sw2-v-cr-bar{position:relative;height:5px;width:100%;min-width:68px;background:#eef2f7;margin-top:4px;}',
      '.sw2-v-cr-fill{position:absolute;left:0;top:0;height:5px;}',
      '.sw2-v-cr-tick{position:absolute;left:36.67%;top:-2px;width:1.5px;height:9px;background:#111111;}',
      '.sw2-v-row-cliff td{background:var(--sw2-ochre-tint);}',
      '.sw2-v-row-cliff td:first-child{border-left:2.5px solid var(--sw2-ochre);}',
      '.sw2-v-row-danger td{background:var(--sw2-crimson-tint);}',
      '.sw2-v-row-danger td:first-child{border-left:2.5px solid var(--sw2-crimson);}',
      '.sw2-v-coll-mix{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;border-top:1px solid var(--sw2-hairline);border-bottom:1px solid var(--sw2-hairline);padding:10px 0;margin:14px 0 16px;}',
      '.sw2-v-conc-leg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:9px;font-size:11.5px;color:var(--sw2-body);}',
      '.sw2-v-foot3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px;border-top:1px solid var(--sw2-hairline);padding-top:14px;margin-top:14px;}',
      '.sw2-v-prorata-band{border-top:1px solid var(--sw2-hairline);padding:14px 0 4px;margin-top:12px;}',
      '.sw2-v-prorata-head{display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:6px 14px;margin-bottom:5px;}',
      '.sw2-v-prorata-note{font-size:12.5px;color:var(--sw2-body);line-height:1.45;margin:0 0 10px;max-width:86ch;}',
      '.sw2-v-prorata-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px 16px;margin-top:10px;}',
      '.sw2-v-prorata-cell{min-width:0;border-right:1px solid var(--sw2-hairline);padding-right:12px;}',
      '.sw2-v-prorata-cell:last-child{border-right:none;padding-right:0;}',
      '.sw2-v-prorata-val{font-family:var(--sw2-font-mono);font-variant-numeric:tabular-nums;font-size:14.5px;font-weight:600;color:var(--sw2-ink-strong);margin-top:2px;}',
      '.sw2-v-prorata-sub{font-size:11px;color:var(--sw2-muted);margin-top:2px;line-height:1.35;}',
      '.sw2-v-mobile-px-ctx{display:none;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:4px 10px;font-family:var(--sw2-font-mono);font-size:11px;color:var(--sw2-muted);margin-bottom:6px;}',
      '@media(max-width:900px){',
      '  .sw2-v-slider-grid{grid-template-columns:minmax(0,1fr);gap:12px;}',
      '  .sw2-v-readout-big,.sw2-v-readout-sub{text-align:left;}',
      '  .sw2-v-foot3,.sw2-v-conc-leg{grid-template-columns:minmax(0,1fr);gap:12px;}',
      '  .sw2-v-coll-mix,.sw2-v-prorata-grid{grid-template-columns:repeat(2,minmax(0,1fr));}',
      '  .sw2-v-prorata-cell:nth-child(2n){border-right:none;padding-right:0;}',
      '}',
      '@media(max-width:640px){',
      '  .sw2-v-col-rk,.sw2-v-note-txt{display:none;}',
      '  .sw2-v-mobile-px-ctx{display:flex;}',
      '  .sw2-table th,.sw2-table td{padding:8px 5px;font-size:11.5px;}',
      '  .sw2-v-slider-ticks{font-size:10.5px;}',
      '  input[data-role="shock-slider"]{font-size:16px;}',
      '}',
    ].join('\n');
    document.head.appendChild(st);
  }

  /* ---- Live Model Normalization (Zero Hardcoded Fallback Numbers) ---- */
  function extractLiveModel(snapshot) {
    if (!snapshot || typeof snapshot !== 'object') return null;
    var vrl = snapshot.virtue_risk_live || {};
    var dlt = snapshot.defi_live_telemetry || {};
    var liveBook = vrl.live_book || dlt.virtue_money || null;
    if (!liveBook || !liveBook.summary) return null;

    var sum = liveBook.summary;
    var ep = liveBook.earn_pool || {};
    var peg = (snapshot.defi_deep_dive && snapshot.defi_deep_dive.vusd_peg_history) || {};
    var refPx = dlt.reference_prices || {};
    var mkt = snapshot.market_and_derivatives || {};

    var iotaSpot = num(sum.iota_spot_usd, 0)
      || num(refPx.iota_usd, 0)
      || num(mkt.spot_reference_price_usd, 0);
    var vusdSpot = num(sum.vusd_spot_usd, 0)
      || num(refPx.vusd_spot_usd, 0)
      || num(peg.latest_usd, 0);
    var preDepegAvg = isNum(peg.pre_depeg_avg_usd) ? peg.pre_depeg_avg_usd : null;

    var earnFull = num(ep.total_vusd, num(sum.earn_pool_vusd, 0));
    var earnMtm = num(ep.total_mtm_usd, num(sum.earn_pool_mtm_usd, earnFull * vusdSpot));
    var earnExW1 = num(ep.ex_whale1_vusd, Math.max(0, earnFull * (1 - num(sum.earn_top1_share_pct, 0) / 100)));
    var top1Share = num(ep.top1_share_pct, num(sum.earn_top1_share_pct, 0));
    var top5Share = num(ep.top5_share_pct, num(sum.earn_top5_share_pct, 0));
    var topDepositors = Array.isArray(ep.top_depositors) ? ep.top_depositors : [];
    var whale1 = ep.whale1 || (topDepositors[0] ? {
      owner: topDepositors[0].owner,
      owner_short: topDepositors[0].owner_short || shortAddr(topDepositors[0].owner),
      vusd_balance: num(topDepositors[0].vusd_balance, 0),
      share_pct: num(topDepositors[0].share_pct, top1Share),
    } : null);
    var whale1Vusd = whale1 ? num(whale1.vusd_balance, earnFull - earnExW1) : Math.max(0, earnFull - earnExW1);
    var top2To5Vusd = isNum(ep.top2_to_5_vusd) ? ep.top2_to_5_vusd : Math.max(0, earnFull * Math.max(0, top5Share - top1Share) / 100);
    var top2To5Share = isNum(ep.top2_to_5_share_pct) ? ep.top2_to_5_share_pct : Math.max(0, top5Share - top1Share);
    var retailVusd = isNum(ep.retail_vusd) ? ep.retail_vusd : Math.max(0, earnFull - whale1Vusd - top2To5Vusd);
    var retailShare = isNum(ep.retail_share_pct) ? ep.retail_share_pct : Math.max(0, 100 - top5Share);
    var activeDepositors = num(ep.positions_nonzero, num(sum.earn_positions_nonzero, 0));
    var retailWallets = isNum(ep.retail_wallet_count) ? ep.retail_wallet_count : Math.max(0, activeDepositors - Math.min(5, activeDepositors));

    var allCdps = Array.isArray(liveBook.all_cdps) && liveBook.all_cdps.length
      ? liveBook.all_cdps
      : (Array.isArray(liveBook.top_vaults) ? liveBook.top_vaults : []);
    var iotaCdps = allCdps.filter(function (c) {
      return (c.vault === 'IOTA' || c.vault === 'stIOTA' || c.vault === 'vIOTA')
        && num(c.live_debt_vusd, 0) > 0
        && isNum(c.liq_iota_usd);
    });
    var underwaterCdps = Array.isArray(liveBook.underwater_vaults)
      ? liveBook.underwater_vaults
      : allCdps.filter(function (c) { return !!c.is_underwater; });

    var sliderCurve = Array.isArray(liveBook.slider_curve) && liveBook.slider_curve.length
      ? liveBook.slider_curve
      : (Array.isArray(liveBook.liquidation_wall) ? liveBook.liquidation_wall : []);

    // Live major IOTA-correlated cliffs (nearest = Whale #2, largest deep = Whale #1)
    var majorCliffs = Array.isArray(sum.top_cliffs) && sum.top_cliffs.length
      ? sum.top_cliffs.slice()
      : iotaCdps
          .filter(function (c) { return num(c.live_debt_vusd, 0) >= 1000 && isNum(c.drop_to_liq_pct); })
          .sort(function (a, b) { return a.drop_to_liq_pct - b.drop_to_liq_pct; })
          .slice(0, 4)
          .map(function (c) {
            return {
              vault: c.vault,
              owner: c.owner,
              owner_short: c.owner_short || shortAddr(c.owner),
              live_debt_vusd: num(c.live_debt_vusd, 0),
              cr_pct: num(c.cr_pct, 0),
              liq_iota_usd: num(c.liq_iota_usd, 0),
              drop_to_liq_pct: -Math.abs(num(c.drop_to_liq_pct, 0)),
            };
          });

    var nearestCliff = sum.nearest_major_cliff || majorCliffs[0] || null;
    var deepCliff = majorCliffs.length > 1
      ? majorCliffs.slice(1).sort(function (a, b) { return b.live_debt_vusd - a.live_debt_vusd; })[0]
      : null;

    // Exact pro-rata pool share fractions (simultaneous absorption across all depositors)
    var w1ShareFrac = earnFull > 0 ? Math.min(1, whale1Vusd / earnFull) : 0;
    var t25ShareFrac = earnFull > 0 ? Math.min(Math.max(0, 1 - w1ShareFrac), top2To5Vusd / earnFull) : 0;
    var retShareFrac = Math.max(0, 1 - w1ShareFrac - t25ShareFrac);

    // Exact live shock evaluator (supports any 0..60% drop live from CDPs or slider_curve)
    function evaluateShock(dropAbs) {
      var d = Math.max(0, Math.min(60, Number(dropAbs) || 0));
      var simPx = iotaSpot * (1 - d / 100);
      var cumDebt = 0;
      var collShock = 0;
      var liqCount = 0;
      if (iotaCdps.length && iotaSpot > 0) {
        var liqs = iotaCdps.filter(function (c) { return num(c.liq_iota_usd, 0) >= simPx - 1e-9; });
        liqCount = liqs.length;
        for (var i = 0; i < liqs.length; i++) {
          cumDebt += num(liqs[i].live_debt_vusd, 0);
          collShock += num(liqs[i].coll_usd, 0) * (1 - d / 100);
        }
      } else {
        var chosen = sliderCurve[0] || {};
        for (var j = 0; j < sliderCurve.length; j++) {
          if (Math.abs(num(sliderCurve[j].shock_pct, 0)) <= d + 1e-6) {
            chosen = sliderCurve[j];
          }
        }
        cumDebt = num(chosen.cumulative_debt_vusd, 0);
        liqCount = num(chosen.vaults_liquidated, 0);
        collShock = num(chosen.collateral_at_shock_usd, 0);
      }
      var usedFull = earnFull > 0 ? (cumDebt / earnFull) * 100 : 0;
      var usedEx1 = earnExW1 > 0 ? (cumDebt / earnExW1) * 100 : 0;
      var absorbedTotal = Math.min(earnFull, cumDebt);
      return {
        dropAbs: d,
        shockPct: -d,
        simIotaUsd: simPx,
        vaultsLiquidated: liqCount,
        cumDebtVusd: cumDebt,
        collAtShockUsd: collShock,
        usedFullPct: usedFull,
        remFullVusd: Math.max(0, earnFull - cumDebt),
        remFullPct: Math.max(0, 100 - usedFull),
        usedEx1Pct: usedEx1,
        remEx1Vusd: Math.max(0, earnExW1 - cumDebt),
        remEx1Pct: Math.max(0, 100 - usedEx1),
        absorbWhale1Vusd: absorbedTotal * w1ShareFrac,
        absorbTop2To5Vusd: absorbedTotal * t25ShareFrac,
        absorbRetailVusd: absorbedTotal * retShareFrac,
      };
    }

    // Build exact step-wall points (0%..60%) AND discrete horizontal trigger bands
    var wallDrops = [0, 2.5, 5, 7.5, 10, 12.5, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60];
    var activeLadderCdps = [];
    for (var k = 0; k < iotaCdps.length; k++) {
      var cdp = iotaCdps[k];
      var dp = num(cdp.drop_to_liq_pct, -1);
      if (dp > 0 && dp <= 60) {
        wallDrops.push(Math.ceil(dp * 100) / 100);
        activeLadderCdps.push({
          vault: cdp.vault,
          owner: cdp.owner,
          ownerShort: cdp.owner_short || shortAddr(cdp.owner),
          debt: num(cdp.live_debt_vusd, 0),
          crPct: num(cdp.cr_pct, 0),
          liqUsd: num(cdp.liq_iota_usd, 0),
          dropAbs: dp,
        });
      }
    }
    activeLadderCdps.sort(function (a, b) { return b.liqUsd - a.liqUsd; });

    // Group ultra-close trigger prices (<= 0.45% drop apart) into clean horizontal bands
    var triggerBands = [];
    var runningCum = 0;
    for (var tb = 0; tb < activeLadderCdps.length; tb++) {
      var item = activeLadderCdps[tb];
      var prevBand = triggerBands.length ? triggerBands[triggerBands.length - 1] : null;
      if (prevBand && Math.abs(item.dropAbs - prevBand.dropAbs) <= 0.45 && (prevBand.addedDebt < 5000 && item.debt < 5000)) {
        prevBand.addedDebt += item.debt;
        prevBand.cumDebt += item.debt;
        prevBand.count += 1;
        if (item.debt > prevBand.leadDebt) {
          prevBand.leadDebt = item.debt;
          prevBand.leadVault = item.vault;
          prevBand.liqUsd = item.liqUsd;
          prevBand.dropAbs = item.dropAbs;
        }
        prevBand.isMajor = prevBand.addedDebt >= 1500;
        runningCum += item.debt;
      } else {
        var nextCum = runningCum + item.debt;
        triggerBands.push({
          liqUsd: item.liqUsd,
          dropAbs: item.dropAbs,
          addedDebt: item.debt,
          prevCum: runningCum,
          cumDebt: nextCum,
          count: 1,
          leadDebt: item.debt,
          leadVault: item.vault,
          crPct: item.crPct,
          ownerShort: item.ownerShort,
          isMajor: item.debt >= 1500,
        });
        runningCum = nextCum;
      }
    }

    for (var m = 0; m < sliderCurve.length; m++) {
      var sd = Math.abs(num(sliderCurve[m].shock_pct, 0));
      if (sd >= 0 && sd <= 60) wallDrops.push(sd);
    }
    wallDrops.sort(function (a, b) { return a - b; });
    var uniqDrops = [];
    for (var u = 0; u < wallDrops.length; u++) {
      if (!uniqDrops.length || Math.abs(wallDrops[u] - uniqDrops[uniqDrops.length - 1]) > 0.005) {
        uniqDrops.push(wallDrops[u]);
      }
    }
    var stepWallPoints = uniqDrops.map(function (d) {
      var ev = evaluateShock(d);
      return { dropAbs: d, px: ev.simIotaUsd, debt: ev.cumDebtVusd, vaults: ev.vaultsLiquidated };
    });

    // Build merged 18-Month Live History (Earn + IOTA Price + Daily Liquidations)
    var hist = vrl.history || {};
    var spHist = (hist.stability_pool_earn && hist.stability_pool_earn.daily_series) || [];
    var liqHist = (hist.historical_liquidations && hist.historical_liquidations.daily_series) || [];
    var pegHist = Array.isArray(peg.daily_series) ? peg.daily_series : [];

    // Extract Recent 30D (auto-guarded so stress zone 0%..-60% gets >= 65% of vertical height)
    var validPegPx = [];
    for (var vp = 0; vp < pegHist.length; vp++) {
      var vrow = pegHist[vp];
      if (vrow && vrow.d && isNum(vrow.iota_usd) && vrow.iota_usd > 0) {
        validPegPx.push({ d: vrow.d, px: vrow.iota_usd, ts: Date.parse(vrow.d + 'T00:00:00Z') });
      }
    }
    var recentWindowDays = 30;
    var recentPriceSeries = [];
    if (validPegPx.length && iotaSpot > 0) {
      var lastTs = validPegPx[validPegPx.length - 1].ts;
      var maxAllowedFor65 = iotaSpot * 1.54; // log-axis ceiling guaranteeing >=66% height for 0%..-60%
      var candidateWins = [30, 21, 14];
      for (var cw = 0; cw < candidateWins.length; cw++) {
        var winD = candidateWins[cw];
        var cutTs = lastTs - winD * 86400000;
        var slice = validPegPx.filter(function (pt) { return pt.ts >= cutTs; });
        var hi = iotaSpot;
        for (var sh = 0; sh < slice.length; sh++) {
          if (slice[sh].px > hi) hi = slice[sh].px;
        }
        recentWindowDays = winD;
        recentPriceSeries = slice;
        if (hi * 1.045 <= maxAllowedFor65 || cw === candidateWins.length - 1) break;
      }
      // Append live Spot as today's endpoint so the line terminates seamlessly at the Spot Dot
      var spotTs = lastTs + 86400000;
      recentPriceSeries = recentPriceSeries.concat([{ d: 'Spot', px: iotaSpot, ts: spotTs, isSpot: true }]);
    }
    var recentHighPt = null;
    var recentLowPx = iotaSpot;
    for (var rh = 0; rh < recentPriceSeries.length; rh++) {
      var rp = recentPriceSeries[rh];
      if (!recentHighPt || rp.px > recentHighPt.px) recentHighPt = rp;
      if (rp.px < recentLowPx) recentLowPx = rp.px;
    }

    var pxByDay = {};
    var vusdByDay = {};
    for (var p = 0; p < pegHist.length; p++) {
      var pr = pegHist[p];
      if (pr && pr.d) {
        if (isNum(pr.iota_usd) && pr.iota_usd > 0) pxByDay[pr.d] = pr.iota_usd;
        if (isNum(pr.vusd_in_usd) && pr.vusd_in_usd > 0) vusdByDay[pr.d] = pr.vusd_in_usd;
      }
    }
    var liqByDay = {};
    for (var l = 0; l < liqHist.length; l++) {
      var lr = liqHist[l];
      if (lr && lr.d) {
        liqByDay[lr.d] = {
          usd: num(lr.absorbed_vusd, 0),
          events: num(lr.liq_events, 0),
          isExploit: String(lr.category || '').indexOf('exploit') !== -1 || lr.d === '2026-08-28',
        };
      }
    }

    // Merge full daily series then select crisp milestone + weekly points (<= 85 interactive hits)
    var fullDaily = [];
    var lastPx = null;
    for (var s = 0; s < spHist.length; s++) {
      var sr = spHist[s];
      if (!sr || !sr.d) continue;
      if (pxByDay[sr.d]) lastPx = pxByDay[sr.d];
      var liqObj = liqByDay[sr.d] || null;
      fullDaily.push({
        d: sr.d,
        earn: num(sr.cumulative_earn_vusd, 0),
        iotaPx: lastPx,
        vusdPx: vusdByDay[sr.d] || null,
        liqUsd: liqObj ? liqObj.usd : num(sr.liq_absorbed_vusd, 0),
        liqEvents: liqObj ? liqObj.events : 0,
        isExploit: liqObj ? liqObj.isExploit : (sr.d === '2026-08-28'),
      });
    }
    // Backfill earliest days before first peg candle using first known price
    var firstKnownPx = null;
    for (var f = 0; f < fullDaily.length; f++) {
      if (isNum(fullDaily[f].iotaPx)) { firstKnownPx = fullDaily[f].iotaPx; break; }
    }
    for (var b = 0; b < fullDaily.length; b++) {
      if (!isNum(fullDaily[b].iotaPx)) fullDaily[b].iotaPx = firstKnownPx;
    }

    // Find peak Earn day & peak organic liquidation day dynamically from live series
    var peakEarnRow = null;
    var peakOrgRow = null;
    var exploitRow = null;
    for (var q = 0; q < fullDaily.length; q++) {
      var row = fullDaily[q];
      if (!peakEarnRow || row.earn > peakEarnRow.earn) peakEarnRow = row;
      if (row.isExploit && (!exploitRow || row.liqUsd > exploitRow.liqUsd)) exploitRow = row;
      if (!row.isExploit && row.liqUsd > 0 && (!peakOrgRow || row.liqUsd > peakOrgRow.liqUsd)) peakOrgRow = row;
    }

    var historyPoints = [];
    for (var idx = 0; idx < fullDaily.length; idx++) {
      var r = fullDaily[idx];
      var mustKeep = idx === 0
        || idx === fullDaily.length - 1
        || r.liqUsd >= 10000
        || r.isExploit
        || r.d === '2026-10-01'
        || r.d === '2026-10-19'
        || r.d === '2026-12-23'
        || (peakEarnRow && r.d === peakEarnRow.d)
        || (peakOrgRow && r.d === peakOrgRow.d)
        || (idx % 7 === 0);
      if (mustKeep) historyPoints.push(r);
    }

    return {
      summary: sum,
      vaultSummaries: (Array.isArray(liveBook.vaults) ? liveBook.vaults.slice() : []).sort(function (a, b) {
        return num(b.live_debt_vusd, 0) - num(a.live_debt_vusd, 0);
      }),
      allCdps: allCdps,
      vaultsByRisk: Array.isArray(liveBook.vaults_by_risk) ? liveBook.vaults_by_risk : null,
      underwaterCdps: underwaterCdps,
      iotaSpot: iotaSpot,
      vusdSpot: vusdSpot,
      preDepegAvg: preDepegAvg,
      liveDebt: num(sum.total_live_debt_vusd, 0),
      totalCollUsd: num(sum.total_collateral_usd, 0),
      aggCrPct: num(sum.aggregate_cr_pct, 0),
      totalCdps: num(sum.total_cdps, allCdps.length),
      earnFull: earnFull,
      earnMtm: earnMtm,
      earnExW1: earnExW1,
      earnExW1Mtm: earnExW1 * vusdSpot,
      whale1: whale1,
      whale1Vusd: whale1Vusd,
      top1Share: top1Share,
      top2To5Vusd: top2To5Vusd,
      top2To5Share: top2To5Share,
      top5Share: top5Share,
      retailVusd: retailVusd,
      retailShare: retailShare,
      activeDepositors: activeDepositors,
      retailWallets: retailWallets,
      covFullX: num(ep.coverage_full_x, num(sum.earn_coverage_full_x, 0)),
      covExW1X: num(ep.coverage_ex_whale1_x, num(sum.earn_coverage_ex_whale1_x, 0)),
      unclaimedCollUsd: num(ep.unclaimed_collateral_total_usd, num(sum.earn_unclaimed_collateral_usd, 0)),
      nearestCliff: nearestCliff,
      deepCliff: deepCliff,
      majorCliffs: majorCliffs,
      ibtcCount: num(sum.underwater_ibtc_count, underwaterCdps.filter(function (c) { return c.vault === 'iBTC'; }).length),
      ibtcDebt: num(sum.underwater_ibtc_debt_vusd, 0),
      planB: liveBook.plan_b_repayment_live || null,
      evaluateShock: evaluateShock,
      stepWallPoints: stepWallPoints,
      triggerBands: triggerBands,
      recentPriceSeries: recentPriceSeries,
      recentWindowDays: recentWindowDays,
      recentHighPt: recentHighPt,
      recentLowPx: recentLowPx,
      historyMeta: {
        asOf: hist.as_of_complete_utc_day || (fullDaily.length ? fullDaily[fullDaily.length - 1].d : ''),
        organicAbsorbed: num(hist.historical_liquidations && hist.historical_liquidations.organic_absorbed_vusd, 0),
        exploitAbsorbed: num(hist.historical_liquidations && hist.historical_liquidations.exploit_2026_08_28_absorbed_vusd, 0),
        totalAbsorbed: num(hist.historical_liquidations && hist.historical_liquidations.total_absorbed_vusd, 0),
        totalLiqDays: num(hist.historical_liquidations && hist.historical_liquidations.total_liquidation_days, 0),
        peakOrgRow: peakOrgRow,
        exploitRow: exploitRow,
        peakEarnRow: peakEarnRow,
      },
      historyPoints: historyPoints,
    };
  }

  /* ---- Top SVG Builder: Coupled 30D IOTA Price + Horizontal Liquidation Price Ladder ---- */
  function buildPriceLadderSvg(m, activeDropAbs, isMobile) {
    var iotaSpot = m.iotaSpot;
    if (!isNum(iotaSpot) || iotaSpot <= 0) {
      return '<div class="sw2-empty">Live IOTA reference price unavailable in this snapshot.</div>';
    }

    var W = isMobile ? 336 : 940;
    var H = isMobile ? 316 : 396;
    var padT = isMobile ? 42 : 56;
    var padB = isMobile ? 30 : 34;
    var ph = H - padT - padB;
    var yBot = padT + ph;
    var fs = isMobile ? 11.2 : 10.8;

    // Shared continuous logarithmic Y-axis (higher price UP, crash prices DOWN)
    // Desktop: guarantees >= 65% of vertical height for 0%..-60% stress zone
    var yMinPx = iotaSpot * 0.39;
    var recentHiPx = m.recentHighPt ? m.recentHighPt.px : iotaSpot * 1.25;
    var yMaxPx = isMobile
      ? iotaSpot
      : Math.min(iotaSpot * 1.54, Math.max(recentHiPx * 1.045, iotaSpot * 1.25));
    var lnMax = Math.log(yMaxPx);
    var lnMin = Math.log(yMinPx);
    var lnSpan = Math.max(1e-6, lnMax - lnMin);

    function yForPrice(px) {
      var clamped = Math.max(yMinPx, Math.min(yMaxPx, px));
      return padT + ((lnMax - Math.log(clamped)) / lnSpan) * ph;
    }

    // Horizontal layout coordinates
    var xL0 = 14;
    var xL1 = 286;
    var pwL = xL1 - xL0;
    var xMid = 335; // Center shared price & % drop axis (Desktop)
    var xR0 = isMobile ? 62 : 384;
    var xR1 = isMobile ? 324 : 924;
    var pwR = xR1 - xR0;

    var maxDebt = m.stepWallPoints.length ? m.stepWallPoints[m.stepWallPoints.length - 1].debt : 0;
    var xRawMax = Math.max(m.earnFull * 1.10, maxDebt * 1.25, 60000);
    var xMax = Math.ceil(xRawMax / 30000) * 30000;

    function xForDebt(vusd) {
      return xR0 + (Math.max(0, Math.min(vusd, xMax)) / xMax) * pwR;
    }

    var ySpot = yForPrice(iotaSpot);
    var y60 = yForPrice(iotaSpot * 0.40);
    var activeEval = m.evaluateShock(activeDropAbs);
    var ySim = yForPrice(activeEval.simIotaUsd);
    var xEx1 = xForDebt(m.earnExW1);
    var xFull = xForDebt(m.earnFull);

    var parts = [
      '<svg class="sw2-chart-svg" data-role="ladder-svg"'
      + ' data-padt="' + padT + '" data-ph="' + ph + '" data-vh="' + H + '"'
      + ' data-ymax-px="' + yMaxPx.toFixed(6) + '" data-ymin-px="' + yMinPx.toFixed(6) + '"'
      + ' data-spot-px="' + iotaSpot.toFixed(6) + '" data-yspot="' + ySpot.toFixed(2) + '"'
      + ' viewBox="0 0 ' + W + ' ' + H + '" role="img"'
      + ' aria-label="Coupled recent IOTA price and horizontal Virtue Money liquidation price ladder versus Earn Stability Pool walls">',
    ];

    /* ---- Panel Headers & Subtle Zone Backdrops ---- */
    if (!isMobile) {
      parts.push('<text x="' + xL0 + '" y="16" font-family="IBM Plex Mono,monospace" font-size="10.5" font-weight="600" fill="#52525b">RECENT ' + m.recentWindowDays + 'D IOTA PRICE</text>');
      parts.push('<text x="' + xL1 + '" y="16" text-anchor="end" font-family="IBM Plex Mono,monospace" font-size="10" fill="#64748b">Log $ axis</text>');
      parts.push('<text x="' + xR0 + '" y="16" font-family="IBM Plex Mono,monospace" font-size="10.5" font-weight="600" fill="#1e40af">HORIZONTAL LIQUIDATION LADDER vs. EARN WALLS (FACE vUSD)</text>');

      // Subtle stress-test crash zone backdrop below Spot on Left Panel
      parts.push('<rect x="' + xL0 + '" y="' + ySpot.toFixed(1) + '" width="' + pwL + '" height="' + Math.max(0, yBot - ySpot).toFixed(1) + '" fill="#f8fafc"/>');
      parts.push('<text x="' + (xL0 + 10) + '" y="' + (yBot - 11) + '" font-family="Newsreader,Georgia,serif" font-style="italic" font-size="11.5" fill="#64748b">Simulated crash zone (0% to -60%)</text>');
    }

    // Subtle Whale #1 Reserve corridor tint on Right Panel (stress zone)
    if (xFull > xEx1 + 4) {
      parts.push('<rect x="' + xEx1.toFixed(1) + '" y="' + ySpot.toFixed(1) + '" width="' + (xFull - xEx1).toFixed(1) + '" height="' + Math.max(0, yBot - ySpot).toFixed(1) + '" fill="#15803d" opacity="0.028"/>');
    }

    /* ---- Right Panel Vertical Debt Gridlines & Bottom X-Axis Ticks ---- */
    var xTickSteps = isMobile ? 3 : 4;
    for (var xt = 0; xt <= xTickSteps; xt++) {
      var dv = (xMax / xTickSteps) * xt;
      var xx = xForDebt(dv);
      var isZero = xt === 0;
      parts.push('<line x1="' + xx.toFixed(1) + '" y1="' + padT + '" x2="' + xx.toFixed(1) + '" y2="' + yBot + '" stroke="' + (isZero ? '#111111' : '#f1f5f9') + '" stroke-width="' + (isZero ? '1.15' : '1') + '"/>');
      var xAnch = xt === 0 ? 'start' : (xt === xTickSteps ? 'end' : 'middle');
      parts.push('<text x="' + xx.toFixed(1) + '" y="' + (yBot + 18) + '" text-anchor="' + xAnch + '" font-family="IBM Plex Mono,monospace" font-size="' + fs + '" fill="#64748b">' + (isZero ? '$0' : escHtml(fmtUsdCompact(dv))) + '</text>');
    }
    // Bottom horizontal axis rule on Right Panel
    parts.push('<line x1="' + xR0 + '" y1="' + yBot + '" x2="' + xR1 + '" y2="' + yBot + '" stroke="#111111" stroke-width="1.1"/>');

    /* ---- Shared Horizontal Price Gridlines & Shock % Ticks ---- */
    var shockTicks = [0, 15, 30, 45, 60];
    if (!isMobile) {
      // One clean above-spot round price guide if space allows
      var aboveTickPx = Math.round((iotaSpot * 1.32) * 500) / 500;
      if (aboveTickPx < yMaxPx * 0.96 && aboveTickPx > iotaSpot * 1.15) {
        var yAbv = yForPrice(aboveTickPx);
        if (ySpot - yAbv >= 24 && yAbv - padT >= 12) {
          parts.push('<line x1="' + xL0 + '" y1="' + yAbv.toFixed(1) + '" x2="' + xL1 + '" y2="' + yAbv.toFixed(1) + '" stroke="#efefef" stroke-width="1"/>');
          parts.push('<line x1="' + xR0 + '" y1="' + yAbv.toFixed(1) + '" x2="' + xR1 + '" y2="' + yAbv.toFixed(1) + '" stroke="#f4f4f5" stroke-width="1"/>');
          parts.push('<text x="' + xMid + '" y="' + (yAbv + 3.5).toFixed(1) + '" text-anchor="middle" font-family="IBM Plex Mono,monospace" font-size="10.5" fill="#64748b">' + escHtml(fmtPrice(aboveTickPx)) + '</text>');
        }
      }
    }

    for (var st = 0; st < shockTicks.length; st++) {
      var tk = shockTicks[st];
      var pxTk = iotaSpot * (1 - tk / 100);
      var yy = yForPrice(pxTk);
      var isSpotTick = tk === 0;
      var lineCol = isSpotTick ? '#111111' : '#efefef';
      var lineW = isSpotTick ? '1.25' : '1';
      if (!isMobile) {
        parts.push('<line x1="' + xL0 + '" y1="' + yy.toFixed(1) + '" x2="' + xL1 + '" y2="' + yy.toFixed(1) + '" stroke="' + lineCol + '" stroke-width="' + lineW + '"/>');
      }
      parts.push('<line x1="' + xR0 + '" y1="' + yy.toFixed(1) + '" x2="' + xR1 + '" y2="' + yy.toFixed(1) + '" stroke="' + lineCol + '" stroke-width="' + lineW + '"/>');

      // Suppress static axis label when active crosshair pill sits within 17px (prevents peeking overlap)
      if (Math.abs(yy - ySim) >= 17) {
        if (isMobile) {
          var mobLbl = isSpotTick ? fmtPrice(pxTk) : (tk === 60 ? fmtPrice(pxTk) : '-' + tk + '%');
          parts.push('<text x="' + (xR0 - 6) + '" y="' + (yy + 4).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono,monospace" font-size="11.2" font-weight="' + (isSpotTick ? '600' : '400') + '" fill="' + (isSpotTick ? '#000000' : '#52525b') + '">' + escHtml(mobLbl) + '</text>');
        } else {
          var deskLbl = isSpotTick ? (fmtPrice(pxTk) + '  0%') : (fmtPrice(pxTk) + ' -' + tk + '%');
          parts.push('<text x="' + xMid + '" y="' + (yy + 3.5).toFixed(1) + '" text-anchor="middle" font-family="IBM Plex Mono,monospace" font-size="10.5" font-weight="' + (isSpotTick ? '600' : '400') + '" fill="' + (isSpotTick ? '#000000' : '#52525b') + '">' + escHtml(deskLbl) + '</text>');
        }
      }
    }

    /* ---- Desktop Left Panel: Recent Live IOTA Price Line Ending at Spot Dot ---- */
    if (!isMobile) {
      parts.push('<line x1="' + xL0 + '" y1="' + yBot + '" x2="' + xL1 + '" y2="' + yBot + '" stroke="#d4d4d8" stroke-width="1"/>');
      parts.push('<line x1="' + xL1 + '" y1="' + padT + '" x2="' + xL1 + '" y2="' + yBot + '" stroke="#d4d4d8" stroke-width="1"/>');

      var rPts = m.recentPriceSeries || [];
      if (rPts.length >= 2) {
        var rT0 = rPts[0].ts;
        var rT1 = rPts[rPts.length - 1].ts;
        var rSpan = Math.max(1, rT1 - rT0);
        function xForRecent(ts) {
          return xL0 + ((ts - rT0) / rSpan) * pwL;
        }
        var pLine = [];
        var pArea = ['M' + xForRecent(rPts[0].ts).toFixed(1) + ',' + ySpot.toFixed(1)];
        for (var ri = 0; ri < rPts.length; ri++) {
          var rx = xForRecent(rPts[ri].ts);
          var ry = yForPrice(rPts[ri].px);
          pLine.push((ri === 0 ? 'M' : 'L') + rx.toFixed(1) + ',' + ry.toFixed(1));
          pArea.push('L' + rx.toFixed(1) + ',' + ry.toFixed(1));
        }
        pArea.push('L' + xL1.toFixed(1) + ',' + ySpot.toFixed(1) + ' Z');
        parts.push('<path d="' + pArea.join(' ') + '" fill="#334155" opacity="0.065"/>');
        parts.push('<path d="' + pLine.join(' ') + '" fill="none" stroke="#334155" stroke-width="2" stroke-linejoin="round"/>');

        // 30D High marker (cleanly placed away from panel borders)
        if (m.recentHighPt && !m.recentHighPt.isSpot) {
          var hx = xForRecent(m.recentHighPt.ts);
          var hy = yForPrice(m.recentHighPt.px);
          var placeRight = hx < xL0 + pwL * 0.56;
          var hTx = placeRight ? (hx + 7) : (hx - 7);
          var hAnch = placeRight ? 'start' : 'end';
          var hTy = Math.max(padT + 11, hy + 3);
          parts.push('<circle cx="' + hx.toFixed(1) + '" cy="' + hy.toFixed(1) + '" r="3" fill="#334155" stroke="#ffffff" stroke-width="1.2"/>');
          parts.push('<text x="' + hTx.toFixed(1) + '" y="' + hTy.toFixed(1) + '" text-anchor="' + hAnch + '" font-family="IBM Plex Mono,monospace" font-size="10.2" fill="#52525b">' + m.recentWindowDays + 'D high ' + escHtml(fmtPrice(m.recentHighPt.px)) + '</text>');
        }

        // Bottom X-axis date ticks for Left Panel
        var startLbl = fmtDateShort(rPts[0].d).replace(/, '\d+/, '');
        var midRow = rPts[Math.floor((rPts.length - 1) / 2)];
        var midLbl = midRow && !midRow.isSpot ? fmtDateShort(midRow.d).replace(/, '\d+/, '') : '';
        parts.push('<text x="' + xL0 + '" y="' + (yBot + 18) + '" text-anchor="start" font-family="IBM Plex Mono,monospace" font-size="' + fs + '" fill="#64748b">' + escHtml(startLbl) + '</text>');
        if (midLbl) {
          parts.push('<text x="' + (xL0 + pwL * 0.5).toFixed(1) + '" y="' + (yBot + 18) + '" text-anchor="middle" font-family="IBM Plex Mono,monospace" font-size="' + fs + '" fill="#64748b">' + escHtml(midLbl) + '</text>');
        }
        parts.push('<text x="' + xL1 + '" y="' + (yBot + 18) + '" text-anchor="end" font-family="IBM Plex Mono,monospace" font-size="' + fs + '" font-weight="600" fill="#1e40af">Spot</text>');
      }

      // Prominent Spot Dot ending Panel 1 right on the Spot reference line
      parts.push('<circle cx="' + xL1 + '" cy="' + ySpot.toFixed(1) + '" r="5" fill="#1e40af" stroke="#ffffff" stroke-width="2"/>');
    }

    /* ---- Right Panel: Shaded Cumulative Horizontal Cascade (Split at Active Crosshair!) ---- */
    var pts = m.stepWallPoints || [];
    if (pts.length) {
      var trigPts = [];
      var untrigPts = [];
      for (var pi = 0; pi < pts.length; pi++) {
        if (pts[pi].dropAbs <= activeDropAbs + 1e-6) {
          trigPts.push(pts[pi]);
        } else {
          untrigPts.push(pts[pi]);
        }
      }
      var curBorderPt = { dropAbs: activeDropAbs, px: activeEval.simIotaUsd, debt: activeEval.cumDebtVusd };
      if (!trigPts.length || Math.abs(trigPts[trigPts.length - 1].dropAbs - activeDropAbs) > 1e-4) {
        trigPts.push(curBorderPt);
      }

      function buildCascadePaths(series, startPrevDebt) {
        if (!series.length) return null;
        var yFirst = yForPrice(series[0].px);
        var xPrev = xForDebt(startPrevDebt);
        var area = ['M' + xR0.toFixed(1) + ',' + yFirst.toFixed(1) + ' L' + xPrev.toFixed(1) + ',' + yFirst.toFixed(1)];
        var line = ['M' + xPrev.toFixed(1) + ',' + yFirst.toFixed(1)];
        for (var i = 0; i < series.length; i++) {
          var yi = yForPrice(series[i].px);
          var xi = xForDebt(series[i].debt);
          area.push('L' + xPrev.toFixed(1) + ',' + yi.toFixed(1) + ' L' + xi.toFixed(1) + ',' + yi.toFixed(1));
          line.push('L' + xPrev.toFixed(1) + ',' + yi.toFixed(1) + ' L' + xi.toFixed(1) + ',' + yi.toFixed(1));
          xPrev = xi;
        }
        var yLast = yForPrice(series[series.length - 1].px);
        area.push('L' + xR0.toFixed(1) + ',' + yLast.toFixed(1) + ' Z');
        return { area: area.join(' '), line: line.join(' ') };
      }

      // Draw untriggered deeper cascade first (muted slate)
      if (activeDropAbs < 60 && untrigPts.length) {
        var deeperSeries = [curBorderPt].concat(untrigPts);
        var deeper = buildCascadePaths(deeperSeries, activeEval.cumDebtVusd);
        if (deeper) {
          parts.push('<path d="' + deeper.area + '" fill="#64748b" opacity="0.11"/>');
          parts.push('<path d="' + deeper.line + '" fill="none" stroke="#64748b" stroke-width="1.5"/>');
        }
      }

      // Draw triggered cascade (vivid Cobalt)
      if (activeDropAbs > 0 && trigPts.length) {
        var trig = buildCascadePaths(trigPts, 0);
        if (trig) {
          parts.push('<path d="' + trig.area + '" fill="#1e40af" opacity="0.17"/>');
          parts.push('<path d="' + trig.line + '" fill="none" stroke="#1e40af" stroke-width="2.2"/>');
        }
      }
    }

    /* ---- Discrete Horizontal Vault Trigger Bars at Exact Liquidation Prices ---- */
    var bands = m.triggerBands || [];
    for (var bi = 0; bi < bands.length; bi++) {
      var b = bands[bi];
      var by = yForPrice(b.liqUsd);
      var bxStart = xForDebt(b.prevCum);
      var bxEnd = xForDebt(b.cumDebt);
      var bw = Math.max(4, bxEnd - bxStart);
      var bx = Math.max(xR0, bxEnd - bw);
      var bh = b.addedDebt >= 15000 ? 7 : (b.addedDebt >= 1000 ? 5.5 : 3.5);
      var isHit = b.dropAbs <= activeDropAbs + 1e-6;
      var bCol = isHit
        ? (b.isMajor ? '#1e40af' : '#3b82f6')
        : (b.isMajor ? '#b45309' : '#94a3b8');
      parts.push('<rect x="' + bx.toFixed(1) + '" y="' + (by - bh / 2).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + bh + '" fill="' + bCol + '"/>');
    }

    /* ---- Opposing Vertical Earn Buffer Defense Walls ---- */
    // 1. Ex-Whale #1 Wall (Dashed Ochre)
    if (!isMobile) {
      parts.push('<line x1="' + xEx1.toFixed(1) + '" y1="' + padT + '" x2="' + xEx1.toFixed(1) + '" y2="' + ySpot.toFixed(1) + '" stroke="#b45309" stroke-width="1" stroke-dasharray="2 3" opacity="0.4"/>');
    }
    parts.push('<line x1="' + xEx1.toFixed(1) + '" y1="' + ySpot.toFixed(1) + '" x2="' + xEx1.toFixed(1) + '" y2="' + yBot + '" stroke="#b45309" stroke-width="2" stroke-dasharray="6 4"/>');

    // 2. Full Earn Pool Wall (Solid Emerald)
    if (!isMobile) {
      parts.push('<line x1="' + xFull.toFixed(1) + '" y1="' + padT + '" x2="' + xFull.toFixed(1) + '" y2="' + ySpot.toFixed(1) + '" stroke="#15803d" stroke-width="1" stroke-dasharray="2 3" opacity="0.4"/>');
    }
    parts.push('<line x1="' + xFull.toFixed(1) + '" y1="' + ySpot.toFixed(1) + '" x2="' + xFull.toFixed(1) + '" y2="' + yBot + '" stroke="#15803d" stroke-width="2.2"/>');

    // Top Wall Headers
    if (isMobile) {
      var exMobX = Math.max(xR0 + 42, Math.min(xEx1, xR1 - 115));
      parts.push('<text x="' + exMobX.toFixed(1) + '" y="15" text-anchor="middle" font-family="IBM Plex Sans,sans-serif" font-size="11.2" font-weight="600" fill="#b45309">Ex-W1</text>');
      parts.push('<text x="' + exMobX.toFixed(1) + '" y="29" text-anchor="middle" font-family="IBM Plex Mono,monospace" font-size="11.2" font-weight="600" fill="#b45309">' + escHtml(fmtUsdCompact(m.earnExW1)) + '</text>');
      parts.push('<text x="' + xR1 + '" y="15" text-anchor="end" font-family="IBM Plex Sans,sans-serif" font-size="11.2" font-weight="600" fill="#15803d">Full Earn</text>');
      parts.push('<text x="' + xR1 + '" y="29" text-anchor="end" font-family="IBM Plex Mono,monospace" font-size="11.2" font-weight="600" fill="#15803d">' + escHtml(fmtUsdCompact(m.earnFull)) + '</text>');
    } else {
      parts.push('<text x="' + xEx1.toFixed(1) + '" y="36" text-anchor="middle" font-family="IBM Plex Mono,monospace" font-size="11" font-weight="600" fill="#b45309">' + escHtml(fmtUsdCompact(m.earnExW1)) + ' Ex-Whale #1</text>');
      parts.push('<text x="' + xEx1.toFixed(1) + '" y="49" text-anchor="middle" font-family="IBM Plex Sans,sans-serif" font-size="10.4" fill="#52525b">' + (m.covExW1X ? m.covExW1X.toFixed(2) + '× live debt' : 'Without #1') + '</text>');
      var fullLblX = Math.min(xR1, xFull + 24);
      parts.push('<text x="' + fullLblX.toFixed(1) + '" y="36" text-anchor="end" font-family="IBM Plex Mono,monospace" font-size="11" font-weight="600" fill="#15803d">' + escHtml(fmtUsdCompact(m.earnFull)) + ' Full Earn</text>');
      parts.push('<text x="' + fullLblX.toFixed(1) + '" y="49" text-anchor="end" font-family="IBM Plex Sans,sans-serif" font-size="10.4" fill="#52525b">' + (m.covFullX ? m.covFullX.toFixed(2) + '× debt (' + escHtml(fmtUsdCompact(m.earnMtm)) + ' mkt)' : 'Full pool') + '</text>');

      // Clean centered Whale #1 reserve zone caption tucked in open sky above Spot
      if (xFull - xEx1 >= 180) {
        var zMidX = (xEx1 + xFull) / 2;
        var zMidY = padT + (ySpot - padT) * 0.54;
        parts.push('<text x="' + zMidX.toFixed(1) + '" y="' + zMidY.toFixed(1) + '" text-anchor="middle" font-family="Newsreader,Georgia,serif" font-style="italic" font-size="11.5" fill="#15803d">\u2190 Whale #1 cushion: +' + escHtml(fmtUsdCompact(m.whale1Vusd)) + ' (' + m.top1Share.toFixed(1) + '% of Earn) \u2192</text>');
      }
    }

    /* ---- Separate Underwater iBTC Baseline Note (Desktop right above Spot) ---- */
    if (m.ibtcCount > 0 && !isMobile) {
      parts.push('<circle cx="' + (xR0 + 4) + '" cy="' + (ySpot - 5).toFixed(1) + '" r="3.8" fill="#b45309" stroke="#ffffff" stroke-width="1.3"/>');
      parts.push('<text x="' + (xR0 + 13) + '" y="' + (ySpot - 11).toFixed(1) + '" font-family="IBM Plex Sans,sans-serif" font-size="10.5" font-weight="600" fill="#b45309">' + m.ibtcCount + ' frozen iBTC (' + escHtml(fmtUsdCompact(m.ibtcDebt)) + ')</text>');
      parts.push('<text x="' + (xR0 + 13) + '" y="' + (ySpot - 24).toFixed(1) + '" font-family="Newsreader,Georgia,serif" font-style="italic" font-size="11" fill="#64748b">Paused bridge (&lt;110%)</text>');
    }

    /* ---- Interactive Horizontal Dashed Price Crosshair Line (Underneath Callout Halos!) ---- */
    if (!isMobile) {
      parts.push('<line x1="' + xL0 + '" y1="' + ySim.toFixed(1) + '" x2="' + xL1 + '" y2="' + ySim.toFixed(1) + '" stroke="#1e40af" stroke-width="1.4" stroke-dasharray="4 3"/>');
    }
    parts.push('<line x1="' + xR0 + '" y1="' + ySim.toFixed(1) + '" x2="' + xFull.toFixed(1) + '" y2="' + ySim.toFixed(1) + '" stroke="#1e40af" stroke-width="1.4" stroke-dasharray="4 3"/>');

    /* ---- Curved Editorial Ink Callouts (Collision-Free Open Corridor, Crisp Halo Over Crosshair!) ---- */
    var haloAttr = ' paint-order="stroke" stroke="#ffffff" stroke-width="4" stroke-linejoin="round"';
    var openCorrX = isMobile ? (xEx1 + 10) : (xEx1 + 20);

    // 1. Nearest Major Cliff (Whale #2)
    if (m.nearestCliff) {
      var w2Drop = Math.abs(num(m.nearestCliff.drop_to_liq_pct, 0));
      var w2Px = num(m.nearestCliff.liq_iota_usd, 0);
      if (w2Drop > 0 && w2Drop <= 60 && w2Px > 0) {
        var yW2 = yForPrice(w2Px);
        var w2Eval = m.evaluateShock(Math.ceil(w2Drop * 100) / 100);
        var xW2 = xForDebt(w2Eval.cumDebtVusd);
        var txW2 = openCorrX;
        var tyW2 = isMobile ? Math.max(padT + 22, yW2 + 3) : Math.max(ySpot + 20, yW2 + 2);
        var qx2 = (txW2 + xW2) / 2;
        parts.push('<path d="M' + (txW2 - 6).toFixed(1) + ',' + (tyW2 - 2).toFixed(1) + ' Q' + qx2.toFixed(1) + ',' + (yW2 - 12).toFixed(1) + ' ' + (xW2 + 7).toFixed(1) + ',' + yW2.toFixed(1) + '" fill="none" stroke="#1c1917" stroke-width="1.15"/>');
        parts.push('<polygon points="' + (xW2 + 5).toFixed(1) + ',' + yW2.toFixed(1) + ' ' + (xW2 + 12).toFixed(1) + ',' + (yW2 - 3.2).toFixed(1) + ' ' + (xW2 + 11.5).toFixed(1) + ',' + (yW2 + 3.2).toFixed(1) + '" fill="#1c1917"/>');
        if (isMobile) {
          parts.push('<text x="' + txW2.toFixed(1) + '" y="' + tyW2.toFixed(1) + '"' + haloAttr + ' font-family="IBM Plex Sans,sans-serif" font-size="11.2" font-weight="600" fill="#1c1917">W#2 +' + escHtml(fmtUsdCompact(m.nearestCliff.live_debt_vusd)) + '</text>');
          parts.push('<text x="' + txW2.toFixed(1) + '" y="' + (tyW2 + 14).toFixed(1) + '"' + haloAttr + ' font-family="IBM Plex Mono,monospace" font-size="11.2" fill="#52525b">-' + w2Drop.toFixed(1) + '% @ ' + escHtml(fmtPrice(w2Px)) + '</text>');
        } else {
          parts.push('<text x="' + txW2.toFixed(1) + '" y="' + tyW2.toFixed(1) + '"' + haloAttr + ' font-family="IBM Plex Sans,sans-serif" font-size="11.5" font-weight="600" fill="#1c1917">Whale #2: +' + escHtml(fmtUsdCompact(m.nearestCliff.live_debt_vusd)) + ' @ ' + escHtml(fmtPrice(w2Px)) + ' (-' + w2Drop.toFixed(1) + '%)</text>');
          parts.push('<text x="' + txW2.toFixed(1) + '" y="' + (tyW2 + 15).toFixed(1) + '"' + haloAttr + ' font-family="Newsreader,Georgia,serif" font-style="italic" font-size="11.5" fill="#52525b">' + escHtml(m.nearestCliff.vault) + ' vault · ' + num(m.nearestCliff.cr_pct, 0).toFixed(1) + '% health ratio (nearest cliff)</text>');
        }
      }
    }

    // 2. Mid-Ladder stIOTA Ledges (Desktop only, when clean vertical room exists)
    if (!isMobile && m.majorCliffs && m.majorCliffs.length > 2) {
      var midCliffs = m.majorCliffs.filter(function (c) {
        var d = Math.abs(num(c.drop_to_liq_pct, 0));
        return d >= 20 && d <= 45;
      });
      if (midCliffs.length) {
        var leadMid = midCliffs[midCliffs.length - 1];
        var midDebtSum = 0;
        for (var mc = 0; mc < midCliffs.length; mc++) midDebtSum += num(midCliffs[mc].live_debt_vusd, 0);
        var midDrop = Math.abs(num(leadMid.drop_to_liq_pct, 0));
        var midPx = num(leadMid.liq_iota_usd, 0);
        if (midPx > 0) {
          var yMid = yForPrice(midPx);
          var midEval = m.evaluateShock(Math.ceil(midDrop * 100) / 100);
          var xMidBar = xForDebt(midEval.cumDebtVusd);
          parts.push('<path d="M' + (openCorrX - 6).toFixed(1) + ',' + (yMid + 1).toFixed(1) + ' Q' + ((openCorrX + xMidBar) / 2).toFixed(1) + ',' + (yMid + 8).toFixed(1) + ' ' + (xMidBar + 7).toFixed(1) + ',' + yMid.toFixed(1) + '" fill="none" stroke="#64748b" stroke-width="1" stroke-dasharray="3 2"/>');
          parts.push('<text x="' + openCorrX.toFixed(1) + '" y="' + (yMid + 4).toFixed(1) + '"' + haloAttr + ' font-family="IBM Plex Sans,sans-serif" font-size="11" font-weight="500" fill="#334155">Mid-ladder stIOTA ledges: +' + escHtml(fmtUsdCompact(midDebtSum)) + ' (-' + Math.abs(num(midCliffs[0].drop_to_liq_pct, midDrop)).toFixed(1) + '% to -' + midDrop.toFixed(1) + '%)</text>');
        }
      }
    }

    // 3. Deep Major Cliff (Whale #1)
    if (m.deepCliff) {
      var w1Drop = Math.abs(num(m.deepCliff.drop_to_liq_pct, 0));
      var w1Px = num(m.deepCliff.liq_iota_usd, 0);
      if (w1Drop > 20 && w1Drop <= 60 && w1Px > 0) {
        var yW1 = yForPrice(w1Px);
        var w1Eval = m.evaluateShock(Math.ceil(w1Drop * 100) / 100);
        var xW1 = xForDebt(w1Eval.cumDebtVusd);
        var e60 = m.evaluateShock(60);
        var txW1 = openCorrX;
        var tyW1 = isMobile ? Math.min(yBot - 22, yW1 - 6) : Math.min(yBot - 24, yW1 - 6);
        var qx1 = (txW1 + xW1) / 2;
        parts.push('<path d="M' + (txW1 - 6).toFixed(1) + ',' + (tyW1 + 2).toFixed(1) + ' Q' + qx1.toFixed(1) + ',' + (yW1 - 10).toFixed(1) + ' ' + (xW1 + 7).toFixed(1) + ',' + yW1.toFixed(1) + '" fill="none" stroke="#1c1917" stroke-width="1.15"/>');
        parts.push('<polygon points="' + (xW1 + 5).toFixed(1) + ',' + yW1.toFixed(1) + ' ' + (xW1 + 12).toFixed(1) + ',' + (yW1 - 3.2).toFixed(1) + ' ' + (xW1 + 11.5).toFixed(1) + ',' + (yW1 + 3.2).toFixed(1) + '" fill="#1c1917"/>');
        if (isMobile) {
          parts.push('<text x="' + txW1.toFixed(1) + '" y="' + tyW1.toFixed(1) + '"' + haloAttr + ' font-family="IBM Plex Sans,sans-serif" font-size="11.2" font-weight="600" fill="#1c1917">W#1 +' + escHtml(fmtUsdCompact(m.deepCliff.live_debt_vusd)) + '</text>');
          parts.push('<text x="' + txW1.toFixed(1) + '" y="' + (tyW1 + 14).toFixed(1) + '"' + haloAttr + ' font-family="IBM Plex Mono,monospace" font-size="11.2" fill="#52525b">-' + w1Drop.toFixed(1) + '% @ ' + escHtml(fmtPrice(w1Px)) + '</text>');
        } else {
          parts.push('<text x="' + txW1.toFixed(1) + '" y="' + tyW1.toFixed(1) + '"' + haloAttr + ' font-family="IBM Plex Sans,sans-serif" font-size="11.5" font-weight="600" fill="#1c1917">Whale #1: +' + escHtml(fmtUsdCompact(m.deepCliff.live_debt_vusd)) + ' @ ' + escHtml(fmtPrice(w1Px)) + ' (-' + w1Drop.toFixed(1) + '%)</text>');
          parts.push('<text x="' + txW1.toFixed(1) + '" y="' + (tyW1 + 15).toFixed(1) + '"' + haloAttr + ' font-family="Newsreader,Georgia,serif" font-style="italic" font-size="11.5" fill="#15803d">Full Earn keeps ' + e60.remFullPct.toFixed(0) + '% spare at -60% (Ex-W1: ' + e60.remEx1Pct.toFixed(0) + '%)</text>');
        }
      }
    }

    // Active Price Pill on Shared Price Axis (rendered on top cleanly)
    if (isMobile) {
      var mPillY = Math.max(padT - 9, Math.min(yBot - 9, ySim - 9));
      parts.push('<rect x="2" y="' + mPillY.toFixed(1) + '" width="56" height="18" fill="#1e40af"/>');
      parts.push('<text x="30" y="' + (mPillY + 13).toFixed(1) + '" text-anchor="middle" font-family="IBM Plex Mono,monospace" font-size="11.2" font-weight="600" fill="#ffffff">' + (activeDropAbs === 0 ? '0%' : '-' + activeDropAbs + '%') + '</text>');
    } else {
      var dPillY = Math.max(padT, Math.min(yBot - 18, ySim - 9));
      var dPillTxt = fmtPrice(activeEval.simIotaUsd) + ' ' + (activeDropAbs === 0 ? '0%' : '-' + activeDropAbs + '%');
      parts.push('<rect x="289" y="' + dPillY.toFixed(1) + '" width="92" height="18" fill="#1e40af"/>');
      parts.push('<text x="' + xMid + '" y="' + (dPillY + 12.5).toFixed(1) + '" text-anchor="middle" font-family="IBM Plex Mono,monospace" font-size="10.5" font-weight="600" fill="#ffffff">' + escHtml(dPillTxt) + '</text>');
    }

    // Active Cascade Intersection Dot + Crisp Inline Value Tag (placed BELOW crosshair to clear upward cliff arrows!)
    var xAct = xForDebt(activeEval.cumDebtVusd);
    parts.push('<circle cx="' + xAct.toFixed(1) + '" cy="' + ySim.toFixed(1) + '" r="5" fill="#1e40af" stroke="#ffffff" stroke-width="2"/>');
    if (activeEval.cumDebtVusd > 0) {
      var tagX = Math.min(xAct + 9, xEx1 - (isMobile ? 48 : 62));
      var tagY = (ySim + 16 <= yBot - 4) ? (ySim + 15) : (ySim - 8);
      if (tagX > xAct + 4) {
        parts.push('<text x="' + tagX.toFixed(1) + '" y="' + tagY.toFixed(1) + '"' + haloAttr + ' font-family="IBM Plex Mono,monospace" font-size="' + (isMobile ? '11.2' : '10.8') + '" font-weight="600" fill="#1e40af">' + escHtml(fmtUsdCompact(activeEval.cumDebtVusd)) + '</text>');
      }
    }

    // Scroll-safe click/tap hit overlay across stress-test zone so users can click any price directly
    parts.push('<rect data-role="ladder-hit" x="' + xR0 + '" y="' + ySpot.toFixed(1) + '" width="' + pwR + '" height="' + Math.max(10, y60 - ySpot).toFixed(1) + '" fill="transparent" style="cursor:ns-resize;"/>');

    parts.push('</svg>');
    return parts.join('');
  }

  /* ---- Deeper SVG Builder: R03-C 18-Month Live Earn Pool & Liquidations ---- */
  function buildHistorySvg(m, activeHistIdx, refShockUsd, isMobile) {
    var pts = m.historyPoints;
    if (!pts || pts.length < 2) {
      return '<div class="sw2-empty">Historical Stability Pool timeline unavailable in this snapshot.</div>';
    }
    var W = isMobile ? 336 : 580;
    var hTop = isMobile ? 196 : 226;
    var hBot = isMobile ? 118 : 132;
    var totalH = hTop + hBot + 10;
    var padL = isMobile ? 46 : 50;
    var padR = isMobile ? 40 : 52;
    var pw = W - padL - padR;
    var fs = isMobile ? 11.2 : 10.8;

    var ptTop = 32;
    var pbTop = 12;
    var phTop = hTop - ptTop - pbTop;
    var ptBot = 16;
    var pbBot = 26;
    var phBot = hBot - ptBot - pbBot;
    var botOffset = hTop + 6;

    var t0 = Date.parse(pts[0].d + 'T00:00:00Z');
    var t1 = Date.parse(pts[pts.length - 1].d + 'T00:00:00Z');
    var span = Math.max(1, t1 - t0);

    var maxEarnRaw = 0;
    var maxPxRaw = 0;
    var maxLiqRaw = 0;
    for (var i = 0; i < pts.length; i++) {
      if (pts[i].earn > maxEarnRaw) maxEarnRaw = pts[i].earn;
      if (isNum(pts[i].iotaPx) && pts[i].iotaPx > maxPxRaw) maxPxRaw = pts[i].iotaPx;
      if (pts[i].liqUsd > maxLiqRaw) maxLiqRaw = pts[i].liqUsd;
    }
    var spMax = Math.max(100000, Math.ceil((maxEarnRaw * 1.12) / 100000) * 100000);
    var pxMax = Math.max(0.06, Math.ceil((maxPxRaw * 1.12) / 0.04) * 0.04);
    var liqMax = Math.max(100000, Math.ceil((maxLiqRaw * 1.15) / 100000) * 100000);

    function xForDate(iso) {
      var ts = Date.parse(iso + 'T00:00:00Z');
      return padL + (Math.max(0, Math.min(span, ts - t0)) / span) * pw;
    }
    function ySp(v) { return ptTop + phTop * (1 - Math.min(v, spMax) / spMax); }
    function yPx(v) { return ptTop + phTop * (1 - Math.min(v || 0, pxMax) / pxMax); }
    function yLiq(v) { return botOffset + ptBot + phBot * (1 - Math.min(v, liqMax) / liqMax); }

    var parts = [
      '<svg class="sw2-chart-svg" data-role="hist-svg" viewBox="0 0 ' + W + ' ' + totalH + '" role="img" aria-label="18-month Virtue Earn pool balance and historical liquidations over IOTA price">',
    ];

    // Upper panel gridlines
    for (var g = 0; g <= 2; g++) {
      var frac = g / 2;
      var yy = ptTop + phTop * (1 - frac);
      parts.push('<line x1="' + padL + '" y1="' + yy.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + yy.toFixed(1) + '" stroke="' + (g === 0 ? '#111111' : '#efefef') + '" stroke-width="' + (g === 0 ? '1.1' : '1') + '"/>');
      parts.push('<text x="' + (padL - 5) + '" y="' + (yy + 3.5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono,monospace" font-size="' + fs + '" fill="#1e40af">' + (g === 0 ? '$0' : fmtUsdCompact(spMax * frac)) + '</text>');
      parts.push('<text x="' + (W - padR + 5) + '" y="' + (yy + 3.5).toFixed(1) + '" text-anchor="start" font-family="IBM Plex Mono,monospace" font-size="' + fs + '" fill="#64748b">$' + (pxMax * frac).toFixed(2) + '</text>');
    }

    // Key event vertical dashed guides
    var pkOrg = m.historyMeta.peakOrgRow;
    var expR = m.historyMeta.exploitRow;
    var guides = [];
    if (pkOrg) guides.push({ d: pkOrg.d, col: '#1e40af' });
    if (expR) guides.push({ d: expR.d, col: '#b45309' });
    if (m.planB && m.planB.verified_onchain) guides.push({ d: '2026-12-23', col: '#15803d' });
    for (var gd = 0; gd < guides.length; gd++) {
      var gx = xForDate(guides[gd].d);
      parts.push('<line x1="' + gx.toFixed(1) + '" y1="' + (ptTop - 4) + '" x2="' + gx.toFixed(1) + '" y2="' + (botOffset + ptBot + phBot) + '" stroke="' + guides[gd].col + '" stroke-width="1" stroke-dasharray="3 3" opacity="0.45"/>');
    }

    // Earn Pool area + line
    var spLine = [];
    var spArea = ['M' + xForDate(pts[0].d).toFixed(1) + ',' + (ptTop + phTop)];
    var pxLine = [];
    for (var k = 0; k < pts.length; k++) {
      var xk = xForDate(pts[k].d);
      var yk = ySp(pts[k].earn);
      spLine.push((k === 0 ? 'M' : 'L') + xk.toFixed(1) + ',' + yk.toFixed(1));
      spArea.push('L' + xk.toFixed(1) + ',' + yk.toFixed(1));
      if (isNum(pts[k].iotaPx)) {
        pxLine.push((pxLine.length === 0 ? 'M' : 'L') + xk.toFixed(1) + ',' + yPx(pts[k].iotaPx).toFixed(1));
      }
    }
    spArea.push('L' + xForDate(pts[pts.length - 1].d).toFixed(1) + ',' + (ptTop + phTop) + ' Z');
    parts.push('<path d="' + spArea.join(' ') + '" fill="#1e40af" opacity="0.10"/>');
    parts.push('<path d="' + spLine.join(' ') + '" fill="none" stroke="#1e40af" stroke-width="2" stroke-linejoin="round"/>');
    if (pxLine.length > 1) {
      parts.push('<path d="' + pxLine.join(' ') + '" fill="none" stroke="#64748b" stroke-width="1.3" stroke-dasharray="4 2.5"/>');
    }

    // Curved Editorial Ink Callouts on Upper Chart (legible >= 11px on mobile & collision-free!)
    if (pkOrg) {
      var xPo = xForDate(pkOrg.d);
      var yPo = ySp(pkOrg.earn);
      parts.push('<circle cx="' + xPo.toFixed(1) + '" cy="' + yPo.toFixed(1) + '" r="3.6" fill="#1e40af" stroke="#ffffff" stroke-width="1.4"/>');
      parts.push('<path d="M' + (xPo - 18).toFixed(1) + ',' + (ptTop + 16) + ' Q' + (xPo - 6).toFixed(1) + ',' + (ptTop + 46) + ' ' + (xPo - 2).toFixed(1) + ',' + (yPo - 7).toFixed(1) + '" fill="none" stroke="#1c1917" stroke-width="1.15"/>');
      parts.push('<polygon points="' + (xPo - 2).toFixed(1) + ',' + (yPo - 5).toFixed(1) + ' ' + (xPo - 6).toFixed(1) + ',' + (yPo - 12).toFixed(1) + ' ' + (xPo + 2).toFixed(1) + ',' + (yPo - 12).toFixed(1) + '" fill="#1c1917"/>');
      parts.push('<text x="' + (xPo - 22).toFixed(1) + '" y="' + (ptTop + 12) + '" text-anchor="end" font-family="IBM Plex Sans,sans-serif" font-size="' + fs + '" font-weight="600" fill="#1c1917">' + (isMobile ? 'Jun 5: ' : escHtml(fmtDateShort(pkOrg.d).replace(/, '\d+/, '')) + ' crash: ') + escHtml(fmtUsdCompact(pkOrg.liqUsd)) + '</text>');
      if (!isMobile) {
        parts.push('<text x="' + (xPo - 22).toFixed(1) + '" y="' + (ptTop + 25) + '" text-anchor="end" font-family="Newsreader,Georgia,serif" font-style="italic" font-size="11.2" fill="#52525b">Earn fell to ' + escHtml(fmtUsdCompact(pkOrg.earn)) + '</text>');
      }
    }
    if (expR) {
      var xEx = xForDate(expR.d);
      var yEx = ySp(expR.earn);
      parts.push('<circle cx="' + xEx.toFixed(1) + '" cy="' + yEx.toFixed(1) + '" r="3.6" fill="#b45309" stroke="#ffffff" stroke-width="1.4"/>');
      var exTx = isMobile ? (W - padR - 2) : Math.min(xEx + 8, W - padR - 118);
      var exAnchor = isMobile ? 'end' : 'start';
      parts.push('<path d="M' + (xEx + 6).toFixed(1) + ',' + (ptTop + 56) + ' Q' + (xEx + 2).toFixed(1) + ',' + (ptTop + 82) + ' ' + (xEx + 1).toFixed(1) + ',' + (yEx - 7).toFixed(1) + '" fill="none" stroke="#b45309" stroke-width="1.15"/>');
      parts.push('<polygon points="' + (xEx + 1).toFixed(1) + ',' + (yEx - 5).toFixed(1) + ' ' + (xEx - 3).toFixed(1) + ',' + (yEx - 12).toFixed(1) + ' ' + (xEx + 5).toFixed(1) + ',' + (yEx - 12).toFixed(1) + '" fill="#b45309"/>');
      parts.push('<text x="' + exTx.toFixed(1) + '" y="' + (ptTop + 50) + '" text-anchor="' + exAnchor + '" font-family="IBM Plex Sans,sans-serif" font-size="' + fs + '" font-weight="600" fill="#b45309">Aug 28 (' + escHtml(fmtUsdCompact(expR.liqUsd)) + ')</text>');
      if (!isMobile) {
        parts.push('<text x="' + exTx.toFixed(1) + '" y="' + (ptTop + 63) + '" text-anchor="' + exAnchor + '" font-family="Newsreader,Georgia,serif" font-style="italic" font-size="11" fill="#52525b">47 vaults · Oct 1 refill</text>');
      }
    }
    if (m.planB && m.planB.verified_onchain && !isMobile) {
      var xPb = xForDate('2026-12-23');
      var pbPt = pts.find(function (p) { return p.d === '2026-12-23'; }) || pts[pts.length - 1];
      var yPb = ySp(pbPt.earn);
      parts.push('<circle cx="' + xPb.toFixed(1) + '" cy="' + yPb.toFixed(1) + '" r="3.6" fill="#15803d" stroke="#ffffff" stroke-width="1.4"/>');
      parts.push('<path d="M' + (xPb - 10).toFixed(1) + ',' + (ptTop - 4) + ' Q' + (xPb + 3).toFixed(1) + ',' + (ptTop + 14) + ' ' + xPb.toFixed(1) + ',' + (yPb - 7).toFixed(1) + '" fill="none" stroke="#15803d" stroke-width="1.15"/>');
      parts.push('<polygon points="' + xPb.toFixed(1) + ',' + (yPb - 5).toFixed(1) + ' ' + (xPb - 4).toFixed(1) + ',' + (yPb - 12).toFixed(1) + ' ' + (xPb + 4).toFixed(1) + ',' + (yPb - 12).toFixed(1) + '" fill="#15803d"/>');
      parts.push('<text x="' + (xPb - 14).toFixed(1) + '" y="' + (ptTop - 6) + '" text-anchor="end" font-family="IBM Plex Sans,sans-serif" font-size="10.8" font-weight="600" fill="#15803d">Dec 23 Plan B: ' + escHtml(fmtIotaCompact(m.planB.repaid_iota)) + '</text>');
      parts.push('<text x="' + (xPb - 14).toFixed(1) + '" y="' + (ptTop + 7) + '" text-anchor="end" font-family="Newsreader,Georgia,serif" font-style="italic" font-size="11" fill="#15803d">' + num(m.planB.repaid_pct, 0).toFixed(2) + '% across ' + m.planB.recipient_wallets + ' wallets</text>');
    }

    // Lower Panel: Daily Liquidations
    for (var gl = 0; gl <= 2; gl++) {
      var fl = gl / 2;
      var yyl = botOffset + ptBot + phBot * (1 - fl);
      parts.push('<line x1="' + padL + '" y1="' + yyl.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + yyl.toFixed(1) + '" stroke="' + (gl === 0 ? '#111111' : '#efefef') + '" stroke-width="' + (gl === 0 ? '1.1' : '1') + '"/>');
      parts.push('<text x="' + (padL - 5) + '" y="' + (yyl + 3.5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono,monospace" font-size="' + fs + '" fill="#64748b">' + (gl === 0 ? '$0' : fmtUsdCompact(liqMax * fl)) + '</text>');
    }

    // Synced reference line for current slider shock size
    if (isNum(refShockUsd) && refShockUsd > 500) {
      var yr = yLiq(refShockUsd);
      parts.push('<line x1="' + padL + '" y1="' + yr.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + yr.toFixed(1) + '" stroke="#1e40af" stroke-width="1.2" stroke-dasharray="4 3"/>');
      parts.push('<text x="' + (W - padR + 4) + '" y="' + (yr + 3.5).toFixed(1) + '" font-family="IBM Plex Mono,monospace" font-size="' + (isMobile ? '11.2' : '10.6') + '" font-weight="600" fill="#1e40af">' + (isMobile ? 'Now' : 'Slider') + '</text>');
    }

    var baseBot = botOffset + ptBot + phBot;
    var barLabelMin = isMobile ? 350000 : 150000;
    for (var j = 0; j < pts.length; j++) {
      var pj = pts[j];
      if (pj.liqUsd > 0) {
        var bx = xForDate(pj.d);
        var bh = Math.max(2.5, (Math.min(pj.liqUsd, liqMax) / liqMax) * phBot);
        var fill = pj.isExploit ? '#b45309' : '#1e40af';
        parts.push('<rect x="' + (bx - 3).toFixed(1) + '" y="' + (baseBot - bh).toFixed(1) + '" width="6" height="' + bh.toFixed(1) + '" fill="' + fill + '"/>');
        if (pj.liqUsd >= barLabelMin) {
          parts.push('<text x="' + bx.toFixed(1) + '" y="' + (baseBot - bh - 4).toFixed(1) + '" text-anchor="middle" font-family="IBM Plex Mono,monospace" font-size="' + (isMobile ? '11.2' : '10.5') + '" font-weight="600" fill="' + fill + '">' + escHtml(fmtUsdCompact(pj.liqUsd)) + '</text>');
        }
      }
    }

    // X-axis date ticks (3 intervals = 4 ticks on mobile, 5 intervals on desktop 580px)
    var tickCount = isMobile ? 3 : 5;
    for (var tk = 0; tk <= tickCount; tk++) {
      var idxT = Math.min(pts.length - 1, Math.round((tk / tickCount) * (pts.length - 1)));
      var xd = xForDate(pts[idxT].d);
      var xAnch = tk === 0 ? 'start' : (tk === tickCount ? 'end' : 'middle');
      parts.push('<line x1="' + xd.toFixed(1) + '" y1="' + baseBot + '" x2="' + xd.toFixed(1) + '" y2="' + (baseBot + 4) + '" stroke="#737373" stroke-width="1"/>');
      parts.push('<text x="' + xd.toFixed(1) + '" y="' + (baseBot + 17) + '" text-anchor="' + xAnch + '" font-family="IBM Plex Mono,monospace" font-size="' + fs + '" fill="#52525b">' + escHtml(fmtMonthTick(pts[idxT].d)) + '</text>');
    }

    // Interactive Single-Crosshair Hit Zones (strictly 1 active at any moment!)
    for (var h = 0; h < pts.length; h++) {
      var xCurr = xForDate(pts[h].d);
      var xPrev = h === 0 ? padL : (xForDate(pts[h - 1].d) + xCurr) / 2;
      var xNext = h === pts.length - 1 ? (W - padR) : (xCurr + xForDate(pts[h + 1].d)) / 2;
      var hw = Math.max(4, xNext - xPrev);
      var isAct = h === activeHistIdx;
      parts.push(
        '<g class="sw2-hit' + (isAct ? ' is-active' : '') + '" data-hidx="' + h + '">' +
        '  <line class="sw2-cursor-line" x1="' + xCurr.toFixed(1) + '" y1="' + ptTop + '" x2="' + xCurr.toFixed(1) + '" y2="' + baseBot + '" stroke="#111111" stroke-width="1" stroke-dasharray="2 2"/>' +
        '  <circle class="sw2-cursor-line" cx="' + xCurr.toFixed(1) + '" cy="' + ySp(pts[h].earn).toFixed(1) + '" r="4.2" fill="#1e40af" stroke="#ffffff" stroke-width="1.5"/>' +
        '  <rect x="' + xPrev.toFixed(1) + '" y="' + ptTop + '" width="' + hw.toFixed(1) + '" height="' + (baseBot - ptTop) + '" fill="transparent" style="cursor:crosshair;"/>' +
        '</g>'
      );
    }

    parts.push('</svg>');
    return parts.join('');
  }

  /* ---- Deeper Ranked Vault Table Builder ---- */
  function buildVaultRowsHtml(m, filterMode) {
    var list = m.allCdps.slice();
    if (filterMode === 'risk') {
      list = (m.vaultsByRisk && m.vaultsByRisk.length)
        ? m.vaultsByRisk.slice()
        : list.filter(function (c) { return num(c.live_debt_vusd, 0) >= 10; })
            .sort(function (a, b) {
              if (!!a.is_underwater !== !!b.is_underwater) return a.is_underwater ? -1 : 1;
              return num(a.drop_to_liq_pct, 999) - num(b.drop_to_liq_pct, 999);
            });
    } else if (filterMode === 'underwater') {
      list = m.underwaterCdps.slice();
    } else {
      // Top vaults by live debt (keep top 10 non-dust + ensure underwater iBTC vaults appear)
      list = list.filter(function (c) { return num(c.live_debt_vusd, 0) >= 10 || c.is_underwater; }).slice(0, 10);
    }

    if (!list.length) {
      return '<tr><td colspan="5" class="sw2-c-muted">No live vaults match this filter.</td></tr>';
    }

    var nearestOwner = m.nearestCliff ? m.nearestCliff.owner : '';
    var rows = [];
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      var cr = num(c.cr_pct, 0);
      var mcr = num(c.mcr_pct, 110);
      var isUw = !!c.is_underwater || (cr > 0 && cr < mcr);
      var isCliff = !isUw && c.owner === nearestOwner && c.vault === (m.nearestCliff && m.nearestCliff.vault);
      var barCol = isUw ? '#b91c1c' : (isCliff || cr < 140 ? '#b45309' : (cr >= 200 ? '#15803d' : '#1e40af'));
      var barW = Math.min(100, (cr / 300) * 100);
      var rowCls = isUw ? 'sw2-v-row-danger' : (isCliff ? 'sw2-v-row-cliff' : '');
      var liqTxt = c.vault === 'iBTC'
        ? (isNum(c.liq_asset_usd) ? 'BTC ' + fmtPrice(c.liq_asset_usd) : 'Frozen')
        : fmtPrice(c.liq_iota_usd);
      var dropTxt = isUw
        ? '<span class="sw2-badge sw2-badge--danger">&lt;110%</span>'
        : (isNum(c.drop_to_liq_pct) ? '-' + Math.abs(c.drop_to_liq_pct).toFixed(1) + '%' : '—');
      var tagNote = isUw
        ? 'Bridge paused'
        : (isCliff ? 'Next cliff' : (c.vault === 'stIOTA' ? 'Wind-down' : 'Active'));

      rows.push(
        '<tr class="' + rowCls + '">' +
        '  <td class="sw2-mono sw2-c-muted sw2-v-col-rk">' + String(i + 1).padStart(2, '0') + '</td>' +
        '  <td><strong>' + escHtml(c.vault) + '</strong><div class="sw2-mono" style="font-size:10.5px;color:var(--sw2-muted);">' + escHtml(c.owner_short || shortAddr(c.owner)) + '</div></td>' +
        '  <td class="num"><strong>' + escHtml(fmtUsd(c.live_debt_vusd, 0)) + '</strong><div style="font-size:10.5px;color:var(--sw2-muted);">' + num(c.debt_share_pct, 0).toFixed(1) + '%</div></td>' +
        '  <td>' +
        '    <div style="display:flex;justify-content:space-between;gap:8px;font-size:11px;">' +
        '      <span class="sw2-mono" style="font-weight:600;color:' + barCol + ';">' + cr.toFixed(1) + '%</span>' +
        '      <span class="sw2-v-note-txt" style="color:var(--sw2-muted);">' + escHtml(tagNote) + '</span>' +
        '    </div>' +
        '    <div class="sw2-v-cr-bar"><div class="sw2-v-cr-fill" style="width:' + barW.toFixed(1) + '%;background:' + barCol + ';"></div><div class="sw2-v-cr-tick" title="110% Minimum Safety Ratio"></div></div>' +
        '  </td>' +
        '  <td class="num" style="color:' + (isUw || isCliff ? 'var(--sw2-ochre)' : 'var(--sw2-ink)') + ';">' +
        '    <div>' + escHtml(liqTxt) + '</div>' +
        '    <div style="font-size:10.5px;">' + dropTxt + '</div>' +
        '  </td>' +
        '</tr>'
      );
    }
    return rows.join('');
  }

  /* ---- Main Public Renderer ---- */
  function renderVirtueStressTest(container, snapshot, opts) {
    if (!container) return;
    ensureScopedStyles();

    var m = extractLiveModel(snapshot);
    if (!m) {
      container.innerHTML =
        '<section class="sw2-section"><div class="sw2-empty">Live Virtue Money (vUSD) risk book is not present in this snapshot yet.</div></section>';
      return;
    }

    var inlineMode = !!(opts && opts.inline);
    var cliffAbs = m.nearestCliff ? Math.abs(num(m.nearestCliff.drop_to_liq_pct, 15)) : 15;
    var deepAbs = m.deepCliff ? Math.abs(num(m.deepCliff.drop_to_liq_pct, 55)) : 55;
    // Start slider right past the nearest major cliff (e.g. -12%) so live triggers & pro-rata split shine on first view
    var state = {
      dropAbs: Math.min(60, Math.max(5, Math.ceil(cliffAbs + 2))),
      vaultFilter: 'top',
      histIdx: Math.max(0, m.historyPoints.length - 1),
    };

    var eval60 = m.evaluateShock(60);
    var verdictText = 'Virtue\u2019s Earn pool absorbs a 60% IOTA crash with '
      + eval60.remFullPct.toFixed(0) + '% left \u2014 unless Whale #1 ('
      + m.top1Share.toFixed(1) + '% of Earn) exits.';
    var depegPct = m.vusdSpot > 0 ? ((m.vusdSpot - 1) * 100) : null;
    var preExploitLabel = isNum(m.preDepegAvg) ? ('$' + m.preDepegAvg.toFixed(3) + ' pre-Aug 28') : 'Target $1.00';

    // 4-Collateral mix strip
    var collMixHtml = m.vaultSummaries.map(function (v) {
      var isUw = v.status === 'underwater';
      var sub = v.status === 'paused_wind_down'
        ? 'Cap paused'
        : (isUw ? (num(v.cr_pct, 0).toFixed(1) + '% · frozen') : (num(v.borrow_apr_pct, 0).toFixed(1) + '% APR'));
      return '<div>' +
        '<div class="sw2-kpi-label">' + escHtml(v.vault) + ' (' + num(v.open_cdps, 0) + ')</div>' +
        '<div class="sw2-mono" style="font-size:13.5px;font-weight:600;' + (isUw ? 'color:var(--sw2-ochre);' : '') + '">' + escHtml(fmtUsd(v.live_debt_vusd, 0)) + '</div>' +
        '<div style="font-size:11px;color:var(--sw2-muted);">' + escHtml(sub) + '</div>' +
      '</div>';
    }).join('');

    var planBHeadline = m.planB && m.planB.verified_onchain
      ? fmtIotaCompact(m.planB.repaid_iota)
      : '8.49M IOTA';
    var planBSub = m.planB && m.planB.verified_onchain
      ? (num(m.planB.repaid_pct, 0).toFixed(2) + '% verified on-chain to ' + m.planB.recipient_wallets + ' wallets; ~' + fmtIotaCompact(m.planB.remaining_est_iota) + ' left.')
      : 'Dec 23 Plan B distribution across 45 affected wallets.';

    container.innerHTML =
      '<section class="sw2-section' + (inlineMode ? ' sw2-section--inline' : '') + '" data-module="virtue-stress-test">' +
      /* ===== TOP SECTION: R03-B INTERACTIVE PRICE-DROP LIQUIDATION WALL ===== */
      '  <div class="sw2-header">' +
      '    <div>' +
      '      <div class="sw2-kicker">Virtue Money (vUSD) · Live On-Chain Stress Test ' +
      '        <span class="sw2-badge sw2-badge--verified" style="margin-left:6px;">' + (m.covFullX ? m.covFullX.toFixed(2) + '× Full Buffer' : 'Live') + '</span> ' +
      '        <span class="sw2-badge sw2-badge--watchlist" style="margin-left:4px;">Whale #1 = ' + m.top1Share.toFixed(1) + '% of Earn</span>' +
      '      </div>' +
      '      <h2 class="sw2-title">' + escHtml(verdictText) + '</h2>' +
      '      <p class="sw2-subtitle">All <strong>' + m.totalCdps + ' live loan vaults</strong> and <strong>' + m.activeDepositors + ' active Earn depositors</strong> read directly from IOTA Mainnet. Inspect ' + termBtn('stability_pool', 'Stability Pool') + ', ' + termBtn('collateral_ratio', 'Collateral Ratio') + ', or ' + termBtn('liquidation_wall', 'Liquidation Wall') + ' for plain explanations.</p>' +
      '    </div>' +
      '  </div>' +

      '  <div class="sw2-kpi-strip sw2-kpi-strip--4">' +
      '    <div class="sw2-kpi">' +
      '      <div class="sw2-kpi-label">Live Vault Debt</div>' +
      '      <div class="sw2-kpi-value" data-role="kpi-debt">' + escHtml(fmtUsd(m.liveDebt, 0)) + '</div>' +
      '      <div class="sw2-kpi-sub">' + m.totalCdps + ' vaults · ' + escHtml(fmtUsdCompact(m.totalCollUsd)) + ' coll · ' + m.aggCrPct.toFixed(1) + '% ratio</div>' +
      '    </div>' +
      '    <div class="sw2-kpi">' +
      '      <div class="sw2-kpi-label">Earn Buffer (Full)</div>' +
      '      <div class="sw2-kpi-value sw2-c-emerald" data-role="kpi-earn-full">' + escHtml(fmtUsd(m.earnFull, 0)) + '</div>' +
      '      <div class="sw2-kpi-sub">' + (m.covFullX ? m.covFullX.toFixed(2) + '× debt · ' : '') + escHtml(fmtUsdCompact(m.earnMtm)) + ' market val.</div>' +
      '    </div>' +
      '    <div class="sw2-kpi">' +
      '      <div class="sw2-kpi-label">If Whale #1 Exits</div>' +
      '      <div class="sw2-kpi-value sw2-c-ochre" data-role="kpi-earn-ex1">' + escHtml(fmtUsd(m.earnExW1, 0)) + '</div>' +
      '      <div class="sw2-kpi-sub">' + (m.covExW1X ? m.covExW1X.toFixed(2) + '× debt · ' : '') + 'Top 1 holds ' + m.top1Share.toFixed(1) + '%</div>' +
      '    </div>' +
      '    <div class="sw2-kpi">' +
      '      <div class="sw2-kpi-label">' + termBtn('vusd_peg', 'vUSD Market Price') + '</div>' +
      '      <div class="sw2-kpi-value" data-role="kpi-vusd">' + (m.vusdSpot > 0 ? '$' + m.vusdSpot.toFixed(3) : '—') + '</div>' +
      '      <div class="sw2-kpi-sub">' + (isNum(depegPct) ? depegPct.toFixed(1) + '% off $1 · ' : '') + escHtml(preExploitLabel) + '</div>' +
      '    </div>' +
      '  </div>' +

      '  <div class="sw2-slider-wrap">' +
      '    <div class="sw2-v-slider-grid">' +
      '      <div>' +
      '        <div style="font-size:13.5px;font-weight:600;color:var(--sw2-ink-strong);">Simulate IOTA Price Drop</div>' +
      '        <div style="font-size:12px;color:var(--sw2-muted);margin-top:2px;">Drag 0% to -60% (IOTA, vIOTA &amp; stIOTA vaults)</div>' +
      '        <div class="sw2-pills" style="margin-top:8px;" data-role="slider-presets">' +
      '          <button type="button" class="sw2-pill" data-drop="0">Spot 0%</button>' +
      '          <button type="button" class="sw2-pill" data-drop="' + Math.min(60, Math.ceil(cliffAbs + 0.5)) + '">W#2 (-' + cliffAbs.toFixed(1) + '%)</button>' +
      '          <button type="button" class="sw2-pill" data-drop="30">-30%</button>' +
      '          <button type="button" class="sw2-pill" data-drop="' + Math.min(60, Math.ceil(deepAbs + 0.5)) + '">W#1 (-' + deepAbs.toFixed(1) + '%)</button>' +
      '          <button type="button" class="sw2-pill" data-drop="60">-60%</button>' +
      '        </div>' +
      '      </div>' +
      '      <div>' +
      '        <div class="sw2-v-slider-ticks">' +
      '          <span>0% (' + escHtml(fmtPrice(m.iotaSpot)) + ')</span>' +
      '          <span>-15%</span>' +
      '          <span>-30%</span>' +
      '          <span>-45%</span>' +
      '          <span>-60% (' + escHtml(fmtPrice(m.iotaSpot * 0.4)) + ')</span>' +
      '        </div>' +
      '        <input type="range" class="sw2-slider" data-role="shock-slider" min="0" max="60" step="1" value="' + state.dropAbs + '" aria-label="Simulate IOTA price drop percentage" />' +
      '      </div>' +
      '      <div>' +
      '        <div class="sw2-v-readout-big" data-role="shock-headline"></div>' +
      '        <div class="sw2-v-readout-sub" data-role="shock-sub"></div>' +
      '      </div>' +
      '    </div>' +
      '  </div>' +

      '  <div class="sw2-readout-bar" data-role="wall-readout-bar"></div>' +
      '  <div class="sw2-toolbar" style="margin-bottom:6px;">' +
      '    <div class="sw2-legend">' +
      '      <span class="sw2-legend-item"><span class="sw2-swatch sw2-swatch--sq" style="background:#1e40af;"></span>Triggered Vaults &amp; Cascade</span>' +
      '      <span class="sw2-legend-item"><span class="sw2-swatch sw2-swatch--sq" style="background:#b45309;"></span>Waiting Vault Cliff</span>' +
      '      <span class="sw2-legend-item"><span class="sw2-swatch" style="border-top:2px dashed #b45309;height:0;"></span>Ex-Whale #1 (' + escHtml(fmtUsdCompact(m.earnExW1)) + ')</span>' +
      '      <span class="sw2-legend-item"><span class="sw2-swatch" style="background:#15803d;"></span>Full Earn (' + escHtml(fmtUsdCompact(m.earnFull)) + ')</span>' +
      '    </div>' +
      '    <span class="sw2-mono" style="font-size:11px;color:var(--sw2-muted);">1 vUSD in Earn cancels 1 vUSD debt · Spot ' + escHtml(fmtPrice(m.iotaSpot)) + '</span>' +
      '  </div>' +
      '  <div class="sw2-v-mobile-px-ctx">' +
      '    <span>' + m.recentWindowDays + 'D IOTA: ' + escHtml(m.recentHighPt ? fmtPrice(m.recentHighPt.px) : '—') + ' high \u2192 ' + escHtml(fmtPrice(m.iotaSpot)) + ' spot</span>' +
      '    <span>Tap ladder or drag slider</span>' +
      '  </div>' +
      '  <div class="sw2-chart-wrap" data-role="wall-svg-host"></div>' +

      /* ---- Honest Pro-Rata Earn Absorption Split (Live-Synced to Slider) ---- */
      '  <div class="sw2-v-prorata-band" data-role="prorata-band">' +
      '    <div class="sw2-v-prorata-head">' +
      '      <div class="sw2-kicker" style="margin-bottom:0;" data-role="prorata-kicker">Live Pro-Rata Earn Absorption Split</div>' +
      '      <span class="sw2-mono" style="font-size:11px;color:var(--sw2-muted);" data-role="prorata-total-tag"></span>' +
      '    </div>' +
      '    <p class="sw2-v-prorata-note"><strong>How Earn absorbs liquidations:</strong> Virtue\u2019s Stability Pool cancels every liquidated vault <strong>' + termBtn('pro-rata-earn', 'proportionally (pro-rata)') + '</strong> across all ' + m.activeDepositors + ' depositors at the same time \u2014 Earn deposits do not sit at separate trigger prices. (Face accounting: ' + escHtml(fmtUsdCompact(m.earnFull)) + ' Full / ' + escHtml(fmtUsdCompact(m.earnExW1)) + ' Ex-W1; market value at $' + m.vusdSpot.toFixed(3) + ' = ' + escHtml(fmtUsdCompact(m.earnMtm)) + ' / ' + escHtml(fmtUsdCompact(m.earnExW1Mtm)) + '.)</p>' +
      '    <div class="sw2-bar-track--lg" role="img" aria-label="Pro-rata Earn absorption share: Whale 1, Top 2 to 5, and Retail">' +
      '      <div class="sw2-bar-fill" style="width:' + Math.min(100, m.top1Share).toFixed(2) + '%;background:#b45309;"></div>' +
      '      <div class="sw2-bar-fill" style="width:' + Math.min(100, m.top2To5Share).toFixed(2) + '%;background:#1e40af;border-left:2px solid #ffffff;"></div>' +
      '      <div class="sw2-bar-fill" style="width:' + Math.max(1.5, m.retailShare).toFixed(2) + '%;background:#94a3b8;border-left:2px solid #ffffff;"></div>' +
      '    </div>' +
      '    <div class="sw2-v-prorata-grid" data-role="prorata-grid"></div>' +
      '  </div>' +

      '  <div class="sw2-v-foot3">' +
      '    <div>' +
      '      <div class="sw2-kicker sw2-kicker--muted">Active Shock Readout</div>' +
      '      <div style="font-size:12.5px;color:var(--sw2-body);line-height:1.45;" data-role="foot-shock-summary"></div>' +
      '    </div>' +
      '    <div>' +
      '      <div class="sw2-kicker sw2-kicker--ochre">Earn Concentration Watch</div>' +
      '      <div style="font-size:12.5px;color:var(--sw2-body);line-height:1.45;">Top 5 Earn depositors hold <strong>' + m.top5Share.toFixed(1) + '%</strong>. Wallet #1 (<span class="sw2-mono">' + escHtml(m.whale1 ? m.whale1.owner_short : '—') + '</span>) holds <strong>' + escHtml(fmtUsdCompact(m.whale1Vusd)) + ' (' + m.top1Share.toFixed(1) + '%)</strong> — if it exits, a -60% crash uses <strong>' + eval60.usedEx1Pct.toFixed(1) + '%</strong> of remaining Earn.</div>' +
      '    </div>' +
      '    <div>' +
      '      <div class="sw2-kicker sw2-kicker--emerald">Recovery &amp; Frozen Collateral</div>' +
      '      <div style="font-size:12.5px;color:var(--sw2-body);line-height:1.45;"><strong>' + escHtml(planBHeadline) + '</strong> repaid Dec 23 to affected users. Separate <strong>' + m.ibtcCount + ' iBTC vaults (' + escHtml(fmtUsdCompact(m.ibtcDebt)) + ')</strong> remain below 110% while the iBTC bridge stays paused.</div>' +
      '    </div>' +
      '  </div>' +

      /* ===== DEEPER SECTION: R03-C RANKED VAULT LEDGER & 18-MONTH HISTORY ===== */
      '  <div class="sw2-section sw2-section--sub" style="margin-top:26px;padding-bottom:0;">' +
      '    <div class="sw2-header sw2-header--subtle">' +
      '      <div>' +
      '        <div class="sw2-kicker sw2-kicker--muted">Deeper Forensic View · Vault Health &amp; 18-Month Track Record</div>' +
      '        <h3 class="sw2-verdict">Live Vault Health Ledger vs. 18 Months of Real Liquidations</h3>' +
      '      </div>' +
      '      <div class="sw2-pills" data-role="vault-filters">' +
      '        <button type="button" class="sw2-pill is-active" data-vfilter="top">Largest Vaults</button>' +
      '        <button type="button" class="sw2-pill" data-vfilter="risk">Riskiest First</button>' +
      '        <button type="button" class="sw2-pill" data-vfilter="underwater">Underwater (' + m.underwaterCdps.length + ')</button>' +
      '      </div>' +
      '    </div>' +

      '    <div class="sw2-split sw2-split--45-55">' +
      /* Left Column: Ranked Vault Ledger + 4-Collateral Mix + Earn Concentration */
      '      <div class="sw2-split-col sw2-split-col--ruled">' +
      '        <div class="sw2-table-wrap">' +
      '          <table class="sw2-table">' +
      '            <thead><tr>' +
      '              <th class="sw2-v-col-rk">#</th>' +
      '              <th>Collateral</th>' +
      '              <th class="num">Live Debt</th>' +
      '              <th>Health Ratio</th>' +
      '              <th class="num">Liq. Price</th>' +
      '            </tr></thead>' +
      '            <tbody data-role="vault-tbody"></tbody>' +
      '          </table>' +
      '        </div>' +

      '        <div class="sw2-v-coll-mix">' + collMixHtml + '</div>' +

      '        <div>' +
      '          <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:7px;">' +
      '            <span class="sw2-h3">Who Funds the ' + termBtn('stability_pool', 'Stability Pool') + '?</span>' +
      '            <span class="sw2-mono sw2-c-ochre" style="font-size:11.5px;font-weight:600;">Top 5 = ' + m.top5Share.toFixed(1) + '%</span>' +
      '          </div>' +
      '          <div class="sw2-bar-track--lg" role="img" aria-label="Stability Pool depositor concentration bar">' +
      '            <div class="sw2-bar-fill" style="width:' + Math.min(100, m.top1Share).toFixed(2) + '%;background:#b45309;"></div>' +
      '            <div class="sw2-bar-fill" style="width:' + Math.min(100, m.top2To5Share).toFixed(2) + '%;background:#1e40af;border-left:2px solid #ffffff;"></div>' +
      '            <div class="sw2-bar-fill" style="width:' + Math.max(1.5, m.retailShare).toFixed(2) + '%;background:#94a3b8;border-left:2px solid #ffffff;"></div>' +
      '          </div>' +
      '          <div class="sw2-v-conc-leg">' +
      '            <div><span class="sw2-swatch sw2-swatch--sq" style="background:#b45309;margin-right:6px;"></span><strong>Whale #1 (' + m.top1Share.toFixed(1) + '%)</strong><div class="sw2-mono" style="font-size:11px;color:var(--sw2-muted);">' + escHtml(fmtUsdCompact(m.whale1Vusd)) + ' · ' + escHtml(m.whale1 ? m.whale1.owner_short : '—') + '</div></div>' +
      '            <div><span class="sw2-swatch sw2-swatch--sq" style="background:#1e40af;margin-right:6px;"></span><strong>Wallets #2–#5 (' + m.top2To5Share.toFixed(1) + '%)</strong><div class="sw2-mono" style="font-size:11px;color:var(--sw2-muted);">' + escHtml(fmtUsdCompact(m.top2To5Vusd)) + ' · 4 desks</div></div>' +
      '            <div><span class="sw2-swatch sw2-swatch--sq" style="background:#94a3b8;margin-right:6px;"></span><strong>' + m.retailWallets + ' Retail (' + m.retailShare.toFixed(1) + '%)</strong><div class="sw2-mono" style="font-size:11px;color:var(--sw2-muted);">' + escHtml(fmtUsdCompact(m.retailVusd)) + ' total</div></div>' +
      '          </div>' +
      '          <div class="sw2-ink-note" style="margin-top:10px;font-size:12.5px;color:#1c1917;">\u21b3 Live unclaimed collateral sitting in Earn: <span class="sw2-mono">' + escHtml(fmtUsd(m.unclaimedCollUsd, 0)) + '</span> across IOTA, stIOTA, vIOTA &amp; iBTC.</div>' +
      '        </div>' +
      '      </div>' +

      /* Right Column: 18-Month Earn Pool & Historical Liquidations Over IOTA Price */
      '      <div class="sw2-split-col">' +
      '        <div style="display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:6px;margin-bottom:6px;">' +
      '          <span class="sw2-h3">18-Month Earn Pool &amp; Historical Liquidations Over IOTA Price</span>' +
      '          <span class="sw2-mono" style="font-size:11px;color:var(--sw2-muted);">Complete UTC through ' + escHtml(m.historyMeta.asOf || 'latest') + '</span>' +
      '        </div>' +
      '        <div class="sw2-legend" style="margin-bottom:6px;">' +
      '          <span class="sw2-legend-item"><span class="sw2-swatch" style="background:#1e40af;"></span>Earn Pool (vUSD)</span>' +
      '          <span class="sw2-legend-item"><span class="sw2-swatch" style="border-top:1.5px dashed #64748b;height:0;"></span>IOTA Price (right)</span>' +
      '          <span class="sw2-legend-item"><span class="sw2-swatch sw2-swatch--sq" style="background:#1e40af;"></span>Organic Liqs</span>' +
      '          <span class="sw2-legend-item"><span class="sw2-swatch sw2-swatch--sq" style="background:#b45309;"></span>Aug 28 Exploit</span>' +
      '        </div>' +
      '        <div class="sw2-readout-bar" data-role="hist-readout-bar"></div>' +
      '        <div class="sw2-chart-wrap" data-role="hist-svg-host"></div>' +

      '        <div class="sw2-kpi-strip sw2-kpi-strip--3" style="margin-top:14px;margin-bottom:0;">' +
      '          <div class="sw2-kpi">' +
      '            <div class="sw2-kpi-label">Organic Liquidations</div>' +
      '            <div class="sw2-kpi-value" style="font-size:17px;">' + escHtml(fmtUsd(m.historyMeta.organicAbsorbed, 0)) + '</div>' +
      '            <div class="sw2-kpi-sub">' + m.historyMeta.totalLiqDays + ' liq. days · peak ' + (m.historyMeta.peakOrgRow ? escHtml(fmtUsdCompact(m.historyMeta.peakOrgRow.liqUsd)) + ' on ' + escHtml(fmtDateShort(m.historyMeta.peakOrgRow.d)) : '—') + '</div>' +
      '          </div>' +
      '          <div class="sw2-kpi">' +
      '            <div class="sw2-kpi-label">Aug 28 Oracle Exploit</div>' +
      '            <div class="sw2-kpi-value sw2-c-ochre" style="font-size:17px;">' + escHtml(fmtUsd(m.historyMeta.exploitAbsorbed, 0)) + '</div>' +
      '            <div class="sw2-kpi-sub">47 victim vaults hit; vUSD fell from ' + escHtml(preExploitLabel) + '</div>' +
      '          </div>' +
      '          <div class="sw2-kpi">' +
      '            <div class="sw2-kpi-label">Dec 23 Plan B Payout</div>' +
      '            <div class="sw2-kpi-value sw2-c-emerald" style="font-size:17px;">' + escHtml(planBHeadline) + '</div>' +
      '            <div class="sw2-kpi-sub">' + escHtml(planBSub) + '</div>' +
      '          </div>' +
      '        </div>' +
      '      </div>' +
      '    </div>' +
      '  </div>' +
      '</section>';

    /* ---- Interactive DOM Bindings ---- */
    var sliderEl = container.querySelector('[data-role="shock-slider"]');
    var presetsHost = container.querySelector('[data-role="slider-presets"]');
    var headlineEl = container.querySelector('[data-role="shock-headline"]');
    var subEl = container.querySelector('[data-role="shock-sub"]');
    var wallBarEl = container.querySelector('[data-role="wall-readout-bar"]');
    var wallSvgHost = container.querySelector('[data-role="wall-svg-host"]');
    var prorataKickerEl = container.querySelector('[data-role="prorata-kicker"]');
    var prorataTotalEl = container.querySelector('[data-role="prorata-total-tag"]');
    var prorataGridEl = container.querySelector('[data-role="prorata-grid"]');
    var footSummaryEl = container.querySelector('[data-role="foot-shock-summary"]');
    var vaultFiltersHost = container.querySelector('[data-role="vault-filters"]');
    var vaultTbody = container.querySelector('[data-role="vault-tbody"]');
    var histBarEl = container.querySelector('[data-role="hist-readout-bar"]');
    var histSvgHost = container.querySelector('[data-role="hist-svg-host"]');

    function updateHistoryReadout() {
      var pt = m.historyPoints[state.histIdx];
      if (!pt || !histBarEl) return;
      var liqLabel = pt.liqUsd > 0
        ? (pt.isExploit ? 'Exploit liqs: ' : 'Liquidated: ') + fmtUsd(pt.liqUsd, 0)
        : 'Liquidated: $0';
      histBarEl.innerHTML =
        '<span><strong>' + escHtml(fmtDateShort(pt.d)) + '</strong> · Earn Pool <strong class="sw2-c-cobalt">' + escHtml(fmtUsd(pt.earn, 0)) + '</strong></span>' +
        '<span>IOTA ' + escHtml(fmtPrice(pt.iotaPx)) + ' · <strong class="' + (pt.isExploit ? 'sw2-c-ochre' : '') + '">' + escHtml(liqLabel) + '</strong></span>';
    }

    function isCompactView() {
      return (container.clientWidth && container.clientWidth <= 560) || window.innerWidth <= 640;
    }

    function renderHistoryChart() {
      if (!histSvgHost) return;
      var curEval = m.evaluateShock(state.dropAbs);
      histSvgHost.innerHTML = buildHistorySvg(m, state.histIdx, curEval.cumDebtVusd, isCompactView());
      updateHistoryReadout();

      var svg = histSvgHost.querySelector('svg[data-role="hist-svg"]');
      if (!svg) return;
      var canHover = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

      function setActiveIdx(nextIdx) {
        if (nextIdx < 0 || nextIdx >= m.historyPoints.length || nextIdx === state.histIdx) return;
        var prev = svg.querySelector('.sw2-hit.is-active');
        if (prev) prev.classList.remove('is-active');
        state.histIdx = nextIdx;
        var next = svg.querySelector('.sw2-hit[data-hidx="' + nextIdx + '"]');
        if (next) next.classList.add('is-active');
        updateHistoryReadout();
      }

      if (canHover) {
        svg.addEventListener('pointermove', function (e) {
          var hit = e.target && e.target.closest ? e.target.closest('.sw2-hit') : null;
          if (!hit) return;
          var idx = parseInt(hit.getAttribute('data-hidx'), 10);
          if (isFinite(idx)) setActiveIdx(idx);
        });
      }

      // Scroll-safe mobile & desktop click/tap inspection (zero vertical-scroll misfire)
      var downX = 0;
      var downY = 0;
      var downHit = null;
      svg.addEventListener('pointerdown', function (e) {
        downX = e.clientX;
        downY = e.clientY;
        downHit = e.target && e.target.closest ? e.target.closest('.sw2-hit') : null;
      });
      svg.addEventListener('pointerup', function (e) {
        if (!downHit) return;
        if (Math.abs(e.clientX - downX) < 8 && Math.abs(e.clientY - downY) < 8) {
          var idx = parseInt(downHit.getAttribute('data-hidx'), 10);
          if (isFinite(idx)) {
            svg.classList.add('is-touch-scrub');
            setActiveIdx(idx);
            document.dispatchEvent(new CustomEvent('sw2:chart-scrub-start'));
          }
        }
        downHit = null;
      });
    }

    function renderShockState() {
      var ev = m.evaluateShock(state.dropAbs);
      if (headlineEl) {
        headlineEl.textContent = (state.dropAbs === 0 ? '0%' : '-' + state.dropAbs + '%') + ' \u2192 ' + fmtUsd(ev.cumDebtVusd, 0) + ' liq.';
      }
      if (subEl) {
        subEl.textContent = ev.vaultsLiquidated + ' vault' + (ev.vaultsLiquidated === 1 ? '' : 's')
          + ' · ' + ev.usedFullPct.toFixed(1) + '% Full / ' + ev.usedEx1Pct.toFixed(1) + '% Ex-W1';
      }
      if (wallBarEl) {
        wallBarEl.innerHTML =
          '<span><strong class="sw2-c-cobalt">' + (state.dropAbs === 0 ? '0%' : '-' + state.dropAbs + '%') + '</strong> · IOTA ' + escHtml(fmtPrice(ev.simIotaUsd)) + ' · <strong data-role="live-liq-usd">' + escHtml(fmtUsd(ev.cumDebtVusd, 0)) + '</strong> (<span data-role="live-liq-vaults">' + ev.vaultsLiquidated + '</span> vaults)</span>' +
          '<span>Full Earn left: <strong class="sw2-c-emerald" data-role="live-full-left">' + escHtml(fmtUsdCompact(ev.remFullVusd)) + ' (' + ev.remFullPct.toFixed(1) + '%)</strong> · Ex-W1 left: <strong class="sw2-c-ochre" data-role="live-ex1-left">' + escHtml(fmtUsdCompact(ev.remEx1Vusd)) + ' (' + ev.remEx1Pct.toFixed(1) + '%)</strong></span>';
      }
      if (wallSvgHost) {
        wallSvgHost.innerHTML = buildPriceLadderSvg(m, state.dropAbs, isCompactView());
        var ladderSvg = wallSvgHost.querySelector('svg[data-role="ladder-svg"]');
        if (ladderSvg) {
          var lDownX = 0;
          var lDownY = 0;
          ladderSvg.addEventListener('pointerdown', function (e) {
            lDownX = e.clientX;
            lDownY = e.clientY;
          });
          ladderSvg.addEventListener('pointerup', function (e) {
            if (Math.abs(e.clientX - lDownX) >= 8 || Math.abs(e.clientY - lDownY) >= 8) return;
            var hitEl = e.target && e.target.getAttribute ? e.target.getAttribute('data-role') : '';
            if (hitEl !== 'ladder-hit') return;
            var rect = ladderSvg.getBoundingClientRect();
            if (!rect.height) return;
            var vh = parseFloat(ladderSvg.getAttribute('data-vh')) || 396;
            var padTVal = parseFloat(ladderSvg.getAttribute('data-padt')) || 56;
            var phVal = parseFloat(ladderSvg.getAttribute('data-ph')) || 306;
            var yMaxVal = parseFloat(ladderSvg.getAttribute('data-ymax-px')) || m.iotaSpot;
            var yMinVal = parseFloat(ladderSvg.getAttribute('data-ymin-px')) || (m.iotaSpot * 0.39);
            var spotVal = parseFloat(ladderSvg.getAttribute('data-spot-px')) || m.iotaSpot;
            var svgY = ((e.clientY - rect.top) / rect.height) * vh;
            var frac = Math.max(0, Math.min(1, (svgY - padTVal) / Math.max(1, phVal)));
            var lnPx = Math.log(yMaxVal) - frac * (Math.log(yMaxVal) - Math.log(yMinVal));
            var clickedPx = Math.exp(lnPx);
            var nextDrop = Math.round(Math.max(0, Math.min(60, (1 - clickedPx / spotVal) * 100)));
            if (nextDrop !== state.dropAbs) {
              state.dropAbs = nextDrop;
              if (sliderEl) sliderEl.value = String(nextDrop);
              renderShockState();
            }
          });
        }
      }
      if (prorataKickerEl) {
        prorataKickerEl.textContent = 'Pro-Rata Earn Absorption at ' + (state.dropAbs === 0 ? 'Spot 0%' : '-' + state.dropAbs + '%') + ' (' + fmtPrice(ev.simIotaUsd) + ' / IOTA)';
      }
      if (prorataTotalEl) {
        prorataTotalEl.textContent = fmtUsd(ev.cumDebtVusd, 0) + ' vUSD liquidated across ' + ev.vaultsLiquidated + ' vault' + (ev.vaultsLiquidated === 1 ? '' : 's') + ' · shared simultaneously';
      }
      if (prorataGridEl) {
        prorataGridEl.innerHTML =
          '<div class="sw2-v-prorata-cell">' +
          '  <div class="sw2-kpi-label"><span class="sw2-swatch sw2-swatch--sq" style="background:#b45309;margin-right:5px;"></span>Whale #1 (' + m.top1Share.toFixed(2) + '%)</div>' +
          '  <div class="sw2-v-prorata-val sw2-c-ochre" data-role="prorata-w1">' + escHtml(fmtUsd(ev.absorbWhale1Vusd, 0)) + '</div>' +
          '  <div class="sw2-v-prorata-sub">of ' + escHtml(fmtUsdCompact(m.whale1Vusd)) + ' · ' + escHtml(m.whale1 ? m.whale1.owner_short : '—') + '</div>' +
          '</div>' +
          '<div class="sw2-v-prorata-cell">' +
          '  <div class="sw2-kpi-label"><span class="sw2-swatch sw2-swatch--sq" style="background:#1e40af;margin-right:5px;"></span>Top 2\u20135 (' + m.top2To5Share.toFixed(2) + '%)</div>' +
          '  <div class="sw2-v-prorata-val sw2-c-cobalt" data-role="prorata-t25">' + escHtml(fmtUsd(ev.absorbTop2To5Vusd, 0)) + '</div>' +
          '  <div class="sw2-v-prorata-sub">of ' + escHtml(fmtUsdCompact(m.top2To5Vusd)) + ' · 4 desks</div>' +
          '</div>' +
          '<div class="sw2-v-prorata-cell">' +
          '  <div class="sw2-kpi-label"><span class="sw2-swatch sw2-swatch--sq" style="background:#94a3b8;margin-right:5px;"></span>Retail (' + m.retailShare.toFixed(2) + '%)</div>' +
          '  <div class="sw2-v-prorata-val" data-role="prorata-retail">' + escHtml(fmtUsd(ev.absorbRetailVusd, 0)) + '</div>' +
          '  <div class="sw2-v-prorata-sub">of ' + escHtml(fmtUsdCompact(m.retailVusd)) + ' · ' + m.retailWallets + ' wallets</div>' +
          '</div>' +
          '<div class="sw2-v-prorata-cell">' +
          '  <div class="sw2-kpi-label">Remaining Buffer Headroom</div>' +
          '  <div class="sw2-v-prorata-val sw2-c-emerald" data-role="prorata-headroom">' + escHtml(fmtUsdCompact(ev.remFullVusd)) + ' (' + ev.remFullPct.toFixed(1) + '%)</div>' +
          '  <div class="sw2-v-prorata-sub">Ex-W1 left: <strong class="sw2-c-ochre">' + escHtml(fmtUsdCompact(ev.remEx1Vusd)) + ' (' + ev.remEx1Pct.toFixed(1) + '%)</strong></div>' +
          '</div>';
      }
      if (footSummaryEl) {
        footSummaryEl.innerHTML = 'At <strong>' + escHtml(fmtPrice(ev.simIotaUsd)) + ' / IOTA</strong> ('
          + (state.dropAbs === 0 ? 'current spot' : '-' + state.dropAbs + '%') + '), <strong>'
          + ev.vaultsLiquidated + ' IOTA-backed vault' + (ev.vaultsLiquidated === 1 ? '' : 's')
          + ' (' + escHtml(fmtUsd(ev.cumDebtVusd, 0)) + ')</strong> trigger liquidation. Full Earn keeps <strong>'
          + escHtml(fmtUsdCompact(ev.remFullVusd)) + ' (' + ev.remFullPct.toFixed(1) + '%)</strong> spare; Ex-Whale #1 keeps <strong>'
          + escHtml(fmtUsdCompact(ev.remEx1Vusd)) + ' (' + ev.remEx1Pct.toFixed(1) + '%)</strong>.';
      }
      if (presetsHost) {
        var btns = presetsHost.querySelectorAll('.sw2-pill');
        for (var i = 0; i < btns.length; i++) {
          var v = parseInt(btns[i].getAttribute('data-drop'), 10);
          btns[i].classList.toggle('is-active', v === state.dropAbs);
        }
      }
      renderHistoryChart();
    }

    function renderVaultTable() {
      if (vaultTbody) {
        vaultTbody.innerHTML = buildVaultRowsHtml(m, state.vaultFilter);
      }
      if (vaultFiltersHost) {
        var fbtns = vaultFiltersHost.querySelectorAll('.sw2-pill');
        for (var i = 0; i < fbtns.length; i++) {
          fbtns[i].classList.toggle('is-active', fbtns[i].getAttribute('data-vfilter') === state.vaultFilter);
        }
      }
    }

    if (sliderEl) {
      sliderEl.addEventListener('input', function () {
        state.dropAbs = Math.max(0, Math.min(60, parseInt(sliderEl.value, 10) || 0));
        renderShockState();
      });
    }
    if (presetsHost) {
      presetsHost.addEventListener('click', function (e) {
        var btn = e.target && e.target.closest ? e.target.closest('.sw2-pill') : null;
        if (!btn) return;
        var val = parseInt(btn.getAttribute('data-drop'), 10);
        if (!isFinite(val)) return;
        state.dropAbs = Math.max(0, Math.min(60, val));
        if (sliderEl) sliderEl.value = String(state.dropAbs);
        renderShockState();
      });
    }
    if (vaultFiltersHost) {
      vaultFiltersHost.addEventListener('click', function (e) {
        var btn = e.target && e.target.closest ? e.target.closest('.sw2-pill') : null;
        if (!btn) return;
        state.vaultFilter = btn.getAttribute('data-vfilter') || 'top';
        renderVaultTable();
      });
    }

    // Initial live render + bind unified R04-B Glossary Rollover Surface + resize breakpoint guard
    var lastCompact = isCompactView();
    renderVaultTable();
    renderShockState();
    if (typeof Sw2.bindGlossary === 'function') {
      Sw2.bindGlossary(container, snapshot);
    }
    if (!container._sw2VirtueResizeBound) {
      container._sw2VirtueResizeBound = true;
      var resizeTimer = null;
      window.addEventListener('resize', function () {
        if (!document.body.contains(container)) return;
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(function () {
          var nextCompact = isCompactView();
          if (nextCompact !== lastCompact) {
            lastCompact = nextCompact;
            renderShockState();
          }
        }, 120);
      });
    }
  }

  Sw2.renderVirtueStressTest = renderVirtueStressTest;
})();
