/* IOTA Analyzer — Pure Inline SVG Chart Engine (Swiss Technical Editorial)
 * Zero external charting libraries · 100% vector crisp · tabular-nums
 * Strict invariants:
 *   - All native token amounts strictly in IOTA.
 *   - Complete 24h UTC days only across all charts and sparklines.
 *   - Universal 2-letter UTC weekday tags (EN & DE) on every daily/epoch tooltip.
 */
(function (global) {
  'use strict';

  const WEEKDAYS_EN = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
  const WEEKDAYS_DE = ['SO', 'MO', 'DI', 'MI', 'DO', 'FR', 'SA'];

  function escAttr(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function escText(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function getWeekdayTag(isoDate, lang) {
    if (!isoDate || String(isoDate).length < 10) return '';
    const s = String(isoDate).slice(0, 10);
    const parts = s.split('-');
    if (parts.length !== 3) return '';
    const y = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10);
    const d = parseInt(parts[2], 10);
    if (Number.isNaN(y) || Number.isNaN(m) || Number.isNaN(d)) return '';
    const dt = new Date(Date.UTC(y, m - 1, d));
    const arr = lang === 'de' ? WEEKDAYS_DE : WEEKDAYS_EN;
    return arr[dt.getUTCDay()] || '';
  }

  function formatDateWithWeekday(isoDate, lang) {
    if (!isoDate) return '—';
    const d = String(isoDate).slice(0, 10);
    const wd = getWeekdayTag(d, lang);
    return wd ? d + ' (' + wd + ') · UTC' : d + ' · UTC';
  }

  function formatDateWithWeekdayShort(isoDate, lang) {
    if (!isoDate) return '—';
    const d = String(isoDate).slice(0, 10);
    const wd = getWeekdayTag(d, lang);
    return wd ? d + ' (' + wd + ')' : d;
  }

  function niceCeiling(maxVal) {
    if (!maxVal || maxVal <= 0) return 10;
    const exp = Math.floor(Math.log10(maxVal));
    const base = Math.pow(10, exp);
    const frac = maxVal / base;
    let nice;
    if (frac <= 1.2) nice = 1.2;
    else if (frac <= 1.5) nice = 1.5;
    else if (frac <= 2) nice = 2;
    else if (frac <= 2.5) nice = 2.5;
    else if (frac <= 3) nice = 3;
    else if (frac <= 4) nice = 4;
    else if (frac <= 5) nice = 5;
    else if (frac <= 6) nice = 6;
    else if (frac <= 8) nice = 8;
    else nice = 10;
    return nice * base;
  }

  function niceCeilingDiv4(maxVal) {
    if (!maxVal || maxVal <= 0) return 40;
    const exp = Math.floor(Math.log10(maxVal));
    const base = Math.pow(10, exp);
    const frac = maxVal / base;
    let nice;
    if (frac <= 1.2) nice = 1.2;
    else if (frac <= 1.6) nice = 1.6;
    else if (frac <= 2) nice = 2;
    else if (frac <= 2.4) nice = 2.4;
    else if (frac <= 3.2) nice = 3.2;
    else if (frac <= 4) nice = 4;
    else if (frac <= 6) nice = 6;
    else if (frac <= 8) nice = 8;
    else nice = 10;
    return nice * base;
  }

  function niceCeilingDiv3(rawMax) {
    if (!Number.isFinite(rawMax) || rawMax <= 0) return 3;
    const rawStep = rawMax / 3;
    const exp = Math.floor(Math.log10(rawStep));
    const mag = Math.pow(10, exp);
    const norm = rawStep / mag;
    const niceNorm =
      norm <= 1 ? 1 :
      norm <= 1.5 ? 1.5 :
      norm <= 2 ? 2 :
      norm <= 2.5 ? 2.5 :
      norm <= 3 ? 3 :
      norm <= 4 ? 4 :
      norm <= 5 ? 5 :
      norm <= 6 ? 6 :
      norm <= 7.5 ? 7.5 :
      norm <= 8 ? 8 : 10;
    return Number((niceNorm * mag * 3).toPrecision(12));
  }

  function niceCeilingSteps(rawMax, steps) {
    return steps === 3 ? niceCeilingDiv3(rawMax) : niceCeilingDiv4(rawMax);
  }

  function getChartBp(opts) {
    if (opts && opts.mobile === true) return 'mob';
    if (opts && opts.mobile === false) return 'desk';
    const vw = (typeof window !== 'undefined' && window.innerWidth) ? window.innerWidth : 1200;
    if (vw <= 640) return 'mob';
    if (vw <= 900) return 'mid';
    return 'desk';
  }

  function isMobileViewport(opts) {
    if (opts && opts.mobile != null) return Boolean(opts.mobile);
    return getChartBp(opts) === 'mob';
  }

  function getChartViewport(opts, preset) {
    const p = preset || {};
    const mobile = isMobileViewport(opts);
    const vw = (typeof window !== 'undefined' && window.innerWidth) ? window.innerWidth : 1200;
    if (!mobile) {
      const w = p.deskW != null ? p.deskW : 1080;
      const h = p.deskH != null ? p.deskH : 268;
      const padL = p.deskPadL != null ? p.deskPadL : 64;
      const padR = p.deskPadR != null ? p.deskPadR : 26;
      const padT = p.deskPadT != null ? p.deskPadT : 28;
      const padB = p.deskPadB != null ? p.deskPadB : 34;
      return {
        mobile: false,
        bp: getChartBp(opts),
        w: w,
        h: h,
        padL: padL,
        padR: padR,
        padT: padT,
        padB: padB,
        plotW: w - padL - padR,
        plotH: h - padT - padB,
        fsAxis: 10.5,
        fsMeta: 10.5,
        xMaxTicks: p.deskXTicks != null ? p.deskXTicks : 7,
        ySteps: p.deskYSteps != null ? p.deskYSteps : 4,
        showInlineBarLabels: true,
        showRightBadgeLane: true,
        insetY: false,
        strokeBoost: 1
      };
    }
    const cw = (opts && opts.containerWidth) ? Number(opts.containerWidth) : (vw - 32);
    const w = Math.round(Math.max(304, Math.min(396, cw || 358)));
    const insetY = p.mobInsetY !== false;
    const padL = p.mobPadL != null ? p.mobPadL : (insetY ? 8 : 44);
    const padR = p.mobPadR != null ? p.mobPadR : (insetY ? 8 : (p.dualY ? 44 : 12));
    const padT = p.mobPadT != null ? p.mobPadT : (p.mobHeader ? 36 : 20);
    const padB = p.mobPadB != null ? p.mobPadB : 26;
    const h = p.mobH != null ? p.mobH : (p.dualY ? 248 : 234);
    return {
      mobile: true,
      bp: 'mob',
      w: w,
      h: h,
      padL: padL,
      padR: padR,
      padT: padT,
      padB: padB,
      plotW: w - padL - padR,
      plotH: h - padT - padB,
      fsAxis: 11.5,
      fsMeta: 11.5,
      xMaxTicks: p.mobXTicks != null ? p.mobXTicks : 4,
      ySteps: p.mobYSteps != null ? p.mobYSteps : 3,
      showInlineBarLabels: false,
      showRightBadgeLane: false,
      insetY: insetY,
      strokeBoost: 1.2
    };
  }

  function fmtIotaCompact(v, opts) {
    const o = typeof opts === 'boolean' ? { signed: opts } : (opts || {});
    const n = Number(v || 0);
    if (!Number.isFinite(n) || n === 0) return '0 IOTA';
    const sign = n < 0 ? '-' : (o.signed && n > 0 ? '+' : '');
    const abs = Math.abs(n);
    const maxDec = o.maxDec != null ? o.maxDec : (o.dec != null ? o.dec : 2);
    function trimDec(val, d) {
      return val.toFixed(d).replace(/(\.\d*?[1-9])0+$/, '$1').replace(/\.0+$/, '');
    }
    if (abs >= 1e9) return sign + trimDec(abs / 1e9, Math.min(2, maxDec)) + 'B IOTA';
    if (abs >= 1e6) return sign + trimDec(abs / 1e6, abs >= 100e6 ? 1 : Math.min(2, maxDec)) + 'M IOTA';
    if (abs >= 1e3) return sign + trimDec(abs / 1e3, abs >= 10e3 ? Math.min(1, maxDec) : Math.min(2, maxDec)) + 'K IOTA';
    if (abs < 1) {
      const dSub = o.maxDec != null ? o.maxDec : (abs < 0.001 ? 5 : 4);
      return sign + trimDec(abs, dSub) + ' IOTA';
    }
    if (abs < 10) return sign + trimDec(abs, Math.min(2, maxDec)) + ' IOTA';
    return sign + Math.round(abs).toLocaleString('en-US') + ' IOTA';
  }

  function truncText(str, maxChars) {
    const s = String(str == null ? '' : str);
    if (s.length <= maxChars) return s;
    return s.slice(0, Math.max(1, maxChars - 1)).trim() + '…';
  }

  function svgInsetYLabel(x, y, text, opts) {
    const o = opts || {};
    const anchor = o.anchor || 'start';
    const fill = o.fill || '#52525B';
    const fs = o.fs || 11.5;
    const fw = o.fw ? (' font-weight="' + o.fw + '"') : '';
    return '<text x="' + Number(x).toFixed(1) + '" y="' + (Number(y) - 4).toFixed(1) + '" text-anchor="' + anchor + '" font-family="IBM Plex Mono, monospace" font-size="' + fs + '"' + fw + ' fill="' + fill + '" paint-order="stroke" stroke="#FFFFFF" stroke-width="3.5" stroke-linejoin="round">' + escText(text) + '</text>';
  }

  function svgMobHeader(vp, leftText, rightText, opts) {
    const o = opts || {};
    const y = o.y != null ? o.y : 13;
    const fs = o.fs || vp.fsMeta || 11.5;
    const leftFill = o.leftFill || '#111827';
    const rightFill = o.rightFill || '#1E40AF';
    const maxTotalChars = Math.max(22, Math.floor((vp.plotW - 14) / 7.2));
    let lTxt = String(leftText || '');
    let rTxt = String(rightText || '');
    if (lTxt && rTxt && (lTxt.length + rTxt.length) > maxTotalChars) {
      const maxR = Math.min(rTxt.length, Math.floor(maxTotalChars * 0.48));
      const maxL = Math.max(10, maxTotalChars - maxR - 1);
      lTxt = truncText(lTxt, maxL);
      rTxt = truncText(rTxt, maxR);
    } else if (lTxt && !rTxt && lTxt.length > maxTotalChars) {
      lTxt = truncText(lTxt, maxTotalChars);
    } else if (!lTxt && rTxt && rTxt.length > maxTotalChars) {
      rTxt = truncText(rTxt, maxTotalChars);
    }
    let out = '';
    if (lTxt) {
      out += '<text x="' + (vp.padL + 2).toFixed(1) + '" y="' + Number(y).toFixed(1) + '" text-anchor="start" font-family="IBM Plex Mono, monospace" font-size="' + fs + '" font-weight="600" fill="' + leftFill + '">' + escText(lTxt) + '</text>';
    }
    if (rTxt) {
      out += '<text x="' + (vp.w - vp.padR - 2).toFixed(1) + '" y="' + Number(y).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="' + fs + '" font-weight="600" fill="' + rightFill + '">' + escText(rTxt) + '</text>';
    }
    return out;
  }

  function pickMobileXTicks(n, xFn, vp, minGapPx) {
    if (n <= 0) return [];
    if (n === 1) return [0];
    const maxLabels = (vp && vp.xMaxTicks) || 4;
    const gap = minGapPx || 74;
    const idxs = pickLabelIndices(n, Math.min(n, maxLabels));
    const out = [];
    for (let i = 0; i < idxs.length; i++) {
      const idx = idxs[i];
      const x = xFn(idx);
      if (!out.length) {
        out.push(idx);
      } else {
        const prevX = xFn(out[out.length - 1]);
        if (x - prevX >= gap) {
          out.push(idx);
        } else if (i === idxs.length - 1 && out.length > 1) {
          if (x - xFn(out[out.length - 2]) >= gap) {
            out[out.length - 1] = idx;
          }
        }
      }
    }
    return out;
  }

  function svgEdgeSafeXTick(x, y, label, vp, extra) {
    const o = extra || {};
    let anchor = o.anchor || 'middle';
    let tx = Number(x);
    if (vp && vp.mobile) {
      if (tx - vp.padL < 36) {
        anchor = 'start';
        tx = Math.max(vp.padL, tx - 2);
      } else if ((vp.w - vp.padR) - tx < 36) {
        anchor = 'end';
        tx = Math.min(vp.w - vp.padR, tx + 2);
      }
    }
    const fill = o.fill || '#6B7280';
    const fs = o.fs != null ? o.fs : (vp ? vp.fsAxis : 10.5);
    const fw = o.fw ? (' font-weight="' + o.fw + '"') : '';
    return '<text x="' + tx.toFixed(1) + '" y="' + Number(y).toFixed(1) + '" text-anchor="' + anchor + '" font-family="IBM Plex Mono, monospace" font-size="' + fs + '"' + fw + ' fill="' + fill + '">' + escText(label) + '</text>';
  }

  function swBoost(baseWidth, vp) {
    const mult = (vp && vp.strokeBoost) ? vp.strokeBoost : 1;
    return (Number(baseWidth) * mult).toFixed(2).replace(/\.?0+$/, '');
  }

  function fmtCompactAxis(v) {
    const abs = Math.abs(v);
    const sign = v < 0 ? '-' : '';
    if (abs >= 1e9) return sign + (abs / 1e9).toFixed(1).replace(/\.0$/, '') + 'B';
    if (abs >= 1e6) return sign + (abs / 1e6).toFixed(abs >= 10e6 ? 0 : 1).replace(/\.0$/, '') + 'M';
    if (abs >= 1e3) return sign + (abs / 1e3).toFixed(abs >= 10e3 ? 0 : 1).replace(/\.0$/, '') + 'K';
    if (abs > 0 && abs < 10) return sign + Number(abs.toFixed(2)).toString();
    return sign + Math.round(abs).toString();
  }

  function fmtUsdAxis(v) {
    if (v === 0) return '$0';
    return '$' + fmtCompactAxis(v);
  }

  function fmtUsdPeak(v) {
    const abs = Math.abs(v || 0);
    if (abs >= 1e6) return '$' + (abs / 1e6).toFixed(2) + 'M';
    if (abs >= 1e3) return '$' + (abs / 1e3).toFixed(1) + 'K';
    return '$' + Math.round(abs).toLocaleString('en-US');
  }

  function fmtSignedAxis(v) {
    if (v === 0) return '0';
    return (v > 0 ? '+' : '') + fmtCompactAxis(v);
  }

  function fmtDateAxis(dayStr, showYear) {
    if (!dayStr || dayStr.length < 10) return dayStr || '';
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const m = parseInt(dayStr.slice(5, 7), 10) - 1;
    const d = parseInt(dayStr.slice(8, 10), 10);
    const mon = months[m] || dayStr.slice(5, 7);
    if (showYear) {
      return mon + " '" + dayStr.slice(2, 4);
    }
    return mon + ' ' + String(d).padStart(2, '0');
  }

  function fmtInt(n) {
    return Math.round(n || 0).toLocaleString('en-US');
  }

  function fmtUsdExact(n) {
    return '$' + Math.round(n || 0).toLocaleString('en-US');
  }

  function fmtSignedUsd(n) {
    const r = Math.round(n || 0);
    const sign = r > 0 ? '+' : r < 0 ? '-' : '';
    return sign + '$' + Math.abs(r).toLocaleString('en-US');
  }

  function fmtIotaExact(n, dec) {
    const d = dec === undefined ? 0 : dec;
    return Number(n || 0).toLocaleString('en-US', {
      minimumFractionDigits: d,
      maximumFractionDigits: d
    }) + ' IOTA';
  }

  function fmtSignedIota(n, dec) {
    const d = dec === undefined ? 0 : dec;
    const val = Number(n || 0);
    const rounded = d === 0 ? Math.round(val) : Number(val.toFixed(d));
    const sign = rounded > 0 ? '+' : rounded < 0 ? '-' : '';
    return sign + Math.abs(rounded).toLocaleString('en-US', {
      minimumFractionDigits: d,
      maximumFractionDigits: d
    }) + ' IOTA';
  }

  function pickLabelIndices(n, maxLabels) {
    if (n <= 0) return [];
    if (n <= maxLabels) {
      const out = [];
      for (let i = 0; i < n; i++) out.push(i);
      return out;
    }
    const step = (n - 1) / (maxLabels - 1);
    const set = new Set();
    for (let k = 0; k < maxLabels; k++) {
      set.add(Math.round(k * step));
    }
    return Array.from(set).sort(function (a, b) { return a - b; });
  }

  function downsample(arr, maxPts) {
    if (!arr || arr.length <= maxPts) return arr || [];
    const out = [];
    const step = (arr.length - 1) / (maxPts - 1);
    for (let i = 0; i < maxPts; i++) {
      out.push(arr[Math.round(i * step)]);
    }
    return out;
  }

  /* ------------------------------------------------------------------------
     0. Whisper-Quiet Overview KPI Mini-Sparklines (22px tall, 1.15px stroke)
     ------------------------------------------------------------------------ */
  function renderKpiSparkline(values, opts) {
    const color = (opts && opts.color) || '#4A4A4A';
    const zeroBase = Boolean(opts && opts.zeroBase);
    const w = 180;
    const h = 22;
    const padX = 2;
    const padY = 2.5;
    const series = downsample(values || [], 48);

    if (series.length < 2) {
      return (
        '<svg class="kpi-sparkline" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" aria-hidden="true">' +
          '<line x1="2" y1="15" x2="' + (w - 2) + '" y2="15" stroke="#E5E7EB" stroke-width="1" stroke-dasharray="2 2"/>' +
        '</svg>'
      );
    }

    const rawMin = Math.min.apply(null, series);
    const rawMax = Math.max.apply(null, series);
    const min = zeroBase ? 0 : rawMin - (rawMax - rawMin || 1) * 0.14;
    const max = rawMax + (rawMax - rawMin || 1) * 0.1;
    const span = max - min || 1;

    const pts = series.map(function (v, i) {
      const x = padX + (i / (series.length - 1)) * (w - padX * 2 - 2);
      const y = padY + (1 - (v - min) / span) * (h - padY * 2 - 1);
      return [x, y];
    });

    const poly = pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    const baseY = (h - 1).toFixed(1);
    const area = pts[0][0].toFixed(1) + ',' + baseY + ' ' + poly + ' ' + pts[pts.length - 1][0].toFixed(1) + ',' + baseY;
    const last = pts[pts.length - 1];

    return (
      '<svg class="kpi-sparkline" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true">' +
        '<line x1="0" y1="' + baseY + '" x2="' + w + '" y2="' + baseY + '" stroke="#ECECEC" stroke-width="0.8"/>' +
        '<polygon points="' + area + '" fill="' + color + '" fill-opacity="0.055"/>' +
        '<polyline points="' + poly + '" fill="none" stroke="' + color + '" stroke-width="1.15"/>' +
        '<rect x="' + (last[0] - 1.4).toFixed(1) + '" y="' + (last[1] - 1.4).toFixed(1) + '" width="2.8" height="2.8" fill="' + color + '"/>' +
      '</svg>'
    );
  }

  function renderKpiNetflowSparkline(dailyRows) {
    const w = 180;
    const h = 22;
    const midY = 11;
    const rows = dailyRows || [];
    if (!rows.length) {
      return (
        '<svg class="kpi-sparkline" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true">' +
          '<line x1="0" y1="' + midY + '" x2="' + w + '" y2="' + midY + '" stroke="#E5E7EB" stroke-width="1"/>' +
        '</svg>'
      );
    }

    const maxAbs = Math.max.apply(null, rows.map(function (r) { return Math.abs(r.netflow_iota || 0); })) || 1;
    const n = rows.length;
    const padX = 4;
    const usableW = w - padX * 2;

    let stems = '<line x1="0" y1="' + midY + '" x2="' + w + '" y2="' + midY + '" stroke="#ECECEC" stroke-width="0.9"/>';
    rows.forEach(function (r, i) {
      const val = r.netflow_iota || 0;
      const x = n === 1 ? w / 2 : padX + (i / (n - 1)) * usableW;
      const dy = (val / maxAbs) * 9.2;
      const y = midY - dy;
      const col = val >= 0 ? '#DC2626' : '#15803D';
      const stemH = Math.abs(y - midY);
      if (stemH >= 0.5) {
        stems += '<line x1="' + x.toFixed(1) + '" y1="' + midY + '" x2="' + x.toFixed(1) + '" y2="' + y.toFixed(1) + '" stroke="' + col + '" stroke-width="2" stroke-opacity="0.82"/>';
      } else {
        stems += '<rect x="' + (x - 1).toFixed(1) + '" y="' + (midY - 0.6).toFixed(1) + '" width="2" height="1.2" fill="#B8B8B8"/>';
      }
    });

    return '<svg class="kpi-sparkline" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true">' + stems + '</svg>';
  }

  /* ------------------------------------------------------------------------
     1. Inline Table Sparkline (Tab 2 Real World Projects, Frameworks & HFT)
     ------------------------------------------------------------------------ */
  function renderInlineSparkline(values, opts) {
    const color = (opts && opts.color) || '#1E40AF';
    const w = 104;
    const h = 22;
    const padX = 3;
    const padY = 3.5;
    const max = values && values.length ? Math.max.apply(null, values) : 0;
    if (!values || values.length < 2 || max <= 0) {
      return (
        '<svg width="104" height="22" viewBox="0 0 104 22" style="display:block;" aria-hidden="true">' +
          '<line x1="2" y1="16" x2="98" y2="16" stroke="#ECECEC" stroke-width="1.25" stroke-dasharray="2 2"/>' +
          '<rect x="97" y="14.2" width="3.5" height="3.5" fill="#C4C4C4"/>' +
        '</svg>'
      );
    }
    const min = 0;
    const span = max - min;
    const pts = values.map(function (v, i) {
      const x = padX + (i / (values.length - 1)) * (w - padX * 2 - 3);
      const y = span < 1e-9
        ? h * 0.5
        : padY + (1 - (v - min) / span) * (h - padY * 2 - 1.5);
      return [x, y];
    });
    const poly = pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    const baseY = (h - 1.5).toFixed(1);
    const area = pts[0][0].toFixed(1) + ',' + baseY + ' ' + poly + ' ' + pts[pts.length - 1][0].toFixed(1) + ',' + baseY;
    const last = pts[pts.length - 1];
    return (
      '<svg width="104" height="22" viewBox="0 0 ' + w + ' ' + h + '" style="display:block;" aria-hidden="true">' +
        '<line x1="2" y1="' + baseY + '" x2="' + (w - 2) + '" y2="' + baseY + '" stroke="#ECECEC" stroke-width="1"/>' +
        '<polygon points="' + area + '" fill="' + color + '" fill-opacity="0.08"/>' +
        '<polyline points="' + poly + '" fill="none" stroke="' + color + '" stroke-width="1.4"/>' +
        '<rect x="' + (last[0] - 1.7).toFixed(1) + '" y="' + (last[1] - 1.7).toFixed(1) + '" width="3.4" height="3.4" fill="' + color + '"/>' +
      '</svg>'
    );
  }

  /* ------------------------------------------------------------------------
     2. Long-Horizon Signal vs. Noise Chart (Tab 1 Overview — Daily & Cumulative)
        Includes weekday tags + daily IOTA Framework sub-breakdown in rollover!
     ------------------------------------------------------------------------ */
  function renderSignalVsNoiseChart(dailyRows, opts) {
    const showHft = !!(opts && opts.showHft);
    const isCum = Boolean(opts && opts.mode === 'cumulative');
    const lang = (opts && opts.lang) || 'en';
    const fwMap = (opts && opts.frameworkBreakdown) || {};
    const vp = getChartViewport(opts, {
      deskW: 1080, deskH: 276, deskPadL: 64, deskPadR: showHft ? 70 : 22, deskPadT: 22, deskPadB: 34,
      mobH: 238, mobHeader: false, dualY: showHft
    });
    const w = vp.w;
    const h = vp.h;
    const padL = vp.padL;
    const padR = vp.padR;
    const padT = vp.padT;
    const padB = vp.padB;
    const plotW = vp.plotW;
    const plotH = vp.plotH;

    if (!dailyRows || dailyRows.length === 0) {
      return '<svg class="chart-svg" viewBox="0 0 ' + w + ' ' + h + '"></svg>';
    }

    let runRwp = 0;
    let runDefi = 0;
    let runFw = 0;
    let runHft = 0;
    let runGas = 0;
    const plotRows = dailyRows.map(function (d) {
      runRwp += Number(d.rwp || 0);
      runDefi += Number(d.defi || 0);
      runFw += Number(d.fw || 0);
      runHft += Number(d.hft || 0);
      runGas += Number(d.gas || 0);
      return {
        d: d.d,
        rwp: isCum ? runRwp : Number(d.rwp || 0),
        defi: isCum ? runDefi : Number(d.defi || 0),
        fw: isCum ? runFw : Number(d.fw || 0),
        hft: isCum ? runHft : Number(d.hft || 0),
        dayRwp: Number(d.rwp || 0),
        dayDefi: Number(d.defi || 0),
        dayFw: Number(d.fw || 0),
        dayHft: Number(d.hft || 0),
        gas: isCum ? runGas : Number(d.gas || 0),
        sys: Number(d.sys || 0)
      };
    });

    const n = plotRows.length;
    const maxPrimaryRaw = Math.max.apply(null, plotRows.map(function (d) {
      return Math.max(d.fw || 0, d.rwp || 0, d.defi || 0);
    }));
    const ticks = vp.ySteps;
    const yMax = vp.mobile
      ? niceCeilingDiv3(Math.max(maxPrimaryRaw * 1.08, 90))
      : niceCeiling(Math.max(maxPrimaryRaw * 1.08, 100));

    const maxHftRaw = Math.max.apply(null, plotRows.map(function (d) {
      return d.hft || 0;
    }));
    const yMaxHft = vp.mobile
      ? niceCeilingDiv3(Math.max(maxHftRaw * 1.08, 900))
      : niceCeiling(Math.max(maxHftRaw * 1.08, 1000));

    function xPos(i) {
      return n === 1 ? padL + plotW / 2 : padL + (i / (n - 1)) * plotW;
    }
    function yPos(val) {
      return padT + (1 - (val / yMax)) * plotH;
    }
    function yPosHft(val) {
      return padT + (1 - (val / yMaxHft)) * plotH;
    }

    let gridSvg = '';
    for (let t = 0; t <= ticks; t++) {
      const v = (yMax / ticks) * t;
      const y = yPos(v);
      const stroke = t === 0 ? '#000000' : (vp.mobile ? '#E2E2E2' : '#EFEFEF');
      const yLabel = yMax >= 10000 ? fmtCompactAxis(v) : fmtInt(v);
      gridSvg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + y.toFixed(1) + '" stroke="' + stroke + '" stroke-width="1"/>';
      if (vp.insetY) {
        gridSvg += svgInsetYLabel(padL + 2, y, yLabel, { anchor: 'start', fill: t === 0 ? '#000000' : '#52525B', fs: vp.fsAxis });
        if (showHft) {
          const vh = (yMaxHft / ticks) * t;
          gridSvg += svgInsetYLabel(w - padR - 2, y, fmtCompactAxis(vh), { anchor: 'end', fill: t === 0 ? '#000000' : '#B45309', fs: vp.fsAxis });
        }
      } else {
        gridSvg += '<text x="' + (padL - 10) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#737373">' + yLabel + '</text>';
        if (showHft) {
          const vh = (yMaxHft / ticks) * t;
          gridSvg += '<text x="' + (w - padR + 10) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="start" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#B45309">' + fmtCompactAxis(vh) + '</text>';
        }
      }
    }

    const fwPts = [];
    const rwpPts = [];
    const defiPts = [];
    const hftPts = [];
    plotRows.forEach(function (d, i) {
      const x = xPos(i);
      fwPts.push([x, yPos(d.fw || 0)]);
      rwpPts.push([x, yPos(d.rwp || 0)]);
      defiPts.push([x, yPos(d.defi || 0)]);
      hftPts.push([x, yPosHft(d.hft || 0)]);
    });

    const fwPoly = fwPts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    const rwpPoly = rwpPts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    const defiPoly = defiPts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    const hftPoly = hftPts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');

    const baseY = (padT + plotH).toFixed(1);
    const rwpArea = padL.toFixed(1) + ',' + baseY + ' ' + rwpPoly + ' ' + xPos(n - 1).toFixed(1) + ',' + baseY;
    const strokeMain = swBoost(n > 200 ? 1.4 : 1.9, vp);
    const strokeDefi = swBoost(n > 200 ? 1.25 : 1.6, vp);
    const strokeFw = swBoost(n > 200 ? 1.25 : 1.65, vp);

    let seriesSvg = '';
    seriesSvg += '<polygon points="' + rwpArea + '" fill="#15803D" fill-opacity="0.05"/>';
    if (showHft) {
      seriesSvg += '<polyline points="' + hftPoly + '" fill="none" stroke="#B45309" stroke-width="' + swBoost(1.35, vp) + '" stroke-dasharray="2 3"/>';
    }
    seriesSvg += '<polyline points="' + defiPoly + '" fill="none" stroke="#0F766E" stroke-width="' + strokeDefi + '" stroke-dasharray="5 3"/>';
    seriesSvg += '<polyline points="' + fwPoly + '" fill="none" stroke="#1E40AF" stroke-width="' + strokeFw + '"/>';
    seriesSvg += '<polyline points="' + rwpPoly + '" fill="none" stroke="#15803D" stroke-width="' + strokeMain + '"/>';

    const showAllDots = !vp.mobile && n <= 15;
    plotRows.forEach(function (d, i) {
      if (showAllDots || i === 0 || i === n - 1) {
        const rp = rwpPts[i];
        const dp = defiPts[i];
        const fp = fwPts[i];
        seriesSvg += '<rect x="' + (rp[0] - 2.3).toFixed(1) + '" y="' + (rp[1] - 2.3).toFixed(1) + '" width="4.6" height="4.6" fill="#15803D"/>';
        seriesSvg += '<rect x="' + (dp[0] - 2.0).toFixed(1) + '" y="' + (dp[1] - 2.0).toFixed(1) + '" width="4" height="4" fill="#0F766E"/>';
        seriesSvg += '<rect x="' + (fp[0] - 1.8).toFixed(1) + '" y="' + (fp[1] - 1.8).toFixed(1) + '" width="3.6" height="3.6" fill="#1E40AF"/>';
      }
    });

    const showYear = n > 190;
    const xIndices = vp.mobile ? pickMobileXTicks(n, xPos, vp, 76) : pickLabelIndices(n, 7);
    let xAxisSvg = '';
    xIndices.forEach(function (i) {
      const x = xPos(i);
      const day = plotRows[i].d;
      xAxisSvg += '<line x1="' + x.toFixed(1) + '" y1="' + (padT + plotH) + '" x2="' + x.toFixed(1) + '" y2="' + (padT + plotH + 4) + '" stroke="#000000" stroke-width="1"/>';
      if (vp.mobile) {
        xAxisSvg += svgEdgeSafeXTick(x, h - 8, fmtDateAxis(day, showYear), vp, { fill: '#737373' });
      } else {
        xAxisSvg += '<text x="' + x.toFixed(1) + '" y="' + (h - 10) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#737373">' + fmtDateAxis(day, showYear) + '</text>';
      }
    });

    const fwDefs = [
      ['notarization', 'IOTA Notarization'],
      ['identity', 'IOTA Identity'],
      ['wot_id', 'WoT-ID'],
      ['audit_trails', 'IOTA Audit Trails'],
      ['hierarchies', 'IOTA Hierarchies']
    ];

    const bandW = n > 1 ? plotW / (n - 1) : plotW;
    let hitsSvg = '';
    plotRows.forEach(function (d, i) {
      const x = xPos(i);
      const rx = Math.max(padL, x - bandW / 2);
      const rw = Math.min(w - padR, x + bandW / 2) - rx;
      const tipRows = isCum
        ? [
            [lang === 'de' ? 'Realwirtschafts-Projekte (Kum.)' : 'Real-World Projects (Cum.)', fmtInt(d.rwp) + ' TX (+' + fmtCompactAxis(d.dayRwp) + ')', '#15803D'],
            [lang === 'de' ? 'DeFi, Bridge & Nativ (Kum.)' : 'DeFi, Bridge & Native (Cum.)', fmtInt(d.defi) + ' TX (+' + fmtCompactAxis(d.dayDefi) + ')', '#0F766E'],
            [lang === 'de' ? 'Unzugeord. Frameworks (Kum.)' : 'Unattr. Frameworks (Cum.)', fmtInt(d.fw) + ' TX (+' + fmtInt(d.dayFw) + ')', '#1E40AF'],
            [lang === 'de' ? 'HFT Perps & Oracles (Kum.)' : 'HFT Perps & Oracles (Cum.)', fmtCompactAxis(d.hft) + ' TX', '#B45309'],
            [lang === 'de' ? 'Kumulierter Gas-Burn' : 'Cumulative Gas Burned', '🔥 ' + fmtIotaExact(d.gas, 0), '#000000']
          ]
        : [
            [lang === 'de' ? 'Realwirtschafts-Projekte' : 'Real-World Projects', fmtInt(d.rwp) + ' TX', '#15803D'],
            [lang === 'de' ? 'DeFi, Bridge & Nativ' : 'DeFi, Bridge & Native', fmtInt(d.defi) + ' TX', '#0F766E'],
            [lang === 'de' ? 'Unzugeordnete Frameworks' : 'Unattributed Frameworks', fmtInt(d.fw) + ' TX', '#1E40AF'],
            ['HFT Perps & Oracles', fmtInt(d.hft) + ' TX', '#B45309'],
            [lang === 'de' ? 'Gas Verbrannt' : 'Total Gas Burned', '🔥 ' + fmtIotaExact(d.gas, 1), '#000000'],
            [lang === 'de' ? 'Konsens-Rauschen (0 Gebühr)' : 'Consensus Noise (0 Fee)', fmtInt(d.sys) + ' TX', '#737373']
          ];

      // Progressive disclosure: append day's full-rail IOTA Framework sub-breakdown when available
      const fwDay = fwMap[d.d];
      if (fwDay) {
        const activeFws = fwDefs.filter(function (pair) { return Number(fwDay[pair[0]] || 0) > 0; });
        if (activeFws.length) {
          tipRows.push(['---', '', '']);
          tipRows.push([lang === 'de' ? 'IOTA FRAMEWORKS (TAGES-RAIL)' : 'IOTA FRAMEWORKS (DAY FULL RAIL)', '', '#1E40AF']);
          activeFws.forEach(function (pair) {
            tipRows.push([pair[1], fmtInt(fwDay[pair[0]]) + ' TX', '#4A4A4A']);
          });
        }
      }

      const tipTitle = formatDateWithWeekday(d.d, lang) + (isCum ? (lang === 'de' ? ' · KUMULIERT' : ' · CUMULATIVE') : '');
      hitsSvg +=
        '<g class="chart-hit tip-trigger" data-cx="' + x.toFixed(1) + '" data-tip-title="' + escAttr(tipTitle) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '">' +
          '<rect x="' + rx.toFixed(2) + '" y="' + padT + '" width="' + Math.max(1.2, rw).toFixed(2) + '" height="' + plotH + '" fill="transparent"/>' +
          '<line class="chart-cursor-line" x1="' + x.toFixed(1) + '" y1="' + padT + '" x2="' + x.toFixed(1) + '" y2="' + (padT + plotH) + '" stroke="#000000" stroke-width="1" stroke-dasharray="2 2"/>' +
          '<rect class="chart-cursor-line" x="' + (rwpPts[i][0] - 3.2).toFixed(1) + '" y="' + (rwpPts[i][1] - 3.2).toFixed(1) + '" width="6.4" height="6.4" fill="#15803D" stroke="#FFFFFF" stroke-width="1"/>' +
          '<rect class="chart-cursor-line" x="' + (defiPts[i][0] - 3.0).toFixed(1) + '" y="' + (defiPts[i][1] - 3.0).toFixed(1) + '" width="6" height="6" fill="#0F766E" stroke="#FFFFFF" stroke-width="1"/>' +
        '</g>';
    });

    return (
      '<svg class="chart-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Fee-Paying Economic Activity">' +
        gridSvg +
        seriesSvg +
        xAxisSvg +
        hitsSvg +
      '</svg>'
    );
  }

  /* ------------------------------------------------------------------------
     2B. Real-World Project Share SVG Donut / Ring Chart (Tab 2 Real World)
     ------------------------------------------------------------------------ */
  function renderRealWorldDonutChart(slices, opts) {
    const size = 276;
    const cx = 138;
    const cy = 138;
    const rOut = 114;
    const rIn = 78;
    const lang = (opts && opts.lang) || 'en';
    const isDe = lang === 'de';
    const total = (opts && opts.total) || 0;
    const rawCenterTop = (opts && opts.centerTop) || 'TOTAL';
    const centerTop = truncText(rawCenterTop, 16);
    const centerSub = truncText((opts && opts.centerSub) || '', 18);

    if (!slices || !slices.length || total <= 0) {
      return (
        '<svg width="276" height="276" viewBox="0 0 276 276" role="img" aria-label="Real-World Share Donut">' +
          '<circle cx="138" cy="138" r="94" fill="none" stroke="#ECECEC" stroke-width="38"/>' +
          '<text x="138" y="136" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="18" font-weight="500" fill="#737373">0 TX</text>' +
          '<text x="138" y="158" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="11" fill="#737373">' + escText(centerTop) + '</text>' +
        '</svg>'
      );
    }

    function polar(r, ang) {
      return [cx + r * Math.cos(ang), cy + r * Math.sin(ang)];
    }

    let pathsSvg = '';
    let startAng = -Math.PI / 2;

    if (slices.length === 1) {
      const s = slices[0];
      const tipRows = [
        [isDe ? 'Transaktionen' : 'Transactions', fmtInt(s.tx) + ' TX', s.color],
        [isDe ? 'Anteil' : 'Share', '100.00%', '#000000']
      ];
      pathsSvg +=
        '<g class="donut-slice tip-trigger" data-entity-id="' + escAttr(s.id) + '" data-slice-label="' + escAttr(s.name) + '" data-slice-val="' + escAttr(fmtInt(s.tx) + ' TX (100%)') + '" data-slice-pct="100.00%" data-tip-title="' + escAttr(s.name) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '">' +
          '<circle cx="' + cx + '" cy="' + cy + '" r="' + ((rOut + rIn) / 2) + '" fill="none" stroke="' + s.color + '" stroke-width="' + (rOut - rIn) + '"/>' +
        '</g>';
    } else {
      const minRad = (1.2 * Math.PI) / 180;
      const rawRads = slices.map(function (s) { return (s.tx / total) * Math.PI * 2; });
      const adjRads = rawRads.map(function (r) { return Math.max(minRad, r); });
      const sumAdj = adjRads.reduce(function (a, b) { return a + b; }, 0);
      const scale = (Math.PI * 2) / sumAdj;

      slices.forEach(function (s, idx) {
        const sweep = adjRads[idx] * scale;
        const endAng = startAng + sweep;
        const largeArc = sweep > Math.PI ? 1 : 0;

        const p1 = polar(rOut, startAng);
        const p2 = polar(rOut, endAng);
        const p3 = polar(rIn, endAng);
        const p4 = polar(rIn, startAng);

        const d = [
          'M', p1[0].toFixed(2), p1[1].toFixed(2),
          'A', rOut, rOut, 0, largeArc, 1, p2[0].toFixed(2), p2[1].toFixed(2),
          'L', p3[0].toFixed(2), p3[1].toFixed(2),
          'A', rIn, rIn, 0, largeArc, 0, p4[0].toFixed(2), p4[1].toFixed(2),
          'Z'
        ].join(' ');

        const sharePct = (s.tx / total) * 100;
        const pctDisp = sharePct < 0.01 ? '<0.01%' : sharePct.toFixed(2) + '%';
        const tipRows = [
          [isDe ? 'Transaktionen' : 'Transactions', fmtInt(s.tx) + ' TX', s.color],
          [isDe ? 'Anteil' : 'Share', pctDisp, '#000000']
        ];
        if (s.dedTx != null) tipRows.push([isDe ? 'Dedizierte TX' : 'Dedicated TX', fmtInt(s.dedTx) + ' TX', '#15803D']);
        if (s.srTx != null) tipRows.push(['Shared Rail TX', fmtInt(s.srTx) + ' TX', '#1E40AF']);
        if (s.splitNote) {
          tipRows.push([isDe ? 'Zuordnung' : 'Attribution', s.splitNote, '#4A4A4A']);
        }
        const clickNote = (opts && opts.clickNote) || (isDe ? 'Antippen für Vorschau · Dossier öffnen' : 'Tap to preview · Open full project dossier');
        pathsSvg +=
          '<path class="donut-slice tip-trigger" d="' + d + '" fill="' + s.color + '" stroke="#FFFFFF" stroke-width="1.5" ' +
            'data-entity-id="' + escAttr(s.id) + '" data-slice-label="' + escAttr(s.name) + '" data-slice-val="' + escAttr(fmtCompactAxis(s.tx) + ' TX (' + pctDisp + ')') + '" data-slice-pct="' + escAttr(pctDisp) + '" data-tip-title="' + escAttr(s.name) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '" data-tip-note="' + escAttr(clickNote) + '"/>';
        startAng = endAng;
      });
    }

    const totalDisplay = total >= 1e6 ? (total / 1e6).toFixed(2) + 'M' : total >= 10000 ? fmtCompactAxis(total) : fmtInt(total);

    return (
      '<svg width="276" height="276" viewBox="0 0 ' + size + ' ' + size + '" role="img" aria-label="Real-World Project Share Donut">' +
        pathsSvg +
        '<text x="' + cx + '" y="' + (cy - 22) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="11" letter-spacing="0.03em" fill="#737373">' + escText(centerTop) + '</text>' +
        '<text x="' + cx + '" y="' + (cy + 8) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="21" font-weight="600" fill="#000000">' + escText(totalDisplay) + '</text>' +
        (centerSub ? '<text x="' + cx + '" y="' + (cy + 29) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="11" fill="#4A4A4A">' + escText(centerSub) + '</text>' : '') +
      '</svg>'
    );
  }

  /* ------------------------------------------------------------------------
     2C. Dedicated Entity Activity Chart (Dossier Subpage — Daily | Cumulative)
         Includes weekday tags + per-day framework/dedicated split in tooltips!
     ------------------------------------------------------------------------ */
  function renderEntityDailyChart(dates, values, opts) {
    const color = (opts && opts.color) || '#15803D';
    const isCum = Boolean(opts && opts.mode === 'cumulative');
    const lang = (opts && opts.lang) || 'en';
    const splitSeries = (opts && opts.dailySplit) || null; // Array of { label, values[], color }
    const refOpt = (opts && opts.referenceLine && Number.isFinite(Number(opts.referenceLine.value)) && Number(opts.referenceLine.value) > 0 && (!isCum || opts.referenceLine.showInCumulative))
      ? opts.referenceLine
      : null;
    const vp = getChartViewport(opts, {
      deskW: 1080, deskH: 236, deskPadL: 62, deskPadR: 24, deskPadT: 22, deskPadB: 34,
      mobH: 230, mobHeader: false
    });
    const w = vp.w;
    const h = vp.h;
    const padL = vp.padL;
    const padR = vp.padR;
    const padT = vp.padT;
    const padB = vp.padB;
    const plotW = vp.plotW;
    const plotH = vp.plotH;

    const n = Math.min(dates ? dates.length : 0, values ? values.length : 0);
    if (!n) {
      return '<svg class="chart-svg" viewBox="0 0 ' + w + ' ' + h + '"></svg>';
    }

    let runCum = 0;
    const cumArr = [];
    for (let i = 0; i < n; i++) {
      runCum += Number(values[i] || 0);
      cumArr.push(runCum);
    }

    const plotVals = isCum ? cumArr : values.slice(0, n).map(function (v) { return Number(v || 0); });
    const maxDataRaw = Math.max.apply(null, plotVals);
    const maxRaw = refOpt ? Math.max(maxDataRaw, Number(refOpt.value)) : maxDataRaw;
    const ticks = vp.ySteps;
    const yMax = vp.mobile
      ? (maxRaw <= 12 ? Math.ceil(Math.max(maxRaw, 3) / 3) * 3 : niceCeilingDiv3(Math.max(maxRaw * 1.12, 9)))
      : (maxRaw <= 16 ? Math.ceil(Math.max(maxRaw, 4) / 4) * 4 : niceCeilingDiv4(Math.max(maxRaw * 1.12, 12)));

    function xPos(i) {
      return n === 1 ? padL + plotW / 2 : padL + ((i + 0.5) / n) * plotW;
    }
    function yPos(val) {
      return padT + (1 - (val / yMax)) * plotH;
    }

    let gridSvg = '';
    for (let t = 0; t <= ticks; t++) {
      const v = (yMax / ticks) * t;
      const y = yPos(v);
      const yLabel = yMax >= 10000 ? fmtCompactAxis(v) : fmtInt(v);
      gridSvg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + y.toFixed(1) + '" stroke="' + (t === 0 ? '#000000' : (vp.mobile ? '#E2E2E2' : '#EFEFEF')) + '" stroke-width="1"/>';
      if (vp.insetY) {
        gridSvg += svgInsetYLabel(padL + 2, y, yLabel, { anchor: 'start', fill: t === 0 ? '#000000' : '#52525B', fs: vp.fsAxis });
      } else {
        gridSvg += '<text x="' + (padL - 10) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#737373">' + yLabel + '</text>';
      }
    }

    const slotW = plotW / n;
    const barW = vp.mobile
      ? Math.max(2, Math.min(18, slotW * 0.68))
      : (n <= 35 ? Math.max(8, slotW * 0.52) : n <= 95 ? Math.max(3.5, slotW * 0.62) : Math.max(2.2, slotW * 0.7));
    const pts = [];
    let barsSvg = '';

    for (let i = 0; i < n; i++) {
      const v = plotVals[i];
      const cx = xPos(i);
      const y = yPos(v);
      pts.push([cx, y]);
      if (!isCum && v > 0) {
        const barH = Math.max(1.5, (padT + plotH) - y);
        barsSvg += '<rect x="' + (cx - barW / 2).toFixed(2) + '" y="' + y.toFixed(1) + '" width="' + barW.toFixed(2) + '" height="' + barH.toFixed(1) + '" fill="' + color + '" fill-opacity="0.28" stroke="' + color + '" stroke-width="' + (n <= 40 ? '1' : '0.6') + '"/>';
      }
    }

    const poly = pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    const baseY = (padT + plotH).toFixed(1);
    let areaSvg = '';
    if (isCum && pts.length > 1) {
      const area = pts[0][0].toFixed(1) + ',' + baseY + ' ' + poly + ' ' + pts[n - 1][0].toFixed(1) + ',' + baseY;
      areaSvg = '<polygon points="' + area + '" fill="' + color + '" fill-opacity="0.09"/>';
    }
    const lastPt = pts[n - 1];
    const lineSvg =
      '<polyline points="' + poly + '" fill="none" stroke="' + color + '" stroke-width="' + swBoost(isCum ? 2 : 1.6, vp) + '"/>' +
      (isCum ? '<rect x="' + (lastPt[0] - 2.8).toFixed(1) + '" y="' + (lastPt[1] - 2.8).toFixed(1) + '" width="5.6" height="5.6" fill="' + color + '"/>' : '');

    let refSvg = '';
    if (refOpt) {
      const refVal = Number(refOpt.value);
      const refCol = refOpt.color || '#1E40AF';
      const refY = yPos(refVal);
      const labelY = refY > padT + 16 ? (refY - 5) : (refY + 14);
      const refLbl = refOpt.label || (fmtInt(refVal) + ' TX/d');
      refSvg = '<line x1="' + padL + '" y1="' + refY.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + refY.toFixed(1) + '" stroke="' + refCol + '" stroke-width="1.2" stroke-dasharray="5 3"/>';
      if (!vp.mobile) {
        refSvg += '<text x="' + (w - padR - 4) + '" y="' + labelY.toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="500" fill="' + refCol + '">' + escText(refLbl) + '</text>';
      } else {
        refSvg += svgInsetYLabel(w - padR - 2, refY, truncText(refLbl, 16), { anchor: 'end', fill: refCol, fs: vp.fsMeta, fw: '600' });
      }
    }

    const xIdx = vp.mobile ? pickMobileXTicks(n, xPos, vp, 74) : pickLabelIndices(n, 7);
    let xSvg = '';
    xIdx.forEach(function (i) {
      const x = xPos(i);
      xSvg += '<line x1="' + x.toFixed(1) + '" y1="' + (padT + plotH) + '" x2="' + x.toFixed(1) + '" y2="' + (padT + plotH + 4) + '" stroke="#000000" stroke-width="1"/>';
      if (vp.mobile) {
        xSvg += svgEdgeSafeXTick(x, h - 8, fmtDateAxis(dates[i], false), vp, { fill: '#737373' });
      } else {
        xSvg += '<text x="' + x.toFixed(1) + '" y="' + (h - 10) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#737373">' + fmtDateAxis(dates[i], false) + '</text>';
      }
    });

    let hitsSvg = '';
    for (let i = 0; i < n; i++) {
      const cx = xPos(i);
      const rx = Math.max(padL, cx - slotW / 2);
      const rw = Math.min(w - padR, cx + slotW / 2) - rx;
      const tipRows = [
        [lang === 'de' ? 'Tages-TX' : 'Daily TX', fmtInt(values[i]) + ' TX', color],
        [lang === 'de' ? 'Kumuliert (Zeitraum)' : 'Window Cumulative', fmtInt(cumArr[i]) + ' TX', '#000000']
      ];
      if (splitSeries && splitSeries.length) {
        const activeSplits = splitSeries.filter(function (s) { return Number(s.values[i] || 0) > 0; });
        if (activeSplits.length) {
          tipRows.push(['---', '', '']);
          tipRows.push([lang === 'de' ? 'AUFSCHLÜSSELUNG (TAG)' : 'SOURCE SPLIT (DAY)', '', '#737373']);
          activeSplits.forEach(function (s) {
            tipRows.push([s.label, fmtInt(s.values[i]) + ' TX', s.color || '#1E40AF']);
          });
        }
      }
      hitsSvg +=
        '<g class="chart-hit tip-trigger" data-cx="' + cx.toFixed(1) + '" data-tip-title="' + escAttr(formatDateWithWeekday(dates[i], lang)) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '">' +
          '<rect x="' + rx.toFixed(2) + '" y="' + padT + '" width="' + Math.max(1.5, rw).toFixed(2) + '" height="' + plotH + '" fill="transparent"/>' +
          '<line class="chart-cursor-line" x1="' + cx.toFixed(1) + '" y1="' + padT + '" x2="' + cx.toFixed(1) + '" y2="' + (padT + plotH) + '" stroke="#000000" stroke-width="1" stroke-dasharray="2 2"/>' +
          '<rect class="chart-cursor-line" x="' + (pts[i][0] - 3).toFixed(1) + '" y="' + (pts[i][1] - 3).toFixed(1) + '" width="6" height="6" fill="' + color + '" stroke="#FFFFFF" stroke-width="1"/>' +
        '</g>';
    }

    return (
      '<svg class="chart-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Entity Transaction Activity">' +
        gridSvg +
        areaSvg +
        barsSvg +
        lineSvg +
        refSvg +
        xSvg +
        hitsSvg +
      '</svg>'
    );
  }

  /* ------------------------------------------------------------------------
     3. Exchange Netflow Stem Plot + Zero-Aligned Cumulative Overlay (Tab 3)
     ------------------------------------------------------------------------ */
  function renderExchangeNetflowChart(dailyRows, opts) {
    const lang = (opts && opts.lang) || 'en';
    const isDe = lang === 'de';
    const vp = getChartViewport(opts, {
      deskW: 468, deskH: 266, deskPadL: 52, deskPadR: 50, deskPadT: 26, deskPadB: 34, deskXTicks: 5,
      mobH: 222, mobPadT: 36, mobHeader: true, dualY: true
    });
    const w = vp.w;
    const h = vp.h;
    const padL = vp.padL;
    const padR = vp.padR;
    const padT = vp.padT;
    const padB = vp.padB;
    const plotW = vp.plotW;
    const plotH = vp.plotH;
    const zeroY = padT + plotH / 2;

    if (!dailyRows || dailyRows.length === 0) {
      const emptyTxt = isDe ? 'KEINE EXTERNEN FLÜSSE IM FENSTER' : 'NO EXTERNAL FLOWS IN WINDOW';
      return '<svg class="chart-svg" viewBox="0 0 ' + w + ' ' + h + '"><line x1="' + padL + '" y1="' + zeroY.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + zeroY.toFixed(1) + '" stroke="#E5E7EB" stroke-width="1"/><text x="' + (w / 2).toFixed(1) + '" y="' + (zeroY - 10).toFixed(1) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="' + (vp.mobile ? vp.fsMeta : 10) + '" fill="#737373">' + escText(emptyTxt) + '</text></svg>';
    }

    const n = dailyRows.length;
    const maxDailyRaw = Math.max.apply(null, dailyRows.map(function (d) {
      return Math.abs(d.netflow_iota || 0);
    }));
    const maxCumRaw = Math.max.apply(null, dailyRows.map(function (d) {
      return Math.abs(d.cum_iota || 0);
    }));
    const yBoundDaily = niceCeiling(Math.max(maxDailyRaw * 1.15, 100000));
    const yBoundCum = niceCeiling(Math.max(maxCumRaw * 1.15, yBoundDaily));

    function xPos(i) {
      if (n === 1) return padL + plotW / 2;
      return padL + 6 + (i / (n - 1)) * (plotW - 12);
    }
    function yDaily(val) {
      return zeroY - (val / yBoundDaily) * (plotH / 2);
    }
    function yCum(val) {
      return zeroY - (val / yBoundCum) * (plotH / 2);
    }

    const tickFracs = vp.mobile ? [1, 0, -1] : [1, 0.5, 0, -0.5, -1];
    let gridSvg = '';
    tickFracs.forEach(function (f) {
      const vd = yBoundDaily * f;
      const vc = yBoundCum * f;
      const y = yDaily(vd);
      const isZero = f === 0;
      gridSvg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + y.toFixed(1) + '" stroke="' + (isZero ? '#000000' : (vp.mobile ? '#E2E2E2' : '#ECECEC')) + '" stroke-width="1"/>';
      if (vp.insetY) {
        gridSvg += svgInsetYLabel(padL + 2, y, fmtSignedAxis(vd), { anchor: 'start', fill: isZero ? '#000000' : '#52525B', fs: vp.fsAxis });
        gridSvg += svgInsetYLabel(w - padR - 2, y, fmtSignedAxis(vc), { anchor: 'end', fill: isZero ? '#000000' : '#1E40AF', fs: vp.fsAxis });
      } else {
        gridSvg += '<text x="' + (padL - 7) + '" y="' + (y + 3.2).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="' + (isZero ? '#000000' : '#737373') + '">' + fmtSignedAxis(vd) + '</text>';
        if (f === 1 || f === 0 || f === -1) {
          gridSvg += '<text x="' + (w - padR + 7) + '" y="' + (y + 3.2).toFixed(1) + '" text-anchor="start" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="' + (isZero ? '#000000' : '#1E40AF') + '">' + fmtSignedAxis(vc) + '</text>';
        }
      }
    });

    if (vp.mobile) {
      gridSvg += svgMobHeader(
        vp,
        isDe ? '↑ ZUFLUSS (+CEX)' : '↑ INFLOW (+CEX)',
        isDe ? '↓ ABFLUSS (−CEX)' : '↓ OUTFLOW (−CEX)',
        { leftFill: '#DC2626', rightFill: '#15803D' }
      );
    } else {
      gridSvg += '<text x="' + padL + '" y="14" font-family="IBM Plex Mono, monospace" font-size="10" fill="#DC2626" letter-spacing="0.03em">' + escText(isDe ? '↑ ZUFLUSS (+ CEX)' : '↑ INFLOW (+ TO CEX)') + '</text>';
      gridSvg += '<text x="' + (w - padR) + '" y="14" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10" fill="#15803D" letter-spacing="0.03em">' + escText(isDe ? '↓ ABFLUSS (− CEX)' : '↓ OUTFLOW (− OFF CEX)') + '</text>';
    }

    const stemW = swBoost(n <= 16 ? 2.5 : n <= 35 ? 1.9 : n <= 95 ? 1.45 : 1.1, vp);
    const showTips = n <= 35;
    const tipSize = n <= 16 ? 4.4 : 3.4;

    let stemsSvg = '';
    const cumPts = [];
    dailyRows.forEach(function (d, i) {
      const x = xPos(i);
      const val = d.netflow_iota || 0;
      const y = yDaily(val);
      const color = val >= 0 ? '#DC2626' : '#15803D';
      stemsSvg += '<line x1="' + x.toFixed(1) + '" y1="' + zeroY.toFixed(1) + '" x2="' + x.toFixed(1) + '" y2="' + y.toFixed(1) + '" stroke="' + color + '" stroke-width="' + stemW + '"/>';
      if (showTips && Math.abs(val) > 0) {
        stemsSvg += '<rect x="' + (x - tipSize / 2).toFixed(1) + '" y="' + (y - tipSize / 2).toFixed(1) + '" width="' + tipSize + '" height="' + tipSize + '" fill="' + color + '"/>';
      }
      cumPts.push([x, yCum(d.cum_iota || 0)]);
    });

    const cumPoly = cumPts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    const lastCum = cumPts[cumPts.length - 1];
    let overlaySvg = '<polyline points="' + cumPoly + '" fill="none" stroke="#1E40AF" stroke-width="' + swBoost(1.65, vp) + '"/>';
    overlaySvg += '<rect x="' + (lastCum[0] - 2.5).toFixed(1) + '" y="' + (lastCum[1] - 2.5).toFixed(1) + '" width="5" height="5" fill="#1E40AF"/>';

    const xIdx = vp.mobile ? pickMobileXTicks(n, xPos, vp, 74) : pickLabelIndices(n, 5);
    let xSvg = '';
    let lastTickX = -999;
    xIdx.forEach(function (i) {
      const x = xPos(i);
      if (!vp.mobile && x - lastTickX < 62) return;
      lastTickX = x;
      if (vp.mobile) {
        xSvg += svgEdgeSafeXTick(x, h - 8, fmtDateAxis(dailyRows[i].day_utc, false), vp, { fill: '#737373' });
      } else {
        xSvg += '<text x="' + x.toFixed(1) + '" y="' + (h - 10) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#737373">' + fmtDateAxis(dailyRows[i].day_utc, false) + '</text>';
      }
    });

    const bandW = n > 1 ? (plotW - 12) / (n - 1) : plotW;
    let hitsSvg = '';
    dailyRows.forEach(function (d, i) {
      const x = xPos(i);
      const rx = Math.max(padL, x - bandW / 2);
      const rw = Math.min(w - padR, x + bandW / 2) - rx;
      const netColor = d.netflow_iota >= 0 ? '#DC2626' : '#15803D';
      const tipRows = [
        [isDe ? 'Zufluss (Auf Börse)' : 'Inflow (To Exchange)', '+' + fmtIotaExact(d.inflow_iota, 0), '#DC2626'],
        [isDe ? 'Abfluss (Von Börse)' : 'Outflow (Off Exchange)', '-' + fmtIotaExact(d.outflow_iota, 0), '#15803D'],
        [isDe ? 'Tages-Nettofluss' : 'Daily Netflow', fmtSignedIota(d.netflow_iota, 0), netColor],
        [isDe ? 'Kumuliert (Zeitraum)' : 'Window Cumulative', fmtSignedIota(d.cum_iota, 0), '#1E40AF']
      ];
      hitsSvg +=
        '<g class="chart-hit tip-trigger" data-cx="' + x.toFixed(1) + '" data-tip-title="' + escAttr(formatDateWithWeekday(d.day_utc, lang)) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '">' +
          '<rect x="' + rx.toFixed(2) + '" y="' + padT + '" width="' + Math.max(1.5, rw).toFixed(2) + '" height="' + plotH + '" fill="transparent"/>' +
          '<line class="chart-cursor-line" x1="' + x.toFixed(1) + '" y1="' + padT + '" x2="' + x.toFixed(1) + '" y2="' + (padT + plotH) + '" stroke="#000000" stroke-width="1" stroke-dasharray="2 2"/>' +
        '</g>';
    });

    return (
      '<svg class="chart-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Exchange Daily Netflow Stem Plot">' +
        gridSvg +
        stemsSvg +
        overlaySvg +
        xSvg +
        hitsSvg +
      '</svg>'
    );
  }

  /* ------------------------------------------------------------------------
     4. Mirror-Flow Diverging Bar (Tab 3 Right Table)
     ------------------------------------------------------------------------ */
  function renderMirrorFlowBar(inflow, outflow, maxFlow) {
    const w = 118;
    const h = 28;
    const mid = 59;
    if (!inflow && !outflow) {
      return (
        '<svg width="118" height="28" viewBox="0 0 ' + w + ' ' + h + '" style="display:block;margin:0 auto;" aria-hidden="true">' +
          '<line x1="12" y1="18" x2="106" y2="18" stroke="#ECECEC" stroke-width="1"/>' +
          '<line x1="' + mid + '" y1="13" x2="' + mid + '" y2="23" stroke="#C8C8C8" stroke-width="1"/>' +
          '<text x="' + mid + '" y="10" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10" fill="#737373">0 FLOW</text>' +
        '</svg>'
      );
    }
    const maxBar = 51;
    const scale = maxFlow > 0 ? maxBar / maxFlow : 0;
    const outW = Math.max(outflow > 0 ? 3 : 0, Math.min(maxBar, outflow * scale));
    const inW = Math.max(inflow > 0 ? 3 : 0, Math.min(maxBar, inflow * scale));
    const outLbl = outflow > 0 ? '-' + fmtCompactAxis(outflow) : '0';
    const inLbl = inflow > 0 ? '+' + fmtCompactAxis(inflow) : '0';

    return (
      '<svg width="118" height="28" viewBox="0 0 ' + w + ' ' + h + '" style="display:block;margin:0 auto;" aria-hidden="true">' +
        '<text x="' + (mid - 4) + '" y="10" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10" fill="#15803D">' + outLbl + '</text>' +
        '<text x="' + (mid + 4) + '" y="10" text-anchor="start" font-family="IBM Plex Mono, monospace" font-size="10" fill="#DC2626">' + inLbl + '</text>' +
        '<line x1="4" y1="19" x2="114" y2="19" stroke="#ECECEC" stroke-width="1"/>' +
        '<rect x="' + (mid - outW).toFixed(1) + '" y="17" width="' + outW.toFixed(1) + '" height="4" fill="#15803D"/>' +
        '<rect x="' + mid + '" y="17" width="' + inW.toFixed(1) + '" height="4" fill="#DC2626"/>' +
        '<line x1="' + mid + '" y1="13" x2="' + mid + '" y2="25" stroke="#000000" stroke-width="1"/>' +
      '</svg>'
    );
  }

  /* ------------------------------------------------------------------------
     4B. Whale-to-CEX Daily Net Flow Stem Plot + Cumulative Overlay (Tab 4 Whales)
     ------------------------------------------------------------------------ */
  function renderWhaleFlowChart(dailyRows, opts) {
    const lang = (opts && opts.lang) || 'en';
    const isDe = lang === 'de';
    const vp = getChartViewport(opts, {
      deskW: 1080, deskH: 256, deskPadL: 66, deskPadR: 66, deskPadT: 26, deskPadB: 34,
      mobH: 238, mobPadT: 36, mobHeader: true, dualY: true
    });
    const w = vp.w;
    const h = vp.h;
    const padL = vp.padL;
    const padR = vp.padR;
    const padT = vp.padT;
    const padB = vp.padB;
    const plotW = vp.plotW;
    const plotH = vp.plotH;
    const zeroY = padT + plotH / 2;

    if (!dailyRows || !dailyRows.length) {
      return '<svg class="chart-svg" viewBox="0 0 ' + w + ' ' + h + '"></svg>';
    }

    let runCum = 0;
    const rows = dailyRows.map(function (r) {
      const w2c = Number(r.whale_to_cex_iota || 0);
      const c2w = Number(r.cex_to_whale_iota || 0);
      const net = w2c - c2w;
      runCum += net;
      return {
        d: r.d,
        w2c: w2c,
        c2w: c2w,
        w2w: Number(r.whale_to_whale_iota || 0),
        net: net,
        cum: runCum,
        w2cTx: Number(r.whale_to_cex_tx || 0),
        c2wTx: Number(r.cex_to_whale_tx || 0),
        exclInt: Number(r.excluded_cex_internal_tx || 0),
        exclSs: Number(r.excluded_single_sided_tx || 0)
      };
    });

    const n = rows.length;
    const maxDailyRaw = Math.max.apply(null, rows.map(function (r) { return Math.abs(r.net); }));
    const maxCumRaw = Math.max.apply(null, rows.map(function (r) { return Math.abs(r.cum); }));
    const yBoundDaily = niceCeiling(Math.max(maxDailyRaw * 1.15, 1000000));
    const yBoundCum = niceCeiling(Math.max(maxCumRaw * 1.15, yBoundDaily));

    function xPos(i) {
      return n === 1 ? padL + plotW / 2 : padL + 8 + (i / (n - 1)) * (plotW - 16);
    }
    function yDaily(v) {
      return zeroY - (v / yBoundDaily) * (plotH / 2);
    }
    function yCum(v) {
      return zeroY - (v / yBoundCum) * (plotH / 2);
    }

    const tickFracs = vp.mobile ? [1, 0, -1] : [1, 0.5, 0, -0.5, -1];
    let gridSvg = '';
    tickFracs.forEach(function (f) {
      const vd = yBoundDaily * f;
      const vc = yBoundCum * f;
      const y = yDaily(vd);
      const isZ = f === 0;
      gridSvg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + y.toFixed(1) + '" stroke="' + (isZ ? '#000000' : (vp.mobile ? '#E2E2E2' : '#ECECEC')) + '" stroke-width="1"/>';
      if (vp.insetY) {
        gridSvg += svgInsetYLabel(padL + 2, y, fmtSignedAxis(vd), { anchor: 'start', fill: isZ ? '#000000' : '#52525B', fs: vp.fsAxis });
        gridSvg += svgInsetYLabel(w - padR - 2, y, fmtSignedAxis(vc), { anchor: 'end', fill: isZ ? '#000000' : '#1E40AF', fs: vp.fsAxis });
      } else {
        gridSvg += '<text x="' + (padL - 10) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="11" fill="' + (isZ ? '#000000' : '#737373') + '">' + fmtSignedAxis(vd) + '</text>';
        if (f === 1 || f === 0 || f === -1) {
          gridSvg += '<text x="' + (w - padR + 10) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="start" font-family="IBM Plex Mono, monospace" font-size="11" fill="' + (isZ ? '#000000' : '#1E40AF') + '">' + fmtSignedAxis(vc) + '</text>';
        }
      }
    });

    if (vp.mobile) {
      gridSvg += svgMobHeader(
        vp,
        isDe ? '↑ WHALE → CEX (+)' : '↑ WHALE → CEX (+)',
        isDe ? '↓ CEX → WHALE (−)' : '↓ CEX → WHALE (−)',
        { leftFill: '#DC2626', rightFill: '#15803D' }
      );
    } else {
      gridSvg += '<text x="' + padL + '" y="14" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#DC2626">' + escText(isDe ? '↑ WHALE → CEX (+ VERKAUFS-ZUFLUSS)' : '↑ WHALE → CEX (+ SELL-SIDE DEPOSIT)') + '</text>';
      gridSvg += '<text x="' + (w - padR) + '" y="14" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#15803D">' + escText(isDe ? '↓ CEX → WHALE (− AKKUMULATION)' : '↓ CEX → WHALE (− OFF-EXCHANGE ACCUMULATION)') + '</text>';
    }

    const stemW = swBoost(n <= 35 ? (vp.mobile ? 3.0 : 4.2) : n <= 105 ? 2.1 : 1.5, vp);
    let stemsSvg = '';
    const cumPts = [];
    rows.forEach(function (r, i) {
      const x = xPos(i);
      const y = yDaily(r.net);
      const col = r.net >= 0 ? '#DC2626' : '#15803D';
      stemsSvg += '<line x1="' + x.toFixed(1) + '" y1="' + zeroY.toFixed(1) + '" x2="' + x.toFixed(1) + '" y2="' + y.toFixed(1) + '" stroke="' + col + '" stroke-width="' + stemW + '" stroke-opacity="0.82"/>';
      if (n <= 35 && Math.abs(r.net) > 0) {
        stemsSvg += '<rect x="' + (x - 2.4).toFixed(1) + '" y="' + (y - 2.4).toFixed(1) + '" width="4.8" height="4.8" fill="' + col + '"/>';
      }
      cumPts.push([x, yCum(r.cum)]);
    });

    const cumPoly = cumPts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    const lastCum = cumPts[n - 1];
    const overlaySvg =
      '<polyline points="' + cumPoly + '" fill="none" stroke="#1E40AF" stroke-width="' + swBoost(1.9, vp) + '"/>' +
      '<rect x="' + (lastCum[0] - 3).toFixed(1) + '" y="' + (lastCum[1] - 3).toFixed(1) + '" width="6" height="6" fill="#1E40AF"/>';

    const xIdx = vp.mobile ? pickMobileXTicks(n, xPos, vp, 74) : pickLabelIndices(n, 7);
    let xSvg = '';
    let lastWhaleTickX = -999;
    xIdx.forEach(function (i) {
      const x = xPos(i);
      if (!vp.mobile && x - lastWhaleTickX < 74) return;
      lastWhaleTickX = x;
      xSvg += '<line x1="' + x.toFixed(1) + '" y1="' + (padT + plotH) + '" x2="' + x.toFixed(1) + '" y2="' + (padT + plotH + 4) + '" stroke="#000000" stroke-width="1"/>';
      if (vp.mobile) {
        xSvg += svgEdgeSafeXTick(x, h - 8, fmtDateAxis(rows[i].d, false), vp, { fill: '#737373' });
      } else {
        xSvg += '<text x="' + x.toFixed(1) + '" y="' + (h - 10) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="11" fill="#737373">' + fmtDateAxis(rows[i].d, false) + '</text>';
      }
    });

    const bandW = n > 1 ? (plotW - 16) / (n - 1) : plotW;
    let hitsSvg = '';
    rows.forEach(function (r, i) {
      const x = xPos(i);
      const rx = Math.max(padL, x - bandW / 2);
      const rw = Math.min(w - padR, x + bandW / 2) - rx;
      const tipRows = [
        ['Whale → CEX', '+' + fmtIotaExact(r.w2c, 0) + ' (' + r.w2cTx + ' TX)', '#DC2626'],
        ['CEX → Whale', '-' + fmtIotaExact(r.c2w, 0) + ' (' + r.c2wTx + ' TX)', '#15803D'],
        [isDe ? 'Tages-Netto' : 'Daily Net Whale → CEX', fmtSignedIota(r.net, 0), r.net >= 0 ? '#DC2626' : '#15803D'],
        [isDe ? 'Kumuliertes Netto' : 'Window Cumulative Net', fmtSignedIota(r.cum, 0), '#1E40AF'],
        ['Whale ↔ Whale', fmtIotaExact(r.w2w, 0), '#4A4A4A']
      ];
      hitsSvg +=
        '<g class="chart-hit tip-trigger" data-cx="' + x.toFixed(1) + '" data-tip-title="' + escAttr(formatDateWithWeekday(r.d, lang)) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '">' +
          '<rect x="' + rx.toFixed(2) + '" y="' + padT + '" width="' + Math.max(1.5, rw).toFixed(2) + '" height="' + plotH + '" fill="transparent"/>' +
          '<line class="chart-cursor-line" x1="' + x.toFixed(1) + '" y1="' + padT + '" x2="' + x.toFixed(1) + '" y2="' + (padT + plotH) + '" stroke="#000000" stroke-width="1" stroke-dasharray="2 2"/>' +
          '<rect class="chart-cursor-line" x="' + (cumPts[i][0] - 3).toFixed(1) + '" y="' + (cumPts[i][1] - 3).toFixed(1) + '" width="6" height="6" fill="#1E40AF" stroke="#FFFFFF" stroke-width="1"/>' +
        '</g>';
    });

    return (
      '<svg class="chart-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Whale-to-CEX Daily Net Flow Stem Chart">' +
        gridSvg +
        stemsSvg +
        overlaySvg +
        xSvg +
        hitsSvg +
      '</svg>'
    );
  }

  /* ------------------------------------------------------------------------
     4C. 360-Day Weekly Liquid Balance Trajectory (Wallet Dossier #wallet/<id>)
     ------------------------------------------------------------------------ */
  function renderWalletTrajectoryChart(weeklyRows, opts) {
    const lang = (opts && opts.lang) || 'en';
    const isDe = lang === 'de';
    const vp = getChartViewport(opts, {
      deskW: 1080, deskH: 232, deskPadL: 70, deskPadR: 24, deskPadT: 24, deskPadB: 34,
      mobH: 228, mobPadT: 36, mobHeader: true
    });
    const w = vp.w;
    const h = vp.h;
    const padL = vp.padL;
    const padR = vp.padR;
    const padT = vp.padT;
    const padB = vp.padB;
    const plotW = vp.plotW;
    const plotH = vp.plotH;

    if (!weeklyRows || !weeklyRows.length) {
      return '<svg class="chart-svg" viewBox="0 0 ' + w + ' ' + h + '"></svg>';
    }

    const n = weeklyRows.length;
    const vals = weeklyRows.map(function (r) { return Math.max(0, Number(r.bal_iota || 0)); });
    const maxVal = Math.max.apply(null, vals);
    const steps = vp.ySteps;
    const yMax = niceCeilingSteps(Math.max(maxVal * 1.1, 100), steps);

    function xPos(i) {
      return n === 1 ? padL + plotW / 2 : padL + (i / (n - 1)) * plotW;
    }
    function yPos(val) {
      return padT + (1 - (Math.max(0, val) / yMax)) * plotH;
    }

    let gridSvg = '';
    for (let t = 0; t <= steps; t++) {
      const v = (yMax / steps) * t;
      const y = yPos(v);
      gridSvg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + y.toFixed(1) + '" stroke="' + (t === 0 ? '#000000' : (vp.mobile ? '#E2E2E2' : '#EFEFEF')) + '" stroke-width="1"/>';
      if (vp.insetY) {
        gridSvg += svgInsetYLabel(padL + 2, y, fmtCompactAxis(v), { anchor: 'start', fill: t === 0 ? '#000000' : '#52525B', fs: vp.fsAxis });
      } else {
        gridSvg += '<text x="' + (padL - 10) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#737373">' + fmtCompactAxis(v) + '</text>';
      }
    }
    const axisTitle = (opts && opts.axisTitle) || (isDe
      ? (vp.mobile ? 'LIQUIDER BESTAND (IOTA)' : 'LIQUIDER BESTAND (IOTA · 53 WOCHEN-SNAPSHOTS)')
      : (vp.mobile ? 'LIQUID BALANCE (IOTA)' : 'LIQUID BALANCE (IOTA · 53 WEEKLY SNAPSHOTS)'));
    if (vp.mobile) {
      gridSvg += svgMobHeader(vp, axisTitle, fmtIotaCompact(vals[n - 1]), { leftFill: '#1E40AF', rightFill: '#111827' });
    } else {
      gridSvg += '<text x="' + padL + '" y="14" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#1E40AF">' + escText(axisTitle) + '</text>';
    }

    const pts = vals.map(function (v, i) { return [xPos(i), yPos(v)]; });
    const poly = pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    const baseY = (padT + plotH).toFixed(1);
    const area = pts[0][0].toFixed(1) + ',' + baseY + ' ' + poly + ' ' + pts[n - 1][0].toFixed(1) + ',' + baseY;
    const lastPt = pts[n - 1];

    const seriesSvg =
      '<polygon points="' + area + '" fill="#1E40AF" fill-opacity="0.075"/>' +
      '<polyline points="' + poly + '" fill="none" stroke="#1E40AF" stroke-width="' + swBoost(1.9, vp) + '"/>' +
      '<rect x="' + (lastPt[0] - 3).toFixed(1) + '" y="' + (lastPt[1] - 3).toFixed(1) + '" width="6" height="6" fill="#1E40AF"/>';

    const xIdx = vp.mobile ? pickMobileXTicks(n, xPos, vp, 78) : pickLabelIndices(n, 7);
    let xSvg = '';
    xIdx.forEach(function (i) {
      const x = xPos(i);
      xSvg += '<line x1="' + x.toFixed(1) + '" y1="' + (padT + plotH) + '" x2="' + x.toFixed(1) + '" y2="' + (padT + plotH + 4) + '" stroke="#000000" stroke-width="1"/>';
      if (vp.mobile) {
        xSvg += svgEdgeSafeXTick(x, h - 8, fmtDateAxis(weeklyRows[i].d, true), vp, { fill: '#737373' });
      } else {
        xSvg += '<text x="' + x.toFixed(1) + '" y="' + (h - 10) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="11" fill="#737373">' + fmtDateAxis(weeklyRows[i].d, true) + '</text>';
      }
    });

    const bandW = n > 1 ? plotW / (n - 1) : plotW;
    let hitsSvg = '';
    weeklyRows.forEach(function (r, i) {
      const x = xPos(i);
      const rx = Math.max(padL, x - bandW / 2);
      const rw = Math.min(w - padR, x + bandW / 2) - rx;
      const cur = vals[i];
      const prev = i > 0 ? vals[i - 1] : cur;
      const wDelta = cur - prev;
      const tipRows = [
        [isDe ? 'Liquider Bestand' : 'Liquid Balance', fmtIotaExact(cur, 0), '#1E40AF'],
        [isDe ? 'Veränderung ggü. Vorwoche' : 'WoW Delta', fmtSignedIota(wDelta, 0), wDelta > 0 ? '#15803D' : wDelta < 0 ? '#B45309' : '#737373']
      ];
      hitsSvg +=
        '<g class="chart-hit tip-trigger" data-cx="' + x.toFixed(1) + '" data-tip-title="' + escAttr(formatDateWithWeekday(r.d, lang)) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '">' +
          '<rect x="' + rx.toFixed(2) + '" y="' + padT + '" width="' + Math.max(1.5, rw).toFixed(2) + '" height="' + plotH + '" fill="transparent"/>' +
          '<line class="chart-cursor-line" x1="' + x.toFixed(1) + '" y1="' + padT + '" x2="' + x.toFixed(1) + '" y2="' + (padT + plotH) + '" stroke="#000000" stroke-width="1" stroke-dasharray="2 2"/>' +
          '<rect class="chart-cursor-line" x="' + (pts[i][0] - 3).toFixed(1) + '" y="' + (pts[i][1] - 3).toFixed(1) + '" width="6" height="6" fill="#1E40AF" stroke="#FFFFFF" stroke-width="1"/>' +
        '</g>';
    });

    return (
      '<svg class="chart-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Wallet 360-Day Weekly Liquid Balance">' +
        gridSvg +
        seriesSvg +
        xSvg +
        hitsSvg +
      '</svg>'
    );
  }

  /* ------------------------------------------------------------------------
     4D. REAL Markets Multi-Horizon Forensics Chart (#real-markets: 30D|90D|ALL)
         Modes: 'trades_cranks' (dual-axis trades + cranks) | 'humans'
     ------------------------------------------------------------------------ */
  function renderRealMarketsForensicsChart(dailyRows, opts) {
    const mode = (opts && opts.mode) || 'trades_cranks';
    const lang = (opts && opts.lang) || 'en';
    const isDe = lang === 'de';
    const winLabel = (opts && opts.windowLabel) ? String(opts.windowLabel).trim() : '';
    const isHumans = mode === 'humans';
    const vp = getChartViewport(opts, {
      deskW: 1080, deskH: 252, deskPadL: 62, deskPadR: isHumans ? 24 : 68, deskPadT: 26, deskPadB: 34,
      mobH: 240, mobPadT: 36, mobHeader: true, dualY: !isHumans
    });
    const w = vp.w;
    const h = vp.h;
    const padL = vp.padL;
    const padR = vp.padR;
    const padT = vp.padT;
    const padB = vp.padB;
    const plotW = vp.plotW;
    const plotH = vp.plotH;

    if (!dailyRows || !dailyRows.length) {
      return '<svg class="chart-svg" viewBox="0 0 ' + w + ' ' + h + '"></svg>';
    }

    const n = dailyRows.length;
    const leftVals = dailyRows.map(function (r) {
      return isHumans ? Number(r.active_human_wallets || 0) : Number(r.matched_trades_tx || 0);
    });
    const rightVals = dailyRows.map(function (r) { return Number(r.pure_crank_tx || 0); });

    const maxLeft = Math.max.apply(null, leftVals);
    const maxRight = Math.max.apply(null, rightVals);
    const steps = vp.ySteps;
    const yMaxLeft = isHumans
      ? Math.ceil(Math.max(maxLeft * 1.15, steps * 2) / steps) * steps
      : niceCeilingSteps(Math.max(maxLeft * 1.15, 10000), steps);
    const yMaxRight = niceCeilingSteps(Math.max(maxRight * 1.12, 100000), steps);

    function xPos(i) {
      return n === 1 ? padL + plotW / 2 : padL + ((i + 0.5) / n) * plotW;
    }
    function yLeft(v) { return padT + (1 - v / yMaxLeft) * plotH; }
    function yRight(v) { return padT + (1 - v / yMaxRight) * plotH; }

    let gridSvg = '';
    for (let t = 0; t <= steps; t++) {
      const vl = (yMaxLeft / steps) * t;
      const y = yLeft(vl);
      gridSvg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + y.toFixed(1) + '" stroke="' + (t === 0 ? '#000000' : (vp.mobile ? '#E2E2E2' : '#ECECEC')) + '" stroke-width="1"/>';
      if (vp.insetY) {
        gridSvg += svgInsetYLabel(padL + 2, y, isHumans ? fmtInt(vl) : fmtCompactAxis(vl), { anchor: 'start', fill: t === 0 ? '#000000' : (isHumans ? '#15803D' : '#1E40AF'), fs: vp.fsAxis });
        if (!isHumans) {
          const vr = (yMaxRight / steps) * t;
          gridSvg += svgInsetYLabel(w - padR - 2, y, fmtCompactAxis(vr), { anchor: 'end', fill: t === 0 ? '#000000' : '#B45309', fs: vp.fsAxis });
        }
      } else {
        gridSvg += '<text x="' + (padL - 10) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="' + (isHumans ? '#15803D' : '#1E40AF') + '">' + (isHumans ? fmtInt(vl) : fmtCompactAxis(vl)) + '</text>';
        if (!isHumans) {
          const vr = (yMaxRight / steps) * t;
          gridSvg += '<text x="' + (w - padR + 10) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="start" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#B45309">' + fmtCompactAxis(vr) + '</text>';
        }
      }
    }

    const winSuffix = winLabel ? (' · ' + winLabel.toUpperCase()) : '';
    if (vp.mobile) {
      if (isHumans) {
        gridSvg += svgMobHeader(vp, isDe ? 'TRADER-WALLETS / TAG' : 'HUMAN WALLETS / DAY', winLabel ? winLabel.toUpperCase() : '', { leftFill: '#15803D', rightFill: '#737373' });
      } else {
        gridSvg += svgMobHeader(vp, isDe ? '■ TRADES / TAG' : '■ TRADES / DAY', isDe ? '┄ CRANKS / TAG' : '┄ CRANKS / DAY', { leftFill: '#1E40AF', rightFill: '#B45309' });
      }
    } else if (isHumans) {
      gridSvg += '<text x="' + padL + '" y="14" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#15803D">' + escText((isDe ? 'AKTIVE MENSCHLICHE TRADER-WALLETS / TAG' : 'ACTIVE HUMAN TRADER WALLETS / DAY') + winSuffix) + '</text>';
    } else {
      gridSvg += '<text x="' + padL + '" y="14" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#1E40AF">' + escText((isDe ? 'GEMATCHTE ON-CHAIN TRADES / TAG' : 'MATCHED ON-CHAIN TRADES / DAY') + winSuffix) + '</text>';
      gridSvg += '<text x="' + (w - padR) + '" y="14" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#B45309">' + escText(isDe ? 'REINE CRANKS & ORACLES / TAG' : 'PURE CRANKS & ORACLES / DAY') + '</text>';
    }

    const slotW = plotW / n;
    const barW = vp.mobile
      ? Math.max(2, Math.min(18, slotW * 0.66))
      : (n <= 35 ? Math.max(8, slotW * 0.54) : n <= 105 ? Math.max(3.2, slotW * 0.62) : Math.max(2, slotW * 0.66));
    const useBarStroke = n <= 45;
    const leftColor = isHumans ? '#15803D' : '#1E40AF';
    const leftPts = [];
    const rightPts = [];
    let barsSvg = '';

    dailyRows.forEach(function (r, i) {
      const cx = xPos(i);
      const yl = yLeft(leftVals[i]);
      leftPts.push([cx, yl]);
      rightPts.push([cx, yRight(rightVals[i])]);
      if (leftVals[i] > 0) {
        const bh = Math.max(1.5, (padT + plotH) - yl);
        barsSvg += '<rect x="' + (cx - barW / 2).toFixed(1) + '" y="' + yl.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + bh.toFixed(1) + '" fill="' + leftColor + '" fill-opacity="' + (useBarStroke ? '0.22' : '0.32') + '"' + (useBarStroke ? (' stroke="' + leftColor + '" stroke-width="1"') : '') + '/>';
      }
    });

    const leftPoly = leftPts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    const rightPoly = rightPts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    let linesSvg = '<polyline points="' + leftPoly + '" fill="none" stroke="' + leftColor + '" stroke-width="' + swBoost(1.8, vp) + '"/>';
    if (!isHumans) {
      linesSvg += '<polyline points="' + rightPoly + '" fill="none" stroke="#B45309" stroke-width="' + swBoost(1.7, vp) + '" stroke-dasharray="4 3"/>';
    }

    const xIdx = vp.mobile ? pickMobileXTicks(n, xPos, vp, 74) : pickLabelIndices(n, 7);
    let xSvg = '';
    let lastRmTickX = -999;
    xIdx.forEach(function (i) {
      const x = xPos(i);
      if (!vp.mobile && x - lastRmTickX < 74) return;
      lastRmTickX = x;
      xSvg += '<line x1="' + x.toFixed(1) + '" y1="' + (padT + plotH) + '" x2="' + x.toFixed(1) + '" y2="' + (padT + plotH + 4) + '" stroke="#000000" stroke-width="1"/>';
      if (vp.mobile) {
        xSvg += svgEdgeSafeXTick(x, h - 8, fmtDateAxis(dailyRows[i].d, false), vp, { fill: '#737373' });
      } else {
        xSvg += '<text x="' + x.toFixed(1) + '" y="' + (h - 10) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="11" fill="#737373">' + fmtDateAxis(dailyRows[i].d, false) + '</text>';
      }
    });

    let hitsSvg = '';
    dailyRows.forEach(function (r, i) {
      const cx = xPos(i);
      const rx = Math.max(padL, cx - slotW / 2);
      const rw = Math.min(w - padR, cx + slotW / 2) - rx;
      const tipRows = [
        [isDe ? 'Gematchte Trades' : 'Matched Trades', fmtInt(r.matched_trades_tx) + ' TX', '#1E40AF'],
        [isDe ? 'Reine Cranks & Oracles' : 'Pure Cranks & Oracles', fmtInt(r.pure_crank_tx) + ' TX', '#B45309'],
        [isDe ? 'Gesamte PTBs' : 'Total PTBs', fmtInt(r.total_tx) + ' TX', '#000000'],
        [isDe ? 'Aktive menschl. Wallets' : 'Active Human Wallets', fmtInt(r.active_human_wallets), '#15803D'],
        [isDe ? 'Ein-/Auszahlungs-TX' : 'Deposit / Withdraw TX', fmtInt(r.user_deposit_withdraw_tx) + ' TX', '#0F766E']
      ];
      if (r.liquidations_tx != null) {
        tipRows.push([isDe ? 'Liquidationen' : 'Liquidations', fmtInt(r.liquidations_tx) + ' TX', Number(r.liquidations_tx) > 0 ? '#DC2626' : '#737373']);
      }
      tipRows.push([isDe ? 'Gas Verbrannt' : 'Gas Burned', '🔥 ' + fmtIotaExact(r.gas_burned_iota, 1), '#4A4A4A']);
      hitsSvg +=
        '<g class="chart-hit tip-trigger" data-cx="' + cx.toFixed(1) + '" data-tip-title="' + escAttr(formatDateWithWeekday(r.d, lang)) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '">' +
          '<rect x="' + rx.toFixed(2) + '" y="' + padT + '" width="' + Math.max(1.5, rw).toFixed(2) + '" height="' + plotH + '" fill="transparent"/>' +
          '<line class="chart-cursor-line" x1="' + cx.toFixed(1) + '" y1="' + padT + '" x2="' + cx.toFixed(1) + '" y2="' + (padT + plotH) + '" stroke="#000000" stroke-width="1" stroke-dasharray="2 2"/>' +
          '<rect class="chart-cursor-line" x="' + (leftPts[i][0] - 3).toFixed(1) + '" y="' + (leftPts[i][1] - 3).toFixed(1) + '" width="6" height="6" fill="' + leftColor + '" stroke="#FFFFFF" stroke-width="1"/>' +
        '</g>';
    });

    const ariaLbl = 'REAL Markets ' + (winLabel || (n + 'D')) + ' Forensics Chart';
    return (
      '<svg class="chart-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + escAttr(ariaLbl) + '">' +
        gridSvg +
        barsSvg +
        linesSvg +
        xSvg +
        hitsSvg +
      '</svg>'
    );
  }

  /* ------------------------------------------------------------------------
     5A. Visual Real Staking Yield Explainer SVG (Monetary #section-yield)
     ------------------------------------------------------------------------ */
  function renderRealYieldExplainerChart(opts) {
    const o = opts || {};
    const nom = Number(o.nominalApy || 10.72);
    const infl = Number(o.inflationPct || 5.53);
    const real = Number(o.realYieldPct || 4.92);
    const lbl = o.labels || {};
    const lang = o.lang || 'en';
    const isDe = lang === 'de';
    const vp = getChartViewport(o, {
      deskW: 640, deskH: 196, deskPadL: 16, deskPadR: 16,
      mobH: 214, mobPadL: 8, mobPadR: 8, mobInsetY: false
    });

    if (vp.mobile) {
      const w = vp.w;
      const h = vp.h;
      const padL = vp.padL;
      const padR = vp.padR;
      const plotW = w - padL - padR;
      const minPct = -8;
      const maxPct = 13.5;
      function xPctM(v) { return padL + ((v - minPct) / (maxPct - minPct)) * plotW; }
      const zeroX = xPctM(0);
      const nonX = xPctM(-infl);
      const nonW = Math.max(4, zeroX - nonX);
      const nomX = xPctM(nom);
      const realX = xPctM(real);

      let g = '';
      [-5, 0, 5, 10].forEach(function (tk) {
        const x = xPctM(tk);
        const isZ = tk === 0;
        g += '<line x1="' + x.toFixed(1) + '" y1="30" x2="' + x.toFixed(1) + '" y2="66" stroke="' + (isZ ? '#000000' : '#E2E2E2') + '" stroke-width="' + (isZ ? '1.3' : '1') + '"/>';
        g += '<line x1="' + x.toFixed(1) + '" y1="118" x2="' + x.toFixed(1) + '" y2="156" stroke="' + (isZ ? '#000000' : '#E2E2E2') + '" stroke-width="' + (isZ ? '1.3' : '1') + '"/>';
        g += svgEdgeSafeXTick(x, h - 8, (tk > 0 ? '+' + tk : tk) + '%', vp, { fill: isZ ? '#000000' : '#52525B', fw: isZ ? '600' : '400' });
      });

      const nonTitle = isDe ? 'OHNE STAKING (0% NOM.)' : 'NON-STAKER (0% NOM.)';
      const stakerTitle = isDe ? 'AKTIVER STAKER (NETTO)' : 'ACTIVE STAKER (NET)';
      const nonNote = truncText(lbl.nonStakerNote || (isDe ? 'Reale Kaufkraft-Verwässerung / Jahr' : 'Real purchasing-power dilution / yr'), 36);

      return (
        '<svg class="chart-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Real Staking Yield Visual Comparison">' +
          g +
          '<text x="' + padL + '" y="20" font-family="IBM Plex Mono, monospace" font-size="11.5" font-weight="600" fill="#000000">' + escText(nonTitle) + '</text>' +
          '<text x="' + (w - padR) + '" y="20" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="11.5" font-weight="700" fill="#DC2626">-' + infl.toFixed(2) + '%</text>' +
          '<rect x="' + padL + '" y="36" width="' + plotW + '" height="22" fill="#FAFAFA"/>' +
          '<rect x="' + nonX.toFixed(1) + '" y="36" width="' + nonW.toFixed(1) + '" height="22" fill="#DC2626" fill-opacity="0.22" stroke="#DC2626" stroke-width="1.5"/>' +
          '<text x="' + padL + '" y="80" font-family="IBM Plex Sans, sans-serif" font-size="11.5" fill="#52525B">' + escText(nonNote) + '</text>' +
          '<line x1="' + padL + '" y1="92" x2="' + (w - padR) + '" y2="92" stroke="#E2E2E2" stroke-width="1"/>' +
          '<text x="' + padL + '" y="110" font-family="IBM Plex Mono, monospace" font-size="11.5" font-weight="600" fill="#000000">' + escText(stakerTitle) + '</text>' +
          '<text x="' + (w - padR) + '" y="110" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="11.5" font-weight="700" fill="#15803D">+' + real.toFixed(2) + '% REAL</text>' +
          '<rect x="' + padL + '" y="124" width="' + plotW + '" height="22" fill="#FAFAFA"/>' +
          '<rect x="' + zeroX.toFixed(1) + '" y="124" width="' + Math.max(4, nomX - zeroX).toFixed(1) + '" height="22" fill="#1E40AF" fill-opacity="0.08" stroke="#1E40AF" stroke-width="1.2" stroke-dasharray="3 2"/>' +
          '<rect x="' + zeroX.toFixed(1) + '" y="124" width="' + Math.max(4, realX - zeroX).toFixed(1) + '" height="22" fill="#15803D" fill-opacity="0.26" stroke="#15803D" stroke-width="1.6"/>' +
          '<text x="' + padL + '" y="172" font-family="IBM Plex Mono, monospace" font-size="11.5" font-weight="600" fill="#1E40AF">+' + nom.toFixed(2) + '% NOM.</text>' +
          '<text x="' + (w - padR) + '" y="172" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="11.5" font-weight="600" fill="#B45309">−' + infl.toFixed(2) + '% INFL.</text>' +
          '<line x1="' + padL + '" y1="184" x2="' + (w - padR) + '" y2="184" stroke="#E2E2E2" stroke-width="1"/>' +
        '</svg>'
      );
    }

    const w = 640;
    const h = 196;
    const padL = 16;
    const padR = 16;
    const minPct = -8;
    const maxPct = 13.5;
    const plotW = w - padL - padR;

    function xPct(v) {
      return padL + ((v - minPct) / (maxPct - minPct)) * plotW;
    }

    const zeroX = xPct(0);
    const ticks = [-5, 0, 5, 10];
    let gridSvg = '';
    ticks.forEach(function (tk) {
      const x = xPct(tk);
      const isZ = tk === 0;
      gridSvg += '<line x1="' + x.toFixed(1) + '" y1="40" x2="' + x.toFixed(1) + '" y2="82" stroke="' + (isZ ? '#000000' : '#EFEFEF') + '" stroke-width="' + (isZ ? '1.3' : '1') + '"/>';
      gridSvg += '<line x1="' + x.toFixed(1) + '" y1="116" x2="' + x.toFixed(1) + '" y2="' + (h - 24) + '" stroke="' + (isZ ? '#000000' : '#EFEFEF') + '" stroke-width="' + (isZ ? '1.3' : '1') + '"/>';
      gridSvg += '<text x="' + x.toFixed(1) + '" y="' + (h - 8) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="' + (isZ ? '600' : '400') + '" fill="' + (isZ ? '#000000' : '#737373') + '">' + (tk > 0 ? '+' + tk : tk) + '%</text>';
    });

    const nonX = xPct(-infl);
    const nonW = zeroX - nonX;
    const row1Y = 48;

    const nomX = xPct(nom);
    const realX = xPct(real);
    const row2Y = 122;

    return (
      '<svg class="chart-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Real Staking Yield Visual Comparison">' +
        gridSvg +
        '<text x="' + padL + '" y="30" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="600" letter-spacing="0.05em" fill="#000000">' + escText(lbl.nonStaker || 'NON-STAKER (0.00% NOMINAL − ANNUAL SUPPLY INFLATION)') + '</text>' +
        '<rect x="' + nonX.toFixed(1) + '" y="' + row1Y + '" width="' + nonW.toFixed(1) + '" height="24" fill="#DC2626" fill-opacity="0.16" stroke="#DC2626" stroke-width="1.4"/>' +
        '<text x="' + (nonX + nonW / 2).toFixed(1) + '" y="' + (row1Y + 15.5) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="600" fill="#DC2626">-' + infl.toFixed(2) + '%</text>' +
        '<text x="' + (zeroX + 10).toFixed(1) + '" y="' + (row1Y + 15.5) + '" font-family="IBM Plex Sans, sans-serif" font-size="11.5" fill="#737373">' + escText(lbl.nonStakerNote || 'Real purchasing-power dilution / yr') + '</text>' +
        '<line x1="' + padL + '" y1="90" x2="' + (w - padR) + '" y2="90" stroke="#ECECEC" stroke-width="1"/>' +
        '<text x="' + padL + '" y="108" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="600" letter-spacing="0.05em" fill="#000000">' + escText(lbl.staker || 'ACTIVE STAKER (AVG VALIDATOR · NOMINAL APY MINUS INFLATION)') + '</text>' +
        '<rect x="' + zeroX.toFixed(1) + '" y="' + row2Y + '" width="' + (nomX - zeroX).toFixed(1) + '" height="24" fill="#1E40AF" fill-opacity="0.07" stroke="#1E40AF" stroke-width="1.2" stroke-dasharray="3 2"/>' +
        '<line x1="' + realX.toFixed(1) + '" y1="' + (row2Y + 12) + '" x2="' + nomX.toFixed(1) + '" y2="' + (row2Y + 12) + '" stroke="#B45309" stroke-width="1" stroke-dasharray="2 2"/>' +
        '<text x="' + ((realX + nomX) / 2).toFixed(1) + '" y="' + (row2Y + 37) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#B45309">−' + infl.toFixed(2) + '% ' + escText(lbl.inflShort || 'INFL. DRAG') + '</text>' +
        '<text x="' + (nomX + 6).toFixed(1) + '" y="' + (row2Y + 15.5) + '" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="500" fill="#1E40AF">+' + nom.toFixed(2) + '%</text>' +
        '<rect x="' + zeroX.toFixed(1) + '" y="' + row2Y + '" width="' + (realX - zeroX).toFixed(1) + '" height="24" fill="#15803D" fill-opacity="0.22" stroke="#15803D" stroke-width="1.6"/>' +
        '<text x="' + ((zeroX + realX) / 2).toFixed(1) + '" y="' + (row2Y + 15.5) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="11.5" font-weight="600" fill="#15803D">+' + real.toFixed(2) + '%</text>' +
        '<text x="' + (zeroX + 2).toFixed(1) + '" y="' + (row2Y + 37) + '" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="#15803D">' + escText(lbl.realShort || 'NET REAL YIELD') + '</text>' +
      '</svg>'
    );
  }

  /* ------------------------------------------------------------------------
     5B. Long-Horizon Epoch / Sector / Project Gas Burn Chart (Monetary #section-burn)
         Wave-5 Upgrade: Supports Stacked | Total mode via opts.stacked &
         opts.stackSeries ([{ key, label, color, values[] }]) OR auto-extracts
         from opts.snapshot + opts.bucket ('all'|'hft'|'real_world'|'frameworks_residual'|'frameworks_full'|'defi').
         100% backward-compatible with (epochs, opts) & polymorphic (container, epochs, opts).
     ------------------------------------------------------------------------ */
  function buildAutoBurnStackSeries(epochs, snapshot, bucket, isDe) {
    if (!snapshot || !epochs || !epochs.length) return null;
    const sh = snapshot.sentio_historical || {};
    const bKey = String(bucket || 'all');

    if (bKey === 'all') {
      const byDay = {};
      (sh.daily_activity_all || []).forEach(function (r) {
        if (r && r.d) byDay[r.d] = r;
      });
      const segDefs = [
        { key: 'hft', field: 'hft_g', label: isDe ? 'HFT Perps & Oracles' : 'HFT Perps & Oracles', color: '#B45309' },
        { key: 'defi', field: 'defi_g', label: isDe ? 'DeFi, Bridge & Nativ' : 'DeFi, Bridge & Native', color: '#0F766E' },
        { key: 'rwp', field: 'rwp_g', label: isDe ? 'Realwirtschafts-Projekte' : 'Real-World Projects', color: '#15803D' },
        { key: 'fw', field: 'fw_g', label: isDe ? 'IOTA Frameworks (Rest)' : 'IOTA Frameworks (Residual)', color: '#1E40AF' }
      ];
      let matched = 0;
      const out = segDefs.map(function (sd) {
        return { key: sd.key, label: sd.label, color: sd.color, values: [] };
      });
      epochs.forEach(function (e) {
        const dRow = byDay[e.date_utc];
        if (dRow) matched += 1;
        segDefs.forEach(function (sd, idx) {
          out[idx].values.push(dRow ? Math.max(0, Number(dRow[sd.field] || 0)) : 0);
        });
      });
      return matched > 0 ? out : null;
    }

    const dgs = sh.daily_gas_stacked_180d || {};
    const bucketMap = dgs[bKey];
    const dates180 = dgs.dates_utc || [];
    if (!bucketMap || !dates180.length) return null;

    const idxByDate = {};
    dates180.forEach(function (d, idx) { idxByDate[d] = idx; });
    const allCovered = epochs.every(function (e) { return idxByDate[e.date_utc] != null; });
    if (!allCovered) return null;

    const labels = dgs.entity_labels || {};
    const otherLbl = (dgs.bucket_other_labels && dgs.bucket_other_labels[bKey]) || (isDe ? 'Sonstige' : 'Other');
    const colorMap = {
      'real-markets-primary': '#B45309',
      'pyth-lazer': '#1E40AF',
      'real-markets-secondary': '#64748B',
      'turingcerts': '#15803D',
      'twin-immutable-proof': '#1E40AF',
      'jumbo-block': '#0F766E',
      'objectid': '#B45309',
      'iota-trade-finance': '#7C3AED',
      'iota-notarization': '#1E40AF',
      'iota-identity': '#15803D',
      'wot-id': '#B45309',
      'iota-audit-trails': '#0F766E',
      'iota-hierarchies': '#64748B',
      'layerzero-v2': '#1E40AF',
      'tokenlabs': '#0F766E',
      'swirl-v2': '#B45309',
      'pools-finance': '#15803D',
      'virtue-money': '#DC2626',
      'other': '#94A3B8'
    };
    const fallbackPalette = ['#1E40AF', '#15803D', '#B45309', '#0F766E', '#64748B', '#94A3B8'];
    return Object.keys(bucketMap).map(function (ek, idx) {
      const arr = bucketMap[ek] || [];
      return {
        key: ek,
        label: ek === 'other' ? otherLbl : (labels[ek] || ek),
        color: colorMap[ek] || fallbackPalette[idx % fallbackPalette.length],
        values: epochs.map(function (e) {
          const di = idxByDate[e.date_utc];
          return di != null ? Math.max(0, Number(arr[di] || 0)) : 0;
        })
      };
    });
  }

  function renderEpochBurnChart(arg1, arg2, arg3) {
    let container = null;
    let epochs = null;
    let opts = {};
    if (isDomContainer(arg1)) {
      container = arg1;
      epochs = arg2;
      opts = arg3 || {};
    } else if (arg1 === null && Array.isArray(arg2)) {
      epochs = arg2;
      opts = arg3 || {};
    } else {
      epochs = arg1;
      opts = arg2 || {};
    }

    const lang = (opts && opts.lang) || 'en';
    const isDe = lang === 'de';
    const isFiltered = Boolean(opts && opts.filtered);
    const barColor = (opts && opts.barColor) || '#B45309';
    const sourceLabel = (opts && opts.sourceLabel) || (isDe ? 'Gas Verbrannt' : 'Gas Burned');
    const vp = getChartViewport(opts, {
      deskW: 1080, deskH: 258, deskPadL: 62, deskPadR: 68, deskPadT: 28, deskPadB: 34,
      mobH: 242, mobPadT: 36, mobHeader: true, dualY: true
    });
    const w = vp.w;
    const h = vp.h;
    const padL = vp.padL;
    const padR = vp.padR;
    const padT = vp.padT;
    const padB = vp.padB;
    const plotW = vp.plotW;
    const plotH = vp.plotH;
    const baseY = padT + plotH;

    if (!epochs || epochs.length === 0) {
      const emptySvg = '<svg class="chart-svg" viewBox="0 0 ' + w + ' ' + h + '"></svg>';
      if (container) container.innerHTML = emptySvg;
      return emptySvg;
    }

    const n = epochs.length;
    const wantStacked = opts && opts.stacked !== false;
    let stackSeries = null;
    if (wantStacked && opts && Array.isArray(opts.stackSeries) && opts.stackSeries.length) {
      stackSeries = opts.stackSeries.filter(function (s) {
        return s && Array.isArray(s.values) && s.values.length >= n;
      });
    } else if (wantStacked && opts && opts.snapshot) {
      stackSeries = buildAutoBurnStackSeries(epochs, opts.snapshot, opts.bucket || (isFiltered ? '' : 'all'), isDe);
    }
    const isStacked = Boolean(stackSeries && stackSeries.length > 0);

    const stackTotals = epochs.map(function (e, i) {
      if (!isStacked) return Number(e.gas_burned_iota || 0);
      let sum = 0;
      for (let si = 0; si < stackSeries.length; si++) {
        sum += Math.max(0, Number(stackSeries[si].values[i] || 0));
      }
      return sum;
    });

    const maxBurnRaw = Math.max.apply(null, epochs.map(function (e, i) {
      return Math.max(Number(e.gas_burned_iota || 0), stackTotals[i]);
    }));
    const maxCumRaw = Math.max.apply(null, epochs.map(function (e) { return Number(e.cumulative_burned_iota || 0); }));
    const steps = vp.ySteps;
    const maxBurn = maxBurnRaw <= 0 ? 1 : (maxBurnRaw < 1 ? niceCeilingSteps(maxBurnRaw * 1.2, steps) : niceCeilingSteps(Math.max(maxBurnRaw * 1.12, 1), steps));
    const maxCum = maxCumRaw <= 0 ? (steps === 3 ? 3 : 4) : (maxCumRaw < 1 ? niceCeilingSteps(maxCumRaw * 1.2, steps) : niceCeilingSteps(Math.max(maxCumRaw * 1.08, steps), steps));

    function xPos(i) {
      return n === 1 ? padL + plotW / 2 : padL + ((i + 0.5) / n) * plotW;
    }
    function yBurn(v) {
      return padT + (1 - Math.max(0, Number(v || 0)) / maxBurn) * plotH;
    }
    function yCum(v) {
      return padT + (1 - Math.max(0, Number(v || 0)) / maxCum) * plotH;
    }

    const leftAxisColor = isStacked ? '#000000' : barColor;
    const cumLineColor = (opts && opts.cumColor) || (isStacked ? '#000000' : '#1E40AF');

    let gridSvg = '';
    for (let t = 0; t <= steps; t++) {
      const vb = (maxBurn / steps) * t;
      const vc = (maxCum / steps) * t;
      const y = yBurn(vb);
      gridSvg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + y.toFixed(1) + '" stroke="' + (t === 0 ? '#000000' : (vp.mobile ? '#E2E2E2' : '#EFEFEF')) + '" stroke-width="1"/>';
      if (vp.insetY) {
        gridSvg += svgInsetYLabel(padL + 2, y, fmtCompactAxis(vb), { anchor: 'start', fill: t === 0 ? '#000000' : leftAxisColor, fs: vp.fsAxis });
        gridSvg += svgInsetYLabel(w - padR - 2, y, fmtCompactAxis(vc), { anchor: 'end', fill: t === 0 ? '#000000' : cumLineColor, fs: vp.fsAxis });
      } else {
        gridSvg += '<text x="' + (padL - 10) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="' + (t === 0 ? '#000000' : leftAxisColor) + '">' + fmtCompactAxis(vb) + '</text>';
        gridSvg += '<text x="' + (w - padR + 10) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="start" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="' + (t === 0 ? '#000000' : cumLineColor) + '">' + fmtCompactAxis(vc) + '</text>';
      }
    }

    if (vp.mobile) {
      gridSvg += svgMobHeader(
        vp,
        isDe ? 'TAGES-BURN (IOTA)' : 'DAILY BURN (IOTA)',
        isDe ? 'KUM. (IOTA)' : 'CUM. (IOTA)',
        { leftFill: leftAxisColor, rightFill: cumLineColor }
      );
    } else {
      gridSvg += '<text x="' + padL + '" y="15" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="' + (isStacked ? '600' : '400') + '" fill="' + leftAxisColor + '">' + escText(isStacked ? (isDe ? 'TAGES-GAS-BURN GESTAPELT (IOTA)' : 'DAILY GAS BURNED · STACKED (IOTA)') : (isDe ? 'TAGES-GAS-BURN (IOTA)' : 'DAILY GAS BURNED (IOTA)')) + '</text>';
      gridSvg += '<text x="' + (w - padR) + '" y="15" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="' + (isStacked ? '600' : '400') + '" fill="' + cumLineColor + '">' + escText(isDe ? 'KUMULIERTER BURN (IOTA)' : 'CUMULATIVE BURN (IOTA)') + '</text>';
    }

    const slotW = plotW / n;
    const barW = vp.mobile
      ? Math.max(1.5, Math.min(24, slotW * 0.68))
      : (n <= 10 ? Math.min(38, slotW * 0.44) : n <= 35 ? Math.max(8, slotW * 0.58) : n <= 100 ? Math.max(3, slotW * 0.62) : Math.max(1.2, slotW * 0.74));
    const showBarLabels = vp.showInlineBarLabels && n <= 10;

    let barsSvg = '';
    const cumPts = [];
    epochs.forEach(function (e, i) {
      const cx = xPos(i);
      const val = Number(e.gas_burned_iota || 0);
      if (isStacked) {
        let acc = 0;
        stackSeries.forEach(function (seg) {
          const sv = Math.max(0, Number(seg.values[i] || 0));
          if (sv <= 0) return;
          const yBot = yBurn(acc);
          const yTop = yBurn(acc + sv);
          const shPx = Math.max(0.9, yBot - yTop);
          barsSvg += '<rect x="' + (cx - barW / 2).toFixed(2) + '" y="' + (yBot - shPx).toFixed(1) + '" width="' + barW.toFixed(2) + '" height="' + shPx.toFixed(1) + '" fill="' + seg.color + '" fill-opacity="0.86"/>';
          acc += sv;
        });
        if (showBarLabels && (val > 0 || acc > 0)) {
          const dispVal = val > 0 ? val : acc;
          const lblVal = dispVal >= 100 ? fmtInt(dispVal) : dispVal >= 1 ? dispVal.toFixed(1) : dispVal.toFixed(3);
          barsSvg += '<text x="' + cx.toFixed(1) + '" y="' + Math.max(padT + 9, yBurn(acc) - 6).toFixed(1) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="500" fill="#000000">' + lblVal + '</text>';
        }
      } else {
        const topY = yBurn(val);
        const barH = val > 0 ? Math.max(1.2, baseY - topY) : 0;
        if (barH > 0) {
          if (n <= 35) {
            barsSvg += '<rect x="' + (cx - barW / 2).toFixed(1) + '" y="' + topY.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + barH.toFixed(1) + '" fill="' + barColor + '" fill-opacity="0.22" stroke="' + barColor + '" stroke-width="1"/>';
          } else {
            barsSvg += '<rect x="' + (cx - barW / 2).toFixed(2) + '" y="' + topY.toFixed(1) + '" width="' + barW.toFixed(2) + '" height="' + barH.toFixed(1) + '" fill="' + barColor + '" fill-opacity="0.62"/>';
          }
        }
        if (showBarLabels && val > 0) {
          const lblVal = val >= 100 ? fmtInt(val) : val >= 1 ? val.toFixed(1) : val.toFixed(3);
          barsSvg += '<text x="' + cx.toFixed(1) + '" y="' + (topY - 7).toFixed(1) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="500" fill="#000000">' + lblVal + '</text>';
        }
      }
      cumPts.push([cx, yCum(Number(e.cumulative_burned_iota || 0))]);
    });

    const cumPoly = cumPts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    const lastCum = cumPts[cumPts.length - 1];
    let lineSvg =
      (isStacked ? '<polyline points="' + cumPoly + '" fill="none" stroke="#FFFFFF" stroke-width="3.4" stroke-opacity="0.85"/>' : '') +
      '<polyline points="' + cumPoly + '" fill="none" stroke="' + cumLineColor + '" stroke-width="' + swBoost(2, vp) + '"/>';
    if (!vp.mobile && n <= 15) {
      cumPts.forEach(function (p) {
        lineSvg += '<rect x="' + (p[0] - 2.4).toFixed(1) + '" y="' + (p[1] - 2.4).toFixed(1) + '" width="4.8" height="4.8" fill="' + cumLineColor + '"/>';
      });
    } else {
      lineSvg += '<rect x="' + (lastCum[0] - 3).toFixed(1) + '" y="' + (lastCum[1] - 3).toFixed(1) + '" width="6" height="6" fill="' + cumLineColor + '"/>';
    }

    const showYear = n > 190;
    const xIdx = vp.mobile ? pickMobileXTicks(n, xPos, vp, 76) : pickLabelIndices(n, n <= 10 ? n : 7);
    let xSvg = '';
    let lastTickX = -999;
    xIdx.forEach(function (i) {
      const e = epochs[i];
      const cx = xPos(i);
      if (!vp.mobile && cx - lastTickX < 68) return;
      lastTickX = cx;
      const lbl = vp.mobile
        ? (isFiltered ? fmtDateAxis(e.date_utc, showYear) : ('E' + e.epoch))
        : (isFiltered
          ? fmtDateAxis(e.date_utc, showYear)
          : (n <= 10 ? ('E' + e.epoch + ' · ' + fmtDateAxis(e.date_utc, false)) : ('E' + e.epoch + ' (' + fmtDateAxis(e.date_utc, showYear) + ')')));
      xSvg += '<line x1="' + cx.toFixed(1) + '" y1="' + baseY + '" x2="' + cx.toFixed(1) + '" y2="' + (baseY + 4) + '" stroke="#000000" stroke-width="1"/>';
      if (vp.mobile) {
        xSvg += svgEdgeSafeXTick(cx, h - 8, lbl, vp, { fill: '#737373' });
      } else {
        xSvg += '<text x="' + cx.toFixed(1) + '" y="' + (h - 10) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="11" fill="#737373">' + lbl + '</text>';
      }
    });

    let hitsSvg = '';
    epochs.forEach(function (e, i) {
      const cx = xPos(i);
      const rx = Math.max(padL, cx - slotW / 2);
      const rw = Math.min(w - padR, cx + slotW / 2) - rx;
      const burnDec = maxBurn < 10 ? 3 : maxBurn < 100 ? 2 : 1;
      const cumDec = maxCum < 10 ? 3 : maxCum < 100 ? 2 : 0;
      const tipTitle = isFiltered
        ? formatDateWithWeekday(e.date_utc, lang)
        : ('Epoch ' + e.epoch + ' · ' + formatDateWithWeekday(e.date_utc, lang));
      const tipRows = isFiltered
        ? [
            [sourceLabel + (isDe ? ' (Tag)' : ' (Day)'), '🔥 ' + fmtIotaExact(e.gas_burned_iota, burnDec), leftAxisColor],
            [isDe ? 'Kumuliert (Fenster)' : 'Window Cumulative', '🔥 ' + fmtIotaExact(e.cumulative_burned_iota, cumDec), cumLineColor],
            [isDe ? 'Tages-TX' : 'Daily TX', fmtInt(e.raw_tx_count) + ' TX', '#4A4A4A']
          ]
        : [
            [isDe ? 'Gas Verbrannt' : 'Gas Burned', '🔥 -' + fmtIotaExact(e.gas_burned_iota, 1), '#B45309'],
            [isDe ? 'Epochen-Emission' : 'Epoch Issuance', '+' + fmtIotaExact(e.rewards_iota, 0), '#000000'],
            ['Burn / Issuance', Number(e.burn_to_issuance_pct || 0).toFixed(3) + '%', '#1E40AF'],
            [isDe ? 'Kumulierter Burn' : 'Cumulative Burn', fmtIotaExact(e.cumulative_burned_iota, 0), cumLineColor],
            [isDe ? 'TX Gesamt' : 'Total TX', fmtInt(e.raw_tx_count), '#4A4A4A']
          ];

      if (isStacked) {
        const segTot = stackTotals[i] || 0;
        const activeSegs = stackSeries.map(function (seg) {
          return { label: seg.label, color: seg.color, val: Math.max(0, Number(seg.values[i] || 0)) };
        }).filter(function (s) { return s.val > 0; }).sort(function (a, b) { return b.val - a.val; });

        if (activeSegs.length) {
          tipRows.push(['---', '', '']);
          tipRows.push([isDe ? 'AUFSCHLÜSSELUNG (TAG)' : 'STACK BREAKDOWN (DAY)', '', '#737373']);
          activeSegs.forEach(function (s) {
            const pct = segTot > 0 ? (s.val / segTot) * 100 : 0;
            const pctStr = pct < 0.1 ? '<0.1%' : pct.toFixed(1) + '%';
            const segDec = s.val < 1 ? 3 : s.val < 50 ? 2 : 1;
            tipRows.push([s.label, fmtIotaExact(s.val, segDec) + ' (' + pctStr + ')', s.color]);
          });
        }
      }

      hitsSvg +=
        '<g class="chart-hit tip-trigger" data-cx="' + cx.toFixed(1) + '" data-tip-title="' + escAttr(tipTitle) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '">' +
          '<rect x="' + rx.toFixed(2) + '" y="' + padT + '" width="' + Math.max(1.2, rw).toFixed(2) + '" height="' + plotH + '" fill="transparent"/>' +
          '<line class="chart-cursor-line" x1="' + padL + '" y1="' + cumPts[i][1].toFixed(1) + '" x2="' + cx.toFixed(1) + '" y2="' + cumPts[i][1].toFixed(1) + '" stroke="#D4D4D4" stroke-width="1" stroke-dasharray="2 2"/>' +
          '<line class="chart-cursor-line" x1="' + cx.toFixed(1) + '" y1="' + padT + '" x2="' + cx.toFixed(1) + '" y2="' + baseY + '" stroke="#000000" stroke-width="1" stroke-dasharray="2 2"/>' +
          '<rect class="chart-cursor-line" x="' + (cumPts[i][0] - 3.2).toFixed(1) + '" y="' + (cumPts[i][1] - 3.2).toFixed(1) + '" width="6.4" height="6.4" fill="' + cumLineColor + '" stroke="#FFFFFF" stroke-width="1"/>' +
        '</g>';
    });

    const svgHtml =
      '<svg class="chart-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Gas Burn and Cumulative Burn">' +
        gridSvg +
        barsSvg +
        lineSvg +
        xSvg +
        hitsSvg +
      '</svg>';

    if (container) container.innerHTML = svgHtml;
    return svgHtml;
  }

  /* ------------------------------------------------------------------------
     5C. Historical Storage Fund Trajectory Chart (Monetary #section-storage)
     ------------------------------------------------------------------------ */
  function renderStorageFundChart(rows, opts) {
    const lang = (opts && opts.lang) || 'en';
    const isDe = lang === 'de';
    const vp = getChartViewport(opts, {
      deskW: 1080, deskH: 244, deskPadL: 68, deskPadR: 26, deskPadT: 24, deskPadB: 34,
      mobH: 230, mobPadT: 36, mobHeader: true
    });
    const w = vp.w;
    const h = vp.h;
    const padL = vp.padL;
    const padR = vp.padR;
    const padT = vp.padT;
    const padB = vp.padB;
    const plotW = vp.plotW;
    const plotH = vp.plotH;

    if (!rows || !rows.length) {
      return '<svg class="chart-svg" viewBox="0 0 ' + w + ' ' + h + '"></svg>';
    }

    const n = rows.length;
    const vals = rows.map(function (r) { return Number(r.balance_iota || 0); });
    const maxVal = Math.max.apply(null, vals);
    const minVal = Math.min.apply(null, vals);
    const yMin = n > 200 ? 0 : Math.max(0, Math.floor((minVal * 0.94) / 1000) * 1000);
    const steps = vp.ySteps;
    const yMax = niceCeiling(Math.max(maxVal * 1.06, yMin + 1000));
    const span = yMax - yMin || 1;

    function xPos(i) {
      return n === 1 ? padL + plotW / 2 : padL + (i / (n - 1)) * plotW;
    }
    function yPos(val) {
      return padT + (1 - (val - yMin) / span) * plotH;
    }

    let gridSvg = '';
    for (let t = 0; t <= steps; t++) {
      const v = yMin + (span / steps) * t;
      const y = yPos(v);
      gridSvg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + y.toFixed(1) + '" stroke="' + (t === 0 ? '#000000' : (vp.mobile ? '#E2E2E2' : '#EFEFEF')) + '" stroke-width="1"/>';
      if (vp.insetY) {
        gridSvg += svgInsetYLabel(padL + 2, y, fmtCompactAxis(v), { anchor: 'start', fill: t === 0 ? '#000000' : '#52525B', fs: vp.fsAxis });
      } else {
        gridSvg += '<text x="' + (padL - 10) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#737373">' + fmtCompactAxis(v) + '</text>';
      }
    }
    const sfTitle = (opts && opts.axisTitle) || (isDe
      ? (vp.mobile ? 'SPEICHERFONDS (IOTA)' : 'SPEICHERFONDS-BESTAND (IOTA · 100% ERSTATTBAR)')
      : (vp.mobile ? 'STORAGE FUND (IOTA)' : 'STORAGE FUND BALANCE (IOTA · 100% REFUNDABLE)'));
    if (vp.mobile) {
      gridSvg += svgMobHeader(vp, sfTitle, fmtIotaCompact(vals[n - 1]), { leftFill: '#0F766E', rightFill: '#111827' });
    } else {
      gridSvg += '<text x="' + padL + '" y="14" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#0F766E">' + escText(sfTitle) + '</text>';
    }

    const pts = rows.map(function (r, i) { return [xPos(i), yPos(Number(r.balance_iota || 0))]; });
    const poly = pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    const baseY = (padT + plotH).toFixed(1);
    const area = pts[0][0].toFixed(1) + ',' + baseY + ' ' + poly + ' ' + pts[n - 1][0].toFixed(1) + ',' + baseY;
    const lastPt = pts[n - 1];

    const seriesSvg =
      '<polygon points="' + area + '" fill="#0F766E" fill-opacity="0.08"/>' +
      '<polyline points="' + poly + '" fill="none" stroke="#0F766E" stroke-width="' + swBoost(1.85, vp) + '"/>' +
      '<rect x="' + (lastPt[0] - 3).toFixed(1) + '" y="' + (lastPt[1] - 3).toFixed(1) + '" width="6" height="6" fill="#0F766E"/>';

    const showYear = n > 190;
    const xIdx = vp.mobile ? pickMobileXTicks(n, xPos, vp, 76) : pickLabelIndices(n, 7);
    let xSvg = '';
    xIdx.forEach(function (i) {
      const r = rows[i];
      const x = xPos(i);
      xSvg += '<line x1="' + x.toFixed(1) + '" y1="' + (padT + plotH) + '" x2="' + x.toFixed(1) + '" y2="' + (padT + plotH + 4) + '" stroke="#000000" stroke-width="1"/>';
      if (vp.mobile) {
        xSvg += svgEdgeSafeXTick(x, h - 8, 'E' + r.epoch, vp, { fill: '#737373' });
      } else {
        xSvg += '<text x="' + x.toFixed(1) + '" y="' + (h - 10) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="11" fill="#737373">E' + r.epoch + ' (' + fmtDateAxis(r.d, showYear) + ')</text>';
      }
    });

    const bandW = n > 1 ? plotW / (n - 1) : plotW;
    let hitsSvg = '';
    rows.forEach(function (r, i) {
      const x = xPos(i);
      const rx = Math.max(padL, x - bandW / 2);
      const rw = Math.min(w - padR, x + bandW / 2) - rx;
      const net = Number(r.net_delta_iota || 0);
      const tipRows = [
        [isDe ? 'Speicherfonds-Bestand' : 'Storage Fund Balance', fmtIotaExact(r.balance_iota, 1), '#0F766E'],
        [isDe ? 'Tages-Nettoänderung' : 'Daily Net Delta', fmtSignedIota(net, 1), net >= 0 ? '#15803D' : '#B45309'],
        [isDe ? 'Kautions-Zufluss' : 'Deposit Inflow', '+' + fmtIotaExact(r.inflow_iota, 1), '#4A4A4A'],
        [isDe ? 'Rückerstattung' : 'Rebate Outflow', '-' + fmtIotaExact(r.outflow_iota, 1), '#4A4A4A']
      ];
      hitsSvg +=
        '<g class="chart-hit tip-trigger" data-cx="' + x.toFixed(1) + '" data-tip-title="' + escAttr('Epoch ' + r.epoch + ' · ' + formatDateWithWeekday(r.d, lang)) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '">' +
          '<rect x="' + rx.toFixed(2) + '" y="' + padT + '" width="' + Math.max(1.2, rw).toFixed(2) + '" height="' + plotH + '" fill="transparent"/>' +
          '<line class="chart-cursor-line" x1="' + x.toFixed(1) + '" y1="' + padT + '" x2="' + x.toFixed(1) + '" y2="' + (padT + plotH) + '" stroke="#000000" stroke-width="1" stroke-dasharray="2 2"/>' +
          '<rect class="chart-cursor-line" x="' + (pts[i][0] - 3.2).toFixed(1) + '" y="' + (pts[i][1] - 3.2).toFixed(1) + '" width="6.4" height="6.4" fill="#0F766E" stroke="#FFFFFF" stroke-width="1"/>' +
        '</g>';
    });

    return (
      '<svg class="chart-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Historical Storage Fund Trajectory">' +
        gridSvg +
        seriesSvg +
        xSvg +
        hitsSvg +
      '</svg>'
    );
  }

  /* ------------------------------------------------------------------------
     5D. Historical Validator Stake Balance Trajectory (#validator/<address>)
     ------------------------------------------------------------------------ */
  function renderValidatorHistoryChart(points, opts) {
    const lang = (opts && opts.lang) || 'en';
    const isDe = lang === 'de';
    const vp = getChartViewport(opts, {
      deskW: 1080, deskH: 248, deskPadL: 70, deskPadR: 26, deskPadT: 26, deskPadB: 34,
      mobH: 230, mobPadT: 36, mobHeader: true
    });
    const w = vp.w;
    const h = vp.h;
    const padL = vp.padL;
    const padR = vp.padR;
    const padT = vp.padT;
    const padB = vp.padB;
    const plotW = vp.plotW;
    const plotH = vp.plotH;

    if (!points || !points.length) {
      return '<svg class="chart-svg" viewBox="0 0 ' + w + ' ' + h + '"></svg>';
    }

    const n = points.length;
    const vals = points.map(function (p) { return Math.max(0, Number(p.stake_iota || 0)); });
    const maxVal = Math.max.apply(null, vals);
    const minVal = Math.min.apply(null, vals);
    const yMin = n > 50 || minVal < maxVal * 0.25 ? 0 : Math.max(0, Math.floor((minVal * 0.9) / 1e6) * 1e6);
    const yMax = niceCeiling(Math.max(maxVal * 1.08, yMin + 1e6));
    const span = yMax - yMin || 1;

    function xPos(i) {
      return n === 1 ? padL + plotW / 2 : padL + (i / (n - 1)) * plotW;
    }
    function yPos(val) {
      return padT + (1 - (val - yMin) / span) * plotH;
    }

    const steps = vp.ySteps;
    let gridSvg = '';
    for (let t = 0; t <= steps; t++) {
      const v = yMin + (span / steps) * t;
      const y = yPos(v);
      gridSvg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + y.toFixed(1) + '" stroke="' + (t === 0 ? '#000000' : (vp.mobile ? '#E2E2E2' : '#EFEFEF')) + '" stroke-width="1"/>';
      if (vp.insetY) {
        gridSvg += svgInsetYLabel(padL + 2, y, fmtCompactAxis(v), { anchor: 'start', fill: t === 0 ? '#000000' : '#52525B', fs: vp.fsAxis });
      } else {
        gridSvg += '<text x="' + (padL - 10) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#737373">' + fmtCompactAxis(v) + '</text>';
      }
    }
    const vhTitle = (opts && opts.axisTitle) || (isDe
      ? (vp.mobile ? 'VALIDATOR-STAKE (IOTA)' : 'VALIDATOR STAKE-BESTAND (IOTA)')
      : (vp.mobile ? 'VALIDATOR STAKE (IOTA)' : 'VALIDATOR STAKED BALANCE (IOTA)'));
    if (vp.mobile) {
      gridSvg += svgMobHeader(vp, vhTitle, fmtIotaCompact(vals[n - 1]), { leftFill: '#1E40AF', rightFill: '#111827' });
    } else {
      gridSvg += '<text x="' + padL + '" y="14" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#1E40AF">' + escText(vhTitle) + '</text>';
    }

    const pts = vals.map(function (v, i) { return [xPos(i), yPos(v)]; });
    const poly = pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    const baseY = (padT + plotH).toFixed(1);
    const area = pts[0][0].toFixed(1) + ',' + baseY + ' ' + poly + ' ' + pts[n - 1][0].toFixed(1) + ',' + baseY;
    const lastPt = pts[n - 1];

    const seriesSvg =
      '<polygon points="' + area + '" fill="#1E40AF" fill-opacity="0.08"/>' +
      '<polyline points="' + poly + '" fill="none" stroke="#1E40AF" stroke-width="' + swBoost(2, vp) + '"/>' +
      '<rect x="' + (lastPt[0] - 3).toFixed(1) + '" y="' + (lastPt[1] - 3).toFixed(1) + '" width="6" height="6" fill="#1E40AF"/>';

    const showYear = n > 40;
    const xIdx = vp.mobile ? pickMobileXTicks(n, xPos, vp, 76) : pickLabelIndices(n, 7);
    let xSvg = '';
    xIdx.forEach(function (i) {
      const p = points[i];
      const x = xPos(i);
      xSvg += '<line x1="' + x.toFixed(1) + '" y1="' + (padT + plotH) + '" x2="' + x.toFixed(1) + '" y2="' + (padT + plotH + 4) + '" stroke="#000000" stroke-width="1"/>';
      if (vp.mobile) {
        xSvg += svgEdgeSafeXTick(x, h - 8, 'E' + p.e, vp, { fill: '#737373' });
      } else {
        xSvg += '<text x="' + x.toFixed(1) + '" y="' + (h - 10) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="11" fill="#737373">E' + p.e + ' (' + fmtDateAxis(p.d, showYear) + ')</text>';
      }
    });

    const firstStake = vals[0];
    const bandW = n > 1 ? plotW / (n - 1) : plotW;
    let hitsSvg = '';
    points.forEach(function (p, i) {
      const x = xPos(i);
      const rx = Math.max(padL, x - bandW / 2);
      const rw = Math.min(w - padR, x + bandW / 2) - rx;
      const cur = vals[i];
      const share = p.act_iota > 0 ? (cur / p.act_iota) * 100 : 0;
      const deltaStart = cur - firstStake;
      const tipRows = [
        [isDe ? 'Gestakter Bestand' : 'Staked Balance', fmtIotaExact(cur, 0), '#1E40AF'],
        [isDe ? 'Netzwerk-Anteil' : 'Share of Active Stake', share.toFixed(2) + '%', '#000000'],
        [isDe ? 'Δ seit Fensterstart' : 'Δ vs. Window Start', fmtSignedIota(deltaStart, 0), deltaStart >= 0 ? '#15803D' : '#DC2626']
      ];
      hitsSvg +=
        '<g class="chart-hit tip-trigger" data-cx="' + x.toFixed(1) + '" data-tip-title="' + escAttr('Epoch ' + p.e + ' · ' + formatDateWithWeekday(p.d, lang)) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '">' +
          '<rect x="' + rx.toFixed(2) + '" y="' + padT + '" width="' + Math.max(1.5, rw).toFixed(2) + '" height="' + plotH + '" fill="transparent"/>' +
          '<line class="chart-cursor-line" x1="' + x.toFixed(1) + '" y1="' + padT + '" x2="' + x.toFixed(1) + '" y2="' + (padT + plotH) + '" stroke="#000000" stroke-width="1" stroke-dasharray="2 2"/>' +
          '<rect class="chart-cursor-line" x="' + (pts[i][0] - 3.2).toFixed(1) + '" y="' + (pts[i][1] - 3.2).toFixed(1) + '" width="6.4" height="6.4" fill="#1E40AF" stroke="#FFFFFF" stroke-width="1"/>' +
        '</g>';
    });

    return (
      '<svg class="chart-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Validator Historical Stake Trajectory">' +
        gridSvg +
        seriesSvg +
        xSvg +
        hitsSvg +
      '</svg>'
    );
  }

  /* ------------------------------------------------------------------------
     6A. Combined DeFi TVL Trajectory (DefiLlama + REAL Markets USDT0)
     ------------------------------------------------------------------------ */
  function renderCombinedTvlChart(rows, opts) {
    const lang = (opts && opts.lang) || 'en';
    const isDe = lang === 'de';
    const vp = getChartViewport(opts, {
      deskW: 1080, deskH: 256, deskPadL: 68, deskPadR: 24, deskPadT: 26, deskPadB: 34,
      mobH: 234, mobPadT: 36, mobHeader: true
    });
    const w = vp.w;
    const h = vp.h;
    const padL = vp.padL;
    const padR = vp.padR;
    const padT = vp.padT;
    const padB = vp.padB;
    const plotW = vp.plotW;
    const plotH = vp.plotH;

    if (!rows || !rows.length) {
      return '<svg class="chart-svg" viewBox="0 0 ' + w + ' ' + h + '"></svg>';
    }

    const n = rows.length;
    let peakIdx = 0;
    let peakVal = -1;
    rows.forEach(function (r, i) {
      const c = Number(r.combined_tvl_usd || 0);
      if (c > peakVal) {
        peakVal = c;
        peakIdx = i;
      }
    });
    const steps = vp.ySteps;
    const yMax = niceCeilingSteps(Math.max(peakVal * 1.12, 100000), steps);

    function xPos(i) {
      return n === 1 ? padL + plotW / 2 : padL + (i / (n - 1)) * plotW;
    }
    function yPos(val) {
      return padT + (1 - (val / yMax)) * plotH;
    }

    let gridSvg = '';
    for (let t = 0; t <= steps; t++) {
      const v = (yMax / steps) * t;
      const y = yPos(v);
      gridSvg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + y.toFixed(1) + '" stroke="' + (t === 0 ? '#000000' : (vp.mobile ? '#E2E2E2' : '#EFEFEF')) + '" stroke-width="1"/>';
      if (vp.insetY) {
        gridSvg += svgInsetYLabel(padL + 2, y, fmtUsdAxis(v), { anchor: 'start', fill: t === 0 ? '#000000' : '#52525B', fs: vp.fsAxis });
      } else {
        gridSvg += '<text x="' + (padL - 10) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#737373">' + fmtUsdAxis(v) + '</text>';
      }
    }
    if (vp.mobile) {
      gridSvg += svgMobHeader(vp, isDe ? 'KOMBINIERTE TVL (USD)' : 'COMBINED TVL (USD)', 'PEAK ' + fmtUsdPeak(peakVal), { leftFill: '#000000', rightFill: '#1E40AF' });
    }

    const combPts = rows.map(function (r, i) { return [xPos(i), yPos(Number(r.combined_tvl_usd || 0))]; });
    const rmPts = rows.map(function (r, i) { return [xPos(i), yPos(Number(r.real_markets_usdt0_usd || 0))]; });
    const dlPts = rows.map(function (r, i) { return [xPos(i), yPos(Number(r.defillama_tvl_usd || 0))]; });

    const combPoly = combPts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    const rmPoly = rmPts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    const dlPoly = dlPts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');

    const baseY = (padT + plotH).toFixed(1);
    const combArea = combPts[0][0].toFixed(1) + ',' + baseY + ' ' + combPoly + ' ' + combPts[n - 1][0].toFixed(1) + ',' + baseY;
    const rmArea = rmPts[0][0].toFixed(1) + ',' + baseY + ' ' + rmPoly + ' ' + rmPts[n - 1][0].toFixed(1) + ',' + baseY;

    const peakPt = combPts[peakIdx];
    const peakAnchor = peakPt[0] > w - 180 ? 'end' : peakPt[0] < padL + 120 ? 'start' : 'middle';
    const peakLabelX = peakAnchor === 'end' ? peakPt[0] - 6 : peakAnchor === 'start' ? peakPt[0] + 6 : peakPt[0];
    const lastComb = combPts[n - 1];
    const lastRm = rmPts[n - 1];
    const lastDl = dlPts[n - 1];

    const seriesSvg =
      '<polygon points="' + combArea + '" fill="#000000" fill-opacity="0.035"/>' +
      '<polygon points="' + rmArea + '" fill="#1E40AF" fill-opacity="0.06"/>' +
      '<polyline points="' + dlPoly + '" fill="none" stroke="#0F766E" stroke-width="' + swBoost(1.55, vp) + '" stroke-dasharray="5 3"/>' +
      '<polyline points="' + rmPoly + '" fill="none" stroke="#1E40AF" stroke-width="' + swBoost(1.85, vp) + '"/>' +
      '<polyline points="' + combPoly + '" fill="none" stroke="#000000" stroke-width="' + swBoost(2.1, vp) + '"/>' +
      '<rect x="' + (peakPt[0] - 2.8).toFixed(1) + '" y="' + (peakPt[1] - 2.8).toFixed(1) + '" width="5.6" height="5.6" fill="#000000"/>' +
      (!vp.mobile ? '<text x="' + peakLabelX.toFixed(1) + '" y="' + Math.max(14, peakPt[1] - 8).toFixed(1) + '" text-anchor="' + peakAnchor + '" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="500" fill="#000000">PEAK ' + fmtUsdPeak(peakVal) + ' (' + rows[peakIdx].d + ')</text>' : '') +
      '<rect x="' + (lastComb[0] - 2.8).toFixed(1) + '" y="' + (lastComb[1] - 2.8).toFixed(1) + '" width="5.6" height="5.6" fill="#000000"/>' +
      '<rect x="' + (lastRm[0] - 2.4).toFixed(1) + '" y="' + (lastRm[1] - 2.4).toFixed(1) + '" width="4.8" height="4.8" fill="#1E40AF"/>' +
      '<rect x="' + (lastDl[0] - 2.2).toFixed(1) + '" y="' + (lastDl[1] - 2.2).toFixed(1) + '" width="4.4" height="4.4" fill="#0F766E"/>';

    const showYear = n > 190;
    const xIdx = vp.mobile ? pickMobileXTicks(n, xPos, vp, 76) : pickLabelIndices(n, 7);
    let xSvg = '';
    xIdx.forEach(function (i) {
      const x = xPos(i);
      xSvg += '<line x1="' + x.toFixed(1) + '" y1="' + (padT + plotH) + '" x2="' + x.toFixed(1) + '" y2="' + (padT + plotH + 4) + '" stroke="#000000" stroke-width="1"/>';
      if (vp.mobile) {
        xSvg += svgEdgeSafeXTick(x, h - 8, fmtDateAxis(rows[i].d, showYear), vp, { fill: '#737373' });
      } else {
        xSvg += '<text x="' + x.toFixed(1) + '" y="' + (h - 10) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#737373">' + fmtDateAxis(rows[i].d, showYear) + '</text>';
      }
    });

    const bandW = n > 1 ? plotW / (n - 1) : plotW;
    let hitsSvg = '';
    rows.forEach(function (r, i) {
      const x = xPos(i);
      const rx = Math.max(padL, x - bandW / 2);
      const rw = Math.min(w - padR, x + bandW / 2) - rx;
      const tipRows = [
        [isDe ? 'Kombinierte berein. TVL' : 'Combined Adjusted TVL', fmtUsdExact(r.combined_tvl_usd), '#000000'],
        ['REAL Markets USDT0', fmtUsdExact(r.real_markets_usdt0_usd), '#1E40AF'],
        ['DefiLlama Chain TVL', fmtUsdExact(r.defillama_tvl_usd), '#0F766E']
      ];
      hitsSvg +=
        '<g class="chart-hit tip-trigger" data-cx="' + x.toFixed(1) + '" data-tip-title="' + escAttr(formatDateWithWeekday(r.d, lang)) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '">' +
          '<rect x="' + rx.toFixed(2) + '" y="' + padT + '" width="' + Math.max(1.2, rw).toFixed(2) + '" height="' + plotH + '" fill="transparent"/>' +
          '<line class="chart-cursor-line" x1="' + x.toFixed(1) + '" y1="' + padT + '" x2="' + x.toFixed(1) + '" y2="' + (padT + plotH) + '" stroke="#000000" stroke-width="1" stroke-dasharray="2 2"/>' +
          '<rect class="chart-cursor-line" x="' + (combPts[i][0] - 3.2).toFixed(1) + '" y="' + (combPts[i][1] - 3.2).toFixed(1) + '" width="6.4" height="6.4" fill="#000000" stroke="#FFFFFF" stroke-width="1"/>' +
          '<rect class="chart-cursor-line" x="' + (rmPts[i][0] - 2.8).toFixed(1) + '" y="' + (rmPts[i][1] - 2.8).toFixed(1) + '" width="5.6" height="5.6" fill="#1E40AF" stroke="#FFFFFF" stroke-width="1"/>' +
        '</g>';
    });

    return (
      '<svg class="chart-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Combined Adjusted IOTA L1 DeFi TVL">' +
        gridSvg +
        seriesSvg +
        xSvg +
        hitsSvg +
      '</svg>'
    );
  }

  /* ------------------------------------------------------------------------
     6B. Standalone REAL Markets USDT0 Vault Trajectory Chart
     ------------------------------------------------------------------------ */
  function renderRealMarketsVaultChart(rows, opts) {
    const lang = (opts && opts.lang) || 'en';
    const isDe = lang === 'de';
    const vp = getChartViewport(opts, {
      deskW: 1080, deskH: 256, deskPadL: 68, deskPadR: 24, deskPadT: 26, deskPadB: 34,
      mobH: 234, mobPadT: 36, mobHeader: true
    });
    const w = vp.w;
    const h = vp.h;
    const padL = vp.padL;
    const padR = vp.padR;
    const padT = vp.padT;
    const padB = vp.padB;
    const plotW = vp.plotW;
    const plotH = vp.plotH;

    if (!rows || !rows.length) {
      return '<svg class="chart-svg" viewBox="0 0 ' + w + ' ' + h + '"></svg>';
    }

    const n = rows.length;
    let peakIdx = 0;
    let peakVal = -1;
    rows.forEach(function (r, i) {
      const b = Number(r.balance_usd || 0);
      if (b > peakVal) {
        peakVal = b;
        peakIdx = i;
      }
    });
    const steps = vp.ySteps;
    const yMax = niceCeilingSteps(Math.max(peakVal * 1.12, 100000), steps);

    function xPos(i) {
      return n === 1 ? padL + plotW / 2 : padL + (i / (n - 1)) * plotW;
    }
    function yPos(val) {
      return padT + (1 - (val / yMax)) * plotH;
    }

    let gridSvg = '';
    for (let t = 0; t <= steps; t++) {
      const v = (yMax / steps) * t;
      const y = yPos(v);
      gridSvg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + y.toFixed(1) + '" stroke="' + (t === 0 ? '#000000' : (vp.mobile ? '#E2E2E2' : '#EFEFEF')) + '" stroke-width="1"/>';
      if (vp.insetY) {
        gridSvg += svgInsetYLabel(padL + 2, y, fmtUsdAxis(v), { anchor: 'start', fill: t === 0 ? '#000000' : '#52525B', fs: vp.fsAxis });
      } else {
        gridSvg += '<text x="' + (padL - 10) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#737373">' + fmtUsdAxis(v) + '</text>';
      }
    }
    if (vp.mobile) {
      gridSvg += svgMobHeader(vp, isDe ? 'USDT0-VAULT (USD)' : 'USDT0 VAULT (USD)', 'PEAK ' + fmtUsdPeak(peakVal), { leftFill: '#1E40AF', rightFill: '#111827' });
    }

    const pts = rows.map(function (r, i) { return [xPos(i), yPos(Number(r.balance_usd || 0))]; });
    const poly = pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    const baseY = (padT + plotH).toFixed(1);
    const area = pts[0][0].toFixed(1) + ',' + baseY + ' ' + poly + ' ' + pts[n - 1][0].toFixed(1) + ',' + baseY;

    const peakPt = pts[peakIdx];
    const lastPt = pts[n - 1];
    const peakAnchor = peakPt[0] > w - 180 ? 'end' : peakPt[0] < padL + 120 ? 'start' : 'middle';
    const peakLabelX = peakAnchor === 'end' ? peakPt[0] - 6 : peakAnchor === 'start' ? peakPt[0] + 6 : peakPt[0];

    const seriesSvg =
      '<polygon points="' + area + '" fill="#1E40AF" fill-opacity="0.08"/>' +
      '<polyline points="' + poly + '" fill="none" stroke="#1E40AF" stroke-width="' + swBoost(2, vp) + '"/>' +
      '<rect x="' + (peakPt[0] - 2.8).toFixed(1) + '" y="' + (peakPt[1] - 2.8).toFixed(1) + '" width="5.6" height="5.6" fill="#1E40AF"/>' +
      (!vp.mobile ? '<text x="' + peakLabelX.toFixed(1) + '" y="' + Math.max(14, peakPt[1] - 8).toFixed(1) + '" text-anchor="' + peakAnchor + '" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="500" fill="#1E40AF">PEAK ' + fmtUsdPeak(peakVal) + ' (' + rows[peakIdx].d + ')</text>' : '') +
      '<rect x="' + (lastPt[0] - 3).toFixed(1) + '" y="' + (lastPt[1] - 3).toFixed(1) + '" width="6" height="6" fill="#1E40AF"/>';

    const xIdx = vp.mobile ? pickMobileXTicks(n, xPos, vp, 74) : pickLabelIndices(n, 7);
    let xSvg = '';
    let lastVaultTickX = -999;
    xIdx.forEach(function (i) {
      const x = xPos(i);
      if (!vp.mobile && x - lastVaultTickX < 74) return;
      lastVaultTickX = x;
      xSvg += '<line x1="' + x.toFixed(1) + '" y1="' + (padT + plotH) + '" x2="' + x.toFixed(1) + '" y2="' + (padT + plotH + 4) + '" stroke="#000000" stroke-width="1"/>';
      if (vp.mobile) {
        xSvg += svgEdgeSafeXTick(x, h - 8, fmtDateAxis(rows[i].d, false), vp, { fill: '#737373' });
      } else {
        xSvg += '<text x="' + x.toFixed(1) + '" y="' + (h - 10) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#737373">' + fmtDateAxis(rows[i].d, false) + '</text>';
      }
    });

    const bandW = n > 1 ? plotW / (n - 1) : plotW;
    let hitsSvg = '';
    rows.forEach(function (r, i) {
      const x = xPos(i);
      const rx = Math.max(padL, x - bandW / 2);
      const rw = Math.min(w - padR, x + bandW / 2) - rx;
      const net = Number(r.net_delta_usd || 0);
      const tipRows = [
        ['Total USDT0 Vaults', fmtUsdExact(r.balance_usd), '#1E40AF'],
        ['Primary Vault', fmtUsdExact(r.primary_usd), '#000000'],
        ['Secondary Vault', fmtUsdExact(r.secondary_usd), '#4A4A4A'],
        [isDe ? 'Tages-Nettofluss' : 'Daily Net Flow', fmtSignedUsd(net), net >= 0 ? '#15803D' : '#DC2626'],
        [isDe ? 'Ein- / Auszahlungen' : 'Deposits / Withdrawals', '+' + fmtUsdExact(r.deposit_usd) + ' / -' + fmtUsdExact(r.withdraw_usd), '#737373']
      ];
      hitsSvg +=
        '<g class="chart-hit tip-trigger" data-cx="' + x.toFixed(1) + '" data-tip-title="' + escAttr(formatDateWithWeekday(r.d, lang)) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '">' +
          '<rect x="' + rx.toFixed(2) + '" y="' + padT + '" width="' + Math.max(1.2, rw).toFixed(2) + '" height="' + plotH + '" fill="transparent"/>' +
          '<line class="chart-cursor-line" x1="' + x.toFixed(1) + '" y1="' + padT + '" x2="' + x.toFixed(1) + '" y2="' + (padT + plotH) + '" stroke="#000000" stroke-width="1" stroke-dasharray="2 2"/>' +
          '<rect class="chart-cursor-line" x="' + (pts[i][0] - 3.2).toFixed(1) + '" y="' + (pts[i][1] - 3.2).toFixed(1) + '" width="6.4" height="6.4" fill="#1E40AF" stroke="#FFFFFF" stroke-width="1"/>' +
        '</g>';
    });

    return (
      '<svg class="chart-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="REAL Markets USDT0 Vault Trajectory">' +
        gridSvg +
        seriesSvg +
        xSvg +
        hitsSvg +
      '</svg>'
    );
  }

  /* ------------------------------------------------------------------------
     6C. Historical DeFi Chain TVL Chart (DefiLlama Only)
     ------------------------------------------------------------------------ */
  function renderHistoricalTvlChart(rows, opts) {
    const lang = (opts && opts.lang) || 'en';
    const vp = getChartViewport(opts, {
      deskW: 1080, deskH: 256, deskPadL: 68, deskPadR: 24, deskPadT: 26, deskPadB: 34,
      mobH: 234, mobPadT: 36, mobHeader: true
    });
    const w = vp.w;
    const h = vp.h;
    const padL = vp.padL;
    const padR = vp.padR;
    const padT = vp.padT;
    const padB = vp.padB;
    const plotW = vp.plotW;
    const plotH = vp.plotH;

    if (!rows || rows.length === 0) {
      return '<svg class="chart-svg" viewBox="0 0 ' + w + ' ' + h + '"></svg>';
    }

    const n = rows.length;
    let peakIdx = 0;
    let peakVal = -1;
    rows.forEach(function (r, i) {
      if ((r.tvl_usd || 0) > peakVal) {
        peakVal = r.tvl_usd || 0;
        peakIdx = i;
      }
    });
    const steps = vp.ySteps;
    const yMax = niceCeilingSteps(Math.max(peakVal * 1.12, 100000), steps);

    function xPos(i) {
      return n === 1 ? padL + plotW / 2 : padL + (i / (n - 1)) * plotW;
    }
    function yPos(val) {
      return padT + (1 - (val / yMax)) * plotH;
    }

    let gridSvg = '';
    for (let t = 0; t <= steps; t++) {
      const v = (yMax / steps) * t;
      const y = yPos(v);
      gridSvg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + y.toFixed(1) + '" stroke="' + (t === 0 ? '#000000' : (vp.mobile ? '#E2E2E2' : '#EFEFEF')) + '" stroke-width="1"/>';
      if (vp.insetY) {
        gridSvg += svgInsetYLabel(padL + 2, y, fmtUsdAxis(v), { anchor: 'start', fill: t === 0 ? '#000000' : '#52525B', fs: vp.fsAxis });
      } else {
        gridSvg += '<text x="' + (padL - 10) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#737373">' + fmtUsdAxis(v) + '</text>';
      }
    }
    if (vp.mobile) {
      gridSvg += svgMobHeader(vp, 'DEFILLAMA TVL (USD)', 'PEAK ' + fmtUsdPeak(peakVal), { leftFill: '#0F766E', rightFill: '#111827' });
    }

    const pts = rows.map(function (r, i) { return [xPos(i), yPos(r.tvl_usd || 0)]; });
    const poly = pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    const baseY = (padT + plotH).toFixed(1);
    const area = pts[0][0].toFixed(1) + ',' + baseY + ' ' + poly + ' ' + pts[n - 1][0].toFixed(1) + ',' + baseY;

    const peakPt = pts[peakIdx];
    const lastPt = pts[n - 1];
    const peakAnchor = peakPt[0] > w - 160 ? 'end' : peakPt[0] < padL + 110 ? 'start' : 'middle';
    const peakLabelX = peakAnchor === 'end' ? peakPt[0] - 6 : peakAnchor === 'start' ? peakPt[0] + 6 : peakPt[0];

    const seriesSvg =
      '<polygon points="' + area + '" fill="#0F766E" fill-opacity="0.07"/>' +
      '<polyline points="' + poly + '" fill="none" stroke="#0F766E" stroke-width="' + swBoost(1.85, vp) + '"/>' +
      '<rect x="' + (peakPt[0] - 2.8).toFixed(1) + '" y="' + (peakPt[1] - 2.8).toFixed(1) + '" width="5.6" height="5.6" fill="#0F766E"/>' +
      (!vp.mobile ? '<text x="' + peakLabelX.toFixed(1) + '" y="' + Math.max(14, peakPt[1] - 8).toFixed(1) + '" text-anchor="' + peakAnchor + '" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#0F766E">PEAK ' + fmtUsdPeak(peakVal) + ' (' + rows[peakIdx].date_utc + ')</text>' : '') +
      '<rect x="' + (lastPt[0] - 2.8).toFixed(1) + '" y="' + (lastPt[1] - 2.8).toFixed(1) + '" width="5.6" height="5.6" fill="#0F766E"/>';

    const showYear = n > 190;
    const xIdx = vp.mobile ? pickMobileXTicks(n, xPos, vp, 76) : pickLabelIndices(n, 7);
    let xSvg = '';
    xIdx.forEach(function (i) {
      const x = xPos(i);
      xSvg += '<line x1="' + x.toFixed(1) + '" y1="' + (padT + plotH) + '" x2="' + x.toFixed(1) + '" y2="' + (padT + plotH + 4) + '" stroke="#000000" stroke-width="1"/>';
      if (vp.mobile) {
        xSvg += svgEdgeSafeXTick(x, h - 8, fmtDateAxis(rows[i].date_utc, showYear), vp, { fill: '#737373' });
      } else {
        xSvg += '<text x="' + x.toFixed(1) + '" y="' + (h - 10) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#737373">' + fmtDateAxis(rows[i].date_utc, showYear) + '</text>';
      }
    });

    const bandW = n > 1 ? plotW / (n - 1) : plotW;
    let hitsSvg = '';
    rows.forEach(function (r, i) {
      const x = xPos(i);
      const rx = Math.max(padL, x - bandW / 2);
      const rw = Math.min(w - padR, x + bandW / 2) - rx;
      const tipRows = [
        ['DefiLlama Chain TVL', fmtUsdExact(r.tvl_usd), '#0F766E']
      ];
      hitsSvg +=
        '<g class="chart-hit tip-trigger" data-cx="' + x.toFixed(1) + '" data-tip-title="' + escAttr(formatDateWithWeekday(r.date_utc, lang)) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '">' +
          '<rect x="' + rx.toFixed(2) + '" y="' + padT + '" width="' + Math.max(1.2, rw).toFixed(2) + '" height="' + plotH + '" fill="transparent"/>' +
          '<line class="chart-cursor-line" x1="' + x.toFixed(1) + '" y1="' + padT + '" x2="' + x.toFixed(1) + '" y2="' + (padT + plotH) + '" stroke="#000000" stroke-width="1" stroke-dasharray="2 2"/>' +
          '<rect class="chart-cursor-line" x="' + (pts[i][0] - 3.2).toFixed(1) + '" y="' + (pts[i][1] - 3.2).toFixed(1) + '" width="6.4" height="6.4" fill="#0F766E" stroke="#FFFFFF" stroke-width="1"/>' +
        '</g>';
    });

    return (
      '<svg class="chart-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Historical DefiLlama Chain TVL">' +
        gridSvg +
        seriesSvg +
        xSvg +
        hitsSvg +
      '</svg>'
    );
  }

  /* ------------------------------------------------------------------------
     7A. Real-World TX & Gas-Burn Projection Chart (Tab 2 Real World [ 03 ])
         3-Layer Separation:
           Left  -> Verified On-Chain Monthly History (Solid Emerald #15803D)
           Rule  -> Vertical ON-CHAIN CUTOFF / MODELED PROJECTION -> hairline
           Right -> Baseline (Dashed Grey #737373) + Conservative-Ambitious
                    Cobalt 10% Envelope + Active Scenario (Cobalt or Teal)
         Supports BOTH:
           renderRealWorldProjectionChart(containerEl, model, opts)
           renderRealWorldProjectionChart(model, opts) -> returns SVG string
     ------------------------------------------------------------------------ */
  function isDomContainer(el) {
    return !!(el && typeof el === 'object' && typeof el.innerHTML === 'string' && typeof el.nodeType === 'number');
  }

  function fmtCompactGasIota(v) {
    const val = Number(v || 0);
    if (val === 0) return '0 IOTA';
    if (val >= 1000) return fmtInt(val) + ' IOTA';
    if (val >= 10) return val.toFixed(1) + ' IOTA';
    return val.toFixed(2) + ' IOTA';
  }

  function renderRealWorldProjectionChart(arg1, arg2, arg3) {
    let container = null;
    let model = null;
    let opts = {};
    if (isDomContainer(arg1)) {
      container = arg1;
      model = arg2;
      opts = arg3 || {};
    } else if (arg1 === null && arg2 && typeof arg2 === 'object') {
      model = arg2;
      opts = arg3 || {};
    } else {
      model = arg1;
      opts = arg2 || {};
    }

    const lang = (opts && opts.lang) || 'en';
    const isDe = lang === 'de';
    const scaleMode = (opts && opts.scale === 'log') ? 'log' : 'linear';
    const vp = getChartViewport(opts, {
      deskW: 1080, deskH: 336, deskPadL: 70, deskPadR: 142, deskPadT: 44, deskPadB: 38,
      mobH: 252, mobPadT: 36, mobHeader: true
    });
    const w = vp.w;
    const h = vp.h;
    const padL = vp.padL;
    const padR = vp.padR;
    const padT = vp.padT;
    const padB = vp.padB;
    const plotW = vp.plotW;
    const plotH = vp.plotH;
    const baseY = padT + plotH;

    if (!model || !model.scenarios || !model.scenarios.active || !model.scenarios.active.months || !model.scenarios.active.months.length) {
      const emptySvg = '<svg class="chart-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Real-World TX Projection Chart"></svg>';
      if (container) container.innerHTML = emptySvg;
      return emptySvg;
    }

    const hist = Array.isArray(model.history_months) ? model.history_months : [];
    const activeScen = model.scenarios.active;
    const consScen = model.scenarios.conservative || activeScen;
    const ambScen = model.scenarios.ambitious || activeScen;
    const projMonths = activeScen.months || [];
    const consMonths = consScen.months || projMonths;
    const ambMonths = ambScen.months || projMonths;

    const nHist = hist.length;
    const nProj = projMonths.length;
    const nTotal = nHist + nProj;
    const baselineMo = Number(model.baseline_monthly_tx != null ? model.baseline_monthly_tx : (model.baseline && model.baseline.monthly_tx) || 0);
    const baselineAnn = Number(model.baseline_annual_tx != null ? model.baseline_annual_tx : baselineMo * 12);
    const isCustom = Boolean(model.is_custom || activeScen.is_custom || model.active_preset === 'custom');
    const activeColor = isCustom ? '#0F766E' : '#1E40AF';
    const presetKey = String(model.active_preset || activeScen.preset || 'base').toLowerCase();
    const cutoffDate = (model.meta && model.meta.as_of_complete_utc_day) || (nHist ? hist[nHist - 1].last_day_utc : '');

    // Determine Y domain across all 3 layers (always includes 0 in linear mode)
    const allVals = [baselineMo];
    hist.forEach(function (m) { allVals.push(Number(m.monthly_tx || 0)); });
    projMonths.forEach(function (m) { allVals.push(Number(m.monthly_tx || 0)); });
    consMonths.forEach(function (m) { allVals.push(Number(m.monthly_tx || 0)); });
    ambMonths.forEach(function (m) { allVals.push(Number(m.monthly_tx || 0)); });

    const maxRaw = Math.max.apply(null, allVals.concat([100]));
    const steps = vp.ySteps;
    const yMax = niceCeilingSteps(Math.max(maxRaw * 1.08, 100), steps);

    // Optional log-scale bounds (strictly opt-in via opts.scale === 'log')
    const positiveVals = allVals.filter(function (v) { return v > 0; });
    const minPos = positiveVals.length ? Math.min.apply(null, positiveVals) : 100;
    const logMinExp = Math.max(0, Math.floor(Math.log10(Math.max(10, minPos * 0.6))));
    const logMaxExp = Math.max(logMinExp + 1, Math.ceil(Math.log10(Math.max(100, maxRaw * 1.15))));

    function xPos(idx) {
      return nTotal <= 1 ? padL + plotW / 2 : padL + (idx / (nTotal - 1)) * plotW;
    }

    function yPos(val) {
      const v = Math.max(0, Number(val || 0));
      if (scaleMode === 'log') {
        const lv = Math.log10(Math.max(Math.pow(10, logMinExp), v));
        const frac = (lv - logMinExp) / (logMaxExp - logMinExp);
        return padT + (1 - Math.max(0, Math.min(1, frac))) * plotH;
      }
      return padT + (1 - Math.min(1.02, v / yMax)) * plotH;
    }

    const cutoffX = nHist > 0 ? (xPos(nHist - 1) + xPos(nHist)) / 2 : padL;
    const projEndX = xPos(nTotal - 1);

    // Subtle Swiss utility backdrop for Modeled Projection right zone
    let bgSvg = '';
    bgSvg += '<rect x="' + cutoffX.toFixed(1) + '" y="' + padT + '" width="' + Math.max(0, (w - padR) - cutoffX).toFixed(1) + '" height="' + plotH + '" fill="#FAFAFA"/>';

    // Gridlines & Y-Axis Ticks
    let gridSvg = '';
    if (scaleMode === 'log') {
      let lastLogY = 9999;
      for (let e = logMinExp; e <= logMaxExp; e++) {
        const val = Math.pow(10, e);
        const y = yPos(val);
        const isBase = e === logMinExp;
        gridSvg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + y.toFixed(1) + '" stroke="' + (isBase ? '#000000' : (vp.mobile ? '#E2E2E2' : '#E8E8E8')) + '" stroke-width="1"/>';
        if (vp.insetY) {
          if (Math.abs(lastLogY - y) >= 20 || isBase || e === logMaxExp) {
            gridSvg += svgInsetYLabel(padL + 2, y, fmtCompactAxis(val), { anchor: 'start', fill: isBase ? '#000000' : '#52525B', fs: vp.fsAxis });
            lastLogY = y;
          }
        } else {
          gridSvg += '<text x="' + (padL - 10) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="11" fill="#737373">' + fmtCompactAxis(val) + '</text>';
        }
      }
    } else {
      for (let t = 0; t <= steps; t++) {
        const v = (yMax / steps) * t;
        const y = yPos(v);
        const isZero = t === 0;
        const lbl = yMax >= 10000 ? fmtCompactAxis(v) : fmtInt(v);
        gridSvg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + y.toFixed(1) + '" stroke="' + (isZero ? '#000000' : (vp.mobile ? '#E2E2E2' : '#EAEAEA')) + '" stroke-width="1"/>';
        if (vp.insetY) {
          gridSvg += svgInsetYLabel(padL + 2, y, lbl, { anchor: 'start', fill: isZero ? '#000000' : '#52525B', fs: vp.fsAxis });
        } else {
          gridSvg += '<text x="' + (padL - 10) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="11" fill="' + (isZero ? '#000000' : '#737373') + '">' + lbl + '</text>';
        }
      }
    }

    const presetShortMap = isDe
      ? { conservative: 'KONS.', base: 'BASIS', ambitious: 'AMB.', custom: 'CUSTOM' }
      : { conservative: 'CONS.', base: 'BASE', ambitious: 'AMB.', custom: 'CUSTOM' };
    const activeShort = presetShortMap[presetKey] || 'ACTIVE';
    const endActiveMo = projMonths[nProj - 1].monthly_tx;
    const endAmbMo = ambMonths[nProj - 1].monthly_tx;
    const moUnit = isDe ? '/Mon.' : '/mo';

    // Y-axis unit tag + top split header zone banner
    const yUnitLbl = isDe ? 'TX / MONAT' : 'TX / MONTH';
    const leftHeader = isDe ? '◀ VERIFIZIERT ON-CHAIN' : '◀ VERIFIED ON-CHAIN';
    const rightHeader = isDe ? 'MODELL-PROJEKTION →' : 'MODELED PROJECTION →';
    const cutoffStamp = (isDe ? 'STICHTAG ' : 'ON-CHAIN CUTOFF ') + (cutoffDate || '');

    let headerSvg = '';
    if (vp.mobile) {
      headerSvg += svgMobHeader(
        vp,
        isDe ? 'TX/MON · IST → MODELL' : 'TX/MO · FACT → MODEL',
        activeShort + ' ' + fmtCompactAxis(endActiveMo) + moUnit,
        { leftFill: '#15803D', rightFill: activeColor }
      );
    } else {
      headerSvg += '<text x="' + (padL - 10) + '" y="24" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" letter-spacing="0.04em" fill="#737373">' + escText(yUnitLbl) + '</text>';
      if (nHist > 0) {
        headerSvg += '<text x="' + (cutoffX - 8).toFixed(1) + '" y="18" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" letter-spacing="0.04em" fill="#15803D">' + escText(leftHeader) + '</text>';
        headerSvg += '<text x="' + (cutoffX - 8).toFixed(1) + '" y="32" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10" fill="#737373">' + escText(cutoffStamp) + '</text>';
      }
      headerSvg += '<text x="' + (cutoffX + 8).toFixed(1) + '" y="18" text-anchor="start" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" letter-spacing="0.04em" fill="' + activeColor + '">' + escText(rightHeader) + '</text>';
      const envLegend = isDe
        ? 'Konservativ–Ambitioniert Band · 24M Katalysator-Szenario'
        : 'Conservative–Ambitious Envelope · 24M Catalyst Scenario';
      headerSvg += '<text x="' + (cutoffX + 8).toFixed(1) + '" y="32" text-anchor="start" font-family="IBM Plex Mono, monospace" font-size="10" fill="#737373">' + escText(envLegend) + '</text>';
    }

    // Catalyst Milestone vertical ticks (non-overlapping staggered rows; text hidden on mobile)
    let milestoneSvg = '';
    const milestones = Array.isArray(model.milestones) ? model.milestones : [];
    let lastMsRow0X = -999;
    milestones.forEach(function (ms) {
      const mIdx = Number(ms.month_index || 0);
      if (mIdx < 1 || mIdx > nProj) return;
      const mx = xPos(nHist + mIdx - 1);
      milestoneSvg += '<line x1="' + mx.toFixed(1) + '" y1="' + padT + '" x2="' + mx.toFixed(1) + '" y2="' + baseY + '" stroke="#E5E7EB" stroke-width="1" stroke-dasharray="2 3"/>';
      milestoneSvg += '<rect x="' + (mx - 1.5).toFixed(1) + '" y="' + (padT - 1.5).toFixed(1) + '" width="3" height="3" fill="#A3A3A3"/>';
      if (!vp.mobile) {
        const row = (mx - lastMsRow0X) < 92 ? 1 : 0;
        if (row === 0) lastMsRow0X = mx;
        const my = padT + (row === 0 ? 13 : 25);
        const lbl = isDe ? (ms.short_de || ms.label_de) : (ms.short_en || ms.label_en);
        milestoneSvg += '<text x="' + (mx + 4).toFixed(1) + '" y="' + my.toFixed(1) + '" text-anchor="start" font-family="IBM Plex Mono, monospace" font-size="10" fill="#737373">' + escText(lbl) + '</text>';
      }
    });

    // Layer 3 Envelope: Shaded Conservative -> Ambitious Cobalt 10% polygon
    const anchorY = yPos(baselineMo);
    const ambPts = [[cutoffX, anchorY]];
    const consPts = [[cutoffX, anchorY]];
    const activePts = [[cutoffX, anchorY]];
    for (let j = 0; j < nProj; j++) {
      const x = xPos(nHist + j);
      ambPts.push([x, yPos(ambMonths[j].monthly_tx)]);
      consPts.push([x, yPos(consMonths[j].monthly_tx)]);
      activePts.push([x, yPos(projMonths[j].monthly_tx)]);
    }

    const envPolygonPts = ambPts.concat(consPts.slice().reverse())
      .map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); })
      .join(' ');
    const ambPoly = ambPts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    const consPoly = consPts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    const activePoly = activePts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');

    let seriesSvg = '';
    seriesSvg += '<polygon points="' + envPolygonPts + '" fill="#1E40AF" fill-opacity="0.10"/>';
    seriesSvg += '<polyline points="' + ambPoly + '" fill="none" stroke="#93C5FD" stroke-width="1" stroke-dasharray="3 3"/>';
    seriesSvg += '<polyline points="' + consPoly + '" fill="none" stroke="#93C5FD" stroke-width="1" stroke-dasharray="3 3"/>';

    // Layer 2: Pure Historical Trailing Baseline Run-Rate (Dashed Grey #737373)
    seriesSvg += '<line x1="' + cutoffX.toFixed(1) + '" y1="' + anchorY.toFixed(1) + '" x2="' + projEndX.toFixed(1) + '" y2="' + anchorY.toFixed(1) + '" stroke="#737373" stroke-width="' + swBoost(1.5, vp) + '" stroke-dasharray="5 4"/>';

    // Layer 1: Verified On-Chain Monthly History (Solid Emerald #15803D + subtle light emerald fill)
    const histPts = [];
    if (nHist > 0) {
      hist.forEach(function (m, i) {
        histPts.push([xPos(i), yPos(m.monthly_tx)]);
      });
      const histPoly = histPts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
      if (histPts.length > 1) {
        const histArea = histPts[0][0].toFixed(1) + ',' + baseY.toFixed(1) + ' ' + histPoly + ' ' + histPts[nHist - 1][0].toFixed(1) + ',' + baseY.toFixed(1);
        seriesSvg += '<polygon points="' + histArea + '" fill="#15803D" fill-opacity="0.08"/>';
      }
      // Delicate connector bridge from last verified month to cutoff baseline anchor
      const lastHistPt = histPts[nHist - 1];
      seriesSvg += '<line x1="' + lastHistPt[0].toFixed(1) + '" y1="' + lastHistPt[1].toFixed(1) + '" x2="' + cutoffX.toFixed(1) + '" y2="' + anchorY.toFixed(1) + '" stroke="#BDBDBD" stroke-width="1" stroke-dasharray="2 2"/>';
      seriesSvg += '<polyline points="' + histPoly + '" fill="none" stroke="#15803D" stroke-width="' + swBoost(2.1, vp) + '"/>';
      hist.forEach(function (m, i) {
        const p = histPts[i];
        if (m.is_partial_month) {
          seriesSvg += '<rect x="' + (p[0] - 2.4).toFixed(1) + '" y="' + (p[1] - 2.4).toFixed(1) + '" width="4.8" height="4.8" fill="#FFFFFF" stroke="#15803D" stroke-width="1.5"/>';
        } else if (!vp.mobile || i === 0 || i === nHist - 1) {
          seriesSvg += '<rect x="' + (p[0] - 2.2).toFixed(1) + '" y="' + (p[1] - 2.2).toFixed(1) + '" width="4.4" height="4.4" fill="#15803D"/>';
        }
      });
    }

    // Explicit Vertical ON-CHAIN CUTOFF / MODELED PROJECTION Hairline Divider
    seriesSvg += '<line x1="' + cutoffX.toFixed(1) + '" y1="' + (vp.mobile ? padT : 10) + '" x2="' + cutoffX.toFixed(1) + '" y2="' + baseY + '" stroke="#000000" stroke-width="1.2" stroke-dasharray="4 3"/>';
    seriesSvg += '<rect x="' + (cutoffX - 2.5).toFixed(1) + '" y="' + (anchorY - 2.5).toFixed(1) + '" width="5" height="5" fill="#000000"/>';

    // Layer 3 Active Scenario Line (Cobalt #1E40AF or Teal #0F766E for Custom)
    seriesSvg += '<polyline points="' + activePoly + '" fill="none" stroke="' + activeColor + '" stroke-width="' + swBoost(2.4, vp) + '"/>';
    const lastActivePt = activePts[activePts.length - 1];
    seriesSvg += '<rect x="' + (lastActivePt[0] - 3.2).toFixed(1) + '" y="' + (lastActivePt[1] - 3.2).toFixed(1) + '" width="6.4" height="6.4" fill="' + activeColor + '"/>';

    // Right-Edge End-of-Horizon Callout Badges (Desktop only — stripped on mobile!)
    let calloutsSvg = '';
    if (vp.showRightBadgeLane) {
      const rawBadges = [
        {
          id: 'active',
          naturalY: lastActivePt[1],
          label: activeShort + ' ' + fmtCompactAxis(endActiveMo) + moUnit,
          color: activeColor,
          bg: isCustom ? '#F0FDFA' : '#EFF6FF',
          border: activeColor,
          bold: true
        },
        {
          id: 'baseline',
          naturalY: anchorY,
          label: (isDe ? 'BASISL. ' : 'BASEL. ') + fmtCompactAxis(baselineMo) + moUnit,
          color: '#525252',
          bg: '#FAFAFA',
          border: '#CCCCCC',
          bold: false
        }
      ];
      if (presetKey !== 'ambitious' && Math.abs(endAmbMo - endActiveMo) / Math.max(1, endAmbMo) > 0.04) {
        rawBadges.push({
          id: 'ambitious',
          naturalY: ambPts[ambPts.length - 1][1],
          label: 'AMB. ' + fmtCompactAxis(endAmbMo) + moUnit,
          color: '#1E40AF',
          bg: '#FFFFFF',
          border: '#BFDBFE',
          bold: false
        });
      }

      rawBadges.sort(function (a, b) { return a.naturalY - b.naturalY; });
      const minBadgeGap = 24;
      const minBadgeY = padT + 10;
      const maxBadgeY = baseY - 10;
      rawBadges.forEach(function (b) { b.y = Math.max(minBadgeY, Math.min(maxBadgeY, b.naturalY)); });
      for (let bi = 1; bi < rawBadges.length; bi++) {
        if (rawBadges[bi].y < rawBadges[bi - 1].y + minBadgeGap) {
          rawBadges[bi].y = rawBadges[bi - 1].y + minBadgeGap;
        }
      }
      if (rawBadges.length && rawBadges[rawBadges.length - 1].y > maxBadgeY) {
        rawBadges[rawBadges.length - 1].y = maxBadgeY;
        for (let bi = rawBadges.length - 2; bi >= 0; bi--) {
          if (rawBadges[bi].y > rawBadges[bi + 1].y - minBadgeGap) {
            rawBadges[bi].y = Math.max(minBadgeY, rawBadges[bi + 1].y - minBadgeGap);
          }
        }
      }

      const badgeX = w - padR + 10;
      const badgeW = padR - 16;
      rawBadges.forEach(function (b) {
        const boxY = b.y - 9.5;
        calloutsSvg += '<line x1="' + (projEndX + 2).toFixed(1) + '" y1="' + b.naturalY.toFixed(1) + '" x2="' + (badgeX - 2).toFixed(1) + '" y2="' + b.y.toFixed(1) + '" stroke="' + b.border + '" stroke-width="1"/>';
        calloutsSvg += '<rect x="' + badgeX + '" y="' + boxY.toFixed(1) + '" width="' + badgeW + '" height="19" fill="' + b.bg + '" stroke="' + b.border + '" stroke-width="1"/>';
        calloutsSvg += '<text x="' + (badgeX + 6) + '" y="' + (b.y + 3.2).toFixed(1) + '" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="' + (b.bold ? '600' : '500') + '" fill="' + b.color + '">' + escText(b.label) + '</text>';
      });
    }

    // X-Axis Labels (clean, non-overlapping across History & Forecast)
    let xSvg = '';
    if (vp.mobile) {
      const mobXIdx = pickMobileXTicks(nTotal, xPos, vp, 76);
      mobXIdx.forEach(function (idx) {
        const x = xPos(idx);
        const isHistIdx = idx < nHist;
        const rec = isHistIdx ? hist[idx] : projMonths[idx - nHist];
        const lbl = isDe ? (rec.label_de || rec.label_short || fmtYmLabel(rec.ym, lang)) : (rec.label_en || rec.label_short || fmtYmLabel(rec.ym, lang));
        xSvg += '<line x1="' + x.toFixed(1) + '" y1="' + baseY + '" x2="' + x.toFixed(1) + '" y2="' + (baseY + 4) + '" stroke="#000000" stroke-width="1"/>';
        xSvg += svgEdgeSafeXTick(x, h - 8, lbl, vp, { fill: isHistIdx ? '#15803D' : '#525252' });
      });
    } else {
      const xLabelIndices = [];
      if (nHist > 0) {
        xLabelIndices.push(0);
        if (nHist >= 8) xLabelIndices.push(Math.floor(nHist / 2));
        xLabelIndices.push(nHist - 1);
      }
      [5, 11, 17, nProj - 1].forEach(function (j) {
        if (j >= 0 && j < nProj) xLabelIndices.push(nHist + j);
      });

      let lastTickX = -999;
      xLabelIndices.forEach(function (idx) {
        const x = xPos(idx);
        if (x - lastTickX < 58) return;
        lastTickX = x;
        const isHistIdx = idx < nHist;
        const rec = isHistIdx ? hist[idx] : projMonths[idx - nHist];
        const lbl = isDe ? (rec.label_de || rec.label_short || rec.ym) : (rec.label_en || rec.label_short || rec.ym);
        xSvg += '<line x1="' + x.toFixed(1) + '" y1="' + baseY + '" x2="' + x.toFixed(1) + '" y2="' + (baseY + 4) + '" stroke="#000000" stroke-width="1"/>';
        xSvg += '<text x="' + x.toFixed(1) + '" y="' + (h - 12) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="11" fill="' + (isHistIdx ? '#15803D' : '#525252') + '">' + escText(lbl) + '</text>';
      });
    }

    // Interactive Hover Hit Columns (Verified On-Chain History + Modeled Projection)
    const bandW = nTotal > 1 ? plotW / (nTotal - 1) : plotW;
    let hitsSvg = '';

    hist.forEach(function (m, i) {
      const x = xPos(i);
      const rx = Math.max(padL, x - bandW / 2);
      const rw = Math.min(w - padR, x + bandW / 2) - rx;
      const tipTitle = m.ym + ' · ' + (isDe ? 'VERIFIZIERT ON-CHAIN' : 'VERIFIED ON-CHAIN');
      const tipRows = [
        [isDe ? 'Status' : 'Status', isDe ? 'VERIFIZIERT ON-CHAIN' : 'VERIFIED ON-CHAIN', '#15803D'],
        [isDe ? (m.is_partial_month ? 'Norm. Monatstempo' : 'Monats-TX') : (m.is_partial_month ? 'Normalized Monthly Pace' : 'Monthly TX'), fmtInt(m.monthly_tx) + ' TX' + moUnit, '#15803D']
      ];
      if (m.is_partial_month) {
        tipRows.push([
          isDe ? ('Beobachtet MTD (' + m.complete_days + '/' + m.days_in_month + ' T.)') : ('Observed MTD (' + m.complete_days + '/' + m.days_in_month + 'd)'),
          fmtInt(m.observed_tx) + ' TX',
          '#4A4A4A'
        ]);
      }
      tipRows.push([isDe ? 'Annualisierte Run-Rate' : 'Annualized Run-Rate', fmtInt(m.annualized_tx) + ' TX/yr', '#000000']);
      tipRows.push([isDe ? 'Tagesdurchschnitt' : 'Daily Average', fmtInt(m.daily_tx) + ' TX/d', '#4A4A4A']);
      tipRows.push([isDe ? 'Gesch. Gas-Burn' : 'Est. Gas Burn', '🔥 ' + fmtCompactGasIota(m.monthly_gas_iota) + moUnit, '#B45309']);

      const tipNote = isDe
        ? 'Beobachteter On-Chain-Istwert (nur vollständige 24h-UTC-Tage).'
        : 'Observed mainnet fact (strictly complete 24h UTC days).';

      hitsSvg +=
        '<g class="chart-hit tip-trigger" data-cx="' + x.toFixed(1) + '" data-tip-title="' + escAttr(tipTitle) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '" data-tip-note="' + escAttr(tipNote) + '">' +
          '<rect x="' + rx.toFixed(2) + '" y="' + padT + '" width="' + Math.max(2, rw).toFixed(2) + '" height="' + plotH + '" fill="transparent"/>' +
          '<line class="chart-cursor-line" x1="' + padL + '" y1="' + histPts[i][1].toFixed(1) + '" x2="' + x.toFixed(1) + '" y2="' + histPts[i][1].toFixed(1) + '" stroke="#D4D4D4" stroke-width="1" stroke-dasharray="2 2"/>' +
          '<line class="chart-cursor-line" x1="' + x.toFixed(1) + '" y1="' + padT + '" x2="' + x.toFixed(1) + '" y2="' + baseY + '" stroke="#000000" stroke-width="1" stroke-dasharray="2 2"/>' +
          '<rect class="chart-cursor-line" x="' + (histPts[i][0] - 3.4).toFixed(1) + '" y="' + (histPts[i][1] - 3.4).toFixed(1) + '" width="6.8" height="6.8" fill="#15803D" stroke="#FFFFFF" stroke-width="1.2"/>' +
        '</g>';
    });

    projMonths.forEach(function (m, j) {
      const idx = nHist + j;
      const x = xPos(idx);
      const rx = Math.max(padL, x - bandW / 2);
      const rw = Math.min(w - padR, x + bandW / 2) - rx;
      const pt = activePts[j + 1];
      const cm = consMonths[j] || m;
      const am = ambMonths[j] || m;
      const tipTitle = m.ym + ' · ' + (isDe ? 'MODELL-PROJEKTION' : 'MODELED PROJECTION') + ' (+' + m.month_index + 'M)';
      const tipRows = [
        [isDe ? 'Szenario' : 'Scenario', (isDe ? 'MODELL · ' : 'MODELED · ') + activeShort, activeColor],
        [isDe ? 'Projizierte Monats-TX' : 'Projected Monthly TX', fmtInt(m.monthly_tx) + ' TX' + moUnit, activeColor],
        [isDe ? 'Annualisierte Run-Rate' : 'Annualized Run-Rate', fmtInt(m.annualized_tx) + ' TX/yr', '#000000'],
        [isDe ? 'Historische Basislinie' : 'Historical Baseline', fmtInt(baselineMo) + ' TX' + moUnit + ' (' + fmtCompactAxis(baselineAnn) + '/yr)', '#737373'],
        [isDe ? 'Konserv.–Amb. Band' : 'Cons.–Amb. Range', fmtCompactAxis(cm.monthly_tx) + ' – ' + fmtCompactAxis(am.monthly_tx) + moUnit, '#1E40AF'],
        [isDe ? 'Gesch. Gas-Burn' : 'Est. Gas Burn', '🔥 ' + fmtCompactGasIota(m.monthly_gas_iota) + moUnit + ' (' + fmtCompactGasIota(m.annualized_gas_iota) + '/yr)', '#B45309']
      ];

      if (m.top_drivers && m.top_drivers.length) {
        tipRows.push(['---', '', '']);
        tipRows.push([isDe ? 'TOP-TREIBER (MONAT)' : 'TOP DRIVERS (MONTH)', '', '#737373']);
        m.top_drivers.forEach(function (dr) {
          if (dr.monthly_tx > 0) {
            tipRows.push([
              isDe ? dr.name_de : dr.name_en,
              fmtCompactAxis(dr.monthly_tx) + moUnit + ' (' + Number(dr.share_pct || 0).toFixed(1) + '%)',
              dr.color || '#4A4A4A'
            ]);
          }
        });
      }

      const tipNote = isDe
        ? 'Szenariomodell (KEINE historischen Daten). Basiert auf Bottom-up-Katalysator-Annahmen.'
        : 'Modeled scenario (NOT historical data). Bottom-up smoothstep catalyst assumptions.';

      hitsSvg +=
        '<g class="chart-hit tip-trigger" data-cx="' + x.toFixed(1) + '" data-tip-title="' + escAttr(tipTitle) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '" data-tip-note="' + escAttr(tipNote) + '">' +
          '<rect x="' + rx.toFixed(2) + '" y="' + padT + '" width="' + Math.max(2, rw).toFixed(2) + '" height="' + plotH + '" fill="transparent"/>' +
          '<line class="chart-cursor-line" x1="' + padL + '" y1="' + pt[1].toFixed(1) + '" x2="' + x.toFixed(1) + '" y2="' + pt[1].toFixed(1) + '" stroke="#D4D4D4" stroke-width="1" stroke-dasharray="2 2"/>' +
          '<line class="chart-cursor-line" x1="' + x.toFixed(1) + '" y1="' + padT + '" x2="' + x.toFixed(1) + '" y2="' + baseY + '" stroke="#000000" stroke-width="1" stroke-dasharray="2 2"/>' +
          '<rect class="chart-cursor-line" x="' + (pt[0] - 3.4).toFixed(1) + '" y="' + (pt[1] - 3.4).toFixed(1) + '" width="6.8" height="6.8" fill="' + activeColor + '" stroke="#FFFFFF" stroke-width="1.2"/>' +
        '</g>';
    });

    const svgHtml =
      '<svg class="chart-svg projection-chart-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + escAttr(isDe ? 'Realwirtschaftliche TX-Projektion' : 'Real-World TX Projection Chart') + '">' +
        bgSvg +
        gridSvg +
        headerSvg +
        milestoneSvg +
        seriesSvg +
        calloutsSvg +
        xSvg +
        hitsSvg +
      '</svg>';

    if (container) container.innerHTML = svgHtml;
    return svgHtml;
  }

  /* ------------------------------------------------------------------------
     7B. 30-Day Heartbeat Uptime Barcode (JB-ANCHOR-V1 Industrial Telemetry)
         DePINscan-inspired crisp Swiss 0px-radius vertical blocks:
           - Emerald #15803D: met_cadence === true (full UTC day >= expected)
           - Slate   #94A3B8: is_launch_partial === true
           - Crimson #DC2626: missed cadence (anchors < expected_tx)
         Supports BOTH:
           renderUptimeBarcode(containerEl, dailyProdSeries, opts)
           renderUptimeBarcode(dailyProdSeries, opts) -> returns SVG string
     ------------------------------------------------------------------------ */
  function renderUptimeBarcode(arg1, arg2, arg3) {
    let container = null;
    let rawSeries = null;
    let opts = {};
    if (isDomContainer(arg1)) {
      container = arg1;
      rawSeries = arg2;
      opts = arg3 || {};
    } else if (arg1 === null && arg2 != null) {
      rawSeries = arg2;
      opts = arg3 || {};
    } else {
      rawSeries = arg1;
      opts = arg2 || {};
    }

    // Gracefully accept either daily_prod_series[] OR full anchor_telemetry object
    let rows = Array.isArray(rawSeries)
      ? rawSeries
      : (rawSeries && Array.isArray(rawSeries.daily_prod_series) ? rawSeries.daily_prod_series : []);

    const lang = (opts && opts.lang) || 'en';
    const isDe = lang === 'de';
    const compact = Boolean(opts && opts.compact);
    const vp = getChartViewport(opts, {
      deskW: compact ? 220 : 760, deskH: compact ? 22 : 56,
      mobH: compact ? 22 : 64, mobInsetY: false
    });
    const maxDays = Number((opts && opts.maxDays) || 31);
    if (rows.length > maxDays) {
      rows = rows.slice(-maxDays);
    }
    if (vp.mobile && !compact && rows.length > 45) {
      rows = rows.slice(-30);
    }

    const w = Number((opts && opts.width) || (compact ? 220 : vp.w));
    const h = Number((opts && opts.height) || (compact ? 22 : vp.h));
    const padX = compact ? 1 : (vp.mobile ? 4 : 2);
    const barTop = compact ? 2 : 4;
    const barH = compact ? (h - 4) : (vp.mobile ? 26 : 28);

    if (!rows.length) {
      const emptySvg =
        '<svg class="uptime-barcode-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Uptime Barcode">' +
          '<line x1="2" y1="' + (barTop + barH / 2).toFixed(1) + '" x2="' + (w - 2) + '" y2="' + (barTop + barH / 2).toFixed(1) + '" stroke="#E5E7EB" stroke-width="1" stroke-dasharray="2 2"/>' +
        '</svg>';
      if (container) container.innerHTML = emptySvg;
      return emptySvg;
    }

    const n = rows.length;
    const gap = compact ? 1.5 : (vp.mobile ? 2 : 3);
    const usableW = w - padX * 2;
    const blockW = Math.max(2, (usableW - gap * (n - 1)) / n);

    let fullDays = 0;
    let metDays = 0;
    let blocksSvg = '';

    rows.forEach(function (r, i) {
      const x = padX + i * (blockW + gap);
      const cx = x + blockW / 2;
      const isLaunchPartial = Boolean(r.is_launch_partial);
      const anchors = Number(r.anchors || 0);
      const expected = Number(r.expected_tx != null ? r.expected_tx : 48);
      const records = Number(r.records || 0);
      const activePlants = Number(r.active_plants || 0);
      const isMissed = !isLaunchPartial && (r.met_cadence === false || anchors < expected);

      let fill = '#15803D';
      let statusKey = 'met';
      let statusLabel = isDe ? 'TAKT ERFÜLLT (100%)' : 'CADENCE MET (100%)';

      if (isLaunchPartial) {
        fill = '#94A3B8';
        statusKey = 'launch_partial';
        statusLabel = isDe ? 'STARTTAG (TEILTAG)' : 'LAUNCH DAY (PARTIAL)';
      } else if (isMissed) {
        fill = '#DC2626';
        statusKey = 'missed';
        statusLabel = isDe ? 'TAKT VERFEHLT' : 'MISSED CADENCE';
        fullDays += 1;
      } else {
        fullDays += 1;
        metDays += 1;
      }

      const tipTitle = formatDateWithWeekday(r.d, lang);
      const tipRows = [
        [isDe ? 'Status' : 'Status', statusLabel, fill],
        [isDe ? 'Anker / Soll' : 'Anchors / Expected', fmtInt(anchors) + ' / ' + fmtInt(expected) + ' TX', '#000000'],
        [isDe ? 'Verankerte IoT-Messwerte' : 'Anchored IoT Records', fmtInt(records) + (isDe ? ' Datensätze' : ' records'), '#1E40AF']
      ];
      if (!isLaunchPartial) {
        tipRows.push([isDe ? 'Verifizierte Anlagen' : 'Active Verified Plants', fmtInt(activePlants), '#4A4A4A']);
      }
      const tipNote = isLaunchPartial
        ? (isDe ? 'Produktionsstart im Tagesverlauf — nicht als Ausfall gewertet.' : 'Intraday production launch — excluded from downtime count.')
        : (isDe ? 'JB-ANCHOR-V1 · 30-Min.-Takt (48 TX/Tag/Anlage) · Vollständiger UTC-Tag.' : 'JB-ANCHOR-V1 · 30-min cadence (48 TX/day/plant) · Complete UTC day.');

      blocksSvg +=
        '<g class="chart-hit tip-trigger uptime-bar" data-cx="' + cx.toFixed(1) + '" data-day="' + escAttr(r.d) + '" data-status="' + statusKey + '" data-tip-title="' + escAttr(tipTitle) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '" data-tip-note="' + escAttr(tipNote) + '">' +
          '<rect x="' + x.toFixed(2) + '" y="' + barTop + '" width="' + blockW.toFixed(2) + '" height="' + barH + '" fill="' + fill + '"/>' +
          '<rect class="chart-cursor-line" x="' + (x - 0.6).toFixed(2) + '" y="' + (barTop - 0.6) + '" width="' + (blockW + 1.2).toFixed(2) + '" height="' + (barH + 1.2) + '" fill="none" stroke="#000000" stroke-width="1.2"/>' +
        '</g>';
    });

    let footerSvg = '';
    if (!compact) {
      const ruleY = barTop + barH + 5;
      const textY = vp.mobile ? (ruleY + 18) : (ruleY + 14);
      const uptimePct = fullDays > 0 ? (metDays / fullDays) * 100 : 100;
      footerSvg += '<line x1="' + padX + '" y1="' + ruleY + '" x2="' + (w - padX) + '" y2="' + ruleY + '" stroke="#E5E7EB" stroke-width="1"/>';
      if (vp.mobile) {
        const startShort = fmtDateAxis(rows[0].d, false);
        const endShort = fmtDateAxis(rows[n - 1].d, false);
        const midMob = metDays + '/' + fullDays + (isDe ? 'T · ' : 'd · ') + uptimePct.toFixed(0) + '%';
        footerSvg += '<text x="' + padX + '" y="' + textY + '" text-anchor="start" font-family="IBM Plex Mono, monospace" font-size="11.5" fill="#737373">' + escText(startShort) + '</text>';
        footerSvg += '<text x="' + (w / 2).toFixed(1) + '" y="' + textY + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="11.5" font-weight="600" fill="' + (metDays === fullDays ? '#15803D' : '#DC2626') + '">' + escText(midMob) + '</text>';
        footerSvg += '<text x="' + (w - padX) + '" y="' + textY + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="11.5" fill="#737373">' + escText(endShort) + '</text>';
      } else {
        const midSummary = isDe
          ? (metDays + '/' + fullDays + ' VOLLE UTC-TAGE · ' + uptimePct.toFixed(1) + '% TAKT')
          : (metDays + '/' + fullDays + ' FULL UTC DAYS · ' + uptimePct.toFixed(1) + '% CADENCE');
        footerSvg += '<text x="' + padX + '" y="' + textY + '" text-anchor="start" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#737373">' + escText(rows[0].d) + '</text>';
        footerSvg += '<text x="' + (w / 2).toFixed(1) + '" y="' + textY + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="500" fill="' + (metDays === fullDays ? '#15803D' : '#DC2626') + '">' + escText(midSummary) + '</text>';
        footerSvg += '<text x="' + (w - padX) + '" y="' + textY + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#737373">' + escText(rows[n - 1].d) + '</text>';
      }
    }

    const svgHtml =
      '<svg class="chart-svg uptime-barcode-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + escAttr(isDe ? '30-Tage Herzschlag-Uptime-Barcode' : '30-Day Heartbeat Uptime Barcode') + '">' +
        blocksSvg +
        footerSvg +
      '</svg>';

    if (container) container.innerHTML = svgHtml;
    return svgHtml;
  }

  /* ------------------------------------------------------------------------
     8A. Interactive 4-Layer IOTA Ecosystem Architecture Stack (Tab 1 Overview)
         Clean Swiss Technical Editorial clickable stack:
           Layer 4 (Top):    DeFi, Bridges & Ecosystem
           Layer 3:          Real-World & Enterprise Deployments
           Layer 2:          Shared IOTA Frameworks / Rails
           Layer 1 (Bottom): IOTA L1 Move Core & Validators
         Supports BOTH (containerEl, snapshot, opts) and (snapshot, opts).
     ------------------------------------------------------------------------ */
  function fmtYmLabel(ym, lang) {
    if (!ym || String(ym).length < 7) return String(ym || '');
    const mEn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const mDe = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
    const mIdx = parseInt(String(ym).slice(5, 7), 10) - 1;
    const arr = lang === 'de' ? mDe : mEn;
    return (arr[mIdx] || String(ym).slice(5, 7)) + " '" + String(ym).slice(2, 4);
  }

  function renderEcosystemStackDiagram(arg1, arg2, arg3) {
    let container = null;
    let snapshot = null;
    let opts = {};
    if (isDomContainer(arg1)) {
      container = arg1;
      snapshot = arg2;
      opts = arg3 || {};
    } else if (arg1 === null && arg2 && typeof arg2 === 'object') {
      snapshot = arg2;
      opts = arg3 || {};
    } else {
      snapshot = arg1;
      opts = arg2 || {};
    }

    const lang = (opts && opts.lang) || 'en';
    const isDe = lang === 'de';
    const w = 1080;
    const h = 474;

    const snap = snapshot || {};
    const sh = snap.sentio_historical || {};
    const ea = sh.entity_attribution || {};
    const cov = sh.coverage_summary || {};
    const cov30 = (cov.windows && cov.windows['30d'] && cov.windows['30d'].shared_rail_by_framework) || {};
    const covAll = (cov.windows && cov.windows['all'] && cov.windows['all'].shared_rail_by_framework) || {};
    const nm = snap.network_and_monetary || {};
    const curEp = nm.current_epoch || {};
    const sup = nm.supply || {};
    const vdh = snap.validator_decentralization_history || {};
    const liveEp = vdh.live_epoch_summary || {};
    const na = snap.network_adoption || {};
    const tx30 = (na.tx_economics && na.tx_economics.window_30d) || {};
    const dd = snap.defi_deep_dive || {};

    // Index all entities for live counts & tooltips
    const entById = {};
    (ea.real_world_projects || [])
      .concat(ea.iota_frameworks || [], ea.hft_fee_paying || [], ea.defi_bridge_infra || [])
      .forEach(function (e) {
        if (e && e.id) entById[e.id] = e;
      });

    function entTxLabel(id, winField, fallbackTag) {
      const e = entById[id];
      if (!e) return fallbackTag || '—';
      const v = Number(e[winField] != null ? e[winField] : (e.tx_all || 0));
      const tag = winField === 'tx_90d' ? '90D' : winField === 'tx_30d' ? '30D' : 'ALL';
      return fmtCompactAxis(v) + ' ' + tag + ' TX';
    }

    function buildEntityTipRows(id, extraRows) {
      const e = entById[id];
      const rows = [];
      if (e) {
        if (e.tx_30d != null) rows.push([isDe ? '30T Transaktionen' : '30D Transactions', fmtInt(e.tx_30d) + ' TX', '#000000']);
        if (e.tx_90d != null) rows.push([isDe ? '90T Transaktionen' : '90D Transactions', fmtInt(e.tx_90d) + ' TX', '#4A4A4A']);
        if (e.tx_all != null) rows.push([isDe ? 'Gesamt-TX (All-Time)' : 'All-Time TX', fmtInt(e.tx_all) + ' TX', '#1E40AF']);
        if (e.sponsored_pct_30d != null && Number(e.tx_30d || 0) > 0) {
          rows.push([isDe ? 'Gaslos gesponsert (30T)' : 'Gas-Sponsored (30D)', Number(e.sponsored_pct_30d).toFixed(1) + '%', '#15803D']);
        }
        if (e.gas_burned_all_iota != null) {
          rows.push([isDe ? 'Gas Verbrannt (Gesamt)' : 'Gas Burned (All-Time)', fmtCompactGasIota(e.gas_burned_all_iota), '#B45309']);
        }
      }
      (extraRows || []).forEach(function (r) { rows.push(r); });
      return rows;
    }

    // Live DeFi metrics for Layer 4
    const pools = dd.pools_finance || {};
    const virtue = dd.virtue_money || {};
    const usdt0 = dd.usdt0_bridge || {};
    const lstArr = (dd.lst_comparison && dd.lst_comparison.protocols) || [];
    const swirlLst = lstArr.find(function (p) { return p && (String(p.id || p.symbol || '').toLowerCase().indexOf('swirl') !== -1 || String(p.symbol || '').toLowerCase() === 'stiota'); }) || {};
    const tokenlabsLst = lstArr.find(function (p) { return p && (String(p.id || p.symbol || '').toLowerCase().indexOf('tokenlabs') !== -1 || String(p.symbol || '').toLowerCase() === 'viota'); }) || {};
    const idunnInfo = (dd.lst_staking_analytics && dd.lst_staking_analytics.idunn_staking) || {};
    const swirlSunset = (dd.lst_staking_analytics && dd.lst_staking_analytics.swirl_sunset) || {};
    const ecoNames = snap.ecosystem_iota_names || {};
    const iotaNames = (dd.emerging_ecosystem && dd.emerging_ecosystem.iota_names) || {};
    const activeNamesCount = ecoNames.active_total != null ? ecoNames.active_total : (iotaNames.active_names || 0);
    const rmAllNotional = (sh.real_markets_forensics && sh.real_markets_forensics.total_notional_usd_all_time) || 0;
    const rm30 = (sh.real_markets_forensics && sh.real_markets_forensics.total_ptbs) || (entById['real-markets-primary'] && entById['real-markets-primary'].tx_30d) || 0;

    const layer4Row1 = [
      {
        title: 'REAL Markets',
        sub: rmAllNotional > 0 ? (fmtUsdPeak(rmAllNotional) + ' · 13 Perps') : (fmtCompactAxis(rm30) + ' 30D PTBs'),
        projectId: 'real-markets-primary',
        routeHash: '#real-markets',
        accent: '#B45309',
        tipRows: buildEntityTipRows('real-markets-primary', [
          [isDe ? 'All-Time Volumen' : 'All-Time Notional', fmtUsdExact(rmAllNotional), '#0F766E'],
          [isDe ? 'Kategorie' : 'Role', 'HFT · FEE-PAYING (13 Perps)', '#B45309']
        ])
      },
      {
        title: 'Pools Finance',
        sub: fmtUsdPeak(pools.total_volume_all_time_usd || pools.mtm_tvl_usd || 0) + (pools.total_volume_all_time_usd ? ' Vol · 14 Pools' : (' MTM · ' + (pools.total_pools || 14))),
        projectId: 'pools-finance',
        routeHash: '#defi/pools-finance',
        accent: '#0F766E',
        tipRows: buildEntityTipRows('pools-finance', [
          ['MTM TVL', fmtUsdExact(pools.mtm_tvl_usd || 0), '#0F766E'],
          [isDe ? 'All-Time Volumen' : 'All-Time Volume', fmtUsdExact(pools.total_volume_all_time_usd || 0), '#1E40AF']
        ])
      },
      {
        title: 'Virtue Money',
        sub: 'VUSD $' + Number((virtue.vusd_peg_audit && virtue.vusd_peg_audit.amm_spot_price_usd) || 0).toFixed(2) + ' · 4 Vaults',
        projectId: 'virtue-money',
        routeHash: '#defi/vusd-peg',
        accent: '#B45309',
        tipRows: buildEntityTipRows('virtue-money', [
          [isDe ? 'Besicherung (CR)' : 'Active Vault CR', Number(virtue.aggregate_cr_pct || 0).toFixed(1) + '%', '#0F766E'],
          ['VUSD Spot', '$' + Number((virtue.vusd_peg_audit && virtue.vusd_peg_audit.amm_spot_price_usd) || 0).toFixed(4), '#B45309']
        ])
      },
      {
        title: 'USDT0 OFT',
        sub: fmtUsdPeak(usdt0.live_supply_usd || 0) + ' · ETH L0',
        projectId: 'usdt0',
        routeHash: '#bridge/usdt0',
        accent: '#0F766E',
        tipRows: buildEntityTipRows('usdt0', [
          [isDe ? 'Live Bestand' : 'Live Supply', fmtUsdExact(usdt0.live_supply_usd || 0), '#15803D'],
          [isDe ? '30T Netto-Bridge' : '30D Net Bridge Flow', fmtSignedUsd((usdt0.windows && usdt0.windows['30d'] && usdt0.windows['30d'].net_usd) || 0), '#1E40AF']
        ])
      },
      {
        title: 'IOTA Names',
        sub: fmtInt(activeNamesCount) + (isDe ? ' aktive .iota' : ' active .iota'),
        projectId: 'iota-names',
        routeHash: '#ecosystem/iota-names',
        accent: '#0F766E',
        tipRows: buildEntityTipRows('iota-names', [
          [isDe ? 'Aktive .iota Einträge' : 'Active .iota Records', fmtInt(activeNamesCount), '#0F766E'],
          [isDe ? 'Primär-Umsatz' : 'Primary Revenue', fmtIotaExact(ecoNames.primary_revenue_iota || 0, 0), '#1E40AF']
        ])
      }
    ];
    const layer4Row2 = [
      {
        title: 'Swirl (stIOTA)',
        sub: (swirlLst.implied_apy_since_launch_pct != null ? Number(swirlLst.implied_apy_since_launch_pct).toFixed(1) + '% APY' : 'LST') + (swirlSunset.nov_dec_net_outflow_iota ? (isDe ? ' · Sunset' : ' · Sunset') : ''),
        projectId: 'swirl-v2',
        routeHash: '#defi/lst-staking',
        accent: '#B45309',
        tipRows: buildEntityTipRows('swirl-v2', [
          ['TVL', fmtUsdExact(swirlLst.tvl_usd || 0), '#0F766E'],
          [isDe ? 'Nov–Dez Abfluss' : 'Nov–Dec Net Outflow', fmtSignedIota(swirlSunset.nov_dec_net_outflow_iota || 0, 0), '#DC2626'],
          [isDe ? 'Wallet-Halter (>0)' : 'Wallet Holders (>0)', fmtInt(swirlLst.wallet_holders_gt0 || 0), '#4A4A4A']
        ])
      },
      {
        title: 'TokenLabs (vIOTA)',
        sub: (tokenlabsLst.implied_apy_since_launch_pct != null ? Number(tokenlabsLst.implied_apy_since_launch_pct).toFixed(2) + '% APY' : 'LST') + (tokenlabsLst.wallet_holders_gt0 != null ? (' · ' + fmtInt(tokenlabsLst.wallet_holders_gt0) + ' h.') : ''),
        projectId: 'tokenlabs',
        routeHash: '#defi/lst-staking',
        accent: '#0F766E',
        tipRows: buildEntityTipRows('tokenlabs', [
          ['TVL', fmtUsdExact(tokenlabsLst.tvl_usd || 0), '#0F766E'],
          [isDe ? 'Impl. APY (seit Start)' : 'Implied CAGR APY', Number(tokenlabsLst.implied_apy_since_launch_pct || 0).toFixed(2) + '%', '#15803D'],
          [isDe ? 'Wallet-Halter (>0)' : 'Wallet Holders (>0)', fmtInt(tokenlabsLst.wallet_holders_gt0 || 0), '#4A4A4A']
        ])
      },
      {
        title: 'Idunn / BALDUR',
        sub: fmtCompactAxis(idunnInfo.combined_tvl_iota || 0) + ' IOTA · 2 LSTs',
        projectId: 'idunn-staking',
        routeHash: '#defi/lst-staking',
        accent: '#15803D',
        tipRows: buildEntityTipRows('idunn-staking', [
          [isDe ? 'Kombinierter LST-TVL' : 'Combined LST TVL', fmtIotaExact(idunnInfo.combined_tvl_iota || 0, 0) + ' (' + fmtUsdExact(idunnInfo.combined_tvl_usd || 0) + ')', '#15803D'],
          [isDe ? 'Gebühren' : 'Fee Structure', '1.0% Reward · 0.1% Instant Exit', '#4A4A4A']
        ])
      },
      {
        title: 'Cyberperp / CPLP',
        sub: entTxLabel('cyberperp-cplp', 'tx_all', 'Perps'),
        projectId: 'cyberperp-cplp',
        accent: '#0F766E',
        tipRows: buildEntityTipRows('cyberperp-cplp', [])
      }
    ];

    // Live Real-World metrics for Layer 3
    const jbTele = (entById['jumbo-block'] && entById['jumbo-block'].anchor_telemetry) || {};
    const jbPlants = jbTele.active_verified_plants != null ? jbTele.active_verified_plants : 1;
    const jbUptime = jbTele.uptime_pct != null ? Number(jbTele.uptime_pct).toFixed(0) + '%' : '100%';

    const layer3Row1 = [
      { title: 'TuringCerts', sub: entTxLabel('turingcerts', 'tx_90d'), projectId: 'turingcerts', accent: '#15803D', tipRows: buildEntityTipRows('turingcerts', []) },
      { title: 'TWIN', sub: entTxLabel('twin-immutable-proof', 'tx_90d'), projectId: 'twin-immutable-proof', accent: '#15803D', tipRows: buildEntityTipRows('twin-immutable-proof', []) },
      { title: 'Jumbo Block', sub: jbPlants + (isDe ? ' Anlage · ' : ' plant · ') + jbUptime, projectId: 'jumbo-block', accent: '#15803D', tipRows: buildEntityTipRows('jumbo-block', [[isDe ? '30T Uptime' : '30D Cadence Uptime', Number(jbTele.uptime_pct || 100).toFixed(1) + '%', '#15803D']]) },
      { title: 'Trade Finance', sub: entTxLabel('iota-trade-finance', 'tx_all') + (isDe ? ' · Pilot' : ' · Pilot'), projectId: 'iota-trade-finance', accent: '#15803D', tipRows: buildEntityTipRows('iota-trade-finance', [[isDe ? 'Pilot' : 'Pilot', isDe ? '640 Säcke Kaffee (KE→US)' : '640 bags coffee (KE→US)', '#15803D']]) },
      { title: 'Orobo', sub: entTxLabel('orobo', 'tx_all') + ' · DPP', projectId: 'orobo', accent: '#15803D', tipRows: buildEntityTipRows('orobo', []) }
    ];
    const layer3Row2 = [
      { title: 'Siemens TrustPass', sub: entTxLabel('siemens-sirius-dpp', 'tx_all') + ' · AAS', projectId: 'siemens-sirius-dpp', accent: '#15803D', tipRows: buildEntityTipRows('siemens-sirius-dpp', []) },
      { title: 'IncucaiID', sub: entTxLabel('incucai-id', 'tx_all') + (isDe ? ' · Gesundh.' : ' · Health'), projectId: 'incucai-id', accent: '#15803D', tipRows: buildEntityTipRows('incucai-id', []) },
      { title: 'Salus v2', sub: entTxLabel('salus-platform', 'tx_all') + ' · 61 pkgs', projectId: 'salus-platform', accent: '#15803D', tipRows: buildEntityTipRows('salus-platform', []) },
      { title: 'ObjectID', sub: entTxLabel('objectid', 'tx_all') + ' · 29 pkgs', projectId: 'objectid', accent: '#15803D', tipRows: buildEntityTipRows('objectid', []) }
    ];

    // Live Framework Rails for Layer 2
    function fwCoverage(id) {
      const r30 = cov30[id];
      const rAll = covAll[id];
      if (r30 && r30.attributed_pct != null) {
        return { pct: Number(r30.attributed_pct), win: '30D', total: Number(r30.total_tx || 0), attr: Number(r30.attributed_tx || 0) };
      }
      if (rAll && rAll.attributed_pct != null) {
        return { pct: Number(rAll.attributed_pct), win: 'ALL', total: Number(rAll.total_tx || 0), attr: Number(rAll.attributed_tx || 0) };
      }
      return { pct: 100, win: 'ALL', total: 0, attr: 0 };
    }

    const layer2Nodes = [
      { id: 'iota-audit-trails', title: 'IOTA Audit Trails' },
      { id: 'iota-hierarchies', title: 'IOTA Hierarchies' },
      { id: 'iota-identity', title: 'IOTA Identity' },
      { id: 'iota-notarization', title: 'IOTA Notarization' }
    ].map(function (item) {
      const c = fwCoverage(item.id);
      const pctStr = c.pct >= 99.995 ? '100%' : (c.pct >= 99.5 ? c.pct.toFixed(2) + '%' : c.pct.toFixed(1) + '%');
      return {
        projectId: item.id,
        title: item.title,
        pct: c.pct,
        pctStr: pctStr,
        win: c.win,
        tipRows: buildEntityTipRows(item.id, [
          [isDe ? 'Shared-Rail Zuordnung (' + c.win + ')' : 'Shared-Rail Attributed (' + c.win + ')', pctStr + ' (' + fmtInt(c.attr) + '/' + fmtInt(c.total) + ' TX)', '#1E40AF']
        ])
      };
    });

    // Live Layer 1 L1 Core & Validators metrics
    const valCount = Number(liveEp.active_validators || curEp.active_validator_count || 60);
    const nakVp = liveEp.nakamoto_vp != null ? liveEp.nakamoto_vp : 7;
    const nakStake = liveEp.nakamoto_stake != null ? liveEp.nakamoto_stake : 6;
    const stakedPct = Number(sup.staking_ratio_of_total_pct || 0);
    const avgTps = Number(tx30.avg_daily_total_tps || 0);
    const peakTps = Number(tx30.peak_daily_total_tps || 0);
    const ptbSuccPct = Number(tx30.ptb_success_rate_pct || 0);
    const liveEpochId = Number(liveEp.epoch || curEp.epoch_id || 0);

    const railX = 16;
    const railW = 186;
    const gridX = 214;
    const gridW = 850;
    const clickProjectNote = isDe ? 'Antippen für vollständiges On-Chain-Dossier' : 'Tap to inspect full on-chain project dossier';
    const clickTabNote = isDe ? 'Antippen um direkt zum Tab zu wechseln' : 'Tap to jump directly to this dashboard section';

    // Mobile Swiss HTML Stacked Layer Cards (replaces unreadable 2.52px SVG on <= 640px)
    if (isMobileViewport(opts)) {
      const l1CellsMob = [
        { k: isDe ? 'VALIDATOREN' : 'VALIDATORS', v: fmtInt(valCount), s: 'E' + liveEpochId, c: '#000000' },
        { k: 'NAKAMOTO (VP)', v: String(nakVp), s: 'Stake ' + nakStake, c: '#1E40AF' },
        { k: isDe ? 'GESTAKED' : 'STAKED', v: stakedPct.toFixed(1) + '%', s: fmtIotaCompact(sup.total_staked_iota || 0), c: '#15803D' },
        { k: isDe ? 'Ø TPS (30T)' : 'AVG TPS (30D)', v: avgTps.toFixed(1), s: 'Peak ' + peakTps.toFixed(1), c: '#000000' },
        { k: isDe ? 'PTB ERFOLG' : 'PTB SUCCESS', v: ptbSuccPct.toFixed(2) + '%', s: isDe ? '30T UTC' : '30D UTC', c: '#0F766E' }
      ];

      function mobLayerHeader(numTag, title, ctaLabel, accent, navTarget) {
        return (
          '<div class="eco-stack-layer-head">' +
            '<span style="color:' + accent + ';">' + escText(numTag) + '</span>' +
            '<button type="button" class="eco-stack-node" data-nav-target="' + escAttr(navTarget) + '" style="min-height:28px;padding:3px 8px;font-size:11px;border-color:' + accent + ';color:' + accent + ';">' + escText(ctaLabel) + ' →</button>' +
          '</div>' +
          '<p class="eco-stack-layer-sub">' + escText(title) + '</p>'
        );
      }

      function mobItemBtn(item) {
        const routeAttr = item.routeHash ? (' data-route-hash="' + escAttr(item.routeHash) + '"') : '';
        const projAttr = item.projectId ? (' data-project-id="' + escAttr(item.projectId) + '"') : '';
        return (
          '<button type="button" class="eco-stack-node"' + projAttr + routeAttr + ' style="border-left:2px solid ' + item.accent + ';flex:1 1 140px;justify-content:space-between;">' +
            '<span style="font-weight:600;">' + escText(item.title) + '</span>' +
            '<span class="eco-stack-node-meta">' + escText(item.sub) + '</span>' +
          '</button>'
        );
      }

      const l4Items = layer4Row1.concat(layer4Row2).map(mobItemBtn).join('');
      const l3Items = layer3Row1.concat(layer3Row2).map(mobItemBtn).join('');
      const l2Items = layer2Nodes.map(function (item) {
        return (
          '<button type="button" class="eco-stack-node" data-project-id="' + escAttr(item.projectId) + '" style="border-left:2px solid #1E40AF;flex:1 1 140px;justify-content:space-between;">' +
            '<span style="font-weight:600;">' + escText(item.title) + '</span>' +
            '<span class="eco-stack-node-meta" style="color:#1E40AF;font-weight:600;">' + escText(item.pctStr) + '</span>' +
          '</button>'
        );
      }).join('');

      const l1Grid = l1CellsMob.map(function (cell) {
        return (
          '<div style="padding:7px 9px;border:1px solid #E5E7EB;background:#FAFAFA;min-width:0;">' +
            '<div class="eco-stack-node-meta" style="letter-spacing:0.03em;">' + escText(cell.k) + '</div>' +
            '<div style="font-family:IBM Plex Mono,monospace;font-size:14px;font-weight:600;color:' + cell.c + ';margin-top:2px;">' + escText(cell.v) + '</div>' +
            '<div class="eco-stack-node-meta" style="margin-top:1px;">' + escText(cell.s) + '</div>' +
          '</div>'
        );
      }).join('');

      const mobHtml =
        '<div class="eco-stack-mobile" role="region" aria-label="' + escAttr(isDe ? 'Interaktiver 4-Ebenen IOTA Ökosystem-Stack' : 'Interactive 4-Layer IOTA Ecosystem Stack') + '">' +
          '<div class="eco-stack-layer" style="border-top-color:#0F766E;">' +
            mobLayerHeader(isDe ? 'EBENE 04 · TOP' : 'LAYER 04 · TOP', isDe ? 'DeFi, Bridges & Apps (9 Protokolle)' : 'DeFi, Bridges & Apps (9 protocols)', 'DeFi', '#0F766E', 'defi') +
            '<div class="eco-stack-nodes">' + l4Items + '</div>' +
          '</div>' +
          '<div class="eco-stack-layer is-l3">' +
            mobLayerHeader(isDe ? 'EBENE 03 · REALWELT' : 'LAYER 03 · ENTERPRISE', isDe ? 'Realwirtschaft (9 Live-Projekte)' : 'Real-World & Enterprise (9 live projects)', isDe ? 'Realwelt' : 'Real World', '#15803D', 'realworld') +
            '<div class="eco-stack-nodes">' + l3Items + '</div>' +
          '</div>' +
          '<div class="eco-stack-layer is-l2">' +
            mobLayerHeader(isDe ? 'EBENE 02 · RAILS' : 'LAYER 02 · RAILS', isDe ? 'Shared IOTA Frameworks (Zuordnung)' : 'Shared IOTA Frameworks (attribution)', 'Rails', '#1E40AF', 'realworld') +
            '<div class="eco-stack-nodes">' + l2Items + '</div>' +
          '</div>' +
          '<div class="eco-stack-layer is-l1">' +
            mobLayerHeader(isDe ? 'EBENE 01 · BASIS' : 'LAYER 01 · CORE', 'IOTA L1 Move Core · Epoch ' + liveEpochId, isDe ? 'Geldpolitik' : 'Monetary', '#000000', 'monetary') +
            '<div class="eco-stack-node" role="button" tabindex="0" data-nav-target="monetary" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;width:100%;padding:0;border:0;background:transparent;">' + l1Grid + '</div>' +
          '</div>' +
          '<div class="eco-stack-node-meta" style="font-family:Courier Prime,monospace;font-size:11.5px;line-height:1.4;">' +
            escText(isDe ? 'Modul antippen für das vollständige On-Chain-Dossier · Alle Beträge strikt in IOTA.' : 'Tap any module to open its verified on-chain dossier · All native amounts strictly in IOTA.') +
          '</div>' +
        '</div>';

      if (container) container.innerHTML = mobHtml;
      return mobHtml;
    }

    let svg =
      '<style>' +
        '.eco-stack-node { cursor: pointer; outline: none; }' +
        '.eco-stack-node .eco-node-bg { transition: fill 140ms ease, stroke 140ms ease; }' +
        '.eco-stack-node:focus .eco-node-bg { fill: #F8FAFC; stroke: #1E40AF; stroke-width: 1.4; }' +
        '.eco-stack-node:focus .eco-node-title { fill: #1E40AF; }' +
        '@media (hover: hover) and (pointer: fine) {' +
          '.eco-stack-node:hover .eco-node-bg { fill: #F8FAFC; stroke: #1E40AF; stroke-width: 1.4; }' +
          '.eco-stack-node:hover .eco-node-title { fill: #1E40AF; }' +
        '}' +
      '</style>';

    // Subtle top architectural bar
    svg += '<text x="' + railX + '" y="20" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" letter-spacing="0.06em" fill="#737373">' + escText(isDe ? 'IOTA MAINNET ARCHITEKTUR-STACK · 4 EBENEN' : 'IOTA MAINNET ARCHITECTURE STACK · 4 LAYERS') + '</text>';
    svg += '<text x="' + (w - 16) + '" y="20" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#1E40AF">' + escText(isDe ? 'KLICKBAR · LIVE-METRIKEN AUS SNAPSHOT' : 'INTERACTIVE · LIVE SNAPSHOT METRICS') + '</text>';
    svg += '<line x1="' + railX + '" y1="28" x2="' + (w - 16) + '" y2="28" stroke="#000000" stroke-width="1"/>';

    function renderLayerRail(yTop, boxH, numTag, title, sub, accentColor, navTarget) {
      const tipTitle = title;
      const tipRows = [[isDe ? 'Ebene' : 'Architecture Layer', numTag + ' · ' + title, accentColor]];
      return (
        '<g class="eco-stack-layer eco-stack-node tip-trigger" role="button" tabindex="0" data-nav-target="' + escAttr(navTarget) + '" aria-label="' + escAttr(title) + '" data-tip-title="' + escAttr(tipTitle) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '" data-tip-note="' + escAttr(clickTabNote) + '">' +
          '<rect class="eco-node-bg" x="' + railX + '" y="' + yTop + '" width="' + railW + '" height="' + boxH + '" fill="#FAFAFA" stroke="#E5E7EB" stroke-width="1"/>' +
          '<rect x="' + railX + '" y="' + yTop + '" width="2.5" height="' + boxH + '" fill="' + accentColor + '"/>' +
          '<text x="' + (railX + 12) + '" y="' + (yTop + 20) + '" font-family="IBM Plex Mono, monospace" font-size="9" font-weight="600" letter-spacing="0.06em" fill="' + accentColor + '">' + escText(numTag) + '</text>' +
          '<text class="eco-node-title" x="' + (railX + 12) + '" y="' + (yTop + 37) + '" font-family="IBM Plex Sans, sans-serif" font-size="12.5" font-weight="500" fill="#000000">' + escText(title) + '</text>' +
          '<text x="' + (railX + 12) + '" y="' + (yTop + 53) + '" font-family="IBM Plex Mono, monospace" font-size="9" fill="#737373">' + escText(sub) + '</text>' +
        '</g>'
      );
    }

    function renderFlowConnector(yLine) {
      let out = '<line x1="' + gridX + '" y1="' + yLine + '" x2="' + (gridX + gridW) + '" y2="' + yLine + '" stroke="#ECECEC" stroke-width="1" stroke-dasharray="3 3"/>';
      [0.18, 0.5, 0.82].forEach(function (frac) {
        const cx = gridX + gridW * frac;
        out += '<text x="' + cx.toFixed(1) + '" y="' + (yLine + 3.5) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="8.5" fill="#A3A3A3">▲</text>';
      });
      return out;
    }

    function renderBoxNode(x, y, bw, bh, item) {
      const routeAttr = item.routeHash ? (' data-route-hash="' + escAttr(item.routeHash) + '"') : '';
      const note = item.routeHash
        ? (isDe ? 'Klicken für dedizierte Deep-Dive-Analyse' : 'Click to open dedicated deep-dive page')
        : clickProjectNote;
      return (
        '<g class="eco-stack-node tip-trigger" role="button" tabindex="0" data-project-id="' + escAttr(item.projectId) + '"' + routeAttr + ' aria-label="' + escAttr(item.title) + '" data-tip-title="' + escAttr(item.title) + '" data-tip-rows="' + escAttr(JSON.stringify(item.tipRows || [])) + '" data-tip-note="' + escAttr(note) + '">' +
          '<rect class="eco-node-bg" x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + bh.toFixed(1) + '" fill="#FFFFFF" stroke="#E5E7EB" stroke-width="1"/>' +
          '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="2" height="' + bh.toFixed(1) + '" fill="' + item.accent + '"/>' +
          '<text class="eco-node-title" x="' + (x + 10).toFixed(1) + '" y="' + (y + 18).toFixed(1) + '" font-family="IBM Plex Sans, sans-serif" font-size="11.5" font-weight="500" fill="#000000">' + escText(item.title) + '</text>' +
          '<text x="' + (x + 10).toFixed(1) + '" y="' + (y + 33.5).toFixed(1) + '" font-family="IBM Plex Mono, monospace" font-size="9.2" fill="#525252">' + escText(item.sub) + '</text>' +
        '</g>'
      );
    }

    // --- LAYER 4 (Top): DeFi, Bridges & Ecosystem ---
    const l4Y = 38;
    const l4H = 98;
    svg += renderLayerRail(
      l4Y, l4H,
      isDe ? 'EBENE 04 · TOP' : 'LAYER 04 · TOP',
      isDe ? 'DeFi, Bridges & Apps' : 'DeFi, Bridges & Apps',
      isDe ? '9 Protokolle → DeFi-Tab' : '9 protocols → DeFi tab',
      '#0F766E', 'defi'
    );
    const l4Gap = 10;
    const l4R1W = (gridW - l4Gap * 4) / 5;
    layer4Row1.forEach(function (item, idx) {
      svg += renderBoxNode(gridX + idx * (l4R1W + l4Gap), l4Y, l4R1W, 44, item);
    });
    const l4R2W = (gridW - l4Gap * 3) / 4;
    layer4Row2.forEach(function (item, idx) {
      svg += renderBoxNode(gridX + idx * (l4R2W + l4Gap), l4Y + 54, l4R2W, 44, item);
    });

    svg += renderFlowConnector(146);

    // --- LAYER 3: Real-World & Enterprise Deployments ---
    const l3Y = 156;
    const l3H = 98;
    svg += renderLayerRail(
      l3Y, l3H,
      isDe ? 'EBENE 03 · REALWELT' : 'LAYER 03 · ENTERPRISE',
      isDe ? 'Realwirtschaft' : 'Real-World & Enterprise',
      isDe ? '9 Live-Projekte → Real World' : '9 live projects → Real World',
      '#15803D', 'realworld'
    );
    const l3Gap = 10;
    const l3R1W = (gridW - l3Gap * 4) / 5;
    layer3Row1.forEach(function (item, idx) {
      svg += renderBoxNode(gridX + idx * (l3R1W + l3Gap), l3Y, l3R1W, 44, item);
    });
    const l3R2W = (gridW - l3Gap * 3) / 4;
    layer3Row2.forEach(function (item, idx) {
      svg += renderBoxNode(gridX + idx * (l3R2W + l3Gap), l3Y + 54, l3R2W, 44, item);
    });

    svg += renderFlowConnector(264);

    // --- LAYER 2: Shared IOTA Frameworks / Rails ---
    const l2Y = 274;
    const l2H = 66;
    svg += renderLayerRail(
      l2Y, l2H,
      isDe ? 'EBENE 02 · RAILS' : 'LAYER 02 · RAILS',
      isDe ? 'IOTA Frameworks' : 'Shared IOTA Rails',
      isDe ? 'Shared-Rail Zuordnung' : 'Shared-rail attribution',
      '#1E40AF', 'realworld'
    );
    const l2Gap = 10;
    const l2ColW = (gridW - l2Gap * 3) / 4;
    layer2Nodes.forEach(function (item, idx) {
      const nx = gridX + idx * (l2ColW + l2Gap);
      const barInnerW = l2ColW - 20;
      const fillW = Math.max(2, (Math.min(100, item.pct) / 100) * barInnerW);
      svg +=
        '<g class="eco-stack-node tip-trigger" role="button" tabindex="0" data-project-id="' + escAttr(item.projectId) + '" aria-label="' + escAttr(item.title) + '" data-tip-title="' + escAttr(item.title) + '" data-tip-rows="' + escAttr(JSON.stringify(item.tipRows)) + '" data-tip-note="' + escAttr(clickProjectNote) + '">' +
          '<rect class="eco-node-bg" x="' + nx.toFixed(1) + '" y="' + l2Y + '" width="' + l2ColW.toFixed(1) + '" height="' + l2H + '" fill="#FFFFFF" stroke="#E5E7EB" stroke-width="1"/>' +
          '<rect x="' + nx.toFixed(1) + '" y="' + l2Y + '" width="2" height="' + l2H + '" fill="#1E40AF"/>' +
          '<text class="eco-node-title" x="' + (nx + 10).toFixed(1) + '" y="' + (l2Y + 20) + '" font-family="IBM Plex Sans, sans-serif" font-size="11.5" font-weight="500" fill="#000000">' + escText(item.title) + '</text>' +
          '<text x="' + (nx + 10).toFixed(1) + '" y="' + (l2Y + 37) + '" font-family="IBM Plex Mono, monospace" font-size="10" font-weight="600" fill="#1E40AF">' + escText(item.pctStr) + ' <tspan font-weight="400" font-size="8.5" fill="#737373">' + escText((isDe ? 'ZUGEORDNET · ' : 'ATTRIBUTED · ') + item.win) + '</tspan></text>' +
          '<rect x="' + (nx + 10).toFixed(1) + '" y="' + (l2Y + 47) + '" width="' + barInnerW.toFixed(1) + '" height="4" fill="#EFEFEF"/>' +
          '<rect x="' + (nx + 10).toFixed(1) + '" y="' + (l2Y + 47) + '" width="' + fillW.toFixed(1) + '" height="4" fill="#1E40AF"/>' +
        '</g>';
    });

    svg += renderFlowConnector(350);

    // --- LAYER 1 (Bottom): IOTA L1 Move Core & Validators ---
    const l1Y = 360;
    const l1H = 74;
    svg += renderLayerRail(
      l1Y, l1H,
      isDe ? 'EBENE 01 · BASIS' : 'LAYER 01 · CORE',
      isDe ? 'IOTA L1 Move Core' : 'IOTA L1 Move Core',
      isDe ? ('Epoche ' + liveEpochId + ' → Monetary') : ('Epoch ' + liveEpochId + ' → Monetary'),
      '#000000', 'monetary'
    );

    const l1Cells = [
      { k: isDe ? 'AKTIVE VALIDATOREN' : 'ACTIVE VALIDATORS', v: fmtInt(valCount), s: isDe ? 'Epoche ' + liveEpochId + ' aktiv' : 'Epoch ' + liveEpochId + ' active', c: '#000000' },
      { k: isDe ? 'NAKAMOTO (VP)' : 'NAKAMOTO (VP)', v: String(nakVp), s: (isDe ? 'Stake-Basis: ' : 'Stake basis: ') + nakStake, c: '#1E40AF' },
      { k: isDe ? 'GESTAKTER ANTEIL' : 'SUPPLY STAKED', v: stakedPct.toFixed(1) + '%', s: fmtCompactAxis(sup.total_staked_iota || 0) + ' IOTA', c: '#15803D' },
      { k: isDe ? 'Ø TPS (30T)' : 'AVG TPS (30D)', v: avgTps.toFixed(1), s: (isDe ? 'Peak: ' : 'Peak: ') + peakTps.toFixed(1) + ' TPS', c: '#000000' },
      { k: isDe ? 'PTB ERFOLGSRATE' : 'PTB SUCCESS RATE', v: ptbSuccPct.toFixed(2) + '%', s: isDe ? '30T vollst. UTC-Tage' : '30D complete UTC days', c: '#0F766E' }
    ];
    const l1TipRows = [
      [isDe ? 'Aktive Validatoren' : 'Active Validators', fmtInt(valCount) + ' (Epoch ' + liveEpochId + ')', '#000000'],
      ['Nakamoto (Voting Power / Stake)', nakVp + ' VP / ' + nakStake + ' Stake', '#1E40AF'],
      [isDe ? 'Gestakter Bestand' : 'Total Staked', fmtIotaExact(sup.total_staked_iota || 0, 0) + ' (' + stakedPct.toFixed(2) + '%)', '#15803D'],
      [isDe ? 'Durchschn. / Peak TPS (30T)' : 'Avg / Peak TPS (30D)', avgTps.toFixed(2) + ' / ' + peakTps.toFixed(2) + ' TPS', '#4A4A4A'],
      [isDe ? 'PTB Erfolgsrate (30T)' : 'PTB Success Rate (30D)', ptbSuccPct.toFixed(2) + '%', '#0F766E']
    ];

    const cellW = gridW / l1Cells.length;
    let l1Inner =
      '<g class="eco-stack-node tip-trigger" role="button" tabindex="0" data-nav-target="monetary" aria-label="' + escAttr(isDe ? 'IOTA L1 Move Core und Validatoren' : 'IOTA L1 Move Core and Validators') + '" data-tip-title="' + escAttr('IOTA L1 Move Core · Epoch ' + liveEpochId) + '" data-tip-rows="' + escAttr(JSON.stringify(l1TipRows)) + '" data-tip-note="' + escAttr(isDe ? 'Klicken für Monetary & Staking Deep-Dive' : 'Click to open Monetary & Staking tab') + '">' +
        '<rect class="eco-node-bg" x="' + gridX + '" y="' + l1Y + '" width="' + gridW + '" height="' + l1H + '" fill="#FAFAFA" stroke="#000000" stroke-width="1"/>';
    l1Cells.forEach(function (cell, idx) {
      const cx = gridX + idx * cellW;
      if (idx > 0) {
        l1Inner += '<line x1="' + cx.toFixed(1) + '" y1="' + (l1Y + 10) + '" x2="' + cx.toFixed(1) + '" y2="' + (l1Y + l1H - 10) + '" stroke="#E5E7EB" stroke-width="1"/>';
      }
      l1Inner += '<text x="' + (cx + 14).toFixed(1) + '" y="' + (l1Y + 21) + '" font-family="IBM Plex Mono, monospace" font-size="8.5" letter-spacing="0.04em" fill="#737373">' + escText(cell.k) + '</text>';
      l1Inner += '<text class="eco-node-title" x="' + (cx + 14).toFixed(1) + '" y="' + (l1Y + 45) + '" font-family="IBM Plex Mono, monospace" font-size="18" font-weight="600" fill="' + cell.c + '">' + escText(cell.v) + '</text>';
      l1Inner += '<text x="' + (cx + 14).toFixed(1) + '" y="' + (l1Y + 61) + '" font-family="IBM Plex Mono, monospace" font-size="9" fill="#525252">' + escText(cell.s) + '</text>';
    });
    l1Inner += '</g>';
    svg += l1Inner;

    // Footer instruction cue
    svg += '<text x="' + railX + '" y="458" font-family="Courier Prime, monospace" font-size="10" fill="#737373">' + escText(isDe ? 'Klicken Sie auf ein Modul für das vollständige On-Chain-Dossier · Alle Beträge strikt in IOTA.' : 'Click any module to open its verified on-chain dossier or section · All native amounts strictly in IOTA.') + '</text>';

    const svgHtml =
      '<svg class="chart-svg eco-stack-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + escAttr(isDe ? 'Interaktiver 4-Ebenen IOTA Ökosystem-Stack' : 'Interactive 4-Layer IOTA Ecosystem Stack') + '">' +
        svg +
      '</svg>';

    if (container) container.innerHTML = svgHtml;
    return svgHtml;
  }

  /* ------------------------------------------------------------------------
     8B. Network Adoption Momentum Chart (Tab 1 Overview Network Pulse)
         Modes:
           'wallets' -> 30D complete-UTC-day DAU (dau_non_hft vs dau_excl_turingcerts)
           'deploys' -> 20-month stacked Move package publishes (non_salus vs salus_batch)
           'gasless' -> 30D complete-UTC-day Gas-Sponsored PTB % (non-truncated 0..100%)
         Supports BOTH (containerEl, snapshot, opts) and (snapshot, opts).
     ------------------------------------------------------------------------ */
  function renderAdoptionMomentumChart(arg1, arg2, arg3) {
    let container = null;
    let source = null;
    let opts = {};
    if (isDomContainer(arg1)) {
      container = arg1;
      source = arg2;
      opts = arg3 || {};
    } else if (arg1 === null && arg2 && typeof arg2 === 'object') {
      source = arg2;
      opts = arg3 || {};
    } else {
      source = arg1;
      opts = arg2 || {};
    }

    const lang = (opts && opts.lang) || 'en';
    const isDe = lang === 'de';
    const mode = (opts && opts.mode) || 'wallets';
    const vp = getChartViewport(opts, {
      deskW: 1080, deskH: 272, deskPadL: 62, deskPadR: 26, deskPadT: 30, deskPadB: 34,
      mobH: 240, mobPadT: 36, mobHeader: true, dualY: mode === 'tx_economics'
    });
    const w = vp.w;
    const h = vp.h;
    const padL = vp.padL;
    const padR = vp.padR;
    const padT = vp.padT;
    const padB = vp.padB;
    const plotW = vp.plotW;
    const plotH = vp.plotH;
    const baseY = padT + plotH;

    const snap = source || {};
    const na = snap.network_adoption || snap;
    const gs30 = (snap.gas_sponsorship && snap.gas_sponsorship.summary_30d) || {};
    const partialDay = (na && na.partial_today_excluded_utc) ||
      (snap.sentio_historical && snap.sentio_historical.partial_today_utc && snap.sentio_historical.partial_today_utc.date_utc) || '';

    function wrapAndReturn(inner, aria) {
      const svgHtml = '<svg class="chart-svg adoption-momentum-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + escAttr(aria) + '">' + inner + '</svg>';
      if (container) container.innerHTML = svgHtml;
      return svgHtml;
    }

    /* ----- MODE 1: WALLETS (Wave-5/8 Sustainable DAU / WAU Stacked + 7D MA) -----
         opts.scope:      'organic' (default) | 'all_non_hft'
         opts.cadence:    'daily'   (default) | 'weekly'
         opts.windowDays: 30 | 90 | 180 (or opts.window: '30d'|'90d'|'180d'|'26w')
       ------------------------------------------------------------------------ */
    if (mode === 'wallets') {
      const as = na.active_senders || {};
      const scope = (opts && opts.scope === 'all_non_hft') ? 'all_non_hft' : 'organic';
      const cadence = (opts && opts.cadence === 'weekly') ? 'weekly' : 'daily';
      const rawWin = (opts && opts.window != null) ? String(opts.window).toLowerCase() : '';
      const winDays = opts && opts.windowDays != null
        ? Number(opts.windowDays)
        : rawWin === '180d' || rawWin === '26w' ? 180
        : rawWin === '90d' || rawWin === '13w' ? 90
        : rawWin === 'all' ? 9999
        : 30;
      const peakEv = as.organic_peak_event || null;

      /* -- WEEKLY CADENCE (13W | 26W WAU STACKED BARS) -- */
      if (cadence === 'weekly') {
        const want26w = winDays >= 150 || rawWin === '26w' || rawWin === '180d' || rawWin === 'all' || Number((opts && opts.weeks) || 0) >= 20;
        const wRows = (want26w && Array.isArray(as.weekly_26w) && as.weekly_26w.length)
          ? as.weekly_26w
          : (Array.isArray(as.weekly_13w) && as.weekly_13w.length)
            ? as.weekly_13w
            : (Array.isArray(as.weekly_30d) ? as.weekly_30d : []);
        if (!wRows.length) return wrapAndReturn('', 'Weekly Active Wallets Chart');

        const n = wRows.length;
        const maxVal = Math.max.apply(null, wRows.map(function (r) {
          const ret = Number(r.wau_organic_returning || 0);
          const nw = Number(r.wau_organic_new || 0);
          const tc = Number(r.wau_turingcerts || 0);
          return scope === 'all_non_hft' ? Math.max(Number(r.wau_non_hft || 0), ret + nw + tc) : Math.max(Number(r.wau_organic || 0), ret + nw);
        }).concat([100]));
        const steps = vp.ySteps;
        const yMax = niceCeilingSteps(Math.max(maxVal * 1.14, 100), steps);

        function xPosW(i) { return n === 1 ? padL + plotW / 2 : padL + ((i + 0.5) / n) * plotW; }
        function yPosW(v) { return padT + (1 - Math.max(0, Number(v || 0)) / yMax) * plotH; }

        let gridSvg = '';
        for (let t = 0; t <= steps; t++) {
          const v = (yMax / steps) * t;
          const y = yPosW(v);
          gridSvg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + y.toFixed(1) + '" stroke="' + (t === 0 ? '#000000' : (vp.mobile ? '#E2E2E2' : '#ECECEC')) + '" stroke-width="1"/>';
          if (vp.insetY) {
            gridSvg += svgInsetYLabel(padL + 2, y, fmtCompactAxis(v), { anchor: 'start', fill: t === 0 ? '#000000' : '#52525B', fs: vp.fsAxis });
          } else {
            gridSvg += '<text x="' + (padL - 10) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="11" fill="' + (t === 0 ? '#000000' : '#737373') + '">' + fmtCompactAxis(v) + '</text>';
          }
        }
        if (vp.mobile) {
          gridSvg += svgMobHeader(vp, (isDe ? 'AKTIVE WALLETS (WAU · ' : 'ACTIVE WALLETS (WAU · ') + n + 'W)', scope === 'all_non_hft' ? (isDe ? 'INKL. TC' : 'INCL. TC') : (isDe ? 'ORGANISCH' : 'ORGANIC'), { leftFill: '#1E40AF', rightFill: '#15803D' });
        } else {
          const wauLegSpans =
            '<tspan fill="#1E40AF">' + escText(isDe ? '■ WIEDERKEHREND' : '■ RETURNING') + '</tspan>' +
            '<tspan fill="#A3A3A3"> · </tspan>' +
            '<tspan fill="#15803D">' + escText(isDe ? '■ NEU ORGANISCH' : '■ NEW ORGANIC') + '</tspan>' +
            (scope === 'all_non_hft'
              ? '<tspan fill="#A3A3A3"> · </tspan><tspan fill="#0F766E">■ TURINGCERTS</tspan>'
              : '') +
            '<tspan fill="#737373" font-weight="400"> · WAU (' + n + 'W)</tspan>';
          gridSvg += '<text x="' + padL + '" y="16" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600">' + wauLegSpans + '</text>';
          gridSvg += '<text x="' + (w - padR) + '" y="16" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#737373">' + escText(isDe ? 'GESTRICHELT = TEILWOCHE (<7T)' : 'DASHED OUTLINE = PARTIAL EDGE WEEK (<7D)') + '</text>';
        }

        const slotW = plotW / n;
        const barW = vp.mobile ? Math.max(4, Math.min(22, slotW * 0.68)) : Math.max(8, Math.min(44, slotW * 0.64));
        let barsSvg = '';
        wRows.forEach(function (r, i) {
          const cx = xPosW(i);
          const isPartial = r.is_complete_week === false || (r.days != null && Number(r.days) < 7);
          const op = isPartial ? '0.42' : '0.86';
          const ret = Math.max(0, Number(r.wau_organic_returning || 0));
          const nw = Math.max(0, Number(r.wau_organic_new || 0));
          const tc = scope === 'all_non_hft' ? Math.max(0, Number(r.wau_turingcerts || 0)) : 0;

          let acc = 0;
          [
            { v: ret, c: '#1E40AF' },
            { v: nw, c: '#15803D' },
            { v: tc, c: '#0F766E' }
          ].forEach(function (seg) {
            if (seg.v <= 0) return;
            const yB = yPosW(acc);
            const yT = yPosW(acc + seg.v);
            const shPx = Math.max(1, yB - yT);
            barsSvg += '<rect x="' + (cx - barW / 2).toFixed(1) + '" y="' + (yB - shPx).toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + shPx.toFixed(1) + '" fill="' + seg.c + '" fill-opacity="' + op + '"/>';
            acc += seg.v;
          });
          if (isPartial && acc > 0) {
            const yTop = yPosW(acc);
            barsSvg += '<rect x="' + (cx - barW / 2).toFixed(1) + '" y="' + yTop.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + Math.max(2, baseY - yTop).toFixed(1) + '" fill="none" stroke="#525252" stroke-width="1.1" stroke-dasharray="3 2"/>';
          }
        });

        const xIdx = vp.mobile ? pickMobileXTicks(n, xPosW, vp, 74) : pickLabelIndices(n, 7);
        let xSvg = '';
        let lastTickX = -999;
        xIdx.forEach(function (i) {
          const cx = xPosW(i);
          if (!vp.mobile && cx - lastTickX < 72) return;
          lastTickX = cx;
          const wk = wRows[i].week_utc || wRows[i].week || '';
          xSvg += '<line x1="' + cx.toFixed(1) + '" y1="' + baseY + '" x2="' + cx.toFixed(1) + '" y2="' + (baseY + 4) + '" stroke="#000000" stroke-width="1"/>';
          if (vp.mobile) {
            xSvg += svgEdgeSafeXTick(cx, h - 8, fmtDateAxis(wk, false), vp, { fill: '#737373' });
          } else {
            xSvg += '<text x="' + cx.toFixed(1) + '" y="' + (h - 10) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="11" fill="#737373">' + fmtDateAxis(wk, false) + '</text>';
          }
        });

        let hitsSvg = '';
        wRows.forEach(function (r, i) {
          const cx = xPosW(i);
          const rx = Math.max(padL, cx - slotW / 2);
          const rw = Math.min(w - padR, cx + slotW / 2) - rx;
          const wk = r.week_utc || r.week || '';
          const isPartial = r.is_complete_week === false || (r.days != null && Number(r.days) < 7);
          const ret = Number(r.wau_organic_returning || 0);
          const nw = Number(r.wau_organic_new || 0);
          const orgTot = Number(r.wau_organic || (ret + nw));
          const retPct = r.returning_share_pct != null ? Number(r.returning_share_pct) : (orgTot > 0 ? (ret / orgTot) * 100 : 0);
          const tc = Number(r.wau_turingcerts || 0);
          const topY = yPosW(scope === 'all_non_hft' ? (ret + nw + tc) : orgTot);
          const tipTitle = (isDe ? 'Woche ab ' : 'Week of ') + wk + (isPartial ? (isDe ? ' · TEILWOCHE (' + (r.days || '?') + 'T)' : ' · PARTIAL WEEK (' + (r.days || '?') + 'd)') : ' · 7D UTC');
          const tipRows = [
            [isDe ? 'Wiederkehrende Wallets' : 'Returning Organic WAU', fmtInt(ret) + ' (' + retPct.toFixed(1) + '%)', '#1E40AF'],
            [isDe ? 'Neue Organische Wallets' : 'New Organic WAU', fmtInt(nw), '#15803D'],
            [isDe ? 'Organisch Gesamt (WAU)' : 'Organic WAU Total', fmtInt(orgTot), '#000000'],
            [isDe ? 'TuringCerts Gaslos (WAU)' : 'TuringCerts Gasless WAU', fmtInt(tc), '#0F766E']
          ];
          hitsSvg +=
            '<g class="chart-hit tip-trigger" data-cx="' + cx.toFixed(1) + '" data-tip-title="' + escAttr(tipTitle) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '">' +
              '<rect x="' + rx.toFixed(2) + '" y="' + padT + '" width="' + Math.max(2, rw).toFixed(2) + '" height="' + plotH + '" fill="transparent"/>' +
              '<line class="chart-cursor-line" x1="' + padL + '" y1="' + topY.toFixed(1) + '" x2="' + cx.toFixed(1) + '" y2="' + topY.toFixed(1) + '" stroke="#D4D4D4" stroke-width="1" stroke-dasharray="2 2"/>' +
              '<line class="chart-cursor-line" x1="' + cx.toFixed(1) + '" y1="' + padT + '" x2="' + cx.toFixed(1) + '" y2="' + baseY + '" stroke="#000000" stroke-width="1" stroke-dasharray="2 2"/>' +
              '<rect class="chart-cursor-line" x="' + (cx - 3.2).toFixed(1) + '" y="' + (topY - 3.2).toFixed(1) + '" width="6.4" height="6.4" fill="#000000" stroke="#FFFFFF" stroke-width="1"/>' +
            '</g>';
        });

        return wrapAndReturn(gridSvg + barsSvg + xSvg + hitsSvg, isDe ? 'Wöchentliche aktive Wallets (WAU)' : 'Weekly Active Wallets (WAU)');
      }

      /* -- DAILY CADENCE (30D | 90D | 180D STACKED BARS + 7D MOVING AVG) -- */
      const sourceDaily = (Array.isArray(as.daily_180d) && as.daily_180d.length)
        ? as.daily_180d
        : (Array.isArray(as.daily_90d) && as.daily_90d.length)
          ? as.daily_90d
          : (Array.isArray(as.daily_30d) ? as.daily_30d : []);
      let rawRows = sourceDaily.filter(function (r) {
        return r && r.d && (!partialDay || r.d !== partialDay);
      });
      if (winDays > 0 && rawRows.length > winDays) {
        rawRows = rawRows.slice(-winDays);
      }
      if (!rawRows.length) return wrapAndReturn('', 'Active Wallets Chart');

      const n = rawRows.length;
      const rows = rawRows.map(function (r) {
        const orgTot = r.dau_organic_total != null ? Number(r.dau_organic_total) : Number(r.dau_excl_turingcerts || 0);
        const nw = r.dau_organic_new != null ? Number(r.dau_organic_new) : Math.min(orgTot, Number(r.new_excl_turingcerts || 0));
        const ret = r.dau_organic_returning != null ? Number(r.dau_organic_returning) : Math.max(0, orgTot - nw);
        const tc = r.dau_turingcerts != null ? Number(r.dau_turingcerts) : Math.max(0, Number(r.dau_non_hft || 0) - orgTot);
        const ma7 = scope === 'all_non_hft'
          ? Number(r.ma7_non_hft != null ? r.ma7_non_hft : (ret + nw + tc))
          : Number(r.ma7_organic != null ? r.ma7_organic : orgTot);
        return {
          d: r.d,
          ret: Math.max(0, ret),
          nw: Math.max(0, nw),
          orgTot: Math.max(0, orgTot),
          tc: Math.max(0, tc),
          stackTot: scope === 'all_non_hft' ? (Math.max(0, ret) + Math.max(0, nw) + Math.max(0, tc)) : (Math.max(0, ret) + Math.max(0, nw)),
          ma7: Math.max(0, ma7)
        };
      });

      const maxVal = Math.max.apply(null, rows.map(function (r) {
        return Math.max(r.stackTot, r.ma7);
      }).concat([100]));
      const steps = vp.ySteps;
      const yMax = niceCeilingSteps(Math.max(maxVal * 1.14, 100), steps);

      function xPos(i) { return n === 1 ? padL + plotW / 2 : padL + ((i + 0.5) / n) * plotW; }
      function yPos(v) { return padT + (1 - Math.max(0, Number(v || 0)) / yMax) * plotH; }

      let gridSvg = '';
      for (let t = 0; t <= steps; t++) {
        const v = (yMax / steps) * t;
        const y = yPos(v);
        gridSvg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + y.toFixed(1) + '" stroke="' + (t === 0 ? '#000000' : (vp.mobile ? '#E2E2E2' : '#EFEFEF')) + '" stroke-width="1"/>';
        if (vp.insetY) {
          gridSvg += svgInsetYLabel(padL + 2, y, fmtCompactAxis(v), { anchor: 'start', fill: t === 0 ? '#000000' : '#52525B', fs: vp.fsAxis });
        } else {
          gridSvg += '<text x="' + (padL - 10) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="11" fill="' + (t === 0 ? '#000000' : '#737373') + '">' + fmtCompactAxis(v) + '</text>';
        }
      }

      if (vp.mobile) {
        gridSvg += svgMobHeader(
          vp,
          isDe ? '■ DAU (WIED. + NEU)' : '■ DAU (RET. + NEW)',
          (isDe ? '━ 7T-Ø ' : '━ 7D MA ') + Math.round(rows[n - 1].ma7),
          { leftFill: '#1E40AF', rightFill: '#000000' }
        );
      } else {
        const dauLegSpans =
          '<tspan fill="#1E40AF">' + escText(isDe ? '■ WIEDERKEHREND' : '■ RETURNING') + '</tspan>' +
          '<tspan fill="#A3A3A3"> · </tspan>' +
          '<tspan fill="#15803D">' + escText(isDe ? '■ NEU ORGANISCH' : '■ NEW ORGANIC') + '</tspan>' +
          (scope === 'all_non_hft'
            ? '<tspan fill="#A3A3A3"> · </tspan><tspan fill="#0F766E">■ TURINGCERTS</tspan>'
            : '');
        gridSvg += '<text x="' + padL + '" y="16" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600">' + dauLegSpans + '</text>';
        gridSvg += '<text x="' + (w - padR) + '" y="16" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="#000000">' + escText(isDe ? '━ 7T GLEITENDER Ø' : '━ 7D MOVING AVG') + '</text>';
      }

      const slotW = plotW / n;
      const barW = vp.mobile
        ? Math.max(1.5, Math.min(18, slotW * 0.68))
        : (n <= 35 ? Math.max(8, slotW * 0.62) : n <= 95 ? Math.max(3.5, slotW * 0.68) : Math.max(2.2, slotW * 0.72));
      let barsSvg = '';
      const maPts = [];
      let peakIdx = -1;

      rows.forEach(function (r, i) {
        const cx = xPos(i);
        if (peakEv && r.d === peakEv.d) peakIdx = i;
        let acc = 0;
        [
          { v: r.ret, c: '#1E40AF' },
          { v: r.nw, c: '#15803D' },
          { v: scope === 'all_non_hft' ? r.tc : 0, c: '#0F766E' }
        ].forEach(function (seg) {
          if (seg.v <= 0) return;
          const yB = yPos(acc);
          const yT = yPos(acc + seg.v);
          const shPx = Math.max(1, yB - yT);
          barsSvg += '<rect x="' + (cx - barW / 2).toFixed(2) + '" y="' + (yB - shPx).toFixed(1) + '" width="' + barW.toFixed(2) + '" height="' + shPx.toFixed(1) + '" fill="' + seg.c + '" fill-opacity="0.82"/>';
          acc += seg.v;
        });
        maPts.push([cx, yPos(r.ma7)]);
      });

      const maPoly = maPts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
      const lastMa = maPts[n - 1];
      let seriesSvg =
        '<polyline points="' + maPoly + '" fill="none" stroke="#FFFFFF" stroke-width="3.6" stroke-opacity="0.85"/>' +
        '<polyline points="' + maPoly + '" fill="none" stroke="#000000" stroke-width="' + swBoost(2.1, vp) + '"/>' +
        '<rect x="' + (lastMa[0] - 2.8).toFixed(1) + '" y="' + (lastMa[1] - 2.8).toFixed(1) + '" width="5.6" height="5.6" fill="#000000"/>';

      // Annotate organic_peak_event cleanly (desktop only — avoid overlap on mobile)
      if (!vp.mobile && peakIdx >= 0 && peakEv) {
        const px = xPos(peakIdx);
        const py = yPos(rows[peakIdx].stackTot);
        const shareTxt = Number(peakEv.share_of_day_pct || 0).toFixed(1) + '%';
        const dShort = fmtDateAxis(peakEv.d, false).toUpperCase();
        const peakLbl = isDe
          ? (dShort + ' · TIMELOCK-UNLOCKS ' + shareTxt)
          : (dShort + ' · TIMELOCK UNLOCKS ' + shareTxt);
        const placeLeft = px > (w - padR - 235);
        const lx = placeLeft ? (px - barW / 2 - 6) : (px + barW / 2 + 6);
        const ly = Math.max(padT + 12, Math.min(padT + 26, py + 10));
        seriesSvg += '<text x="' + lx.toFixed(1) + '" y="' + ly.toFixed(1) + '" text-anchor="' + (placeLeft ? 'end' : 'start') + '" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="#B45309">' + escText(placeLeft ? (peakLbl + ' ▸') : ('◀ ' + peakLbl)) + '</text>';
      }

      const xIdx = vp.mobile ? pickMobileXTicks(n, xPos, vp, 74) : pickLabelIndices(n, 7);
      let xSvg = '';
      let lastTickX = -999;
      xIdx.forEach(function (i) {
        const cx = xPos(i);
        if (!vp.mobile && cx - lastTickX < 72) return;
        lastTickX = cx;
        xSvg += '<line x1="' + cx.toFixed(1) + '" y1="' + baseY + '" x2="' + cx.toFixed(1) + '" y2="' + (baseY + 4) + '" stroke="#000000" stroke-width="1"/>';
        if (vp.mobile) {
          xSvg += svgEdgeSafeXTick(cx, h - 8, fmtDateAxis(rows[i].d, false), vp, { fill: '#737373' });
        } else {
          xSvg += '<text x="' + cx.toFixed(1) + '" y="' + (h - 10) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="11" fill="#737373">' + fmtDateAxis(rows[i].d, false) + '</text>';
        }
      });

      let hitsSvg = '';
      rows.forEach(function (r, i) {
        const cx = xPos(i);
        const rx = Math.max(padL, cx - slotW / 2);
        const rw = Math.min(w - padR, cx + slotW / 2) - rx;
        const retPct = r.orgTot > 0 ? (r.ret / r.orgTot) * 100 : 0;
        const tipRows = [
          [isDe ? 'Wiederkehrend (Organisch)' : 'Returning Organic', fmtInt(r.ret) + ' (' + retPct.toFixed(1) + '%)', '#1E40AF'],
          [isDe ? 'Neu (Organisch)' : 'New Organic', fmtInt(r.nw), '#15803D'],
          [isDe ? 'Organisch Gesamt' : 'Organic DAU Total', fmtInt(r.orgTot), '#000000'],
          [isDe ? '7T Gleitender Durchschnitt' : '7D Moving Average', r.ma7.toFixed(1), '#000000'],
          ['---', '', ''],
          [isDe ? 'TuringCerts Gaslos (separat)' : 'TuringCerts Gasless (separate)', fmtInt(r.tc), '#0F766E']
        ];
        const tipNote = (peakEv && r.d === peakEv.d)
          ? (isDe ? ('Peak-Treiber: ' + (peakEv.top_driver_name || 'Timelock Unlocks') + ' (' + Number(peakEv.share_of_day_pct || 0).toFixed(1) + '%)') : ('Peak driver: ' + (peakEv.top_driver_name || 'Timelock Unlocks') + ' (' + Number(peakEv.share_of_day_pct || 0).toFixed(1) + '%)'))
          : '';
        hitsSvg +=
          '<g class="chart-hit tip-trigger" data-cx="' + cx.toFixed(1) + '" data-tip-title="' + escAttr(formatDateWithWeekday(r.d, lang)) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '"' + (tipNote ? ' data-tip-note="' + escAttr(tipNote) + '"' : '') + '>' +
            '<rect x="' + rx.toFixed(2) + '" y="' + padT + '" width="' + Math.max(1.8, rw).toFixed(2) + '" height="' + plotH + '" fill="transparent"/>' +
            '<line class="chart-cursor-line" x1="' + padL + '" y1="' + maPts[i][1].toFixed(1) + '" x2="' + cx.toFixed(1) + '" y2="' + maPts[i][1].toFixed(1) + '" stroke="#D4D4D4" stroke-width="1" stroke-dasharray="2 2"/>' +
            '<line class="chart-cursor-line" x1="' + cx.toFixed(1) + '" y1="' + padT + '" x2="' + cx.toFixed(1) + '" y2="' + baseY + '" stroke="#000000" stroke-width="1" stroke-dasharray="2 2"/>' +
            '<rect class="chart-cursor-line" x="' + (maPts[i][0] - 3.2).toFixed(1) + '" y="' + (maPts[i][1] - 3.2).toFixed(1) + '" width="6.4" height="6.4" fill="#000000" stroke="#FFFFFF" stroke-width="1"/>' +
          '</g>';
      });

      return wrapAndReturn(gridSvg + barsSvg + seriesSvg + xSvg + hitsSvg, isDe ? 'Tägliche nachhaltige aktive Wallets' : 'Sustainable Daily Active Wallets');
    }

    /* ----- MODE 2: DEPLOYS (20-Month Stacked Move Package Deployments) ----- */
    if (mode === 'deploys') {
      const mRows = (na.move_deployments && na.move_deployments.monthly) || [];
      if (!mRows.length) return wrapAndReturn('', 'Move Package Deployments');

      const n = mRows.length;
      let peakIdx = 0;
      let peakVal = 0;
      mRows.forEach(function (r, i) {
        const tot = Number(r.packages_published || 0);
        if (tot > peakVal) { peakVal = tot; peakIdx = i; }
      });
      const steps = vp.ySteps;
      const yMax = niceCeilingSteps(Math.max(peakVal * 1.15, 20), steps);

      function xPos(i) { return n === 1 ? padL + plotW / 2 : padL + ((i + 0.5) / n) * plotW; }
      function yPos(v) { return padT + (1 - Math.max(0, Number(v || 0)) / yMax) * plotH; }

      let gridSvg = '';
      for (let t = 0; t <= steps; t++) {
        const v = (yMax / steps) * t;
        const y = yPos(v);
        gridSvg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + y.toFixed(1) + '" stroke="' + (t === 0 ? '#000000' : (vp.mobile ? '#E2E2E2' : '#EFEFEF')) + '" stroke-width="1"/>';
        if (vp.insetY) {
          gridSvg += svgInsetYLabel(padL + 2, y, fmtInt(v), { anchor: 'start', fill: t === 0 ? '#000000' : '#52525B', fs: vp.fsAxis });
        } else {
          gridSvg += '<text x="' + (padL - 10) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="11" fill="#737373">' + fmtInt(v) + '</text>';
        }
      }
      if (vp.mobile) {
        gridSvg += svgMobHeader(vp, isDe ? '■ MOVE-PAKETE' : '■ MOVE PACKAGES', 'PEAK ' + fmtInt(peakVal), { leftFill: '#1E40AF', rightFill: '#B45309' });
      } else {
        gridSvg += '<text x="' + padL + '" y="16" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="#1E40AF">' + escText(isDe ? '■ MOVE-PAKETE (OHNE SALUS-BATCHES)' : '■ MOVE PACKAGES (NON-SALUS)') + '</text>';
        gridSvg += '<text x="' + (w - padR) + '" y="16" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="#B45309">' + escText(isDe ? '■ SALUS BATCH-PAKETE' : '■ SALUS BATCH PUBLISHES') + '</text>';
      }

      const slotW = plotW / n;
      const barW = vp.mobile ? Math.max(5, Math.min(20, slotW * 0.66)) : Math.max(12, Math.min(34, slotW * 0.62));
      let barsSvg = '';
      mRows.forEach(function (r, i) {
        const cx = xPos(i);
        const nonSalus = Number(r.non_salus_publishes || 0);
        const salus = Number(r.salus_batch_publishes || 0);
        const tot = nonSalus + salus;
        const yNon = yPos(nonSalus);
        const yTot = yPos(tot);
        if (nonSalus > 0) {
          barsSvg += '<rect x="' + (cx - barW / 2).toFixed(1) + '" y="' + yNon.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + Math.max(1.2, baseY - yNon).toFixed(1) + '" fill="#1E40AF" fill-opacity="0.78"/>';
        }
        if (salus > 0) {
          barsSvg += '<rect x="' + (cx - barW / 2).toFixed(1) + '" y="' + yTot.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + Math.max(1.2, yNon - yTot).toFixed(1) + '" fill="#B45309" fill-opacity="0.88"/>';
        }
      });

      if (!vp.mobile) {
        const peakX = xPos(peakIdx);
        const peakY = yPos(peakVal);
        const peakAnchor = peakX > w - 180 ? 'end' : peakX < padL + 120 ? 'start' : 'middle';
        barsSvg += '<text x="' + peakX.toFixed(1) + '" y="' + Math.max(padT + 10, peakY - 6).toFixed(1) + '" text-anchor="' + peakAnchor + '" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="#000000">PEAK ' + fmtInt(peakVal) + ' (' + escText(mRows[peakIdx].month_utc) + ')</text>';
      }

      const xIdx = vp.mobile ? pickMobileXTicks(n, xPos, vp, 76) : pickLabelIndices(n, 7);
      let xSvg = '';
      xIdx.forEach(function (i) {
        const x = xPos(i);
        xSvg += '<line x1="' + x.toFixed(1) + '" y1="' + baseY + '" x2="' + x.toFixed(1) + '" y2="' + (baseY + 4) + '" stroke="#000000" stroke-width="1"/>';
        if (vp.mobile) {
          xSvg += svgEdgeSafeXTick(x, h - 8, fmtYmLabel(mRows[i].month_utc, lang), vp, { fill: '#737373' });
        } else {
          xSvg += '<text x="' + x.toFixed(1) + '" y="' + (h - 10) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="11" fill="#737373">' + escText(fmtYmLabel(mRows[i].month_utc, lang)) + '</text>';
        }
      });

      let hitsSvg = '';
      mRows.forEach(function (r, i) {
        const cx = xPos(i);
        const rx = Math.max(padL, cx - slotW / 2);
        const rw = Math.min(w - padR, cx + slotW / 2) - rx;
        const totY = yPos(Number(r.packages_published || 0));
        const tipRows = [
          [isDe ? 'Veröffentlichte Pakete' : 'Packages Published', fmtInt(r.packages_published), '#000000'],
          [isDe ? 'Standard-Move-Pakete' : 'Non-Salus Packages', fmtInt(r.non_salus_publishes), '#1E40AF'],
          [isDe ? 'Salus Batch-Pakete' : 'Salus Batch Publishes', fmtInt(r.salus_batch_publishes), '#B45309'],
          [isDe ? 'Einzigartige Deployer' : 'Unique Deployers', fmtInt(r.unique_deployers), '#15803D'],
          [isDe ? 'Erfolgsrate' : 'Publish Success Rate', Number(r.success_rate_pct || 0).toFixed(1) + '%', '#0F766E']
        ];
        hitsSvg +=
          '<g class="chart-hit tip-trigger" data-cx="' + cx.toFixed(1) + '" data-tip-title="' + escAttr(r.month_utc + ' · ' + (isDe ? 'MOVE-PAKET-DEPLOYS' : 'MOVE PACKAGE DEPLOYS')) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '">' +
            '<rect x="' + rx.toFixed(2) + '" y="' + padT + '" width="' + Math.max(2, rw).toFixed(2) + '" height="' + plotH + '" fill="transparent"/>' +
            '<line class="chart-cursor-line" x1="' + cx.toFixed(1) + '" y1="' + padT + '" x2="' + cx.toFixed(1) + '" y2="' + baseY + '" stroke="#000000" stroke-width="1" stroke-dasharray="2 2"/>' +
            '<rect class="chart-cursor-line" x="' + (cx - 3.2).toFixed(1) + '" y="' + (totY - 3.2).toFixed(1) + '" width="6.4" height="6.4" fill="#000000" stroke="#FFFFFF" stroke-width="1"/>' +
          '</g>';
      });

      return wrapAndReturn(gridSvg + barsSvg + xSvg + hitsSvg, isDe ? 'Monatliche Move-Paket-Deployments' : 'Monthly Move Package Deployments');
    }

    /* ----- MODE 3B: TX ECONOMICS (30D | 90D | 180D PTB TPS + Success Rate %) ----- */
    if (mode === 'tx_economics') {
      const te = na.tx_economics || {};
      const rawWinTe = (opts && opts.window != null) ? String(opts.window).toLowerCase() : '';
      const winDaysTe = opts && opts.windowDays != null
        ? Number(opts.windowDays)
        : rawWinTe === '180d' ? 180 : rawWinTe === '90d' ? 90 : rawWinTe === 'all' ? 9999 : 30;
      const srcTe = (Array.isArray(te.daily_180d) && te.daily_180d.length)
        ? te.daily_180d
        : (Array.isArray(te.daily_30d) ? te.daily_30d : []);
      let teRows = srcTe.filter(function (r) { return r && r.d && (!partialDay || r.d !== partialDay); });
      if (winDaysTe > 0 && teRows.length > winDaysTe) teRows = teRows.slice(-winDaysTe);
      if (!teRows.length) return wrapAndReturn('', 'TX Economics Trajectory');

      const nTe = teRows.length;
      const maxTps = Math.max.apply(null, teRows.map(function (r) { return Number(r.ptb_tps || 0); }).concat([1]));
      const stepsTe = vp.mobile ? 2 : 4;
      const yMaxTps = vp.mobile ? niceCeiling(Math.max(maxTps * 1.16, 4)) : niceCeilingDiv4(Math.max(maxTps * 1.16, 4));
      const padRTe = vp.mobile ? padR : 54;
      const plotWTe = w - padL - padRTe;
      const slotWTe = plotWTe / nTe;
      const barWTe = vp.mobile
        ? Math.max(1.5, Math.min(18, slotWTe * 0.68))
        : (nTe <= 35 ? Math.max(8, slotWTe * 0.6) : nTe <= 95 ? Math.max(3.5, slotWTe * 0.66) : Math.max(2.2, slotWTe * 0.7));
      function xPosTe(i) { return nTe === 1 ? padL + plotWTe / 2 : padL + ((i + 0.5) / nTe) * plotWTe; }
      function yPosTps(v) { return padT + (1 - Math.max(0, Number(v || 0)) / yMaxTps) * plotH; }
      function yPosSucc(pct) { return padT + (1 - Math.max(0, Math.min(100, Number(pct || 0))) / 100) * plotH; }

      const winKey = nTe >= 150 ? '180d' : nTe >= 60 ? '90d' : '30d';
      const winMeta = te['window_' + winKey] || te.window_30d || {};
      const winTag = isDe ? (winKey === '180d' ? '180T' : winKey === '90d' ? '90T' : '30T') : winKey.toUpperCase();

      let gTe = '';
      for (let t = 0; t <= stepsTe; t++) {
        const vt = (yMaxTps / stepsTe) * t;
        const vs = Math.round((100 / stepsTe) * t);
        const y = yPosTps(vt);
        gTe += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (w - padRTe) + '" y2="' + y.toFixed(1) + '" stroke="' + (t === 0 ? '#000000' : (vp.mobile ? '#E2E2E2' : '#ECECEC')) + '" stroke-width="1"/>';
        if (vp.insetY) {
          gTe += svgInsetYLabel(padL + 2, y, vt.toFixed(1), { anchor: 'start', fill: t === 0 ? '#000000' : '#1E40AF', fs: vp.fsAxis });
          gTe += svgInsetYLabel(w - padRTe - 2, y, vs + '%', { anchor: 'end', fill: t === 0 ? '#000000' : '#15803D', fs: vp.fsAxis });
        } else {
          gTe += '<text x="' + (padL - 10) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="11" fill="' + (t === 0 ? '#000000' : '#1E40AF') + '">' + vt.toFixed(1) + '</text>';
          gTe += '<text x="' + (w - padRTe + 8) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="start" font-family="IBM Plex Mono, monospace" font-size="11" fill="' + (t === 0 ? '#000000' : '#15803D') + '">' + vs + '%</text>';
        }
      }
      if (vp.mobile) {
        gTe += svgMobHeader(
          vp,
          '■ PTB TPS (' + winTag + ')',
          (isDe ? '━ ERFOLG ' : '━ SUCC. ') + (winMeta.ptb_success_rate_pct != null ? Number(winMeta.ptb_success_rate_pct).toFixed(1) + '%' : '%'),
          { leftFill: '#1E40AF', rightFill: '#15803D' }
        );
      } else {
        gTe += '<text x="' + padL + '" y="16" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600">' +
          '<tspan fill="#1E40AF">' + escText('■ PTB TPS (' + winTag + (winMeta.avg_ptb_tps != null ? (' Ø ' + Number(winMeta.avg_ptb_tps).toFixed(2)) : '') + ')') + '</tspan>' +
          '<tspan fill="#A3A3A3"> · </tspan>' +
          '<tspan fill="#15803D">' + escText((isDe ? '━ PTB ERFOLGSRATE' : '━ PTB SUCCESS RATE') + (winMeta.ptb_success_rate_pct != null ? (' (' + Number(winMeta.ptb_success_rate_pct).toFixed(2) + '%)') : '')) + '</tspan>' +
        '</text>';
      }

      let bTe = '';
      const sPts = [];
      teRows.forEach(function (r, i) {
        const cx = xPosTe(i);
        const yT = yPosTps(r.ptb_tps || 0);
        const bh = Math.max(1.2, baseY - yT);
        bTe += '<rect x="' + (cx - barWTe / 2).toFixed(2) + '" y="' + yT.toFixed(1) + '" width="' + barWTe.toFixed(2) + '" height="' + bh.toFixed(1) + '" fill="#1E40AF" fill-opacity="0.72"/>';
        sPts.push([cx, yPosSucc(r.ptb_success_rate_pct || 0)]);
      });
      const sPoly = sPts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
      const lTe =
        '<polyline points="' + sPoly + '" fill="none" stroke="#FFFFFF" stroke-width="3.2" stroke-opacity="0.85"/>' +
        '<polyline points="' + sPoly + '" fill="none" stroke="#15803D" stroke-width="' + swBoost(1.9, vp) + '"/>' +
        '<rect x="' + (sPts[nTe - 1][0] - 2.8).toFixed(1) + '" y="' + (sPts[nTe - 1][1] - 2.8).toFixed(1) + '" width="5.6" height="5.6" fill="#15803D"/>';

      const xIdxTe = vp.mobile ? pickMobileXTicks(nTe, xPosTe, vp, 74) : pickLabelIndices(nTe, 7);
      let xTe = '';
      let lastTeX = -999;
      xIdxTe.forEach(function (i) {
        const cx = xPosTe(i);
        if (!vp.mobile && cx - lastTeX < 74) return;
        lastTeX = cx;
        xTe += '<line x1="' + cx.toFixed(1) + '" y1="' + baseY + '" x2="' + cx.toFixed(1) + '" y2="' + (baseY + 4) + '" stroke="#000000" stroke-width="1"/>';
        if (vp.mobile) {
          xTe += svgEdgeSafeXTick(cx, h - 8, fmtDateAxis(teRows[i].d, false), vp, { fill: '#737373' });
        } else {
          xTe += '<text x="' + cx.toFixed(1) + '" y="' + (h - 10) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="11" fill="#737373">' + fmtDateAxis(teRows[i].d, false) + '</text>';
        }
      });

      let hTe = '';
      teRows.forEach(function (r, i) {
        const cx = xPosTe(i);
        const rx = Math.max(padL, cx - slotWTe / 2);
        const rw = Math.min(w - padRTe, cx + slotWTe / 2) - rx;
        const tipRows = [
          ['PTB TPS', Number(r.ptb_tps || 0).toFixed(2) + ' TPS (' + fmtInt(r.ptb_tx) + ' TX)', '#1E40AF'],
          [isDe ? 'PTB Erfolgsrate' : 'PTB Success Rate', Number(r.ptb_success_rate_pct || 0).toFixed(2) + '%', '#15803D'],
          [isDe ? 'Gaslos gesponsert' : 'Gasless Share', Number(r.gasless_ptb_pct || 0).toFixed(2) + '%', '#0F766E'],
          [isDe ? 'Median / P95 Comp-Gas' : 'Median / P95 Comp Gas', Number(r.median_comp_gas_iota || 0).toFixed(4) + ' / ' + Number(r.p95_comp_gas_iota || 0).toFixed(4) + ' IOTA', '#4A4A4A']
        ];
        hTe +=
          '<g class="chart-hit tip-trigger" data-cx="' + cx.toFixed(1) + '" data-tip-title="' + escAttr(formatDateWithWeekday(r.d, lang)) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '">' +
            '<rect x="' + rx.toFixed(2) + '" y="' + padT + '" width="' + Math.max(1.8, rw).toFixed(2) + '" height="' + plotH + '" fill="transparent"/>' +
            '<line class="chart-cursor-line" x1="' + cx.toFixed(1) + '" y1="' + padT + '" x2="' + cx.toFixed(1) + '" y2="' + baseY + '" stroke="#000000" stroke-width="1" stroke-dasharray="2 2"/>' +
            '<rect class="chart-cursor-line" x="' + (sPts[i][0] - 3.2).toFixed(1) + '" y="' + (sPts[i][1] - 3.2).toFixed(1) + '" width="6.4" height="6.4" fill="#15803D" stroke="#FFFFFF" stroke-width="1"/>' +
          '</g>';
      });
      return wrapAndReturn(gTe + bTe + lTe + xTe + hTe, isDe ? 'TX-Ökonomie & Erfolgsrate' : 'TX Economics & Success Rate');
    }

    /* ----- MODE 3: GASLESS (30D | 90D | 180D | ALL Complete-UTC-Day / Monthly Gas-Sponsored TX %) ----- */
    const gsObj = snap.gas_sponsorship || {};
    const rawWinG = (opts && opts.window != null) ? String(opts.window).toLowerCase() : '';
    const isAllMonthly = rawWinG === 'all' && Array.isArray(gsObj.monthly_trend) && gsObj.monthly_trend.length > 0;
    const winDaysG = opts && opts.windowDays != null
      ? Number(opts.windowDays)
      : rawWinG === '180d' ? 180 : rawWinG === '90d' ? 90 : rawWinG === 'all' ? 9999 : 30;

    let gRows;
    if (isAllMonthly) {
      gRows = gsObj.monthly_trend.slice();
    } else {
      const dailySrc = (Array.isArray(gsObj.daily_180d) && gsObj.daily_180d.length)
        ? gsObj.daily_180d
        : (na.tx_economics && Array.isArray(na.tx_economics.daily_180d) && na.tx_economics.daily_180d.length)
          ? na.tx_economics.daily_180d
          : ((na.tx_economics && na.tx_economics.daily_30d) || gsObj.daily_30d || []);
      gRows = dailySrc.filter(function (r) {
        return r && r.d && (!partialDay || r.d !== partialDay);
      });
      if (winDaysG > 0 && gRows.length > winDaysG) {
        gRows = gRows.slice(-winDaysG);
      }
    }
    if (!gRows.length) return wrapAndReturn('', 'Gas-Sponsored TX Percentage');

    const n = gRows.length;
    function xPosG(i) { return n === 1 ? padL + plotW / 2 : padL + (i / (n - 1)) * plotW; }
    function yPosG(pct) { return padT + (1 - Math.max(0, Math.min(100, Number(pct || 0))) / 100) * plotH; }

    let gridSvg = '';
    (vp.mobile ? [0, 50, 100] : [0, 25, 50, 75, 100]).forEach(function (pct) {
      const y = yPosG(pct);
      gridSvg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + y.toFixed(1) + '" stroke="' + (pct === 0 ? '#000000' : (vp.mobile ? '#E2E2E2' : '#ECECEC')) + '" stroke-width="1"/>';
      if (vp.insetY) {
        gridSvg += svgInsetYLabel(padL + 2, y, pct + '%', { anchor: 'start', fill: pct === 0 ? '#000000' : '#52525B', fs: vp.fsAxis });
      } else {
        gridSvg += '<text x="' + (padL - 10) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="11" fill="#737373">' + pct + '%</text>';
      }
    });

    const gsSum = isAllMonthly
      ? (gsObj.summary_all_time || gs30)
      : (winDaysG >= 150 ? (gsObj.summary_180d || gs30) : winDaysG >= 60 ? (gsObj.summary_90d || gs30) : gs30);
    const teWin = winDaysG >= 150 ? (na.tx_economics && na.tx_economics.window_180d) : winDaysG >= 60 ? (na.tx_economics && na.tx_economics.window_90d) : (na.tx_economics && na.tx_economics.window_30d);
    const avgGasless = gsSum.gasless_ptb_pct != null
      ? Number(gsSum.gasless_ptb_pct)
      : (teWin && teWin.gasless_ptb_pct != null ? Number(teWin.gasless_ptb_pct) : 99.62);
    const organicGasless = gsSum.organic_gasless_pct != null ? Number(gsSum.organic_gasless_pct) : (gs30.organic_gasless_pct != null ? Number(gs30.organic_gasless_pct) : null);
    const rwGasless = gs30.real_world_gasless_pct != null ? Number(gs30.real_world_gasless_pct) : null;
    const winTagG = isAllMonthly
      ? (isDe ? 'GESAMT' : 'ALL-TIME')
      : (isDe ? (winDaysG >= 150 ? '180T' : winDaysG >= 60 ? '90T' : '30T') : (winDaysG >= 150 ? '180D' : winDaysG >= 60 ? '90D' : '30D'));

    if (vp.mobile) {
      gridSvg += svgMobHeader(
        vp,
        (isDe ? 'GASLOS ' : 'GASLESS ') + avgGasless.toFixed(1) + '%',
        rwGasless != null ? ((isDe ? 'ORG. ' : 'ORG. ') + (organicGasless != null ? organicGasless.toFixed(1) : rwGasless.toFixed(1)) + '%') : winTagG,
        { leftFill: '#1E40AF', rightFill: '#15803D' }
      );
    } else {
      gridSvg += '<text x="' + padL + '" y="16" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="#1E40AF">' + escText((isDe ? 'MAINNET GASLOS-ANTEIL (' + winTagG + ' Ø ' : 'MAINNET GAS-SPONSORED SHARE (' + winTagG + ' AVG ') + avgGasless.toFixed(2) + '%)') + '</text>';
      if (rwGasless != null) {
        gridSvg += '<text x="' + (w - padR) + '" y="16" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="#15803D">' + escText((isDe ? 'ORGANISCH (' + winTagG + '): ' : 'ORGANIC (' + winTagG + '): ') + (organicGasless != null ? organicGasless.toFixed(2) : rwGasless.toFixed(2)) + '%') + '</text>';
      }
    }

    const gPts = gRows.map(function (r, i) { return [xPosG(i), yPosG(r.gasless_ptb_pct)]; });
    const gPoly = gPts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    const gArea = gPts[0][0].toFixed(1) + ',' + baseY.toFixed(1) + ' ' + gPoly + ' ' + gPts[n - 1][0].toFixed(1) + ',' + baseY.toFixed(1);

    let seriesSvg =
      '<polygon points="' + gArea + '" fill="#1E40AF" fill-opacity="0.09"/>' +
      '<polyline points="' + gPoly + '" fill="none" stroke="#1E40AF" stroke-width="' + swBoost(2.1, vp) + '"/>' +
      '<rect x="' + (gPts[n - 1][0] - 2.8).toFixed(1) + '" y="' + (gPts[n - 1][1] - 2.8).toFixed(1) + '" width="5.6" height="5.6" fill="#1E40AF"/>';

    const hasOrgSeries = gRows.some(function (r) { return r.organic_gasless_pct != null; });
    if (hasOrgSeries) {
      const oPts = gRows.map(function (r, i) { return [xPosG(i), yPosG(r.organic_gasless_pct || 0)]; });
      const oPoly = oPts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
      seriesSvg += '<polyline points="' + oPoly + '" fill="none" stroke="#FFFFFF" stroke-width="3.2" stroke-opacity="0.8"/>';
      seriesSvg += '<polyline points="' + oPoly + '" fill="none" stroke="#15803D" stroke-width="' + swBoost(1.8, vp) + '" stroke-dasharray="4 2"/>';
      seriesSvg += '<rect x="' + (oPts[n - 1][0] - 2.6).toFixed(1) + '" y="' + (oPts[n - 1][1] - 2.6).toFixed(1) + '" width="5.2" height="5.2" fill="#15803D"/>';
    } else if (organicGasless != null && organicGasless > 0) {
      const yOrg = yPosG(organicGasless);
      seriesSvg += '<line x1="' + padL + '" y1="' + yOrg.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + yOrg.toFixed(1) + '" stroke="#15803D" stroke-width="1.3" stroke-dasharray="5 3"/>';
      if (!vp.mobile) {
        seriesSvg += '<text x="' + (w - padR - 4) + '" y="' + (yOrg - 5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="500" fill="#15803D">' + escText((isDe ? 'NON-HFT ORGANISCH GASLOS (' + winTagG + '): ' : 'NON-HFT ORGANIC GASLESS (' + winTagG + '): ') + organicGasless.toFixed(2) + '%') + '</text>';
      }
    }

    const xIdx = vp.mobile ? pickMobileXTicks(n, xPosG, vp, 76) : pickLabelIndices(n, 7);
    let xSvg = '';
    let lastGasTickX = -999;
    xIdx.forEach(function (i) {
      const x = xPosG(i);
      if (!vp.mobile && x - lastGasTickX < 74) return;
      lastGasTickX = x;
      const lbl = isAllMonthly ? fmtYmLabel(gRows[i].month_utc, lang) : fmtDateAxis(gRows[i].d, false);
      xSvg += '<line x1="' + x.toFixed(1) + '" y1="' + baseY + '" x2="' + x.toFixed(1) + '" y2="' + (baseY + 4) + '" stroke="#000000" stroke-width="1"/>';
      if (vp.mobile) {
        xSvg += svgEdgeSafeXTick(x, h - 8, lbl, vp, { fill: '#737373' });
      } else {
        xSvg += '<text x="' + x.toFixed(1) + '" y="' + (h - 10) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="11" fill="#737373">' + escText(lbl) + '</text>';
      }
    });

    const bandW = n > 1 ? plotW / (n - 1) : plotW;
    let hitsSvg = '';
    gRows.forEach(function (r, i) {
      const x = xPosG(i);
      const rx = Math.max(padL, x - bandW / 2);
      const rw = Math.min(w - padR, x + bandW / 2) - rx;
      const totPtb = r.fee_paying_ptb_tx != null ? r.fee_paying_ptb_tx : r.ptb_tx;
      const tipRows = [
        [isDe ? 'Gaslos gesponserte PTBs' : 'Gas-Sponsored PTB Share', Number(r.gasless_ptb_pct || 0).toFixed(2) + '%', '#1E40AF'],
        [isDe ? 'Gaslose TX' : 'Sponsored TX', fmtInt(r.gasless_ptb_tx) + ' / ' + fmtInt(totPtb) + ' TX', '#000000']
      ];
      if (r.organic_gasless_pct != null) {
        tipRows.push([isDe ? 'Organisch Gaslos (Non-HFT)' : 'Organic Gasless (Non-HFT)', Number(r.organic_gasless_pct || 0).toFixed(2) + '% (' + fmtInt(r.organic_gasless_tx) + ' / ' + fmtInt(r.organic_ptb_tx) + ')', '#15803D']);
      }
      if (r.ptb_success_rate_pct != null) {
        tipRows.push([isDe ? 'PTB Erfolgsrate' : 'PTB Success Rate', Number(r.ptb_success_rate_pct || 0).toFixed(2) + '%', '#15803D']);
      }
      if (r.median_comp_gas_iota != null) {
        tipRows.push([isDe ? 'Median Rechengebühr' : 'Median Comp Gas', Number(r.median_comp_gas_iota || 0).toFixed(4) + ' IOTA', '#4A4A4A']);
      }
      const tipTitle = isAllMonthly ? (r.month_utc + ' · GASLESS UX') : formatDateWithWeekday(r.d, lang);
      hitsSvg +=
        '<g class="chart-hit tip-trigger" data-cx="' + x.toFixed(1) + '" data-tip-title="' + escAttr(tipTitle) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '">' +
          '<rect x="' + rx.toFixed(2) + '" y="' + padT + '" width="' + Math.max(1.8, rw).toFixed(2) + '" height="' + plotH + '" fill="transparent"/>' +
          '<line class="chart-cursor-line" x1="' + padL + '" y1="' + gPts[i][1].toFixed(1) + '" x2="' + x.toFixed(1) + '" y2="' + gPts[i][1].toFixed(1) + '" stroke="#D4D4D4" stroke-width="1" stroke-dasharray="2 2"/>' +
          '<line class="chart-cursor-line" x1="' + x.toFixed(1) + '" y1="' + padT + '" x2="' + x.toFixed(1) + '" y2="' + baseY + '" stroke="#000000" stroke-width="1" stroke-dasharray="2 2"/>' +
          '<rect class="chart-cursor-line" x="' + (gPts[i][0] - 3.2).toFixed(1) + '" y="' + (gPts[i][1] - 3.2).toFixed(1) + '" width="6.4" height="6.4" fill="#1E40AF" stroke="#FFFFFF" stroke-width="1"/>' +
        '</g>';
    });

    return wrapAndReturn(gridSvg + seriesSvg + xSvg + hitsSvg, isDe ? ('Gaslos-Anteil (' + winTagG + ')') : ('Gas-Sponsored TX Share (' + winTagG + ')'));
  }

  /* ------------------------------------------------------------------------
     8C. USDT0 LayerZero OFT Bridge Netflow Stem + Cumulative Chart (Tab 6 DeFi)
         Emerald #15803D upward stems (Mint/In) / Crimson #DC2626 downward stems
         (Burn/Out) + Cobalt #1E40AF cumulative netflow overlay line.
         Supports BOTH (containerEl, usdt0Bridge, opts) and (usdt0Bridge, opts).
     ------------------------------------------------------------------------ */
  function renderBridgeNetflowChart(arg1, arg2, arg3) {
    let container = null;
    let source = null;
    let opts = {};
    if (isDomContainer(arg1)) {
      container = arg1;
      source = arg2;
      opts = arg3 || {};
    } else if (arg1 === null && arg2 != null) {
      source = arg2;
      opts = arg3 || {};
    } else {
      source = arg1;
      opts = arg2 || {};
    }

    const lang = (opts && opts.lang) || 'en';
    const isDe = lang === 'de';
    const rawWinBr = (opts && opts.window != null) ? String(opts.window).toLowerCase() : '';
    const winDays = (opts && opts.windowDays != null && opts.windowDays !== 'all')
      ? Number(opts.windowDays)
      : (rawWinBr === '30d' ? 30 : rawWinBr === '90d' ? 90 : rawWinBr === '180d' ? 180 : null);
    const vp = getChartViewport(opts, {
      deskW: 1080, deskH: 268, deskPadL: 68, deskPadR: 68, deskPadT: 28, deskPadB: 34,
      mobH: 242, mobPadT: 36, mobHeader: true, dualY: true
    });
    const w = vp.w;
    const h = vp.h;
    const padL = vp.padL;
    const padR = vp.padR;
    const padT = vp.padT;
    const padB = vp.padB;
    const plotW = vp.plotW;
    const plotH = vp.plotH;

    const bridge = (source && source.defi_deep_dive && source.defi_deep_dive.usdt0_bridge)
      ? source.defi_deep_dive.usdt0_bridge
      : source;
    const partialDay = (source && source.sentio_historical && source.sentio_historical.partial_today_utc && source.sentio_historical.partial_today_utc.date_utc) || '';
    let rows = Array.isArray(bridge)
      ? bridge
      : ((bridge && Array.isArray(bridge.daily_series)) ? bridge.daily_series : []);
    rows = rows.filter(function (r) { return r && r.d && (!partialDay || r.d !== partialDay); });
    if (winDays && Number.isFinite(winDays) && winDays > 0 && rows.length > winDays) {
      rows = rows.slice(-winDays);
    }

    if (!rows.length) {
      const emptySvg = '<svg class="chart-svg bridge-netflow-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="USDT0 Bridge Netflow Chart"></svg>';
      if (container) container.innerHTML = emptySvg;
      return emptySvg;
    }

    const n = rows.length;
    const maxIn = Math.max.apply(null, rows.map(function (r) { return Math.max(0, Number(r.in_usd || 0)); }));
    const maxOut = Math.max.apply(null, rows.map(function (r) { return Math.max(0, Number(r.out_usd || 0)); }));
    const maxCum = Math.max.apply(null, rows.map(function (r) { return Math.max(0, Number(r.cumulative_net_usd || 0)); }));

    const posBound = niceCeilingDiv4(Math.max(maxIn * 1.12, 10000));
    const negBound = Math.max(posBound * 0.22, niceCeiling(Math.max(maxOut * 1.25, 2500)));
    const totalSpan = posBound + negBound;
    const zeroY = padT + (posBound / totalSpan) * plotH;
    const yMaxCum = niceCeilingDiv4(Math.max(maxCum * 1.10, 10000));

    function xPos(i) {
      return n === 1 ? padL + plotW / 2 : padL + 8 + (i / (n - 1)) * (plotW - 16);
    }
    function yFlow(val) {
      return zeroY - (val / totalSpan) * plotH;
    }
    function yCum(val) {
      const upperH = Math.max(20, zeroY - padT);
      return zeroY - (Math.max(0, Number(val || 0)) / yMaxCum) * upperH;
    }

    let gridSvg = '';
    const posFracs = (vp.mobile && (zeroY - padT) < 64) ? [1, 0] : [1, 0.5, 0];
    posFracs.forEach(function (f) {
      const vd = posBound * f;
      const vc = yMaxCum * f;
      const y = yFlow(vd);
      const isZ = f === 0;
      gridSvg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + y.toFixed(1) + '" stroke="' + (isZ ? '#000000' : (vp.mobile ? '#E2E2E2' : '#ECECEC')) + '" stroke-width="1"/>';
      if (vp.insetY) {
        gridSvg += svgInsetYLabel(padL + 2, y, isZ ? '$0' : '+' + fmtUsdAxis(vd), { anchor: 'start', fill: isZ ? '#000000' : '#15803D', fs: vp.fsAxis });
        gridSvg += svgInsetYLabel(w - padR - 2, y, fmtUsdAxis(vc), { anchor: 'end', fill: isZ ? '#000000' : '#1E40AF', fs: vp.fsAxis });
      } else {
        gridSvg += '<text x="' + (padL - 9) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="11" fill="' + (isZ ? '#000000' : '#15803D') + '">' + (isZ ? '$0' : '+' + fmtUsdAxis(vd)) + '</text>';
        gridSvg += '<text x="' + (w - padR + 9) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="start" font-family="IBM Plex Mono, monospace" font-size="11" fill="' + (isZ ? '#000000' : '#1E40AF') + '">' + fmtUsdAxis(vc) + '</text>';
      }
    });
    const yNeg = yFlow(-negBound);
    gridSvg += '<line x1="' + padL + '" y1="' + yNeg.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + yNeg.toFixed(1) + '" stroke="' + (vp.mobile ? '#E2E2E2' : '#ECECEC') + '" stroke-width="1"/>';
    if (vp.insetY) {
      if ((yNeg - zeroY) >= 20) {
        gridSvg += svgInsetYLabel(padL + 2, yNeg, '-' + fmtUsdAxis(negBound), { anchor: 'start', fill: '#DC2626', fs: vp.fsAxis });
      }
    } else {
      gridSvg += '<text x="' + (padL - 9) + '" y="' + (yNeg + 3.5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="11" fill="#DC2626">-' + fmtUsdAxis(negBound) + '</text>';
    }

    if (vp.mobile) {
      gridSvg += svgMobHeader(vp, isDe ? '↑ MINT / ↓ BURN' : '↑ MINT / ↓ BURN', isDe ? '━ KUM. (USD)' : '━ CUM. (USD)', { leftFill: '#15803D', rightFill: '#1E40AF' });
    } else {
      gridSvg += '<text x="' + padL + '" y="15" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#15803D">' + escText(isDe ? '↑ ZUFLUSS MINT (+) / ↓ ABFLUSS BURN (−)' : '↑ INBOUND MINT (+) / ↓ OUTBOUND BURN (−)') + '</text>';
      gridSvg += '<text x="' + (w - padR) + '" y="15" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#1E40AF">' + escText(isDe ? 'KUMULIERTER NETTO-ZUFLUSS (USD)' : 'CUMULATIVE NET FLOW (USD)') + '</text>';
    }

    const stemW = swBoost(n <= 35 ? (vp.mobile ? 3.0 : 4.2) : n <= 105 ? 2.3 : 1.5, vp);
    let stemsSvg = '';
    const cumPts = [];
    rows.forEach(function (r, i) {
      const x = xPos(i);
      const inVal = Math.max(0, Number(r.in_usd || 0));
      const outVal = Math.max(0, Number(r.out_usd || 0));
      if (inVal > 0) {
        const yIn = yFlow(inVal);
        stemsSvg += '<line x1="' + x.toFixed(1) + '" y1="' + zeroY.toFixed(1) + '" x2="' + x.toFixed(1) + '" y2="' + yIn.toFixed(1) + '" stroke="#15803D" stroke-width="' + stemW + '" stroke-opacity="0.82"/>';
        if (n <= 35) {
          stemsSvg += '<rect x="' + (x - 2.3).toFixed(1) + '" y="' + (yIn - 2.3).toFixed(1) + '" width="4.6" height="4.6" fill="#15803D"/>';
        }
      }
      if (outVal > 0) {
        const yOut = yFlow(-outVal);
        stemsSvg += '<line x1="' + x.toFixed(1) + '" y1="' + zeroY.toFixed(1) + '" x2="' + x.toFixed(1) + '" y2="' + yOut.toFixed(1) + '" stroke="#DC2626" stroke-width="' + stemW + '" stroke-opacity="0.85"/>';
        if (n <= 35) {
          stemsSvg += '<rect x="' + (x - 2.3).toFixed(1) + '" y="' + (yOut - 2.3).toFixed(1) + '" width="4.6" height="4.6" fill="#DC2626"/>';
        }
      }
      cumPts.push([x, yCum(r.cumulative_net_usd)]);
    });

    const cumPoly = cumPts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    const lastCum = cumPts[n - 1];
    const overlaySvg =
      '<polyline points="' + cumPoly + '" fill="none" stroke="#1E40AF" stroke-width="' + swBoost(2, vp) + '"/>' +
      '<rect x="' + (lastCum[0] - 3).toFixed(1) + '" y="' + (lastCum[1] - 3).toFixed(1) + '" width="6" height="6" fill="#1E40AF"/>';

    const xIdx = vp.mobile ? pickMobileXTicks(n, xPos, vp, 74) : pickLabelIndices(n, 7);
    let xSvg = '';
    let lastBrTickX = -999;
    xIdx.forEach(function (i) {
      const x = xPos(i);
      if (!vp.mobile && x - lastBrTickX < 74) return;
      lastBrTickX = x;
      xSvg += '<line x1="' + x.toFixed(1) + '" y1="' + (padT + plotH) + '" x2="' + x.toFixed(1) + '" y2="' + (padT + plotH + 4) + '" stroke="#000000" stroke-width="1"/>';
      if (vp.mobile) {
        xSvg += svgEdgeSafeXTick(x, h - 8, fmtDateAxis(rows[i].d, false), vp, { fill: '#737373' });
      } else {
        xSvg += '<text x="' + x.toFixed(1) + '" y="' + (h - 10) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="11" fill="#737373">' + fmtDateAxis(rows[i].d, false) + '</text>';
      }
    });

    const bandW = n > 1 ? (plotW - 16) / (n - 1) : plotW;
    let hitsSvg = '';
    rows.forEach(function (r, i) {
      const x = xPos(i);
      const rx = Math.max(padL, x - bandW / 2);
      const rw = Math.min(w - padR, x + bandW / 2) - rx;
      const net = Number(r.net_usd || 0);
      const tipRows = [
        [isDe ? 'Zufluss (ETH → IOTA)' : 'Inbound Mint (ETH → IOTA)', '+' + fmtUsdExact(r.in_usd) + ' (' + fmtInt(r.in_tx) + ' TX)', '#15803D'],
        [isDe ? 'Abfluss (IOTA → ETH)' : 'Outbound Burn (IOTA → ETH)', '-' + fmtUsdExact(r.out_usd) + ' (' + fmtInt(r.out_tx) + ' TX)', '#DC2626'],
        [isDe ? 'Tages-Nettofluss' : 'Daily Net Flow', fmtSignedUsd(net), net >= 0 ? '#15803D' : '#DC2626'],
        [isDe ? 'Kumulierter Nettobestand' : 'Cumulative Net Flow', fmtUsdExact(r.cumulative_net_usd), '#1E40AF']
      ];
      hitsSvg +=
        '<g class="chart-hit tip-trigger" data-cx="' + x.toFixed(1) + '" data-tip-title="' + escAttr(formatDateWithWeekday(r.d, lang)) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '">' +
          '<rect x="' + rx.toFixed(2) + '" y="' + padT + '" width="' + Math.max(1.8, rw).toFixed(2) + '" height="' + plotH + '" fill="transparent"/>' +
          '<line class="chart-cursor-line" x1="' + padL + '" y1="' + cumPts[i][1].toFixed(1) + '" x2="' + x.toFixed(1) + '" y2="' + cumPts[i][1].toFixed(1) + '" stroke="#D4D4D4" stroke-width="1" stroke-dasharray="2 2"/>' +
          '<line class="chart-cursor-line" x1="' + x.toFixed(1) + '" y1="' + padT + '" x2="' + x.toFixed(1) + '" y2="' + (padT + plotH) + '" stroke="#000000" stroke-width="1" stroke-dasharray="2 2"/>' +
          '<rect class="chart-cursor-line" x="' + (cumPts[i][0] - 3.2).toFixed(1) + '" y="' + (cumPts[i][1] - 3.2).toFixed(1) + '" width="6.4" height="6.4" fill="#1E40AF" stroke="#FFFFFF" stroke-width="1"/>' +
        '</g>';
    });

    const svgHtml =
      '<svg class="chart-svg bridge-netflow-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + escAttr(isDe ? 'USDT0 LayerZero Bridge Nettofluss' : 'USDT0 LayerZero Bridge Netflow Chart') + '">' +
        gridSvg +
        stemsSvg +
        overlaySvg +
        xSvg +
        hitsSvg +
      '</svg>';

    if (container) container.innerHTML = svgHtml;
    return svgHtml;
  }

  /* ------------------------------------------------------------------------
     8D. Historical Validator Nakamoto Coefficient & Top-5 Share Trend (Tab 5)
         Primary Left Axis:  Nakamoto (Stake) step-line in Cobalt #1E40AF
         Secondary Right:    Top-5 Stake Share % dashed Slate #64748B
         Distinct dotted step-out marker for live epoch (Kiln -> Luganodes shift)
         Supports BOTH (containerEl, decentralHistory, opts) and (decentralHistory, opts).
     ------------------------------------------------------------------------ */
  function renderNakamotoTrendChart(arg1, arg2, arg3) {
    let container = null;
    let source = null;
    let opts = {};
    if (isDomContainer(arg1)) {
      container = arg1;
      source = arg2;
      opts = arg3 || {};
    } else if (arg1 === null && arg2 && typeof arg2 === 'object') {
      source = arg2;
      opts = arg3 || {};
    } else {
      source = arg1;
      opts = arg2 || {};
    }

    const lang = (opts && opts.lang) || 'en';
    const isDe = lang === 'de';
    const vp = getChartViewport(opts, {
      deskW: 1080, deskH: 278, deskPadL: 56, deskPadR: 64, deskPadT: 34, deskPadB: 36,
      mobH: 244, mobPadT: 36, mobHeader: true, dualY: true
    });
    const w = vp.w;
    const h = vp.h;
    const padL = vp.padL;
    const padR = vp.padR;
    const padT = vp.padT;
    const padB = vp.padB;
    const plotW = vp.plotW;
    const plotH = vp.plotH;
    const baseY = padT + plotH;

    const hist = (source && source.validator_decentralization_history)
      ? source.validator_decentralization_history
      : (source || {});
    const epochs = (hist.epochs || []).filter(function (e) { return e && !e.is_live_epoch; })
      .slice()
      .sort(function (a, b) { return Number(a.epoch) - Number(b.epoch); });
    const live = hist.live_epoch_summary && hist.live_epoch_summary.epoch != null ? hist.live_epoch_summary : null;

    if (!epochs.length) {
      const emptySvg = '<svg class="chart-svg nakamoto-trend-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Validator Decentralization Trend"></svg>';
      if (container) container.innerHTML = emptySvg;
      return emptySvg;
    }

    const nHist = epochs.length;
    const minEp = Number(epochs[0].epoch);
    const maxHistEp = Number(epochs[nHist - 1].epoch);
    const liveGap = live ? (vp.mobile ? 24 : 42) : 0;
    const histPlotW = plotW - liveGap;

    const allPtsData = live ? epochs.concat([live]) : epochs.slice();
    const maxNakRaw = Math.max.apply(null, allPtsData.map(function (e) { return Number(e.nakamoto_stake || 0); }));
    const steps = vp.ySteps;
    const yMaxNak = vp.mobile
      ? Math.max(9, Math.ceil((maxNakRaw + 1) / 3) * 3)
      : Math.max(10, Math.ceil((maxNakRaw + 1) / 2) * 2);
    const maxTop5Raw = Math.max.apply(null, allPtsData.map(function (e) { return Number(e.top5_stake_share_pct || 0); }));
    const yMaxTop5 = Math.max(60, Math.ceil(maxTop5Raw / 15) * 15);

    function xHist(ep) {
      if (maxHistEp <= minEp) return padL + histPlotW / 2;
      return padL + ((Number(ep) - minEp) / (maxHistEp - minEp)) * histPlotW;
    }
    function yNak(v) { return padT + (1 - Math.max(0, Number(v || 0)) / yMaxNak) * plotH; }
    function yTop5(v) { return padT + (1 - Math.max(0, Number(v || 0)) / yMaxTop5) * plotH; }

    const xLive = padL + plotW;

    // Subtle live epoch backdrop strip on right edge
    let bgSvg = '';
    if (live) {
      const sepX = padL + histPlotW + (vp.mobile ? 6 : 10);
      bgSvg += '<rect x="' + sepX.toFixed(1) + '" y="' + padT + '" width="' + Math.max(4, w - padR - sepX + 4).toFixed(1) + '" height="' + plotH + '" fill="#FFFBEB" fill-opacity="0.65"/>';
      bgSvg += '<line x1="' + sepX.toFixed(1) + '" y1="' + padT + '" x2="' + sepX.toFixed(1) + '" y2="' + baseY + '" stroke="#E5E7EB" stroke-width="1" stroke-dasharray="3 3"/>';
    }

    // Gridlines + dual axes
    let gridSvg = '';
    for (let t = 0; t <= steps; t++) {
      const vn = (yMaxNak / steps) * t;
      const vp5 = (yMaxTop5 / steps) * t;
      const y = yNak(vn);
      const isZ = t === 0;
      gridSvg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + y.toFixed(1) + '" stroke="' + (isZ ? '#000000' : (vp.mobile ? '#E2E2E2' : '#ECECEC')) + '" stroke-width="1"/>';
      if (vp.insetY) {
        gridSvg += svgInsetYLabel(padL + 2, y, Number.isInteger(vn) ? String(vn) : vn.toFixed(1), { anchor: 'start', fill: isZ ? '#000000' : '#1E40AF', fs: vp.fsAxis });
        gridSvg += svgInsetYLabel(w - padR - 2, y, Math.round(vp5) + '%', { anchor: 'end', fill: isZ ? '#000000' : '#64748B', fs: vp.fsAxis });
      } else {
        gridSvg += '<text x="' + (padL - 10) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="11" fill="' + (isZ ? '#000000' : '#1E40AF') + '">' + (Number.isInteger(vn) ? vn : vn.toFixed(1)) + '</text>';
        gridSvg += '<text x="' + (w - padR + 10) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="start" font-family="IBM Plex Mono, monospace" font-size="11" fill="' + (isZ ? '#000000' : '#64748B') + '">' + Math.round(vp5) + '%</text>';
      }
    }

    if (vp.mobile) {
      const rightMob = live
        ? ('LIVE E' + live.epoch + ': ' + live.nakamoto_stake + ' · ' + Number(live.top5_stake_share_pct || 0).toFixed(0) + '%')
        : (isDe ? '┄ TOP-5 %' : '┄ TOP-5 %');
      gridSvg += svgMobHeader(vp, '━ NAKAMOTO', rightMob, { leftFill: '#1E40AF', rightFill: live ? '#B45309' : '#64748B' });
    } else {
      gridSvg += '<text x="' + padL + '" y="17" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="#1E40AF">' + escText(isDe ? '━ NAKAMOTO-KOEFFIZIENT (STAKE-BASIS · LINKS)' : '━ NAKAMOTO COEFFICIENT (STAKE BASIS · LEFT)') + '</text>';
      gridSvg += '<text x="' + (w - padR) + '" y="17" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="#64748B">' + escText(isDe ? '┄ TOP-5 STAKE-ANTEIL % (RECHTS)' : '┄ TOP-5 STAKE SHARE % (RIGHT)') + '</text>';
    }

    // Historical step-line (Nakamoto) & dashed line (Top-5 Share %)
    const histCoords = epochs.map(function (e) {
      return {
        x: xHist(e.epoch),
        yn: yNak(e.nakamoto_stake),
        yt: yTop5(e.top5_stake_share_pct),
        e: e
      };
    });

    let stepPath = 'M ' + histCoords[0].x.toFixed(1) + ' ' + histCoords[0].yn.toFixed(1);
    for (let i = 1; i < histCoords.length; i++) {
      stepPath += ' H ' + histCoords[i].x.toFixed(1) + ' V ' + histCoords[i].yn.toFixed(1);
    }
    const stepArea = stepPath + ' L ' + histCoords[nHist - 1].x.toFixed(1) + ' ' + baseY.toFixed(1) + ' L ' + histCoords[0].x.toFixed(1) + ' ' + baseY.toFixed(1) + ' Z';
    const top5Poly = histCoords.map(function (c) { return c.x.toFixed(1) + ',' + c.yt.toFixed(1); }).join(' ');

    let seriesSvg =
      '<path d="' + stepArea + '" fill="#1E40AF" fill-opacity="0.075"/>' +
      '<polyline points="' + top5Poly + '" fill="none" stroke="#64748B" stroke-width="' + swBoost(1.5, vp) + '" stroke-dasharray="5 3"/>' +
      '<path d="' + stepPath + '" fill="none" stroke="#1E40AF" stroke-width="' + swBoost(2.1, vp) + '"/>';

    // Distinct live epoch dotted step-out + desktop callout
    let liveCoord = null;
    if (live) {
      const lastH = histCoords[nHist - 1];
      const liveYn = yNak(live.nakamoto_stake);
      const liveYt = yTop5(live.top5_stake_share_pct);
      liveCoord = { x: xLive, yn: liveYn, yt: liveYt, e: live };

      seriesSvg += '<line x1="' + xLive.toFixed(1) + '" y1="' + padT + '" x2="' + xLive.toFixed(1) + '" y2="' + baseY + '" stroke="#B45309" stroke-width="1" stroke-dasharray="2 2"/>';
      seriesSvg += '<path d="M ' + lastH.x.toFixed(1) + ' ' + lastH.yn.toFixed(1) + ' H ' + xLive.toFixed(1) + ' V ' + liveYn.toFixed(1) + '" fill="none" stroke="#1E40AF" stroke-width="2" stroke-dasharray="3 3"/>';
      seriesSvg += '<line x1="' + lastH.x.toFixed(1) + '" y1="' + lastH.yt.toFixed(1) + '" x2="' + xLive.toFixed(1) + '" y2="' + liveYt.toFixed(1) + '" stroke="#64748B" stroke-width="1.5" stroke-dasharray="2 3"/>';
      seriesSvg += '<rect x="' + (xLive - 3.6).toFixed(1) + '" y="' + (liveYn - 3.6).toFixed(1) + '" width="7.2" height="7.2" fill="#FFFFFF" stroke="#1E40AF" stroke-width="1.8"/>';
      seriesSvg += '<rect x="' + (xLive - 3.0).toFixed(1) + '" y="' + (liveYt - 3.0).toFixed(1) + '" width="6" height="6" fill="#FFFFFF" stroke="#64748B" stroke-width="1.5"/>';

      if (!vp.mobile) {
        const liveNote = 'LIVE E' + live.epoch + ': NAK ' + live.nakamoto_stake + ' (VP ' + (live.nakamoto_vp != null ? live.nakamoto_vp : '—') + ') · TOP-5 ' + Number(live.top5_stake_share_pct || 0).toFixed(1) + '%';
        const topValNote = live.top_validator_name
          ? (' (' + live.top_validator_name + ' ' + Number(live.top_validator_stake_share_pct || 0).toFixed(1) + '%)')
          : '';
        seriesSvg += '<rect x="' + (w - padR - 332) + '" y="' + (padT + 5) + '" width="326" height="19" fill="#FFFFFF" stroke="#B45309" stroke-width="1"/>';
        seriesSvg += '<text x="' + (w - padR - 12) + '" y="' + (padT + 17.5) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="#B45309">' + escText(liveNote + topValNote) + '</text>';
      }
    }

    // X-Axis Labels across Epoch 1..595 + Live tag
    let xSvg = '';
    if (vp.mobile) {
      const mobFracs = live ? [0, 0.35, 0.7] : [0, 0.33, 0.67, 1];
      let lastMobX = -999;
      mobFracs.forEach(function (frac) {
        const targetEp = minEp + frac * (maxHistEp - minEp);
        let best = histCoords[0];
        let bestDiff = Infinity;
        histCoords.forEach(function (c) {
          const d = Math.abs(Number(c.e.epoch) - targetEp);
          if (d < bestDiff) { bestDiff = d; best = c; }
        });
        if (best.x - lastMobX < 74) return;
        if (live && (xLive - best.x) < 62) return;
        lastMobX = best.x;
        xSvg += '<line x1="' + best.x.toFixed(1) + '" y1="' + baseY + '" x2="' + best.x.toFixed(1) + '" y2="' + (baseY + 4) + '" stroke="#000000" stroke-width="1"/>';
        xSvg += svgEdgeSafeXTick(best.x, h - 8, 'E' + best.e.epoch, vp, { fill: '#737373' });
      });
      if (live) {
        xSvg += '<line x1="' + xLive.toFixed(1) + '" y1="' + baseY + '" x2="' + xLive.toFixed(1) + '" y2="' + (baseY + 4) + '" stroke="#B45309" stroke-width="1.2"/>';
        xSvg += svgEdgeSafeXTick(xLive, h - 8, 'E' + live.epoch, vp, { fill: '#B45309', fw: '600' });
      }
    } else {
      const targetEpochFracs = [0, 0.25, 0.5, 0.75, 1];
      let lastTickX = -999;
      targetEpochFracs.forEach(function (frac) {
        const targetEp = minEp + frac * (maxHistEp - minEp);
        let best = histCoords[0];
        let bestDiff = Infinity;
        histCoords.forEach(function (c) {
          const d = Math.abs(Number(c.e.epoch) - targetEp);
          if (d < bestDiff) { bestDiff = d; best = c; }
        });
        if (best.x - lastTickX < 72) return;
        lastTickX = best.x;
        const nearLive = Boolean(live && (xLive - best.x) < 88);
        const tickAnchor = nearLive ? 'end' : 'middle';
        const labelX = nearLive ? Math.min(best.x + 2, xLive - 24) : best.x;
        xSvg += '<line x1="' + best.x.toFixed(1) + '" y1="' + baseY + '" x2="' + best.x.toFixed(1) + '" y2="' + (baseY + 4) + '" stroke="#000000" stroke-width="1"/>';
        xSvg += '<text x="' + labelX.toFixed(1) + '" y="' + (h - 10) + '" text-anchor="' + tickAnchor + '" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#737373">E' + best.e.epoch + ' (' + fmtDateAxis(best.e.date_utc, true) + ')</text>';
      });
      if (live) {
        xSvg += '<line x1="' + xLive.toFixed(1) + '" y1="' + baseY + '" x2="' + xLive.toFixed(1) + '" y2="' + (baseY + 4) + '" stroke="#B45309" stroke-width="1.2"/>';
        xSvg += '<text x="' + xLive.toFixed(1) + '" y="' + (h - 10) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="#B45309">E' + live.epoch + '</text>';
      }
    }

    // Midpoint-bounded hover hit columns across all epochs + live epoch
    const allCoords = liveCoord ? histCoords.concat([liveCoord]) : histCoords;
    let hitsSvg = '';
    allCoords.forEach(function (c, i) {
      const prevX = i > 0 ? allCoords[i - 1].x : padL;
      const nextX = i < allCoords.length - 1 ? allCoords[i + 1].x : (w - padR);
      const leftEdge = i === 0 ? padL : (prevX + c.x) / 2;
      const rightEdge = i === allCoords.length - 1 ? (w - padR) : (c.x + nextX) / 2;
      const rx = Math.max(padL, leftEdge);
      const rw = Math.max(4, rightEdge - rx);
      const e = c.e;
      const isLive = Boolean(e.is_live_epoch);
      const tipTitle = 'Epoch ' + e.epoch + (isLive ? ' (LIVE)' : '') + ' · ' + formatDateWithWeekday(e.date_utc, lang);
      const tipRows = [
        [isDe ? 'Nakamoto (Stake-Basis)' : 'Nakamoto (Stake Basis)', String(e.nakamoto_stake), '#1E40AF']
      ];
      if (e.nakamoto_vp != null) {
        tipRows.push([isDe ? 'Nakamoto (Voting Power)' : 'Nakamoto (Voting Power)', String(e.nakamoto_vp), '#1E40AF']);
      }
      tipRows.push([isDe ? 'Top-5 Stake-Anteil' : 'Top-5 Stake Share', Number(e.top5_stake_share_pct || 0).toFixed(2) + '%', '#64748B']);
      tipRows.push(['HHI Index', Number(e.hhi || 0).toFixed(1), '#4A4A4A']);
      tipRows.push([isDe ? 'Aktive Validatoren' : 'Active Validators', fmtInt(e.active_validators), '#000000']);
      tipRows.push([isDe ? 'Gesamt-Stake' : 'Total Staked', fmtIotaExact(e.total_stake_iota || 0, 0), '#15803D']);
      if (e.top_validator_name) {
        tipRows.push([isDe ? 'Größter Validator' : 'Top Validator', e.top_validator_name + ' (' + Number(e.top_validator_stake_share_pct || 0).toFixed(2) + '%)', '#B45309']);
      }
      const tipNote = isLive
        ? (isDe ? 'Aktuelle Live-Epoche (inkl. Staking-Rotation auf Top-Validatoren).' : 'Live in-progress epoch (reflects latest validator stake rotation).')
        : (isDe ? 'Abgeschlossene historische Epoche.' : 'Completed historical epoch.');

      hitsSvg +=
        '<g class="chart-hit tip-trigger" data-cx="' + c.x.toFixed(1) + '" data-tip-title="' + escAttr(tipTitle) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '" data-tip-note="' + escAttr(tipNote) + '">' +
          '<rect x="' + rx.toFixed(2) + '" y="' + padT + '" width="' + rw.toFixed(2) + '" height="' + plotH + '" fill="transparent"/>' +
          '<line class="chart-cursor-line" x1="' + padL + '" y1="' + c.yn.toFixed(1) + '" x2="' + c.x.toFixed(1) + '" y2="' + c.yn.toFixed(1) + '" stroke="#D4D4D4" stroke-width="1" stroke-dasharray="2 2"/>' +
          '<line class="chart-cursor-line" x1="' + c.x.toFixed(1) + '" y1="' + padT + '" x2="' + c.x.toFixed(1) + '" y2="' + baseY + '" stroke="#000000" stroke-width="1" stroke-dasharray="2 2"/>' +
          '<rect class="chart-cursor-line" x="' + (c.x - 3.4).toFixed(1) + '" y="' + (c.yn - 3.4).toFixed(1) + '" width="6.8" height="6.8" fill="#1E40AF" stroke="#FFFFFF" stroke-width="1.2"/>' +
          '<rect class="chart-cursor-line" x="' + (c.x - 2.8).toFixed(1) + '" y="' + (c.yt - 2.8).toFixed(1) + '" width="5.6" height="5.6" fill="#64748B" stroke="#FFFFFF" stroke-width="1"/>' +
        '</g>';
    });

    const svgHtml =
      '<svg class="chart-svg nakamoto-trend-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + escAttr(isDe ? 'Historischer Nakamoto-Koeffizient und Top-5 Stake-Anteil' : 'Historical Validator Nakamoto Coefficient and Top-5 Stake Share') + '">' +
        bgSvg +
        gridSvg +
        seriesSvg +
        xSvg +
        hitsSvg +
      '</svg>';

    if (container) container.innerHTML = svgHtml;
    return svgHtml;
  }

  /* ------------------------------------------------------------------------
     9A. VUSD Peg & Depeg Forensics Chart (#defi/vusd-peg)
         quote: 'usd' (dashed $1.00 PEG + AUG 28 INCIDENT + pre-depeg/trough/latest)
              | 'iota' (IOTA per 1 VUSD + AUG 28 INCIDENT)
         Supports BOTH (containerEl, vusdPegHistory, opts) and (vusdPegHistory, opts).
     ------------------------------------------------------------------------ */
  function renderVusdPegHistoryChart(arg1, arg2, arg3) {
    let container = null;
    let source = null;
    let opts = {};
    if (isDomContainer(arg1)) {
      container = arg1;
      source = arg2;
      opts = arg3 || {};
    } else if (arg1 === null && arg2 && typeof arg2 === 'object') {
      source = arg2;
      opts = arg3 || {};
    } else {
      source = arg1;
      opts = arg2 || {};
    }

    const lang = (opts && opts.lang) || 'en';
    const isDe = lang === 'de';
    const quote = (opts && opts.quote === 'iota') ? 'iota' : 'usd';
    const vp = getChartViewport(opts, {
      deskW: 1080, deskH: 286, deskPadL: 66, deskPadR: quote === 'usd' ? 68 : 28, deskPadT: 34, deskPadB: 36,
      mobH: 244, mobPadT: 36, mobHeader: true
    });
    const w = vp.w;
    const h = vp.h;
    const padL = vp.padL;
    const padR = vp.padR;
    const padT = vp.padT;
    const padB = vp.padB;
    const plotW = vp.plotW;
    const plotH = vp.plotH;
    const baseY = padT + plotH;

    const partialDay = (source && source.sentio_historical && source.sentio_historical.partial_today_utc && source.sentio_historical.partial_today_utc.date_utc) || '';
    const hist = (source && source.defi_deep_dive && source.defi_deep_dive.vusd_peg_history)
      ? source.defi_deep_dive.vusd_peg_history
      : (source || {});
    const rows = (hist.daily_series || []).filter(function (r) {
      return r && r.d && (!partialDay || r.d !== partialDay);
    });

    if (!rows.length) {
      const emptySvg = '<svg class="chart-svg vusd-peg-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="VUSD Peg History Chart"></svg>';
      if (container) container.innerHTML = emptySvg;
      return emptySvg;
    }

    const n = rows.length;
    const incidentDate = hist.incident_date_utc || '2026-08-28';
    const vals = rows.map(function (r) {
      return quote === 'iota' ? Number(r.vusd_in_iota || 0) : Number(r.vusd_in_usd || 0);
    });
    const maxRaw = Math.max.apply(null, vals);
    const steps = vp.ySteps;
    const yMax = quote === 'usd'
      ? Math.max(1.25, Math.ceil((maxRaw * 1.05) * 4) / 4)
      : niceCeilingSteps(Math.max(maxRaw * 1.12, 10), steps);

    function xPos(i) { return n === 1 ? padL + plotW / 2 : padL + (i / (n - 1)) * plotW; }
    function yPos(v) { return padT + (1 - Math.max(0, Math.min(yMax, Number(v || 0))) / yMax) * plotH; }

    let gridSvg = '';
    if (quote === 'usd') {
      const yTicks = vp.mobile ? [0, 0.5, 1.0] : [0, 0.25, 0.5, 0.75, 1.0];
      if (!vp.mobile && yMax > 1.05) yTicks.push(yMax);
      yTicks.forEach(function (v) {
        const y = yPos(v);
        const isZero = v === 0;
        const isPeg = Math.abs(v - 1.0) < 1e-6;
        gridSvg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + y.toFixed(1) + '" stroke="' + (isZero ? '#000000' : isPeg ? '#15803D' : (vp.mobile ? '#E2E2E2' : '#EFEFEF')) + '" stroke-width="' + (isPeg ? '1.3' : '1') + '"' + (isPeg ? ' stroke-dasharray="5 3"' : '') + '/>';
        if (vp.insetY) {
          gridSvg += svgInsetYLabel(padL + 2, y, isPeg ? '$1.00 PEG' : ('$' + v.toFixed(2)), { anchor: 'start', fill: isPeg ? '#15803D' : isZero ? '#000000' : '#52525B', fs: vp.fsAxis, fw: isPeg ? '600' : '' });
        } else {
          gridSvg += '<text x="' + (padL - 10) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="' + (isPeg ? '600' : '400') + '" fill="' + (isPeg ? '#15803D' : isZero ? '#000000' : '#737373') + '">$' + v.toFixed(2) + '</text>';
        }
      });
      if (!vp.mobile) {
        gridSvg += '<text x="' + (padL + 6) + '" y="' + (yPos(1.0) - 5).toFixed(1) + '" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="#15803D">$1.00 PEG</text>';
        gridSvg += '<text x="' + padL + '" y="17" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="#1E40AF">' + escText('VUSD / USD (IOTA/VUSD POOL × BINANCE IOTAUSDT CLOSE)') + '</text>';
      }
    } else {
      for (let t = 0; t <= steps; t++) {
        const v = (yMax / steps) * t;
        const y = yPos(v);
        gridSvg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + y.toFixed(1) + '" stroke="' + (t === 0 ? '#000000' : (vp.mobile ? '#E2E2E2' : '#EFEFEF')) + '" stroke-width="1"/>';
        if (vp.insetY) {
          gridSvg += svgInsetYLabel(padL + 2, y, v.toFixed(v >= 10 ? 0 : 1), { anchor: 'start', fill: t === 0 ? '#000000' : '#52525B', fs: vp.fsAxis });
        } else {
          gridSvg += '<text x="' + (padL - 10) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="11" fill="' + (t === 0 ? '#000000' : '#737373') + '">' + v.toFixed(v >= 10 ? 0 : 1) + '</text>';
        }
      }
      if (!vp.mobile) {
        gridSvg += '<text x="' + padL + '" y="17" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="#1E40AF">' + escText(isDe ? 'VUSD IN IOTA (IOTA PRO 1 VUSD · POOL-KURS)' : 'VUSD IN IOTA (IOTA PER 1 VUSD · POOL RATE)') + '</text>';
      }
    }

    let incIdx = -1;
    let troughIdx = -1;
    let troughRawVal = Infinity;
    const pts = [];
    rows.forEach(function (r, i) {
      const x = xPos(i);
      const v = vals[i];
      pts.push([x, yPos(v)]);
      if (incIdx === -1 && r.d >= incidentDate) incIdx = i;
      if (quote === 'usd' && r.d >= incidentDate && v < troughRawVal) {
        troughRawVal = v;
        troughIdx = i;
      }
    });

    let seriesSvg = '';
    if (quote === 'usd' && incIdx > 0) {
      const prePts = pts.slice(0, incIdx);
      const postPts = pts.slice(Math.max(0, incIdx - 1));
      const prePoly = prePts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
      const postPoly = postPts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
      const postArea = postPts[0][0].toFixed(1) + ',' + baseY.toFixed(1) + ' ' + postPoly + ' ' + postPts[postPts.length - 1][0].toFixed(1) + ',' + baseY.toFixed(1);
      seriesSvg += '<polygon points="' + postArea + '" fill="#B45309" fill-opacity="0.08"/>';
      seriesSvg += '<polyline points="' + prePoly + '" fill="none" stroke="#1E40AF" stroke-width="' + swBoost(1.65, vp) + '"/>';
      seriesSvg += '<polyline points="' + postPoly + '" fill="none" stroke="#B45309" stroke-width="' + swBoost(1.9, vp) + '"/>';
    } else {
      const poly = pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
      const area = pts[0][0].toFixed(1) + ',' + baseY.toFixed(1) + ' ' + poly + ' ' + pts[n - 1][0].toFixed(1) + ',' + baseY.toFixed(1);
      seriesSvg += '<polygon points="' + area + '" fill="#1E40AF" fill-opacity="0.075"/>';
      seriesSvg += '<polyline points="' + poly + '" fill="none" stroke="#1E40AF" stroke-width="' + swBoost(1.85, vp) + '"/>';
    }

    // Prominent AUG 28 INCIDENT vertical dashed Crimson hairline
    if (incIdx >= 0) {
      const ix = pts[incIdx][0];
      seriesSvg += '<line x1="' + ix.toFixed(1) + '" y1="' + padT + '" x2="' + ix.toFixed(1) + '" y2="' + baseY + '" stroke="#DC2626" stroke-width="1.3" stroke-dasharray="4 3"/>';
      if (!vp.mobile) {
        const incLbl = isDe ? '28. AUG VORFALL' : 'AUG 28 INCIDENT';
        const incAnchor = ix > w - 180 ? 'end' : 'start';
        const incLx = incAnchor === 'end' ? ix - 6 : ix + 6;
        seriesSvg += '<text x="' + incLx.toFixed(1) + '" y="' + (padT + 12) + '" text-anchor="' + incAnchor + '" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="#DC2626">' + escText(incLbl) + '</text>';
      }
    }

    // Callouts (pre-depeg avg, trough, latest)
    const lastPt = pts[n - 1];
    const lastColor = quote === 'usd' ? '#B45309' : '#1E40AF';
    seriesSvg += '<rect x="' + (lastPt[0] - 3).toFixed(1) + '" y="' + (lastPt[1] - 3).toFixed(1) + '" width="6" height="6" fill="' + lastColor + '"/>';
    if (quote === 'usd') {
      const preAvg = hist.pre_depeg_avg_usd != null ? Number(hist.pre_depeg_avg_usd) : 0.9912;
      const latestUsd = hist.latest_usd != null ? Number(hist.latest_usd) : vals[n - 1];
      const troughDisp = hist.trough_usd != null ? Number(hist.trough_usd) : troughRawVal;
      if (vp.mobile) {
        seriesSvg += svgMobHeader(vp, 'VUSD / USD', (isDe ? 'AKTUELL $' : 'LATEST $') + latestUsd.toFixed(2), { leftFill: '#1E40AF', rightFill: '#B45309' });
        if (troughIdx >= 0) {
          const tp = pts[troughIdx];
          seriesSvg += '<rect x="' + (tp[0] - 2.6).toFixed(1) + '" y="' + (tp[1] - 2.6).toFixed(1) + '" width="5.2" height="5.2" fill="#DC2626"/>';
        }
      } else {
        seriesSvg += '<text x="' + (w - padR) + '" y="17" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#525252">' + escText((isDe ? 'VOR DEPEG Ø $' : 'PRE-DEPEG AVG $') + preAvg.toFixed(2) + ' · ' + (isDe ? 'TIEF $' : 'TROUGH $') + troughDisp.toFixed(3) + ' · ' + (isDe ? 'AKTUELL $' : 'LATEST $') + latestUsd.toFixed(2)) + '</text>';
        if (troughIdx >= 0) {
          const tp = pts[troughIdx];
          seriesSvg += '<rect x="' + (tp[0] - 2.6).toFixed(1) + '" y="' + (tp[1] - 2.6).toFixed(1) + '" width="5.2" height="5.2" fill="#DC2626"/>';
          seriesSvg += '<text x="' + Math.min(w - padR - 4, tp[0] + 6).toFixed(1) + '" y="' + Math.min(baseY - 4, tp[1] + 3).toFixed(1) + '" font-family="IBM Plex Mono, monospace" font-size="10" fill="#DC2626">' + escText((isDe ? 'TAGESTIEF $' : 'RAW LOW $') + troughRawVal.toFixed(3)) + '</text>';
        }
        const badgeX = lastPt[0] + 7;
        const badgeY = Math.max(padT + 2, Math.min(baseY - 18, lastPt[1] - 9));
        seriesSvg += '<rect x="' + badgeX.toFixed(1) + '" y="' + badgeY.toFixed(1) + '" width="48" height="18" fill="#FFFFFF" stroke="#B45309" stroke-width="1"/>';
        seriesSvg += '<text x="' + (badgeX + 24).toFixed(1) + '" y="' + (badgeY + 12.5).toFixed(1) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="#B45309">$' + latestUsd.toFixed(2) + '</text>';
      }
    } else {
      const latestIota = hist.latest_iota != null ? Number(hist.latest_iota) : vals[n - 1];
      if (vp.mobile) {
        seriesSvg += svgMobHeader(vp, 'VUSD / IOTA', latestIota.toFixed(1) + ' IOTA', { leftFill: '#1E40AF', rightFill: '#111827' });
      } else {
        seriesSvg += '<text x="' + (w - padR) + '" y="17" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="#1E40AF">' + escText((isDe ? 'AKTUELL: ' : 'LATEST: ') + latestIota.toFixed(2) + ' IOTA / VUSD') + '</text>';
      }
    }

    // X-Axis Labels (non-overlapping)
    const xIdx = vp.mobile ? pickMobileXTicks(n, xPos, vp, 78) : pickLabelIndices(n, 7);
    let xSvg = '';
    let lastTickX = -999;
    xIdx.forEach(function (i) {
      const x = xPos(i);
      if (!vp.mobile && x - lastTickX < 74) return;
      lastTickX = x;
      xSvg += '<line x1="' + x.toFixed(1) + '" y1="' + baseY + '" x2="' + x.toFixed(1) + '" y2="' + (baseY + 4) + '" stroke="#000000" stroke-width="1"/>';
      if (vp.mobile) {
        xSvg += svgEdgeSafeXTick(x, h - 8, fmtDateAxis(rows[i].d, true), vp, { fill: '#737373' });
      } else {
        xSvg += '<text x="' + x.toFixed(1) + '" y="' + (h - 10) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="11" fill="#737373">' + fmtDateAxis(rows[i].d, true) + '</text>';
      }
    });

    const bandW = n > 1 ? plotW / (n - 1) : plotW;
    let hitsSvg = '';
    rows.forEach(function (r, i) {
      const x = xPos(i);
      const rx = Math.max(padL, x - bandW / 2);
      const rw = Math.min(w - padR, x + bandW / 2) - rx;
      const pt = pts[i];
      const vUsd = Number(r.vusd_in_usd || 0);
      const vIota = Number(r.vusd_in_iota || 0);
      const tipRows = [
        ['VUSD / USD', '$' + vUsd.toFixed(4), vUsd < 0.9 ? '#B45309' : '#15803D'],
        ['VUSD / IOTA', vIota.toFixed(4) + ' IOTA', '#1E40AF'],
        ['IOTA / USD (Close)', '$' + Number(r.iota_usd || 0).toFixed(4), '#737373'],
        [isDe ? 'Pool-Swaps (Tag)' : 'Daily Pool Swaps', fmtInt(r.swaps || 0), '#000000'],
        [isDe ? 'Tages-Volumen' : 'Daily Volume', fmtUsdExact(r.volume_usd || 0), '#0F766E']
      ];
      hitsSvg +=
        '<g class="chart-hit tip-trigger" data-cx="' + x.toFixed(1) + '" data-tip-title="' + escAttr(formatDateWithWeekday(r.d, lang)) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '">' +
          '<rect x="' + rx.toFixed(2) + '" y="' + padT + '" width="' + Math.max(1.2, rw).toFixed(2) + '" height="' + plotH + '" fill="transparent"/>' +
          '<line class="chart-cursor-line" x1="' + padL + '" y1="' + pt[1].toFixed(1) + '" x2="' + x.toFixed(1) + '" y2="' + pt[1].toFixed(1) + '" stroke="#D4D4D4" stroke-width="1" stroke-dasharray="2 2"/>' +
          '<line class="chart-cursor-line" x1="' + x.toFixed(1) + '" y1="' + padT + '" x2="' + x.toFixed(1) + '" y2="' + baseY + '" stroke="#000000" stroke-width="1" stroke-dasharray="2 2"/>' +
          '<rect class="chart-cursor-line" x="' + (pt[0] - 3.2).toFixed(1) + '" y="' + (pt[1] - 3.2).toFixed(1) + '" width="6.4" height="6.4" fill="' + lastColor + '" stroke="#FFFFFF" stroke-width="1"/>' +
        '</g>';
    });

    const svgHtml =
      '<svg class="chart-svg vusd-peg-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + escAttr(isDe ? 'VUSD Peg Verlauf' : 'VUSD Historical Peg Chart') + '">' +
        gridSvg +
        seriesSvg +
        xSvg +
        hitsSvg +
      '</svg>';

    if (container) container.innerHTML = svgHtml;
    return svgHtml;
  }

  /* ------------------------------------------------------------------------
     9B. All-Time DEX Volume & Cumulative Curve (#defi/pools-finance & #real-markets)
         source: 'pools' (77w Cobalt) | 'real_markets' (85d Teal + v7 cutover)
               | 'combined' (77w stacked Cobalt + Teal) + right-axis Emerald cum line.
         Supports BOTH (containerEl, data, opts) and (data, opts).
     ------------------------------------------------------------------------ */
  function renderAllTimeDexVolumeChart(arg1, arg2, arg3) {
    let container = null;
    let data = null;
    let opts = {};
    if (isDomContainer(arg1)) {
      container = arg1;
      data = arg2;
      opts = arg3 || {};
    } else if (arg1 === null && arg2 && typeof arg2 === 'object') {
      data = arg2;
      opts = arg3 || {};
    } else {
      data = arg1;
      opts = arg2 || {};
    }

    const lang = (opts && opts.lang) || 'en';
    const isDe = lang === 'de';
    const srcMode = (opts && opts.source) || 'pools';
    const vp = getChartViewport(opts, {
      deskW: 1080, deskH: 282, deskPadL: 68, deskPadR: 72, deskPadT: 32, deskPadB: 36,
      mobH: 242, mobPadT: 36, mobHeader: true, dualY: true
    });
    const w = vp.w;
    const h = vp.h;
    const padL = vp.padL;
    const padR = vp.padR;
    const padT = vp.padT;
    const padB = vp.padB;
    const plotW = vp.plotW;
    const plotH = vp.plotH;
    const baseY = padT + plotH;

    const dObj = data || {};
    const partialDay = (dObj.sentio_historical && dObj.sentio_historical.partial_today_utc && dObj.sentio_historical.partial_today_utc.date_utc) || '';
    const poolsObj = (dObj.defi_deep_dive && dObj.defi_deep_dive.pools_finance) || dObj.pools_finance || (dObj.all_time_volume_series ? dObj : {});
    const rmObj = (dObj.sentio_historical && dObj.sentio_historical.real_markets_forensics) || dObj.real_markets_forensics || (dObj.all_time_daily_series ? dObj : {});

    let plotRows = [];
    let isDaily = false;
    if (srcMode === 'real_markets') {
      isDaily = true;
      const rawWinRm = (opts && opts.window != null) ? String(opts.window).toLowerCase() : '';
      const winDaysRm = (opts && opts.windowDays != null && opts.windowDays !== 'all')
        ? Number(opts.windowDays)
        : (rawWinRm === '30d' ? 30 : rawWinRm === '90d' ? 90 : rawWinRm === '180d' ? 180 : null);
      let rmFiltered = (rmObj.all_time_daily_series || []).filter(function (r) {
        return r && r.d && (!partialDay || r.d !== partialDay);
      });
      if (winDaysRm && Number.isFinite(winDaysRm) && winDaysRm > 0 && rmFiltered.length > winDaysRm) {
        rmFiltered = rmFiltered.slice(-winDaysRm);
      }
      let runCum = 0;
      rmFiltered.forEach(function (r) {
        const vol = Number(r.notional_usd || 0);
        runCum += vol;
        plotRows.push({
          date: r.d,
          vol: vol,
          poolsVol: 0,
          rmVol: vol,
          cum: runCum,
          fills: Number(r.fills || 0),
          fee: Number(r.fee_usd || 0),
          bps: Number(r.fee_bps || 0),
          accts: Number(r.active_accounts || 0),
          isV7: Boolean(r.is_v7_cutover)
        });
      });
    } else if (srcMode === 'combined') {
      const byWeek = {};
      (poolsObj.all_time_volume_series || []).forEach(function (r) {
        if (!r || !r.week_utc) return;
        byWeek[r.week_utc] = { date: r.week_utc, poolsVol: Number(r.volume_usd || 0), rmVol: 0, swaps: Number(r.swaps || 0), fills: 0 };
      });
      (rmObj.all_time_weekly_series || []).forEach(function (r) {
        if (!r || !r.week_utc) return;
        if (!byWeek[r.week_utc]) {
          byWeek[r.week_utc] = { date: r.week_utc, poolsVol: 0, rmVol: 0, swaps: 0, fills: 0 };
        }
        byWeek[r.week_utc].rmVol += Number(r.notional_usd || 0);
        byWeek[r.week_utc].fills += Number(r.fills || 0);
      });
      let runCum = 0;
      Object.keys(byWeek).sort().forEach(function (wk) {
        const rec = byWeek[wk];
        const vol = rec.poolsVol + rec.rmVol;
        runCum += vol;
        plotRows.push({
          date: wk,
          vol: vol,
          poolsVol: rec.poolsVol,
          rmVol: rec.rmVol,
          cum: runCum,
          swaps: rec.swaps,
          fills: rec.fills
        });
      });
    } else {
      let runCum = 0;
      (poolsObj.all_time_volume_series || []).forEach(function (r) {
        if (!r || !r.week_utc) return;
        const vol = Number(r.volume_usd || 0);
        runCum += vol;
        plotRows.push({
          date: r.week_utc,
          vol: vol,
          poolsVol: vol,
          rmVol: 0,
          cum: runCum,
          swaps: Number(r.swaps || 0),
          swappers: Number(r.swappers || 0)
        });
      });
    }

    if (!plotRows.length) {
      const emptySvg = '<svg class="chart-svg dex-volume-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="All-Time DEX Volume"></svg>';
      if (container) container.innerHTML = emptySvg;
      return emptySvg;
    }

    const n = plotRows.length;
    let peakIdx = 0;
    let peakVol = 0;
    let v7Idx = -1;
    plotRows.forEach(function (r, i) {
      if (r.vol > peakVol) { peakVol = r.vol; peakIdx = i; }
      if (r.isV7) v7Idx = i;
    });
    const maxCum = plotRows[n - 1].cum || 1;
    const steps = vp.ySteps;
    const yMaxVol = niceCeilingSteps(Math.max(peakVol * 1.14, 10000), steps);
    const yMaxCum = niceCeilingSteps(Math.max(maxCum * 1.08, 10000), steps);

    function xPos(i) { return n === 1 ? padL + plotW / 2 : padL + ((i + 0.5) / n) * plotW; }
    function yVol(v) { return padT + (1 - Math.max(0, Number(v || 0)) / yMaxVol) * plotH; }
    function yCum(v) { return padT + (1 - Math.max(0, Number(v || 0)) / yMaxCum) * plotH; }

    let gridSvg = '';
    for (let t = 0; t <= steps; t++) {
      const vv = (yMaxVol / steps) * t;
      const vc = (yMaxCum / steps) * t;
      const y = yVol(vv);
      const isZ = t === 0;
      gridSvg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + y.toFixed(1) + '" stroke="' + (isZ ? '#000000' : (vp.mobile ? '#E2E2E2' : '#ECECEC')) + '" stroke-width="1"/>';
      if (vp.insetY) {
        gridSvg += svgInsetYLabel(padL + 2, y, fmtUsdAxis(vv), { anchor: 'start', fill: isZ ? '#000000' : (srcMode === 'real_markets' ? '#0F766E' : '#1E40AF'), fs: vp.fsAxis });
        gridSvg += svgInsetYLabel(w - padR - 2, y, fmtUsdAxis(vc), { anchor: 'end', fill: isZ ? '#000000' : '#15803D', fs: vp.fsAxis });
      } else {
        gridSvg += '<text x="' + (padL - 9) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="11" fill="' + (isZ ? '#000000' : srcMode === 'real_markets' ? '#0F766E' : '#1E40AF') + '">' + fmtUsdAxis(vv) + '</text>';
        gridSvg += '<text x="' + (w - padR + 9) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="start" font-family="IBM Plex Mono, monospace" font-size="11" fill="' + (isZ ? '#000000' : '#15803D') + '">' + fmtUsdAxis(vc) + '</text>';
      }
    }

    if (vp.mobile) {
      const leftMob = srcMode === 'real_markets'
        ? (isDe ? '■ VOLUMEN/TAG' : '■ DAILY VOL.')
        : (isDe ? '■ VOLUMEN/WO.' : '■ WEEKLY VOL.');
      const rightMob = (isDe ? '━ KUM. ' : '━ CUM. ') + fmtUsdPeak(maxCum);
      gridSvg += svgMobHeader(vp, leftMob, rightMob, { leftFill: srcMode === 'real_markets' ? '#0F766E' : '#1E40AF', rightFill: '#15803D' });
    } else {
      const leftTitle = srcMode === 'real_markets'
        ? (isDe ? '■ TAGES-VOLUMEN REAL MARKETS (USD · LINKS)' : '■ DAILY REAL MARKETS NOTIONAL (USD · LEFT)')
        : srcMode === 'combined'
          ? (isDe ? '■ POOLS (KOBALT) + REAL MARKETS (TEAL) · WOCHE' : '■ POOLS (COBALT) + REAL MARKETS (TEAL) · WEEKLY')
          : (isDe ? '■ WOCHEN-VOLUMEN POOLS FINANCE (USD · LINKS)' : '■ WEEKLY POOLS FINANCE VOLUME (USD · LEFT)');
      const rightTitle = isDe ? '━ KUMULIERTES VOLUMEN (USD · RECHTS)' : '━ CUMULATIVE VOLUME (USD · RIGHT)';
      gridSvg += '<text x="' + padL + '" y="17" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="' + (srcMode === 'real_markets' ? '#0F766E' : '#1E40AF') + '">' + escText(leftTitle) + '</text>';
      gridSvg += '<text x="' + (w - padR) + '" y="17" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="#15803D">' + escText(rightTitle) + '</text>';
    }

    const slotW = plotW / n;
    const barW = vp.mobile ? Math.max(1.8, Math.min(14, slotW * 0.72)) : Math.max(3, Math.min(18, slotW * 0.68));
    let barsSvg = '';
    const cumPts = [];
    plotRows.forEach(function (r, i) {
      const cx = xPos(i);
      if (srcMode === 'combined') {
        const yP = yVol(r.poolsVol);
        const yTot = yVol(r.vol);
        if (r.poolsVol > 0) {
          barsSvg += '<rect x="' + (cx - barW / 2).toFixed(1) + '" y="' + yP.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + Math.max(1.2, baseY - yP).toFixed(1) + '" fill="#1E40AF" fill-opacity="0.72"/>';
        }
        if (r.rmVol > 0) {
          barsSvg += '<rect x="' + (cx - barW / 2).toFixed(1) + '" y="' + yTot.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + Math.max(1.2, yP - yTot).toFixed(1) + '" fill="#0F766E" fill-opacity="0.78"/>';
        }
      } else {
        const col = srcMode === 'real_markets' ? '#0F766E' : '#1E40AF';
        const yt = yVol(r.vol);
        if (r.vol > 0) {
          barsSvg += '<rect x="' + (cx - barW / 2).toFixed(1) + '" y="' + yt.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + Math.max(1.2, baseY - yt).toFixed(1) + '" fill="' + col + '" fill-opacity="0.65"/>';
        }
      }
      cumPts.push([cx, yCum(r.cum)]);
    });

    const cumPoly = cumPts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    const lastCum = cumPts[n - 1];
    let overlaySvg =
      '<polyline points="' + cumPoly + '" fill="none" stroke="#15803D" stroke-width="' + swBoost(2.1, vp) + '"/>' +
      '<rect x="' + (lastCum[0] - 3).toFixed(1) + '" y="' + (lastCum[1] - 3).toFixed(1) + '" width="6" height="6" fill="#15803D"/>';

    // Highlight Dec 17 v7 cutover on real_markets OR peak week on pools
    if (srcMode === 'real_markets' && v7Idx >= 0) {
      const vx = xPos(v7Idx);
      overlaySvg += '<line x1="' + vx.toFixed(1) + '" y1="' + padT + '" x2="' + vx.toFixed(1) + '" y2="' + baseY + '" stroke="#B45309" stroke-width="1.3" stroke-dasharray="4 3"/>';
      if (!vp.mobile) {
        overlaySvg += '<text x="' + (vx - 6).toFixed(1) + '" y="' + (padT + 13) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="#B45309">' + escText(isDe ? '17. DEZ v7 UMSTELLUNG →' : 'DEC 17 v7 CUTOVER →') + '</text>';
      }
    } else if (!vp.mobile && peakVol > 0) {
      const px = xPos(peakIdx);
      const py = yVol(peakVol);
      const pAnc = px > w - 210 ? 'end' : px < padL + 140 ? 'start' : 'middle';
      overlaySvg += '<text x="' + px.toFixed(1) + '" y="' + Math.max(padT + 11, py - 6).toFixed(1) + '" text-anchor="' + pAnc + '" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="#000000">PEAK ' + fmtUsdPeak(peakVol) + ' (' + escText(plotRows[peakIdx].date) + ')</text>';
    }

    const xIdx = vp.mobile ? pickMobileXTicks(n, xPos, vp, 76) : pickLabelIndices(n, 7);
    let xSvg = '';
    let lastTickX = -999;
    xIdx.forEach(function (i) {
      const x = xPos(i);
      if (!vp.mobile && x - lastTickX < 74) return;
      lastTickX = x;
      xSvg += '<line x1="' + x.toFixed(1) + '" y1="' + baseY + '" x2="' + x.toFixed(1) + '" y2="' + (baseY + 4) + '" stroke="#000000" stroke-width="1"/>';
      if (vp.mobile) {
        xSvg += svgEdgeSafeXTick(x, h - 8, fmtDateAxis(plotRows[i].date, !isDaily), vp, { fill: '#737373' });
      } else {
        xSvg += '<text x="' + x.toFixed(1) + '" y="' + (h - 10) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="11" fill="#737373">' + fmtDateAxis(plotRows[i].date, !isDaily) + '</text>';
      }
    });

    let hitsSvg = '';
    plotRows.forEach(function (r, i) {
      const cx = xPos(i);
      const rx = Math.max(padL, cx - slotW / 2);
      const rw = Math.min(w - padR, cx + slotW / 2) - rx;
      const tipTitle = isDaily
        ? (formatDateWithWeekday(r.date, lang) + (r.isV7 ? ' · v7 CUTOVER' : ''))
        : ((isDe ? 'Woche ab ' : 'Week of ') + r.date + ' · UTC');
      let tipRows;
      if (srcMode === 'real_markets') {
        tipRows = [
          [isDe ? 'Tages-Notional' : 'Daily Notional Volume', fmtUsdExact(r.vol), '#0F766E'],
          [isDe ? 'Kumuliertes Volumen' : 'Cumulative Notional', fmtUsdExact(r.cum), '#15803D'],
          [isDe ? 'Fills / Aktive Konten' : 'Fills / Active Accounts', fmtInt(r.fills) + ' / ' + fmtInt(r.accts), '#000000'],
          [isDe ? 'Gebühren (USD / bps)' : 'Trade Fees (USD / bps)', '$' + r.fee.toFixed(2) + ' (' + r.bps.toFixed(2) + ' bps)', '#B45309']
        ];
      } else if (srcMode === 'combined') {
        tipRows = [
          ['Pools Finance (Woche)', fmtUsdExact(r.poolsVol), '#1E40AF'],
          ['REAL Markets (Woche)', fmtUsdExact(r.rmVol), '#0F766E'],
          [isDe ? 'Kombiniert (Woche)' : 'Combined Weekly', fmtUsdExact(r.vol), '#000000'],
          [isDe ? 'Kumuliert Gesamt' : 'Combined Cumulative', fmtUsdExact(r.cum), '#15803D']
        ];
      } else {
        tipRows = [
          [isDe ? 'Wochen-Volumen' : 'Weekly Swap Volume', fmtUsdExact(r.vol), '#1E40AF'],
          [isDe ? 'Kumuliertes Volumen' : 'Cumulative Volume', fmtUsdExact(r.cum), '#15803D'],
          [isDe ? 'Swaps / Swapper' : 'Swaps / Unique Swappers', fmtInt(r.swaps) + ' / ' + fmtInt(r.swappers), '#4A4A4A']
        ];
      }
      hitsSvg +=
        '<g class="chart-hit tip-trigger" data-cx="' + cx.toFixed(1) + '" data-tip-title="' + escAttr(tipTitle) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '">' +
          '<rect x="' + rx.toFixed(2) + '" y="' + padT + '" width="' + Math.max(1.5, rw).toFixed(2) + '" height="' + plotH + '" fill="transparent"/>' +
          '<line class="chart-cursor-line" x1="' + padL + '" y1="' + cumPts[i][1].toFixed(1) + '" x2="' + cx.toFixed(1) + '" y2="' + cumPts[i][1].toFixed(1) + '" stroke="#D4D4D4" stroke-width="1" stroke-dasharray="2 2"/>' +
          '<line class="chart-cursor-line" x1="' + cx.toFixed(1) + '" y1="' + padT + '" x2="' + cx.toFixed(1) + '" y2="' + baseY + '" stroke="#000000" stroke-width="1" stroke-dasharray="2 2"/>' +
          '<rect class="chart-cursor-line" x="' + (cumPts[i][0] - 3.2).toFixed(1) + '" y="' + (cumPts[i][1] - 3.2).toFixed(1) + '" width="6.4" height="6.4" fill="#15803D" stroke="#FFFFFF" stroke-width="1"/>' +
        '</g>';
    });

    const svgHtml =
      '<svg class="chart-svg dex-volume-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + escAttr(isDe ? 'All-Time DEX Handelsvolumen' : 'All-Time DEX Volume Chart') + '">' +
        gridSvg +
        barsSvg +
        overlaySvg +
        xSvg +
        hitsSvg +
      '</svg>';

    if (container) container.innerHTML = svgHtml;
    return svgHtml;
  }

  /* ------------------------------------------------------------------------
     9C. REAL Markets Horizontal Coin Ranking Chart (#real-markets)
         metric: 'volume' (notional_usd) | 'fills' | 'fees' (fee_usd)
         Ranks all 13 primary perpetual markets, highlights NVDA-USDT Day-1.
         Supports BOTH (containerEl, marketsBreakdown, opts) and (marketsBreakdown, opts).
     ------------------------------------------------------------------------ */
  function renderRealMarketsCoinChart(arg1, arg2, arg3) {
    let container = null;
    let source = null;
    let opts = {};
    if (isDomContainer(arg1)) {
      container = arg1;
      source = arg2;
      opts = arg3 || {};
    } else if (arg1 === null && arg2 != null) {
      source = arg2;
      opts = arg3 || {};
    } else {
      source = arg1;
      opts = arg2 || {};
    }

    const lang = (opts && opts.lang) || 'en';
    const isDe = lang === 'de';
    const metric = (opts && (opts.metric === 'fills' || opts.metric === 'fees')) ? opts.metric : 'volume';
    const vp = getChartViewport(opts, { deskW: 1080, mobInsetY: false });

    let allMarkets = Array.isArray(source)
      ? source
      : (source && source.sentio_historical && source.sentio_historical.real_markets_forensics && source.sentio_historical.real_markets_forensics.markets_breakdown) ||
        (source && source.markets_breakdown) || [];

    const primary = allMarkets.filter(function (m) { return m && m.instance !== 'secondary_staging'; });
    const staging = allMarkets.filter(function (m) { return m && m.instance === 'secondary_staging'; });

    function getVal(m) {
      if (metric === 'fills') return Number(m.fills || 0);
      if (metric === 'fees') return Number(m.fee_usd || 0);
      return Number(m.notional_usd || 0);
    }

    const sorted = primary.slice().sort(function (a, b) { return getVal(b) - getVal(a); });
    const n = sorted.length;
    const w = vp.w;
    const rowH = vp.mobile ? 44 : 26;
    const padL = vp.mobile ? 8 : 118;
    const padR = vp.mobile ? 8 : 148;
    const padT = vp.mobile ? 30 : 30;
    const padB = staging.length ? 30 : (vp.mobile ? 12 : 18);
    const h = padT + Math.max(1, n) * rowH + padB;
    const barMaxW = w - padL - padR;

    if (!n) {
      const emptySvg = '<svg class="chart-svg rm-coins-svg" viewBox="0 0 ' + w + ' 160" role="img" aria-label="REAL Markets Coin Breakdown"></svg>';
      if (container) container.innerHTML = emptySvg;
      return emptySvg;
    }

    const maxVal = Math.max.apply(null, sorted.map(getVal).concat([1]));
    const totVal = sorted.reduce(function (acc, m) { return acc + getVal(m); }, 0) || 1;

    const metricHead = metric === 'fills'
      ? (isDe ? 'FILLS NACH MARKT (13 PRIMÄRMÄRKTE)' : 'ALL-TIME FILLS BY MARKET (13 PRIMARY PERPS)')
      : metric === 'fees'
        ? (isDe ? 'HANDELSGEBÜHREN IN USD (13 PRIMÄRMÄRKTE)' : 'ALL-TIME TRADE FEES IN USD (13 PRIMARY PERPS)')
        : (isDe ? 'NOTIONAL-VOLUMEN IN USD (13 PRIMÄRMÄRKTE)' : 'ALL-TIME NOTIONAL VOLUME IN USD (13 PRIMARY PERPS)');

    let svg = '';
    if (vp.mobile) {
      const mobHead = metric === 'fills'
        ? (isDe ? 'FILLS (13 MÄRKTE)' : 'FILLS (13 PERPS)')
        : metric === 'fees'
          ? (isDe ? 'GEBÜHREN USD' : 'FEES USD')
          : (isDe ? 'VOLUMEN USD' : 'NOTIONAL USD');
      svg += svgMobHeader(vp, mobHead, isDe ? 'WERT · %' : 'VALUE · %', { y: 15, leftFill: '#000000', rightFill: '#737373' });
      svg += '<line x1="' + padL + '" y1="' + (padT - 6) + '" x2="' + (w - padR) + '" y2="' + (padT - 6) + '" stroke="#000000" stroke-width="1"/>';
    } else {
      svg +=
        '<text x="' + padL + '" y="16" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" letter-spacing="0.04em" fill="#000000">' + escText(metricHead) + '</text>' +
        '<text x="' + (w - 16) + '" y="16" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#737373">' + escText(isDe ? 'WERT · ANTEIL' : 'VALUE · SHARE') + '</text>' +
        '<line x1="' + padL + '" y1="' + (padT - 5) + '" x2="' + (w - 16) + '" y2="' + (padT - 5) + '" stroke="#000000" stroke-width="1"/>';
    }

    sorted.forEach(function (m, i) {
      const y = padT + i * rowH;
      const cy = y + rowH / 2;
      const val = getVal(m);
      const pct = (val / totVal) * 100;
      const bw = val > 0 ? Math.max(3, (val / maxVal) * barMaxW) : 0;
      const isNvda = String(m.symbol || '').toUpperCase().indexOf('NVDA') !== -1;
      const barColor = isNvda ? '#15803D' : (metric === 'fees' ? '#B45309' : metric === 'fills' ? '#1E40AF' : '#0F766E');

      const valLabel = metric === 'fills'
        ? fmtCompactAxis(val)
        : metric === 'fees'
          ? ('$' + (val >= 1000 ? fmtInt(val) : val.toFixed(2)))
          : fmtUsdPeak(val);
      const shareStr = pct < 0.1 ? '<0.1%' : pct.toFixed(1) + '%';

      const tipRows = [
        [isDe ? 'Notional-Volumen' : 'Notional Volume', fmtUsdExact(m.notional_usd || 0) + ' (' + Number(m.vol_share_pct || 0).toFixed(2) + '%)', '#0F766E'],
        [isDe ? 'Fills / Trade-TXs' : 'Fills / Trade TXs', fmtInt(m.fills || 0) + ' / ' + fmtInt(m.trade_txs || 0), '#1E40AF'],
        [isDe ? 'Gebühren / Eff. bps' : 'Fees / Eff. Fee bps', '$' + Number(m.fee_usd || 0).toFixed(2) + ' (' + Number(m.eff_fee_bps || 0).toFixed(2) + ' bps)', '#B45309'],
        [isDe ? 'Ø Trade-Größe' : 'Avg Trade Size', fmtUsdExact(m.avg_trade_usd || 0), '#000000'],
        [isDe ? 'Aktive Konten / Liqs' : 'Unique Accounts / Liqs', fmtInt(m.unique_accounts || 0) + ' / ' + fmtInt(m.liq_fills || 0), '#4A4A4A']
      ];
      const tipNote = isNvda
        ? (isDe ? 'Neu gestartet (RWA-Aktien-Perp): $285,8k Tag-1-Volumen.' : 'Newly launched RWA equity perp: $285.8k Day-1 volume.')
        : ((m.first_seen_utc ? String(m.first_seen_utc).slice(0, 10) : '') + ' → ' + (m.last_seen_utc ? String(m.last_seen_utc).slice(0, 10) : ''));

      if (vp.mobile) {
        const symLbl = isNvda ? (m.symbol + ' ★') : String(m.symbol || '');
        svg +=
          '<g class="chart-hit tip-trigger" data-cy="' + cy.toFixed(1) + '" data-tip-title="' + escAttr(m.symbol + ' · REAL Markets Primary') + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '" data-tip-note="' + escAttr(tipNote) + '">' +
            '<rect x="0" y="' + y + '" width="' + w + '" height="' + rowH + '" fill="transparent"/>' +
            '<rect class="chart-cursor-line" x="2" y="' + (y + 1) + '" width="' + (w - 4) + '" height="' + (rowH - 2) + '" fill="#1E40AF" fill-opacity="0.05" stroke="#E2E2E2" stroke-width="1"/>' +
            '<line x1="' + padL + '" y1="' + (y + rowH) + '" x2="' + (w - padR) + '" y2="' + (y + rowH) + '" stroke="#EFEFEF" stroke-width="1"/>' +
            '<text x="' + padL + '" y="' + (y + 16) + '" text-anchor="start" font-family="IBM Plex Mono, monospace" font-size="11.5" font-weight="' + (isNvda || i < 3 ? '600' : '500') + '" fill="' + (isNvda ? '#15803D' : '#000000') + '">' + escText(truncText(symLbl, 16)) + '</text>' +
            '<text x="' + (w - padR) + '" y="' + (y + 16) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="11.5" font-weight="500" fill="#000000">' + escText(valLabel) + ' <tspan fill="#52525B" font-weight="400">(' + shareStr + ')</tspan></text>' +
            '<rect x="' + padL + '" y="' + (y + 24) + '" width="' + barMaxW + '" height="10" fill="#F4F4F5"/>' +
            '<rect x="' + padL + '" y="' + (y + 24) + '" width="' + bw.toFixed(1) + '" height="10" fill="' + barColor + '" fill-opacity="' + (isNvda ? '0.92' : '0.82') + '"/>' +
          '</g>';
      } else {
        svg +=
          '<g class="chart-hit tip-trigger" data-cy="' + cy.toFixed(1) + '" data-tip-title="' + escAttr(m.symbol + ' · REAL Markets Primary') + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '" data-tip-note="' + escAttr(tipNote) + '">' +
            '<rect x="0" y="' + y + '" width="' + w + '" height="' + rowH + '" fill="transparent"/>' +
            '<rect class="chart-cursor-line" x="0" y="' + y + '" width="' + w + '" height="' + rowH + '" fill="#1E40AF" fill-opacity="0.04"/>' +
            '<line x1="' + padL + '" y1="' + (y + rowH) + '" x2="' + (w - 16) + '" y2="' + (y + rowH) + '" stroke="#F2F2F2" stroke-width="1"/>' +
            '<text x="' + (padL - 10) + '" y="' + (y + 16.5) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="' + (isNvda || i < 3 ? '600' : '400') + '" fill="' + (isNvda ? '#15803D' : '#000000') + '">' + escText(m.symbol) + '</text>' +
            '<rect x="' + padL + '" y="' + (y + 5) + '" width="' + barMaxW + '" height="15" fill="#FAFAFA"/>' +
            '<rect x="' + padL + '" y="' + (y + 5) + '" width="' + bw.toFixed(1) + '" height="15" fill="' + barColor + '" fill-opacity="' + (isNvda ? '0.9' : '0.78') + '"/>' +
            (isNvda ? '<text x="' + (padL + bw + 8).toFixed(1) + '" y="' + (y + 16) + '" font-family="IBM Plex Mono, monospace" font-size="10" font-weight="600" fill="#15803D">' + escText(isDe ? 'NEU · TAG-1 RWA $285,8K' : 'NEW · DAY-1 RWA $285.8K') + '</text>' : '') +
            '<text x="' + (w - 16) + '" y="' + (y + 16.5) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="500" fill="#000000">' + escText(valLabel) + ' <tspan fill="#737373" font-weight="400">(' + shareStr + ')</tspan></text>' +
          '</g>';
      }
    });

    if (staging.length) {
      const stg = staging[0];
      const stgTxt = vp.mobile
        ? truncText((isDe ? 'Staging getrennt: ' : 'Staging excl.: ') + stg.symbol + ' (' + fmtInt(stg.fills || 0) + ')', Math.floor(barMaxW / 7))
        : (isDe
          ? ('Hinweis: Secondary Staging (' + stg.symbol + ', ' + fmtInt(stg.fills || 0) + ' Test-Fills, $0 Gebühren) getrennt ausgewiesen.')
          : ('Note: Secondary staging instance (' + stg.symbol + ', ' + fmtInt(stg.fills || 0) + ' staging fills, $0 fees) excluded from primary ranking.'));
      svg += '<text x="' + padL + '" y="' + (h - 9) + '" font-family="Courier Prime, monospace" font-size="' + (vp.mobile ? '11.5' : '10.5') + '" fill="#737373">' + escText(stgTxt) + '</text>';
    }

    const svgHtml =
      '<svg class="chart-svg rm-coins-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + escAttr(isDe ? 'REAL Markets Markt-Ranking' : 'REAL Markets Coin Ranking Chart') + '">' +
        svg +
      '</svg>';

    if (container) container.innerHTML = svgHtml;
    return svgHtml;
  }

  /* ------------------------------------------------------------------------
     9D. LST Exchange Rate Appreciation & Cumulative Net Staked IOTA Flow (#defi/lst-staking)
         mode: 'rate' (stIOTA / vIOTA / IDUNN / BALDUR exchange rates vs 1.0000)
             | 'tvl'  (cumulative net staked IOTA flow highlighting Swirl Nov-Dec exit)
         Supports BOTH (containerEl, lstAnalytics, opts) and (lstAnalytics, opts).
     ------------------------------------------------------------------------ */
  function renderLstExchangeRateChart(arg1, arg2, arg3) {
    let container = null;
    let source = null;
    let opts = {};
    if (isDomContainer(arg1)) {
      container = arg1;
      source = arg2;
      opts = arg3 || {};
    } else if (arg1 === null && arg2 && typeof arg2 === 'object') {
      source = arg2;
      opts = arg3 || {};
    } else {
      source = arg1;
      opts = arg2 || {};
    }

    const lang = (opts && opts.lang) || 'en';
    const isDe = lang === 'de';
    const mode = (opts && opts.mode === 'tvl') ? 'tvl' : 'rate';
    const winMode = (opts && opts.window === 'recent') ? 'recent' : 'all';
    const zoomCutoff = '2026-11-01';
    const vp = getChartViewport(opts, {
      deskW: 1080, deskH: 286, deskPadL: 68, deskPadR: 152, deskPadT: 32, deskPadB: 36,
      mobH: 248, mobPadT: 36, mobHeader: true
    });
    const w = vp.w;
    const h = vp.h;
    const padL = vp.padL;
    const padR = vp.padR;
    const padT = vp.padT;
    const padB = vp.padB;
    const plotW = vp.plotW;
    const plotH = vp.plotH;
    const baseY = padT + plotH;

    const partialDay = (source && source.sentio_historical && source.sentio_historical.partial_today_utc && source.sentio_historical.partial_today_utc.date_utc) || '';
    const lst = (source && source.defi_deep_dive && source.defi_deep_dive.lst_staking_analytics)
      ? source.defi_deep_dive.lst_staking_analytics
      : (source || {});
    const dr = lst.daily_exchange_rates || {};

    const seriesDefs = [
      { key: 'swirl', label: 'stIOTA (Swirl)', short: 'stIOTA', color: '#B45309' },
      { key: 'tokenlabs', label: 'vIOTA (TokenLabs)', short: 'vIOTA', color: '#1E40AF' },
      { key: 'idunn', label: 'IDUNN (Idunn)', short: 'IDUNN', color: '#15803D' },
      { key: 'baldur', label: 'BALDUR (Idunn)', short: 'BALDUR', color: '#0F766E' }
    ];

    const dateSet = new Set();
    const byKeyDate = {};
    seriesDefs.forEach(function (sd) {
      byKeyDate[sd.key] = {};
      let runCum = 0;
      let runRecent = 0;
      (dr[sd.key] || []).filter(function (r) {
        return r && r.d && (!partialDay || r.d !== partialDay);
      }).forEach(function (r) {
        const net = r.net_iota != null ? Number(r.net_iota || 0) : null;
        if (net != null) {
          runCum += net;
          if (r.d >= zoomCutoff) runRecent += net;
        }
        if (winMode === 'recent' && r.d < zoomCutoff) return;
        dateSet.add(r.d);
        byKeyDate[sd.key][r.d] = {
          rate: Number(r.rate || 1),
          staked_iota: r.staked_iota != null ? Number(r.staked_iota) : null,
          unstaked_iota: r.unstaked_iota != null ? Number(r.unstaked_iota) : null,
          net_iota: net,
          cum_net_iota: net != null ? runCum : null,
          recent_net_iota: net != null ? runRecent : null
        };
      });
    });

    const dates = Array.from(dateSet).sort();
    const n = dates.length;
    if (!n) {
      const emptySvg = '<svg class="chart-svg lst-rate-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="LST Exchange Rate Chart"></svg>';
      if (container) container.innerHTML = emptySvg;
      return emptySvg;
    }

    function xPos(i) { return n === 1 ? padL + plotW / 2 : padL + (i / (n - 1)) * plotW; }

    function resolveRightBadges(list) {
      if (!vp.showRightBadgeLane) return '';
      list.sort(function (a, b) { return a.naturalY - b.naturalY; });
      const minGap = 21;
      const minY = padT + 10;
      const maxY = baseY - 10;
      list.forEach(function (b) { b.y = Math.max(minY, Math.min(maxY, b.naturalY)); });
      for (let bi = 1; bi < list.length; bi++) {
        if (list[bi].y < list[bi - 1].y + minGap) list[bi].y = list[bi - 1].y + minGap;
      }
      if (list.length && list[list.length - 1].y > maxY) {
        list[list.length - 1].y = maxY;
        for (let bi = list.length - 2; bi >= 0; bi--) {
          if (list[bi].y > list[bi + 1].y - minGap) list[bi].y = Math.max(minY, list[bi + 1].y - minGap);
        }
      }
      const badgeX = w - padR + 10;
      const badgeW = padR - 16;
      let out = '';
      list.forEach(function (b) {
        out += '<line x1="' + (b.endX + 3).toFixed(1) + '" y1="' + b.naturalY.toFixed(1) + '" x2="' + (badgeX - 2).toFixed(1) + '" y2="' + b.y.toFixed(1) + '" stroke="' + b.color + '" stroke-width="1" stroke-opacity="0.65"/>';
        out += '<rect x="' + badgeX + '" y="' + (b.y - 9).toFixed(1) + '" width="' + badgeW + '" height="18" fill="#FFFFFF" stroke="' + b.color + '" stroke-width="1"/>';
        out += '<text x="' + (badgeX + 6) + '" y="' + (b.y + 3.2).toFixed(1) + '" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="' + b.color + '">' + escText(b.label) + '</text>';
      });
      return out;
    }

    /* ----- MODE 1: EXCHANGE RATE APPRECIATION ----- */
    if (mode === 'rate') {
      let maxRate = 1.05;
      seriesDefs.forEach(function (sd) {
        Object.keys(byKeyDate[sd.key]).forEach(function (d) {
          const r = byKeyDate[sd.key][d].rate;
          if (r > maxRate) maxRate = r;
        });
      });
      const yMin = 0.99;
      const yMax = Math.max(1.22, Math.ceil((maxRate + 0.01) * 20) / 20);
      function yPos(v) { return padT + (1 - (Number(v) - yMin) / (yMax - yMin)) * plotH; }

      const steps = vp.ySteps;
      let gridSvg = '';
      for (let t = 0; t <= steps; t++) {
        const v = yMin + ((yMax - yMin) / steps) * t;
        const y = yPos(v);
        gridSvg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + y.toFixed(1) + '" stroke="' + (t === 0 ? '#000000' : (vp.mobile ? '#E2E2E2' : '#EFEFEF')) + '" stroke-width="1"/>';
        if (vp.insetY) {
          gridSvg += svgInsetYLabel(padL + 2, y, v.toFixed(3), { anchor: 'start', fill: t === 0 ? '#000000' : '#52525B', fs: vp.fsAxis });
        } else {
          gridSvg += '<text x="' + (padL - 10) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="11" fill="#737373">' + v.toFixed(3) + '</text>';
        }
      }
      const yPar = yPos(1.0);
      gridSvg += '<line x1="' + padL + '" y1="' + yPar.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + yPar.toFixed(1) + '" stroke="#737373" stroke-width="1" stroke-dasharray="4 3"/>';
      if (vp.mobile) {
        gridSvg += svgMobHeader(vp, isDe ? 'IOTA PRO 1 LST' : 'IOTA PER 1 LST', 'PAR 1.000', { leftFill: '#000000', rightFill: '#52525B' });
      } else {
        gridSvg += '<text x="' + (padL + 6) + '" y="' + (yPar - 4).toFixed(1) + '" font-family="IBM Plex Mono, monospace" font-size="10" fill="#737373">' + escText(isDe ? '1,0000 IOTA PAR' : '1.0000 IOTA PAR') + '</text>';
        gridSvg += '<text x="' + padL + '" y="17" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="#000000">' + escText(isDe ? 'LST WECHSELKURS-WACHSTUM (IOTA PRO 1 LST)' : 'LST EXCHANGE RATE APPRECIATION (IOTA PER 1 LST)') + '</text>';
      }

      let seriesSvg = '';
      const rawBadges = [];
      seriesDefs.forEach(function (sd) {
        const pts = [];
        let lastVal = null;
        dates.forEach(function (d, i) {
          const rec = byKeyDate[sd.key][d];
          if (rec) {
            pts.push([xPos(i), yPos(rec.rate)]);
            lastVal = rec.rate;
          }
        });
        if (!pts.length) return;
        const poly = pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
        if (pts.length > 1) {
          seriesSvg += '<polyline points="' + poly + '" fill="none" stroke="' + sd.color + '" stroke-width="' + swBoost(2, vp) + '"/>';
        }
        const lp = pts[pts.length - 1];
        seriesSvg += '<rect x="' + (lp[0] - 3).toFixed(1) + '" y="' + (lp[1] - 3).toFixed(1) + '" width="6" height="6" fill="' + sd.color + '"/>';
        rawBadges.push({
          naturalY: lp[1],
          endX: lp[0],
          label: sd.short + ' ' + lastVal.toFixed(4),
          color: sd.color
        });
      });

      seriesSvg += resolveRightBadges(rawBadges);

      const xIdx = vp.mobile ? pickMobileXTicks(n, xPos, vp, 76) : pickLabelIndices(n, 7);
      let xSvg = '';
      let lastTickX = -999;
      xIdx.forEach(function (i) {
        const x = xPos(i);
        if (!vp.mobile && x - lastTickX < 74) return;
        lastTickX = x;
        xSvg += '<line x1="' + x.toFixed(1) + '" y1="' + baseY + '" x2="' + x.toFixed(1) + '" y2="' + (baseY + 4) + '" stroke="#000000" stroke-width="1"/>';
        if (vp.mobile) {
          xSvg += svgEdgeSafeXTick(x, h - 8, fmtDateAxis(dates[i], winMode === 'all'), vp, { fill: '#737373' });
        } else {
          xSvg += '<text x="' + x.toFixed(1) + '" y="' + (h - 10) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="11" fill="#737373">' + fmtDateAxis(dates[i], winMode === 'all') + '</text>';
        }
      });

      const bandW = n > 1 ? plotW / (n - 1) : plotW;
      let hitsSvg = '';
      dates.forEach(function (d, i) {
        const x = xPos(i);
        const rx = Math.max(padL, x - bandW / 2);
        const rw = Math.min(w - padR, x + bandW / 2) - rx;
        const tipRows = [];
        let primaryY = yPar;
        seriesDefs.forEach(function (sd) {
          const rec = byKeyDate[sd.key][d];
          if (!rec) return;
          if (sd.key === 'swirl') primaryY = yPos(rec.rate);
          tipRows.push([sd.label, rec.rate.toFixed(6) + ' IOTA', sd.color]);
          if (rec.net_iota != null && (rec.staked_iota || rec.unstaked_iota)) {
            tipRows.push(['  ' + sd.short + (isDe ? ' Netto-Fluss' : ' Net Flow'), fmtSignedIota(rec.net_iota, 0), rec.net_iota >= 0 ? '#15803D' : '#DC2626']);
          }
        });
        hitsSvg +=
          '<g class="chart-hit tip-trigger" data-cx="' + x.toFixed(1) + '" data-tip-title="' + escAttr(formatDateWithWeekday(d, lang)) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '">' +
            '<rect x="' + rx.toFixed(2) + '" y="' + padT + '" width="' + Math.max(1.2, rw).toFixed(2) + '" height="' + plotH + '" fill="transparent"/>' +
            '<line class="chart-cursor-line" x1="' + padL + '" y1="' + primaryY.toFixed(1) + '" x2="' + x.toFixed(1) + '" y2="' + primaryY.toFixed(1) + '" stroke="#D4D4D4" stroke-width="1" stroke-dasharray="2 2"/>' +
            '<line class="chart-cursor-line" x1="' + x.toFixed(1) + '" y1="' + padT + '" x2="' + x.toFixed(1) + '" y2="' + baseY + '" stroke="#000000" stroke-width="1" stroke-dasharray="2 2"/>' +
          '</g>';
      });

      const svgHtml =
        '<svg class="chart-svg lst-rate-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + escAttr(isDe ? 'LST Wechselkurs-Verlauf' : 'LST Exchange Rate Appreciation') + '">' +
          gridSvg +
          seriesSvg +
          xSvg +
          hitsSvg +
        '</svg>';
      if (container) container.innerHTML = svgHtml;
      return svgHtml;
    }

    /* ----- MODE 2: ALL 4 LSTs NET STAKED IOTA FLOW (All Time | Nov-Dec Zoom) ----- */
    const flowField = winMode === 'recent' ? 'recent_net_iota' : 'cum_net_iota';
    let minCum = 0;
    let maxCum = 1000000;
    seriesDefs.forEach(function (sd) {
      Object.keys(byKeyDate[sd.key]).forEach(function (d) {
        const c = byKeyDate[sd.key][d][flowField];
        if (c != null) {
          if (c < minCum) minCum = c;
          if (c > maxCum) maxCum = c;
        }
      });
    });
    const yPosMax = niceCeilingDiv4(Math.max(maxCum * 1.15, 5000000));
    const yNegMin = minCum < 0 ? -niceCeiling(Math.abs(minCum) * 1.14) : 0;
    const span = (yPosMax - yNegMin) || 1;
    function yFlow(v) { return padT + (1 - (Number(v || 0) - yNegMin) / span) * plotH; }

    let gridSvg = '';
    const zeroY = yFlow(0);
    const yTickVals = [yPosMax, yPosMax * 0.5, 0];
    if (yNegMin < 0) {
      if (!vp.mobile && Math.abs(yNegMin) >= yPosMax * 0.6) yTickVals.push(yNegMin * 0.5);
      yTickVals.push(yNegMin);
    }
    const drawnTickYs = [];
    yTickVals.forEach(function (v) {
      const y = yFlow(v);
      const isZ = v === 0;
      gridSvg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + y.toFixed(1) + '" stroke="' + (isZ ? '#000000' : (vp.mobile ? '#E2E2E2' : '#ECECEC')) + '" stroke-width="1"/>';
      if (vp.insetY) {
        const tooClose = !isZ && drawnTickYs.some(function (py) { return Math.abs(py - y) < 20; });
        if (!tooClose) {
          gridSvg += svgInsetYLabel(padL + 2, y, fmtSignedAxis(v), { anchor: 'start', fill: isZ ? '#000000' : '#52525B', fs: vp.fsAxis });
          drawnTickYs.push(y);
        }
      } else {
        gridSvg += '<text x="' + (padL - 10) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="11" fill="' + (isZ ? '#000000' : '#737373') + '">' + fmtSignedAxis(v) + '</text>';
      }
    });
    if (vp.mobile) {
      gridSvg += svgMobHeader(
        vp,
        winMode === 'recent' ? (isDe ? 'NOV–DEZ Δ (IOTA)' : 'NOV–DEC Δ (IOTA)') : (isDe ? '4-LST NETTO-FLUSS (IOTA)' : '4-LST NET FLOW (IOTA)'),
        '4 LSTS',
        { leftFill: '#000000', rightFill: '#1E40AF' }
      );
    } else {
      const tvlHead = winMode === 'recent'
        ? (isDe ? 'NOV–DEZ NETTOFLUSS-DELTA SEIT 2026-11-01 (ALLE 4 LSTS · IOTA)' : 'NOV–DEC NET FLOW DELTA SINCE 2026-11-01 (ALL 4 LSTS · IOTA)')
        : (isDe ? 'KUMULIERTER NETTO-STAKE-FLUSS ALL-TIME (ALLE 4 LSTS · IOTA)' : 'CUMULATIVE NET STAKED FLOW ALL-TIME (ALL 4 LSTS · IOTA)');
      gridSvg += '<text x="' + padL + '" y="17" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="#000000">' + escText(tvlHead) + '</text>';
    }

    let seriesSvg = '';
    if (winMode === 'all') {
      const novIdx = dates.findIndex(function (d) { return d >= zoomCutoff; });
      if (novIdx >= 0) {
        const nx = xPos(novIdx);
        seriesSvg += '<line x1="' + nx.toFixed(1) + '" y1="' + padT + '" x2="' + nx.toFixed(1) + '" y2="' + baseY + '" stroke="#DC2626" stroke-width="1.2" stroke-dasharray="4 3"/>';
        if (!vp.mobile) {
          seriesSvg += '<text x="' + (nx - 6).toFixed(1) + '" y="' + (padT + 13) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="#DC2626">' + escText(isDe ? 'NOV–DEZ SWIRL -97,9M IOTA →' : 'NOV–DEC SWIRL -97.9M IOTA →') + '</text>';
        }
      }
    }

    const flowBadges = [];
    seriesDefs.forEach(function (sd) {
      const pts = [];
      let lastVal = null;
      dates.forEach(function (d, i) {
        const rec = byKeyDate[sd.key][d];
        if (rec && rec[flowField] != null) {
          pts.push([xPos(i), yFlow(rec[flowField])]);
          lastVal = rec[flowField];
        }
      });
      if (!pts.length) return;
      const poly = pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
      if (pts.length > 1) {
        seriesSvg += '<polyline points="' + poly + '" fill="none" stroke="' + sd.color + '" stroke-width="' + swBoost(2.1, vp) + '"/>';
      }
      const lp = pts[pts.length - 1];
      seriesSvg += '<rect x="' + (lp[0] - 3).toFixed(1) + '" y="' + (lp[1] - 3).toFixed(1) + '" width="6" height="6" fill="' + sd.color + '"/>';
      flowBadges.push({ naturalY: lp[1], endX: lp[0], label: sd.short + ' ' + fmtSignedAxis(lastVal), color: sd.color });
    });

    seriesSvg += resolveRightBadges(flowBadges);

    const xIdx = vp.mobile ? pickMobileXTicks(n, xPos, vp, 76) : pickLabelIndices(n, 7);
    let xSvg = '';
    let lastTickX = -999;
    xIdx.forEach(function (i) {
      const x = xPos(i);
      if (!vp.mobile && x - lastTickX < 74) return;
      lastTickX = x;
      xSvg += '<line x1="' + x.toFixed(1) + '" y1="' + baseY + '" x2="' + x.toFixed(1) + '" y2="' + (baseY + 4) + '" stroke="#000000" stroke-width="1"/>';
      if (vp.mobile) {
        xSvg += svgEdgeSafeXTick(x, h - 8, fmtDateAxis(dates[i], winMode === 'all'), vp, { fill: '#737373' });
      } else {
        xSvg += '<text x="' + x.toFixed(1) + '" y="' + (h - 10) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="11" fill="#737373">' + fmtDateAxis(dates[i], winMode === 'all') + '</text>';
      }
    });

    const bandW = n > 1 ? plotW / (n - 1) : plotW;
    let hitsSvg = '';
    dates.forEach(function (d, i) {
      const x = xPos(i);
      const rx = Math.max(padL, x - bandW / 2);
      const rw = Math.min(w - padR, x + bandW / 2) - rx;
      const tipRows = [];
      let curY = zeroY;
      seriesDefs.forEach(function (sd) {
        const rec = byKeyDate[sd.key][d];
        if (!rec || rec[flowField] == null) return;
        if (sd.key === 'swirl') curY = yFlow(rec[flowField]);
        const lblSuffix = winMode === 'recent' ? (isDe ? ' Nov–Dez Δ' : ' Nov–Dec Δ') : (isDe ? ' Kum. Netto' : ' Cum. Net');
        tipRows.push([sd.short + lblSuffix, fmtSignedIota(rec[flowField], 0), sd.color]);
        if (rec.net_iota != null && (rec.staked_iota || rec.unstaked_iota)) {
          tipRows.push(['  ' + sd.short + (isDe ? ' Tag' : ' Day'), fmtSignedIota(rec.net_iota, 0), rec.net_iota >= 0 ? '#15803D' : '#DC2626']);
        }
      });
      const tipNote = winMode === 'recent'
        ? (isDe ? 'Nettofluss-Delta seit 2026-11-01 (Einzahlungen minus Auszahlungen je LST).' : 'Cumulative net flow delta since 2026-11-01 (staked minus unstaked per LST).')
        : (isDe ? 'All-Time Nettofluss (Einzahlungen minus Auszahlungen inkl. aufgelaufener Staking-Rewards).' : 'All-time cumulative net principal flow (staked minus unstaked incl. accrued rewards).');
      hitsSvg +=
        '<g class="chart-hit tip-trigger" data-cx="' + x.toFixed(1) + '" data-tip-title="' + escAttr(formatDateWithWeekday(d, lang)) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '" data-tip-note="' + escAttr(tipNote) + '">' +
          '<rect x="' + rx.toFixed(2) + '" y="' + padT + '" width="' + Math.max(1.2, rw).toFixed(2) + '" height="' + plotH + '" fill="transparent"/>' +
          '<line class="chart-cursor-line" x1="' + padL + '" y1="' + curY.toFixed(1) + '" x2="' + x.toFixed(1) + '" y2="' + curY.toFixed(1) + '" stroke="#D4D4D4" stroke-width="1" stroke-dasharray="2 2"/>' +
          '<line class="chart-cursor-line" x1="' + x.toFixed(1) + '" y1="' + padT + '" x2="' + x.toFixed(1) + '" y2="' + baseY + '" stroke="#000000" stroke-width="1" stroke-dasharray="2 2"/>' +
        '</g>';
    });

    const svgHtml =
      '<svg class="chart-svg lst-rate-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + escAttr(isDe ? 'Kumulierter 4-LST Staking-Fluss' : '4-LST Cumulative Net Staked IOTA Flow') + '">' +
        gridSvg +
        seriesSvg +
        xSvg +
        hitsSvg +
      '</svg>';
    if (container) container.innerHTML = svgHtml;
    return svgHtml;
  }

  /* ------------------------------------------------------------------------
     9E. IOTA Names (.iota) Renewal Cliff & Length Distribution (#ecosystem/iota-names)
         view: 'quarterly' (highlights 2027-Q1 2,694 / 87.3% cliff in Crimson)
             | 'length'    (5-tier char length breakdown with annual IOTA pricing)
         Supports BOTH (containerEl, namesData, opts) and (namesData, opts).
     ------------------------------------------------------------------------ */
  function renderIotaNamesExpirationChart(arg1, arg2, arg3) {
    let container = null;
    let source = null;
    let opts = {};
    if (isDomContainer(arg1)) {
      container = arg1;
      source = arg2;
      opts = arg3 || {};
    } else if (arg1 === null && arg2 && typeof arg2 === 'object') {
      source = arg2;
      opts = arg3 || {};
    } else {
      source = arg1;
      opts = arg2 || {};
    }

    const lang = (opts && opts.lang) || 'en';
    const isDe = lang === 'de';
    const view = (opts && opts.view === 'length') ? 'length' : 'quarterly';
    const vp = getChartViewport(opts, {
      deskW: 1080, deskH: 276, deskPadL: 62, deskPadR: 26, deskPadT: 32, deskPadB: 36,
      mobH: 232, mobPadT: 36, mobHeader: true
    });
    const w = vp.w;
    const h = vp.h;

    const nm = (source && source.ecosystem_iota_names) ? source.ecosystem_iota_names : (source || {});

    /* ----- VIEW 1: QUARTERLY RENEWAL CLIFF HISTOGRAM ----- */
    if (view === 'quarterly') {
      const padL = vp.padL;
      const padR = vp.padR;
      const padT = vp.padT;
      const padB = vp.padB;
      const plotW = vp.plotW;
      const plotH = vp.plotH;
      const baseY = padT + plotH;

      const hist = Array.isArray(nm.expiration_histogram) ? nm.expiration_histogram : [];
      if (!hist.length) {
        const emptySvg = '<svg class="chart-svg iota-names-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="IOTA Names Expiration Histogram"></svg>';
        if (container) container.innerHTML = emptySvg;
        return emptySvg;
      }

      const n = hist.length;
      let maxVal = 0;
      let cliffIdx = -1;
      hist.forEach(function (r, i) {
        const c = Number(r.all_records || 0);
        if (c > maxVal) { maxVal = c; cliffIdx = i; }
      });
      const steps = vp.ySteps;
      const yMax = niceCeilingSteps(Math.max(maxVal * 1.14, 100), steps);

      function xPos(i) { return n === 1 ? padL + plotW / 2 : padL + ((i + 0.5) / n) * plotW; }
      function yPos(v) { return padT + (1 - Math.max(0, Number(v || 0)) / yMax) * plotH; }

      let gridSvg = '';
      let insetYLabelsSvg = '';
      for (let t = 0; t <= steps; t++) {
        const v = (yMax / steps) * t;
        const y = yPos(v);
        gridSvg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + y.toFixed(1) + '" stroke="' + (t === 0 ? '#000000' : (vp.mobile ? '#E2E2E2' : '#EFEFEF')) + '" stroke-width="1"/>';
        if (vp.insetY) {
          insetYLabelsSvg += svgInsetYLabel(padL + 2, y, fmtCompactAxis(v), { anchor: 'start', fill: t === 0 ? '#000000' : '#52525B', fs: vp.fsAxis });
        } else {
          gridSvg += '<text x="' + (padL - 10) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="11" fill="#737373">' + fmtInt(v) + '</text>';
        }
      }
      if (vp.mobile) {
        const cr = cliffIdx >= 0 ? hist[cliffIdx] : null;
        const cliffRight = cr ? (fmtInt(cr.all_records) + ' (' + Number(cr.share_of_expiring_pct || 0).toFixed(1) + '%)') : '';
        gridSvg += svgMobHeader(
          vp,
          isDe ? '■ 2027-Q1 KLIPPE' : '■ 2027-Q1 CLIFF',
          cliffRight,
          { leftFill: '#DC2626', rightFill: '#DC2626' }
        );
      } else {
        gridSvg += '<text x="' + padL + '" y="17" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="#DC2626">' + escText(isDe ? '■ 2027-Q1 VERLÄNGERUNGS-KLIPPE (KRITISCH)' : '■ 2027-Q1 RENEWAL CLIFF (CRITICAL)') + '</text>';
        gridSvg += '<text x="' + (w - padR) + '" y="17" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="#1E40AF">' + escText(isDe ? '■ SPÄTERE QUARTALE' : '■ LATER EXPIRATION QUARTERS') + '</text>';
      }

      const slotW = plotW / n;
      const barW = vp.mobile ? Math.max(8, Math.min(26, slotW * 0.68)) : Math.max(12, Math.min(36, slotW * 0.66));
      let barsSvg = '';
      hist.forEach(function (r, i) {
        const cx = xPos(i);
        const val = Number(r.all_records || 0);
        const isCliff = r.quarter === '2027-Q1' || i === cliffIdx;
        const col = isCliff ? '#DC2626' : '#1E40AF';
        if (val > 0) {
          const yt = yPos(val);
          const bh = Math.max(3, baseY - yt);
          const topY = baseY - bh;
          barsSvg += '<rect x="' + (cx - barW / 2).toFixed(1) + '" y="' + topY.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + bh.toFixed(1) + '" fill="' + col + '" fill-opacity="' + (isCliff ? '0.88' : '0.72') + '"/>';
        }
      });

      if (!vp.mobile && cliffIdx >= 0) {
        const cr = hist[cliffIdx];
        const cx = xPos(cliffIdx);
        const cy = yPos(cr.all_records);
        const calloutTxt = cr.quarter + ': ' + fmtInt(cr.all_records) + ' (' + Number(cr.share_of_expiring_pct || 0).toFixed(1) + '%)';
        barsSvg += '<text x="' + (cx + barW / 2 + 8).toFixed(1) + '" y="' + Math.max(padT + 14, cy + 12).toFixed(1) + '" text-anchor="start" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="600" fill="#DC2626">◀ ' + escText(calloutTxt) + '</text>';
      }

      // Non-overlapping X-axis labels (always show cliff quarter + evenly spaced quarters)
      let xSvg = '';
      if (vp.mobile) {
        const mobTicks = [];
        const q1Idx = hist.findIndex(function (r) { return r.quarter === '2027-Q1'; });
        const baseTicks = pickMobileXTicks(n, xPos, vp, 76);
        if (q1Idx >= 0 && baseTicks.indexOf(q1Idx) === -1) {
          baseTicks.push(q1Idx);
          baseTicks.sort(function (a, b) { return a - b; });
        }
        baseTicks.forEach(function (idx) {
          const cx = xPos(idx);
          const isQ1 = idx === q1Idx;
          if (!mobTicks.length) {
            mobTicks.push(idx);
          } else {
            const prevIdx = mobTicks[mobTicks.length - 1];
            const prevX = xPos(prevIdx);
            if (cx - prevX >= 68) {
              mobTicks.push(idx);
            } else if (isQ1 && prevIdx !== 0) {
              mobTicks[mobTicks.length - 1] = idx;
            }
          }
        });
        mobTicks.forEach(function (i) {
          const r = hist[i];
          const cx = xPos(i);
          const isCliff = r.quarter === '2027-Q1';
          const shortQ = String(r.quarter || '').replace(/^20(\d\d)-/, "'$1 ");
          xSvg += '<line x1="' + cx.toFixed(1) + '" y1="' + baseY + '" x2="' + cx.toFixed(1) + '" y2="' + (baseY + 4) + '" stroke="' + (isCliff ? '#DC2626' : '#000000') + '" stroke-width="1"/>';
          xSvg += svgEdgeSafeXTick(cx, h - 8, shortQ, vp, { fill: isCliff ? '#DC2626' : '#52525B', fw: isCliff ? '600' : '' });
        });
      } else {
        let lastTickX = -999;
        hist.forEach(function (r, i) {
          const cx = xPos(i);
          const isCliff = r.quarter === '2027-Q1';
          const isLast = i === n - 1;
          if (!isCliff && !isLast && (cx - lastTickX) < 76) return;
          if (isLast && (cx - lastTickX) < 58) return;
          lastTickX = cx;
          xSvg += '<line x1="' + cx.toFixed(1) + '" y1="' + baseY + '" x2="' + cx.toFixed(1) + '" y2="' + (baseY + 4) + '" stroke="' + (isCliff ? '#DC2626' : '#000000') + '" stroke-width="1"/>';
          xSvg += '<text x="' + cx.toFixed(1) + '" y="' + (h - 10) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="' + (isCliff ? '600' : '400') + '" fill="' + (isCliff ? '#DC2626' : '#737373') + '">' + escText(r.quarter) + '</text>';
        });
      }

      let hitsSvg = '';
      hist.forEach(function (r, i) {
        const cx = xPos(i);
        const rx = Math.max(padL, cx - slotW / 2);
        const rw = Math.min(w - padR, cx + slotW / 2) - rx;
        const subCnt = Math.max(0, Number(r.all_records || 0) - Number(r.top_level || 0));
        const isCliff = r.quarter === '2027-Q1';
        const tipRows = [
          [isDe ? 'Ablaufende Einträge (Gesamt)' : 'Expiring Records (All)', fmtInt(r.all_records || 0), isCliff ? '#DC2626' : '#1E40AF'],
          [isDe ? 'Top-Level .iota Namen' : 'Top-Level .iota Names', fmtInt(r.top_level || 0), '#000000'],
          [isDe ? 'Subnamen' : 'Subnames', fmtInt(subCnt), '#4A4A4A'],
          [isDe ? 'Anteil an ablaufenden Namen' : 'Share of All Expiring', Number(r.share_of_expiring_pct || 0).toFixed(2) + '%', isCliff ? '#DC2626' : '#737373']
        ];
        hitsSvg +=
          '<g class="chart-hit tip-trigger" data-cx="' + cx.toFixed(1) + '" data-tip-title="' + escAttr(r.quarter + ' · ' + (isDe ? '.iota ABLAUF-QUARTAL' : '.iota EXPIRATION QUARTER')) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '">' +
            '<rect x="' + rx.toFixed(2) + '" y="' + padT + '" width="' + Math.max(2, rw).toFixed(2) + '" height="' + plotH + '" fill="transparent"/>' +
            '<line class="chart-cursor-line" x1="' + cx.toFixed(1) + '" y1="' + padT + '" x2="' + cx.toFixed(1) + '" y2="' + baseY + '" stroke="#000000" stroke-width="1" stroke-dasharray="2 2"/>' +
          '</g>';
      });

      const svgHtml =
        '<svg class="chart-svg iota-names-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + escAttr(isDe ? '.iota Ablauf-Verteilung nach Quartal' : '.iota Expiration Quarterly Histogram') + '">' +
          gridSvg +
          barsSvg +
          insetYLabelsSvg +
          xSvg +
          hitsSvg +
        '</svg>';
      if (container) container.innerHTML = svgHtml;
      return svgHtml;
    }

    /* ----- VIEW 2: NAME LENGTH DISTRIBUTION + ANNUAL IOTA PRICING ----- */
    const dist = Array.isArray(nm.length_distribution) ? nm.length_distribution : [];
    if (!dist.length) {
      const emptySvg = '<svg class="chart-svg iota-names-svg" viewBox="0 0 ' + w + ' 200" role="img" aria-label="IOTA Names Length Distribution"></svg>';
      if (container) container.innerHTML = emptySvg;
      return emptySvg;
    }

    const maxCnt = Math.max.apply(null, dist.map(function (d) { return Number(d.count || 0); }).concat([1]));

    if (vp.mobile) {
      const mPadL = 8;
      const mPadR = 8;
      const mPadT = 30;
      const mRowH = 46;
      const mBarW = w - mPadL - mPadR;
      const mlh = mPadT + dist.length * mRowH + 8;
      let mSvg =
        svgMobHeader(vp, isDe ? '.IOTA LÄNGE & PREIS' : '.IOTA LENGTH & FEE', isDe ? 'ANZAHL · IOTA/J' : 'COUNT · IOTA/YR', { leftFill: '#000000', rightFill: '#52525B', y: 14 }) +
        '<line x1="' + mPadL + '" y1="' + (mPadT - 6) + '" x2="' + (w - mPadR) + '" y2="' + (mPadT - 6) + '" stroke="#000000" stroke-width="1"/>';

      dist.forEach(function (d, i) {
        const y = mPadT + i * mRowH;
        const cnt = Number(d.count || 0);
        const bw = cnt > 0 ? Math.max(4, (cnt / maxCnt) * mBarW) : 0;
        const priceIota = Number(d.annual_price_iota || 50);
        const col = d.tier === '3' ? '#B45309' : d.tier === '4' ? '#1E40AF' : '#0F766E';
        const lbl = isDe ? String(d.label || d.tier).replace('chars', 'Zeichen') : String(d.label || d.tier);
        const samples = Array.isArray(d.samples) ? d.samples.slice(0, 4).join(', ') : '';
        const rightTxt = fmtInt(cnt) + ' (' + Number(d.share_pct || 0).toFixed(1) + '%) · ' + fmtInt(priceIota) + ' IOTA';
        const tipRows = [
          [isDe ? 'Registrierte Top-Level Namen' : 'Registered Top-Level Names', fmtInt(cnt) + ' (' + Number(d.share_pct || 0).toFixed(2) + '%)', col],
          [isDe ? 'Offizieller Jahrespreis' : 'Annual Registration Fee', fmtIotaExact(priceIota, 0) + (isDe ? ' / Jahr' : ' / yr'), '#000000']
        ];
        if (samples) tipRows.push([isDe ? 'Beispiele' : 'Sample Names', samples, '#4A4A4A']);

        mSvg +=
          '<g class="chart-hit tip-trigger" data-cy="' + (y + mRowH / 2).toFixed(1) + '" data-tip-title="' + escAttr(lbl + ' · .iota') + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '">' +
            '<rect x="0" y="' + y + '" width="' + w + '" height="' + mRowH + '" fill="transparent"/>' +
            '<rect class="chart-cursor-line" x="' + (mPadL - 2) + '" y="' + (y + 1) + '" width="' + (mBarW + 4) + '" height="' + (mRowH - 2) + '" fill="#1E40AF" fill-opacity="0.05" stroke="#1E40AF" stroke-width="1"/>' +
            '<line x1="' + mPadL + '" y1="' + (y + mRowH) + '" x2="' + (w - mPadR) + '" y2="' + (y + mRowH) + '" stroke="#ECECEC" stroke-width="1"/>' +
            '<text x="' + mPadL + '" y="' + (y + 16) + '" text-anchor="start" font-family="IBM Plex Mono, monospace" font-size="11.5" font-weight="600" fill="#000000">' + escText(truncText(lbl, 14)) + '</text>' +
            '<text x="' + (w - mPadR) + '" y="' + (y + 16) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="11.5" font-weight="600" fill="' + col + '">' + escText(rightTxt) + '</text>' +
            '<rect x="' + mPadL + '" y="' + (y + 24) + '" width="' + mBarW + '" height="13" fill="#F4F4F5"/>' +
            '<rect x="' + mPadL + '" y="' + (y + 24) + '" width="' + bw.toFixed(1) + '" height="13" fill="' + col + '" fill-opacity="0.86"/>' +
          '</g>';
      });

      const mobSvgHtml =
        '<svg class="chart-svg iota-names-svg" viewBox="0 0 ' + w + ' ' + mlh + '" role="img" aria-label="' + escAttr(isDe ? '.iota Namenslänge und Preise' : '.iota Name Length Distribution') + '">' +
          mSvg +
        '</svg>';
      if (container) container.innerHTML = mobSvgHtml;
      return mobSvgHtml;
    }

    const padL = 136;
    const padR = 200;
    const padT = 34;
    const rowH = 42;
    const lh = padT + Math.max(1, dist.length) * rowH + 18;
    const barMaxW = w - padL - padR;

    let svg =
      '<text x="' + padL + '" y="18" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="#000000">' + escText(isDe ? 'TOP-LEVEL .IOTA NAMENSLÄNGE & JAHRESPREIS (IOTA)' : 'TOP-LEVEL .IOTA NAME LENGTH & ANNUAL PRICING (IOTA)') + '</text>' +
      '<text x="' + (w - 16) + '" y="18" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#737373">' + escText(isDe ? 'ANZAHL · ANTEIL · PREIS' : 'COUNT · SHARE · ANNUAL FEE') + '</text>' +
      '<line x1="' + padL + '" y1="' + (padT - 6) + '" x2="' + (w - 16) + '" y2="' + (padT - 6) + '" stroke="#000000" stroke-width="1"/>';

    dist.forEach(function (d, i) {
      const y = padT + i * rowH;
      const cnt = Number(d.count || 0);
      const bw = cnt > 0 ? Math.max(4, (cnt / maxCnt) * barMaxW) : 0;
      const priceIota = Number(d.annual_price_iota || 50);
      const col = d.tier === '3' ? '#B45309' : d.tier === '4' ? '#1E40AF' : '#0F766E';
      const lbl = isDe ? String(d.label || d.tier).replace('chars', 'Zeichen') : String(d.label || d.tier);
      const samples = Array.isArray(d.samples) ? d.samples.slice(0, 4).join(', ') : '';

      const tipRows = [
        [isDe ? 'Registrierte Top-Level Namen' : 'Registered Top-Level Names', fmtInt(cnt) + ' (' + Number(d.share_pct || 0).toFixed(2) + '%)', col],
        [isDe ? 'Offizieller Jahrespreis' : 'Annual Registration Fee', fmtIotaExact(priceIota, 0) + (isDe ? ' / Jahr' : ' / yr'), '#000000']
      ];
      if (samples) tipRows.push([isDe ? 'Beispiele' : 'Sample Names', samples, '#4A4A4A']);

      svg +=
        '<g class="chart-hit tip-trigger" data-cy="' + (y + rowH / 2).toFixed(1) + '" data-tip-title="' + escAttr(lbl + ' · .iota') + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '">' +
          '<rect x="0" y="' + y + '" width="' + w + '" height="' + rowH + '" fill="transparent"/>' +
          '<line x1="' + padL + '" y1="' + (y + rowH) + '" x2="' + (w - 16) + '" y2="' + (y + rowH) + '" stroke="#ECECEC" stroke-width="1"/>' +
          '<text x="' + (padL - 12) + '" y="' + (y + 24) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="600" fill="#000000">' + escText(lbl) + '</text>' +
          '<rect x="' + padL + '" y="' + (y + 10) + '" width="' + barMaxW + '" height="20" fill="#FAFAFA"/>' +
          '<rect x="' + padL + '" y="' + (y + 10) + '" width="' + bw.toFixed(1) + '" height="20" fill="' + col + '" fill-opacity="0.82"/>' +
          '<text x="' + (w - 16) + '" y="' + (y + 24) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="500" fill="#000000">' +
            fmtInt(cnt) + ' <tspan fill="#737373" font-weight="400">(' + Number(d.share_pct || 0).toFixed(1) + '%)</tspan> · <tspan fill="' + col + '" font-weight="600">' + fmtInt(priceIota) + ' IOTA/yr</tspan>' +
          '</text>' +
        '</g>';
    });

    const svgHtml =
      '<svg class="chart-svg iota-names-svg" viewBox="0 0 ' + w + ' ' + lh + '" role="img" aria-label="' + escAttr(isDe ? '.iota Namenslänge und Preise' : '.iota Name Length Distribution') + '">' +
        svg +
      '</svg>';
    if (container) container.innerHTML = svgHtml;
    return svgHtml;
  }

  /* ------------------------------------------------------------------------
     9F. Weekly Gas Fee Percentiles Chart (#network/wallets-builders)
         scope: 'organic' | 'all_ptb', gasType: 'comp' | 'net',
         unit: 'iota' | 'usd', windowWeeks: 13 | 27.
         Plots P50 (Emerald), P75 (Cobalt, when present), P95 (Amber), P99 (dashed Crimson).
         Supports BOTH (containerEl, gasPercentiles, opts) and (gasPercentiles, opts).
     ------------------------------------------------------------------------ */
  function renderGasPercentilesChart(arg1, arg2, arg3) {
    let container = null;
    let source = null;
    let opts = {};
    if (isDomContainer(arg1)) {
      container = arg1;
      source = arg2;
      opts = arg3 || {};
    } else if (arg1 === null && arg2 && typeof arg2 === 'object') {
      source = arg2;
      opts = arg3 || {};
    } else {
      source = arg1;
      opts = arg2 || {};
    }

    const lang = (opts && opts.lang) || 'en';
    const isDe = lang === 'de';
    const scope = (opts && opts.scope === 'all_ptb') ? 'all_ptb' : 'organic';
    const gasType = (opts && opts.gasType === 'net') ? 'net' : 'comp';
    const unit = (opts && opts.unit === 'usd') ? 'usd' : 'iota';
    const winWeeks = Number((opts && opts.windowWeeks) || 27);

    const vp = getChartViewport(opts, {
      deskW: 1080, deskH: 278, deskPadL: 78, deskPadR: 114, deskPadT: 34, deskPadB: 36,
      mobH: 244, mobPadT: 36, mobHeader: true
    });
    const w = vp.w;
    const h = vp.h;
    const padL = vp.padL;
    const padR = vp.padR;
    const padT = vp.padT;
    const padB = vp.padB;
    const plotW = vp.plotW;
    const plotH = vp.plotH;
    const baseY = padT + plotH;

    const gp = (source && source.network_adoption && source.network_adoption.gas_percentiles)
      ? source.network_adoption.gas_percentiles
      : (source || {});
    const spotUsd = Number(
      gp.iota_spot_usd ||
      (source && source.market_and_derivatives && source.market_and_derivatives.spot_reference_price_usd) ||
      0.0242
    );
    const mult = unit === 'usd' ? spotUsd : 1;

    let rows = Array.isArray(gp.weekly_series) ? gp.weekly_series.slice() : [];
    if (winWeeks > 0 && rows.length > winWeeks) {
      rows = rows.slice(-winWeeks);
    }

    if (!rows.length) {
      const emptySvg = '<svg class="chart-svg gas-percentiles-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Gas Fee Percentiles"></svg>';
      if (container) container.innerHTML = emptySvg;
      return emptySvg;
    }

    const prefix = (scope === 'all_ptb' ? 'all' : 'org') + '_' + gasType;
    const hasP75 = rows.some(function (r) { return r[prefix + '_p75'] != null; });

    const pDefs = [
      { key: prefix + '_p50', label: 'P50', color: '#15803D', width: '2.1', dash: '' },
      { key: prefix + '_p75', label: 'P75', color: '#1E40AF', width: '1.7', dash: '' },
      { key: prefix + '_p95', label: 'P95', color: '#B45309', width: '1.85', dash: '' },
      { key: prefix + '_p99', label: 'P99', color: '#DC2626', width: '1.7', dash: '4 3' }
    ].filter(function (pd) { return pd.label !== 'P75' || hasP75; });

    const n = rows.length;
    let maxVal = 0;
    rows.forEach(function (r) {
      pDefs.forEach(function (pd) {
        const v = Number(r[pd.key] || 0) * mult;
        if (v > maxVal) maxVal = v;
      });
    });
    const steps = vp.ySteps;
    const yMax = niceCeilingSteps(Math.max(maxVal * 1.14, unit === 'usd' ? 0.00004 : 0.002), steps);

    function xPos(i) { return n === 1 ? padL + plotW / 2 : padL + (i / (n - 1)) * plotW; }
    function yPos(v) { return padT + (1 - Math.max(0, Number(v || 0)) / yMax) * plotH; }

    function fmtGasVal(v) {
      if (unit === 'usd') {
        if (v === 0) return '$0';
        const s = '$' + (v < 0.001 ? v.toFixed(6) : v.toFixed(4));
        return vp.mobile ? s.replace(/(\.\d*?[1-9])0+$/, '$1').replace(/\.0+$/, '') : s;
      }
      if (v === 0) return '0';
      const s = v < 0.01 ? v.toFixed(4) : v.toFixed(3);
      return vp.mobile ? s.replace(/(\.\d*?[1-9])0+$/, '$1').replace(/\.0+$/, '') : s;
    }

    function fmtGasValTip(v) {
      if (unit === 'usd') return '$' + Number(v || 0).toFixed(6);
      return Number(v || 0).toFixed(6).replace(/0+$/, '').replace(/\.$/, '') + ' IOTA';
    }

    let gridSvg = '';
    for (let t = 0; t <= steps; t++) {
      const v = (yMax / steps) * t;
      const y = yPos(v);
      gridSvg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + y.toFixed(1) + '" stroke="' + (t === 0 ? '#000000' : (vp.mobile ? '#E2E2E2' : '#EFEFEF')) + '" stroke-width="1"/>';
      if (vp.insetY) {
        gridSvg += svgInsetYLabel(padL + 2, y, fmtGasVal(v), { anchor: 'start', fill: t === 0 ? '#000000' : '#52525B', fs: vp.fsAxis });
      } else {
        gridSvg += '<text x="' + (padL - 10) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="' + (t === 0 ? '#000000' : '#737373') + '">' + fmtGasVal(v) + '</text>';
      }
    }

    const scopeTxt = scope === 'all_ptb'
      ? (isDe ? 'ALLE PTBS' : 'ALL FEE-PAYING PTBS')
      : (isDe ? 'NON-HFT ORGANISCH' : 'NON-HFT ORGANIC');
    const typeTxt = gasType === 'net'
      ? (isDe ? 'NETTO-GAS (INKL. SPEICHER-KAUTION)' : 'NET GAS (INCL. STORAGE DEPOSIT)')
      : (isDe ? 'RECHEN-GAS (COMP)' : 'COMPUTATION GAS');
    if (vp.mobile) {
      const lastP50 = Number(rows[n - 1][prefix + '_p50'] || 0) * mult;
      const scopeMob = scope === 'all_ptb' ? 'ALL PTBS' : (isDe ? 'ORGANISCH' : 'ORGANIC');
      gridSvg += svgMobHeader(
        vp,
        scopeMob + ' · ' + (gasType === 'net' ? 'NET' : 'COMP') + ' (' + (unit === 'usd' ? 'USD' : 'IOTA') + ')',
        'P50 ' + fmtGasVal(lastP50),
        { leftFill: '#000000', rightFill: '#15803D' }
      );
    } else {
      gridSvg += '<text x="' + padL + '" y="17" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="#000000">' + escText(scopeTxt + ' · ' + typeTxt + ' (' + (unit === 'usd' ? 'USD' : 'IOTA') + ')') + '</text>';
      gridSvg += '<text x="' + (w - padR) + '" y="17" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#737373">' + escText('P50 · ' + (hasP75 ? 'P75 · ' : '') + 'P95 · P99') + '</text>';
    }

    let seriesSvg = '';
    const badges = [];
    const ptsByKey = {};
    pDefs.forEach(function (pd) {
      const pts = rows.map(function (r, i) {
        const val = Number(r[pd.key] || 0) * mult;
        return [xPos(i), yPos(val), val];
      });
      ptsByKey[pd.key] = pts;
      const poly = pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
      seriesSvg += '<polyline points="' + poly + '" fill="none" stroke="' + pd.color + '" stroke-width="' + swBoost(pd.width, vp) + '"' + (pd.dash ? ' stroke-dasharray="' + pd.dash + '"' : '') + '/>';
      const lp = pts[n - 1];
      seriesSvg += '<rect x="' + (lp[0] - 2.6).toFixed(1) + '" y="' + (lp[1] - 2.6).toFixed(1) + '" width="5.2" height="5.2" fill="' + pd.color + '"/>';
      badges.push({ naturalY: lp[1], label: pd.label + ' ' + fmtGasVal(lp[2]), color: pd.color });
    });

    // Collision-resolved right-edge percentile badges (desktop only)
    if (vp.showRightBadgeLane) {
      badges.sort(function (a, b) { return a.naturalY - b.naturalY; });
      const minGap = 20;
      badges.forEach(function (b) { b.y = Math.max(padT + 10, Math.min(baseY - 10, b.naturalY)); });
      for (let bi = 1; bi < badges.length; bi++) {
        if (badges[bi].y < badges[bi - 1].y + minGap) badges[bi].y = badges[bi - 1].y + minGap;
      }
      if (badges.length && badges[badges.length - 1].y > baseY - 10) {
        badges[badges.length - 1].y = baseY - 10;
        for (let bi = badges.length - 2; bi >= 0; bi--) {
          if (badges[bi].y > badges[bi + 1].y - minGap) badges[bi].y = Math.max(padT + 10, badges[bi + 1].y - minGap);
        }
      }
      const badgeX = w - padR + 8;
      const badgeW = padR - 14;
      const endX = xPos(n - 1);
      badges.forEach(function (b) {
        seriesSvg += '<line x1="' + (endX + 3).toFixed(1) + '" y1="' + b.naturalY.toFixed(1) + '" x2="' + (badgeX - 2).toFixed(1) + '" y2="' + b.y.toFixed(1) + '" stroke="' + b.color + '" stroke-width="1" stroke-opacity="0.6"/>';
        seriesSvg += '<rect x="' + badgeX + '" y="' + (b.y - 8.5).toFixed(1) + '" width="' + badgeW + '" height="17" fill="#FFFFFF" stroke="' + b.color + '" stroke-width="1"/>';
        seriesSvg += '<text x="' + (badgeX + 5) + '" y="' + (b.y + 3).toFixed(1) + '" font-family="IBM Plex Mono, monospace" font-size="10" font-weight="600" fill="' + b.color + '">' + escText(b.label) + '</text>';
      });
    }

    const xIdx = vp.mobile ? pickMobileXTicks(n, xPos, vp, 76) : pickLabelIndices(n, 7);
    let xSvg = '';
    let lastTickX = -999;
    xIdx.forEach(function (i) {
      const x = xPos(i);
      if (!vp.mobile && x - lastTickX < 74) return;
      lastTickX = x;
      xSvg += '<line x1="' + x.toFixed(1) + '" y1="' + baseY + '" x2="' + x.toFixed(1) + '" y2="' + (baseY + 4) + '" stroke="#000000" stroke-width="1"/>';
      if (vp.mobile) {
        xSvg += svgEdgeSafeXTick(x, h - 8, fmtDateAxis(rows[i].week_utc, false), vp, { fill: '#52525B' });
      } else {
        xSvg += '<text x="' + x.toFixed(1) + '" y="' + (h - 10) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="11" fill="#737373">' + fmtDateAxis(rows[i].week_utc, false) + '</text>';
      }
    });

    const bandW = n > 1 ? plotW / (n - 1) : plotW;
    let hitsSvg = '';
    rows.forEach(function (r, i) {
      const x = xPos(i);
      const rx = Math.max(padL, x - bandW / 2);
      const rw = Math.min(w - padR, x + bandW / 2) - rx;
      const tipRows = pDefs.slice().reverse().map(function (pd) {
        return [pd.label, fmtGasValTip(Number(r[pd.key] || 0) * mult), pd.color];
      });
      tipRows.push(['---', '', '']);
      tipRows.push([
        scope === 'all_ptb' ? (isDe ? 'Wochen-PTBs' : 'Weekly PTBs') : (isDe ? 'Wochen-TX (Organisch)' : 'Weekly Organic TX'),
        fmtInt(scope === 'all_ptb' ? r.ptb_tx : r.organic_tx),
        '#4A4A4A'
      ]);
      const p50Pt = ptsByKey[prefix + '_p50'][i];
      hitsSvg +=
        '<g class="chart-hit tip-trigger" data-cx="' + x.toFixed(1) + '" data-tip-title="' + escAttr((isDe ? 'Woche ab ' : 'Week of ') + r.week_utc + ' · UTC') + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '">' +
          '<rect x="' + rx.toFixed(2) + '" y="' + padT + '" width="' + Math.max(2, rw).toFixed(2) + '" height="' + plotH + '" fill="transparent"/>' +
          '<line class="chart-cursor-line" x1="' + padL + '" y1="' + p50Pt[1].toFixed(1) + '" x2="' + x.toFixed(1) + '" y2="' + p50Pt[1].toFixed(1) + '" stroke="#D4D4D4" stroke-width="1" stroke-dasharray="2 2"/>' +
          '<line class="chart-cursor-line" x1="' + x.toFixed(1) + '" y1="' + padT + '" x2="' + x.toFixed(1) + '" y2="' + baseY + '" stroke="#000000" stroke-width="1" stroke-dasharray="2 2"/>' +
          '<rect class="chart-cursor-line" x="' + (p50Pt[0] - 3.2).toFixed(1) + '" y="' + (p50Pt[1] - 3.2).toFixed(1) + '" width="6.4" height="6.4" fill="#15803D" stroke="#FFFFFF" stroke-width="1"/>' +
        '</g>';
    });

    const svgHtml =
      '<svg class="chart-svg gas-percentiles-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + escAttr(isDe ? 'Wöchentliche Gas-Gebühren-Perzentile' : 'Weekly Gas Fee Percentiles Chart') + '">' +
        gridSvg +
        seriesSvg +
        xSvg +
        hitsSvg +
      '</svg>';
    if (container) container.innerHTML = svgHtml;
    return svgHtml;
  }

  /* ------------------------------------------------------------------------
     10A. Stacked Shared-Rail IOTA Frameworks Daily Chart (Real World -> [ B ])
          mode: 'full_rail' (default) | 'residual'
          windowDays: 30 | 90 (default) | 180
          Layers (bottom -> top): Notarization (#1E40AF), Identity (#15803D),
          WoT-ID (#B45309), Audit Trails (#0F766E), Hierarchies (#64748B).
          Supports BOTH (containerEl, data, opts) and (data, opts).
     ------------------------------------------------------------------------ */
  function renderFrameworksStackedChart(arg1, arg2, arg3) {
    let container = null;
    let source = null;
    let opts = {};
    if (isDomContainer(arg1)) {
      container = arg1;
      source = arg2;
      opts = arg3 || {};
    } else if (arg1 === null && arg2 && typeof arg2 === 'object') {
      source = arg2;
      opts = arg3 || {};
    } else {
      source = arg1;
      opts = arg2 || {};
    }

    const lang = (opts && opts.lang) || 'en';
    const isDe = lang === 'de';
    const mode = (opts && opts.mode === 'residual') ? 'residual' : 'full_rail';
    const winDays = Number((opts && opts.windowDays) || 90);

    const vp = getChartViewport(opts, {
      deskW: 1080, deskH: 278, deskPadL: 62, deskPadR: 26, deskPadT: 34, deskPadB: 36,
      mobH: 238, mobPadT: 36, mobHeader: true
    });
    const w = vp.w;
    const h = vp.h;
    const padL = vp.padL;
    const padR = vp.padR;
    const padT = vp.padT;
    const padB = vp.padB;
    const plotW = vp.plotW;
    const plotH = vp.plotH;
    const baseY = padT + plotH;

    const partialDay = (source && source.sentio_historical && source.sentio_historical.partial_today_utc && source.sentio_historical.partial_today_utc.date_utc) || '';
    const fds = (source && source.sentio_historical && source.sentio_historical.framework_daily_stacked)
      ? source.sentio_historical.framework_daily_stacked
      : (source || {});

    const allDates = Array.isArray(fds.dates_utc) ? fds.dates_utc : [];
    const txMap = mode === 'residual' ? (fds.residual_only || {}) : (fds.full_rail || {});
    const gasMap = mode === 'residual' ? (fds.residual_gas || {}) : (fds.full_rail_gas || {});

    const layers = [
      { key: 'iota-notarization', label: 'IOTA Notarization', color: '#1E40AF' },
      { key: 'iota-identity', label: 'IOTA Identity', color: '#15803D' },
      { key: 'wot-id', label: 'WoT-ID', color: '#B45309' },
      { key: 'iota-audit-trails', label: 'IOTA Audit Trails', color: '#0F766E' },
      { key: 'iota-hierarchies', label: 'IOTA Hierarchies', color: '#64748B' }
    ];

    const validIndices = [];
    for (let i = 0; i < allDates.length; i++) {
      if (allDates[i] && (!partialDay || allDates[i] !== partialDay)) validIndices.push(i);
    }
    const sliceIdx = (winDays > 0 && validIndices.length > winDays) ? validIndices.slice(-winDays) : validIndices;
    const n = sliceIdx.length;

    if (!n) {
      const emptySvg = '<svg class="chart-svg frameworks-stacked-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="IOTA Frameworks Stacked Chart"></svg>';
      if (container) container.innerHTML = emptySvg;
      return emptySvg;
    }

    const rows = sliceIdx.map(function (origIdx) {
      const d = allDates[origIdx];
      let totTx = 0;
      let totGas = 0;
      const byLayer = {};
      layers.forEach(function (ly) {
        const tx = Math.max(0, Number((txMap[ly.key] && txMap[ly.key][origIdx]) || 0));
        const g = Math.max(0, Number((gasMap[ly.key] && gasMap[ly.key][origIdx]) || 0));
        byLayer[ly.key] = { tx: tx, gas: g };
        totTx += tx;
        totGas += g;
      });
      return { d: d, totTx: totTx, totGas: totGas, byLayer: byLayer };
    });

    const maxTot = Math.max.apply(null, rows.map(function (r) { return r.totTx; }).concat([10]));
    const steps = vp.ySteps;
    const yMax = niceCeilingSteps(Math.max(maxTot * 1.14, 16), steps);

    function xPos(i) { return n === 1 ? padL + plotW / 2 : padL + ((i + 0.5) / n) * plotW; }
    function yPos(v) { return padT + (1 - Math.max(0, Number(v || 0)) / yMax) * plotH; }

    let gridSvg = '';
    for (let t = 0; t <= steps; t++) {
      const v = (yMax / steps) * t;
      const y = yPos(v);
      gridSvg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + y.toFixed(1) + '" stroke="' + (t === 0 ? '#000000' : (vp.mobile ? '#E2E2E2' : '#EFEFEF')) + '" stroke-width="1"/>';
      const yLbl = (vp.mobile || yMax >= 10000) ? fmtCompactAxis(v) : fmtInt(v);
      if (vp.insetY) {
        gridSvg += svgInsetYLabel(padL + 2, y, yLbl, { anchor: 'start', fill: t === 0 ? '#000000' : '#52525B', fs: vp.fsAxis });
      } else {
        gridSvg += '<text x="' + (padL - 10) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="11" fill="' + (t === 0 ? '#000000' : '#737373') + '">' + yLbl + '</text>';
      }
    }

    const titleTxt = mode === 'residual'
      ? (isDe ? 'SHARED FRAMEWORKS · UNZUGEORDNETER REST (TX/TAG)' : 'SHARED FRAMEWORKS · UNATTRIBUTED RESIDUAL (TX/DAY)')
      : (isDe ? 'SHARED FRAMEWORKS · GESAMTER RAIL (TX/TAG)' : 'SHARED FRAMEWORKS · FULL RAIL ACTIVITY (TX/DAY)');
    if (vp.mobile) {
      gridSvg += svgMobHeader(
        vp,
        mode === 'residual' ? (isDe ? 'FRAMEWORKS · REST' : 'FRAMEWORKS · RESIDUAL') : 'SHARED FRAMEWORKS',
        'PEAK ' + fmtCompactAxis(maxTot),
        { leftFill: '#000000', rightFill: '#1E40AF' }
      );
    } else {
      gridSvg += '<text x="' + padL + '" y="17" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="#000000">' + escText(titleTxt) + '</text>';
      gridSvg += '<text x="' + (w - padR) + '" y="17" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#525252">' +
        '<tspan fill="#1E40AF" font-weight="600">■ Notarization</tspan>  ' +
        '<tspan fill="#15803D" font-weight="600">■ Identity</tspan>  ' +
        '<tspan fill="#B45309" font-weight="600">■ WoT-ID</tspan>  ' +
        '<tspan fill="#0F766E" font-weight="600">■ Audit</tspan>  ' +
        '<tspan fill="#64748B" font-weight="600">■ Hierarchies</tspan>' +
      '</text>';
    }

    const slotW = plotW / n;
    const barW = vp.mobile
      ? Math.max(1.5, Math.min(18, slotW * 0.68))
      : (n <= 35 ? Math.max(8, slotW * 0.62) : n <= 95 ? Math.max(3.5, slotW * 0.66) : Math.max(2, slotW * 0.72));
    let barsSvg = '';
    rows.forEach(function (r, i) {
      const cx = xPos(i);
      let acc = 0;
      layers.forEach(function (ly) {
        const v = r.byLayer[ly.key].tx;
        if (v <= 0) return;
        const yB = yPos(acc);
        const yT = yPos(acc + v);
        const shPx = Math.max(1, yB - yT);
        barsSvg += '<rect x="' + (cx - barW / 2).toFixed(2) + '" y="' + (yB - shPx).toFixed(1) + '" width="' + barW.toFixed(2) + '" height="' + shPx.toFixed(1) + '" fill="' + ly.color + '" fill-opacity="0.86"/>';
        acc += v;
      });
    });

    // Residual mode peak annotation from peak_drivers[0] (desktop only)
    let peakSvg = '';
    if (!vp.mobile && mode === 'residual') {
      const peaks = Array.isArray(fds.peak_drivers) ? fds.peak_drivers : [];
      let peakMatch = null;
      let peakRowIdx = -1;
      for (let pi = 0; pi < peaks.length; pi++) {
        const idx = rows.findIndex(function (r) { return r.d === peaks[pi].d; });
        if (idx >= 0) {
          peakMatch = peaks[pi];
          peakRowIdx = idx;
          break;
        }
      }
      if (peakMatch && peakRowIdx >= 0) {
        const px = xPos(peakRowIdx);
        const py = yPos(rows[peakRowIdx].totTx);
        const topDrv = (peakMatch.drivers && peakMatch.drivers[0]) || null;
        const drvShort = topDrv ? (topDrv.framework_id === 'wot-id' ? 'WoT-ID' : topDrv.name.slice(0, 18)) : '';
        const drvPct = topDrv ? (' ' + Number(topDrv.share_pct || 0).toFixed(1) + '%') : '';
        const peakTxt = fmtDateAxis(peakMatch.d, false).toUpperCase() + ': ' + fmtInt(peakMatch.total_tx) + ' TX' + (drvShort ? (' · ' + drvShort + drvPct) : '');
        const placeLeft = px > (w - padR - 230);
        const lx = placeLeft ? (px - barW / 2 - 6) : (px + barW / 2 + 6);
        const ly = Math.max(padT + 12, Math.min(padT + 26, py + 10));
        peakSvg += '<text x="' + lx.toFixed(1) + '" y="' + ly.toFixed(1) + '" text-anchor="' + (placeLeft ? 'end' : 'start') + '" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="#B45309">' + escText(placeLeft ? (peakTxt + ' ▸') : ('◀ ' + peakTxt)) + '</text>';
      }
    }

    const xIdx = vp.mobile ? pickMobileXTicks(n, xPos, vp, 74) : pickLabelIndices(n, 7);
    let xSvg = '';
    let lastTickX = -999;
    xIdx.forEach(function (i) {
      const cx = xPos(i);
      if (!vp.mobile && cx - lastTickX < 74) return;
      lastTickX = cx;
      xSvg += '<line x1="' + cx.toFixed(1) + '" y1="' + baseY + '" x2="' + cx.toFixed(1) + '" y2="' + (baseY + 4) + '" stroke="#000000" stroke-width="1"/>';
      if (vp.mobile) {
        xSvg += svgEdgeSafeXTick(cx, h - 8, fmtDateAxis(rows[i].d, false), vp, { fill: '#52525B' });
      } else {
        xSvg += '<text x="' + cx.toFixed(1) + '" y="' + (h - 10) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="11" fill="#737373">' + fmtDateAxis(rows[i].d, false) + '</text>';
      }
    });

    let hitsSvg = '';
    rows.forEach(function (r, i) {
      const cx = xPos(i);
      const rx = Math.max(padL, cx - slotW / 2);
      const rw = Math.min(w - padR, cx + slotW / 2) - rx;
      const topY = yPos(r.totTx);
      const tipRows = [
        [mode === 'residual' ? (isDe ? 'Rest-TX Gesamt (Tag)' : 'Residual TX (Day)') : (isDe ? 'Full-Rail TX (Tag)' : 'Full-Rail TX (Day)'), fmtInt(r.totTx) + ' TX', '#000000'],
        [isDe ? 'Gas Verbrannt (Tag)' : 'Gas Burned (Day)', '🔥 ' + fmtIotaExact(r.totGas, r.totGas < 10 ? 3 : 2), '#B45309']
      ];
      const activeLayers = layers.map(function (ly) {
        return { label: ly.label, color: ly.color, tx: r.byLayer[ly.key].tx };
      }).filter(function (x) { return x.tx > 0; }).sort(function (a, b) { return b.tx - a.tx; });

      if (activeLayers.length) {
        tipRows.push(['---', '', '']);
        tipRows.push([isDe ? 'FRAMEWORKS (TAG)' : 'BY FRAMEWORK (DAY)', '', '#737373']);
        activeLayers.forEach(function (al) {
          const pct = r.totTx > 0 ? (al.tx / r.totTx) * 100 : 0;
          tipRows.push([al.label, fmtInt(al.tx) + ' TX (' + (pct < 0.1 ? '<0.1%' : pct.toFixed(1) + '%') + ')', al.color]);
        });
      }
      hitsSvg +=
        '<g class="chart-hit tip-trigger" data-cx="' + cx.toFixed(1) + '" data-tip-title="' + escAttr(formatDateWithWeekday(r.d, lang)) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '">' +
          '<rect x="' + rx.toFixed(2) + '" y="' + padT + '" width="' + Math.max(1.5, rw).toFixed(2) + '" height="' + plotH + '" fill="transparent"/>' +
          '<line class="chart-cursor-line" x1="' + padL + '" y1="' + topY.toFixed(1) + '" x2="' + cx.toFixed(1) + '" y2="' + topY.toFixed(1) + '" stroke="#D4D4D4" stroke-width="1" stroke-dasharray="2 2"/>' +
          '<line class="chart-cursor-line" x1="' + cx.toFixed(1) + '" y1="' + padT + '" x2="' + cx.toFixed(1) + '" y2="' + baseY + '" stroke="#000000" stroke-width="1" stroke-dasharray="2 2"/>' +
          '<rect class="chart-cursor-line" x="' + (cx - 3.2).toFixed(1) + '" y="' + (topY - 3.2).toFixed(1) + '" width="6.4" height="6.4" fill="#1E40AF" stroke="#FFFFFF" stroke-width="1"/>' +
        '</g>';
    });

    const svgHtml =
      '<svg class="chart-svg frameworks-stacked-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + escAttr(isDe ? 'Gestapelte IOTA Frameworks Aktivität' : 'Stacked IOTA Frameworks Activity Chart') + '">' +
        gridSvg +
        barsSvg +
        peakSvg +
        xSvg +
        hitsSvg +
      '</svg>';
    if (container) container.innerHTML = svgHtml;
    return svgHtml;
  }

  /* ------------------------------------------------------------------------
     10B. Salus Mainnet DWR Trade Timeline Chart (#project/salus-platform)
          Monthly stacked DWR NFT mints (Legacy v1 vs v2 Burned Launch Test vs
          v2 Live Tokenized vs v2 Financed/FHC) + Cumulative Mainnet DWRs line.
          Supports (salusTrades, opts), (containerEl, salusTrades, opts),
          (null, salusTrades, opts), and auto-extracts snapshot.salus_trades.
     ------------------------------------------------------------------------ */
  function renderSalusTradeTimelineChart(arg1, arg2, arg3) {
    let container = null;
    let rawSource = null;
    let opts = {};
    if (isDomContainer(arg1)) {
      container = arg1;
      rawSource = arg2;
      opts = arg3 || {};
    } else if (arg1 === null && arg2 && typeof arg2 === 'object') {
      rawSource = arg2;
      opts = arg3 || {};
    } else {
      rawSource = arg1;
      opts = arg2 || {};
    }

    const lang = (opts && opts.lang) || 'en';
    const isDe = lang === 'de';
    const source = (rawSource && rawSource.salus_trades && typeof rawSource.salus_trades === 'object')
      ? rawSource.salus_trades
      : (rawSource || {});

    const vp = getChartViewport(opts, {
      deskW: 1080, deskH: 296, deskPadL: 56, deskPadR: 58, deskPadT: 46, deskPadB: 38,
      mobH: 248, mobPadT: 36, mobHeader: true, dualY: true
    });
    const w = vp.w;
    const h = vp.h;
    const padL = vp.padL;
    const padR = vp.padR;
    const padT = vp.padT;
    const padB = vp.padB;
    const plotW = vp.plotW;
    const plotH = vp.plotH;
    const baseY = padT + plotH;

    const monthsShortEn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthsShortDe = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
    const monthsLongEn = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const monthsLongDe = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];

    function fmtSalusYmShort(ym) {
      if (!ym || ym.length < 7) return String(ym || '');
      const mIdx = parseInt(ym.slice(5, 7), 10) - 1;
      const arr = isDe ? monthsShortDe : monthsShortEn;
      return (arr[mIdx] || ym.slice(5, 7)) + " '" + ym.slice(2, 4);
    }

    function fmtSalusYmLong(ym) {
      if (!ym || ym.length < 7) return String(ym || '');
      const mIdx = parseInt(ym.slice(5, 7), 10) - 1;
      const arr = isDe ? monthsLongDe : monthsLongEn;
      return (arr[mIdx] || ym.slice(5, 7)) + ' ' + ym.slice(0, 4);
    }

    function extractYm(ts) {
      if (!ts) return '';
      const s = String(ts).trim();
      if (/^\d{4}-\d{2}/.test(s)) return s.slice(0, 7);
      return '';
    }

    function nextYm(ym) {
      let y = parseInt(ym.slice(0, 4), 10);
      let m = parseInt(ym.slice(5, 7), 10) + 1;
      if (m > 12) {
        m = 1;
        y += 1;
      }
      return String(y) + '-' + String(m).padStart(2, '0');
    }

    const v1Parcels = (source.v1_legacy && Array.isArray(source.v1_legacy.parcels)) ? source.v1_legacy.parcels : [];
    const v2Trades = Array.isArray(source.v2_trades) ? source.v2_trades : [];
    const genesisHl = (source.v1_legacy && source.v1_legacy.genesis_parcel_highlight) || null;

    const byMonth = {};
    function ensureMonth(ym) {
      if (!byMonth[ym]) {
        byMonth[ym] = {
          ym: ym,
          v1Count: 0,
          v2BurnedCount: 0,
          v2LiveUnfinancedCount: 0,
          v2FinancedCount: 0,
          v2TotalCount: 0,
          total: 0,
          cumTotal: 0,
          hasGenesis: false,
          genesisRef: '',
          genesisMaterial: '',
          genesisWeightKg: null,
          fhcNumbers: [],
          materials: {},
          v2CompGasIota: 0,
          v2NetGasIota: 0
        };
      }
      return byMonth[ym];
    }

    function addMaterial(bucket, material, formType) {
      const mStr = String(material || '').trim();
      const fStr = String(formType || '').trim();
      const key = mStr && fStr ? (mStr + ' · ' + fStr) : (mStr || fStr || '');
      if (!key) return;
      bucket.materials[key] = (bucket.materials[key] || 0) + 1;
    }

    const genesisRefCode = genesisHl && genesisHl.ref_code ? String(genesisHl.ref_code) : '';
    const genesisYmHint = genesisHl ? extractYm(genesisHl.date_created_utc || genesisHl.minted_date_utc) : '';

    v1Parcels.forEach(function (p) {
      const ym = extractYm(p && (p.date_created_utc || p.minted_date_utc || p.minted_at_utc));
      if (!ym) return;
      const b = ensureMonth(ym);
      b.v1Count += 1;
      addMaterial(b, p.material, p.form_type);
      const isGen = (genesisRefCode && p.ref_code === genesisRefCode) || (p.parcel_index === 1 && (!genesisYmHint || ym === genesisYmHint));
      if (isGen) {
        b.hasGenesis = true;
        b.genesisRef = p.ref_code || genesisRefCode;
        b.genesisMaterial = p.material || (genesisHl && genesisHl.material) || 'Tantalum';
        const wKg = Number(p.net_weight_kg != null ? p.net_weight_kg : (genesisHl && genesisHl.net_weight_kg));
        if (!Number.isNaN(wKg) && wKg > 0) b.genesisWeightKg = wKg;
      }
    });

    let earliestV2Ym = '';
    v2Trades.forEach(function (t) {
      const ym = extractYm(t && (t.minted_at_utc || t.date_created_utc || t.created_at_utc));
      if (!ym) return;
      if (!earliestV2Ym || ym < earliestV2Ym) earliestV2Ym = ym;
      const b = ensureMonth(ym);
      b.v2TotalCount += 1;
      const statusStr = String(t.status || '').toLowerCase();
      const isBurnedOrTest = statusStr === 'burned' || t.is_likely_test === true;
      const fhcArr = Array.isArray(t.funder_holding_certificates) ? t.funder_holding_certificates : [];
      const hasFinancing = Boolean((t.dwr_page && t.dwr_page.financing_accepted) || fhcArr.length > 0);

      if (isBurnedOrTest) {
        b.v2BurnedCount += 1;
      } else if (hasFinancing) {
        b.v2FinancedCount += 1;
      } else {
        b.v2LiveUnfinancedCount += 1;
      }

      fhcArr.forEach(function (f) {
        if (f && f.number && b.fhcNumbers.indexOf(String(f.number)) === -1) {
          b.fhcNumbers.push(String(f.number));
        }
      });

      const dwrPg = t.dwr_page || {};
      addMaterial(b, t.material || dwrPg.material, t.form_type || dwrPg.form_type);

      const compGas = Number(t.comp_gas_burned_iota || 0);
      const netGas = Number(t.net_gas_iota || 0);
      if (!Number.isNaN(compGas) && compGas > 0) b.v2CompGasIota += compGas;
      if (!Number.isNaN(netGas) && netGas > 0) b.v2NetGasIota += netGas;
    });

    const populatedYms = Object.keys(byMonth).sort();
    if (!populatedYms.length) {
      const emptyMsg = isDe
        ? 'Keine verifizierten Salus-Mainnet-DWR-Zeitreihendaten verfügbar'
        : 'No verified Salus Mainnet DWR timeline data available';
      const emptySvg =
        '<svg class="chart-svg salus-trade-timeline-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + escAttr(isDe ? 'Salus Mainnet DWR Zeitachse' : 'Salus Mainnet DWR Timeline Chart') + '">' +
          '<rect x="' + padL + '" y="' + padT + '" width="' + plotW + '" height="' + plotH + '" fill="#FAFAFA" stroke="#E5E7EB" stroke-width="1"/>' +
          '<text x="' + (padL + plotW / 2).toFixed(1) + '" y="' + (padT + plotH / 2 + 4).toFixed(1) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="' + (vp.mobile ? '11.5' : '11') + '" fill="#737373">' + escText(vp.mobile ? truncText(emptyMsg, 34) : emptyMsg) + '</text>' +
        '</svg>';
      if (container) container.innerHTML = emptySvg;
      return emptySvg;
    }

    const startYm = populatedYms[0];
    const endYm = populatedYms[populatedYms.length - 1];
    const months = [];
    let cursorYm = startYm;
    let safety = 0;
    while (cursorYm <= endYm && safety < 240) {
      months.push(ensureMonth(cursorYm));
      cursorYm = nextYm(cursorYm);
      safety += 1;
    }

    let runningCum = 0;
    let maxMonthly = 0;
    let genesisIdx = -1;
    let v2StartIdx = -1;
    let latestV2LiveIdx = -1;

    months.forEach(function (m, idx) {
      m.total = m.v1Count + m.v2BurnedCount + m.v2LiveUnfinancedCount + m.v2FinancedCount;
      runningCum += m.total;
      m.cumTotal = runningCum;
      if (m.total > maxMonthly) maxMonthly = m.total;
      if (m.hasGenesis && genesisIdx === -1) genesisIdx = idx;
      if (earliestV2Ym && m.ym === earliestV2Ym && v2StartIdx === -1) v2StartIdx = idx;
      if ((m.v2LiveUnfinancedCount + m.v2FinancedCount) > 0) latestV2LiveIdx = idx;

      const matPairs = Object.keys(m.materials).map(function (k) {
        return { label: k, count: m.materials[k] };
      }).sort(function (a, b) {
        return b.count - a.count || a.label.localeCompare(b.label);
      });
      if (matPairs.length) {
        m.materialSummary = matPairs.slice(0, 3).map(function (mp) {
          return mp.count > 1 ? (mp.label + ' (' + mp.count + ')') : mp.label;
        }).join(', ');
      } else {
        m.materialSummary = '';
      }
    });

    if (genesisIdx === -1 && months.length > 0 && months[0].v1Count > 0) {
      genesisIdx = 0;
      months[0].hasGenesis = true;
      if (genesisHl) {
        months[0].genesisRef = genesisHl.ref_code || '';
        months[0].genesisMaterial = genesisHl.material || 'Tantalum';
        const wKg = Number(genesisHl.net_weight_kg);
        if (!Number.isNaN(wKg) && wKg > 0) months[0].genesisWeightKg = wKg;
      }
    }

    const n = months.length;
    const totalCum = runningCum;
    const steps = vp.ySteps;
    const yMaxMonthly = maxMonthly <= 20
      ? Math.max(steps, Math.ceil(Math.max(maxMonthly * 1.25, steps) / steps) * steps)
      : niceCeilingSteps(maxMonthly * 1.2, steps);
    const yMaxCum = totalCum <= 40
      ? Math.max(steps * 2, Math.ceil(Math.max(totalCum * 1.18, steps * 2) / steps) * steps)
      : niceCeilingSteps(totalCum * 1.15, steps);

    const slotW = plotW / n;
    const barW = vp.mobile ? Math.min(20, Math.max(5, slotW * 0.62)) : Math.min(34, Math.max(8, slotW * 0.56));
    function xPos(i) { return n === 1 ? padL + plotW / 2 : padL + (i + 0.5) * slotW; }
    function yPosBar(v) { return padT + (1 - Math.max(0, Number(v || 0)) / yMaxMonthly) * plotH; }
    function yPosCum(v) { return padT + (1 - Math.max(0, Number(v || 0)) / yMaxCum) * plotH; }

    // 1. Header, Dual Y-Axes & Horizontal Gridlines
    let gridSvg = '';
    for (let t = 0; t <= steps; t++) {
      const vBar = (yMaxMonthly / steps) * t;
      const vCum = (yMaxCum / steps) * t;
      const y = yPosBar(vBar);
      gridSvg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + y.toFixed(1) + '" stroke="' + (t === 0 ? '#000000' : (vp.mobile ? '#E2E2E2' : '#EFEFEF')) + '" stroke-width="1"/>';
      if (vp.insetY) {
        gridSvg += svgInsetYLabel(padL + 2, y, fmtInt(vBar), { anchor: 'start', fill: t === 0 ? '#000000' : '#52525B', fs: vp.fsAxis });
        gridSvg += svgInsetYLabel(w - padR - 2, y, fmtInt(vCum), { anchor: 'end', fill: '#000000', fs: vp.fsAxis });
      } else {
        gridSvg += '<text x="' + (padL - 10) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="11" fill="' + (t === 0 ? '#000000' : '#525252') + '">' + fmtInt(vBar) + '</text>';
        gridSvg += '<text x="' + (w - padR + 10) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="start" font-family="IBM Plex Mono, monospace" font-size="11" fill="' + (t === 0 ? '#000000' : '#737373') + '">' + fmtInt(vCum) + '</text>';
      }
    }

    const titleLeft = isDe
      ? 'SALUS MAINNET-DWR-ZEITACHSE · MONATLICHE MINTS & KUMULIERTE NFTs'
      : 'SALUS MAINNET DWR TIMELINE · MONTHLY MINTS & CUMULATIVE NFTs';
    const axisHintRight = isDe
      ? 'LINKS: MONATLICHE DWRs · RECHTS: KUMULIERT'
      : 'LEFT: MONTHLY DWRs · RIGHT: CUMULATIVE';

    if (vp.mobile) {
      gridSvg += svgMobHeader(
        vp,
        'SALUS DWRs · v1/v2',
        fmtInt(totalCum) + (isDe ? ' GESAMT' : ' TOTAL'),
        { leftFill: '#000000', rightFill: '#15803D' }
      );
    } else {
      gridSvg += '<text x="' + padL + '" y="16" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="#000000">' + escText(titleLeft) + '</text>';
      gridSvg += '<text x="' + (w - padR) + '" y="16" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10" fill="#737373">' + escText(axisHintRight) + '</text>';
      gridSvg +=
        '<text x="' + padL + '" y="32" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#525252">' +
          '<tspan fill="#525252" font-weight="600">■ Legacy v1</tspan>   ' +
          '<tspan fill="#737373" font-weight="600">' + escText(isDe ? '□ v2 Test (Burned)' : '□ v2 Burned Test') + '</tspan>   ' +
          '<tspan fill="#1E40AF" font-weight="600">■ v2 Live</tspan>   ' +
          '<tspan fill="#15803D" font-weight="600">' + escText(isDe ? '■ v2 Finanziert (FHC)' : '■ v2 Financed (FHC)') + '</tspan>   ' +
          '<tspan fill="#000000" font-weight="600">' + escText(isDe ? '━ Kumulierte DWRs' : '━ Cumulative DWRs') + '</tspan>' +
        '</text>';
    }

    // 2. Stacked Monthly Columns (0px corner radius)
    let barsSvg = '';
    months.forEach(function (m, i) {
      const cx = xPos(i);
      const bx = cx - barW / 2;
      if (m.total === 0) {
        barsSvg += '<rect x="' + (cx - Math.min(8, barW * 0.35)).toFixed(2) + '" y="' + (baseY - 1.5).toFixed(1) + '" width="' + (Math.min(16, barW * 0.7)).toFixed(2) + '" height="1.5" fill="#D4D4D4"/>';
        return;
      }

      let acc = 0;
      if (m.v1Count > 0) {
        const yB = yPosBar(acc);
        const yT = yPosBar(acc + m.v1Count);
        const sh = Math.max(2, yB - yT);
        barsSvg += '<rect x="' + bx.toFixed(2) + '" y="' + (yB - sh).toFixed(1) + '" width="' + barW.toFixed(2) + '" height="' + sh.toFixed(1) + '" fill="#525252" fill-opacity="0.82"/>';
        if (m.hasGenesis) {
          const capH = Math.min(2.5, sh);
          barsSvg += '<rect x="' + bx.toFixed(2) + '" y="' + (yB - sh).toFixed(1) + '" width="' + barW.toFixed(2) + '" height="' + capH.toFixed(1) + '" fill="#B45309"/>';
        }
        acc += m.v1Count;
      }

      if (m.v2BurnedCount > 0) {
        const yB = yPosBar(acc);
        const yT = yPosBar(acc + m.v2BurnedCount);
        const sh = Math.max(3, yB - yT);
        barsSvg += '<rect x="' + (bx + 0.5).toFixed(2) + '" y="' + (yB - sh + 0.5).toFixed(1) + '" width="' + Math.max(2, barW - 1).toFixed(2) + '" height="' + Math.max(2, sh - 1).toFixed(1) + '" fill="#E5E5E5" stroke="#737373" stroke-width="1" stroke-dasharray="3 2"/>';
        acc += m.v2BurnedCount;
      }

      if (m.v2LiveUnfinancedCount > 0) {
        const yB = yPosBar(acc);
        const yT = yPosBar(acc + m.v2LiveUnfinancedCount);
        const sh = Math.max(2, yB - yT);
        barsSvg += '<rect x="' + bx.toFixed(2) + '" y="' + (yB - sh).toFixed(1) + '" width="' + barW.toFixed(2) + '" height="' + sh.toFixed(1) + '" fill="#1E40AF" fill-opacity="0.88"/>';
        acc += m.v2LiveUnfinancedCount;
      }

      if (m.v2FinancedCount > 0) {
        const yB = yPosBar(acc);
        const yT = yPosBar(acc + m.v2FinancedCount);
        const sh = Math.max(2, yB - yT);
        barsSvg += '<rect x="' + bx.toFixed(2) + '" y="' + (yB - sh).toFixed(1) + '" width="' + barW.toFixed(2) + '" height="' + sh.toFixed(1) + '" fill="#15803D" fill-opacity="0.92"/>';
        acc += m.v2FinancedCount;
      }

      if (vp.showInlineBarLabels) {
        const topY = yPosBar(acc);
        const labelFill = m.v2FinancedCount > 0 ? '#15803D' : m.v2LiveUnfinancedCount > 0 ? '#1E40AF' : m.v2BurnedCount > 0 && m.v1Count === 0 ? '#737373' : '#262626';
        barsSvg += '<text x="' + cx.toFixed(1) + '" y="' + Math.max(padT + 10, topY - 5.5).toFixed(1) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="' + labelFill + '" paint-order="stroke" stroke="#FFFFFF" stroke-width="2.5">' + fmtInt(m.total) + '</text>';
      }
    });

    // 3. Cumulative Mainnet DWR Line (Right Y-Axis)
    const cumPts = months.map(function (m, i) {
      return [xPos(i), yPosCum(m.cumTotal)];
    });
    const cumPolyStr = cumPts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    let cumSvg = '';
    if (cumPts.length >= 2) {
      cumSvg += '<polyline fill="none" stroke="#FFFFFF" stroke-width="4" points="' + cumPolyStr + '"/>';
      cumSvg += '<polyline fill="none" stroke="#000000" stroke-width="' + swBoost(1.85, vp) + '" points="' + cumPolyStr + '"/>';
    }
    const lastPt = cumPts[cumPts.length - 1];
    cumSvg += '<rect x="' + (lastPt[0] - 3.5).toFixed(1) + '" y="' + (lastPt[1] - 3.5).toFixed(1) + '" width="7" height="7" fill="#000000" stroke="#FFFFFF" stroke-width="1.2"/>';

    if (!vp.mobile) {
      const cumBadgeTxt = fmtInt(totalCum) + (isDe ? ' GESAMT' : ' TOTAL');
      const cumBadgeY = Math.max(padT + 14, lastPt[1] - 11);
      cumSvg += '<text x="' + (w - padR - 4) + '" y="' + cumBadgeY.toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="#000000" paint-order="stroke" stroke="#FFFFFF" stroke-width="3">' + escText(cumBadgeTxt) + '</text>';
    }

    // 4. Editorial Milestone & Callout Annotations
    let annoSvg = '';

    // 4a. Genesis Parcel Callout (Amber #B45309 — desktop only)
    if (!vp.mobile && genesisIdx >= 0) {
      const gm = months[genesisIdx];
      const gx = xPos(genesisIdx);
      const gyBarTop = yPosBar(gm.total);
      const genTitle = (isDe ? 'GENESIS-DWR (' : 'GENESIS DWR (') + fmtSalusYmShort(gm.ym).toUpperCase() + ')';
      const genMat = gm.genesisMaterial || 'Tantalum';
      const genWeightStr = gm.genesisWeightKg != null
        ? (isDe ? String(gm.genesisWeightKg).replace('.', ',') : String(gm.genesisWeightKg)) + ' kg'
        : '';
      const genSub = genWeightStr ? (genMat + ' · ' + genWeightStr) : genMat;
      const genX = Math.max(padL + 6, gx - 24);
      const genY1 = padT + 16;
      const genY2 = genY1 + 11;
      const leaderBottom = Math.max(genY2 + 6, gyBarTop - 16);
      if (leaderBottom > genY2 + 8) {
        annoSvg += '<line x1="' + gx.toFixed(1) + '" y1="' + (genY2 + 5).toFixed(1) + '" x2="' + gx.toFixed(1) + '" y2="' + leaderBottom.toFixed(1) + '" stroke="#B45309" stroke-opacity="0.5" stroke-width="1" stroke-dasharray="2 2"/>';
      }
      annoSvg += '<text x="' + genX.toFixed(1) + '" y="' + genY1.toFixed(1) + '" text-anchor="start" font-family="IBM Plex Mono, monospace" font-size="10" font-weight="600" fill="#B45309" paint-order="stroke" stroke="#FFFFFF" stroke-width="2.5">' + escText(genTitle) + '</text>';
      annoSvg += '<text x="' + genX.toFixed(1) + '" y="' + genY2.toFixed(1) + '" text-anchor="start" font-family="IBM Plex Mono, monospace" font-size="10" fill="#525252" paint-order="stroke" stroke="#FFFFFF" stroke-width="2.5">' + escText(genSub) + '</text>';
    }

    // 4b. v2 Single-Package Cutover Milestone Line (Cobalt #1E40AF)
    let cutX = -1;
    if (v2StartIdx > 0) {
      cutX = xPos(v2StartIdx) - slotW / 2;
      annoSvg += '<line x1="' + cutX.toFixed(1) + '" y1="' + padT + '" x2="' + cutX.toFixed(1) + '" y2="' + baseY + '" stroke="#1E40AF" stroke-width="1.2" stroke-dasharray="4 3"/>';
      if (!vp.mobile) {
        const placeLeft = (cutX - padL) > 195;
        const lx = placeLeft ? (cutX - 7) : (cutX + 7);
        const anchor = placeLeft ? 'end' : 'start';
        const cutTitle = isDe
          ? (placeLeft ? 'v2-EINZELPAKET-WECHSEL →' : '← v2-EINZELPAKET-WECHSEL')
          : (placeLeft ? 'v2 SINGLE-PACKAGE CUTOVER →' : '← v2 SINGLE-PACKAGE CUTOVER');
        const cutSub = fmtSalusYmShort(months[v2StartIdx].ym) + (isDe ? ' · 1 Paket / alle DWRs' : ' · 1 pkg / all DWRs');
        annoSvg += '<text x="' + lx.toFixed(1) + '" y="' + (padT + 14).toFixed(1) + '" text-anchor="' + anchor + '" font-family="IBM Plex Mono, monospace" font-size="10" font-weight="600" fill="#1E40AF" paint-order="stroke" stroke="#FFFFFF" stroke-width="3">' + escText(cutTitle) + '</text>';
        annoSvg += '<text x="' + lx.toFixed(1) + '" y="' + (padT + 25).toFixed(1) + '" text-anchor="' + anchor + '" font-family="IBM Plex Mono, monospace" font-size="10" fill="#525252" paint-order="stroke" stroke="#FFFFFF" stroke-width="3">' + escText(cutSub) + '</text>';
      }
    }

    // 4c. Latest Active v2 Month / FHC Highlight (Emerald #15803D — desktop only)
    if (!vp.mobile && latestV2LiveIdx >= 0) {
      const lm = months[latestV2LiveIdx];
      const lxCenter = xPos(latestV2LiveIdx);
      const lBarTop = yPosBar(lm.total);
      const lCumY = yPosCum(lm.cumTotal);
      const liveTot = lm.v2LiveUnfinancedCount + lm.v2FinancedCount;
      const line1 = fmtSalusYmShort(lm.ym).toUpperCase() + ' · ' + fmtInt(liveTot) + ' LIVE';
      const line2 = lm.v2FinancedCount > 0
        ? (fmtInt(lm.v2FinancedCount) + (isDe ? ' FINANZIERT (FHC)' : ' FINANCED (FHC)'))
        : (isDe ? 'v2 LIVE TOKENISIERT' : 'v2 LIVE TOKENIZED');

      const placeEnd = lxCenter > (w - padR - 120);
      const txtX = placeEnd ? (w - padR - 4) : Math.max(cutX > 0 ? cutX + 8 : padL + 8, lxCenter);
      const txtAnchor = placeEnd ? 'end' : 'middle';
      // Position safely between cumulative line and bar top when room exists
      const midSpaceY = Math.max(lCumY + 26, Math.min(lBarTop - 44, (lCumY + lBarTop) / 2 + 12));
      if (lBarTop - lCumY > 64) {
        const y1 = Math.max(padT + 38, Math.min(lBarTop - 36, midSpaceY));
        const y2 = y1 + 11;
        const leaderEnd = lBarTop - 16;
        if (leaderEnd > y2 + 6) {
          annoSvg += '<line x1="' + lxCenter.toFixed(1) + '" y1="' + (y2 + 4).toFixed(1) + '" x2="' + lxCenter.toFixed(1) + '" y2="' + leaderEnd.toFixed(1) + '" stroke="#15803D" stroke-opacity="0.55" stroke-width="1" stroke-dasharray="2 2"/>';
        }
        annoSvg += '<text x="' + txtX.toFixed(1) + '" y="' + y1.toFixed(1) + '" text-anchor="' + txtAnchor + '" font-family="IBM Plex Mono, monospace" font-size="10" font-weight="600" fill="#15803D" paint-order="stroke" stroke="#FFFFFF" stroke-width="2.5">' + escText(line1) + '</text>';
        annoSvg += '<text x="' + txtX.toFixed(1) + '" y="' + y2.toFixed(1) + '" text-anchor="' + txtAnchor + '" font-family="IBM Plex Mono, monospace" font-size="10" fill="#15803D" paint-order="stroke" stroke="#FFFFFF" stroke-width="2.5">' + escText(line2) + '</text>';
      }
    }

    // 5. Non-overlapping X-Axis Month Labels
    let xSvg = '';
    if (vp.mobile) {
      const mobXIdx = pickMobileXTicks(n, xPos, vp, 74);
      mobXIdx.forEach(function (i) {
        const cx = xPos(i);
        const isHighlightTick = i === v2StartIdx || i === latestV2LiveIdx;
        xSvg += '<line x1="' + cx.toFixed(1) + '" y1="' + baseY + '" x2="' + cx.toFixed(1) + '" y2="' + (baseY + 4) + '" stroke="#000000" stroke-width="1"/>';
        xSvg += svgEdgeSafeXTick(cx, h - 8, fmtSalusYmShort(months[i].ym), vp, {
          fill: i === latestV2LiveIdx ? '#15803D' : i === v2StartIdx ? '#1E40AF' : '#52525B',
          fw: isHighlightTick ? '600' : ''
        });
      });
    } else {
      const candIdx = [];
      if (n <= 9) {
        for (let i = 0; i < n; i++) candIdx.push(i);
      } else {
        const step = Math.max(2, Math.ceil((n - 1) / 8));
        for (let i = 0; i < n; i += step) candIdx.push(i);
        if (v2StartIdx > 0 && candIdx.indexOf(v2StartIdx) === -1) candIdx.push(v2StartIdx);
        if (candIdx.indexOf(n - 1) === -1) candIdx.push(n - 1);
        candIdx.sort(function (a, b) { return a - b; });
      }

      const keptIdx = [];
      const lastIdx = n - 1;
      candIdx.forEach(function (idx) {
        const cx = xPos(idx);
        if (idx === lastIdx) {
          while (keptIdx.length > 0 && (cx - xPos(keptIdx[keptIdx.length - 1])) < 54 && keptIdx[keptIdx.length - 1] !== 0) {
            keptIdx.pop();
          }
          if (keptIdx.length === 0 || (cx - xPos(keptIdx[keptIdx.length - 1])) >= 46) {
            keptIdx.push(idx);
          }
          return;
        }
        if (keptIdx.length === 0 || (cx - xPos(keptIdx[keptIdx.length - 1])) >= 54) {
          keptIdx.push(idx);
        }
      });

      keptIdx.forEach(function (i) {
        const cx = xPos(i);
        const isHighlightTick = i === v2StartIdx || i === latestV2LiveIdx;
        xSvg += '<line x1="' + cx.toFixed(1) + '" y1="' + baseY + '" x2="' + cx.toFixed(1) + '" y2="' + (baseY + 4) + '" stroke="#000000" stroke-width="1"/>';
        xSvg += '<text x="' + cx.toFixed(1) + '" y="' + (h - 11) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="' + (isHighlightTick ? '600' : '400') + '" fill="' + (i === latestV2LiveIdx ? '#15803D' : i === v2StartIdx ? '#1E40AF' : '#525252') + '">' + escText(fmtSalusYmShort(months[i].ym)) + '</text>';
      });
    }

    // 6. Interactive Crosshair & Rich Tooltip Hit Targets
    let hitsSvg = '';
    months.forEach(function (m, i) {
      const cx = xPos(i);
      const rx = Math.max(padL, cx - slotW / 2);
      const rw = Math.min(w - padR, cx + slotW / 2) - rx;
      const topBarY = yPosBar(m.total);
      const cumY = yPosCum(m.cumTotal);

      const tipRows = [
        [isDe ? 'Neue DWRs (Monat)' : 'New DWRs (Month)', fmtInt(m.total) + (m.total === 1 ? ' NFT' : ' NFTs'), '#000000'],
        [isDe ? 'Kumuliert (Mainnet)' : 'Cumulative (Mainnet)', fmtInt(m.cumTotal) + (m.cumTotal === 1 ? ' DWR' : ' DWRs'), '#000000']
      ];

      if (m.total > 0) {
        tipRows.push(['---', '', '']);
        if (m.v1Count > 0) {
          tipRows.push([isDe ? 'Legacy v1 (1 Pkg/Parcel)' : 'Legacy v1 (1 Pkg/Parcel)', fmtInt(m.v1Count) + ' Live', '#525252']);
        }
        if (m.v2FinancedCount > 0) {
          const fhcTag = m.fhcNumbers.length ? (' · ' + m.fhcNumbers.join(', ')) : '';
          tipRows.push([isDe ? 'v2 Finanziert + FHC' : 'v2 Financed + FHC', fmtInt(m.v2FinancedCount) + fhcTag, '#15803D']);
        }
        if (m.v2LiveUnfinancedCount > 0) {
          tipRows.push([isDe ? 'v2 Live Tokenisiert' : 'v2 Live Tokenized', fmtInt(m.v2LiveUnfinancedCount) + ' Live', '#1E40AF']);
        }
        if (m.v2BurnedCount > 0) {
          tipRows.push([isDe ? 'v2 Launch-Test (Burned)' : 'v2 Launch Test (Burned)', fmtInt(m.v2BurnedCount) + ' Burned', '#737373']);
        }
        if (m.materialSummary) {
          const matDisplay = m.hasGenesis && m.genesisWeightKg != null
            ? (m.materialSummary + ' (' + (isDe ? String(m.genesisWeightKg).replace('.', ',') : String(m.genesisWeightKg)) + ' kg)')
            : m.materialSummary;
          tipRows.push([isDe ? 'Rohstoffe / Form' : 'Materials / Form', matDisplay, '#525252']);
        }
        if (m.v2CompGasIota > 0 || m.v2NetGasIota > 0) {
          tipRows.push(['---', '', '']);
          if (m.v2CompGasIota > 0) {
            tipRows.push([isDe ? 'v2 Comp-Gas Verbrannt' : 'v2 Comp Gas Burned', fmtIotaExact(m.v2CompGasIota, 4), '#B45309']);
          }
          if (m.v2NetGasIota > 0) {
            tipRows.push([isDe ? 'v2 Netto-Gas' : 'v2 Net Gas Paid', fmtIotaExact(m.v2NetGasIota, 4), '#525252']);
          }
        }
      } else {
        tipRows.push([isDe ? 'Monatsstatus' : 'Monthly Status', isDe ? 'Keine neuen Mainnet-Mints' : 'No new Mainnet mints', '#737373']);
      }

      let tipNote = '';
      if (m.hasGenesis) {
        const refLabel = m.genesisRef || 'TA-250530-PRI.001';
        tipNote = isDe
          ? ('Genesis-Mainnet-Parcel ' + refLabel + ' (' + (m.genesisMaterial || 'Tantalum') + (m.genesisWeightKg != null ? (', ' + String(m.genesisWeightKg).replace('.', ',') + ' kg') : '') + ').')
          : ('Genesis Mainnet parcel ' + refLabel + ' (' + (m.genesisMaterial || 'Tantalum') + (m.genesisWeightKg != null ? (', ' + String(m.genesisWeightKg) + ' kg') : '') + ').');
      } else if (i === v2StartIdx) {
        tipNote = isDe
          ? 'Wechsel auf das Salus-v2-Einzelpaket (alle neuen DWRs unter einer Package-ID).'
          : 'Transition to Salus v2 single-package architecture (all new DWRs under one package ID).';
      } else if (m.v2FinancedCount > 0) {
        tipNote = isDe
          ? 'Enthält aktive Mainnet-Finanzierung & On-Chain-Funder-Holding-Certificate (FHC).'
          : 'Includes active Mainnet financing & on-chain Funder Holding Certificate (FHC).';
      }

      const tipTitle = fmtSalusYmLong(m.ym) + ' · SALUS DWRs';
      const noteAttr = tipNote ? (' data-tip-note="' + escAttr(tipNote) + '"') : '';

      hitsSvg +=
        '<g class="chart-hit tip-trigger" data-cx="' + cx.toFixed(1) + '" data-tip-title="' + escAttr(tipTitle) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '"' + noteAttr + '>' +
          '<rect x="' + rx.toFixed(2) + '" y="' + padT + '" width="' + Math.max(2, rw).toFixed(2) + '" height="' + plotH + '" fill="transparent"/>' +
          '<line class="chart-cursor-line" x1="' + padL + '" y1="' + topBarY.toFixed(1) + '" x2="' + cx.toFixed(1) + '" y2="' + topBarY.toFixed(1) + '" stroke="#D4D4D4" stroke-width="1" stroke-dasharray="2 2"/>' +
          '<line class="chart-cursor-line" x1="' + cx.toFixed(1) + '" y1="' + cumY.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + cumY.toFixed(1) + '" stroke="#D4D4D4" stroke-width="1" stroke-dasharray="2 2"/>' +
          '<line class="chart-cursor-line" x1="' + cx.toFixed(1) + '" y1="' + padT + '" x2="' + cx.toFixed(1) + '" y2="' + baseY + '" stroke="#000000" stroke-width="1" stroke-dasharray="2 2"/>' +
          '<rect class="chart-cursor-line" x="' + (cx - 3.2).toFixed(1) + '" y="' + (cumY - 3.2).toFixed(1) + '" width="6.4" height="6.4" fill="#000000" stroke="#FFFFFF" stroke-width="1"/>' +
        '</g>';
    });

    const svgHtml =
      '<svg class="chart-svg salus-trade-timeline-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + escAttr(isDe ? 'Salus Mainnet DWR Zeitachse' : 'Salus Mainnet DWR Trade Timeline Chart') + '">' +
        gridSvg +
        barsSvg +
        cumSvg +
        annoSvg +
        xSvg +
        hitsSvg +
      '</svg>';
    if (container) container.innerHTML = svgHtml;
    return svgHtml;
  }

  /* ------------------------------------------------------------------------
     11. Compact Swiss Gallery Hero Chart Renderer (Wave 7 · R06-C / R03-C / R08-A)
         Gallery-proportioned SVG (viewBox="0 0 640 270", 0 box clutter, seamless
         #FFFFFF paper, >= 10.5px typography, color-matched <tspan> legends, rich
         hover .tip-trigger tooltips, EN & DE, strictly IOTA units ONLY).
         Supports BOTH (kind, snapshot, opts) and (containerEl, kind, snapshot, opts).
         14 canonical kinds:
           realworld | monetary | defi | exchanges | whales | salus | usdt0 |
           vusd | lst | wallets | gasless | names | realmarkets | pools
     ------------------------------------------------------------------------ */
  function renderCompactHeroChart(arg1, arg2, arg3, arg4) {
    let container = null;
    let rawKind = '';
    let snapshot = null;
    let opts = {};
    if (isDomContainer(arg1)) {
      container = arg1;
      rawKind = arg2;
      snapshot = arg3;
      opts = arg4 || {};
    } else {
      rawKind = arg1;
      snapshot = arg2;
      opts = arg3 || {};
    }

    const lang = (opts && opts.lang) || 'en';
    const isDe = lang === 'de';
    const snap = (snapshot && typeof snapshot === 'object') ? snapshot : {};
    const sh = snap.sentio_historical || {};
    const partialDay = (sh.partial_today_utc && sh.partial_today_utc.date_utc) || '';

    const KIND_ALIAS = {
      'realworld': 'realworld',
      'real-world': 'realworld',
      'rw': 'realworld',
      'monetary': 'monetary',
      'staking': 'monetary',
      'yield': 'monetary',
      'defi': 'defi',
      'tvl': 'defi',
      'exchanges': 'exchanges',
      'cex': 'exchanges',
      'exchange': 'exchanges',
      'whales': 'whales',
      'whale': 'whales',
      'salus': 'salus',
      'salus-platform': 'salus',
      'usdt0': 'usdt0',
      'bridge': 'usdt0',
      'usdt0-bridge': 'usdt0',
      'vusd': 'vusd',
      'vusd-peg': 'vusd',
      'lst': 'lst',
      'lst-staking': 'lst',
      'wallets': 'wallets',
      'wallets-builders': 'wallets',
      'adoption': 'wallets',
      'gasless': 'gasless',
      'gasless-ux': 'gasless',
      'sponsorship': 'gasless',
      'names': 'names',
      'iota-names': 'names',
      'realmarkets': 'realmarkets',
      'real-markets': 'realmarkets',
      'pools': 'pools',
      'pools-finance': 'pools'
    };
    const kindKey = String(rawKind || '').trim().toLowerCase();
    const kind = KIND_ALIAS[kindKey] || kindKey || 'realworld';

    const chartVp = getChartViewport(opts, {
      deskW: 640, deskH: 270, deskPadL: 48, deskPadR: 16, deskPadT: 48, deskPadB: 30,
      mobH: 230, mobPadT: 36, mobHeader: true
    });
    const isMob = chartVp.mobile;
    const W = chartVp.w;
    const H = chartVp.h;
    const MON_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const MON_DE = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];

    function fmtDayShort(iso, showYear) {
      if (!iso || String(iso).length < 10) return String(iso || '');
      const s = String(iso).slice(0, 10);
      const m = parseInt(s.slice(5, 7), 10) - 1;
      const d = parseInt(s.slice(8, 10), 10);
      const mon = (isDe ? MON_DE : MON_EN)[m] || s.slice(5, 7);
      if (showYear) return mon + " '" + s.slice(2, 4);
      return isDe ? (d + '. ' + mon) : (mon + ' ' + String(d).padStart(2, '0'));
    }

    function resolveHeroWindow(defaultKey) {
      const rawW = (opts && opts.window != null) ? String(opts.window).trim().toLowerCase() : '';
      const rawD = (opts && opts.windowDays != null) ? opts.windowDays : null;
      let key = defaultKey;
      if (rawW === '14d' || rawW === '14') key = '14d';
      else if (rawW === '30d' || rawW === '30') key = '30d';
      else if (rawW === '90d' || rawW === '90') key = '90d';
      else if (rawW === '180d' || rawW === '180') key = '180d';
      else if (rawW === 'all' || rawW === 'max' || rawW === 'all-time') key = 'all';
      else if (rawD === 'all') key = 'all';
      else if (Number.isFinite(Number(rawD)) && Number(rawD) > 0) {
        const dn = Number(rawD);
        key = dn <= 16 ? '14d' : dn <= 45 ? '30d' : dn <= 120 ? '90d' : dn <= 240 ? '180d' : 'all';
      }
      const daysMap = { '14d': 14, '30d': 30, '90d': 90, '180d': 180, 'all': null };
      const enMap = { '14d': '14D', '30d': '30D', '90d': '90D', '180d': '180D', 'all': 'ALL-TIME' };
      const deMap = { '14d': '14T', '30d': '30T', '90d': '90T', '180d': '180T', 'all': 'GESAMT' };
      const shortEn = { '14d': '14D', '30d': '30D', '90d': '90D', '180d': '180D', 'all': 'ALL' };
      const shortDe = { '14d': '14T', '30d': '30T', '90d': '90T', '180d': '180T', 'all': 'GESAMT' };
      return {
        key: key,
        days: daysMap[key],
        tag: isDe ? deMap[key] : enMap[key],
        shortTag: isDe ? shortDe[key] : shortEn[key]
      };
    }

    function buildHitIndices(n, maxHits, peakIdx) {
      if (n <= maxHits) {
        const all = [];
        for (let i = 0; i < n; i++) all.push(i);
        return all;
      }
      const set = {};
      set[0] = true;
      set[n - 1] = true;
      if (peakIdx != null && peakIdx >= 0 && peakIdx < n) set[peakIdx] = true;
      const step = (n - 1) / (maxHits - 1);
      for (let k = 0; k < maxHits; k++) set[Math.round(k * step)] = true;
      return Object.keys(set).map(function (k) { return parseInt(k, 10); }).sort(function (a, b) { return a - b; });
    }

    function fmtYmCompact(ym) {
      if (!ym || String(ym).length < 7) return String(ym || '');
      const s = String(ym).slice(0, 7);
      const m = parseInt(s.slice(5, 7), 10) - 1;
      const mon = (isDe ? MON_DE : MON_EN)[m] || s.slice(5, 7);
      return mon + " '" + s.slice(2, 4);
    }

    function fmtUsdShort(v) {
      const n = Number(v || 0);
      const sign = n < 0 ? '-' : '';
      const abs = Math.abs(n);
      if (abs >= 1e9) return sign + '$' + (abs / 1e9).toFixed(2) + 'B';
      if (abs >= 1e6) return sign + '$' + (abs / 1e6).toFixed(2) + 'M';
      if (abs >= 1e3) return sign + '$' + (abs / 1e3).toFixed(1) + 'K';
      return sign + '$' + Math.round(abs).toLocaleString('en-US');
    }

    function fmtSignedUsdShort(v) {
      const n = Number(v || 0);
      if (n === 0) return '$0';
      return (n > 0 ? '+' : '-') + fmtUsdShort(Math.abs(n));
    }

    function fmtIotaShort(v) {
      return fmtIotaCompact(v);
    }

    function fmtSignedIotaShort(v) {
      return fmtIotaCompact(v, { signed: true });
    }

    function pickSpacedTicks(n, xFn, minPx) {
      if (n <= 0) return [];
      if (n === 1) return [0];
      const gap = minPx || 74;
      const maxSlots = Math.max(2, Math.floor((xFn(n - 1) - xFn(0)) / gap) + 1);
      const raw = pickLabelIndices(n, Math.min(n, maxSlots));
      const kept = [];
      const last = n - 1;
      raw.forEach(function (idx) {
        const cx = xFn(idx);
        if (idx === last) {
          while (kept.length > 0 && (cx - xFn(kept[kept.length - 1])) < gap && kept[kept.length - 1] !== 0) {
            kept.pop();
          }
          if (kept.length === 0 || (cx - xFn(kept[kept.length - 1])) >= Math.min(54, gap)) {
            kept.push(idx);
          }
          return;
        }
        if (kept.length === 0 || (cx - xFn(kept[kept.length - 1])) >= gap) {
          kept.push(idx);
        }
      });
      return kept;
    }

    function wrapSvg(innerHtml, ariaLabel, customH) {
      const svgH = customH != null ? customH : H;
      const svg =
        '<svg class="chart-svg compact-hero-svg compact-hero-' + escAttr(kind) + '" viewBox="0 0 ' + W + ' ' + svgH + '" role="img" aria-label="' + escAttr(ariaLabel) + '">' +
          innerHtml +
        '</svg>';
      if (container) container.innerHTML = svg;
      return svg;
    }

    function renderGalleryEmpty(title, subtitle) {
      const msg = subtitle || (isDe ? 'Keine verifizierten Mainnet-Daten für diese Ansicht verfügbar.' : 'No verified Mainnet data available for this view.');
      const xL = isMob ? 8 : 16;
      const xR = W - xL;
      const maxCh = isMob ? Math.max(24, Math.floor((W - 24) / 7)) : 80;
      return wrapSvg(
        '<text x="' + xL + '" y="18" font-family="IBM Plex Mono, monospace" font-size="' + (isMob ? '11.5' : '11') + '" font-weight="600" fill="#111827">' + escText(isMob ? truncText(title, maxCh) : title) + '</text>' +
        '<line x1="' + xL + '" y1="34" x2="' + xR + '" y2="34" stroke="#ECECEC" stroke-width="1"/>' +
        '<line x1="' + xL + '" y1="' + (H - 28) + '" x2="' + xR + '" y2="' + (H - 28) + '" stroke="#ECECEC" stroke-width="1"/>' +
        '<text x="' + (W / 2).toFixed(1) + '" y="' + (H / 2 + 4).toFixed(1) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="' + (isMob ? '11.5' : '11') + '" fill="#737373">' + escText(isMob ? truncText(msg, maxCh) : msg) + '</text>',
        title
      );
    }

    // Reusable Swiss Gallery Horizontal Bar Template (zero label truncation, zero box clutter)
    function renderHorizontalGallery(cfg) {
      const rows = cfg.rows || [];
      if (!rows.length) return renderGalleryEmpty(cfg.title, cfg.emptyMsg);
      const xL = isMob ? 8 : 16;
      const xR = isMob ? (W - 8) : 624;
      const barW = xR - xL;
      const topY = isMob ? 32 : 50;
      const footReserve = cfg.footer ? (isMob ? 22 : 24) : (isMob ? 8 : 10);
      const rowStep = isMob ? 44 : Math.min(52, (H - topY - footReserve) / rows.length);
      const outH = isMob ? (topY + rows.length * rowStep + footReserve) : H;
      const maxVal = cfg.maxVal > 0 ? cfg.maxVal : Math.max.apply(null, rows.map(function (r) { return Math.max(0, Number(r.val || 0)); }).concat([1]));
      const maxLineChars = isMob ? Math.max(24, Math.floor((barW - 10) / 6.8)) : 90;

      let svg = '';
      if (isMob) {
        svg += svgMobHeader(
          chartVp,
          cfg.mobTitle || cfg.title,
          cfg.mobRightKicker != null ? cfg.mobRightKicker : (cfg.rightKicker || ''),
          { leftFill: '#111827', rightFill: cfg.rightKickerColor || '#1E40AF', y: 14 }
        );
        svg += '<line x1="' + xL + '" y1="24" x2="' + xR + '" y2="24" stroke="#ECECEC" stroke-width="1"/>';
      } else {
        svg += '<text x="' + xL + '" y="16" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="600" fill="#111827">' + escText(cfg.title) + '</text>';
        if (cfg.rightKicker) {
          svg += '<text x="' + xR + '" y="16" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="' + (cfg.rightKickerColor || '#1E40AF') + '">' + escText(cfg.rightKicker) + '</text>';
        }
        if (cfg.legendHtml) {
          svg += '<text x="' + xL + '" y="33" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#525252">' + cfg.legendHtml + '</text>';
        }
        svg += '<line x1="' + xL + '" y1="42" x2="' + xR + '" y2="42" stroke="#ECECEC" stroke-width="1"/>';
      }

      rows.forEach(function (r, idx) {
        const ry = topY + idx * rowStep;
        if (r.dividerAbove) {
          svg += '<line x1="' + xL + '" y1="' + (ry - 4).toFixed(1) + '" x2="' + xR + '" y2="' + (ry - 4).toFixed(1) + '" stroke="#D4D4D8" stroke-width="1"/>';
        }
        const pct = Math.max(0, Math.min(1, Number(r.val || 0) / maxVal));
        const fillW = Math.max(pct > 0 ? 3 : 0, pct * barW);
        const lblY = ry + 14;
        const barY = ry + 22;
        const barH = r.emphasis ? 12 : 10;

        let dispLbl = r.label;
        let dispVal = r.valText;
        if (isMob) {
          dispVal = String(r.mobValText || r.valText || '');
          const maxValCh = Math.min(dispVal.length, Math.floor(maxLineChars * 0.52));
          dispVal = truncText(dispVal, maxValCh);
          const maxLblCh = Math.max(10, maxLineChars - dispVal.length - 1);
          dispLbl = truncText(r.mobLabel || r.label, maxLblCh);
        }

        svg += '<text x="' + xL + '" y="' + lblY.toFixed(1) + '" font-family="IBM Plex Sans, sans-serif" font-size="11.5" font-weight="' + (r.emphasis ? '700' : '600') + '" fill="' + (r.emphasis ? '#000000' : '#1F2937') + '">' + escText(dispLbl) + '</text>';
        svg += '<text x="' + xR + '" y="' + lblY.toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="' + (isMob ? '11.5' : '11') + '" font-weight="600" fill="' + (r.valColor || r.color || '#111827') + '">' + escText(dispVal) + '</text>';
        svg += '<rect x="' + xL + '" y="' + barY.toFixed(1) + '" width="' + barW + '" height="' + barH + '" fill="#F4F4F5"/>';
        if (fillW > 0) {
          svg += '<rect x="' + xL + '" y="' + barY.toFixed(1) + '" width="' + fillW.toFixed(1) + '" height="' + barH + '" fill="' + (r.color || '#1E40AF') + '" fill-opacity="' + (r.emphasis ? '0.94' : '0.86') + '"/>';
        }
        if (r.subBarPct != null && r.subBarPct > 0) {
          const sbW = Math.max(2, Math.min(1, r.subBarPct) * barW);
          svg += '<rect x="' + xL + '" y="' + (barY + barH + 2).toFixed(1) + '" width="' + sbW.toFixed(1) + '" height="3" fill="' + (r.subBarColor || '#15803D') + '" fill-opacity="0.85"/>';
        }
        if (r.tipRows && r.tipRows.length) {
          svg +=
            '<g class="chart-hit tip-trigger" data-cy="' + (ry + rowStep / 2).toFixed(1) + '" data-tip-title="' + escAttr(r.tipTitle || r.label) + '" data-tip-rows="' + escAttr(JSON.stringify(r.tipRows)) + '"' + (r.tipNote ? (' data-tip-note="' + escAttr(r.tipNote) + '"') : '') + '>' +
              '<rect x="' + (xL - 4) + '" y="' + (ry - 2).toFixed(1) + '" width="' + (barW + 8) + '" height="' + Math.max(28, rowStep - 2).toFixed(1) + '" fill="transparent"/>' +
              '<rect class="chart-cursor-line" x="' + (xL - 4) + '" y="' + (ry - 2).toFixed(1) + '" width="' + (barW + 8) + '" height="' + Math.max(28, rowStep - 2).toFixed(1) + '" fill="#1E40AF" fill-opacity="0.04" stroke="#E5E7EB" stroke-width="1"/>' +
            '</g>';
        }
      });

      if (cfg.footer) {
        svg += '<text x="' + xL + '" y="' + (outH - 8) + '" font-family="IBM Plex Mono, monospace" font-size="' + (isMob ? '11' : '10') + '" fill="#737373">' + escText(isMob ? truncText(cfg.footer, maxLineChars) : cfg.footer) + '</text>';
      }
      return wrapSvg(svg, cfg.aria || cfg.title, outH);
    }

    /* ======================================================================
       KIND 1: 'realworld' — 30D Organic Real-World TX Trajectory + 7D MA
       ====================================================================== */
    if (kind === 'realworld') {
      const title = isDe ? 'REALWIRTSCHAFT · 30T ORGANISCHE TX/TAG' : 'REAL WORLD · 30D ORGANIC TX/DAY';
      const allDays = (Array.isArray(sh.daily_activity_all) ? sh.daily_activity_all : []).filter(function (r) {
        return r && r.d && (!partialDay || r.d !== partialDay);
      });
      const rows = allDays.slice(-30);
      if (!rows.length) return renderGalleryEmpty(title);

      const padL = isMob ? 8 : 48;
      const padR = isMob ? 8 : 16;
      const padT = isMob ? 36 : 48;
      const padB = isMob ? 26 : 30;
      const plotW = W - padL - padR;
      const plotH = H - padT - padB;
      const baseY = padT + plotH;
      const n = rows.length;

      // Compute 7D MA across available preceding history for accurate left edge
      const startIdxAll = Math.max(0, allDays.length - n);
      const pts = rows.map(function (r, i) {
        const rwp = Math.max(0, Number(r.rwp || 0));
        const fw = Math.max(0, Number(r.fw || 0));
        const tot = rwp + fw;
        const gas = Math.max(0, Number(r.rwp_g || 0) + Number(r.fw_g || 0));
        const gi = startIdxAll + i;
        let sum7 = 0;
        let cnt7 = 0;
        for (let k = Math.max(0, gi - 6); k <= gi; k++) {
          sum7 += Math.max(0, Number(allDays[k].rwp || 0)) + Math.max(0, Number(allDays[k].fw || 0));
          cnt7++;
        }
        return { d: r.d, rwp: rwp, fw: fw, tot: tot, gas: gas, ma7: cnt7 ? sum7 / cnt7 : tot };
      });

      const maxVal = Math.max.apply(null, pts.map(function (p) { return Math.max(p.tot, p.ma7); }).concat([10]));
      const steps = chartVp.ySteps;
      const yMax = niceCeilingSteps(maxVal * 1.15, steps);
      const slotW = plotW / n;
      const barW = Math.max(isMob ? 4 : 6, slotW * 0.66);
      function xPos(i) { return n === 1 ? padL + plotW / 2 : padL + (i + 0.5) * slotW; }
      function yPos(v) { return padT + (1 - Math.max(0, Number(v || 0)) / yMax) * plotH; }

      const last = pts[n - 1];
      let svg = '';
      for (let t = 0; t <= steps; t++) {
        const v = (yMax / steps) * t;
        const y = yPos(v);
        svg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1) + '" stroke="' + (t === 0 ? '#18181B' : (isMob ? '#E2E2E2' : '#ECECEC')) + '" stroke-width="1"/>';
        if (chartVp.insetY) {
          svg += svgInsetYLabel(padL + 2, y, fmtCompactAxis(v), { anchor: 'start', fill: t === 0 ? '#111827' : '#52525B', fs: chartVp.fsAxis });
        } else {
          svg += '<text x="' + (padL - 8) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="' + (t === 0 ? '#111827' : '#737373') + '">' + fmtCompactAxis(v) + '</text>';
        }
      }
      if (isMob) {
        svg += svgMobHeader(chartVp, isDe ? 'REALWELT · 30T' : 'REAL WORLD · 30D', fmtCompactAxis(last.tot) + ' TX', { leftFill: '#111827', rightFill: '#15803D' });
      } else {
        svg += '<text x="' + padL + '" y="16" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="600" fill="#111827">' + escText(title) + '</text>';
        svg += '<text x="' + (W - padR) + '" y="16" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="#15803D">' + escText(fmtDayShort(last.d).toUpperCase() + ': ' + fmtCompactAxis(last.tot) + ' TX') + '</text>';
        svg += '<text x="' + padL + '" y="33" font-family="IBM Plex Mono, monospace" font-size="10.5">' +
          '<tspan fill="#15803D" font-weight="600">' + escText(isDe ? '■ RW-Projekte' : '■ RW Projects') + '</tspan>   ' +
          '<tspan fill="#0F766E" font-weight="600">■ Frameworks</tspan>   ' +
          '<tspan fill="#000000" font-weight="600">' + escText(isDe ? '━ 7T-Ø' : '━ 7D MA') + ' (' + fmtCompactAxis(last.ma7) + ')</tspan>' +
        '</text>';
      }

      pts.forEach(function (p, i) {
        const cx = xPos(i);
        const bx = cx - barW / 2;
        if (p.rwp > 0) {
          const h1 = Math.max(1.5, baseY - yPos(p.rwp));
          svg += '<rect x="' + bx.toFixed(1) + '" y="' + (baseY - h1).toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + h1.toFixed(1) + '" fill="#15803D" fill-opacity="0.86"/>';
        }
        if (p.fw > 0) {
          const yBot = yPos(p.rwp);
          const yTop = yPos(p.tot);
          const h2 = Math.max(1, yBot - yTop);
          svg += '<rect x="' + bx.toFixed(1) + '" y="' + (yBot - h2).toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + h2.toFixed(1) + '" fill="#0F766E" fill-opacity="0.72"/>';
        }
      });

      const maStr = pts.map(function (p, i) { return xPos(i).toFixed(1) + ',' + yPos(p.ma7).toFixed(1); }).join(' ');
      if (n >= 2) {
        svg += '<polyline fill="none" stroke="#FFFFFF" stroke-width="3.6" points="' + maStr + '"/>';
        svg += '<polyline fill="none" stroke="#000000" stroke-width="' + swBoost(1.8, chartVp) + '" points="' + maStr + '"/>';
      }
      svg += '<rect x="' + (xPos(n - 1) - 3).toFixed(1) + '" y="' + (yPos(last.ma7) - 3).toFixed(1) + '" width="6" height="6" fill="#000000" stroke="#FFFFFF" stroke-width="1"/>';

      const rwTicks = isMob ? pickMobileXTicks(n, xPos, chartVp, 76) : pickSpacedTicks(n, xPos, 86);
      rwTicks.forEach(function (i) {
        const cx = xPos(i);
        svg += '<line x1="' + cx.toFixed(1) + '" y1="' + baseY + '" x2="' + cx.toFixed(1) + '" y2="' + (baseY + 4) + '" stroke="#18181B" stroke-width="1"/>';
        if (isMob) {
          svg += svgEdgeSafeXTick(cx, H - 8, fmtDayShort(pts[i].d), chartVp, { fill: '#52525B' });
        } else {
          svg += '<text x="' + cx.toFixed(1) + '" y="' + (H - 9) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#525252">' + escText(fmtDayShort(pts[i].d)) + '</text>';
        }
      });

      pts.forEach(function (p, i) {
        const cx = xPos(i);
        const rx = Math.max(padL, cx - slotW / 2);
        const rw = Math.min(W - padR, cx + slotW / 2) - rx;
        const ty = yPos(p.tot);
        const tipRows = [
          [isDe ? 'Realwirtschaft Gesamt' : 'Total Real-World TX', fmtInt(p.tot) + ' TX', '#000000'],
          [isDe ? 'RW-Projekte' : 'RW Projects', fmtInt(p.rwp) + ' TX', '#15803D'],
          ['IOTA Frameworks', fmtInt(p.fw) + ' TX', '#0F766E'],
          [isDe ? '7T-Durchschnitt' : '7D Moving Avg', fmtInt(p.ma7) + ' TX/d', '#000000'],
          [isDe ? 'Gas Verbrannt' : 'Gas Burned', fmtIotaExact(p.gas, 2), '#B45309']
        ];
        svg +=
          '<g class="chart-hit tip-trigger" data-cx="' + cx.toFixed(1) + '" data-tip-title="' + escAttr(formatDateWithWeekday(p.d, lang)) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '">' +
            '<rect x="' + rx.toFixed(1) + '" y="' + padT + '" width="' + Math.max(2, rw).toFixed(1) + '" height="' + plotH + '" fill="transparent"/>' +
            '<line class="chart-cursor-line" x1="' + cx.toFixed(1) + '" y1="' + padT + '" x2="' + cx.toFixed(1) + '" y2="' + baseY + '" stroke="#000000" stroke-width="1" stroke-dasharray="2 2"/>' +
            '<rect class="chart-cursor-line" x="' + (cx - 3).toFixed(1) + '" y="' + (ty - 3).toFixed(1) + '" width="6" height="6" fill="#15803D" stroke="#FFFFFF" stroke-width="1"/>' +
          '</g>';
      });
      return wrapSvg(svg, title);
    }

    /* ======================================================================
       KIND 2: 'monetary' — Fisher Real Yield + 7-Epoch Burn Split Visual
       ====================================================================== */
    if (kind === 'monetary') {
      const titleL = isDe ? 'FISHER-REALRENDITE (STAKING)' : 'FISHER REAL STAKING YIELD';
      const titleR = isDe ? '7-EPOCHEN GAS-BURN' : '7-EPOCH GAS BURN';
      const nm = snap.network_and_monetary || {};
      const defl = nm.deflation_reality_check || {};
      const epochsRaw = (Array.isArray(nm.completed_epochs_7d) && nm.completed_epochs_7d.length)
        ? nm.completed_epochs_7d
        : (Array.isArray(nm.recent_epochs) ? nm.recent_epochs.slice(-7) : []);

      const nomApy = Number(defl.nominal_staking_apy_pct);
      const netInf = Number(defl.net_annualized_inflation_pct);
      const realYld = Number(defl.real_staking_yield_pct);
      const hasYield = !Number.isNaN(nomApy) && !Number.isNaN(netInf) && !Number.isNaN(realYld);
      if (!hasYield && !epochsRaw.length) return renderGalleryEmpty(titleL);

      const burnPctIss = Number(defl.burn_to_issuance_pct || 0);
      const avgBurn = Number(defl.avg_epoch_burn_iota || 0);

      if (isMob) {
        const mH = 330;
        const xL = 8;
        const xR = W - 8;
        const bW = xR - xL;
        let mSvg = '';
        mSvg += svgMobHeader(
          chartVp,
          isDe ? 'FISHER-REALRENDITE' : 'FISHER REAL YIELD',
          hasYield ? ((realYld >= 0 ? '+' : '') + realYld.toFixed(2) + '%') : '',
          { leftFill: '#111827', rightFill: realYld >= 0 ? '#15803D' : '#DC2626', y: 14 }
        );
        mSvg += '<line x1="' + xL + '" y1="22" x2="' + xR + '" y2="22" stroke="#ECECEC" stroke-width="1"/>';

        if (hasYield) {
          const yMaxPct = Math.max(14, Math.ceil(Math.max(nomApy, netInf, Math.abs(realYld)) * 1.15));
          const yBars = [
            { label: isDe ? 'Nominal-APY' : 'Nominal Staking APY', val: nomApy, txt: '+' + nomApy.toFixed(2) + '%', color: '#1E40AF', note: isDe ? 'Brutto-Validator-Rendite vor Verwässerung.' : 'Gross validator staking APY before supply dilution.' },
            { label: isDe ? 'Netto-Inflation' : 'Net Issuance Inflation', val: netInf, txt: '-' + netInf.toFixed(2) + '%', color: '#B45309', note: isDe ? 'Annualisierte Netto-Neuausgabe nach Gas-Burn.' : 'Annualized net supply growth after gas burn.' },
            { label: isDe ? 'Fisher-Realrendite' : 'Fisher Real Yield', val: Math.max(0, realYld), txt: (realYld >= 0 ? '+' : '') + realYld.toFixed(2) + '%', color: realYld >= 0 ? '#15803D' : '#DC2626', emphasis: true, note: isDe ? 'Exakte Fisher-Formel: (1 + APY) / (1 + Infl.) - 1.' : 'Exact Fisher formula: (1 + APY) / (1 + Infl.) - 1.' }
          ];
          yBars.forEach(function (b, idx) {
            const ry = 29 + idx * 41;
            if (b.emphasis) mSvg += '<line x1="' + xL + '" y1="' + (ry - 4) + '" x2="' + xR + '" y2="' + (ry - 4) + '" stroke="#D4D4D8" stroke-width="1"/>';
            const fw = Math.max(4, Math.min(1, b.val / yMaxPct) * bW);
            mSvg += '<text x="' + xL + '" y="' + (ry + 12) + '" font-family="IBM Plex Sans, sans-serif" font-size="11.5" font-weight="' + (b.emphasis ? '700' : '600') + '" fill="' + (b.emphasis ? '#000000' : '#374151') + '">' + escText(b.label) + '</text>';
            mSvg += '<text x="' + xR + '" y="' + (ry + 12) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="11.5" font-weight="700" fill="' + b.color + '">' + escText(b.txt) + '</text>';
            mSvg += '<rect x="' + xL + '" y="' + (ry + 19) + '" width="' + bW + '" height="' + (b.emphasis ? 12 : 9) + '" fill="#F4F4F5"/>';
            mSvg += '<rect x="' + xL + '" y="' + (ry + 19) + '" width="' + fw.toFixed(1) + '" height="' + (b.emphasis ? 12 : 9) + '" fill="' + b.color + '" fill-opacity="' + (b.emphasis ? '0.94' : '0.84') + '"/>';
            const tipRows = [
              [b.label, b.txt, b.color],
              [isDe ? 'Nominal-APY' : 'Nominal APY', '+' + nomApy.toFixed(2) + '%', '#1E40AF'],
              [isDe ? 'Netto-Inflation' : 'Net Inflation', '-' + netInf.toFixed(2) + '%', '#B45309'],
              [isDe ? 'Fisher-Realrendite' : 'Fisher Real Yield', (realYld >= 0 ? '+' : '') + realYld.toFixed(2) + '%', '#15803D']
            ];
            mSvg +=
              '<g class="chart-hit tip-trigger" data-cy="' + (ry + 18).toFixed(1) + '" data-tip-title="' + escAttr(b.label) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '" data-tip-note="' + escAttr(b.note) + '">' +
                '<rect x="' + (xL - 2) + '" y="' + (ry - 2) + '" width="' + (bW + 4) + '" height="38" fill="transparent"/>' +
                '<rect class="chart-cursor-line" x="' + (xL - 2) + '" y="' + (ry - 2) + '" width="' + (bW + 4) + '" height="38" fill="#1E40AF" fill-opacity="0.04" stroke="#E5E7EB" stroke-width="1"/>' +
              '</g>';
          });
        }

        mSvg += '<line x1="' + xL + '" y1="158" x2="' + xR + '" y2="158" stroke="#D4D4D8" stroke-width="1"/>';
        mSvg += svgMobHeader(
          chartVp,
          isDe ? '7-EPOCHEN BURN' : '7-EPOCH BURN',
          (isDe ? 'Ø ' : 'Avg ') + fmtIotaShort(avgBurn),
          { leftFill: '#111827', rightFill: '#B45309', y: 176 }
        );

        if (epochsRaw.length) {
          const epData = epochsRaw.slice(-7).map(function (e) {
            const epId = e.epoch_id != null ? e.epoch_id : e.epoch;
            const burn = Number(e.burn_iota != null ? e.burn_iota : (e.gas_burned_iota || 0));
            const rew = Number(e.rewards_iota || 767000);
            const ratio = Number(e.burn_to_issuance_pct != null ? e.burn_to_issuance_pct : (rew > 0 ? (burn / rew) * 100 : 0));
            const dt = String(e.start_timestamp_utc || e.date_utc || '').slice(0, 10);
            return { ep: epId, burn: burn, rew: rew, ratio: ratio, dt: dt };
          });
          const maxB = Math.max.apply(null, epData.map(function (e) { return e.burn; }).concat([100]));
          const yMaxB = niceCeilingDiv3(maxB * 1.18);
          const en = epData.length;
          const rPadT = 198;
          const rBaseY = 304;
          const rPlotH = rBaseY - rPadT;
          const slotW = bW / en;
          const barW = Math.min(28, Math.max(12, slotW * 0.58));
          function exPosM(i) { return xL + (i + 0.5) * slotW; }
          function eyPosM(v) { return rPadT + (1 - Math.max(0, v) / yMaxB) * rPlotH; }

          let yLabelsSvg = '';
          for (let t = 0; t <= 3; t++) {
            const v = (yMaxB / 3) * t;
            const y = eyPosM(v);
            mSvg += '<line x1="' + xL + '" y1="' + y.toFixed(1) + '" x2="' + xR + '" y2="' + y.toFixed(1) + '" stroke="' + (t === 0 ? '#18181B' : '#E2E2E2') + '" stroke-width="1"/>';
            yLabelsSvg += svgInsetYLabel(xL + 2, y, fmtCompactAxis(v), { anchor: 'start', fill: t === 0 ? '#111827' : '#52525B', fs: chartVp.fsAxis });
          }
          if (avgBurn > 0) {
            const ay = eyPosM(avgBurn);
            mSvg += '<line x1="' + xL + '" y1="' + ay.toFixed(1) + '" x2="' + xR + '" y2="' + ay.toFixed(1) + '" stroke="#525252" stroke-width="1" stroke-dasharray="3 3"/>';
          }
          let hitsSvg = '';
          epData.forEach(function (e, i) {
            const cx = exPosM(i);
            const bh = Math.max(2, rBaseY - eyPosM(e.burn));
            const by = rBaseY - bh;
            mSvg += '<rect x="' + (cx - barW / 2).toFixed(1) + '" y="' + by.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + bh.toFixed(1) + '" fill="#B45309" fill-opacity="0.84"/>';
            if (i === 0 || i === Math.floor(en / 2) || i === en - 1) {
              mSvg += svgEdgeSafeXTick(cx, mH - 8, 'E' + e.ep, chartVp, { fill: '#52525B' });
            }
            const tipRows = [
              [isDe ? 'Gas Verbrannt' : 'Gas Burned', fmtIotaExact(e.burn, 2), '#B45309'],
              [isDe ? 'Epochen-Emission' : 'Epoch Issuance', fmtIotaExact(e.rew, 0), '#525252'],
              [isDe ? 'Burn / Emission' : 'Burn / Issuance', e.ratio.toFixed(3) + '%', '#1E40AF']
            ];
            hitsSvg +=
              '<g class="chart-hit tip-trigger" data-cx="' + cx.toFixed(1) + '" data-tip-title="' + escAttr((isDe ? 'Epoche ' : 'Epoch ') + e.ep + (e.dt ? (' · ' + formatDateWithWeekdayShort(e.dt, lang)) : '')) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '">' +
                '<rect x="' + (cx - slotW / 2).toFixed(1) + '" y="' + rPadT + '" width="' + slotW.toFixed(1) + '" height="' + rPlotH + '" fill="transparent"/>' +
                '<line class="chart-cursor-line" x1="' + cx.toFixed(1) + '" y1="' + rPadT + '" x2="' + cx.toFixed(1) + '" y2="' + rBaseY + '" stroke="#000000" stroke-width="1" stroke-dasharray="2 2"/>' +
              '</g>';
          });
          mSvg += yLabelsSvg + hitsSvg;
        }
        return wrapSvg(mSvg, titleL + ' & ' + titleR, mH);
      }

      let svg = '';
      // Left zone (x = 16..328): 3 yield bars
      const lxL = 16;
      const lxR = 328;
      const lBarW = lxR - lxL;
      svg += '<text x="' + lxL + '" y="16" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="600" fill="#111827">' + escText(titleL) + '</text>';
      svg += '<line x1="' + lxL + '" y1="30" x2="' + lxR + '" y2="30" stroke="#ECECEC" stroke-width="1"/>';

      if (hasYield) {
        const yMaxPct = Math.max(14, Math.ceil(Math.max(nomApy, netInf, Math.abs(realYld)) * 1.15));
        const yBars = [
          {
            label: isDe ? 'Nominale Staking-APY' : 'Nominal Staking APY',
            val: nomApy,
            txt: '+' + nomApy.toFixed(2) + '%',
            color: '#1E40AF',
            note: isDe ? 'Brutto-Validator-Rendite vor Verwässerung.' : 'Gross validator staking APY before supply dilution.'
          },
          {
            label: isDe ? 'Netto-Inflation (Emission)' : 'Net Issuance Inflation',
            val: netInf,
            txt: '-' + netInf.toFixed(2) + '%',
            color: '#B45309',
            note: isDe ? 'Annualisierte Netto-Neuausgabe nach Gas-Burn.' : 'Annualized net supply growth after gas burn.'
          },
          {
            label: isDe ? 'Fisher-Realrendite' : 'Fisher Real Yield',
            val: Math.max(0, realYld),
            txt: (realYld >= 0 ? '+' : '') + realYld.toFixed(2) + '%',
            color: realYld >= 0 ? '#15803D' : '#DC2626',
            emphasis: true,
            note: isDe ? 'Exakte Fisher-Formel: (1 + APY) / (1 + Infl.) - 1.' : 'Exact Fisher formula: (1 + APY) / (1 + Infl.) - 1.'
          }
        ];

        yBars.forEach(function (b, idx) {
          const ry = 46 + idx * 62;
          if (b.emphasis) {
            svg += '<line x1="' + lxL + '" y1="' + (ry - 8) + '" x2="' + lxR + '" y2="' + (ry - 8) + '" stroke="#D4D4D8" stroke-width="1"/>';
          }
          const fw = Math.max(4, Math.min(1, b.val / yMaxPct) * lBarW);
          svg += '<text x="' + lxL + '" y="' + (ry + 12) + '" font-family="IBM Plex Sans, sans-serif" font-size="11.5" font-weight="' + (b.emphasis ? '700' : '600') + '" fill="' + (b.emphasis ? '#000000' : '#374151') + '">' + escText(b.label) + '</text>';
          svg += '<text x="' + lxR + '" y="' + (ry + 12) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="11.5" font-weight="700" fill="' + b.color + '">' + escText(b.txt) + '</text>';
          svg += '<rect x="' + lxL + '" y="' + (ry + 20) + '" width="' + lBarW + '" height="' + (b.emphasis ? 13 : 10) + '" fill="#F4F4F5"/>';
          svg += '<rect x="' + lxL + '" y="' + (ry + 20) + '" width="' + fw.toFixed(1) + '" height="' + (b.emphasis ? 13 : 10) + '" fill="' + b.color + '" fill-opacity="' + (b.emphasis ? '0.94' : '0.84') + '"/>';
          const tipRows = [
            [b.label, b.txt, b.color],
            [isDe ? 'Nominal-APY' : 'Nominal APY', '+' + nomApy.toFixed(2) + '%', '#1E40AF'],
            [isDe ? 'Netto-Inflation' : 'Net Inflation', '-' + netInf.toFixed(2) + '%', '#B45309'],
            [isDe ? 'Fisher-Realrendite' : 'Fisher Real Yield', (realYld >= 0 ? '+' : '') + realYld.toFixed(2) + '%', '#15803D']
          ];
          svg +=
            '<g class="chart-hit tip-trigger" data-cy="' + (ry + 20).toFixed(1) + '" data-tip-title="' + escAttr(b.label) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '" data-tip-note="' + escAttr(b.note) + '">' +
              '<rect x="' + (lxL - 4) + '" y="' + (ry - 4) + '" width="' + (lBarW + 8) + '" height="48" fill="transparent"/>' +
              '<rect class="chart-cursor-line" x="' + (lxL - 4) + '" y="' + (ry - 4) + '" width="' + (lBarW + 8) + '" height="48" fill="#1E40AF" fill-opacity="0.04" stroke="#E5E7EB" stroke-width="1"/>' +
            '</g>';
        });
        svg += '<text x="' + lxL + '" y="' + (H - 12) + '" font-family="IBM Plex Mono, monospace" font-size="10" fill="#737373">Fisher: (1 + ' + nomApy.toFixed(2) + '%) / (1 + ' + netInf.toFixed(2) + '%) - 1</text>';
      }

      // Subtle vertical gallery divider
      svg += '<line x1="344" y1="10" x2="344" y2="' + (H - 10) + '" stroke="#ECECEC" stroke-width="1"/>';

      // Right zone (x = 362..624): 7-Epoch Burn trend
      const rxL = 398;
      const rxR = 624;
      const rPlotW = rxR - rxL;
      const rPadT = 54;
      const rBaseY = 236;
      const rPlotH = rBaseY - rPadT;
      svg += '<text x="360" y="16" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="600" fill="#111827">' + escText(titleR) + '</text>';
      svg += '<text x="360" y="33" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#B45309" font-weight="600">' + escText((isDe ? 'Ø ' : 'Avg ') + fmtInt(avgBurn) + ' IOTA/Ep · ' + burnPctIss.toFixed(2) + '% Iss.') + '</text>';

      if (epochsRaw.length) {
        const epData = epochsRaw.slice(-7).map(function (e) {
          const epId = e.epoch_id != null ? e.epoch_id : e.epoch;
          const burn = Number(e.burn_iota != null ? e.burn_iota : (e.gas_burned_iota || 0));
          const rew = Number(e.rewards_iota || 767000);
          const ratio = Number(e.burn_to_issuance_pct != null ? e.burn_to_issuance_pct : (rew > 0 ? (burn / rew) * 100 : 0));
          const dt = String(e.start_timestamp_utc || e.date_utc || '').slice(0, 10);
          return { ep: epId, burn: burn, rew: rew, ratio: ratio, dt: dt };
        });
        const maxB = Math.max.apply(null, epData.map(function (e) { return e.burn; }).concat([100]));
        const yMaxB = niceCeilingDiv4(maxB * 1.18);
        const en = epData.length;
        const slotW = rPlotW / en;
        const barW = Math.min(22, Math.max(10, slotW * 0.58));
        function exPos(i) { return rxL + (i + 0.5) * slotW; }
        function eyPos(v) { return rPadT + (1 - Math.max(0, v) / yMaxB) * rPlotH; }

        for (let t = 0; t <= 4; t++) {
          const v = (yMaxB / 4) * t;
          const y = eyPos(v);
          svg += '<line x1="' + rxL + '" y1="' + y.toFixed(1) + '" x2="' + rxR + '" y2="' + y.toFixed(1) + '" stroke="' + (t === 0 ? '#18181B' : '#ECECEC') + '" stroke-width="1"/>';
          svg += '<text x="' + (rxL - 6) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10" fill="' + (t === 0 ? '#111827' : '#737373') + '">' + fmtCompactAxis(v) + '</text>';
        }
        if (avgBurn > 0) {
          const ay = eyPos(avgBurn);
          svg += '<line x1="' + rxL + '" y1="' + ay.toFixed(1) + '" x2="' + rxR + '" y2="' + ay.toFixed(1) + '" stroke="#525252" stroke-width="1" stroke-dasharray="3 3"/>';
        }
        epData.forEach(function (e, i) {
          const cx = exPos(i);
          const bh = Math.max(2, rBaseY - eyPos(e.burn));
          const by = rBaseY - bh;
          svg += '<rect x="' + (cx - barW / 2).toFixed(1) + '" y="' + by.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + bh.toFixed(1) + '" fill="#B45309" fill-opacity="0.84"/>';
          if (i === 0 || i === Math.floor(en / 2) || i === en - 1) {
            svg += '<text x="' + cx.toFixed(1) + '" y="' + (H - 12) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#525252">E' + e.ep + '</text>';
          }
          const tipRows = [
            [isDe ? 'Gas Verbrannt' : 'Gas Burned', fmtIotaExact(e.burn, 2), '#B45309'],
            [isDe ? 'Epochen-Emission' : 'Epoch Issuance', fmtIotaExact(e.rew, 0), '#525252'],
            [isDe ? 'Burn / Emission' : 'Burn / Issuance', e.ratio.toFixed(3) + '%', '#1E40AF']
          ];
          svg +=
            '<g class="chart-hit tip-trigger" data-cx="' + cx.toFixed(1) + '" data-tip-title="' + escAttr((isDe ? 'Epoche ' : 'Epoch ') + e.ep + (e.dt ? (' · ' + formatDateWithWeekdayShort(e.dt, lang)) : '')) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '">' +
              '<rect x="' + (cx - slotW / 2).toFixed(1) + '" y="' + rPadT + '" width="' + slotW.toFixed(1) + '" height="' + rPlotH + '" fill="transparent"/>' +
              '<line class="chart-cursor-line" x1="' + cx.toFixed(1) + '" y1="' + rPadT + '" x2="' + cx.toFixed(1) + '" y2="' + rBaseY + '" stroke="#000000" stroke-width="1" stroke-dasharray="2 2"/>' +
            '</g>';
        });
      }
      return wrapSvg(svg, titleL + ' & ' + titleR);
    }

    /* ======================================================================
       KIND 3: 'defi' — Adjusted L1 TVL & 4-LST Reconciliation Gallery Bars
       ====================================================================== */
    if (kind === 'defi') {
      const dab = snap.defi_and_bridges || {};
      const dlBase = Number(dab.defillama_reported_chain_tvl_usd || 0);
      const rmVaults = Number((dab.unindexed_real_markets_vaults && dab.unindexed_real_markets_vaults.total_unindexed_usdt0_usd) || 0);
      const lstTot = Number(dab.direct_rpc_lst_total_usd || 0);
      const grossTot = Number(dab.adjusted_total_defi_incl_lst_usd || (dlBase + rmVaults + lstTot));
      const title = isDe ? 'DEFI-TVL-ABGLEICH · DEFILLAMA VS. DIRECT RPC' : 'DEFI TVL RECONCILIATION · DEFILLAMA VS. DIRECT RPC';
      if (grossTot <= 0) return renderGalleryEmpty(title);

      const mult = dlBase > 0 ? (grossTot / dlBase).toFixed(1) + '×' : '';
      const lstCount = Array.isArray(dab.lst_tvl_breakdown) ? dab.lst_tvl_breakdown.length : 4;
      const rows = [
        {
          label: isDe ? 'REAL Markets Tresore (Direct RPC)' : 'REAL Markets Vaults (Direct RPC)',
          val: rmVaults,
          valText: fmtUsdShort(rmVaults) + ' (' + ((rmVaults / grossTot) * 100).toFixed(1) + '%)',
          color: '#1E40AF',
          tipRows: [
            ['REAL Markets Vaults', fmtUsdExact(rmVaults), '#1E40AF'],
            [isDe ? 'Anteil Gesamt-DeFi' : 'Share of Gross DeFi', ((rmVaults / grossTot) * 100).toFixed(1) + '%', '#525252'],
            [isDe ? 'Datenquelle' : 'Source', isDe ? 'Direkter IOTA-RPC (nicht in DefiLlama)' : 'Direct IOTA RPC (unindexed by DefiLlama)', '#737373']
          ]
        },
        {
          label: isDe ? ('Liquid Staking (' + lstCount + ' LSTs · RPC)') : ('Liquid Staking (' + lstCount + ' LSTs · RPC)'),
          val: lstTot,
          valText: fmtUsdShort(lstTot) + ' (' + ((lstTot / grossTot) * 100).toFixed(1) + '%)',
          color: '#0F766E',
          tipRows: [
            [isDe ? '4 LST-Pools (RPC)' : '4 LST Pools (RPC)', fmtUsdExact(lstTot), '#0F766E'],
            [isDe ? 'Anteil Gesamt-DeFi' : 'Share of Gross DeFi', ((lstTot / grossTot) * 100).toFixed(1) + '%', '#525252']
          ]
        },
        {
          label: isDe ? 'DefiLlama Indexierte Basis' : 'DefiLlama Indexed Base',
          val: dlBase,
          valText: fmtUsdShort(dlBase) + ' (' + ((dlBase / grossTot) * 100).toFixed(1) + '%)',
          color: '#525252',
          tipRows: [
            ['DefiLlama Headline', fmtUsdExact(dlBase), '#525252'],
            [isDe ? 'Anteil Gesamt-DeFi' : 'Share of Gross DeFi', ((dlBase / grossTot) * 100).toFixed(1) + '%', '#525252']
          ]
        },
        {
          label: isDe ? 'Bereinigtes L1-DeFi Gesamt (inkl. LST)' : 'Adjusted Gross L1 DeFi (incl. LSTs)',
          val: grossTot,
          valText: fmtUsdShort(grossTot) + (mult ? (' · ' + mult + ' DL') : ''),
          color: '#15803D',
          emphasis: true,
          dividerAbove: true,
          tipRows: [
            [isDe ? 'Bereinigt Gesamt' : 'Adjusted Gross Total', fmtUsdExact(grossTot), '#15803D'],
            [isDe ? 'Faktor vs. DefiLlama' : 'Multiple vs. DefiLlama', mult || '—', '#1E40AF']
          ]
        }
      ];
      return renderHorizontalGallery({
        title: title,
        mobTitle: isDe ? 'DEFI-TVL-ABGLEICH' : 'DEFI TVL RECONCILIATION',
        rightKicker: fmtUsdShort(grossTot) + (mult ? (' (' + mult + ' DL)') : ''),
        mobRightKicker: fmtUsdShort(grossTot) + (mult ? (' · ' + mult) : ''),
        rightKickerColor: '#15803D',
        legendHtml: '<tspan fill="#1E40AF" font-weight="600">■ RPC Vaults</tspan>   <tspan fill="#0F766E" font-weight="600">■ 4 LSTs</tspan>   <tspan fill="#525252" font-weight="600">■ DefiLlama</tspan>   <tspan fill="#15803D" font-weight="600">' + escText(isDe ? '■ Gesamt' : '■ Gross Total') + '</tspan>',
        rows: rows,
        maxVal: grossTot,
        aria: title
      });
    }

    /* ======================================================================
       KIND 4: 'exchanges' — 14D Tracked Exchange Netflow Stem Plot
       ====================================================================== */
    if (kind === 'exchanges') {
      const title = isDe ? 'BÖRSEN-NETTOFLÜSSE · 14 TAGE (GETRACKTE CEX)' : 'TRACKED EXCHANGE NETFLOW · 14D STEM PLOT';
      const cf = sh.cex_flows || {};
      const rawAll = Array.isArray(cf.daily_cex_flows_all) ? cf.daily_cex_flows_all : [];
      const byDay = {};
      rawAll.forEach(function (r) {
        if (!r || !r.d || (partialDay && r.d === partialDay)) return;
        if (!byDay[r.d]) byDay[r.d] = { d: r.d, inflow: 0, outflow: 0, net: 0 };
        byDay[r.d].inflow += Number(r['in'] || 0);
        byDay[r.d].outflow += Number(r.out || 0);
        byDay[r.d].net += Number(r.net || 0);
      });
      const days = Object.keys(byDay).sort().map(function (k) { return byDay[k]; }).slice(-14);
      if (!days.length) return renderGalleryEmpty(title);

      const padL = isMob ? 8 : 56;
      const padR = isMob ? 8 : 16;
      const padT = isMob ? 36 : 48;
      const padB = isMob ? 26 : 30;
      const plotW = W - padL - padR;
      const plotH = H - padT - padB;
      const zeroY = padT + plotH / 2;
      const n = days.length;
      const sumNet14 = cf.summary_14d && cf.summary_14d.all_tracked_total && cf.summary_14d.all_tracked_total.netflow_iota != null
        ? Number(cf.summary_14d.all_tracked_total.netflow_iota)
        : days.reduce(function (a, b) { return a + b.net; }, 0);
      const maxAbs = Math.max.apply(null, days.map(function (r) { return Math.abs(r.net); }).concat([1000]));
      const yAbs = niceCeiling(maxAbs * 1.18);
      const slotW = plotW / n;
      function xPos(i) { return n === 1 ? padL + plotW / 2 : padL + (i + 0.5) * slotW; }
      function yPos(v) { return zeroY - (v / yAbs) * (plotH / 2); }

      let svg = '';
      (isMob ? [-yAbs, 0, yAbs] : [-yAbs, -yAbs / 2, 0, yAbs / 2, yAbs]).forEach(function (v) {
        const y = yPos(v);
        svg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1) + '" stroke="' + (v === 0 ? '#18181B' : (isMob ? '#E2E2E2' : '#ECECEC')) + '" stroke-width="1"/>';
        if (chartVp.insetY) {
          svg += svgInsetYLabel(padL + 2, y, fmtSignedAxis(v), { anchor: 'start', fill: v === 0 ? '#111827' : '#52525B', fs: chartVp.fsAxis });
        } else {
          svg += '<text x="' + (padL - 8) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="' + (v === 0 ? '#111827' : '#737373') + '">' + fmtSignedAxis(v) + '</text>';
        }
      });

      const netColor = sumNet14 > 0 ? '#DC2626' : '#15803D';
      if (isMob) {
        svg += svgMobHeader(chartVp, isDe ? 'CEX-FLUSS · 14T' : 'CEX NETFLOW · 14D', fmtSignedIotaShort(sumNet14), { leftFill: '#111827', rightFill: netColor });
      } else {
        svg += '<text x="' + padL + '" y="16" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="600" fill="#111827">' + escText(title) + '</text>';
        svg += '<text x="' + (W - padR) + '" y="16" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="' + netColor + '">' + escText((isDe ? '14T NETTO: ' : '14D NET: ') + fmtSignedIotaShort(sumNet14)) + '</text>';
        svg += '<text x="' + padL + '" y="33" font-family="IBM Plex Mono, monospace" font-size="10.5">' +
          '<tspan fill="#DC2626" font-weight="600">' + escText(isDe ? '↑ Zufluss auf CEX (+)' : '↑ Inflow to CEX (+)') + '</tspan>   ' +
          '<tspan fill="#15803D" font-weight="600">' + escText(isDe ? '↓ Abfluss in Self-Custody (-)' : '↓ Outflow to Self-Custody (-)') + '</tspan>' +
        '</text>';
      }

      days.forEach(function (r, i) {
        const cx = xPos(i);
        const yv = yPos(r.net);
        const col = r.net >= 0 ? '#DC2626' : '#15803D';
        svg += '<line x1="' + cx.toFixed(1) + '" y1="' + zeroY.toFixed(1) + '" x2="' + cx.toFixed(1) + '" y2="' + yv.toFixed(1) + '" stroke="' + col + '" stroke-width="' + swBoost(2.6, chartVp) + '"/>';
        svg += '<rect x="' + (cx - 3.5).toFixed(1) + '" y="' + (yv - 3.5).toFixed(1) + '" width="7" height="7" fill="' + col + '"/>';
      });

      const exTicks = isMob ? pickMobileXTicks(n, xPos, chartVp, 76) : pickSpacedTicks(n, xPos, 88);
      exTicks.forEach(function (i) {
        const cx = xPos(i);
        if (isMob) {
          svg += svgEdgeSafeXTick(cx, H - 8, fmtDayShort(days[i].d), chartVp, { fill: '#52525B' });
        } else {
          svg += '<text x="' + cx.toFixed(1) + '" y="' + (H - 9) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#525252">' + escText(fmtDayShort(days[i].d)) + '</text>';
        }
      });

      days.forEach(function (r, i) {
        const cx = xPos(i);
        const rx = Math.max(padL, cx - slotW / 2);
        const rw = Math.min(W - padR, cx + slotW / 2) - rx;
        const col = r.net >= 0 ? '#DC2626' : '#15803D';
        const tipRows = [
          [isDe ? 'Netto-Fluss (Tag)' : 'Daily Netflow', fmtSignedIota(r.net, 0), col],
          [isDe ? 'Zufluss auf CEX' : 'CEX Inflow', fmtIotaExact(r.inflow, 0), '#DC2626'],
          [isDe ? 'Abfluss von CEX' : 'CEX Outflow', fmtIotaExact(r.outflow, 0), '#15803D']
        ];
        svg +=
          '<g class="chart-hit tip-trigger" data-cx="' + cx.toFixed(1) + '" data-tip-title="' + escAttr(formatDateWithWeekday(r.d, lang)) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '">' +
            '<rect x="' + rx.toFixed(1) + '" y="' + padT + '" width="' + Math.max(2, rw).toFixed(1) + '" height="' + plotH + '" fill="transparent"/>' +
            '<line class="chart-cursor-line" x1="' + cx.toFixed(1) + '" y1="' + padT + '" x2="' + cx.toFixed(1) + '" y2="' + (padT + plotH) + '" stroke="#000000" stroke-width="1" stroke-dasharray="2 2"/>' +
          '</g>';
      });
      return wrapSvg(svg, title);
    }

    /* ======================================================================
       KIND 5: 'whales' — 30D Daily Whale-CEX Trajectory + 30D vs 90D Summary
       ====================================================================== */
    if (kind === 'whales') {
      const title = isDe ? 'WHALE ↔ CEX NETTOFLUSS · 30T VERLAUF VS. 90T' : 'WHALE ↔ CEX NETFLOW · 30D TRAJECTORY VS. 90D';
      const ww = sh.whale_watcher || {};
      const daily = (Array.isArray(ww.daily_90d) ? ww.daily_90d : []).filter(function (r) {
        return r && r.d && (!partialDay || r.d !== partialDay);
      }).slice(-30);
      if (!daily.length) return renderGalleryEmpty(title);

      const net30 = Number(ww.whale_to_cex_net_30d_iota != null ? ww.whale_to_cex_net_30d_iota : (ww.summary_30d && ww.summary_30d.whale_to_cex_net_iota) || 0);
      const net90 = Number(ww.whale_to_cex_net_90d_iota != null ? ww.whale_to_cex_net_90d_iota : (ww.summary_90d && ww.summary_90d.whale_to_cex_net_iota) || 0);

      const rows = daily.map(function (r) {
        const toCex = Number(r.whale_to_cex_iota || 0);
        const fromCex = Number(r.cex_to_whale_iota || 0);
        return { d: r.d, toCex: toCex, fromCex: fromCex, w2w: Number(r.whale_to_whale_iota || 0), net: toCex - fromCex };
      });
      const padL = isMob ? 8 : 56;
      const padR = isMob ? 8 : 16;
      const padT = isMob ? 36 : 48;
      const padB = isMob ? 26 : 30;
      const plotW = W - padL - padR;
      const plotH = H - padT - padB;
      const zeroY = padT + plotH / 2;
      const n = rows.length;
      const maxAbs = Math.max.apply(null, rows.map(function (r) { return Math.abs(r.net); }).concat([1000]));
      const yAbs = niceCeiling(maxAbs * 1.18);
      const slotW = plotW / n;
      const barW = Math.max(isMob ? 3.5 : 5, slotW * 0.64);
      function xPos(i) { return n === 1 ? padL + plotW / 2 : padL + (i + 0.5) * slotW; }
      function yPos(v) { return zeroY - (v / yAbs) * (plotH / 2); }

      let svg = '';
      (isMob ? [-yAbs, 0, yAbs] : [-yAbs, -yAbs / 2, 0, yAbs / 2, yAbs]).forEach(function (v) {
        const y = yPos(v);
        svg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1) + '" stroke="' + (v === 0 ? '#18181B' : (isMob ? '#E2E2E2' : '#ECECEC')) + '" stroke-width="1"/>';
        if (chartVp.insetY) {
          svg += svgInsetYLabel(padL + 2, y, fmtSignedAxis(v), { anchor: 'start', fill: v === 0 ? '#111827' : '#52525B', fs: chartVp.fsAxis });
        } else {
          svg += '<text x="' + (padL - 8) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="' + (v === 0 ? '#111827' : '#737373') + '">' + fmtSignedAxis(v) + '</text>';
        }
      });

      if (isMob) {
        svg += svgMobHeader(chartVp, isDe ? 'WHALE ↔ CEX · 30T' : 'WHALE ↔ CEX · 30D', fmtSignedIotaShort(net30), { leftFill: '#111827', rightFill: net30 > 0 ? '#DC2626' : '#15803D' });
      } else {
        svg += '<text x="' + padL + '" y="16" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="600" fill="#111827">' + escText(title) + '</text>';
        svg += '<text x="' + padL + '" y="33" font-family="IBM Plex Mono, monospace" font-size="10.5">' +
          '<tspan fill="' + (net30 > 0 ? '#DC2626' : '#15803D') + '" font-weight="600">30D: ' + escText(fmtSignedIotaShort(net30)) + '</tspan>   ' +
          '<tspan fill="' + (net90 > 0 ? '#DC2626' : '#15803D') + '" font-weight="600">90D: ' + escText(fmtSignedIotaShort(net90)) + '</tspan>   ' +
          '<tspan fill="#737373">' + escText(isDe ? '(+ = an CEX)' : '(+ = to CEX)') + '</tspan>' +
        '</text>';
      }

      rows.forEach(function (r, i) {
        const cx = xPos(i);
        const yv = yPos(r.net);
        const col = r.net >= 0 ? '#DC2626' : '#15803D';
        const top = Math.min(zeroY, yv);
        const bh = Math.max(Math.abs(r.net) > 0 ? 1.5 : 0, Math.abs(yv - zeroY));
        if (bh > 0) {
          svg += '<rect x="' + (cx - barW / 2).toFixed(1) + '" y="' + top.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + bh.toFixed(1) + '" fill="' + col + '" fill-opacity="0.82"/>';
        }
      });

      const whTicks = isMob ? pickMobileXTicks(n, xPos, chartVp, 76) : pickSpacedTicks(n, xPos, 88);
      whTicks.forEach(function (i) {
        const cx = xPos(i);
        if (isMob) {
          svg += svgEdgeSafeXTick(cx, H - 8, fmtDayShort(rows[i].d), chartVp, { fill: '#52525B' });
        } else {
          svg += '<text x="' + cx.toFixed(1) + '" y="' + (H - 9) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#525252">' + escText(fmtDayShort(rows[i].d)) + '</text>';
        }
      });

      rows.forEach(function (r, i) {
        const cx = xPos(i);
        const rx = Math.max(padL, cx - slotW / 2);
        const rw = Math.min(W - padR, cx + slotW / 2) - rx;
        const col = r.net >= 0 ? '#DC2626' : '#15803D';
        const tipRows = [
          [isDe ? 'Netto Whale → CEX' : 'Net Whale → CEX', fmtSignedIota(r.net, 0), col],
          ['Whale → CEX', fmtIotaExact(r.toCex, 0), '#DC2626'],
          ['CEX → Whale', fmtIotaExact(r.fromCex, 0), '#15803D'],
          ['Whale ↔ Whale', fmtIotaExact(r.w2w, 0), '#525252']
        ];
        svg +=
          '<g class="chart-hit tip-trigger" data-cx="' + cx.toFixed(1) + '" data-tip-title="' + escAttr(formatDateWithWeekday(r.d, lang)) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '">' +
            '<rect x="' + rx.toFixed(1) + '" y="' + padT + '" width="' + Math.max(2, rw).toFixed(1) + '" height="' + plotH + '" fill="transparent"/>' +
            '<line class="chart-cursor-line" x1="' + cx.toFixed(1) + '" y1="' + padT + '" x2="' + cx.toFixed(1) + '" y2="' + (padT + plotH) + '" stroke="#000000" stroke-width="1" stroke-dasharray="2 2"/>' +
          '</g>';
      });
      return wrapSvg(svg, title);
    }

    /* ======================================================================
       KIND 6: 'salus' — Compact 33-NFT Mainnet DWR Cadence Preview
       ====================================================================== */
    if (kind === 'salus') {
      const title = isDe ? 'SALUS MAINNET DWRs · MONATLICHE KADENZ' : 'SALUS MAINNET DWRs · MONTHLY CADENCE';
      const st = snap.salus_trades || {};
      const v1 = (st.v1_legacy && Array.isArray(st.v1_legacy.parcels)) ? st.v1_legacy.parcels : [];
      const v2 = Array.isArray(st.v2_trades) ? st.v2_trades : [];
      const byYm = {};
      function getYm(ts) { const s = String(ts || ''); return /^\d{4}-\d{2}/.test(s) ? s.slice(0, 7) : ''; }
      function ensureYm(ym) {
        if (!byYm[ym]) byYm[ym] = { ym: ym, v1: 0, v2Burn: 0, v2Live: 0, v2Fin: 0, tot: 0, cum: 0, fhcs: [] };
        return byYm[ym];
      }
      v1.forEach(function (p) {
        const ym = getYm(p && (p.date_created_utc || p.minted_date_utc));
        if (ym) ensureYm(ym).v1 += 1;
      });
      let firstV2Ym = '';
      v2.forEach(function (t) {
        const ym = getYm(t && (t.minted_at_utc || t.date_created_utc));
        if (!ym) return;
        if (!firstV2Ym || ym < firstV2Ym) firstV2Ym = ym;
        const b = ensureYm(ym);
        const isBurn = String(t.status || '').toLowerCase() === 'burned' || t.is_likely_test === true;
        const fhcs = Array.isArray(t.funder_holding_certificates) ? t.funder_holding_certificates : [];
        const isFin = !isBurn && (Boolean(t.dwr_page && t.dwr_page.financing_accepted) || fhcs.length > 0);
        if (isBurn) b.v2Burn += 1;
        else if (isFin) b.v2Fin += 1;
        else b.v2Live += 1;
        fhcs.forEach(function (f) { if (f && f.number && b.fhcs.indexOf(f.number) === -1) b.fhcs.push(f.number); });
      });
      const keys = Object.keys(byYm).sort();
      if (!keys.length) return renderGalleryEmpty(title);

      function stepYm(ym) {
        let y = parseInt(ym.slice(0, 4), 10);
        let m = parseInt(ym.slice(5, 7), 10) + 1;
        if (m > 12) { m = 1; y += 1; }
        return y + '-' + String(m).padStart(2, '0');
      }
      const months = [];
      let cur = keys[0];
      let guard = 0;
      while (cur <= keys[keys.length - 1] && guard < 180) {
        months.push(ensureYm(cur));
        cur = stepYm(cur);
        guard++;
      }
      let cumRun = 0;
      let maxM = 0;
      let v2Idx = -1;
      months.forEach(function (m, i) {
        m.tot = m.v1 + m.v2Burn + m.v2Live + m.v2Fin;
        cumRun += m.tot;
        m.cum = cumRun;
        if (m.tot > maxM) maxM = m.tot;
        if (firstV2Ym && m.ym === firstV2Ym) v2Idx = i;
      });

      const padL = isMob ? 8 : 40;
      const padR = isMob ? 8 : 40;
      const padT = isMob ? 36 : 48;
      const padB = isMob ? 26 : 30;
      const plotW = W - padL - padR;
      const plotH = H - padT - padB;
      const baseY = padT + plotH;
      const n = months.length;
      const steps = chartVp.ySteps;
      const yMaxM = Math.max(steps, Math.ceil(Math.max(maxM * 1.25, steps) / steps) * steps);
      const yMaxC = Math.max(steps * 2, Math.ceil(Math.max(cumRun * 1.18, steps * 2) / steps) * steps);
      const slotW = plotW / n;
      const barW = Math.min(isMob ? 18 : 24, Math.max(isMob ? 5 : 7, slotW * 0.58));
      function xPos(i) { return n === 1 ? padL + plotW / 2 : padL + (i + 0.5) * slotW; }
      function yBar(v) { return padT + (1 - v / yMaxM) * plotH; }
      function yCum(v) { return padT + (1 - v / yMaxC) * plotH; }

      let svg = '';
      for (let t = 0; t <= steps; t++) {
        const vm = (yMaxM / steps) * t;
        const vc = (yMaxC / steps) * t;
        const y = yBar(vm);
        svg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1) + '" stroke="' + (t === 0 ? '#18181B' : (isMob ? '#E2E2E2' : '#ECECEC')) + '" stroke-width="1"/>';
        if (chartVp.insetY) {
          svg += svgInsetYLabel(padL + 2, y, fmtInt(vm), { anchor: 'start', fill: t === 0 ? '#111827' : '#52525B', fs: chartVp.fsAxis });
          svg += svgInsetYLabel(W - padR - 2, y, fmtInt(vc), { anchor: 'end', fill: '#111827', fs: chartVp.fsAxis });
        } else {
          svg += '<text x="' + (padL - 7) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="' + (t === 0 ? '#111827' : '#737373') + '">' + fmtInt(vm) + '</text>';
          svg += '<text x="' + (W - padR + 7) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="start" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="' + (t === 0 ? '#111827' : '#737373') + '">' + fmtInt(vc) + '</text>';
        }
      }
      if (isMob) {
        svg += svgMobHeader(chartVp, 'SALUS DWRs', fmtInt(cumRun) + (isDe ? ' GESAMT' : ' TOTAL'), { leftFill: '#111827', rightFill: '#000000' });
      } else {
        svg += '<text x="' + padL + '" y="16" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="600" fill="#111827">' + escText(title) + '</text>';
        svg += '<text x="' + (W - padR) + '" y="16" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="#000000">' + escText(fmtInt(cumRun) + (isDe ? ' MAINNET DWRs' : ' MAINNET DWRs')) + '</text>';
        svg += '<text x="' + padL + '" y="33" font-family="IBM Plex Mono, monospace" font-size="10.5">' +
          '<tspan fill="#525252" font-weight="600">■ v1</tspan>   ' +
          '<tspan fill="#737373" font-weight="600">□ v2 Test</tspan>   ' +
          '<tspan fill="#1E40AF" font-weight="600">■ v2 Live</tspan>   ' +
          '<tspan fill="#15803D" font-weight="600">■ FHC</tspan>   ' +
          '<tspan fill="#000000" font-weight="600">' + escText(isDe ? '━ Kumuliert' : '━ Cumulative') + '</tspan>' +
        '</text>';
      }

      if (v2Idx > 0) {
        const cxCut = xPos(v2Idx) - slotW / 2;
        svg += '<line x1="' + cxCut.toFixed(1) + '" y1="' + padT + '" x2="' + cxCut.toFixed(1) + '" y2="' + baseY + '" stroke="#1E40AF" stroke-width="1.2" stroke-dasharray="4 3"/>';
        if (!isMob) {
          svg += '<text x="' + (cxCut - 6).toFixed(1) + '" y="' + (padT + 14) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10" font-weight="600" fill="#1E40AF" paint-order="stroke" stroke="#FFFFFF" stroke-width="2.5">' + escText(isDe ? 'v2-WECHSEL →' : 'v2 CUTOVER →') + '</text>';
        }
      }

      months.forEach(function (m, i) {
        const cx = xPos(i);
        const bx = cx - barW / 2;
        let acc = 0;
        if (m.v1 > 0) {
          const sh = Math.max(2, yBar(acc) - yBar(acc + m.v1));
          svg += '<rect x="' + bx.toFixed(1) + '" y="' + (yBar(acc) - sh).toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + sh.toFixed(1) + '" fill="#525252" fill-opacity="0.82"/>';
          if (i === 0) svg += '<rect x="' + bx.toFixed(1) + '" y="' + (yBar(acc) - sh).toFixed(1) + '" width="' + barW.toFixed(1) + '" height="2.5" fill="#B45309"/>';
          acc += m.v1;
        }
        if (m.v2Burn > 0) {
          const sh = Math.max(3, yBar(acc) - yBar(acc + m.v2Burn));
          svg += '<rect x="' + (bx + 0.5).toFixed(1) + '" y="' + (yBar(acc) - sh + 0.5).toFixed(1) + '" width="' + Math.max(2, barW - 1).toFixed(1) + '" height="' + Math.max(2, sh - 1).toFixed(1) + '" fill="#E5E5E5" stroke="#737373" stroke-width="1" stroke-dasharray="2 2"/>';
          acc += m.v2Burn;
        }
        if (m.v2Live > 0) {
          const sh = Math.max(2, yBar(acc) - yBar(acc + m.v2Live));
          svg += '<rect x="' + bx.toFixed(1) + '" y="' + (yBar(acc) - sh).toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + sh.toFixed(1) + '" fill="#1E40AF" fill-opacity="0.88"/>';
          acc += m.v2Live;
        }
        if (m.v2Fin > 0) {
          const sh = Math.max(2, yBar(acc) - yBar(acc + m.v2Fin));
          svg += '<rect x="' + bx.toFixed(1) + '" y="' + (yBar(acc) - sh).toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + sh.toFixed(1) + '" fill="#15803D" fill-opacity="0.92"/>';
          acc += m.v2Fin;
        }
      });

      const poly = months.map(function (m, i) { return xPos(i).toFixed(1) + ',' + yCum(m.cum).toFixed(1); }).join(' ');
      if (n >= 2) {
        svg += '<polyline fill="none" stroke="#FFFFFF" stroke-width="3.6" points="' + poly + '"/>';
        svg += '<polyline fill="none" stroke="#000000" stroke-width="' + swBoost(1.8, chartVp) + '" points="' + poly + '"/>';
      }
      svg += '<rect x="' + (xPos(n - 1) - 3).toFixed(1) + '" y="' + (yCum(cumRun) - 3).toFixed(1) + '" width="6" height="6" fill="#000000" stroke="#FFFFFF" stroke-width="1"/>';

      const salTicks = isMob ? pickMobileXTicks(n, xPos, chartVp, 74) : pickSpacedTicks(n, xPos, 86);
      salTicks.forEach(function (i) {
        const cx = xPos(i);
        svg += '<line x1="' + cx.toFixed(1) + '" y1="' + baseY + '" x2="' + cx.toFixed(1) + '" y2="' + (baseY + 4) + '" stroke="#18181B" stroke-width="1"/>';
        if (isMob) {
          svg += svgEdgeSafeXTick(cx, H - 8, fmtYmCompact(months[i].ym), chartVp, { fill: '#52525B' });
        } else {
          svg += '<text x="' + cx.toFixed(1) + '" y="' + (H - 9) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#525252">' + escText(fmtYmCompact(months[i].ym)) + '</text>';
        }
      });

      months.forEach(function (m, i) {
        const cx = xPos(i);
        const rx = Math.max(padL, cx - slotW / 2);
        const rw = Math.min(W - padR, cx + slotW / 2) - rx;
        const tipRows = [
          [isDe ? 'Monatliche DWRs' : 'Monthly DWRs', fmtInt(m.tot) + (m.tot === 1 ? ' NFT' : ' NFTs'), '#000000'],
          [isDe ? 'Kumuliert' : 'Cumulative', fmtInt(m.cum) + (m.cum === 1 ? ' DWR' : ' DWRs'), '#000000']
        ];
        if (m.v1 > 0) tipRows.push(['Legacy v1', fmtInt(m.v1) + ' Live', '#525252']);
        if (m.v2Fin > 0) tipRows.push([isDe ? 'v2 Finanziert (FHC)' : 'v2 Financed (FHC)', fmtInt(m.v2Fin) + (m.fhcs.length ? (' · ' + m.fhcs.join(', ')) : ''), '#15803D']);
        if (m.v2Live > 0) tipRows.push(['v2 Live', fmtInt(m.v2Live) + ' Live', '#1E40AF']);
        if (m.v2Burn > 0) tipRows.push(['v2 Test Burned', fmtInt(m.v2Burn), '#737373']);
        svg +=
          '<g class="chart-hit tip-trigger" data-cx="' + cx.toFixed(1) + '" data-tip-title="' + escAttr(fmtYmCompact(m.ym) + ' · SALUS DWRs') + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '">' +
            '<rect x="' + rx.toFixed(1) + '" y="' + padT + '" width="' + Math.max(2, rw).toFixed(1) + '" height="' + plotH + '" fill="transparent"/>' +
            '<line class="chart-cursor-line" x1="' + cx.toFixed(1) + '" y1="' + padT + '" x2="' + cx.toFixed(1) + '" y2="' + baseY + '" stroke="#000000" stroke-width="1" stroke-dasharray="2 2"/>' +
          '</g>';
      });
      return wrapSvg(svg, title);
    }

    /* ======================================================================
       KIND 7: 'usdt0' — USDT0 Bridge Supply & 30D Daily Netflow
       ====================================================================== */
    if (kind === 'usdt0') {
      const title = isDe ? 'USDT0-BRIDGE · ANGEBOT & 30T NETTOFLUSS' : 'USDT0 BRIDGE · SUPPLY & 30D NETFLOW';
      const ub = (snap.defi_deep_dive && snap.defi_deep_dive.usdt0_bridge) || {};
      const series = (Array.isArray(ub.daily_series) ? ub.daily_series : []).filter(function (r) {
        return r && r.d && (!partialDay || r.d !== partialDay);
      }).slice(-30);
      if (!series.length) return renderGalleryEmpty(title);

      const padL = isMob ? 8 : 54;
      const padR = isMob ? 8 : 16;
      const padT = isMob ? 36 : 48;
      const padB = isMob ? 26 : 30;
      const plotW = W - padL - padR;
      const plotH = H - padT - padB;
      const baseY = padT + plotH;
      const n = series.length;
      const liveSup = Number(ub.live_supply_usd || series[n - 1].cumulative_net_usd || 0);
      const maxSup = Math.max.apply(null, series.map(function (r) { return Number(r.cumulative_net_usd || 0); }).concat([liveSup, 1000]));
      const steps = chartVp.ySteps;
      const yMax = niceCeilingSteps(maxSup * 1.12, steps);
      const maxNet = Math.max.apply(null, series.map(function (r) { return Math.abs(Number(r.net_usd || 0)); }).concat([1]));
      const slotW = plotW / n;
      function xPos(i) { return n === 1 ? padL + plotW / 2 : padL + (i + 0.5) * slotW; }
      function yPos(v) { return padT + (1 - Math.max(0, Number(v || 0)) / yMax) * plotH; }

      let svg = '';
      for (let t = 0; t <= steps; t++) {
        const v = (yMax / steps) * t;
        const y = yPos(v);
        svg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1) + '" stroke="' + (t === 0 ? '#18181B' : (isMob ? '#E2E2E2' : '#ECECEC')) + '" stroke-width="1"/>';
        if (chartVp.insetY) {
          svg += svgInsetYLabel(padL + 2, y, fmtUsdAxis(v), { anchor: 'start', fill: t === 0 ? '#111827' : '#52525B', fs: chartVp.fsAxis });
        } else {
          svg += '<text x="' + (padL - 8) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="' + (t === 0 ? '#111827' : '#737373') + '">' + fmtUsdAxis(v) + '</text>';
        }
      }
      if (isMob) {
        svg += svgMobHeader(chartVp, 'USDT0 BRIDGE · 30D', fmtUsdShort(liveSup), { leftFill: '#111827', rightFill: '#1E40AF' });
      } else {
        svg += '<text x="' + padL + '" y="16" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="600" fill="#111827">' + escText(title) + '</text>';
        svg += '<text x="' + (W - padR) + '" y="16" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="#1E40AF">' + escText((isDe ? 'LIVE: ' : 'SUPPLY: ') + fmtUsdShort(liveSup)) + '</text>';
        svg += '<text x="' + padL + '" y="33" font-family="IBM Plex Mono, monospace" font-size="10.5">' +
          '<tspan fill="#1E40AF" font-weight="600">' + escText(isDe ? '━ Kumuliertes Angebot' : '━ Cumulative Supply') + '</tspan>   ' +
          '<tspan fill="#15803D" font-weight="600">' + escText(isDe ? '■ Tages-Zufluss' : '■ Daily Inflow') + '</tspan>   ' +
          '<tspan fill="#DC2626" font-weight="600">' + escText(isDe ? '■ Abfluss' : '■ Outflow') + '</tspan>' +
        '</text>';
      }

      // Subtle daily netflow bars along baseline (max 34px tall)
      const bw = Math.max(isMob ? 3 : 4, slotW * 0.56);
      series.forEach(function (r, i) {
        const net = Number(r.net_usd || 0);
        if (net === 0) return;
        const bh = Math.max(2, (Math.abs(net) / maxNet) * 34);
        svg += '<rect x="' + (xPos(i) - bw / 2).toFixed(1) + '" y="' + (baseY - bh).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + bh.toFixed(1) + '" fill="' + (net > 0 ? '#15803D' : '#DC2626') + '" fill-opacity="0.48"/>';
      });

      const ptsStr = series.map(function (r, i) { return xPos(i).toFixed(1) + ',' + yPos(r.cumulative_net_usd).toFixed(1); }).join(' ');
      if (n >= 2) {
        const areaStr = xPos(0).toFixed(1) + ',' + baseY + ' ' + ptsStr + ' ' + xPos(n - 1).toFixed(1) + ',' + baseY;
        svg += '<polygon fill="#1E40AF" fill-opacity="0.08" points="' + areaStr + '"/>';
        svg += '<polyline fill="none" stroke="#1E40AF" stroke-width="' + swBoost(2, chartVp) + '" points="' + ptsStr + '"/>';
      }
      const lastY = yPos(series[n - 1].cumulative_net_usd);
      svg += '<rect x="' + (xPos(n - 1) - 3).toFixed(1) + '" y="' + (lastY - 3).toFixed(1) + '" width="6" height="6" fill="#1E40AF" stroke="#FFFFFF" stroke-width="1"/>';

      const uTicks = isMob ? pickMobileXTicks(n, xPos, chartVp, 76) : pickSpacedTicks(n, xPos, 88);
      uTicks.forEach(function (i) {
        const cx = xPos(i);
        svg += '<line x1="' + cx.toFixed(1) + '" y1="' + baseY + '" x2="' + cx.toFixed(1) + '" y2="' + (baseY + 4) + '" stroke="#18181B" stroke-width="1"/>';
        if (isMob) {
          svg += svgEdgeSafeXTick(cx, H - 8, fmtDayShort(series[i].d), chartVp, { fill: '#52525B' });
        } else {
          svg += '<text x="' + cx.toFixed(1) + '" y="' + (H - 9) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#525252">' + escText(fmtDayShort(series[i].d)) + '</text>';
        }
      });

      series.forEach(function (r, i) {
        const cx = xPos(i);
        const rx = Math.max(padL, cx - slotW / 2);
        const rw = Math.min(W - padR, cx + slotW / 2) - rx;
        const net = Number(r.net_usd || 0);
        const tipRows = [
          [isDe ? 'Kumuliertes Angebot' : 'Cumulative Supply', fmtUsdExact(r.cumulative_net_usd), '#1E40AF'],
          [isDe ? 'Tages-Nettofluss' : 'Daily Netflow', fmtSignedUsdShort(net), net >= 0 ? '#15803D' : '#DC2626'],
          [isDe ? 'Bridge-Zufluss' : 'Inbound', fmtUsdExact(r.in_usd) + ' (' + fmtInt(r.in_tx) + ' TX)', '#15803D'],
          [isDe ? 'Bridge-Abfluss' : 'Outbound', fmtUsdExact(r.out_usd) + ' (' + fmtInt(r.out_tx) + ' TX)', '#DC2626']
        ];
        svg +=
          '<g class="chart-hit tip-trigger" data-cx="' + cx.toFixed(1) + '" data-tip-title="' + escAttr(formatDateWithWeekday(r.d, lang)) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '">' +
            '<rect x="' + rx.toFixed(1) + '" y="' + padT + '" width="' + Math.max(2, rw).toFixed(1) + '" height="' + plotH + '" fill="transparent"/>' +
            '<line class="chart-cursor-line" x1="' + cx.toFixed(1) + '" y1="' + padT + '" x2="' + cx.toFixed(1) + '" y2="' + baseY + '" stroke="#000000" stroke-width="1" stroke-dasharray="2 2"/>' +
            '<rect class="chart-cursor-line" x="' + (cx - 3).toFixed(1) + '" y="' + (yPos(r.cumulative_net_usd) - 3).toFixed(1) + '" width="6" height="6" fill="#1E40AF" stroke="#FFFFFF" stroke-width="1"/>' +
          '</g>';
      });
      return wrapSvg(svg, title);
    }

    /* ======================================================================
       KIND 8: 'vusd' — vUSD AMM Peg History vs. $1.00 Reference Line
       ====================================================================== */
    if (kind === 'vusd') {
      const title = isDe ? 'vUSD AMM-PEG VS. $1.00-ZIELWERT' : 'vUSD AMM PEG VS. $1.00 PAR';
      const vp = (snap.defi_deep_dive && snap.defi_deep_dive.vusd_peg_history) || {};
      const series = (Array.isArray(vp.daily_series) ? vp.daily_series : []).filter(function (r) {
        return r && r.d && r.vusd_in_usd != null && (!partialDay || r.d !== partialDay);
      });
      if (!series.length) return renderGalleryEmpty(title);

      const padL = isMob ? 8 : 50;
      const padR = isMob ? 8 : 16;
      const padT = isMob ? 36 : 48;
      const padB = isMob ? 26 : 30;
      const plotW = W - padL - padR;
      const plotH = H - padT - padB;
      const baseY = padT + plotH;
      const n = series.length;

      const vals = series.map(function (r) { return Number(r.vusd_in_usd || 0); });
      const minV = Math.min.apply(null, vals);
      const yMin = Math.max(0, Math.floor((minV - 0.08) * 5) / 5);
      const yMax = Math.max(1.10, Math.ceil((Math.max.apply(null, vals) + 0.04) * 10) / 10);
      const ySpan = Math.max(0.2, yMax - yMin);
      const steps = chartVp.ySteps;
      function xPos(i) { return n === 1 ? padL + plotW / 2 : padL + (i / (n - 1)) * plotW; }
      function yPos(v) { return padT + (1 - (Number(v || 0) - yMin) / ySpan) * plotH; }

      const latestVal = Number(vp.latest_usd != null ? vp.latest_usd : vals[n - 1]);
      const devPct = (latestVal - 1.0) * 100;
      const yPar = yPos(1.0);

      let svg = '';
      for (let t = 0; t <= steps; t++) {
        const v = yMin + (ySpan / steps) * t;
        const y = yPos(v);
        svg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1) + '" stroke="' + (t === 0 ? '#18181B' : (isMob ? '#E2E2E2' : '#ECECEC')) + '" stroke-width="1"/>';
        if (chartVp.insetY) {
          svg += svgInsetYLabel(padL + 2, y, '$' + v.toFixed(2), { anchor: 'start', fill: t === 0 ? '#111827' : '#52525B', fs: chartVp.fsAxis });
        } else {
          svg += '<text x="' + (padL - 8) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="' + (t === 0 ? '#111827' : '#737373') + '">$' + v.toFixed(2) + '</text>';
        }
      }
      if (isMob) {
        svg += svgMobHeader(
          chartVp,
          'vUSD PEG vs $1.00',
          '$' + latestVal.toFixed(3) + ' (' + (devPct >= 0 ? '+' : '') + devPct.toFixed(1) + '%)',
          { leftFill: '#111827', rightFill: latestVal < 0.98 ? '#DC2626' : '#15803D' }
        );
      } else {
        svg += '<text x="' + padL + '" y="16" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="600" fill="#111827">' + escText(title) + '</text>';
        svg += '<text x="' + (W - padR) + '" y="16" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="' + (latestVal < 0.98 ? '#DC2626' : '#15803D') + '">SPOT: $' + latestVal.toFixed(3) + ' (' + (devPct >= 0 ? '+' : '') + devPct.toFixed(1) + '%)</text>';
        svg += '<text x="' + padL + '" y="33" font-family="IBM Plex Mono, monospace" font-size="10.5">' +
          '<tspan fill="#15803D" font-weight="600">' + escText(isDe ? '┈ $1.00 Peg-Referenz' : '┈ $1.00 Par Peg') + '</tspan>   ' +
          '<tspan fill="#DC2626" font-weight="600">' + escText(isDe ? '━ AMM-Kurs (Depeg-Lücke)' : '━ AMM Price (Depeg Gap)') + '</tspan>' +
        '</text>';
      }

      // $1.00 Reference line
      svg += '<line x1="' + padL + '" y1="' + yPar.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + yPar.toFixed(1) + '" stroke="#15803D" stroke-width="1.2" stroke-dasharray="4 3"/>';

      // Depeg shaded band below $1.00
      const linePts = series.map(function (r, i) { return xPos(i).toFixed(1) + ',' + yPos(r.vusd_in_usd).toFixed(1); }).join(' ');
      if (n >= 2) {
        const bandPts = xPos(0).toFixed(1) + ',' + yPar.toFixed(1) + ' ' +
          series.map(function (r, i) { return xPos(i).toFixed(1) + ',' + yPos(Math.min(1.0, Number(r.vusd_in_usd || 1))).toFixed(1); }).join(' ') + ' ' +
          xPos(n - 1).toFixed(1) + ',' + yPar.toFixed(1);
        svg += '<polygon fill="#DC2626" fill-opacity="0.08" points="' + bandPts + '"/>';
        svg += '<polyline fill="none" stroke="#DC2626" stroke-width="' + swBoost(1.9, chartVp) + '" points="' + linePts + '"/>';
      }

      if (vp.incident_date_utc) {
        const incIdx = series.findIndex(function (r) { return r.d >= vp.incident_date_utc; });
        if (incIdx > 0 && incIdx < n - 1) {
          const ix = xPos(incIdx);
          svg += '<line x1="' + ix.toFixed(1) + '" y1="' + padT + '" x2="' + ix.toFixed(1) + '" y2="' + baseY + '" stroke="#B45309" stroke-width="1" stroke-dasharray="3 3"/>';
        }
      }
      svg += '<rect x="' + (xPos(n - 1) - 3).toFixed(1) + '" y="' + (yPos(vals[n - 1]) - 3).toFixed(1) + '" width="6" height="6" fill="#DC2626" stroke="#FFFFFF" stroke-width="1"/>';

      const vTicks = isMob ? pickMobileXTicks(n, xPos, chartVp, 76) : pickSpacedTicks(n, xPos, 88);
      vTicks.forEach(function (i) {
        const cx = xPos(i);
        svg += '<line x1="' + cx.toFixed(1) + '" y1="' + baseY + '" x2="' + cx.toFixed(1) + '" y2="' + (baseY + 4) + '" stroke="#18181B" stroke-width="1"/>';
        if (isMob) {
          svg += svgEdgeSafeXTick(cx, H - 8, fmtDayShort(series[i].d), chartVp, { fill: '#52525B' });
        } else {
          svg += '<text x="' + cx.toFixed(1) + '" y="' + (H - 9) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#525252">' + escText(fmtDayShort(series[i].d)) + '</text>';
        }
      });

      // Build ~64 crisp hover hit columns (preserving first, last, incident & trough dates) for snappy DOM perf
      const hitIdxSet = {};
      hitIdxSet[0] = true;
      hitIdxSet[n - 1] = true;
      if (vp.incident_date_utc) {
        const ii = series.findIndex(function (r) { return r.d >= vp.incident_date_utc; });
        if (ii >= 0) hitIdxSet[ii] = true;
      }
      if (vp.trough_date_utc) {
        const ti = series.findIndex(function (r) { return r.d >= vp.trough_date_utc; });
        if (ti >= 0) hitIdxSet[ti] = true;
      }
      const maxHits = 64;
      if (n <= maxHits) {
        for (let hi = 0; hi < n; hi++) hitIdxSet[hi] = true;
      } else {
        const hStep = (n - 1) / (maxHits - 1);
        for (let k = 0; k < maxHits; k++) hitIdxSet[Math.round(k * hStep)] = true;
      }
      const hitIndices = Object.keys(hitIdxSet).map(function (k) { return parseInt(k, 10); }).sort(function (a, b) { return a - b; });
      hitIndices.forEach(function (i, pos) {
        const r = series[i];
        const cx = xPos(i);
        const leftMid = pos === 0 ? padL : (xPos(hitIndices[pos - 1]) + cx) / 2;
        const rightMid = pos === hitIndices.length - 1 ? (W - padR) : (cx + xPos(hitIndices[pos + 1])) / 2;
        const rw = Math.max(2, rightMid - leftMid);
        const p = Number(r.vusd_in_usd || 0);
        const dPct = (p - 1.0) * 100;
        const tipRows = [
          [isDe ? 'vUSD AMM-Kurs' : 'vUSD AMM Spot', '$' + p.toFixed(4), p < 0.98 ? '#DC2626' : '#15803D'],
          [isDe ? 'Abweichung vom Peg' : 'Peg Deviation', (dPct >= 0 ? '+' : '') + dPct.toFixed(2) + '%', p < 0.98 ? '#DC2626' : '#15803D'],
          [isDe ? 'Tages-Volumen' : 'Daily Volume', fmtUsdShort(r.volume_usd || 0) + ' (' + fmtInt(r.swaps || 0) + ' Swaps)', '#525252']
        ];
        svg +=
          '<g class="chart-hit tip-trigger" data-cx="' + cx.toFixed(1) + '" data-tip-title="' + escAttr(formatDateWithWeekday(r.d, lang)) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '">' +
            '<rect x="' + leftMid.toFixed(1) + '" y="' + padT + '" width="' + rw.toFixed(1) + '" height="' + plotH + '" fill="transparent"/>' +
            '<line class="chart-cursor-line" x1="' + cx.toFixed(1) + '" y1="' + padT + '" x2="' + cx.toFixed(1) + '" y2="' + baseY + '" stroke="#000000" stroke-width="1" stroke-dasharray="2 2"/>' +
            '<rect class="chart-cursor-line" x="' + (cx - 3).toFixed(1) + '" y="' + (yPos(p) - 3).toFixed(1) + '" width="6" height="6" fill="#DC2626" stroke="#FFFFFF" stroke-width="1"/>' +
          '</g>';
      });
      return wrapSvg(svg, title);
    }

    /* ======================================================================
       KIND 9: 'lst' — 4-LST Pool Shares (vIOTA, stIOTA, IDUNN, BALDUR)
       ====================================================================== */
    if (kind === 'lst') {
      const title = isDe ? 'LIQUID STAKING · 4 LST-POOL-ANTEILE (DIRECT RPC)' : 'LIQUID STAKING · 4 LST POOL SHARES (DIRECT RPC)';
      const dab = snap.defi_and_bridges || {};
      const breakdown = Array.isArray(dab.lst_tvl_breakdown) ? dab.lst_tvl_breakdown.slice() : [];
      if (!breakdown.length) return renderGalleryEmpty(title);

      const compProtos = (snap.defi_deep_dive && snap.defi_deep_dive.lst_comparison && Array.isArray(snap.defi_deep_dive.lst_comparison.protocols))
        ? snap.defi_deep_dive.lst_comparison.protocols : [];
      const protoMap = {};
      compProtos.forEach(function (p) { if (p && p.symbol) protoMap[p.symbol] = p; });

      breakdown.sort(function (a, b) { return Number(b.tvl_usd || 0) - Number(a.tvl_usd || 0); });
      const totUsd = breakdown.reduce(function (acc, item) { return acc + Number(item.tvl_usd || 0); }, 0);
      const totIota = breakdown.reduce(function (acc, item) { return acc + Number(item.tvl_iota || 0); }, 0);
      const colBySym = { vIOTA: '#1E40AF', stIOTA: '#B45309', IDUNN: '#15803D', BALDUR: '#0F766E' };

      const rows = breakdown.map(function (item) {
        const sym = item.symbol || item.name || 'LST';
        const tvlUsd = Number(item.tvl_usd || 0);
        const tvlIota = Number(item.tvl_iota || 0);
        const share = totUsd > 0 ? (tvlUsd / totUsd) * 100 : 0;
        const meta = protoMap[sym] || null;
        const col = colBySym[sym] || '#525252';
        const tipRows = [
          [isDe ? 'Staked Pool' : 'Staked Pool', fmtIotaExact(tvlIota, 0), col],
          ['TVL (USD)', fmtUsdExact(tvlUsd), '#111827'],
          [isDe ? 'LST-Marktanteil' : 'LST Market Share', share.toFixed(1) + '%', '#525252']
        ];
        if (meta && meta.implied_apy_since_launch_pct != null) {
          tipRows.push([isDe ? 'Implizierte APY' : 'Implied APY', Number(meta.implied_apy_since_launch_pct).toFixed(2) + '%', '#15803D']);
        }
        if (meta && meta.wallet_holders_gt0 != null) {
          tipRows.push([isDe ? 'Wallet-Holder' : 'Wallet Holders', fmtInt(meta.wallet_holders_gt0), '#525252']);
        }
        return {
          label: sym + ' · ' + (item.name || ''),
          mobLabel: sym,
          val: tvlUsd,
          valText: share.toFixed(1) + '% · ' + fmtIotaShort(tvlIota) + ' (' + fmtUsdShort(tvlUsd) + ')',
          mobValText: share.toFixed(1) + '% · ' + fmtIotaShort(tvlIota),
          color: col,
          tipTitle: sym + ' (' + (item.name || 'LST') + ')',
          tipRows: tipRows
        };
      });

      return renderHorizontalGallery({
        title: title,
        mobTitle: '4-LST POOL SHARES',
        rightKicker: fmtIotaShort(totIota) + ' (' + fmtUsdShort(totUsd) + ')',
        mobRightKicker: fmtIotaShort(totIota),
        rightKickerColor: '#1E40AF',
        legendHtml: '<tspan fill="#1E40AF" font-weight="600">■ vIOTA</tspan>   <tspan fill="#B45309" font-weight="600">■ stIOTA</tspan>   <tspan fill="#15803D" font-weight="600">■ IDUNN</tspan>   <tspan fill="#0F766E" font-weight="600">■ BALDUR</tspan>',
        rows: rows,
        maxVal: totUsd > 0 ? Math.max.apply(null, rows.map(function (r) { return r.val; })) * 1.12 : 1,
        aria: title
      });
    }

    /* ======================================================================
       KIND 10: 'wallets' — 30D Organic DAU (Returning + New + 7D MA, excl. TC)
       ====================================================================== */
    if (kind === 'wallets') {
      const title = isDe ? 'ORGANISCHE DAU · 30 TAGE (OHNE TURINGCERTS)' : 'ORGANIC DAU · 30D (EXCL. TURINGCERTS)';
      const as = (snap.network_adoption && snap.network_adoption.active_senders) || {};
      const src = (Array.isArray(as.daily_30d) && as.daily_30d.length) ? as.daily_30d : (Array.isArray(as.daily_90d) ? as.daily_90d : []);
      const rows = src.filter(function (r) { return r && r.d && (!partialDay || r.d !== partialDay); }).slice(-30);
      if (!rows.length) return renderGalleryEmpty(title);

      const padL = isMob ? 8 : 44;
      const padR = isMob ? 8 : 16;
      const padT = isMob ? 36 : 48;
      const padB = isMob ? 26 : 30;
      const plotW = W - padL - padR;
      const plotH = H - padT - padB;
      const baseY = padT + plotH;
      const n = rows.length;

      const pts = rows.map(function (r) {
        const ret = Math.max(0, Number(r.dau_organic_returning || 0));
        const nw = Math.max(0, Number(r.dau_organic_new || 0));
        const tot = Math.max(ret + nw, Number(r.dau_organic_total || 0));
        const ma7 = Number(r.ma7_organic != null ? r.ma7_organic : tot);
        return { d: r.d, ret: ret, nw: nw, tot: tot, ma7: ma7 };
      });
      const maxV = Math.max.apply(null, pts.map(function (p) { return Math.max(p.tot, p.ma7); }).concat([10]));
      const steps = chartVp.ySteps;
      const yMax = niceCeilingSteps(maxV * 1.16, steps);
      const slotW = plotW / n;
      const barW = Math.max(isMob ? 4 : 6, slotW * 0.66);
      function xPos(i) { return n === 1 ? padL + plotW / 2 : padL + (i + 0.5) * slotW; }
      function yPos(v) { return padT + (1 - Math.max(0, v) / yMax) * plotH; }

      const last = pts[n - 1];
      let svg = '';
      for (let t = 0; t <= steps; t++) {
        const v = (yMax / steps) * t;
        const y = yPos(v);
        svg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1) + '" stroke="' + (t === 0 ? '#18181B' : (isMob ? '#E2E2E2' : '#ECECEC')) + '" stroke-width="1"/>';
        if (chartVp.insetY) {
          svg += svgInsetYLabel(padL + 2, y, fmtCompactAxis(v), { anchor: 'start', fill: t === 0 ? '#111827' : '#52525B', fs: chartVp.fsAxis });
        } else {
          svg += '<text x="' + (padL - 7) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="' + (t === 0 ? '#111827' : '#737373') + '">' + fmtInt(v) + '</text>';
        }
      }
      if (isMob) {
        svg += svgMobHeader(chartVp, isDe ? 'ORG. DAU · 30T' : 'ORGANIC DAU · 30D', fmtInt(last.tot) + ' · Ø' + Math.round(last.ma7), { leftFill: '#111827', rightFill: '#1E40AF' });
      } else {
        svg += '<text x="' + padL + '" y="16" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="600" fill="#111827">' + escText(title) + '</text>';
        svg += '<text x="' + (W - padR) + '" y="16" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="#1E40AF">' + escText(fmtInt(last.tot) + ' DAU · Ø ' + Math.round(last.ma7)) + '</text>';
        svg += '<text x="' + padL + '" y="33" font-family="IBM Plex Mono, monospace" font-size="10.5">' +
          '<tspan fill="#1E40AF" font-weight="600">' + escText(isDe ? '■ Wiederkehrend' : '■ Returning') + '</tspan>   ' +
          '<tspan fill="#15803D" font-weight="600">' + escText(isDe ? '■ Neu' : '■ New') + '</tspan>   ' +
          '<tspan fill="#000000" font-weight="600">' + escText(isDe ? '━ 7T-Ø' : '━ 7D MA') + '</tspan>' +
        '</text>';
      }

      pts.forEach(function (p, i) {
        const cx = xPos(i);
        const bx = cx - barW / 2;
        if (p.ret > 0) {
          const h1 = Math.max(1.5, baseY - yPos(p.ret));
          svg += '<rect x="' + bx.toFixed(1) + '" y="' + (baseY - h1).toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + h1.toFixed(1) + '" fill="#1E40AF" fill-opacity="0.86"/>';
        }
        if (p.nw > 0) {
          const yBot = yPos(p.ret);
          const yTop = yPos(p.ret + p.nw);
          const h2 = Math.max(1.5, yBot - yTop);
          svg += '<rect x="' + bx.toFixed(1) + '" y="' + (yBot - h2).toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + h2.toFixed(1) + '" fill="#15803D" fill-opacity="0.88"/>';
        }
      });

      const maStr = pts.map(function (p, i) { return xPos(i).toFixed(1) + ',' + yPos(p.ma7).toFixed(1); }).join(' ');
      if (n >= 2) {
        svg += '<polyline fill="none" stroke="#FFFFFF" stroke-width="3.6" points="' + maStr + '"/>';
        svg += '<polyline fill="none" stroke="#000000" stroke-width="' + swBoost(1.8, chartVp) + '" points="' + maStr + '"/>';
      }

      // Highlight organic peak event (e.g. Dec 10 Timelock Unlock) if inside window (desktop only)
      const peakEvt = as.organic_peak_event;
      if (!isMob && peakEvt && peakEvt.date_utc) {
        const pIdx = pts.findIndex(function (p) { return p.d === peakEvt.date_utc; });
        if (pIdx >= 0) {
          const px = xPos(pIdx);
          const py = yPos(pts[pIdx].tot);
          const anchor = px > W - 180 ? 'end' : 'start';
          const lx = anchor === 'end' ? (px - 6) : (px + 6);
          svg += '<text x="' + lx.toFixed(1) + '" y="' + Math.max(padT + 12, py + 2).toFixed(1) + '" text-anchor="' + anchor + '" font-family="IBM Plex Mono, monospace" font-size="10" font-weight="600" fill="#B45309" paint-order="stroke" stroke="#FFFFFF" stroke-width="2.5">' + escText(fmtDayShort(peakEvt.date_utc).toUpperCase() + ': ' + fmtInt(pts[pIdx].tot) + ' (TIMELOCK)') + '</text>';
        }
      }

      const wTicks = isMob ? pickMobileXTicks(n, xPos, chartVp, 76) : pickSpacedTicks(n, xPos, 88);
      wTicks.forEach(function (i) {
        const cx = xPos(i);
        svg += '<line x1="' + cx.toFixed(1) + '" y1="' + baseY + '" x2="' + cx.toFixed(1) + '" y2="' + (baseY + 4) + '" stroke="#18181B" stroke-width="1"/>';
        if (isMob) {
          svg += svgEdgeSafeXTick(cx, H - 8, fmtDayShort(pts[i].d), chartVp, { fill: '#52525B' });
        } else {
          svg += '<text x="' + cx.toFixed(1) + '" y="' + (H - 9) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#525252">' + escText(fmtDayShort(pts[i].d)) + '</text>';
        }
      });

      pts.forEach(function (p, i) {
        const cx = xPos(i);
        const rx = Math.max(padL, cx - slotW / 2);
        const rw = Math.min(W - padR, cx + slotW / 2) - rx;
        const tipRows = [
          [isDe ? 'Organische DAU' : 'Organic DAU Total', fmtInt(p.tot), '#000000'],
          [isDe ? 'Wiederkehrende Wallets' : 'Returning Wallets', fmtInt(p.ret), '#1E40AF'],
          [isDe ? 'Neue Wallets' : 'New Wallets', fmtInt(p.nw), '#15803D'],
          [isDe ? '7T-Durchschnitt' : '7D Moving Avg', p.ma7.toFixed(1), '#000000']
        ];
        svg +=
          '<g class="chart-hit tip-trigger" data-cx="' + cx.toFixed(1) + '" data-tip-title="' + escAttr(formatDateWithWeekday(p.d, lang)) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '">' +
            '<rect x="' + rx.toFixed(1) + '" y="' + padT + '" width="' + Math.max(2, rw).toFixed(1) + '" height="' + plotH + '" fill="transparent"/>' +
            '<line class="chart-cursor-line" x1="' + cx.toFixed(1) + '" y1="' + padT + '" x2="' + cx.toFixed(1) + '" y2="' + baseY + '" stroke="#000000" stroke-width="1" stroke-dasharray="2 2"/>' +
          '</g>';
      });
      return wrapSvg(svg, title);
    }

    /* ======================================================================
       KIND 11: 'gasless' — Real-World 99.1% vs. Mainnet Sponsored TX Share
       ====================================================================== */
    if (kind === 'gasless') {
      const title = isDe ? 'GASLESS UX · GESPONSORTER TX-ANTEIL (30T)' : 'GASLESS UX · SPONSORED TX SHARE (30D)';
      const gs = snap.gas_sponsorship || {};
      const s30 = gs.summary_30d || {};
      if (s30.real_world_gasless_pct == null && s30.gasless_ptb_pct == null) return renderGalleryEmpty(title);

      const rwPct = Number(s30.real_world_gasless_pct || 0);
      const allPct = Number(s30.gasless_ptb_pct || 0);
      const orgPct = Number(s30.organic_gasless_pct || 0);
      const defiPct = Number(s30.defi_gasless_pct || 0);
      const rwSubIota = Number(gs.real_world_30d_subsidy_iota || 0);

      const rows = [
        {
          label: isDe ? 'Realwirtschafts-Projekte' : 'Real-World Projects',
          val: rwPct,
          valText: rwPct.toFixed(1) + '% (' + fmtCompactAxis(s30.real_world_gasless_tx || 0) + ' / ' + fmtCompactAxis(s30.real_world_tx || 0) + ' TX)',
          color: '#15803D',
          emphasis: true,
          tipRows: [
            [isDe ? 'Gasless-Anteil (RW)' : 'RW Gasless Share', rwPct.toFixed(2) + '%', '#15803D'],
            [isDe ? 'Gesponserte TX' : 'Sponsored TX', fmtInt(s30.real_world_gasless_tx || 0), '#111827'],
            [isDe ? 'Gesamt-TX (30T)' : 'Total Segment TX', fmtInt(s30.real_world_tx || 0), '#525252'],
            [isDe ? '30T RW-Subvention' : '30D RW Subsidy', fmtIotaExact(rwSubIota, 2), '#B45309']
          ]
        },
        {
          label: isDe ? 'Alle Mainnet PTBs (inkl. HFT)' : 'All Fee-Paying PTBs (incl. HFT)',
          val: allPct,
          valText: allPct.toFixed(2) + '% (' + fmtCompactAxis(s30.gasless_ptb_tx || 0) + ' TX)',
          color: '#1E40AF',
          tipRows: [
            [isDe ? 'Mainnet Gasless-Anteil' : 'Mainnet Gasless Share', allPct.toFixed(2) + '%', '#1E40AF'],
            [isDe ? 'Gesponserte PTBs' : 'Sponsored PTBs', fmtInt(s30.gasless_ptb_tx || 0), '#111827'],
            [isDe ? 'Alle PTBs (30T)' : 'Total PTBs (30D)', fmtInt(s30.fee_paying_ptb_tx || 0), '#525252']
          ]
        },
        {
          label: isDe ? 'Organische Non-HFT PTBs' : 'Organic Non-HFT PTBs',
          val: orgPct,
          valText: orgPct.toFixed(1) + '% (' + fmtCompactAxis(s30.organic_gasless_tx || 0) + ' / ' + fmtCompactAxis(s30.organic_ptb_tx || 0) + ')',
          color: '#0F766E',
          tipRows: [
            [isDe ? 'Organischer Anteil' : 'Organic Sponsored Share', orgPct.toFixed(2) + '%', '#0F766E'],
            [isDe ? 'Gesponserte Org. TX' : 'Sponsored Organic TX', fmtInt(s30.organic_gasless_tx || 0), '#111827'],
            [isDe ? 'Alle Org. TX (30T)' : 'Total Organic TX', fmtInt(s30.organic_ptb_tx || 0), '#525252']
          ]
        },
        {
          label: isDe ? 'DeFi & Bridges (Nutzer zahlt selbst)' : 'DeFi & Bridges (User-Paid Gas)',
          val: defiPct,
          valText: defiPct.toFixed(2) + '% (' + fmtInt(s30.defi_gasless_tx || 0) + ' / ' + fmtCompactAxis(s30.defi_tx || 0) + ')',
          color: '#64748B',
          tipRows: [
            [isDe ? 'DeFi Gasless-Anteil' : 'DeFi Gasless Share', defiPct.toFixed(2) + '%', '#64748B'],
            [isDe ? 'Gesponserte DeFi-TX' : 'Sponsored DeFi TX', fmtInt(s30.defi_gasless_tx || 0), '#111827'],
            [isDe ? 'Alle DeFi-TX (30T)' : 'Total DeFi TX', fmtInt(s30.defi_tx || 0), '#525252']
          ]
        }
      ];

      return renderHorizontalGallery({
        title: title,
        mobTitle: isDe ? 'GASLESS UX · 30T' : 'GASLESS UX · 30D',
        rightKicker: (isDe ? '30T RW-KOSTEN: ' : '30D RW SUBSIDY: ') + fmtIotaExact(rwSubIota, 0),
        mobRightKicker: fmtIotaShort(rwSubIota),
        rightKickerColor: '#15803D',
        legendHtml: '<tspan fill="#15803D" font-weight="600">■ ' + rwPct.toFixed(1) + '% RW</tspan>   <tspan fill="#1E40AF" font-weight="600">■ ' + allPct.toFixed(1) + '% Mainnet</tspan>   <tspan fill="#0F766E" font-weight="600">■ ' + orgPct.toFixed(1) + '% Organic</tspan>',
        rows: rows.map(function (r) {
          return Object.assign({}, r, { mobValText: r.val.toFixed(1) + '%' });
        }),
        maxVal: 100,
        aria: title
      });
    }

    /* ======================================================================
       KIND 12: 'names' — .iota Monthly Expiration Cliff Highlighting Q1 2027
       ====================================================================== */
    if (kind === 'names') {
      const title = isDe ? '.iota ABLAUF-KLIPPE · MONATLICHE VERLÄNGERUNG' : '.iota EXPIRATION CLIFF · MONTHLY RENEWALS';
      const ins = snap.ecosystem_iota_names || {};
      const rawZoom = Array.isArray(ins.expiration_monthly_zoom) ? ins.expiration_monthly_zoom : [];
      const futZoom = rawZoom.filter(function (r) { return r && r.month_utc && r.month_utc >= '2027-01'; });
      const rows = futZoom.length ? futZoom : rawZoom;
      if (!rows.length) return renderGalleryEmpty(title);

      const padL = isMob ? 8 : 50;
      const padR = isMob ? 8 : 16;
      const padT = isMob ? 36 : 48;
      const padB = isMob ? 26 : 30;
      const plotW = W - padL - padR;
      const plotH = H - padT - padB;
      const baseY = padT + plotH;
      const n = rows.length;
      const activeTot = Number(ins.active_total || ins.active_names || 3111);
      const cliffCnt = Number(ins.q1_2027_cliff_count || 0);
      const cliffPct = Number(ins.q1_2027_cliff_share_pct || 0);
      const maxR = Math.max.apply(null, rows.map(function (r) { return Number(r.all_records || r.top_level || 0); }).concat([10]));
      const steps = chartVp.ySteps;
      const yMax = niceCeilingSteps(maxR * 1.14, steps);
      const slotW = plotW / n;
      const barW = Math.min(isMob ? 20 : 28, Math.max(isMob ? 5 : 8, slotW * 0.64));
      function xPos(i) { return n === 1 ? padL + plotW / 2 : padL + (i + 0.5) * slotW; }
      function yPos(v) { return padT + (1 - Math.max(0, v) / yMax) * plotH; }

      let svg = '';
      for (let t = 0; t <= steps; t++) {
        const v = (yMax / steps) * t;
        const y = yPos(v);
        svg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1) + '" stroke="' + (t === 0 ? '#18181B' : (isMob ? '#E2E2E2' : '#ECECEC')) + '" stroke-width="1"/>';
        if (chartVp.insetY) {
          svg += svgInsetYLabel(padL + 2, y, fmtCompactAxis(v), { anchor: 'start', fill: t === 0 ? '#111827' : '#52525B', fs: chartVp.fsAxis });
        } else {
          svg += '<text x="' + (padL - 8) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="' + (t === 0 ? '#111827' : '#737373') + '">' + fmtCompactAxis(v) + '</text>';
        }
      }
      if (isMob) {
        svg += svgMobHeader(chartVp, isDe ? '.iota ABLAUF' : '.iota EXPIRATION', "Q1 '27: " + cliffPct.toFixed(1) + '%', { leftFill: '#111827', rightFill: '#DC2626' });
      } else {
        svg += '<text x="' + padL + '" y="16" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="600" fill="#111827">' + escText(title) + '</text>';
        svg += '<text x="' + (W - padR) + '" y="16" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="#DC2626">' + escText('Q1 2027: ' + cliffPct.toFixed(1) + '% (' + fmtInt(cliffCnt) + ')') + '</text>';
        svg += '<text x="' + padL + '" y="33" font-family="IBM Plex Mono, monospace" font-size="10.5">' +
          '<tspan fill="#DC2626" font-weight="600">' + escText(isDe ? '■ Jan \'27 Spitze' : '■ Jan \'27 Peak') + '</tspan>   ' +
          '<tspan fill="#B45309" font-weight="600">■ Feb–Mar \'27</tspan>   ' +
          '<tspan fill="#1E40AF" font-weight="600">' + escText(isDe ? '■ Spätere Jahre' : '■ Later Renewals') + '</tspan>' +
        '</text>';
      }

      rows.forEach(function (r, i) {
        const val = Number(r.all_records || r.top_level || 0);
        const cx = xPos(i);
        const bh = Math.max(val > 0 ? 2 : 0, baseY - yPos(val));
        const isJan27 = r.month_utc === '2027-01';
        const isQ1 = r.month_utc >= '2027-01' && r.month_utc <= '2027-03';
        const col = isJan27 ? '#DC2626' : isQ1 ? '#B45309' : '#1E40AF';
        svg += '<rect x="' + (cx - barW / 2).toFixed(1) + '" y="' + (baseY - bh).toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + bh.toFixed(1) + '" fill="' + col + '" fill-opacity="0.88"/>';
        if (!isMob && isJan27) {
          svg += '<text x="' + (cx + barW / 2 + 8).toFixed(1) + '" y="' + Math.max(padT + 14, baseY - bh + 14).toFixed(1) + '" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="#DC2626">' + escText('◀ ' + fmtInt(val) + (isDe ? ' Namen laufen ab' : ' names expire')) + '</text>';
        }
      });

      const nTicks = isMob ? pickMobileXTicks(n, xPos, chartVp, 76) : pickSpacedTicks(n, xPos, 86);
      nTicks.forEach(function (i) {
        const cx = xPos(i);
        svg += '<line x1="' + cx.toFixed(1) + '" y1="' + baseY + '" x2="' + cx.toFixed(1) + '" y2="' + (baseY + 4) + '" stroke="#18181B" stroke-width="1"/>';
        if (isMob) {
          svg += svgEdgeSafeXTick(cx, H - 8, fmtYmCompact(rows[i].month_utc), chartVp, { fill: '#52525B' });
        } else {
          svg += '<text x="' + cx.toFixed(1) + '" y="' + (H - 9) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#525252">' + escText(fmtYmCompact(rows[i].month_utc)) + '</text>';
        }
      });

      rows.forEach(function (r, i) {
        const cx = xPos(i);
        const rx = Math.max(padL, cx - slotW / 2);
        const rw = Math.min(W - padR, cx + slotW / 2) - rx;
        const val = Number(r.all_records || 0);
        const share = activeTot > 0 ? (val / activeTot) * 100 : 0;
        const tipRows = [
          [isDe ? 'Ablaufende Einträge' : 'Expiring Records', fmtInt(val), r.month_utc <= '2027-03' ? '#DC2626' : '#1E40AF'],
          [isDe ? 'Top-Level .iota' : 'Top-Level .iota', fmtInt(r.top_level || 0), '#111827'],
          [isDe ? 'Anteil aktiver Namen' : 'Share of Active Registry', share.toFixed(1) + '%', '#525252']
        ];
        svg +=
          '<g class="chart-hit tip-trigger" data-cx="' + cx.toFixed(1) + '" data-tip-title="' + escAttr(fmtYmCompact(r.month_utc) + ' · .iota Registry') + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '">' +
            '<rect x="' + rx.toFixed(1) + '" y="' + padT + '" width="' + Math.max(2, rw).toFixed(1) + '" height="' + plotH + '" fill="transparent"/>' +
            '<line class="chart-cursor-line" x1="' + cx.toFixed(1) + '" y1="' + padT + '" x2="' + cx.toFixed(1) + '" y2="' + baseY + '" stroke="#000000" stroke-width="1" stroke-dasharray="2 2"/>' +
          '</g>';
      });
      return wrapSvg(svg, title);
    }

    /* ======================================================================
       KIND 13: 'realmarkets' — 30D Active Accounts & v7 Fee Yield Step-Up
       ====================================================================== */
    if (kind === 'realmarkets') {
      const title = isDe ? 'REAL MARKETS · AKTIVE KONTEN & v7 FEE-YIELD' : 'REAL MARKETS · ACTIVE ACCOUNTS & v7 FEE YIELD';
      const rmf = sh.real_markets_forensics || {};
      const allDays = (Array.isArray(rmf.all_time_daily_series) ? rmf.all_time_daily_series : []).filter(function (r) {
        return r && r.d && (!partialDay || r.d !== partialDay);
      });
      const rows = allDays.slice(-30);
      if (!rows.length) return renderGalleryEmpty(title);

      const v7Sum = rmf.v7_anomaly_summary || {};
      const v7Date = String(v7Sum.cutover_utc || '2026-12-17').slice(0, 10);
      const mult = Number(v7Sum.fee_yield_multiplier || 0);
      const padL = isMob ? 8 : 42;
      const padR = isMob ? 8 : 46;
      const padT = isMob ? 36 : 48;
      const padB = isMob ? 26 : 30;
      const plotW = W - padL - padR;
      const plotH = H - padT - padB;
      const baseY = padT + plotH;
      const n = rows.length;

      const maxAccts = Math.max.apply(null, rows.map(function (r) { return Number(r.active_accounts || 0); }).concat([10]));
      const maxBps = Math.max.apply(null, rows.map(function (r) { return Number(r.fee_bps || 0); }).concat([1]));
      const steps = chartVp.ySteps;
      const yMaxA = niceCeilingSteps(maxAccts * 1.18, steps);
      const yMaxB = Math.max(1.6, Math.ceil(maxBps * 1.2 * 2) / 2);
      const slotW = plotW / n;
      const barW = Math.max(isMob ? 3.5 : 5, slotW * 0.64);
      function xPos(i) { return n === 1 ? padL + plotW / 2 : padL + (i + 0.5) * slotW; }
      function yAcct(v) { return padT + (1 - Math.max(0, v) / yMaxA) * plotH; }
      function yBps(v) { return padT + (1 - Math.max(0, v) / yMaxB) * plotH; }

      const last = rows[n - 1];
      let svg = '';
      for (let t = 0; t <= steps; t++) {
        const va = (yMaxA / steps) * t;
        const vb = (yMaxB / steps) * t;
        const y = yAcct(va);
        svg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1) + '" stroke="' + (t === 0 ? '#18181B' : (isMob ? '#E2E2E2' : '#ECECEC')) + '" stroke-width="1"/>';
        if (chartVp.insetY) {
          svg += svgInsetYLabel(padL + 2, y, fmtInt(va), { anchor: 'start', fill: t === 0 ? '#111827' : '#52525B', fs: chartVp.fsAxis });
          svg += svgInsetYLabel(W - padR - 2, y, vb.toFixed(1) + 'bp', { anchor: 'end', fill: t === 0 ? '#111827' : '#B45309', fs: chartVp.fsAxis });
        } else {
          svg += '<text x="' + (padL - 7) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="' + (t === 0 ? '#111827' : '#737373') + '">' + fmtInt(va) + '</text>';
          svg += '<text x="' + (W - padR + 7) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="start" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="' + (t === 0 ? '#111827' : '#B45309') + '">' + vb.toFixed(1) + 'bp</text>';
        }
      }
      if (isMob) {
        svg += svgMobHeader(
          chartVp,
          'REAL MARKETS · 30D',
          (mult > 0 ? (mult.toFixed(1) + '× · ') : '') + fmtInt(last.active_accounts || 0),
          { leftFill: '#111827', rightFill: '#15803D' }
        );
      } else {
        svg += '<text x="' + padL + '" y="16" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="600" fill="#111827">' + escText(title) + '</text>';
        svg += '<text x="' + (W - padR) + '" y="16" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="#15803D">' + escText((mult > 0 ? (mult.toFixed(1) + '× FEE · ') : '') + fmtInt(last.active_accounts || 0) + (isDe ? ' KONTEN' : ' ACCTS')) + '</text>';
        svg += '<text x="' + padL + '" y="33" font-family="IBM Plex Mono, monospace" font-size="10.5">' +
          '<tspan fill="#1E40AF" font-weight="600">' + escText(isDe ? '■ Konten (vor v7)' : '■ Accts (pre-v7)') + '</tspan>   ' +
          '<tspan fill="#15803D" font-weight="600">' + escText(isDe ? '■ Post-v7' : '■ Post-v7') + '</tspan>   ' +
          '<tspan fill="#B45309" font-weight="600">' + escText(isDe ? '━ Fee-Yield (bps)' : '━ Fee Yield (bps)') + '</tspan>' +
        '</text>';
      }

      const v7Idx = rows.findIndex(function (r) { return r.is_v7_cutover || r.d >= v7Date; });
      if (v7Idx > 0) {
        const vx = xPos(v7Idx) - slotW / 2;
        svg += '<line x1="' + vx.toFixed(1) + '" y1="' + padT + '" x2="' + vx.toFixed(1) + '" y2="' + baseY + '" stroke="#B45309" stroke-width="1.2" stroke-dasharray="4 3"/>';
        if (!isMob) {
          svg += '<text x="' + (vx - 6).toFixed(1) + '" y="' + (padT + 14) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10" font-weight="600" fill="#B45309" paint-order="stroke" stroke="#FFFFFF" stroke-width="2.5">v7 UPGRADE →</text>';
        }
      }

      rows.forEach(function (r, i) {
        const cx = xPos(i);
        const bh = Math.max(1.5, baseY - yAcct(r.active_accounts || 0));
        const post = r.d >= v7Date;
        svg += '<rect x="' + (cx - barW / 2).toFixed(1) + '" y="' + (baseY - bh).toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + bh.toFixed(1) + '" fill="' + (post ? '#15803D' : '#1E40AF') + '" fill-opacity="0.84"/>';
      });

      const bpsStr = rows.map(function (r, i) { return xPos(i).toFixed(1) + ',' + yBps(r.fee_bps || 0).toFixed(1); }).join(' ');
      if (n >= 2) {
        svg += '<polyline fill="none" stroke="#FFFFFF" stroke-width="3.4" points="' + bpsStr + '"/>';
        svg += '<polyline fill="none" stroke="#B45309" stroke-width="' + swBoost(1.9, chartVp) + '" points="' + bpsStr + '"/>';
      }
      svg += '<rect x="' + (xPos(n - 1) - 3).toFixed(1) + '" y="' + (yBps(last.fee_bps || 0) - 3).toFixed(1) + '" width="6" height="6" fill="#B45309" stroke="#FFFFFF" stroke-width="1"/>';

      const rmTicks = isMob ? pickMobileXTicks(n, xPos, chartVp, 76) : pickSpacedTicks(n, xPos, 88);
      rmTicks.forEach(function (i) {
        const cx = xPos(i);
        svg += '<line x1="' + cx.toFixed(1) + '" y1="' + baseY + '" x2="' + cx.toFixed(1) + '" y2="' + (baseY + 4) + '" stroke="#18181B" stroke-width="1"/>';
        if (isMob) {
          svg += svgEdgeSafeXTick(cx, H - 8, fmtDayShort(rows[i].d), chartVp, { fill: '#52525B' });
        } else {
          svg += '<text x="' + cx.toFixed(1) + '" y="' + (H - 9) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#525252">' + escText(fmtDayShort(rows[i].d)) + '</text>';
        }
      });

      rows.forEach(function (r, i) {
        const cx = xPos(i);
        const rx = Math.max(padL, cx - slotW / 2);
        const rw = Math.min(W - padR, cx + slotW / 2) - rx;
        const tipRows = [
          [isDe ? 'Aktive Trader-Konten' : 'Active Trading Accounts', fmtInt(r.active_accounts || 0), r.d >= v7Date ? '#15803D' : '#1E40AF'],
          [isDe ? 'Effektiver Fee-Yield' : 'Effective Fee Yield', Number(r.fee_bps || 0).toFixed(2) + ' bps', '#B45309'],
          [isDe ? 'Tages-Volumen' : 'Daily Notional', fmtUsdShort(r.notional_usd || 0), '#111827'],
          [isDe ? 'Gebühren (Tag)' : 'Daily Fees', fmtUsdShort(r.fee_usd || 0) + ' (' + fmtInt(r.fills || 0) + ' Fills)', '#525252']
        ];
        svg +=
          '<g class="chart-hit tip-trigger" data-cx="' + cx.toFixed(1) + '" data-tip-title="' + escAttr(formatDateWithWeekday(r.d, lang)) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '">' +
            '<rect x="' + rx.toFixed(1) + '" y="' + padT + '" width="' + Math.max(2, rw).toFixed(1) + '" height="' + plotH + '" fill="transparent"/>' +
            '<line class="chart-cursor-line" x1="' + cx.toFixed(1) + '" y1="' + padT + '" x2="' + cx.toFixed(1) + '" y2="' + baseY + '" stroke="#000000" stroke-width="1" stroke-dasharray="2 2"/>' +
          '</g>';
      });
      return wrapSvg(svg, title);
    }

    /* ======================================================================
       KIND 14: 'pools' — Top Pools Finance MTM TVL & 30D Volume Gallery Bars
       ====================================================================== */
    if (kind === 'pools') {
      const title = isDe ? 'POOLS FINANCE · TOP-POOLS (MTM TVL & 30T VOL.)' : 'POOLS FINANCE · TOP POOLS (MTM TVL & 30D VOL.)';
      const pf = (snap.defi_deep_dive && snap.defi_deep_dive.pools_finance) || {};
      const list = (Array.isArray(pf.pools) ? pf.pools : []).slice().sort(function (a, b) {
        return Number(b.mtm_tvl_usd || 0) - Number(a.mtm_tvl_usd || 0);
      }).slice(0, 5);
      if (!list.length) return renderGalleryEmpty(title);

      const maxTvl = Math.max.apply(null, list.map(function (p) { return Number(p.mtm_tvl_usd || 0); }).concat([1]));
      const totMtm = Number(pf.mtm_tvl_usd || list.reduce(function (a, b) { return a + Number(b.mtm_tvl_usd || 0); }, 0));

      const rows = list.map(function (p) {
        const tvl = Number(p.mtm_tvl_usd || 0);
        const vol30 = Number(p.volume_30d_usd || 0);
        const isVusd = String(p.pair || '').toUpperCase().indexOf('VUSD') !== -1;
        const col = isVusd ? '#B45309' : '#1E40AF';
        const tipRows = [
          ['MTM TVL', fmtUsdExact(tvl), col],
          [isDe ? '30T Swap-Volumen' : '30D Swap Volume', fmtUsdExact(vol30), '#15803D'],
          [isDe ? '30T Swaps / Trader' : '30D Swaps / Swappers', fmtInt(p.swaps_30d || 0) + ' / ' + fmtInt(p.unique_swappers_30d || 0), '#525252']
        ];
        if (p.spot_price_label) tipRows.push([isDe ? 'Pool-Spotpreis' : 'Pool Spot Price', String(p.spot_price_label), '#111827']);
        return {
          label: String(p.pair || 'Pool') + (isVusd && p.peg_deviation_pct != null ? (' (' + Number(p.peg_deviation_pct).toFixed(1) + '% Peg)') : ''),
          mobLabel: String(p.pair || 'Pool'),
          val: tvl,
          valText: fmtUsdShort(tvl) + ' TVL · ' + fmtUsdShort(vol30) + ' 30D',
          mobValText: fmtUsdShort(tvl) + ' · ' + fmtUsdShort(vol30),
          color: col,
          subBarPct: maxTvl > 0 ? Math.min(1, vol30 / maxTvl) : 0,
          subBarColor: '#15803D',
          tipTitle: String(p.pair || 'Pool') + ' · Pools Finance',
          tipRows: tipRows
        };
      });

      return renderHorizontalGallery({
        title: title,
        mobTitle: 'POOLS FINANCE',
        rightKicker: 'MTM TVL: ' + fmtUsdShort(totMtm),
        mobRightKicker: fmtUsdShort(totMtm),
        rightKickerColor: '#1E40AF',
        legendHtml: '<tspan fill="#1E40AF" font-weight="600">■ MTM TVL</tspan>   <tspan fill="#B45309" font-weight="600">■ vUSD Depeg Pool</tspan>   <tspan fill="#15803D" font-weight="600">' + escText(isDe ? '▬ 30T Volumen' : '▬ 30D Volume') + '</tspan>',
        rows: rows,
        maxVal: maxTvl,
        aria: title
      });
    }

    return renderGalleryEmpty(isDe ? 'KOMPAKT-GRAFIK' : 'COMPACT HERO CHART');
  }

  /* ------------------------------------------------------------------------
     12A. Wave-10 Swiss Monolith Blue Palette, Coupled Donut Geometry &
          Precomputed Activity Series Payload (Zero-Duplication 60fps Engine)
     ------------------------------------------------------------------------ */
  const HERO_BLUE_PALETTE = {
    hft: '#5B91E8',
    hftHi: '#3B76DF',
    hftInk: '#1E4DB0',
    defi: '#2563EB',
    defiHi: '#1D4ED8',
    defiInk: '#1D4ED8',
    rwp: '#0C2356',
    rwpHi: '#07173B',
    rwpInk: '#0C2356',
    fw: '#0284C7',
    fwHi: '#0369A1',
    fwInk: '#0369A1',
    burn: '#07142E',
    cobalt: '#1E40AF',
    spotBand: '#EEF4FF',
    spotRail: '#C7D9FA',
    noise: '#CBD5E1',
    noiseInk: '#475569',
    track: '#F1F5F9',
    emptyRing: '#E2E2E2',
    donutOrder: ['hft', 'defi', 'rwp', 'fw'],
    stackOrder: ['rwp', 'fw', 'defi', 'hft'],
    sources: {
      hft: { fill: '#5B91E8', hi: '#3B76DF', ink: '#1E4DB0' },
      defi: { fill: '#2563EB', hi: '#1D4ED8', ink: '#1D4ED8' },
      rwp: { fill: '#0C2356', hi: '#07173B', ink: '#0C2356' },
      fw: { fill: '#0284C7', hi: '#0369A1', ink: '#0369A1' }
    }
  };

  const HERO_DONUT_MIN_SLICE_DEG = 4.5;
  const HERO_MON_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const HERO_MON_DE = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];

  function fmtHeroDayShort(iso, showYear, isDe) {
    if (!iso || String(iso).length < 10) return String(iso || '');
    const s = String(iso).slice(0, 10);
    const m = parseInt(s.slice(5, 7), 10) - 1;
    const d = parseInt(s.slice(8, 10), 10);
    const mon = (isDe ? HERO_MON_DE : HERO_MON_EN)[m] || s.slice(5, 7);
    if (showYear) return mon + " '" + s.slice(2, 4);
    return isDe ? (d + '. ' + mon) : (mon + ' ' + String(d).padStart(2, '0'));
  }

  function fmtHeroAxisNum(v) {
    const abs = Math.abs(v || 0);
    if (abs >= 1e6 && abs < 10e6) {
      const m = abs / 1e6;
      const frac10 = Math.abs(m * 10 - Math.round(m * 10));
      if (frac10 > 0.05) {
        return (v < 0 ? '-' : '') + m.toFixed(2).replace(/0$/, '') + 'M';
      }
    }
    return fmtCompactAxis(v);
  }

  function resolveHeroSourceConfig(opts) {
    const o = opts || {};
    const scope = String(o.scope || 'all').trim().toLowerCase() === 'organic' ? 'organic' : 'all';
    const rawEn = (o.enabled && typeof o.enabled === 'object') ? o.enabled : null;
    const enabled = {
      hft: scope === 'organic' ? false : (!rawEn || rawEn.hft !== false),
      defi: !rawEn || rawEn.defi !== false,
      rwp: !rawEn || rawEn.rwp !== false,
      fw: !rawEn || rawEn.fw !== false
    };
    const allEnabled = enabled.hft && enabled.defi && enabled.rwp && enabled.fw;
    const isOrganicScale = scope === 'organic' || !enabled.hft;
    return { scope: scope, enabled: enabled, allEnabled: allEnabled, isOrganicScale: isOrganicScale };
  }

  function resolveHeroWindowSpec(opts, defaultKey, isDe) {
    const rawW = (opts && opts.window != null) ? String(opts.window).trim().toLowerCase() : '';
    const rawD = (opts && opts.windowDays != null) ? opts.windowDays : null;
    let key = defaultKey;
    if (rawW === '14d' || rawW === '14') key = '14d';
    else if (rawW === '30d' || rawW === '30') key = '30d';
    else if (rawW === '90d' || rawW === '90') key = '90d';
    else if (rawW === '180d' || rawW === '180') key = '180d';
    else if (rawW === 'all' || rawW === 'max' || rawW === 'all-time') key = 'all';
    else if (rawD === 'all') key = 'all';
    else if (Number.isFinite(Number(rawD)) && Number(rawD) > 0) {
      const dn = Number(rawD);
      key = dn <= 16 ? '14d' : dn <= 45 ? '30d' : dn <= 120 ? '90d' : dn <= 240 ? '180d' : 'all';
    }
    const daysMap = { '14d': 14, '30d': 30, '90d': 90, '180d': 180, 'all': null };
    const enMap = { '14d': '14D', '30d': '30D', '90d': '90D', '180d': '180D', 'all': 'ALL-TIME' };
    const deMap = { '14d': '14T', '30d': '30T', '90d': '90T', '180d': '180T', 'all': 'GESAMT' };
    const shortEn = { '14d': '14D', '30d': '30D', '90d': '90D', '180d': '180D', 'all': 'ALL' };
    const shortDe = { '14d': '14T', '30d': '30T', '90d': '90T', '180d': '180T', 'all': 'GESAMT' };
    return {
      key: key,
      days: daysMap[key],
      tag: isDe ? deMap[key] : enMap[key],
      shortTag: isDe ? shortDe[key] : shortEn[key]
    };
  }

  function computeHeroDonutArcs(valuesByKey, opts) {
    const o = opts || {};
    const cfg = resolveHeroSourceConfig(o);
    const cx = o.cx != null ? Number(o.cx) : 100;
    const cy = o.cy != null ? Number(o.cy) : 100;
    const rOut = o.rOut != null ? Number(o.rOut) : 86;
    const rIn = o.rIn != null ? Number(o.rIn) : 63;
    const minSliceDeg = o.minSliceDeg != null ? Number(o.minSliceDeg) : HERO_DONUT_MIN_SLICE_DEG;
    const popDist = o.popDist != null ? Number(o.popDist) : 5;
    const vals = (valuesByKey && typeof valuesByKey === 'object') ? valuesByKey : {};
    const order = HERO_BLUE_PALETTE.donutOrder;

    function polar(r, ang) {
      return [cx + r * Math.cos(ang), cy + r * Math.sin(ang)];
    }

    function arcPath(startAng, sweepRad) {
      const endAng = startAng + sweepRad;
      const largeArc = sweepRad > Math.PI ? 1 : 0;
      const p1 = polar(rOut, startAng);
      const p2 = polar(rOut, endAng);
      const p3 = polar(rIn, endAng);
      const p4 = polar(rIn, startAng);
      return [
        'M', p1[0].toFixed(2), p1[1].toFixed(2),
        'A', rOut, rOut, 0, largeArc, 1, p2[0].toFixed(2), p2[1].toFixed(2),
        'L', p3[0].toFixed(2), p3[1].toFixed(2),
        'A', rIn, rIn, 0, largeArc, 0, p4[0].toFixed(2), p4[1].toFixed(2),
        'Z'
      ].join(' ');
    }

    const txByKey = {};
    let total = 0;
    const activeKeys = [];
    order.forEach(function (key) {
      const v = cfg.enabled[key] ? Math.max(0, Number(vals[key] || 0)) : 0;
      txByKey[key] = v;
      total += v;
      if (v > 0) activeKeys.push(key);
    });

    const slices = [];
    const byKey = {};

    if (total <= 0 || !activeKeys.length) {
      order.forEach(function (key) {
        const pal = HERO_BLUE_PALETTE.sources[key];
        const s = {
          key: key,
          tx: 0,
          pct: 0,
          deg: 0,
          rawDeg: 0,
          floored: false,
          d: '',
          midAngle: -Math.PI / 2,
          popDx: 0,
          popDy: 0,
          visible: false,
          fill: pal.fill,
          hi: pal.hi,
          ink: pal.ink
        };
        slices.push(s);
        byKey[key] = s;
      });
      return {
        total: 0,
        anyFloored: false,
        empty: true,
        minSliceDeg: minSliceDeg,
        cx: cx,
        cy: cy,
        rOut: rOut,
        rIn: rIn,
        slices: slices,
        byKey: byKey
      };
    }

    if (activeKeys.length === 1) {
      const soloKey = activeKeys[0];
      const startAng = -Math.PI / 2;
      const sweepRad = (359.95 * Math.PI) / 180;
      const soloPath = arcPath(startAng, sweepRad);
      order.forEach(function (key) {
        const pal = HERO_BLUE_PALETTE.sources[key];
        const isSolo = key === soloKey;
        const s = {
          key: key,
          tx: isSolo ? txByKey[key] : 0,
          pct: isSolo ? 100 : 0,
          deg: isSolo ? 359.95 : 0,
          rawDeg: isSolo ? 360 : 0,
          floored: false,
          d: isSolo ? soloPath : '',
          midAngle: isSolo ? (startAng + sweepRad / 2) : -Math.PI / 2,
          popDx: 0,
          popDy: 0,
          visible: isSolo,
          fill: pal.fill,
          hi: pal.hi,
          ink: pal.ink
        };
        slices.push(s);
        byKey[key] = s;
      });
      return {
        total: total,
        anyFloored: false,
        empty: false,
        minSliceDeg: minSliceDeg,
        cx: cx,
        cy: cy,
        rOut: rOut,
        rIn: rIn,
        slices: slices,
        byKey: byKey
      };
    }

    const rawDeg = {};
    const visDeg = {};
    const flooredMap = {};
    let domKey = activeKeys[0];
    let domRaw = -1;
    let borrowed = 0;
    let anyFloored = false;

    activeKeys.forEach(function (key) {
      const rd = (txByKey[key] / total) * 360;
      rawDeg[key] = rd;
      if (rd > domRaw) {
        domRaw = rd;
        domKey = key;
      }
      if (rd < minSliceDeg) {
        visDeg[key] = minSliceDeg;
        flooredMap[key] = true;
        borrowed += (minSliceDeg - rd);
        anyFloored = true;
      } else {
        visDeg[key] = rd;
        flooredMap[key] = false;
      }
    });

    if (borrowed > 0) {
      if (visDeg[domKey] - borrowed >= minSliceDeg) {
        visDeg[domKey] -= borrowed;
      } else {
        const donors = activeKeys.filter(function (k) { return !flooredMap[k] && visDeg[k] > minSliceDeg; });
        const slack = donors.reduce(function (acc, k) { return acc + (visDeg[k] - minSliceDeg); }, 0);
        if (slack > 0) {
          donors.forEach(function (k) {
            const share = (visDeg[k] - minSliceDeg) / slack;
            visDeg[k] -= Math.min(visDeg[k] - minSliceDeg, borrowed * share);
          });
        }
      }
    }

    let curAng = -Math.PI / 2;
    order.forEach(function (key) {
      const pal = HERO_BLUE_PALETTE.sources[key];
      const v = txByKey[key];
      const pct = (v / total) * 100;
      if (v <= 0) {
        const hiddenSlice = {
          key: key,
          tx: 0,
          pct: 0,
          deg: 0,
          rawDeg: 0,
          floored: false,
          d: '',
          midAngle: curAng,
          popDx: 0,
          popDy: 0,
          visible: false,
          fill: pal.fill,
          hi: pal.hi,
          ink: pal.ink
        };
        slices.push(hiddenSlice);
        byKey[key] = hiddenSlice;
        return;
      }
      const deg = visDeg[key];
      const sweepRad = (deg * Math.PI) / 180;
      const midAngle = curAng + sweepRad / 2;
      const d = arcPath(curAng, sweepRad);
      const popDx = Number((Math.cos(midAngle) * popDist).toFixed(2));
      const popDy = Number((Math.sin(midAngle) * popDist).toFixed(2));
      curAng += sweepRad;
      const slice = {
        key: key,
        tx: v,
        pct: pct,
        deg: deg,
        rawDeg: rawDeg[key],
        floored: Boolean(flooredMap[key]),
        d: d,
        midAngle: midAngle,
        popDx: popDx,
        popDy: popDy,
        visible: true,
        fill: pal.fill,
        hi: pal.hi,
        ink: pal.ink
      };
      slices.push(slice);
      byKey[key] = slice;
    });

    return {
      total: total,
      anyFloored: anyFloored,
      empty: false,
      minSliceDeg: minSliceDeg,
      cx: cx,
      cy: cy,
      rOut: rOut,
      rIn: rIn,
      slices: slices,
      byKey: byKey
    };
  }

  function renderHeroDayPieSvg(dayData, opts) {
    const o = opts || {};
    const lang = o.lang || 'en';
    const isDe = lang === 'de';
    const cfg = resolveHeroSourceConfig(o);
    const data = (dayData && typeof dayData === 'object') ? dayData : {};
    const arcs = computeHeroDonutArcs(data, o);

    const srcLabels = {
      hft: 'HFT & Oracles',
      defi: isDe ? 'DeFi, Bridge & Nativ' : 'DeFi, Bridge & Native',
      rwp: isDe ? 'Real-World-Projekte' : 'Real-World Projects',
      fw: 'IOTA Frameworks'
    };

    const kicker = o.kicker != null
      ? String(o.kicker)
      : (cfg.isOrganicScale ? (isDe ? 'ORGANISCH' : 'ORGANIC') : (isDe ? 'BEZAHL-TX' : 'PAID TX'));

    let valText = '';
    if (o.valText != null) {
      valText = String(o.valText);
    } else if (arcs.total <= 0) {
      valText = '0 TX';
    } else if (arcs.total >= 1e6) {
      valText = (arcs.total / 1e6).toFixed(2) + 'M';
    } else if (arcs.total >= 10000) {
      valText = fmtCompactAxis(arcs.total);
    } else {
      valText = fmtInt(arcs.total);
    }

    let subText = '';
    let subFill = o.subFill || '#1E40AF';
    if (o.sub != null) {
      subText = String(o.sub);
    } else if (data.avg7DeltaPct != null && Number.isFinite(Number(data.avg7DeltaPct))) {
      const d7 = Number(data.avg7DeltaPct);
      const sign = d7 >= 0 ? '+' : '';
      subText = sign + d7.toFixed(1) + '% ' + (isDe ? '7T' : '7D');
      if (!o.subFill) subFill = d7 >= 0 ? '#1E40AF' : '#475569';
    }

    const focusAttr = o.focusSource ? (' data-focus-source="' + escAttr(o.focusSource) + '"') : '';
    const ariaLabel = o.ariaLabel || (isDe
      ? ('Tagesaufteilung bezahlter Transaktionen' + (data.d ? (' (' + data.d + ')') : ''))
      : ('Daily Paid Transactions Breakdown' + (data.d ? (' (' + data.d + ')') : '')));

    let slicesHtml = '';
    arcs.slices.forEach(function (s) {
      const pctDisp = s.pct > 0 && s.pct < 0.01 ? '<0.01%' : (s.pct.toFixed(2) + '%');
      const sliceVal = fmtCompactAxis(s.tx) + ' TX (' + pctDisp + ')';
      slicesHtml +=
        '<path id="hero-pie-slice-' + escAttr(s.key) + '"' +
          ' class="hero-pie-slice donut-slice"' +
          ' data-source-key="' + escAttr(s.key) + '"' +
          ' data-visible="' + (s.visible ? '1' : '0') + '"' +
          ' data-tx="' + Math.round(s.tx) + '"' +
          ' data-pct="' + s.pct.toFixed(2) + '"' +
          ' data-slice-label="' + escAttr(srcLabels[s.key] || s.key) + '"' +
          ' data-slice-val="' + escAttr(sliceVal) + '"' +
          ' data-slice-pct="' + escAttr(pctDisp) + '"' +
          ' data-pop-dx="' + s.popDx + '"' +
          ' data-pop-dy="' + s.popDy + '"' +
          ' d="' + escAttr(s.d) + '"' +
          ' fill="' + s.fill + '"' +
          ' stroke="#FFFFFF" stroke-width="1.5" stroke-linejoin="round"/>';
    });

    const trackStroke = arcs.empty ? HERO_BLUE_PALETTE.emptyRing : HERO_BLUE_PALETTE.track;

    return (
      '<svg class="hero-pie-svg chart-svg" viewBox="0 0 200 200" width="100%" role="img" aria-label="' + escAttr(ariaLabel) + '"' +
        focusAttr +
        ' data-any-floored="' + (arcs.anyFloored ? '1' : '0') + '"' +
        ' data-empty="' + (arcs.empty ? '1' : '0') + '">' +
        '<circle id="hero-pie-track" cx="100" cy="100" r="74.5" fill="none" stroke="' + trackStroke + '" stroke-width="23"/>' +
        '<g class="hero-pie-slices">' + slicesHtml + '</g>' +
        '<text id="hero-pie-center-kicker" x="100" y="78" text-anchor="middle" font-family="IBM Plex Sans, sans-serif" font-size="14.5" font-weight="600" fill="#52525B" paint-order="stroke" stroke="#FFFFFF" stroke-width="2.5" stroke-linejoin="round">' + escText(kicker) + '</text>' +
        '<text id="hero-pie-center-val" x="100" y="104" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="21" font-weight="600" fill="#000000" paint-order="stroke" stroke="#FFFFFF" stroke-width="2.5" stroke-linejoin="round">' + escText(valText) + '</text>' +
        '<text id="hero-pie-center-sub" x="100" y="124" text-anchor="middle" font-family="IBM Plex Sans, sans-serif" font-size="14.5" font-weight="500" fill="' + subFill + '" paint-order="stroke" stroke="#FFFFFF" stroke-width="2.5" stroke-linejoin="round">' + escText(subText) + '</text>' +
      '</svg>'
    );
  }

  function getHeroActivitySeries(snapshot, opts) {
    const o = opts || {};
    const lang = o.lang || 'en';
    const isDe = lang === 'de';
    const snap = (snapshot && typeof snapshot === 'object') ? snapshot : {};
    const sh = snap.sentio_historical || {};
    const partialDay = (sh.partial_today_utc && sh.partial_today_utc.date_utc) || '';
    const hw = resolveHeroWindowSpec(o, '90d', isDe);
    const cfg = resolveHeroSourceConfig(o);

    const vp = getChartViewport(o, {
      deskW: 900, deskH: 490, deskPadL: 56, deskPadR: 62, deskPadT: 54, deskPadB: 34, deskYSteps: 3,
      mobH: 246, mobPadL: 8, mobPadR: 8, mobPadT: 58, mobPadB: 26, mobInsetY: true, mobHeader: true, dualY: true, mobYSteps: 3
    });
    const isMob = vp.mobile;
    const W = vp.w;
    const H = vp.h;
    const padL = vp.padL;
    const padR = vp.padR;
    const padT = vp.padT;
    const padB = vp.padB;
    const plotW = vp.plotW;
    const plotH = vp.plotH;
    const baseY = padT + plotH;
    const railY = isMob ? 27 : 33;
    const steps = 3;

    const allDays = (Array.isArray(sh.daily_activity_all) ? sh.daily_activity_all : []).filter(function (r) {
      return r && r.d && (!partialDay || r.d !== partialDay);
    });
    const rows = (hw.days && allDays.length > hw.days) ? allDays.slice(-hw.days) : allDays;
    const startIdxAll = Math.max(0, allDays.length - rows.length);
    const n = rows.length;

    function rowActiveTx(r) {
      const rh = Math.max(0, Number(r.hft || 0));
      const rd = Math.max(0, Number(r.defi || 0));
      const rr = Math.max(0, Number(r.rwp || 0));
      const rf = Math.max(0, Number(r.fw || 0));
      if (cfg.allEnabled) return Math.max(rh + rd + rr + rf, Number(r.ptb || 0));
      return (cfg.enabled.hft ? rh : 0) +
        (cfg.enabled.defi ? rd : 0) +
        (cfg.enabled.rwp ? rr : 0) +
        (cfg.enabled.fw ? rf : 0);
    }

    if (!n) {
      return {
        windowKey: hw.key,
        windowTag: hw.tag,
        windowShortTag: hw.shortTag,
        scope: cfg.scope,
        isOrganicScale: cfg.isOrganicScale,
        enabled: cfg.enabled,
        allEnabled: cfg.allEnabled,
        lang: lang,
        mobile: isMob,
        vp: vp,
        w: W,
        h: H,
        padL: padL,
        padR: padR,
        padT: padT,
        padB: padB,
        plotW: plotW,
        plotH: plotH,
        plotB: baseY,
        railY: railY,
        slotW: plotW,
        barW: 8,
        spotBandW: 12,
        pillW: isMob ? 62 : 74,
        pillH: isMob ? 17 : 22,
        pillY: railY - (isMob ? 8.5 : 11),
        ySteps: steps,
        maxY: 3,
        maxBurn: 3,
        selectedDayIdx: -1,
        peakIdx: -1,
        peakTx: 0,
        totalTx: 0,
        totalFullPtb: 0,
        totalBurn: 0,
        sums: { hft: 0, defi: 0, rwp: 0, fw: 0 },
        pts: []
      };
    }

    let cumGas = 0;
    let fullCumGas = 0;
    let sumHft = 0;
    let sumDefi = 0;
    let sumRwp = 0;
    let sumFw = 0;
    let sumActiveTx = 0;
    let sumFullPtb = 0;
    let peakIdx = 0;
    let peakTx = -1;

    const rawPts = rows.map(function (r, idx) {
      const hft = Math.max(0, Number(r.hft || 0));
      const defi = Math.max(0, Number(r.defi || 0));
      const rwp = Math.max(0, Number(r.rwp || 0));
      const fw = Math.max(0, Number(r.fw || 0));
      const hftG = Math.max(0, Number(r.hft_g || 0));
      const defiG = Math.max(0, Number(r.defi_g || 0));
      const rwpG = Math.max(0, Number(r.rwp_g || 0));
      const fwG = Math.max(0, Number(r.fw_g || 0));
      const fullPtb = Math.max(hft + defi + rwp + fw, Number(r.ptb || 0));
      const fullGas = Math.max(0, Number(r.gas || 0));
      const sys = Math.max(0, Number(r.sys || 0));

      const activeTx = rowActiveTx(r);
      const activeGas = cfg.allEnabled
        ? fullGas
        : (cfg.enabled.hft ? hftG : 0) +
          (cfg.enabled.defi ? defiG : 0) +
          (cfg.enabled.rwp ? rwpG : 0) +
          (cfg.enabled.fw ? fwG : 0);

      cumGas += activeGas;
      fullCumGas += fullGas;
      sumHft += hft;
      sumDefi += defi;
      sumRwp += rwp;
      sumFw += fw;
      sumActiveTx += activeTx;
      sumFullPtb += fullPtb;

      if (activeTx > peakTx) {
        peakTx = activeTx;
        peakIdx = idx;
      }

      const gi = startIdxAll + idx;
      let prevSum = 0;
      let prevCnt = 0;
      for (let k = Math.max(0, gi - 7); k < gi; k++) {
        prevSum += rowActiveTx(allDays[k]);
        prevCnt++;
      }
      const prevAvg = prevCnt > 0 ? (prevSum / prevCnt) : 0;
      const avg7DeltaPct = prevAvg > 0 ? Number((((activeTx / prevAvg) - 1) * 100).toFixed(1)) : null;

      return {
        idx: idx,
        d: r.d,
        weekday: getWeekdayTag(r.d, lang),
        labelShort: fmtHeroDayShort(r.d, false, isDe),
        labelFull: formatDateWithWeekday(r.d, lang),
        ptb: fullPtb,
        activeTx: activeTx,
        hft: hft,
        defi: defi,
        rwp: rwp,
        fw: fw,
        hft_g: hftG,
        defi_g: defiG,
        rwp_g: rwpG,
        fw_g: fwG,
        gas: activeGas,
        fullGas: fullGas,
        cumGas: cumGas,
        fullCumGas: fullCumGas,
        sys: sys,
        avg7DeltaPct: avg7DeltaPct
      };
    });

    const maxPlotTx = Math.max.apply(null, rawPts.map(function (p) { return p.activeTx; }).concat([cfg.isOrganicScale ? 30 : 900]));
    const yMaxTx = niceCeilingDiv3(Math.max(maxPlotTx * 1.06, cfg.isOrganicScale ? 30 : 900));
    const yMaxGas = niceCeilingDiv3(Math.max(cumGas * 1.08, 3));

    const slotW = plotW / n;
    const barW = isMob
      ? (n <= 35 ? Math.max(4.5, Math.min(13, slotW * 0.68)) : n <= 100 ? Math.max(2.1, slotW * 0.74) : Math.max(1.0, slotW * 0.85))
      : (n <= 35 ? Math.max(9, Math.min(20, slotW * 0.66))
        : n <= 100 ? Math.max(4.5, Math.min(9.5, slotW * 0.72))
        : n <= 200 ? Math.max(2.4, slotW * 0.76)
        : Math.max(1.1, slotW * 0.86));

    const spotBandW = Math.min(plotW, isMob ? Math.max(barW + 4, slotW + 1) : Math.max(barW + 7, slotW + 2));
    const pillW = isMob ? 62 : 74;
    const pillH = isMob ? 17 : 22;
    const pillY = railY - pillH / 2;

    function xPos(i) { return n === 1 ? padL + plotW / 2 : padL + (i + 0.5) * slotW; }
    function yTx(v) { return padT + (1 - Math.max(0, v) / yMaxTx) * plotH; }
    function yGas(v) { return padT + (1 - Math.max(0, v) / yMaxGas) * plotH; }

    const minOrgH = cfg.isOrganicScale ? 1.0 : 1.8;

    const pts = rawPts.map(function (p, i) {
      const cx = xPos(i);
      const totH = p.activeTx > 0 ? Math.max(1.2, baseY - yTx(p.activeTx)) : 0;
      let hRwp = (cfg.enabled.rwp && p.rwp > 0) ? Math.max(minOrgH, (p.rwp / yMaxTx) * plotH) : 0;
      let hFw = (cfg.enabled.fw && p.fw > 0) ? Math.max(minOrgH, (p.fw / yMaxTx) * plotH) : 0;
      let hDefi = (cfg.enabled.defi && p.defi > 0) ? Math.max(minOrgH, (p.defi / yMaxTx) * plotH) : 0;
      let hHft = 0;

      if (totH <= 0) {
        hRwp = 0;
        hFw = 0;
        hDefi = 0;
        hHft = 0;
      } else if (cfg.enabled.hft && p.hft > 0) {
        const orgSum = hRwp + hFw + hDefi;
        if (orgSum > totH) {
          const sc = totH / orgSum;
          hRwp *= sc;
          hFw *= sc;
          hDefi *= sc;
        }
        hHft = Math.max(0, totH - (hRwp + hFw + hDefi));
      } else {
        const orgSum = hRwp + hFw + hDefi;
        if (orgSum > totH && orgSum > 0) {
          const excess = orgSum - totH;
          const heights = [
            { k: 'rwp', h: hRwp },
            { k: 'fw', h: hFw },
            { k: 'defi', h: hDefi }
          ].sort(function (a, b) { return b.h - a.h; });
          if (heights[0].h - excess >= minOrgH) {
            heights[0].h -= excess;
            heights.forEach(function (item) {
              if (item.k === 'rwp') hRwp = item.h;
              else if (item.k === 'fw') hFw = item.h;
              else hDefi = item.h;
            });
          } else {
            const sc = totH / orgSum;
            hRwp *= sc;
            hFw *= sc;
            hDefi *= sc;
          }
        }
      }

      let curY = baseY;
      const segs = {};
      if (hRwp > 0) {
        curY -= hRwp;
        segs.rwp = { y: Number(curY.toFixed(2)), h: Number(hRwp.toFixed(2)) };
      }
      if (hFw > 0) {
        curY -= hFw;
        segs.fw = { y: Number(curY.toFixed(2)), h: Number(hFw.toFixed(2)) };
      }
      if (hDefi > 0) {
        curY -= hDefi;
        segs.defi = { y: Number(curY.toFixed(2)), h: Number(hDefi.toFixed(2)) };
      }
      if (hHft > 0) {
        curY -= hHft;
        segs.hft = { y: Number(curY.toFixed(2)), h: Number(hHft.toFixed(2)) };
      }

      const barTopY = Number(Math.max(padT, curY).toFixed(2));
      const burnY = Number(yGas(p.cumGas).toFixed(2));
      const spotBandX = Number(Math.max(padL, Math.min(W - padR - spotBandW, cx - spotBandW / 2)).toFixed(2));
      const pillX = Number(Math.max(padL, Math.min(W - padR - pillW, cx - pillW / 2)).toFixed(2));
      const diamondY = Number(Math.max(railY + (isMob ? 11.5 : 14.5), barTopY - (isMob ? 5 : 6.5)).toFixed(2));

      p.cx = Number(cx.toFixed(2));
      p.slotW = Number(slotW.toFixed(3));
      p.barW = Number(barW.toFixed(2));
      p.barTopY = barTopY;
      p.burnY = burnY;
      p.spotBandX = spotBandX;
      p.pillX = pillX;
      p.diamondY = diamondY;
      p.segs = segs;
      return p;
    });

    const rawSel = o.selectedDayIdx != null ? Number(o.selectedDayIdx) : (n - 1);
    const selIdx = Number.isFinite(rawSel) ? Math.max(0, Math.min(n - 1, Math.round(rawSel))) : (n - 1);

    return {
      windowKey: hw.key,
      windowTag: hw.tag,
      windowShortTag: hw.shortTag,
      scope: cfg.scope,
      isOrganicScale: cfg.isOrganicScale,
      enabled: cfg.enabled,
      allEnabled: cfg.allEnabled,
      lang: lang,
      mobile: isMob,
      vp: vp,
      w: W,
      h: H,
      padL: padL,
      padR: padR,
      padT: padT,
      padB: padB,
      plotW: plotW,
      plotH: plotH,
      plotB: baseY,
      railY: railY,
      slotW: Number(slotW.toFixed(3)),
      barW: Number(barW.toFixed(2)),
      spotBandW: Number(spotBandW.toFixed(2)),
      pillW: pillW,
      pillH: pillH,
      pillY: Number(pillY.toFixed(1)),
      ySteps: steps,
      maxY: yMaxTx,
      maxBurn: yMaxGas,
      selectedDayIdx: selIdx,
      peakIdx: peakIdx,
      peakTx: peakTx,
      totalTx: sumActiveTx,
      totalFullPtb: sumFullPtb,
      totalBurn: cumGas,
      sums: { hft: sumHft, defi: sumDefi, rwp: sumRwp, fw: sumFw },
      pts: pts
    };
  }

  /* ------------------------------------------------------------------------
     12. Wave-7B / Wave-10 Interactive Overview Hero Chart
         'activity90d': Flagship Swiss Monolith Blue Stacked Bar + Optical
         Spotlight & Bridge Instrument (desktop 900x440, mobile <=400x236).
         Other 4 lenses: panoramic gallery SVG (1080x215 desktop, <=396 mobile).
         Supports BOTH (lens, snapshot, opts) and (containerEl, lens, snapshot, opts).
         5 live lenses:
           'activity90d' (default) | 'realworld' | 'monetary' | 'defi' | 'exchanges'
     ------------------------------------------------------------------------ */
  function renderHeroInteractiveChart(arg1, arg2, arg3, arg4) {
    let container = null;
    let rawLens = '';
    let snapshot = null;
    let opts = {};
    if (isDomContainer(arg1)) {
      container = arg1;
      rawLens = arg2;
      snapshot = arg3;
      opts = arg4 || {};
    } else {
      rawLens = arg1;
      snapshot = arg2;
      opts = arg3 || {};
    }

    const lang = (opts && opts.lang) || 'en';
    const isDe = lang === 'de';
    const snap = (snapshot && typeof snapshot === 'object') ? snapshot : {};
    const sh = snap.sentio_historical || {};
    const partialDay = (sh.partial_today_utc && sh.partial_today_utc.date_utc) || '';

    const LENS_ALIAS = {
      'activity90d': 'activity90d',
      'activity': 'activity90d',
      '90d': 'activity90d',
      'overview': 'activity90d',
      'realworld': 'realworld',
      'real-world': 'realworld',
      'rw': 'realworld',
      'monetary': 'monetary',
      'staking': 'monetary',
      'yield': 'monetary',
      'defi': 'defi',
      'tvl': 'defi',
      'lst': 'defi',
      'exchanges': 'exchanges',
      'cex': 'exchanges',
      'exchange': 'exchanges'
    };
    const norm = String(rawLens || 'activity90d').trim().toLowerCase();
    const lens = LENS_ALIAS[norm] || 'activity90d';

    const heroVp = getChartViewport(opts, {
      deskW: 1080, deskH: 215, deskPadL: 56, deskPadR: 64, deskPadT: 42, deskPadB: 28,
      mobH: 236, mobPadT: 36, mobHeader: true, dualY: true
    });
    const isMob = heroVp.mobile;
    const W = heroVp.w;
    const H = heroVp.h;
    const MON_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const MON_DE = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];

    function fmtDayShort(iso, showYear) {
      if (!iso || String(iso).length < 10) return String(iso || '');
      const s = String(iso).slice(0, 10);
      const m = parseInt(s.slice(5, 7), 10) - 1;
      const d = parseInt(s.slice(8, 10), 10);
      const mon = (isDe ? MON_DE : MON_EN)[m] || s.slice(5, 7);
      if (showYear) return mon + " '" + s.slice(2, 4);
      return isDe ? (d + '. ' + mon) : (mon + ' ' + String(d).padStart(2, '0'));
    }

    function resolveHeroWindow(defaultKey) {
      const rawW = (opts && opts.window != null) ? String(opts.window).trim().toLowerCase() : '';
      const rawD = (opts && opts.windowDays != null) ? opts.windowDays : null;
      let key = defaultKey;
      if (rawW === '14d' || rawW === '14') key = '14d';
      else if (rawW === '30d' || rawW === '30') key = '30d';
      else if (rawW === '90d' || rawW === '90') key = '90d';
      else if (rawW === '180d' || rawW === '180') key = '180d';
      else if (rawW === 'all' || rawW === 'max' || rawW === 'all-time') key = 'all';
      else if (rawD === 'all') key = 'all';
      else if (Number.isFinite(Number(rawD)) && Number(rawD) > 0) {
        const dn = Number(rawD);
        key = dn <= 16 ? '14d' : dn <= 45 ? '30d' : dn <= 120 ? '90d' : dn <= 240 ? '180d' : 'all';
      }
      const daysMap = { '14d': 14, '30d': 30, '90d': 90, '180d': 180, 'all': null };
      const enMap = { '14d': '14D', '30d': '30D', '90d': '90D', '180d': '180D', 'all': 'ALL-TIME' };
      const deMap = { '14d': '14T', '30d': '30T', '90d': '90T', '180d': '180T', 'all': 'GESAMT' };
      const shortEn = { '14d': '14D', '30d': '30D', '90d': '90D', '180d': '180D', 'all': 'ALL' };
      const shortDe = { '14d': '14T', '30d': '30T', '90d': '90T', '180d': '180T', 'all': 'GESAMT' };
      return {
        key: key,
        days: daysMap[key],
        tag: isDe ? deMap[key] : enMap[key],
        shortTag: isDe ? shortDe[key] : shortEn[key]
      };
    }

    function buildHitIndices(n, maxHits, peakIdx) {
      if (n <= maxHits) {
        const all = [];
        for (let i = 0; i < n; i++) all.push(i);
        return all;
      }
      const set = {};
      set[0] = true;
      set[n - 1] = true;
      if (peakIdx != null && peakIdx >= 0 && peakIdx < n) set[peakIdx] = true;
      const step = (n - 1) / (maxHits - 1);
      for (let k = 0; k < maxHits; k++) set[Math.round(k * step)] = true;
      return Object.keys(set).map(function (k) { return parseInt(k, 10); }).sort(function (a, b) { return a - b; });
    }

    function fmtUsdShort(v) {
      const n = Number(v || 0);
      const sign = n < 0 ? '-' : '';
      const abs = Math.abs(n);
      if (abs >= 1e9) return sign + '$' + (abs / 1e9).toFixed(2) + 'B';
      if (abs >= 1e6) return sign + '$' + (abs / 1e6).toFixed(2) + 'M';
      if (abs >= 1e3) return sign + '$' + (abs / 1e3).toFixed(1) + 'K';
      return sign + '$' + Math.round(abs).toLocaleString('en-US');
    }

    function fmtIotaShort(v) {
      return fmtIotaCompact(v);
    }

    function fmtSignedIotaShort(v) {
      return fmtIotaCompact(v, { signed: true });
    }

    function pickSpacedTicks(n, xFn, minPx) {
      if (n <= 0) return [];
      if (n === 1) return [0];
      const gap = minPx || 90;
      const maxSlots = Math.max(2, Math.floor((xFn(n - 1) - xFn(0)) / gap) + 1);
      const raw = pickLabelIndices(n, Math.min(n, maxSlots));
      const kept = [];
      const last = n - 1;
      raw.forEach(function (idx) {
        const cx = xFn(idx);
        if (idx === last) {
          while (kept.length > 0 && (cx - xFn(kept[kept.length - 1])) < gap && kept[kept.length - 1] !== 0) {
            kept.pop();
          }
          if (kept.length === 0 || (cx - xFn(kept[kept.length - 1])) >= Math.min(64, gap)) {
            kept.push(idx);
          }
          return;
        }
        if (kept.length === 0 || (cx - xFn(kept[kept.length - 1])) >= gap) {
          kept.push(idx);
        }
      });
      return kept;
    }

    function wrapHeroSvg(innerHtml, ariaLabel, customH) {
      const svgH = customH != null ? customH : H;
      const svg =
        '<svg class="chart-svg hero-interactive-svg hero-lens-' + escAttr(lens) + '" viewBox="0 0 ' + W + ' ' + svgH + '" role="img" aria-label="' + escAttr(ariaLabel) + '">' +
          innerHtml +
        '</svg>';
      if (container) container.innerHTML = svg;
      return svg;
    }

    function renderHeroEmpty(title) {
      const msg = isDe
        ? 'Keine verifizierten Mainnet-Daten für diese Hero-Ansicht verfügbar.'
        : 'No verified Mainnet data available for this hero lens.';
      const xL = isMob ? 8 : 16;
      const maxCh = isMob ? Math.max(24, Math.floor((W - 24) / 7)) : 110;
      return wrapHeroSvg(
        '<text x="' + xL + '" y="16" font-family="IBM Plex Mono, monospace" font-size="' + (isMob ? '11.5' : '11') + '" font-weight="600" fill="#111827">' + escText(isMob ? truncText(title, maxCh) : title) + '</text>' +
        '<line x1="' + xL + '" y1="32" x2="' + (W - xL) + '" y2="32" stroke="#ECECEC" stroke-width="1"/>' +
        '<line x1="' + xL + '" y1="' + (H - 27) + '" x2="' + (W - xL) + '" y2="' + (H - 27) + '" stroke="#ECECEC" stroke-width="1"/>' +
        '<text x="' + (W / 2).toFixed(1) + '" y="' + (H / 2 + 4).toFixed(1) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="' + (isMob ? '11.5' : '11') + '" fill="#737373">' + escText(isMob ? truncText(msg, maxCh) : msg) + '</text>',
        title
      );
    }

    /* ======================================================================
       LENS 1: 'activity90d' (DEFAULT — Wave-10 Flagship Swiss Monolith Blue)
       4-Layer Stacked Paid Activity + Cumulative Gas Burn + Optical Bridge
       Supports opts.window ('30d'|'90d'|'180d'|'all'), opts.scope ('all'|'organic'),
       opts.enabled ({hft,defi,rwp,fw}), opts.selectedDayIdx (0..n-1)
       ====================================================================== */
    if (lens === 'activity90d') {
      const series = getHeroActivitySeries(snap, Object.assign({}, opts, { lang: lang }));
      const aW = series.w;
      const aH = series.h;
      const aMob = series.mobile;
      const padL = series.padL;
      const padR = series.padR;
      const padT = series.padT;
      const plotW = series.plotW;
      const plotH = series.plotH;
      const baseY = series.plotB;
      const railY = series.railY;
      const pts = series.pts;
      const n = pts.length;

      const titlePrefix = series.windowKey === 'all'
        ? (isDe ? ('GESAMT (' + n + 'T)') : ('ALL-TIME (' + n + 'D)'))
        : series.windowTag;
      const title = series.isOrganicScale
        ? (isDe
            ? (titlePrefix + ' · ORGANISCHE BEZAHL-TX (OHNE HFT)')
            : (titlePrefix + ' · ORGANIC PAID TX (EXCL. HFT)'))
        : (isDe
            ? (titlePrefix + ' · BEZAHL-TX & GAS-BURN')
            : (titlePrefix + ' · PAID TX & GAS BURN'));

      if (!n) {
        const emptyMsg = isDe
          ? 'Keine verifizierten Mainnet-Daten für diese Hero-Ansicht verfügbar.'
          : 'No verified Mainnet data available for this hero lens.';
        const exL = aMob ? 8 : 16;
        const emptySvg =
          '<svg class="chart-svg hero-interactive-svg hero-lens-activity90d" viewBox="0 0 ' + aW + ' ' + aH + '" role="img" aria-label="' + escAttr(title) + '">' +
            '<text x="' + exL + '" y="18" font-family="IBM Plex Mono, monospace" font-size="' + (aMob ? '11.5' : '15') + '" font-weight="600" fill="#111827">' + escText(title) + '</text>' +
            '<line x1="' + exL + '" y1="36" x2="' + (aW - exL) + '" y2="36" stroke="#EAEAEA" stroke-width="1"/>' +
            '<text x="' + (aW / 2).toFixed(1) + '" y="' + (aH / 2 + 4).toFixed(1) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="' + (aMob ? '11.5' : '14') + '" fill="#737373">' + escText(emptyMsg) + '</text>' +
          '</svg>';
        if (container) container.innerHTML = emptySvg;
        return emptySvg;
      }

      const selIdx = series.selectedDayIdx;
      const selPt = pts[selIdx];
      const steps = series.ySteps;
      const yMaxTx = series.maxY;
      const yMaxGas = series.maxBurn;
      const slotW = series.slotW;
      const barW = series.barW;

      function xPosA(i) { return pts[i].cx; }
      function yTxA(v) { return padT + (1 - Math.max(0, v) / yMaxTx) * plotH; }

      let svg = '';

      // 1. Top Header (emitted first so ALL-mode day count & {burn} IOTA badge always lead svg.textContent)
      const burnBadge = series.isOrganicScale
        ? (fmtIotaShort(series.totalBurn) + (isDe ? (' ORG. BURN (' + series.windowShortTag + ')') : (' ORGANIC BURN (' + series.windowShortTag + ')')))
        : (fmtIotaShort(series.totalBurn) + (isDe ? (' VERBRANNT (' + series.windowShortTag + ')') : (' BURNED (' + series.windowShortTag + ')')));

      svg += '<g class="hero-svg-header">';
      if (aMob) {
        const mobLeft = series.windowKey === 'all'
          ? (isDe ? ('GESAMT (' + n + 'T)') : ('ALL (' + n + 'D)'))
          : ((series.isOrganicScale ? (isDe ? 'ORGANISCH · ' : 'ORGANIC · ') : (isDe ? 'BEZAHL-TX · ' : 'PAID TX · ')) + series.windowShortTag);
        svg += svgMobHeader(
          series.vp,
          mobLeft,
          fmtIotaShort(series.totalBurn) + ' BURN',
          { y: 13, fs: 11.5, leftFill: '#111827', rightFill: HERO_BLUE_PALETTE.cobalt }
        );
      } else {
        svg += '<text x="' + padL + '" y="15" font-family="IBM Plex Mono, monospace" font-size="15" font-weight="600" fill="#111827">' + escText(title) + '</text>';
        svg += '<text x="' + (aW - padR) + '" y="15" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="15" font-weight="600" fill="' + HERO_BLUE_PALETTE.cobalt + '">' + escText(burnBadge) + '</text>';
      }
      svg += '</g>';

      // 2. Spotlight Background Band (strictly behind bars & gridlines; single <rect> moves in O(1))
      svg +=
        '<g id="hero-spot-band-layer" class="hero-spot-band-layer" pointer-events="none">' +
          '<rect id="hero-spot-band" x="' + selPt.spotBandX.toFixed(2) + '" y="' + padT + '" width="' + series.spotBandW.toFixed(2) + '" height="' + plotH + '" fill="' + HERO_BLUE_PALETTE.spotBand + '" fill-opacity="0.92" stroke="' + HERO_BLUE_PALETTE.spotRail + '" stroke-width="0.9"/>' +
        '</g>';

      // 3. Horizontal Gridlines & Desktop Dual Y-Axes (mobile inset Y-labels deferred above bars)
      let insetYSvg = '';
      svg += '<g class="hero-grid-layer">';
      for (let t = 0; t <= steps; t++) {
        const vt = (yMaxTx / steps) * t;
        const vg = (yMaxGas / steps) * t;
        const y = yTxA(vt);
        const stroke = t === 0 ? '#18181B' : (aMob ? '#E2E2E2' : '#EAEAEA');
        const sw = t === 0 ? '1.2' : '1';
        svg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (aW - padR) + '" y2="' + y.toFixed(1) + '" stroke="' + stroke + '" stroke-width="' + sw + '"/>';
        if (series.vp.insetY) {
          insetYSvg += svgInsetYLabel(padL + 2, y, fmtHeroAxisNum(vt), { anchor: 'start', fill: t === 0 ? '#111827' : '#52525B', fs: 11.5 });
          insetYSvg += svgInsetYLabel(aW - padR - 2, y, fmtHeroAxisNum(vg), { anchor: 'end', fill: t === 0 ? '#111827' : HERO_BLUE_PALETTE.cobalt, fs: 11.5 });
        } else {
          svg += '<text x="' + (padL - 8) + '" y="' + (y + 5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="14.5" fill="' + (t === 0 ? '#111827' : '#52525B') + '">' + escText(fmtHeroAxisNum(vt)) + '</text>';
          svg += '<text x="' + (aW - padR + 8) + '" y="' + (y + 5).toFixed(1) + '" text-anchor="start" font-family="IBM Plex Mono, monospace" font-size="14.5" fill="' + (t === 0 ? '#111827' : HERO_BLUE_PALETTE.cobalt) + '">' + escText(fmtHeroAxisNum(vg)) + '</text>';
        }
      }
      if (!aMob) {
        svg += '<text x="' + (aW - padR + 8) + '" y="' + (padT + 22) + '" text-anchor="start" font-family="IBM Plex Mono, monospace" font-size="14" font-weight="600" fill="' + HERO_BLUE_PALETTE.cobalt + '" fill-opacity="0.82">IOTA</text>';
      }
      svg += '</g>';

      // 4. Exact 4-Layer Static <g> Bar Grouping (Bottom -> Top: rwp -> fw -> defi -> hft)
      const useBarSep = !aMob && barW >= 3.5;
      const sepAttr = useBarSep ? ' stroke="#FFFFFF" stroke-width="0.5"' : '';
      const layerHtml = { rwp: '', fw: '', defi: '', hft: '' };
      const stackKeys = HERO_BLUE_PALETTE.stackOrder;

      pts.forEach(function (p, i) {
        const bx = (p.cx - barW / 2).toFixed(2);
        const bwStr = barW.toFixed(2);
        const isSel = i === selIdx;
        stackKeys.forEach(function (key) {
          const seg = p.segs[key];
          if (!seg || seg.h <= 0) return;
          const pal = HERO_BLUE_PALETTE.sources[key];
          const cls = 'hero-bar-seg hero-bar-' + key + (isSel ? ' is-selected-bar' : '');
          layerHtml[key] +=
            '<rect class="' + cls + '" data-day-idx="' + i + '" data-source-key="' + key + '" x="' + bx + '" y="' + seg.y.toFixed(2) + '" width="' + bwStr + '" height="' + seg.h.toFixed(2) + '" fill="' + pal.fill + '" opacity="0.88"' + sepAttr + '/>';
        });
      });

      stackKeys.forEach(function (key) {
        svg += '<g class="hero-layer hero-layer-' + key + '" data-source-key="' + key + '">' + layerHtml[key] + '</g>';
      });

      // 5. Cumulative Gas Burn Curve (#07142E 2.4px over 4.4px #FFFFFF halo) + Active Node (#hero-burn-dot)
      const gasStr = pts.map(function (p) { return p.cx.toFixed(1) + ',' + p.burnY.toFixed(1); }).join(' ');
      svg += '<g id="hero-burn-layer" class="hero-burn-layer" pointer-events="none">';
      if (n >= 2) {
        svg += '<polyline id="hero-burn-halo" class="hero-burn-curve" fill="none" stroke="#FFFFFF" stroke-width="4.4" stroke-linejoin="round" stroke-linecap="round" points="' + gasStr + '"/>';
        svg += '<polyline id="hero-burn-path" class="hero-burn-curve" fill="none" stroke="' + HERO_BLUE_PALETTE.burn + '" stroke-width="' + swBoost(2.4, series.vp) + '" stroke-linejoin="round" stroke-linecap="round" points="' + gasStr + '"/>';
      }
      svg += '<rect id="hero-burn-dot" x="' + (selPt.cx - 3.5).toFixed(1) + '" y="' + (selPt.burnY - 3.5).toFixed(1) + '" width="7" height="7" fill="' + HERO_BLUE_PALETTE.cobalt + '" stroke="#FFFFFF" stroke-width="1.5"/>';
      svg += '</g>';

      // 5B. Mobile Inset Y-Labels painted ABOVE bars & burn curve with crisp white stroke halo
      if (insetYSvg) {
        svg += '<g class="hero-inset-y-layer" pointer-events="none">' + insetYSvg + '</g>';
      }

      // 6. Subtle Curved Swiss Editorial Ink Annotation (Desktop >= 900px, collision-guarded)
      if (!aMob && n >= 5 && series.peakTx > 0) {
        const pk = pts[series.peakIdx];
        const onRightHalf = pk.cx > (padL + plotW * 0.55);
        const pkLabel = series.isOrganicScale
          ? ((isDe ? 'Organik-Spitze: ' : 'Organic peak: ') + fmtHeroAxisNum(pk.activeTx) + ' (' + pk.labelShort + ')')
          : ((isDe ? 'Spitze: ' : 'Peak: ') + fmtHeroAxisNum(pk.activeTx) + ' (' + pk.labelShort + ')');
        const tipX = onRightHalf
          ? Math.max(padL + 12, pk.cx - barW / 2 - 5)
          : Math.min(aW - padR - 12, pk.cx + barW / 2 + 5);
        const tipY = Math.max(padT + 14, Math.min(baseY - 26, pk.barTopY + 12));
        const lblX = onRightHalf
          ? Math.max(padL + 190, tipX - 66)
          : Math.min(aW - padR - 190, tipX + 62);
        const lblY = Math.max(padT + 26, Math.min(padT + 84, tipY + 4));
        const ctrlX = (lblX + tipX) / 2;
        const ctrlY = Math.max(padT + 8, Math.min(lblY, tipY) - 16);
        const startX = onRightHalf ? (lblX + 6) : (lblX - 6);
        const startY = lblY - 4;
        const anchor = onRightHalf ? 'end' : 'start';
        svg +=
          '<g id="hero-ink-callout" class="hero-ink-callout" data-peak-idx="' + series.peakIdx + '" data-peak-cx="' + pk.cx.toFixed(1) + '" pointer-events="none">' +
            '<path d="M ' + startX.toFixed(1) + ' ' + startY.toFixed(1) + ' Q ' + ctrlX.toFixed(1) + ' ' + ctrlY.toFixed(1) + ' ' + tipX.toFixed(1) + ' ' + tipY.toFixed(1) + '" fill="none" stroke="#525252" stroke-width="1.15" stroke-linecap="round"/>' +
            '<circle cx="' + tipX.toFixed(1) + '" cy="' + tipY.toFixed(1) + '" r="2.2" fill="#FFFFFF" stroke="#525252" stroke-width="1.15"/>' +
            '<text x="' + lblX.toFixed(1) + '" y="' + lblY.toFixed(1) + '" text-anchor="' + anchor + '" font-family="IBM Plex Sans, sans-serif" font-size="14" font-weight="500" fill="#525252" paint-order="stroke" stroke="#FFFFFF" stroke-width="3.5" stroke-linejoin="round">' + escText(pkLabel) + '</text>' +
          '</g>';
      }

      // 7. Dedicated Foreground #hero-active-spotlight Layer (STRICTLY SEPARATE from .chart-hit.is-active!)
      const pillW = series.pillW;
      const pillH = series.pillH;
      const pillY = series.pillY;
      const pillBottomY = pillY + pillH;
      const stemY1 = Math.min(baseY, Math.max(pillBottomY, selPt.diamondY));
      const dR = aMob ? 3.8 : 4.5;
      const dPts = [
        selPt.cx.toFixed(1) + ',' + (selPt.diamondY - dR).toFixed(1),
        (selPt.cx + dR).toFixed(1) + ',' + selPt.diamondY.toFixed(1),
        selPt.cx.toFixed(1) + ',' + (selPt.diamondY + dR).toFixed(1),
        (selPt.cx - dR).toFixed(1) + ',' + selPt.diamondY.toFixed(1)
      ].join(' ');
      const pillRightX = selPt.pillX + pillW;

      svg += '<g id="hero-active-spotlight" class="hero-active-spotlight" pointer-events="none">';
      svg += '<line id="hero-spot-cap" x1="' + (selPt.cx - barW / 2).toFixed(1) + '" y1="' + selPt.barTopY.toFixed(1) + '" x2="' + (selPt.cx + barW / 2).toFixed(1) + '" y2="' + selPt.barTopY.toFixed(1) + '" stroke="' + HERO_BLUE_PALETTE.burn + '" stroke-width="1.5"/>';
      svg += '<line id="hero-spot-stem" x1="' + selPt.cx.toFixed(1) + '" y1="' + stemY1.toFixed(1) + '" x2="' + selPt.cx.toFixed(1) + '" y2="' + pillBottomY.toFixed(1) + '" stroke="' + HERO_BLUE_PALETTE.cobalt + '" stroke-width="1.25" stroke-dasharray="3 2.5"/>';
      svg += '<polygon id="hero-spot-diamond" points="' + dPts + '" fill="' + HERO_BLUE_PALETTE.cobalt + '" stroke="#FFFFFF" stroke-width="1.2"/>';
      if (!aMob) {
        svg += '<line id="hero-bridge-line" x1="' + pillRightX.toFixed(1) + '" y1="' + railY + '" x2="' + (aW - 6).toFixed(1) + '" y2="' + railY + '" stroke="' + HERO_BLUE_PALETTE.cobalt + '" stroke-width="1.6"/>';
        svg += '<polygon id="hero-bridge-arrow" points="' + (aW - 7) + ',' + (railY - 4) + ' ' + aW + ',' + railY + ' ' + (aW - 7) + ',' + (railY + 4) + '" fill="' + HERO_BLUE_PALETTE.cobalt + '"/>';
      }
      svg +=
        '<g id="hero-spot-pill" transform="translate(' + selPt.pillX.toFixed(1) + ', ' + pillY.toFixed(1) + ')">' +
          '<rect id="hero-spot-pill-rect" x="0" y="0" width="' + pillW + '" height="' + pillH + '" fill="' + HERO_BLUE_PALETTE.cobalt + '"/>' +
          '<text id="hero-spot-pill-text" x="' + (pillW / 2).toFixed(1) + '" y="' + (aMob ? '12.5' : '15.5') + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="' + (aMob ? '11.5' : '14') + '" font-weight="600" fill="#FFFFFF">' + escText(selPt.labelShort) + '</text>' +
        '</g>';
      svg += '</g>';

      // 8. X-Axis Ticks (0 overlaps across 30D/90D/180D/ALL in EN & DE)
      const showYr = n > 190;
      const actTicks = aMob ? pickMobileXTicks(n, xPosA, series.vp, 78) : pickSpacedTicks(n, xPosA, 118);
      svg += '<g class="hero-xaxis-layer">';
      actTicks.forEach(function (i) {
        const cx = xPosA(i);
        svg += '<line x1="' + cx.toFixed(1) + '" y1="' + baseY + '" x2="' + cx.toFixed(1) + '" y2="' + (baseY + 4.5) + '" stroke="#18181B" stroke-width="1"/>';
        if (aMob) {
          svg += svgEdgeSafeXTick(cx, aH - 8, fmtHeroDayShort(pts[i].d, showYr, isDe), series.vp, { fill: '#52525B', fs: 11.5 });
        } else {
          svg += '<text x="' + cx.toFixed(1) + '" y="' + (aH - 9) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="14.5" fill="#52525B">' + escText(fmtHeroDayShort(pts[i].d, showYr, isDe)) + '</text>';
        }
      });
      svg += '</g>';

      // 9. Exact n .chart-hit.tip-trigger Hit Zones (90 in 90d!) with weekday + IOTA burn
      const cumBurnRowLbl = series.isOrganicScale
        ? (isDe ? (series.windowShortTag + ' Org. Gas-Burn (Kum.)') : (series.windowShortTag + ' Organic Burn (Cum.)'))
        : (isDe ? (series.windowShortTag + ' Kumulierter Burn') : (series.windowShortTag + ' Cumulative Burn'));
      const totalRowLbl = series.isOrganicScale
        ? (isDe ? 'Organische Bezahl-TX (Tag)' : 'Organic Paid TX (Day)')
        : (isDe ? 'Bezahlte Transaktionen (Tag)' : 'Paid Transactions (Day)');
      const dayBurnLbl = series.isOrganicScale
        ? (isDe ? 'Organischer Tages-Burn' : 'Organic Day Burn')
        : (isDe ? 'Tages-Gas-Burn' : 'Day Gas Burn');

      svg += '<g class="hero-hits-layer">';
      pts.forEach(function (p, i) {
        const rx = padL + i * slotW;
        const rw = Math.max(1.2, slotW);
        const tipRows = [
          [totalRowLbl, fmtInt(p.activeTx) + ' TX', HERO_BLUE_PALETTE.burn]
        ];
        if (series.enabled.hft) {
          tipRows.push(['HFT & Oracles', fmtInt(p.hft) + ' TX', HERO_BLUE_PALETTE.hftInk]);
        }
        if (series.enabled.defi) {
          tipRows.push([isDe ? 'DeFi, Bridge & Nativ' : 'DeFi, Bridge & Native', fmtInt(p.defi) + ' TX', HERO_BLUE_PALETTE.defiInk]);
        }
        if (series.enabled.rwp) {
          tipRows.push([isDe ? 'Real-World-Projekte' : 'Real-World Projects', fmtInt(p.rwp) + ' TX', HERO_BLUE_PALETTE.rwpInk]);
        }
        if (series.enabled.fw && (p.fw > 0 || series.sums.fw > 0)) {
          tipRows.push(['IOTA Frameworks', fmtInt(p.fw) + ' TX', HERO_BLUE_PALETTE.fwInk]);
        }
        tipRows.push(['---', '', '']);
        tipRows.push([dayBurnLbl, fmtIotaExact(p.gas, 2), HERO_BLUE_PALETTE.burn]);
        tipRows.push([cumBurnRowLbl, fmtIotaExact(p.cumGas, 1), HERO_BLUE_PALETTE.cobalt]);

        svg +=
          '<g class="chart-hit tip-trigger" data-day-idx="' + i + '" data-cx="' + p.cx.toFixed(1) + '" data-tip-title="' + escAttr(p.labelFull) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '">' +
            '<rect x="' + rx.toFixed(2) + '" y="' + padT + '" width="' + rw.toFixed(2) + '" height="' + plotH + '" fill="transparent"/>' +
            '<line class="chart-cursor-line" x1="' + p.cx.toFixed(1) + '" y1="' + padT + '" x2="' + p.cx.toFixed(1) + '" y2="' + baseY + '" stroke="' + HERO_BLUE_PALETTE.cobalt + '" stroke-width="1" stroke-dasharray="2 2"/>' +
            '<rect class="chart-cursor-line" x="' + (p.cx - 3.2).toFixed(1) + '" y="' + (p.burnY - 3.2).toFixed(1) + '" width="6.4" height="6.4" fill="' + HERO_BLUE_PALETTE.cobalt + '" stroke="#FFFFFF" stroke-width="1.2"/>' +
          '</g>';
      });
      svg += '</g>';

      const focusAttr = (opts && opts.focusSource) ? (' data-focus-source="' + escAttr(opts.focusSource) + '"') : '';
      const outSvg =
        '<svg class="chart-svg hero-interactive-svg hero-lens-activity90d"' +
          ' viewBox="0 0 ' + aW + ' ' + aH + '"' +
          ' role="img" aria-label="' + escAttr(title) + '"' +
          focusAttr +
          ' data-window="' + escAttr(series.windowKey) + '"' +
          ' data-scope="' + escAttr(series.scope) + '"' +
          ' data-selected-day="' + selIdx + '"' +
          ' data-rail-y="' + railY + '"' +
          ' data-pad-l="' + padL + '"' +
          ' data-pad-r="' + padR + '"' +
          ' data-pad-t="' + padT + '"' +
          ' data-plot-b="' + baseY + '"' +
          ' data-w="' + aW + '"' +
          ' data-h="' + aH + '"' +
          ' data-slot-w="' + series.slotW + '"' +
          ' data-bar-w="' + series.barW + '"' +
          ' data-max-y="' + yMaxTx + '"' +
          ' data-max-burn="' + yMaxGas + '">' +
          svg +
        '</svg>';
      if (container) container.innerHTML = outSvg;
      return outSvg;
    }

    /* ======================================================================
       LENS 2: 'realworld' — Organic RW Projects + Shared Frameworks + 7D MA
       Supports opts.window: '30d' (default) | '90d' | '180d' | 'all'
       ====================================================================== */
    if (lens === 'realworld') {
      const hw = resolveHeroWindow('30d');
      const allDays = (Array.isArray(sh.daily_activity_all) ? sh.daily_activity_all : []).filter(function (r) {
        return r && r.d && (!partialDay || r.d !== partialDay);
      });
      const rows = (hw.days && allDays.length > hw.days) ? allDays.slice(-hw.days) : allDays;
      const rwWinTag = hw.key === 'all' ? (isDe ? ('GESAMT (' + rows.length + 'T)') : ('ALL-TIME (' + rows.length + 'D)')) : hw.tag;
      const title = isDe
        ? ('REALWIRTSCHAFT & FRAMEWORKS · ' + rwWinTag + ' ORGANISCHE TX/TAG')
        : ('REAL WORLD & FRAMEWORKS · ' + rwWinTag + ' ORGANIC TX/DAY');
      if (!rows.length) return renderHeroEmpty(title);

      const startIdxAll = Math.max(0, allDays.length - rows.length);
      let peakIdx = 0;
      let peakTot = -1;
      const pts = rows.map(function (r, i) {
        const rwp = Math.max(0, Number(r.rwp || 0));
        const fw = Math.max(0, Number(r.fw || 0));
        const tot = rwp + fw;
        const gas = Math.max(0, Number(r.rwp_g || 0) + Number(r.fw_g || 0));
        const gi = startIdxAll + i;
        let s7 = 0;
        let c7 = 0;
        for (let k = Math.max(0, gi - 6); k <= gi; k++) {
          s7 += Math.max(0, Number(allDays[k].rwp || 0)) + Math.max(0, Number(allDays[k].fw || 0));
          c7++;
        }
        if (tot > peakTot) { peakTot = tot; peakIdx = i; }
        return { d: r.d, rwp: rwp, fw: fw, tot: tot, gas: gas, ma7: c7 ? s7 / c7 : tot };
      });

      const padL = isMob ? 8 : 56;
      const padR = isMob ? 8 : 24;
      const padT = isMob ? 36 : 42;
      const padB = isMob ? 26 : 28;
      const plotW = W - padL - padR;
      const plotH = H - padT - padB;
      const baseY = padT + plotH;
      const n = pts.length;
      const maxVal = Math.max.apply(null, pts.map(function (p) { return Math.max(p.tot, p.ma7); }).concat([10]));
      const steps = heroVp.ySteps;
      const yMax = niceCeilingSteps(maxVal * 1.15, steps);
      const slotW = plotW / n;
      const barW = isMob
        ? (n <= 35 ? Math.max(4.5, Math.min(14, slotW * 0.66)) : n <= 100 ? Math.max(2, slotW * 0.74) : Math.max(1.1, slotW * 0.85))
        : (n <= 35 ? Math.max(8, Math.min(22, slotW * 0.62))
          : n <= 100 ? Math.max(4, slotW * 0.70)
          : n <= 200 ? Math.max(2.4, slotW * 0.76)
          : Math.max(1.2, slotW * 0.85));
      function xPos(i) { return n === 1 ? padL + plotW / 2 : padL + (i + 0.5) * slotW; }
      function yPos(v) { return padT + (1 - Math.max(0, v) / yMax) * plotH; }

      const last = pts[n - 1];
      let svg = '';
      for (let t = 0; t <= steps; t++) {
        const v = (yMax / steps) * t;
        const y = yPos(v);
        svg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1) + '" stroke="' + (t === 0 ? '#18181B' : (isMob ? '#E2E2E2' : '#ECECEC')) + '" stroke-width="1"/>';
        if (heroVp.insetY) {
          svg += svgInsetYLabel(padL + 2, y, fmtCompactAxis(v), { anchor: 'start', fill: t === 0 ? '#111827' : '#52525B', fs: heroVp.fsAxis });
        } else {
          svg += '<text x="' + (padL - 8) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="' + (t === 0 ? '#111827' : '#737373') + '">' + fmtCompactAxis(v) + '</text>';
        }
      }
      if (isMob) {
        svg += svgMobHeader(
          heroVp,
          (isDe ? 'REALWELT · ' : 'REAL WORLD · ') + hw.shortTag,
          fmtCompactAxis(last.tot) + ' · Ø' + fmtCompactAxis(last.ma7),
          { leftFill: '#111827', rightFill: '#15803D' }
        );
      } else {
        svg += '<text x="' + padL + '" y="15" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="600" fill="#111827">' + escText(title) + '</text>';
        svg += '<text x="' + (W - padR) + '" y="15" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="600" fill="#15803D">' + escText(fmtDayShort(last.d).toUpperCase() + ': ' + fmtInt(last.tot) + ' TX · ' + (isDe ? '7T-Ø ' : '7D MA ') + fmtCompactAxis(last.ma7)) + '</text>';
        svg += '<text x="' + padL + '" y="32" font-family="IBM Plex Mono, monospace" font-size="10.5">' +
          '<tspan fill="#15803D" font-weight="600">' + escText(isDe ? '■ Realwirtschafts-Projekte' : '■ Real-World Projects') + '</tspan>   ' +
          '<tspan fill="#1E40AF" font-weight="600">■ Shared Frameworks</tspan>   ' +
          '<tspan fill="#000000" font-weight="600">' + escText(isDe ? '━ 7-Tage-Durchschnitt' : '━ 7D Moving Average') + '</tspan>' +
        '</text>';
      }

      pts.forEach(function (p, i) {
        const cx = xPos(i);
        const bx = cx - barW / 2;
        if (p.rwp > 0) {
          const h1 = Math.max(n > 200 ? 1.2 : 2, baseY - yPos(p.rwp));
          svg += '<rect x="' + bx.toFixed(1) + '" y="' + (baseY - h1).toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + h1.toFixed(1) + '" fill="#15803D" fill-opacity="0.86"/>';
        }
        if (p.fw > 0) {
          const yBot = yPos(p.rwp);
          const h2 = Math.max(1.2, yBot - yPos(p.tot));
          svg += '<rect x="' + bx.toFixed(1) + '" y="' + (yBot - h2).toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + h2.toFixed(1) + '" fill="#1E40AF" fill-opacity="0.84"/>';
        }
      });

      const maStr = pts.map(function (p, i) { return xPos(i).toFixed(1) + ',' + yPos(p.ma7).toFixed(1); }).join(' ');
      if (n >= 2) {
        svg += '<polyline fill="none" stroke="#FFFFFF" stroke-width="3.6" points="' + maStr + '"/>';
        svg += '<polyline fill="none" stroke="#000000" stroke-width="' + swBoost(1.9, heroVp) + '" points="' + maStr + '"/>';
      }
      svg += '<rect x="' + (xPos(n - 1) - 3.2).toFixed(1) + '" y="' + (yPos(last.ma7) - 3.2).toFixed(1) + '" width="6.4" height="6.4" fill="#000000" stroke="#FFFFFF" stroke-width="1"/>';

      const showYrRw = n > 190;
      const rwTicks = isMob ? pickMobileXTicks(n, xPos, heroVp, 76) : pickSpacedTicks(n, xPos, 110);
      rwTicks.forEach(function (i) {
        const cx = xPos(i);
        svg += '<line x1="' + cx.toFixed(1) + '" y1="' + baseY + '" x2="' + cx.toFixed(1) + '" y2="' + (baseY + 4) + '" stroke="#18181B" stroke-width="1"/>';
        if (isMob) {
          svg += svgEdgeSafeXTick(cx, H - 8, fmtDayShort(pts[i].d, showYrRw), heroVp, { fill: '#52525B' });
        } else {
          svg += '<text x="' + cx.toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#525252">' + escText(fmtDayShort(pts[i].d, showYrRw)) + '</text>';
        }
      });

      const hitIdxsRw = buildHitIndices(n, 96, peakIdx);
      hitIdxsRw.forEach(function (i, pos) {
        const p = pts[i];
        const cx = xPos(i);
        const rx = pos === 0 ? padL : (xPos(hitIdxsRw[pos - 1]) + cx) / 2;
        const rxEnd = pos === hitIdxsRw.length - 1 ? (W - padR) : (cx + xPos(hitIdxsRw[pos + 1])) / 2;
        const rw = Math.max(2, rxEnd - rx);
        const tipRows = [
          [isDe ? 'Realwirtschaft Gesamt' : 'Total Real-World TX', fmtInt(p.tot) + ' TX', '#000000'],
          [isDe ? 'Realwirtschafts-Projekte' : 'Real-World Projects', fmtInt(p.rwp) + ' TX', '#15803D'],
          ['Shared Frameworks', fmtInt(p.fw) + ' TX', '#1E40AF'],
          [isDe ? '7T-Durchschnitt' : '7D Moving Avg', fmtInt(p.ma7) + ' TX/d', '#000000'],
          [isDe ? 'Gas Verbrannt' : 'Gas Burned', fmtIotaExact(p.gas, 2), '#B45309']
        ];
        svg +=
          '<g class="chart-hit tip-trigger" data-cx="' + cx.toFixed(1) + '" data-tip-title="' + escAttr(formatDateWithWeekday(p.d, lang)) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '">' +
            '<rect x="' + rx.toFixed(1) + '" y="' + padT + '" width="' + rw.toFixed(1) + '" height="' + plotH + '" fill="transparent"/>' +
            '<line class="chart-cursor-line" x1="' + cx.toFixed(1) + '" y1="' + padT + '" x2="' + cx.toFixed(1) + '" y2="' + baseY + '" stroke="#000000" stroke-width="1" stroke-dasharray="2 2"/>' +
            '<rect class="chart-cursor-line" x="' + (cx - 3.2).toFixed(1) + '" y="' + (yPos(p.tot) - 3.2).toFixed(1) + '" width="6.4" height="6.4" fill="#15803D" stroke="#FFFFFF" stroke-width="1"/>' +
          '</g>';
      });
      return wrapHeroSvg(svg, title);
    }

    /* ======================================================================
       LENS 3: 'monetary' — Left 38% Fisher Real Yield | Right 62% Epoch Burn
       Supports opts.window: '30d' (default) | '90d' | '180d' | 'all'
       ====================================================================== */
    if (lens === 'monetary') {
      const hw = resolveHeroWindow('30d');
      const titleL = isDe ? 'FISHER-REALRENDITE (STAKING)' : 'FISHER REAL STAKING YIELD';
      const nm = snap.network_and_monetary || {};
      const defl = nm.deflation_reality_check || {};
      const epAll = (Array.isArray(nm.epoch_history_all) && nm.epoch_history_all.length)
        ? nm.epoch_history_all
        : (Array.isArray(nm.recent_epochs) ? nm.recent_epochs : []);
      const epRaw = (hw.days && epAll.length > hw.days) ? epAll.slice(-hw.days) : epAll;
      const epTag = hw.key === 'all' ? (isDe ? ('ALLE ' + epRaw.length + ' EPOCHEN') : ('ALL ' + epRaw.length + ' EPOCHS')) : (epRaw.length + (isDe ? '-EPOCHEN' : '-EPOCH'));
      const epShort = hw.key === 'all' ? (isDe ? 'GESAMT' : 'ALL-EP') : (epRaw.length + '-EP');
      const titleR = isDe ? (epTag + ' GAS-BURN & KUMULIERT (IOTA)') : (epTag + ' GAS BURN & CUMULATIVE (IOTA)');
      const nomApy = Number(defl.nominal_staking_apy_pct);
      const netInf = Number(defl.net_annualized_inflation_pct);
      const realYld = Number(defl.real_staking_yield_pct);
      const hasYield = !Number.isNaN(nomApy) && !Number.isNaN(netInf) && !Number.isNaN(realYld);
      if (!hasYield && !epRaw.length) return renderHeroEmpty(titleL);

      if (isMob) {
        const mH = 334;
        const xL = 8;
        const xR = W - 8;
        const bW = xR - xL;
        let mSvg = '';
        mSvg += svgMobHeader(
          heroVp,
          isDe ? 'FISHER-REALRENDITE' : 'FISHER REAL YIELD',
          hasYield ? ((realYld >= 0 ? '+' : '') + realYld.toFixed(2) + '%') : '',
          { leftFill: '#111827', rightFill: realYld >= 0 ? '#15803D' : '#DC2626', y: 14 }
        );
        mSvg += '<line x1="' + xL + '" y1="22" x2="' + xR + '" y2="22" stroke="#ECECEC" stroke-width="1"/>';

        if (hasYield) {
          const yMaxPct = Math.max(14, Math.ceil(Math.max(nomApy, netInf, Math.abs(realYld)) * 1.15));
          const yBars = [
            { label: isDe ? 'Nominal-APY' : 'Nominal Staking APY', val: nomApy, txt: '+' + nomApy.toFixed(2) + '%', color: '#1E40AF', note: isDe ? 'Brutto-Validator-Rendite vor Verwässerung.' : 'Gross staking APY before supply dilution.' },
            { label: isDe ? 'Netto-Inflation' : 'Net Issuance Inflation', val: netInf, txt: '-' + netInf.toFixed(2) + '%', color: '#B45309', note: isDe ? 'Annualisierte Netto-Neuausgabe nach Gas-Burn.' : 'Annualized net issuance after gas burn.' },
            { label: isDe ? 'Fisher-Realrendite' : 'Fisher Real Yield', val: Math.max(0, realYld), txt: (realYld >= 0 ? '+' : '') + realYld.toFixed(2) + '%', color: realYld >= 0 ? '#15803D' : '#DC2626', emphasis: true, note: isDe ? 'Exakte Fisher-Formel: (1 + APY) / (1 + Infl.) - 1.' : 'Exact Fisher equation: (1 + APY) / (1 + Infl.) - 1.' }
          ];
          yBars.forEach(function (b, idx) {
            const ry = 28 + idx * 41;
            if (b.emphasis) mSvg += '<line x1="' + xL + '" y1="' + (ry - 4) + '" x2="' + xR + '" y2="' + (ry - 4) + '" stroke="#D4D4D8" stroke-width="1"/>';
            const fw = Math.max(4, Math.min(1, b.val / yMaxPct) * bW);
            mSvg += '<text x="' + xL + '" y="' + (ry + 12) + '" font-family="IBM Plex Sans, sans-serif" font-size="11.5" font-weight="' + (b.emphasis ? '700' : '600') + '" fill="' + (b.emphasis ? '#000000' : '#374151') + '">' + escText(b.label) + '</text>';
            mSvg += '<text x="' + xR + '" y="' + (ry + 12) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="11.5" font-weight="700" fill="' + b.color + '">' + escText(b.txt) + '</text>';
            mSvg += '<rect x="' + xL + '" y="' + (ry + 19) + '" width="' + bW + '" height="' + (b.emphasis ? 12 : 9) + '" fill="#F4F4F5"/>';
            mSvg += '<rect x="' + xL + '" y="' + (ry + 19) + '" width="' + fw.toFixed(1) + '" height="' + (b.emphasis ? 12 : 9) + '" fill="' + b.color + '" fill-opacity="' + (b.emphasis ? '0.94' : '0.84') + '"/>';
            const tipRows = [
              [b.label, b.txt, b.color],
              [isDe ? 'Nominal-APY' : 'Nominal APY', '+' + nomApy.toFixed(2) + '%', '#1E40AF'],
              [isDe ? 'Netto-Inflation' : 'Net Inflation', '-' + netInf.toFixed(2) + '%', '#B45309'],
              [isDe ? 'Fisher-Realrendite' : 'Fisher Real Yield', (realYld >= 0 ? '+' : '') + realYld.toFixed(2) + '%', '#15803D']
            ];
            mSvg +=
              '<g class="chart-hit tip-trigger" data-cy="' + (ry + 18).toFixed(1) + '" data-tip-title="' + escAttr(b.label) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '" data-tip-note="' + escAttr(b.note) + '">' +
                '<rect x="' + (xL - 2) + '" y="' + (ry - 2) + '" width="' + (bW + 4) + '" height="38" fill="transparent"/>' +
                '<rect class="chart-cursor-line" x="' + (xL - 2) + '" y="' + (ry - 2) + '" width="' + (bW + 4) + '" height="38" fill="#1E40AF" fill-opacity="0.04" stroke="#E5E7EB" stroke-width="1"/>' +
              '</g>';
          });
        }

        mSvg += '<line x1="' + xL + '" y1="156" x2="' + xR + '" y2="156" stroke="#D4D4D8" stroke-width="1"/>';

        if (epRaw.length) {
          let cumWin = 0;
          let peakEpIdx = 0;
          let peakBurn = -1;
          const eps = epRaw.map(function (e, idx) {
            const epId = e.epoch != null ? e.epoch : e.epoch_id;
            const burn = Math.max(0, Number(e.gas_burned_iota != null ? e.gas_burned_iota : (e.burn_iota || 0)));
            const rew = Number(e.rewards_iota || 767000);
            const ratio = Number(e.burn_to_issuance_pct != null ? e.burn_to_issuance_pct : (rew > 0 ? (burn / rew) * 100 : 0));
            const dt = String(e.date_utc || e.start_timestamp_utc || '').slice(0, 10);
            cumWin += burn;
            if (burn > peakBurn) { peakBurn = burn; peakEpIdx = idx; }
            return { ep: epId, burn: burn, rew: rew, ratio: ratio, dt: dt, cumWin: cumWin };
          });
          const en = eps.length;
          const maxB = Math.max.apply(null, eps.map(function (e) { return e.burn; }).concat([100]));
          const yMaxB = niceCeilingDiv3(maxB * 1.18);
          const yMaxC = niceCeilingDiv3(Math.max(cumWin * 1.14, 100));
          const rPadT = 198;
          const rBaseY = 308;
          const rPlotH = rBaseY - rPadT;
          const slotW = bW / en;
          const barW = en <= 35 ? Math.max(4, Math.min(12, slotW * 0.66)) : en <= 100 ? Math.max(2, slotW * 0.74) : Math.max(1, slotW * 0.86);
          function exPosM(i) { return en === 1 ? xL + bW / 2 : xL + (i + 0.5) * slotW; }
          function eyBurnM(v) { return rPadT + (1 - Math.max(0, v) / yMaxB) * rPlotH; }
          function eyCumM(v) { return rPadT + (1 - Math.max(0, v) / yMaxC) * rPlotH; }

          mSvg += svgMobHeader(heroVp, epShort + ' GAS BURN', fmtIotaShort(cumWin), { leftFill: '#111827', rightFill: '#1E40AF', y: 174 });
          for (let t = 0; t <= 3; t++) {
            const vb = (yMaxB / 3) * t;
            const vc = (yMaxC / 3) * t;
            const y = eyBurnM(vb);
            mSvg += '<line x1="' + xL + '" y1="' + y.toFixed(1) + '" x2="' + xR + '" y2="' + y.toFixed(1) + '" stroke="' + (t === 0 ? '#18181B' : '#E2E2E2') + '" stroke-width="1"/>';
            mSvg += svgInsetYLabel(xL + 2, y, fmtCompactAxis(vb), { anchor: 'start', fill: t === 0 ? '#111827' : '#52525B', fs: heroVp.fsAxis });
            mSvg += svgInsetYLabel(xR - 2, y, fmtCompactAxis(vc), { anchor: 'end', fill: t === 0 ? '#111827' : '#1E40AF', fs: heroVp.fsAxis });
          }

          eps.forEach(function (e, i) {
            const cx = exPosM(i);
            const bh = Math.max(1.2, rBaseY - eyBurnM(e.burn));
            mSvg += '<rect x="' + (cx - barW / 2).toFixed(1) + '" y="' + (rBaseY - bh).toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + bh.toFixed(1) + '" fill="#B45309" fill-opacity="0.76"/>';
          });
          const cStrM = eps.map(function (e, i) { return exPosM(i).toFixed(1) + ',' + eyCumM(e.cumWin).toFixed(1); }).join(' ');
          if (en >= 2) {
            mSvg += '<polyline fill="none" stroke="#FFFFFF" stroke-width="3.8" points="' + cStrM + '"/>';
            mSvg += '<polyline fill="none" stroke="#1E40AF" stroke-width="2.3" points="' + cStrM + '"/>';
          }
          mSvg += '<rect x="' + (exPosM(en - 1) - 3.2).toFixed(1) + '" y="' + (eyCumM(cumWin) - 3.2).toFixed(1) + '" width="6.4" height="6.4" fill="#1E40AF" stroke="#FFFFFF" stroke-width="1"/>';

          pickMobileXTicks(en, exPosM, heroVp, 72).forEach(function (i) {
            const cx = exPosM(i);
            mSvg += '<line x1="' + cx.toFixed(1) + '" y1="' + rBaseY + '" x2="' + cx.toFixed(1) + '" y2="' + (rBaseY + 4) + '" stroke="#18181B" stroke-width="1"/>';
            mSvg += svgEdgeSafeXTick(cx, mH - 8, 'E' + eps[i].ep, heroVp, { fill: '#52525B' });
          });

          const epHitIdxs = buildHitIndices(en, 88, peakEpIdx);
          epHitIdxs.forEach(function (i, pos) {
            const e = eps[i];
            const cx = exPosM(i);
            const rx = pos === 0 ? xL : (exPosM(epHitIdxs[pos - 1]) + cx) / 2;
            const rxEnd = pos === epHitIdxs.length - 1 ? xR : (cx + exPosM(epHitIdxs[pos + 1])) / 2;
            const rw = Math.max(2, rxEnd - rx);
            const tipRows = [
              [isDe ? 'Gas Verbrannt (Epoche)' : 'Epoch Gas Burned', fmtIotaExact(e.burn, 2), '#B45309'],
              [epShort + (isDe ? ' Kumulierter Burn' : ' Cumulative Burn'), fmtIotaExact(e.cumWin, 1), '#1E40AF'],
              [isDe ? 'Epochen-Emission' : 'Epoch Issuance', fmtIotaExact(e.rew, 0), '#525252'],
              [isDe ? 'Burn / Emission' : 'Burn / Issuance', e.ratio.toFixed(3) + '%', '#15803D']
            ];
            const tipTitle = (isDe ? 'Epoche ' : 'Epoch ') + e.ep + (e.dt ? (' · ' + formatDateWithWeekday(e.dt, lang)) : '');
            mSvg +=
              '<g class="chart-hit tip-trigger" data-cx="' + cx.toFixed(1) + '" data-tip-title="' + escAttr(tipTitle) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '">' +
                '<rect x="' + rx.toFixed(1) + '" y="' + rPadT + '" width="' + rw.toFixed(1) + '" height="' + rPlotH + '" fill="transparent"/>' +
                '<line class="chart-cursor-line" x1="' + cx.toFixed(1) + '" y1="' + rPadT + '" x2="' + cx.toFixed(1) + '" y2="' + rBaseY + '" stroke="#000000" stroke-width="1" stroke-dasharray="2 2"/>' +
                '<rect class="chart-cursor-line" x="' + (cx - 3).toFixed(1) + '" y="' + (eyCumM(e.cumWin) - 3).toFixed(1) + '" width="6" height="6" fill="#1E40AF" stroke="#FFFFFF" stroke-width="1"/>' +
              '</g>';
          });
        }
        return wrapHeroSvg(mSvg, titleL + ' & ' + titleR, mH);
      }

      let svg = '';
      // Left 38%: x = 16..392
      const lxL = 16;
      const lxR = 392;
      const lBarW = lxR - lxL;
      svg += '<text x="' + lxL + '" y="15" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="600" fill="#111827">' + escText(titleL) + '</text>';
      svg += '<line x1="' + lxL + '" y1="28" x2="' + lxR + '" y2="28" stroke="#ECECEC" stroke-width="1"/>';

      if (hasYield) {
        const yMaxPct = Math.max(14, Math.ceil(Math.max(nomApy, netInf, Math.abs(realYld)) * 1.15));
        const yBars = [
          {
            label: isDe ? 'Nominale Staking-APY' : 'Nominal Staking APY',
            val: nomApy,
            txt: '+' + nomApy.toFixed(2) + '%',
            color: '#1E40AF',
            note: isDe ? 'Brutto-Validator-Rendite vor Verwässerung.' : 'Gross staking APY before supply dilution.'
          },
          {
            label: isDe ? 'Netto-Inflation (Emission)' : 'Net Issuance Inflation',
            val: netInf,
            txt: '-' + netInf.toFixed(2) + '%',
            color: '#B45309',
            note: isDe ? 'Annualisierte Netto-Neuausgabe nach Gas-Burn.' : 'Annualized net issuance after gas burn.'
          },
          {
            label: isDe ? 'Fisher-Realrendite' : 'Fisher Real Yield',
            val: Math.max(0, realYld),
            txt: (realYld >= 0 ? '+' : '') + realYld.toFixed(2) + '%',
            color: realYld >= 0 ? '#15803D' : '#DC2626',
            emphasis: true,
            note: isDe ? 'Exakte Fisher-Formel: (1 + APY) / (1 + Infl.) - 1.' : 'Exact Fisher equation: (1 + APY) / (1 + Infl.) - 1.'
          }
        ];

        yBars.forEach(function (b, idx) {
          const ry = 38 + idx * 50 + (b.emphasis ? 4 : 0);
          if (b.emphasis) {
            svg += '<line x1="' + lxL + '" y1="' + (ry - 6) + '" x2="' + lxR + '" y2="' + (ry - 6) + '" stroke="#D4D4D8" stroke-width="1"/>';
          }
          const fw = Math.max(4, Math.min(1, b.val / yMaxPct) * lBarW);
          svg += '<text x="' + lxL + '" y="' + (ry + 12) + '" font-family="IBM Plex Sans, sans-serif" font-size="11.5" font-weight="' + (b.emphasis ? '700' : '600') + '" fill="' + (b.emphasis ? '#000000' : '#374151') + '">' + escText(b.label) + '</text>';
          svg += '<text x="' + lxR + '" y="' + (ry + 12) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="11.5" font-weight="700" fill="' + b.color + '">' + escText(b.txt) + '</text>';
          svg += '<rect x="' + lxL + '" y="' + (ry + 19) + '" width="' + lBarW + '" height="' + (b.emphasis ? 12 : 9.5) + '" fill="#F4F4F5"/>';
          svg += '<rect x="' + lxL + '" y="' + (ry + 19) + '" width="' + fw.toFixed(1) + '" height="' + (b.emphasis ? 12 : 9.5) + '" fill="' + b.color + '" fill-opacity="' + (b.emphasis ? '0.94' : '0.84') + '"/>';
          const tipRows = [
            [b.label, b.txt, b.color],
            [isDe ? 'Nominal-APY' : 'Nominal APY', '+' + nomApy.toFixed(2) + '%', '#1E40AF'],
            [isDe ? 'Netto-Inflation' : 'Net Inflation', '-' + netInf.toFixed(2) + '%', '#B45309'],
            [isDe ? 'Fisher-Realrendite' : 'Fisher Real Yield', (realYld >= 0 ? '+' : '') + realYld.toFixed(2) + '%', '#15803D']
          ];
          svg +=
            '<g class="chart-hit tip-trigger" data-cy="' + (ry + 18).toFixed(1) + '" data-tip-title="' + escAttr(b.label) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '" data-tip-note="' + escAttr(b.note) + '">' +
              '<rect x="' + (lxL - 4) + '" y="' + (ry - 3) + '" width="' + (lBarW + 8) + '" height="42" fill="transparent"/>' +
              '<rect class="chart-cursor-line" x="' + (lxL - 4) + '" y="' + (ry - 3) + '" width="' + (lBarW + 8) + '" height="42" fill="#1E40AF" fill-opacity="0.04" stroke="#E5E7EB" stroke-width="1"/>' +
            '</g>';
        });
        svg += '<text x="' + lxL + '" y="' + (H - 8) + '" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#737373">Fisher: (1 + ' + nomApy.toFixed(2) + '%) / (1 + ' + netInf.toFixed(2) + '%) - 1</text>';
      }

      // Subtle vertical divider
      svg += '<line x1="412" y1="8" x2="412" y2="' + (H - 8) + '" stroke="#ECECEC" stroke-width="1"/>';

      // Right 62%: Multi-Horizon Epoch Daily Burn bars + Cumulative Burn curve
      const rxL = 472;
      const rxR = 1014;
      const rPlotW = rxR - rxL;
      const rPadT = 42;
      const rBaseY = 187;
      const rPlotH = rBaseY - rPadT;
      svg += '<text x="430" y="15" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="600" fill="#111827">' + escText(titleR) + '</text>';

      if (epRaw.length) {
        let cumWin = 0;
        let peakEpIdx = 0;
        let peakBurn = -1;
        const eps = epRaw.map(function (e, idx) {
          const epId = e.epoch != null ? e.epoch : e.epoch_id;
          const burn = Math.max(0, Number(e.gas_burned_iota != null ? e.gas_burned_iota : (e.burn_iota || 0)));
          const rew = Number(e.rewards_iota || 767000);
          const ratio = Number(e.burn_to_issuance_pct != null ? e.burn_to_issuance_pct : (rew > 0 ? (burn / rew) * 100 : 0));
          const dt = String(e.date_utc || e.start_timestamp_utc || '').slice(0, 10);
          cumWin += burn;
          if (burn > peakBurn) { peakBurn = burn; peakEpIdx = idx; }
          return { ep: epId, burn: burn, rew: rew, ratio: ratio, dt: dt, cumWin: cumWin };
        });

        const en = eps.length;
        const maxB = Math.max.apply(null, eps.map(function (e) { return e.burn; }).concat([100]));
        const yMaxB = niceCeilingDiv4(maxB * 1.18);
        const yMaxC = niceCeilingDiv4(Math.max(cumWin * 1.14, 100));
        const slotW = rPlotW / en;
        const barW = en <= 35 ? Math.max(6, Math.min(13, slotW * 0.65))
          : en <= 100 ? Math.max(3, slotW * 0.72)
          : en <= 200 ? Math.max(1.8, slotW * 0.78)
          : Math.max(0.9, slotW * 0.9);
        function exPos(i) { return en === 1 ? rxL + rPlotW / 2 : rxL + (i + 0.5) * slotW; }
        function eyBurn(v) { return rPadT + (1 - Math.max(0, v) / yMaxB) * rPlotH; }
        function eyCum(v) { return rPadT + (1 - Math.max(0, v) / yMaxC) * rPlotH; }

        svg += '<text x="' + rxR + '" y="15" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="600" fill="#1E40AF">' + escText(epShort + ': ' + fmtIotaShort(cumWin)) + '</text>';
        svg += '<text x="' + rxL + '" y="32" font-family="IBM Plex Mono, monospace" font-size="10.5">' +
          '<tspan fill="#B45309" font-weight="600">' + escText(isDe ? '■ Epochen-Burn (IOTA)' : '■ Epoch Burn (IOTA)') + '</tspan>   ' +
          '<tspan fill="#1E40AF" font-weight="600">' + escText('━ ' + epShort + (isDe ? ' Kumuliert (IOTA)' : ' Cumulative (IOTA)')) + '</tspan>' +
        '</text>';

        for (let t = 0; t <= 4; t++) {
          const vb = (yMaxB / 4) * t;
          const vc = (yMaxC / 4) * t;
          const y = eyBurn(vb);
          svg += '<line x1="' + rxL + '" y1="' + y.toFixed(1) + '" x2="' + rxR + '" y2="' + y.toFixed(1) + '" stroke="' + (t === 0 ? '#18181B' : '#ECECEC') + '" stroke-width="1"/>';
          svg += '<text x="' + (rxL - 7) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="' + (t === 0 ? '#111827' : '#737373') + '">' + fmtCompactAxis(vb) + '</text>';
          svg += '<text x="' + (rxR + 7) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="start" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="' + (t === 0 ? '#111827' : '#1E40AF') + '">' + fmtCompactAxis(vc) + '</text>';
        }

        eps.forEach(function (e, i) {
          const cx = exPos(i);
          const bh = Math.max(1.2, rBaseY - eyBurn(e.burn));
          svg += '<rect x="' + (cx - barW / 2).toFixed(1) + '" y="' + (rBaseY - bh).toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + bh.toFixed(1) + '" fill="#B45309" fill-opacity="0.76"/>';
        });

        const cStr = eps.map(function (e, i) { return exPos(i).toFixed(1) + ',' + eyCum(e.cumWin).toFixed(1); }).join(' ');
        if (en >= 2) {
          svg += '<polyline fill="none" stroke="#FFFFFF" stroke-width="3.8" points="' + cStr + '"/>';
          svg += '<polyline fill="none" stroke="#1E40AF" stroke-width="2" points="' + cStr + '"/>';
        }
        svg += '<rect x="' + (exPos(en - 1) - 3.2).toFixed(1) + '" y="' + (eyCum(cumWin) - 3.2).toFixed(1) + '" width="6.4" height="6.4" fill="#1E40AF" stroke="#FFFFFF" stroke-width="1"/>';

        pickSpacedTicks(en, exPos, 92).forEach(function (i) {
          const cx = exPos(i);
          svg += '<line x1="' + cx.toFixed(1) + '" y1="' + rBaseY + '" x2="' + cx.toFixed(1) + '" y2="' + (rBaseY + 4) + '" stroke="#18181B" stroke-width="1"/>';
          svg += '<text x="' + cx.toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#525252">E' + eps[i].ep + '</text>';
        });

        const epHitIdxs = buildHitIndices(en, 88, peakEpIdx);
        epHitIdxs.forEach(function (i, pos) {
          const e = eps[i];
          const cx = exPos(i);
          const rx = pos === 0 ? rxL : (exPos(epHitIdxs[pos - 1]) + cx) / 2;
          const rxEnd = pos === epHitIdxs.length - 1 ? rxR : (cx + exPos(epHitIdxs[pos + 1])) / 2;
          const rw = Math.max(2, rxEnd - rx);
          const tipRows = [
            [isDe ? 'Gas Verbrannt (Epoche)' : 'Epoch Gas Burned', fmtIotaExact(e.burn, 2), '#B45309'],
            [epShort + (isDe ? ' Kumulierter Burn' : ' Cumulative Burn'), fmtIotaExact(e.cumWin, 1), '#1E40AF'],
            [isDe ? 'Epochen-Emission' : 'Epoch Issuance', fmtIotaExact(e.rew, 0), '#525252'],
            [isDe ? 'Burn / Emission' : 'Burn / Issuance', e.ratio.toFixed(3) + '%', '#15803D']
          ];
          const tipTitle = (isDe ? 'Epoche ' : 'Epoch ') + e.ep + (e.dt ? (' · ' + formatDateWithWeekday(e.dt, lang)) : '');
          svg +=
            '<g class="chart-hit tip-trigger" data-cx="' + cx.toFixed(1) + '" data-tip-title="' + escAttr(tipTitle) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '">' +
              '<rect x="' + rx.toFixed(1) + '" y="' + rPadT + '" width="' + rw.toFixed(1) + '" height="' + rPlotH + '" fill="transparent"/>' +
              '<line class="chart-cursor-line" x1="' + cx.toFixed(1) + '" y1="' + rPadT + '" x2="' + cx.toFixed(1) + '" y2="' + rBaseY + '" stroke="#000000" stroke-width="1" stroke-dasharray="2 2"/>' +
              '<rect class="chart-cursor-line" x="' + (cx - 3).toFixed(1) + '" y="' + (eyCum(e.cumWin) - 3).toFixed(1) + '" width="6" height="6" fill="#1E40AF" stroke="#FFFFFF" stroke-width="1"/>' +
            '</g>';
        });
      }
      return wrapHeroSvg(svg, titleL + ' & ' + titleR);
    }

    /* ======================================================================
       LENS 4: 'defi' — Left 52% Adjusted TVL Reconciliation | Right 48% 4 LSTs
       ====================================================================== */
    if (lens === 'defi') {
      const titleL = isDe ? 'BEREINIGTER L1-TVL-ABGLEICH' : 'ADJUSTED L1 TVL RECONCILIATION';
      const titleR = isDe ? '4-LST-POOL-ANTEILE (DIRECT RPC)' : '4-LST POOL SHARES (DIRECT RPC)';
      const dab = snap.defi_and_bridges || {};
      const dlBase = Number(dab.defillama_reported_chain_tvl_usd || 0);
      const rmVaults = Number((dab.unindexed_real_markets_vaults && dab.unindexed_real_markets_vaults.total_unindexed_usdt0_usd) || 0);
      const lstTot = Number(dab.direct_rpc_lst_total_usd || 0);
      const grossTot = Number(dab.adjusted_total_defi_incl_lst_usd || (dlBase + rmVaults + lstTot));
      const breakdown = Array.isArray(dab.lst_tvl_breakdown) ? dab.lst_tvl_breakdown.slice() : [];
      if (grossTot <= 0 && !breakdown.length) return renderHeroEmpty(titleL);

      if (isMob) {
        const mH = 348;
        const xL = 8;
        const xR = W - 8;
        const bW = xR - xL;
        const multMob = dlBase > 0 ? (grossTot / dlBase).toFixed(1) + '×' : '';
        const maxLineChars = Math.max(24, Math.floor((bW - 10) / 6.8));
        let mSvg = '';
        mSvg += svgMobHeader(
          heroVp,
          isDe ? 'L1-TVL-ABGLEICH' : 'L1 TVL RECONCILIATION',
          fmtUsdShort(grossTot) + (multMob ? (' · ' + multMob) : ''),
          { leftFill: '#111827', rightFill: '#15803D', y: 14 }
        );
        mSvg += '<line x1="' + xL + '" y1="22" x2="' + xR + '" y2="22" stroke="#ECECEC" stroke-width="1"/>';

        const tvlMobRows = [
          { label: isDe ? 'REAL Markets Tresore' : 'REAL Markets Vaults', full: isDe ? 'REAL Markets Tresore (Direct RPC)' : 'REAL Markets Vaults (Direct RPC)', val: rmVaults, txt: fmtUsdShort(rmVaults) + ' (' + (grossTot > 0 ? ((rmVaults / grossTot) * 100).toFixed(0) : '0') + '%)', color: '#1E40AF' },
          { label: 'Liquid Staking (4 LSTs)', full: 'Liquid Staking (4 LSTs · Direct RPC)', val: lstTot, txt: fmtUsdShort(lstTot) + ' (' + (grossTot > 0 ? ((lstTot / grossTot) * 100).toFixed(0) : '0') + '%)', color: '#0F766E' },
          { label: isDe ? 'DefiLlama Basis' : 'DefiLlama Base', full: isDe ? 'DefiLlama Indexierte Basis' : 'DefiLlama Indexed Base', val: dlBase, txt: fmtUsdShort(dlBase) + ' (' + (grossTot > 0 ? ((dlBase / grossTot) * 100).toFixed(0) : '0') + '%)', color: '#525252' },
          { label: isDe ? 'Bereinigt Gesamt' : 'Adjusted Gross L1', full: isDe ? 'Bereinigtes L1-DeFi Gesamt (inkl. LST)' : 'Adjusted Gross L1 DeFi (incl. LSTs)', val: grossTot, txt: fmtUsdShort(grossTot) + (multMob ? (' · ' + multMob) : ''), color: '#15803D', emphasis: true }
        ];
        tvlMobRows.forEach(function (r, idx) {
          const ry = 28 + idx * 35;
          if (r.emphasis) mSvg += '<line x1="' + xL + '" y1="' + (ry - 3) + '" x2="' + xR + '" y2="' + (ry - 3) + '" stroke="#D4D4D8" stroke-width="1"/>';
          const fw = grossTot > 0 ? Math.max(r.val > 0 ? 3 : 0, (r.val / grossTot) * bW) : 0;
          const lblM = truncText(r.label, Math.max(10, maxLineChars - r.txt.length - 1));
          mSvg += '<text x="' + xL + '" y="' + (ry + 11) + '" font-family="IBM Plex Sans, sans-serif" font-size="11.5" font-weight="' + (r.emphasis ? '700' : '600') + '" fill="' + (r.emphasis ? '#000000' : '#1F2937') + '">' + escText(lblM) + '</text>';
          mSvg += '<text x="' + xR + '" y="' + (ry + 11) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="11.5" font-weight="600" fill="' + r.color + '">' + escText(r.txt) + '</text>';
          mSvg += '<rect x="' + xL + '" y="' + (ry + 17) + '" width="' + bW + '" height="' + (r.emphasis ? 10 : 8) + '" fill="#F4F4F5"/>';
          if (fw > 0) mSvg += '<rect x="' + xL + '" y="' + (ry + 17) + '" width="' + fw.toFixed(1) + '" height="' + (r.emphasis ? 10 : 8) + '" fill="' + r.color + '" fill-opacity="' + (r.emphasis ? '0.94' : '0.86') + '"/>';
          const tipRows = [
            [r.full, fmtUsdExact(r.val), r.color],
            [isDe ? 'Anteil Gesamt-DeFi' : 'Share of Gross DeFi', grossTot > 0 ? ((r.val / grossTot) * 100).toFixed(1) + '%' : '—', '#525252']
          ];
          mSvg +=
            '<g class="chart-hit tip-trigger" data-cy="' + (ry + 16).toFixed(1) + '" data-tip-title="' + escAttr(r.full) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '">' +
              '<rect x="' + (xL - 2) + '" y="' + (ry - 2) + '" width="' + (bW + 4) + '" height="32" fill="transparent"/>' +
              '<rect class="chart-cursor-line" x="' + (xL - 2) + '" y="' + (ry - 2) + '" width="' + (bW + 4) + '" height="32" fill="#1E40AF" fill-opacity="0.04" stroke="#E5E7EB" stroke-width="1"/>' +
            '</g>';
        });

        mSvg += '<line x1="' + xL + '" y1="172" x2="' + xR + '" y2="172" stroke="#D4D4D8" stroke-width="1"/>';

        breakdown.sort(function (a, b) { return Number(b.tvl_usd || 0) - Number(a.tvl_usd || 0); });
        const totLstUsdM = breakdown.reduce(function (a, b) { return a + Number(b.tvl_usd || 0); }, 0);
        const totLstIotaM = breakdown.reduce(function (a, b) { return a + Number(b.tvl_iota || 0); }, 0);
        const maxLstUsdM = Math.max.apply(null, breakdown.map(function (b) { return Number(b.tvl_usd || 0); }).concat([1]));
        const colBySymM = { vIOTA: '#1E40AF', stIOTA: '#B45309', IDUNN: '#15803D', BALDUR: '#0F766E' };
        const compProtosM = (snap.defi_deep_dive && snap.defi_deep_dive.lst_comparison && Array.isArray(snap.defi_deep_dive.lst_comparison.protocols))
          ? snap.defi_deep_dive.lst_comparison.protocols : [];
        const protoMapM = {};
        compProtosM.forEach(function (p) { if (p && p.symbol) protoMapM[p.symbol] = p; });

        mSvg += svgMobHeader(heroVp, '4-LST POOL SHARES', fmtIotaShort(totLstIotaM), { leftFill: '#111827', rightFill: '#1E40AF', y: 190 });
        mSvg += '<line x1="' + xL + '" y1="198" x2="' + xR + '" y2="198" stroke="#ECECEC" stroke-width="1"/>';

        breakdown.slice(0, 4).forEach(function (item, idx) {
          const ry = 204 + idx * 34;
          const sym = item.symbol || item.name || 'LST';
          const tvlUsd = Number(item.tvl_usd || 0);
          const tvlIota = Number(item.tvl_iota || 0);
          const share = totLstUsdM > 0 ? (tvlUsd / totLstUsdM) * 100 : 0;
          const col = colBySymM[sym] || '#525252';
          const fw = Math.max(tvlUsd > 0 ? 4 : 0, (tvlUsd / maxLstUsdM) * bW);
          const meta = protoMapM[sym] || null;
          const rTxt = share.toFixed(1) + '% · ' + fmtIotaShort(tvlIota);
          const lTxt = truncText(sym + (item.name ? (' · ' + item.name) : ''), Math.max(8, maxLineChars - rTxt.length - 1));
          mSvg += '<text x="' + xL + '" y="' + (ry + 11) + '" font-family="IBM Plex Sans, sans-serif" font-size="11.5" font-weight="600" fill="#1F2937">' + escText(lTxt) + '</text>';
          mSvg += '<text x="' + xR + '" y="' + (ry + 11) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="11.5" font-weight="600" fill="' + col + '">' + escText(rTxt) + '</text>';
          mSvg += '<rect x="' + xL + '" y="' + (ry + 17) + '" width="' + bW + '" height="9" fill="#F4F4F5"/>';
          if (fw > 0) mSvg += '<rect x="' + xL + '" y="' + (ry + 17) + '" width="' + fw.toFixed(1) + '" height="9" fill="' + col + '" fill-opacity="0.88"/>';
          const tipRows = [
            [isDe ? 'Staked Pool' : 'Staked Pool', fmtIotaExact(tvlIota, 0), col],
            ['TVL (USD)', fmtUsdExact(tvlUsd), '#111827'],
            [isDe ? 'LST-Marktanteil' : 'LST Market Share', share.toFixed(1) + '%', '#525252']
          ];
          if (meta && meta.implied_apy_since_launch_pct != null) {
            tipRows.push([isDe ? 'Implizierte APY' : 'Implied APY', Number(meta.implied_apy_since_launch_pct).toFixed(2) + '%', '#15803D']);
          }
          mSvg +=
            '<g class="chart-hit tip-trigger" data-cy="' + (ry + 16).toFixed(1) + '" data-tip-title="' + escAttr(sym + ' (' + (item.name || 'LST') + ')') + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '">' +
              '<rect x="' + (xL - 2) + '" y="' + (ry - 2) + '" width="' + (bW + 4) + '" height="32" fill="transparent"/>' +
              '<rect class="chart-cursor-line" x="' + (xL - 2) + '" y="' + (ry - 2) + '" width="' + (bW + 4) + '" height="32" fill="#1E40AF" fill-opacity="0.04" stroke="#E5E7EB" stroke-width="1"/>' +
            '</g>';
        });
        return wrapHeroSvg(mSvg, titleL + ' & ' + titleR, mH);
      }

      let svg = '';
      // Left 52% (x = 16..544)
      const lxL = 16;
      const lxR = 544;
      const lBarW = lxR - lxL;
      const mult = dlBase > 0 ? (grossTot / dlBase).toFixed(1) + '×' : '';
      svg += '<text x="' + lxL + '" y="15" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="600" fill="#111827">' + escText(titleL) + '</text>';
      svg += '<text x="' + lxR + '" y="15" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="600" fill="#15803D">' + escText(fmtUsdShort(grossTot) + (mult ? (' (' + mult + ' DL)') : '')) + '</text>';
      svg += '<line x1="' + lxL + '" y1="27" x2="' + lxR + '" y2="27" stroke="#ECECEC" stroke-width="1"/>';

      const tvlRows = [
        {
          label: isDe ? 'REAL Markets Tresore (Direct RPC)' : 'REAL Markets Vaults (Direct RPC)',
          val: rmVaults,
          txt: fmtUsdShort(rmVaults) + ' (' + (grossTot > 0 ? ((rmVaults / grossTot) * 100).toFixed(1) : '0.0') + '%)',
          color: '#1E40AF'
        },
        {
          label: isDe ? 'Liquid Staking (4 LSTs · Direct RPC)' : 'Liquid Staking (4 LSTs · Direct RPC)',
          val: lstTot,
          txt: fmtUsdShort(lstTot) + ' (' + (grossTot > 0 ? ((lstTot / grossTot) * 100).toFixed(1) : '0.0') + '%)',
          color: '#0F766E'
        },
        {
          label: isDe ? 'DefiLlama Indexierte Basis' : 'DefiLlama Indexed Base',
          val: dlBase,
          txt: fmtUsdShort(dlBase) + ' (' + (grossTot > 0 ? ((dlBase / grossTot) * 100).toFixed(1) : '0.0') + '%)',
          color: '#525252'
        },
        {
          label: isDe ? 'Bereinigtes L1-DeFi Gesamt (inkl. LST)' : 'Adjusted Gross L1 DeFi (incl. LSTs)',
          val: grossTot,
          txt: fmtUsdShort(grossTot) + (mult ? (' · ' + mult + ' DL') : ''),
          color: '#15803D',
          emphasis: true
        }
      ];

      tvlRows.forEach(function (r, idx) {
        const ry = 35 + idx * 43 + (r.emphasis ? 4 : 0);
        if (r.emphasis) svg += '<line x1="' + lxL + '" y1="' + (ry - 5) + '" x2="' + lxR + '" y2="' + (ry - 5) + '" stroke="#D4D4D8" stroke-width="1"/>';
        const fw = grossTot > 0 ? Math.max(r.val > 0 ? 3 : 0, (r.val / grossTot) * lBarW) : 0;
        svg += '<text x="' + lxL + '" y="' + (ry + 11) + '" font-family="IBM Plex Sans, sans-serif" font-size="11.5" font-weight="' + (r.emphasis ? '700' : '600') + '" fill="' + (r.emphasis ? '#000000' : '#1F2937') + '">' + escText(r.label) + '</text>';
        svg += '<text x="' + lxR + '" y="' + (ry + 11) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="' + r.color + '">' + escText(r.txt) + '</text>';
        svg += '<rect x="' + lxL + '" y="' + (ry + 18) + '" width="' + lBarW + '" height="' + (r.emphasis ? 11 : 9) + '" fill="#F4F4F5"/>';
        if (fw > 0) svg += '<rect x="' + lxL + '" y="' + (ry + 18) + '" width="' + fw.toFixed(1) + '" height="' + (r.emphasis ? 11 : 9) + '" fill="' + r.color + '" fill-opacity="' + (r.emphasis ? '0.94' : '0.86') + '"/>';
        const tipRows = [
          [r.label, fmtUsdExact(r.val), r.color],
          [isDe ? 'Anteil Gesamt-DeFi' : 'Share of Gross DeFi', grossTot > 0 ? ((r.val / grossTot) * 100).toFixed(1) + '%' : '—', '#525252']
        ];
        svg +=
          '<g class="chart-hit tip-trigger" data-cy="' + (ry + 16).toFixed(1) + '" data-tip-title="' + escAttr(r.label) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '">' +
            '<rect x="' + (lxL - 4) + '" y="' + (ry - 2) + '" width="' + (lBarW + 8) + '" height="36" fill="transparent"/>' +
            '<rect class="chart-cursor-line" x="' + (lxL - 4) + '" y="' + (ry - 2) + '" width="' + (lBarW + 8) + '" height="36" fill="#1E40AF" fill-opacity="0.04" stroke="#E5E7EB" stroke-width="1"/>' +
          '</g>';
      });

      // Vertical gallery divider
      svg += '<line x1="562" y1="8" x2="562" y2="' + (H - 8) + '" stroke="#ECECEC" stroke-width="1"/>';

      // Right 48%: 4-LST Pool Shares (x = 582..1064)
      const rxL = 582;
      const rxR = 1064;
      const rBarW = rxR - rxL;
      breakdown.sort(function (a, b) { return Number(b.tvl_usd || 0) - Number(a.tvl_usd || 0); });
      const totLstUsd = breakdown.reduce(function (a, b) { return a + Number(b.tvl_usd || 0); }, 0);
      const totLstIota = breakdown.reduce(function (a, b) { return a + Number(b.tvl_iota || 0); }, 0);
      const maxLstUsd = Math.max.apply(null, breakdown.map(function (b) { return Number(b.tvl_usd || 0); }).concat([1]));
      const colBySym = { vIOTA: '#1E40AF', stIOTA: '#B45309', IDUNN: '#15803D', BALDUR: '#0F766E' };

      svg += '<text x="' + rxL + '" y="15" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="600" fill="#111827">' + escText(titleR) + '</text>';
      svg += '<text x="' + rxR + '" y="15" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="600" fill="#1E40AF">' + escText(fmtIotaShort(totLstIota) + ' (' + fmtUsdShort(totLstUsd) + ')') + '</text>';
      svg += '<line x1="' + rxL + '" y1="27" x2="' + rxR + '" y2="27" stroke="#ECECEC" stroke-width="1"/>';

      const compProtos = (snap.defi_deep_dive && snap.defi_deep_dive.lst_comparison && Array.isArray(snap.defi_deep_dive.lst_comparison.protocols))
        ? snap.defi_deep_dive.lst_comparison.protocols : [];
      const protoMap = {};
      compProtos.forEach(function (p) { if (p && p.symbol) protoMap[p.symbol] = p; });

      breakdown.slice(0, 4).forEach(function (item, idx) {
        const ry = 35 + idx * 43;
        const sym = item.symbol || item.name || 'LST';
        const tvlUsd = Number(item.tvl_usd || 0);
        const tvlIota = Number(item.tvl_iota || 0);
        const share = totLstUsd > 0 ? (tvlUsd / totLstUsd) * 100 : 0;
        const col = colBySym[sym] || '#525252';
        const fw = Math.max(tvlUsd > 0 ? 4 : 0, (tvlUsd / maxLstUsd) * rBarW);
        const meta = protoMap[sym] || null;

        svg += '<text x="' + rxL + '" y="' + (ry + 11) + '" font-family="IBM Plex Sans, sans-serif" font-size="11.5" font-weight="600" fill="#1F2937">' + escText(sym + ' · ' + (item.name || '')) + '</text>';
        svg += '<text x="' + rxR + '" y="' + (ry + 11) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="' + col + '">' + escText(share.toFixed(1) + '% · ' + fmtIotaShort(tvlIota)) + '</text>';
        svg += '<rect x="' + rxL + '" y="' + (ry + 18) + '" width="' + rBarW + '" height="9.5" fill="#F4F4F5"/>';
        if (fw > 0) svg += '<rect x="' + rxL + '" y="' + (ry + 18) + '" width="' + fw.toFixed(1) + '" height="9.5" fill="' + col + '" fill-opacity="0.88"/>';

        const tipRows = [
          [isDe ? 'Staked Pool' : 'Staked Pool', fmtIotaExact(tvlIota, 0), col],
          ['TVL (USD)', fmtUsdExact(tvlUsd), '#111827'],
          [isDe ? 'LST-Marktanteil' : 'LST Market Share', share.toFixed(1) + '%', '#525252']
        ];
        if (meta && meta.implied_apy_since_launch_pct != null) {
          tipRows.push([isDe ? 'Implizierte APY' : 'Implied APY', Number(meta.implied_apy_since_launch_pct).toFixed(2) + '%', '#15803D']);
        }
        svg +=
          '<g class="chart-hit tip-trigger" data-cy="' + (ry + 16).toFixed(1) + '" data-tip-title="' + escAttr(sym + ' (' + (item.name || 'LST') + ')') + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '">' +
            '<rect x="' + (rxL - 4) + '" y="' + (ry - 2) + '" width="' + (rBarW + 8) + '" height="36" fill="transparent"/>' +
            '<rect class="chart-cursor-line" x="' + (rxL - 4) + '" y="' + (ry - 2) + '" width="' + (rBarW + 8) + '" height="36" fill="#1E40AF" fill-opacity="0.04" stroke="#E5E7EB" stroke-width="1"/>' +
          '</g>';
      });

      return wrapHeroSvg(svg, titleL + ' & ' + titleR);
    }

    /* ======================================================================
       LENS 5: 'exchanges' — Multi-Horizon Tracked Exchange Netflow + 7D Cum Overlay
       Supports opts.window: '14d' (default) | '30d' | '90d' | 'all'
       ====================================================================== */
    if (lens === 'exchanges') {
      const hw = resolveHeroWindow('14d');
      const cf = sh.cex_flows || {};
      const rawAll = Array.isArray(cf.daily_cex_flows_all) ? cf.daily_cex_flows_all : [];
      const byDay = {};
      rawAll.forEach(function (r) {
        if (!r || !r.d || (partialDay && r.d === partialDay)) return;
        if (!byDay[r.d]) byDay[r.d] = { d: r.d, inflow: 0, outflow: 0, net: 0 };
        byDay[r.d].inflow += Number(r['in'] || 0);
        byDay[r.d].outflow += Number(r.out || 0);
        byDay[r.d].net += Number(r.net || 0);
      });
      const allSorted = Object.keys(byDay).sort().map(function (k) { return byDay[k]; });
      const days = (hw.days && allSorted.length > hw.days) ? allSorted.slice(-hw.days) : allSorted;
      const exTag = hw.key === 'all' ? (isDe ? ('GESAMT (' + days.length + 'T)') : ('ALL (' + days.length + 'D)')) : hw.shortTag;
      const title = isDe
        ? ('GETRACKTE BÖRSEN-NETTOFLÜSSE (' + exTag + ') & 7T KUMULIERTER FLUSS')
        : ('TRACKED EXCHANGE NETFLOW (' + exTag + ') & 7D CUMULATIVE OVERLAY');
      if (!days.length) return renderHeroEmpty(title);

      const startIdx = Math.max(0, allSorted.length - days.length);
      let peakAbsIdx = 0;
      let peakAbsVal = -1;
      const rows = days.map(function (r, i) {
        const gi = startIdx + i;
        let cum7 = 0;
        for (let k = Math.max(0, gi - 6); k <= gi; k++) cum7 += allSorted[k].net;
        if (Math.abs(r.net) > peakAbsVal) { peakAbsVal = Math.abs(r.net); peakAbsIdx = i; }
        return { d: r.d, inflow: r.inflow, outflow: r.outflow, net: r.net, cum7: cum7 };
      });

      const sumNetWin = (hw.key === '14d' && cf.summary_14d && cf.summary_14d.all_tracked_total && cf.summary_14d.all_tracked_total.netflow_iota != null)
        ? Number(cf.summary_14d.all_tracked_total.netflow_iota)
        : (hw.key === '30d' && cf.summary_30d && cf.summary_30d.all_tracked_total && cf.summary_30d.all_tracked_total.netflow_iota != null)
          ? Number(cf.summary_30d.all_tracked_total.netflow_iota)
          : (hw.key === '90d' && cf.summary_90d && cf.summary_90d.all_tracked_total && cf.summary_90d.all_tracked_total.netflow_iota != null)
            ? Number(cf.summary_90d.all_tracked_total.netflow_iota)
            : rows.reduce(function (a, b) { return a + b.net; }, 0);

      const padL = isMob ? 8 : 62;
      const padR = isMob ? 8 : 64;
      const padT = isMob ? 36 : 42;
      const padB = isMob ? 26 : 28;
      const plotW = W - padL - padR;
      const plotH = H - padT - padB;
      const zeroY = padT + plotH / 2;
      const baseY = padT + plotH;
      const n = rows.length;

      const maxAbsDay = Math.max.apply(null, rows.map(function (r) { return Math.abs(r.net); }).concat([1000]));
      const maxAbsCum = Math.max.apply(null, rows.map(function (r) { return Math.abs(r.cum7); }).concat([1000]));
      const yAbsDay = niceCeiling(maxAbsDay * 1.18);
      const yAbsCum = niceCeiling(maxAbsCum * 1.18);
      const slotW = plotW / n;
      function xPos(i) { return n === 1 ? padL + plotW / 2 : padL + (i + 0.5) * slotW; }
      function yDay(v) { return zeroY - (v / yAbsDay) * (plotH / 2); }
      function yCum(v) { return zeroY - (v / yAbsCum) * (plotH / 2); }

      let svg = '';
      (isMob ? [-1, 0, 1] : [-1, -0.5, 0, 0.5, 1]).forEach(function (frac) {
        const vd = yAbsDay * frac;
        const vc = yAbsCum * frac;
        const y = yDay(vd);
        svg += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1) + '" stroke="' + (frac === 0 ? '#18181B' : (isMob ? '#E2E2E2' : '#ECECEC')) + '" stroke-width="1"/>';
        if (heroVp.insetY) {
          svg += svgInsetYLabel(padL + 2, y, fmtSignedAxis(vd), { anchor: 'start', fill: frac === 0 ? '#111827' : '#52525B', fs: heroVp.fsAxis });
          svg += svgInsetYLabel(W - padR - 2, y, fmtSignedAxis(vc), { anchor: 'end', fill: frac === 0 ? '#111827' : '#1E40AF', fs: heroVp.fsAxis });
        } else {
          svg += '<text x="' + (padL - 8) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="' + (frac === 0 ? '#111827' : '#737373') + '">' + fmtSignedAxis(vd) + '</text>';
          svg += '<text x="' + (W - padR + 8) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="start" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="' + (frac === 0 ? '#111827' : '#1E40AF') + '">' + fmtSignedAxis(vc) + '</text>';
        }
      });

      const netCol = sumNetWin > 0 ? '#DC2626' : '#15803D';
      if (isMob) {
        svg += svgMobHeader(
          heroVp,
          (isDe ? 'CEX-FLUSS · ' : 'CEX FLOW · ') + hw.shortTag,
          fmtSignedIotaShort(sumNetWin),
          { leftFill: '#111827', rightFill: netCol }
        );
      } else {
        svg += '<text x="' + padL + '" y="15" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="600" fill="#111827">' + escText(title) + '</text>';
        svg += '<text x="' + (W - padR) + '" y="15" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="600" fill="' + netCol + '">' + escText(hw.shortTag + (isDe ? ' NETTO: ' : ' NET: ') + fmtSignedIotaShort(sumNetWin)) + '</text>';
        svg += '<text x="' + padL + '" y="32" font-family="IBM Plex Mono, monospace" font-size="10.5">' +
          '<tspan fill="#DC2626" font-weight="600">' + escText(isDe ? '↑ Zufluss auf CEX (+)' : '↑ Inflow to CEX (+)') + '</tspan>   ' +
          '<tspan fill="#15803D" font-weight="600">' + escText(isDe ? '↓ Abfluss in Self-Custody (-)' : '↓ Outflow to Self-Custody (-)') + '</tspan>   ' +
          '<tspan fill="#1E40AF" font-weight="600">' + escText(isDe ? '━ 7T Kumulierter Fluss (IOTA)' : '━ 7D Cumulative Net (IOTA)') + '</tspan>' +
        '</text>';
      }

      const stemW = n <= 20 ? 2.8 : n <= 45 ? 2.1 : n <= 105 ? 1.5 : 1.1;
      const showCaps = n <= 40;
      rows.forEach(function (r, i) {
        const cx = xPos(i);
        const yv = yDay(r.net);
        const col = r.net >= 0 ? '#DC2626' : '#15803D';
        svg += '<line x1="' + cx.toFixed(1) + '" y1="' + zeroY.toFixed(1) + '" x2="' + cx.toFixed(1) + '" y2="' + yv.toFixed(1) + '" stroke="' + col + '" stroke-width="' + swBoost(stemW, heroVp) + '"/>';
        if (showCaps && Math.abs(r.net) > 0) {
          svg += '<rect x="' + (cx - 3.2).toFixed(1) + '" y="' + (yv - 3.2).toFixed(1) + '" width="6.4" height="6.4" fill="' + col + '"/>';
        }
      });

      const cumStr = rows.map(function (r, i) { return xPos(i).toFixed(1) + ',' + yCum(r.cum7).toFixed(1); }).join(' ');
      if (n >= 2) {
        svg += '<polyline fill="none" stroke="#FFFFFF" stroke-width="3.6" points="' + cumStr + '"/>';
        svg += '<polyline fill="none" stroke="#1E40AF" stroke-width="' + swBoost(2, heroVp) + '" points="' + cumStr + '"/>';
      }
      const lastC = yCum(rows[n - 1].cum7);
      svg += '<rect x="' + (xPos(n - 1) - 3.2).toFixed(1) + '" y="' + (lastC - 3.2).toFixed(1) + '" width="6.4" height="6.4" fill="#1E40AF" stroke="#FFFFFF" stroke-width="1"/>';

      const exHeroTicks = isMob ? pickMobileXTicks(n, xPos, heroVp, 76) : pickSpacedTicks(n, xPos, 96);
      exHeroTicks.forEach(function (i) {
        const cx = xPos(i);
        svg += '<line x1="' + cx.toFixed(1) + '" y1="' + baseY + '" x2="' + cx.toFixed(1) + '" y2="' + (baseY + 4) + '" stroke="#18181B" stroke-width="1"/>';
        if (isMob) {
          svg += svgEdgeSafeXTick(cx, H - 8, fmtDayShort(rows[i].d, n > 190), heroVp, { fill: '#52525B' });
        } else {
          svg += '<text x="' + cx.toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#525252">' + escText(fmtDayShort(rows[i].d, n > 190)) + '</text>';
        }
      });

      const exHitIdxs = buildHitIndices(n, 96, peakAbsIdx);
      exHitIdxs.forEach(function (i, pos) {
        const r = rows[i];
        const cx = xPos(i);
        const rx = pos === 0 ? padL : (xPos(exHitIdxs[pos - 1]) + cx) / 2;
        const rxEnd = pos === exHitIdxs.length - 1 ? (W - padR) : (cx + xPos(exHitIdxs[pos + 1])) / 2;
        const rw = Math.max(2, rxEnd - rx);
        const col = r.net >= 0 ? '#DC2626' : '#15803D';
        const tipRows = [
          [isDe ? 'Tages-Nettofluss' : 'Daily Netflow', fmtSignedIota(r.net, 0), col],
          [isDe ? 'Zufluss auf CEX' : 'CEX Inflow', fmtIotaExact(r.inflow, 0), '#DC2626'],
          [isDe ? 'Abfluss von CEX' : 'CEX Outflow', fmtIotaExact(r.outflow, 0), '#15803D'],
          [isDe ? '7T Kumulierter Fluss' : '7D Cumulative Net', fmtSignedIota(r.cum7, 0), '#1E40AF']
        ];
        svg +=
          '<g class="chart-hit tip-trigger" data-cx="' + cx.toFixed(1) + '" data-tip-title="' + escAttr(formatDateWithWeekday(r.d, lang)) + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '">' +
            '<rect x="' + rx.toFixed(1) + '" y="' + padT + '" width="' + rw.toFixed(1) + '" height="' + plotH + '" fill="transparent"/>' +
            '<line class="chart-cursor-line" x1="' + cx.toFixed(1) + '" y1="' + padT + '" x2="' + cx.toFixed(1) + '" y2="' + baseY + '" stroke="#000000" stroke-width="1" stroke-dasharray="2 2"/>' +
            '<rect class="chart-cursor-line" x="' + (cx - 3).toFixed(1) + '" y="' + (yCum(r.cum7) - 3).toFixed(1) + '" width="6" height="6" fill="#1E40AF" stroke="#FFFFFF" stroke-width="1"/>' +
          '</g>';
      });
      return wrapHeroSvg(svg, title);
    }

    return renderHeroEmpty(isDe ? 'INTERAKTIVE HERO-GRAFIK' : 'INTERACTIVE HERO CHART');
  }

  /* ------------------------------------------------------------------------
     13. Wave-7B Compact Micro-SVG Sparklines for R01-A Monolith Callout Cards
         viewBox="0 0 176 28" · pure gallery micro-visuals · 0px corners
         4 kinds: 'realworld' | 'monetary' | 'defi' | 'exchanges'
     ------------------------------------------------------------------------ */
  function renderHeroTelemetrySparkline(kind, snapshot) {
    const W = 176;
    const H = 28;
    const k = String(kind || '').trim().toLowerCase();
    const snap = (snapshot && typeof snapshot === 'object') ? snapshot : {};
    const sh = snap.sentio_historical || {};
    const partialDay = (sh.partial_today_utc && sh.partial_today_utc.date_utc) || '';

    function wrapMicro(inner, cls) {
      return '<svg class="hero-telemetry-sparkline hero-spark-' + escAttr(cls || k) + '" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true">' + inner + '</svg>';
    }

    if (k === 'realworld' || k === 'real-world') {
      const days = (Array.isArray(sh.daily_activity_all) ? sh.daily_activity_all : []).filter(function (r) {
        return r && r.d && (!partialDay || r.d !== partialDay);
      }).slice(-14);
      if (!days.length) {
        return wrapMicro('<line x1="2" y1="25" x2="174" y2="25" stroke="#E5E7EB" stroke-width="1"/>', 'realworld');
      }
      const vals = days.map(function (r) { return Math.max(0, Number(r.rwp || 0) + Number(r.fw || 0)); });
      const maxV = Math.max.apply(null, vals.concat([1]));
      const slotW = (W - 4) / vals.length;
      const bw = Math.max(4, slotW * 0.66);
      let s = '<line x1="2" y1="26.5" x2="174" y2="26.5" stroke="#E5E7EB" stroke-width="1"/>';
      vals.forEach(function (v, i) {
        const bh = Math.max(2, (v / maxV) * 23);
        const x = 2 + i * slotW + (slotW - bw) / 2;
        s += '<rect x="' + x.toFixed(1) + '" y="' + (26 - bh).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + bh.toFixed(1) + '" fill="#15803D" fill-opacity="' + (i === vals.length - 1 ? '0.96' : '0.72') + '"/>';
      });
      return wrapMicro(s, 'realworld');
    }

    if (k === 'monetary' || k === 'staking') {
      const defl = (snap.network_and_monetary && snap.network_and_monetary.deflation_reality_check) || {};
      const nom = Math.max(0, Number(defl.nominal_staking_apy_pct || 0));
      const inf = Math.max(0, Number(defl.net_annualized_inflation_pct || 0));
      const real = Math.max(0, Number(defl.real_staking_yield_pct || 0));
      const maxP = Math.max(nom, inf, real, 12);
      const bars = [
        { v: nom, c: '#1E40AF', y: 2 },
        { v: inf, c: '#B45309', y: 11 },
        { v: real, c: '#15803D', y: 20 }
      ];
      let s = '';
      bars.forEach(function (b) {
        const fw = Math.max(b.v > 0 ? 3 : 0, Math.min(1, b.v / maxP) * (W - 4));
        s += '<rect x="2" y="' + b.y + '" width="' + (W - 4) + '" height="5.5" fill="#F4F4F5"/>';
        if (fw > 0) s += '<rect x="2" y="' + b.y + '" width="' + fw.toFixed(1) + '" height="5.5" fill="' + b.c + '" fill-opacity="0.9"/>';
      });
      return wrapMicro(s, 'monetary');
    }

    if (k === 'defi' || k === 'tvl') {
      const dab = snap.defi_and_bridges || {};
      const rm = Math.max(0, Number((dab.unindexed_real_markets_vaults && dab.unindexed_real_markets_vaults.total_unindexed_usdt0_usd) || 0));
      const lst = Math.max(0, Number(dab.direct_rpc_lst_total_usd || 0));
      const dex = Math.max(0, Number(dab.defillama_reported_chain_tvl_usd || 0));
      const tot = rm + lst + dex;
      if (tot <= 0) {
        return wrapMicro('<rect x="2" y="9" width="172" height="10" fill="#F4F4F5"/>', 'defi');
      }
      const usable = W - 8; // 2px outer margins + two 2px separators
      const w1 = Math.max(4, (rm / tot) * usable);
      const w2 = Math.max(4, (lst / tot) * usable);
      const w3 = Math.max(4, usable - w1 - w2);
      let s = '<line x1="2" y1="24.5" x2="174" y2="24.5" stroke="#ECECEC" stroke-width="1"/>';
      s += '<rect x="2" y="8" width="' + w1.toFixed(1) + '" height="11" fill="#1E40AF" fill-opacity="0.92"/>';
      s += '<rect x="' + (4 + w1).toFixed(1) + '" y="8" width="' + w2.toFixed(1) + '" height="11" fill="#0F766E" fill-opacity="0.9"/>';
      s += '<rect x="' + (6 + w1 + w2).toFixed(1) + '" y="8" width="' + w3.toFixed(1) + '" height="11" fill="#525252" fill-opacity="0.82"/>';
      return wrapMicro(s, 'defi');
    }

    if (k === 'exchanges' || k === 'cex') {
      const cf = sh.cex_flows || {};
      const rawAll = Array.isArray(cf.daily_cex_flows_all) ? cf.daily_cex_flows_all : [];
      const byDay = {};
      rawAll.forEach(function (r) {
        if (!r || !r.d || (partialDay && r.d === partialDay)) return;
        byDay[r.d] = (byDay[r.d] || 0) + Number(r.net || 0);
      });
      const vals = Object.keys(byDay).sort().slice(-14).map(function (d) { return byDay[d]; });
      let s = '<line x1="2" y1="14" x2="174" y2="14" stroke="#D4D4D8" stroke-width="1"/>';
      if (!vals.length) return wrapMicro(s, 'exchanges');
      const maxAbs = Math.max.apply(null, vals.map(function (v) { return Math.abs(v); }).concat([1]));
      const slotW = (W - 6) / vals.length;
      vals.forEach(function (v, i) {
        const cx = 3 + (i + 0.5) * slotW;
        const dy = Math.max(1.5, (Math.abs(v) / maxAbs) * 10.5);
        const y2 = v >= 0 ? (14 - dy) : (14 + dy);
        const col = v >= 0 ? '#B45309' : '#15803D';
        s += '<line x1="' + cx.toFixed(1) + '" y1="14" x2="' + cx.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="' + col + '" stroke-width="1.8"/>';
        s += '<rect x="' + (cx - 1.6).toFixed(1) + '" y="' + (y2 - 1.6).toFixed(1) + '" width="3.2" height="3.2" fill="' + col + '"/>';
      });
      return wrapMicro(s, 'exchanges');
    }

    return wrapMicro('<line x1="2" y1="14" x2="174" y2="14" stroke="#E5E7EB" stroke-width="1"/>', 'default');
  }

  function renderIotaNamesMonthlySpark(series, opts) {
    if (!series || !series.length) return '';
    const lang = (opts && opts.lang) || 'en';
    const isDe = lang === 'de';
    const vp = getChartViewport(opts, {
      deskW: 420, deskH: 76, deskPadL: 4, deskPadR: 4, deskPadT: 8, deskPadB: 20,
      mobH: 108, mobPadL: 6, mobPadR: 6, mobPadT: 10, mobPadB: 24, mobInsetY: false
    });
    const w = vp.w;
    const h = vp.h;
    const padL = vp.padL;
    const padR = vp.padR;
    const padT = vp.padT;
    const padB = vp.padB;
    const plotW = vp.plotW;
    const plotH = vp.plotH;
    const maxV = Math.max.apply(null, series.map(function (r) { return Number(r.added || 0); }).concat([1]));
    const n = series.length;
    const gap = vp.mobile ? 3 : 4;
    const barW = Math.max(vp.mobile ? 6 : 8, (plotW - gap * (n - 1)) / n);
    let bars = '';
    const tickIdxs = vp.mobile
      ? pickMobileXTicks(n, function (idx) { return padL + idx * (barW + gap) + barW / 2; }, vp, 68)
      : [0, Math.min(5, n - 1), n - 1];
    const tickSet = {};
    tickIdxs.forEach(function (idx) { tickSet[idx] = true; });
    series.forEach(function (r, i) {
      const added = Number(r.added || 0);
      const bh = Math.max(added > 0 ? 3 : 1, (added / maxV) * plotH);
      const x = padL + i * (barW + gap);
      const cx = x + barW / 2;
      const y = padT + plotH - bh;
      const tipRows = [
        [isDe ? 'Neu registriert' : 'New Names', fmtInt(added), '#1E40AF'],
        [isDe ? 'Ziel-Updates' : 'Target Updates', fmtInt(r.target_set || 0), '#0F766E'],
        [isDe ? 'Reverse Lookups' : 'Reverse Lookups', fmtInt(r.reverse_set || 0), '#4A4A4A']
      ];
      bars +=
        '<g class="chart-hit tip-trigger" data-cx="' + cx.toFixed(1) + '" data-tip-title="' + escAttr(r.month_utc + ' · .iota Names') + '" data-tip-rows="' + escAttr(JSON.stringify(tipRows)) + '">' +
          '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + bh.toFixed(1) + '" fill="' + (added === maxV ? '#1E40AF' : '#5B7AC7') + '"/>' +
          '<rect x="' + x.toFixed(1) + '" y="' + padT + '" width="' + barW.toFixed(1) + '" height="' + plotH + '" fill="transparent"/>' +
          '<line class="chart-cursor-line" x1="' + cx.toFixed(1) + '" y1="' + padT + '" x2="' + cx.toFixed(1) + '" y2="' + (padT + plotH) + '" stroke="#000000" stroke-width="1" stroke-dasharray="2 2"/>' +
        '</g>';
      if (tickSet[i]) {
        const lbl = vp.mobile ? fmtYmLabel(r.month_utc, lang) : String(r.month_utc).slice(5);
        bars += vp.mobile
          ? svgEdgeSafeXTick(cx, h - 6, lbl, vp, { fill: '#737373' })
          : '<text x="' + cx.toFixed(1) + '" y="' + (h - 5) + '" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="9" fill="#737373">' + escText(lbl) + '</text>';
      }
    });
    return (
      '<svg class="chart-svg iota-names-spark-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="IOTA Names monthly registrations">' +
        '<line x1="' + padL + '" y1="' + (padT + plotH) + '" x2="' + (w - padR) + '" y2="' + (padT + plotH) + '" stroke="#000000" stroke-width="1"/>' +
        bars +
      '</svg>'
    );
  }

  global.IOTA_CHARTS = {
    isMobileViewport: isMobileViewport,
    getChartBp: getChartBp,
    getChartViewport: getChartViewport,
    niceCeilingDiv3: niceCeilingDiv3,
    fmtIotaCompact: fmtIotaCompact,
    formatDateWithWeekday: formatDateWithWeekday,
    formatDateWithWeekdayShort: formatDateWithWeekdayShort,
    renderKpiSparkline: renderKpiSparkline,
    renderKpiNetflowSparkline: renderKpiNetflowSparkline,
    renderInlineSparkline: renderInlineSparkline,
    renderSignalVsNoiseChart: renderSignalVsNoiseChart,
    renderRealWorldDonutChart: renderRealWorldDonutChart,
    renderEntityDailyChart: renderEntityDailyChart,
    renderExchangeNetflowChart: renderExchangeNetflowChart,
    renderMirrorFlowBar: renderMirrorFlowBar,
    renderWhaleFlowChart: renderWhaleFlowChart,
    renderWalletTrajectoryChart: renderWalletTrajectoryChart,
    renderRealMarketsForensicsChart: renderRealMarketsForensicsChart,
    renderRealYieldExplainerChart: renderRealYieldExplainerChart,
    renderEpochBurnChart: renderEpochBurnChart,
    renderStorageFundChart: renderStorageFundChart,
    renderValidatorHistoryChart: renderValidatorHistoryChart,
    renderCombinedTvlChart: renderCombinedTvlChart,
    renderRealMarketsVaultChart: renderRealMarketsVaultChart,
    renderHistoricalTvlChart: renderHistoricalTvlChart,
    renderRealWorldProjectionChart: renderRealWorldProjectionChart,
    renderUptimeBarcode: renderUptimeBarcode,
    renderEcosystemStackDiagram: renderEcosystemStackDiagram,
    renderAdoptionMomentumChart: renderAdoptionMomentumChart,
    renderBridgeNetflowChart: renderBridgeNetflowChart,
    renderNakamotoTrendChart: renderNakamotoTrendChart,
    renderVusdPegHistoryChart: renderVusdPegHistoryChart,
    renderAllTimeDexVolumeChart: renderAllTimeDexVolumeChart,
    renderRealMarketsCoinChart: renderRealMarketsCoinChart,
    renderLstExchangeRateChart: renderLstExchangeRateChart,
    renderIotaNamesExpirationChart: renderIotaNamesExpirationChart,
    renderGasPercentilesChart: renderGasPercentilesChart,
    renderFrameworksStackedChart: renderFrameworksStackedChart,
    renderSalusTradeTimelineChart: renderSalusTradeTimelineChart,
    HERO_BLUE_PALETTE: HERO_BLUE_PALETTE,
    computeHeroDonutArcs: computeHeroDonutArcs,
    renderHeroDayPieSvg: renderHeroDayPieSvg,
    getHeroActivitySeries: getHeroActivitySeries,
    renderCompactHeroChart: renderCompactHeroChart,
    renderHeroInteractiveChart: renderHeroInteractiveChart,
    renderHeroTelemetrySparkline: renderHeroTelemetrySparkline,
    renderIotaNamesMonthlySpark: renderIotaNamesMonthlySpark
  };
  global.IotaCharts = global.IOTA_CHARTS;
  global.IOTACharts = global.IOTA_CHARTS;
})(typeof window !== 'undefined' ? window : globalThis);
