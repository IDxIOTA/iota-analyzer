/* ============================================================================
 * IOTA Analyzer — Wave 8 Visual Proof Galleries:
 *   1. Otomorph Car Passport Gallery (French SIV + All 86 On-Chain CarNFTs)
 *   2. Orobo Company-Badged EU Digital Product Passport Gallery (EN 18223)
 *
 * File Ownership: otomorph-rails-hunter (strictly single-file module)
 * Exposes:
 *   window.IotaSw2.renderOtomorphGallery(container, snapshot, opts)
 *   window.IotaSw2.renderOroboGallery(container, snapshot, opts)
 *
 * Design & Proof Standards:
 *   - Refined Swiss Gallery 2.0: pure #FFFFFF, 0px corners, #EAEAEA hairlines,
 *     IBM Plex Sans + IBM Plex Mono (tabular-nums), Cobalt #1E40AF / Emerald
 *     #15803D / Ochre #B45309 accents.
 *   - Strictly whole IOTA units everywhere.
 *   - Strictly guarded hover (@media (hover: hover) and (pointer: fine)).
 *   - Mobile Gates G1-G7: >= 16px inputs, >= 10.5px badges/micro-text,
 *     scroll-safe tap gate (|dx| < 8 && |dy| < 8), overflowX === 0 at 360/390px.
 *   - Zero broken images: IPFS URL sanitizer + zero-flicker SVG silhouette mat.
 *   - Delegates clickable proof modals to window.IotaSw2.openProofCard(cardData)
 *     with a graceful self-contained fallback when mounted standalone.
 * ============================================================================ */
(function (global) {
  "use strict";

  var SW2 = (global.IotaSw2 = global.IotaSw2 || {});

  /* ---- Core Formatters & Safe Escaping ---- */
  function esc(v) {
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function num(v) {
    if (typeof v === "number" && isFinite(v)) return v;
    if (typeof v === "string") {
      var cleaned = v.replace(/,/g, "").trim();
      if (!cleaned) return null;
      var parsed = Number(cleaned);
      if (isFinite(parsed)) return parsed;
    }
    return null;
  }

  function fmtInt(v) {
    var n = num(v);
    if (n === null) return "—";
    return Math.round(n).toLocaleString("en-US");
  }

  function fmtDec(v, d) {
    var n = num(v);
    if (n === null) return "—";
    return n.toLocaleString("en-US", {
      minimumFractionDigits: d,
      maximumFractionDigits: d,
    });
  }

  function fmtIota(v, dec) {
    var n = num(v);
    if (n === null) return "—";
    var places = typeof dec === "number" ? dec : n >= 100 ? 1 : 2;
    return fmtDec(n, places) + " IOTA";
  }

  function shortHex(h, head, tail) {
    var s = String(h || "").trim();
    if (!s) return "—";
    var a = head || 10;
    var b = tail || 6;
    if (s.length <= a + b + 3) return s;
    return s.slice(0, a) + "…" + s.slice(-b);
  }

  function termBtn(key, label) {
    if (typeof SW2.termHtml === "function") {
      return SW2.termHtml(key, label);
    }
    return esc(label);
  }

  function sanitizeIpfsUrl(rawImg, imgUrl) {
    if (typeof navigator !== "undefined" && navigator.onLine === false) return "";
    var raw = String(rawImg || "").trim();
    var u = String(imgUrl || raw || "").trim();
    if (!u) return "";
    // Skip dead Apr/May legacy Web3.Storage placeholder URLs (403/timeout); Swiss SVG silhouette renders cleanly
    if (/\.ipfs\.w3s\.link/i.test(raw) || /\.ipfs\.w3s\.link/i.test(u)) {
      return "";
    }
    if (raw.indexOf("ipfs://") === 0) {
      var cid0 = raw.slice(7).replace(/^ipfs\//i, "").replace(/^\/+/, "");
      return cid0 ? "https://ipfs.filebase.io/ipfs/" + cid0 : "";
    }
    // Rewrite ipfs.io / dweb.link / pinata gateways to CORP-permissive Filebase gateway (Otomorph pins on Filebase)
    var gwMatch = u.match(/^https?:\/\/(?:ipfs\.io|dweb\.link|gateway\.pinata\.cloud|w3s\.link)\/ipfs\/(.+)$/i);
    if (gwMatch && gwMatch[1]) {
      var rest = gwMatch[1].replace(/^\/+/, "");
      if (/^bafybei/i.test(rest)) return "";
      return "https://ipfs.filebase.io/ipfs/" + rest;
    }
    if (/^https?:\/\/[^/]*myfilebase\.com\/ipfs\//i.test(u) || /^https?:\/\/ipfs\.filebase\.io\/ipfs\//i.test(u)) {
      return u;
    }
    if (/^https?:\/\//i.test(u)) {
      return u;
    }
    return "";
  }

  /* ---- Scoped Swiss Gallery 2.0 Styles (Idempotent, Strictly Guarded) ---- */
  function ensureGalleryCss() {
    if (typeof document === "undefined" || document.getElementById("sw2-oo-gallery-css")) {
      return;
    }
    var style = document.createElement("style");
    style.id = "sw2-oo-gallery-css";
    style.textContent = [
      ".sw2-oo-grid {",
      "  display: grid;",
      "  grid-template-columns: repeat(auto-fill, minmax(248px, 1fr));",
      "  gap: 14px;",
      "  margin: 14px 0 18px;",
      "}",
      ".sw2-oo-grid--companies {",
      "  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));",
      "}",
      ".sw2-oo-card {",
      "  appearance: none;",
      "  -webkit-appearance: none;",
      "  display: flex;",
      "  flex-direction: column;",
      "  align-items: stretch;",
      "  text-align: left;",
      "  width: 100%;",
      "  min-width: 0;",
      "  padding: 0;",
      "  margin: 0;",
      "  background: #ffffff;",
      "  border: 1px solid #eaeaea;",
      "  border-radius: 0;",
      "  color: #1e293b;",
      "  font-family: var(--sw2-font-sans, 'IBM Plex Sans', system-ui, sans-serif);",
      "  cursor: pointer;",
      "  transition: border-color 140ms ease, background-color 140ms ease;",
      "  touch-action: manipulation;",
      "}",
      ".sw2-oo-card--demo {",
      "  border-top: 2px solid #b45309;",
      "}",
      ".sw2-oo-card--siv {",
      "  border-top: 2px solid #15803d;",
      "}",
      ".sw2-oo-card--industrial {",
      "  border-top: 2px solid #1e40af;",
      "}",
      ".sw2-oo-card:focus-visible {",
      "  outline: 2px solid #1e40af;",
      "  outline-offset: 2px;",
      "}",
      ".sw2-oo-card-top {",
      "  display: flex;",
      "  justify-content: space-between;",
      "  align-items: center;",
      "  gap: 8px;",
      "  padding: 9px 12px 8px;",
      "  border-bottom: 1px solid #f1f5f9;",
      "  min-width: 0;",
      "}",
      ".sw2-oo-tag {",
      "  display: inline-flex;",
      "  align-items: center;",
      "  gap: 4px;",
      "  font-family: var(--sw2-font-mono, 'IBM Plex Mono', monospace);",
      "  font-size: 10.5px;",
      "  font-weight: 600;",
      "  letter-spacing: 0.04em;",
      "  text-transform: uppercase;",
      "  padding: 2px 6px;",
      "  border-radius: 0;",
      "  border: 1px solid #d4d4d8;",
      "  background: #ffffff;",
      "  color: #475569;",
      "  white-space: nowrap;",
      "  line-height: 1.25;",
      "}",
      ".sw2-oo-tag--siv {",
      "  border-color: #16a34a;",
      "  color: #15803d;",
      "  background: rgba(21, 128, 61, 0.07);",
      "}",
      ".sw2-oo-tag--cobalt {",
      "  border-color: #1e40af;",
      "  color: #1e40af;",
      "  background: rgba(30, 64, 175, 0.06);",
      "}",
      ".sw2-oo-tag--demo {",
      "  border-color: #d97706;",
      "  color: #92400e;",
      "  background: rgba(180, 83, 9, 0.08);",
      "}",
      ".sw2-oo-meta-right {",
      "  font-family: var(--sw2-font-mono, 'IBM Plex Mono', monospace);",
      "  font-variant-numeric: tabular-nums;",
      "  font-size: 11px;",
      "  font-weight: 600;",
      "  color: #475569;",
      "  white-space: nowrap;",
      "}",
      ".sw2-oo-media {",
      "  position: relative;",
      "  height: 148px;",
      "  width: 100%;",
      "  background: #f8fafc;",
      "  border-bottom: 1px solid #eaeaea;",
      "  overflow: hidden;",
      "  display: flex;",
      "  align-items: center;",
      "  justify-content: center;",
      "}",
      ".sw2-oo-media--company {",
      "  height: 112px;",
      "}",
      ".sw2-oo-silhouette {",
      "  width: 100%;",
      "  height: 100%;",
      "  display: flex;",
      "  align-items: center;",
      "  justify-content: center;",
      "  padding: 16px 20px;",
      "  box-sizing: border-box;",
      "}",
      ".sw2-oo-silhouette svg {",
      "  width: 100%;",
      "  max-width: 176px;",
      "  height: auto;",
      "  max-height: 88px;",
      "  display: block;",
      "}",
      ".sw2-oo-monogram {",
      "  position: absolute;",
      "  top: 10px;",
      "  left: 10px;",
      "  z-index: 2;",
      "  display: inline-flex;",
      "  align-items: center;",
      "  justify-content: center;",
      "  min-width: 38px;",
      "  height: 24px;",
      "  padding: 0 7px;",
      "  background: #ffffff;",
      "  border: 1px solid #0f172a;",
      "  border-radius: 0;",
      "  font-family: var(--sw2-font-mono, 'IBM Plex Mono', monospace);",
      "  font-size: 11px;",
      "  font-weight: 700;",
      "  letter-spacing: 0.06em;",
      "  color: #0f172a;",
      "  line-height: 1;",
      "}",
      ".sw2-oo-media-pill {",
      "  position: absolute;",
      "  right: 8px;",
      "  bottom: 8px;",
      "  z-index: 3;",
      "  padding: 2px 6px;",
      "  background: rgba(255, 255, 255, 0.92);",
      "  border: 1px solid #d4d4d8;",
      "  font-family: var(--sw2-font-mono, 'IBM Plex Mono', monospace);",
      "  font-size: 10.5px;",
      "  font-weight: 600;",
      "  letter-spacing: 0.04em;",
      "  color: #475569;",
      "  line-height: 1.2;",
      "}",
      ".sw2-oo-car-img {",
      "  position: absolute;",
      "  inset: 0;",
      "  width: 100%;",
      "  height: 100%;",
      "  object-fit: cover;",
      "  object-position: center;",
      "  z-index: 1;",
      "  opacity: 0;",
      "  transition: opacity 120ms ease;",
      "}",
      ".sw2-oo-car-img.is-loaded {",
      "  opacity: 1;",
      "}",
      ".sw2-oo-car-img.is-failed {",
      "  display: none !important;",
      "}",
      ".sw2-oo-body {",
      "  padding: 12px 12px 11px;",
      "  display: flex;",
      "  flex-direction: column;",
      "  gap: 6px;",
      "  flex: 1 1 auto;",
      "  min-width: 0;",
      "}",
      ".sw2-oo-title {",
      "  font-size: 14.5px;",
      "  font-weight: 700;",
      "  color: #0f172a;",
      "  line-height: 1.28;",
      "  letter-spacing: -0.01em;",
      "  overflow-wrap: anywhere;",
      "}",
      ".sw2-oo-sub {",
      "  font-size: 12.5px;",
      "  color: #475569;",
      "  line-height: 1.4;",
      "  overflow-wrap: anywhere;",
      "}",
      ".sw2-oo-spec {",
      "  font-family: var(--sw2-font-mono, 'IBM Plex Mono', monospace);",
      "  font-variant-numeric: tabular-nums;",
      "  font-size: 12px;",
      "  font-weight: 600;",
      "  color: #0f172a;",
      "  line-height: 1.35;",
      "}",
      ".sw2-oo-foot {",
      "  margin-top: auto;",
      "  padding-top: 8px;",
      "  border-top: 1px solid #f1f5f9;",
      "  display: flex;",
      "  justify-content: space-between;",
      "  align-items: center;",
      "  gap: 8px;",
      "  font-family: var(--sw2-font-mono, 'IBM Plex Mono', monospace);",
      "  font-size: 11px;",
      "  color: #64748b;",
      "}",
      ".sw2-oo-cta {",
      "  color: #1e40af;",
      "  font-weight: 600;",
      "  white-space: nowrap;",
      "}",
      ".sw2-oo-more-row {",
      "  display: flex;",
      "  justify-content: space-between;",
      "  align-items: center;",
      "  flex-wrap: wrap;",
      "  gap: 10px;",
      "  padding: 10px 0 14px;",
      "  border-top: 1px solid #eaeaea;",
      "}",
      ".sw2-oo-subhead {",
      "  display: flex;",
      "  justify-content: space-between;",
      "  align-items: baseline;",
      "  flex-wrap: wrap;",
      "  gap: 8px;",
      "  margin: 18px 0 10px;",
      "  padding-bottom: 6px;",
      "  border-bottom: 1px solid #eaeaea;",
      "}",
      ".sw2-oo-samples {",
      "  display: grid;",
      "  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));",
      "  gap: 10px;",
      "  margin-bottom: 16px;",
      "}",
      ".sw2-oo-sample-btn {",
      "  appearance: none;",
      "  -webkit-appearance: none;",
      "  width: 100%;",
      "  min-width: 0;",
      "  text-align: left;",
      "  background: #ffffff;",
      "  border: 1px solid #eaeaea;",
      "  border-radius: 0;",
      "  padding: 10px 12px;",
      "  cursor: pointer;",
      "  display: flex;",
      "  flex-direction: column;",
      "  gap: 4px;",
      "  color: #1e293b;",
      "  font-family: var(--sw2-font-sans, 'IBM Plex Sans', system-ui, sans-serif);",
      "  transition: border-color 140ms ease, background-color 140ms ease;",
      "  touch-action: manipulation;",
      "}",
      ".sw2-oo-sample-btn:focus-visible {",
      "  outline: 2px solid #1e40af;",
      "  outline-offset: 2px;",
      "}",
      ".sw2-oo-sample-top {",
      "  display: flex;",
      "  justify-content: space-between;",
      "  align-items: center;",
      "  gap: 8px;",
      "}",
      ".sw2-oo-sample-title {",
      "  font-size: 13px;",
      "  font-weight: 700;",
      "  color: #0f172a;",
      "  overflow-wrap: anywhere;",
      "}",
      ".sw2-oo-sample-meta {",
      "  font-family: var(--sw2-font-mono, 'IBM Plex Mono', monospace);",
      "  font-variant-numeric: tabular-nums;",
      "  font-size: 11px;",
      "  color: #475569;",
      "  overflow-wrap: anywhere;",
      "}",
      ".sw2-oo-privacy-grid {",
      "  display: grid;",
      "  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));",
      "  gap: 12px;",
      "  margin-top: 10px;",
      "}",
      "/* Fallback modal when proof_cards.js is not loaded standalone */",
      ".sw2-oo-fb-scrim {",
      "  position: fixed;",
      "  inset: 0;",
      "  z-index: 980;",
      "  background: rgba(15, 23, 42, 0.36);",
      "  display: flex;",
      "  align-items: center;",
      "  justify-content: center;",
      "  padding: 16px;",
      "}",
      ".sw2-oo-fb-dialog {",
      "  width: 100%;",
      "  max-width: 540px;",
      "  max-height: 86dvh;",
      "  overflow-y: auto;",
      "  background: #ffffff;",
      "  border: 1px solid #0f172a;",
      "  border-top: 3px solid #1e40af;",
      "  border-radius: 0;",
      "  padding: 18px 20px;",
      "  color: #0f172a;",
      "  font-family: var(--sw2-font-sans, 'IBM Plex Sans', system-ui, sans-serif);",
      "}",
      ".sw2-oo-fb-head {",
      "  display: flex;",
      "  justify-content: space-between;",
      "  align-items: flex-start;",
      "  gap: 12px;",
      "  padding-bottom: 10px;",
      "  border-bottom: 1px solid #eaeaea;",
      "}",
      ".sw2-oo-fb-close {",
      "  appearance: none;",
      "  background: #ffffff;",
      "  border: 1px solid #d4d4d8;",
      "  border-radius: 0;",
      "  min-width: 36px;",
      "  min-height: 36px;",
      "  font-size: 18px;",
      "  cursor: pointer;",
      "  color: #0f172a;",
      "}",
      ".sw2-oo-fb-rows {",
      "  margin: 12px 0;",
      "  border-top: 1px solid #eaeaea;",
      "}",
      ".sw2-oo-fb-row {",
      "  display: flex;",
      "  justify-content: space-between;",
      "  gap: 12px;",
      "  padding: 7px 0;",
      "  border-bottom: 1px solid #f1f5f9;",
      "  font-size: 12.5px;",
      "}",
      ".sw2-oo-fb-links {",
      "  display: flex;",
      "  flex-wrap: wrap;",
      "  gap: 8px;",
      "  margin-top: 12px;",
      "}",
      ".sw2-oo-fb-link {",
      "  display: inline-flex;",
      "  align-items: center;",
      "  padding: 8px 12px;",
      "  min-height: 38px;",
      "  border: 1px solid #1e40af;",
      "  color: #1e40af;",
      "  text-decoration: none;",
      "  font-size: 12.5px;",
      "  font-weight: 600;",
      "  border-radius: 0;",
      "}",
      ".sw2-oo-fb-link--primary {",
      "  background: #1e40af;",
      "  color: #ffffff;",
      "}",
      "@media (hover: hover) and (pointer: fine) {",
      "  .sw2-oo-card:hover {",
      "    border-color: #1e40af;",
      "    background: #fcfdff;",
      "  }",
      "  .sw2-oo-sample-btn:hover {",
      "    border-color: #1e40af;",
      "    background: #f8fafc;",
      "  }",
      "}",
      "@media (max-width: 640px) {",
      "  .sw2-oo-grid,",
      "  .sw2-oo-grid--companies,",
      "  .sw2-oo-samples {",
      "    grid-template-columns: minmax(0, 1fr);",
      "    gap: 10px;",
      "  }",
      "  .sw2-oo-media {",
      "    height: 136px;",
      "  }",
      "  .sw2-oo-media--company {",
      "    height: 104px;",
      "  }",
      "  .sw2-oo-tag,",
      "  .sw2-oo-media-pill {",
      "    font-size: 10.5px;",
      "  }",
      "  .sw2-oo-fb-scrim {",
      "    align-items: flex-end;",
      "    padding: 0;",
      "  }",
      "  .sw2-oo-fb-dialog {",
      "    max-width: 100%;",
      "    border-left: none;",
      "    border-right: none;",
      "    border-bottom: none;",
      "    padding: 16px 16px calc(18px + env(safe-area-inset-bottom, 0px));",
      "  }",
      "  .sw2-oo-fb-close {",
      "    min-width: 44px;",
      "    min-height: 44px;",
      "  }",
      "}",
    ].join("\n");
    document.head.appendChild(style);
  }

  /* ---- Architectural Swiss Line-Art Silhouettes (Zero SVG <text>, Gate G2 Safe) ---- */
  function silhouetteSvg(kind, accent) {
    var stroke = accent || "#1e40af";
    var fillSoft = "rgba(30, 64, 175, 0.06)";
    if (stroke === "#15803d") fillSoft = "rgba(21, 128, 61, 0.07)";
    if (stroke === "#b45309") fillSoft = "rgba(180, 83, 9, 0.07)";

    switch (kind) {
      case "car_van":
        return (
          '<svg viewBox="0 0 180 84" fill="none" aria-hidden="true">' +
          '<path d="M16 60 L16 24 L118 24 L144 38 L164 44 L164 60 Z" fill="' + fillSoft + '" stroke="' + stroke + '" stroke-width="1.8" stroke-linejoin="miter"/>' +
          '<path d="M116 28 L138 40 L116 40 Z" fill="#ffffff" stroke="' + stroke + '" stroke-width="1.4"/>' +
          '<line x1="68" y1="24" x2="68" y2="60" stroke="' + stroke + '" stroke-width="1.2" stroke-dasharray="3 3"/>' +
          '<line x1="112" y1="24" x2="112" y2="60" stroke="' + stroke + '" stroke-width="1.2"/>' +
          '<circle cx="46" cy="62" r="11" fill="#ffffff" stroke="#0f172a" stroke-width="2"/>' +
          '<circle cx="46" cy="62" r="4" fill="' + stroke + '"/>' +
          '<circle cx="136" cy="62" r="11" fill="#ffffff" stroke="#0f172a" stroke-width="2"/>' +
          '<circle cx="136" cy="62" r="4" fill="' + stroke + '"/>' +
          '<line x1="10" y1="74" x2="170" y2="74" stroke="#cbd5e1" stroke-width="1.2"/>' +
          "</svg>"
        );
      case "car_suv":
        return (
          '<svg viewBox="0 0 180 84" fill="none" aria-hidden="true">' +
          '<path d="M22 58 L26 38 L46 24 L112 24 L136 39 L160 44 L160 58 Z" fill="' + fillSoft + '" stroke="' + stroke + '" stroke-width="1.8" stroke-linejoin="miter"/>' +
          '<path d="M50 29 L82 29 L82 40 L37 40 Z" fill="#ffffff" stroke="' + stroke + '" stroke-width="1.3"/>' +
          '<path d="M88 29 L110 29 L126 40 L88 40 Z" fill="#ffffff" stroke="' + stroke + '" stroke-width="1.3"/>' +
          '<circle cx="49" cy="60" r="12" fill="#ffffff" stroke="#0f172a" stroke-width="2"/>' +
          '<circle cx="49" cy="60" r="4.5" fill="' + stroke + '"/>' +
          '<circle cx="133" cy="60" r="12" fill="#ffffff" stroke="#0f172a" stroke-width="2"/>' +
          '<circle cx="133" cy="60" r="4.5" fill="' + stroke + '"/>' +
          '<line x1="12" y1="73" x2="168" y2="73" stroke="#cbd5e1" stroke-width="1.2"/>' +
          "</svg>"
        );
      case "car_compact":
        return (
          '<svg viewBox="0 0 180 84" fill="none" aria-hidden="true">' +
          '<path d="M28 59 L34 38 L58 26 L108 26 L132 41 L154 45 L154 59 Z" fill="' + fillSoft + '" stroke="' + stroke + '" stroke-width="1.8" stroke-linejoin="miter"/>' +
          '<path d="M60 31 L84 31 L84 42 L44 42 Z" fill="#ffffff" stroke="' + stroke + '" stroke-width="1.3"/>' +
          '<path d="M89 31 L106 31 L122 42 L89 42 Z" fill="#ffffff" stroke="' + stroke + '" stroke-width="1.3"/>' +
          '<circle cx="54" cy="61" r="10.5" fill="#ffffff" stroke="#0f172a" stroke-width="2"/>' +
          '<circle cx="54" cy="61" r="4" fill="' + stroke + '"/>' +
          '<circle cx="128" cy="61" r="10.5" fill="#ffffff" stroke="#0f172a" stroke-width="2"/>' +
          '<circle cx="128" cy="61" r="4" fill="' + stroke + '"/>' +
          '<line x1="14" y1="73" x2="166" y2="73" stroke="#cbd5e1" stroke-width="1.2"/>' +
          "</svg>"
        );
      case "ev_bus":
        return (
          '<svg viewBox="0 0 180 84" fill="none" aria-hidden="true">' +
          '<rect x="14" y="20" width="152" height="42" fill="' + fillSoft + '" stroke="' + stroke + '" stroke-width="1.8"/>' +
          '<rect x="22" y="26" width="26" height="16" fill="#ffffff" stroke="' + stroke + '" stroke-width="1.3"/>' +
          '<rect x="54" y="26" width="26" height="16" fill="#ffffff" stroke="' + stroke + '" stroke-width="1.3"/>' +
          '<rect x="86" y="26" width="26" height="16" fill="#ffffff" stroke="' + stroke + '" stroke-width="1.3"/>' +
          '<rect x="118" y="26" width="22" height="16" fill="#ffffff" stroke="' + stroke + '" stroke-width="1.3"/>' +
          '<rect x="146" y="26" width="14" height="22" fill="#ffffff" stroke="' + stroke + '" stroke-width="1.3"/>' +
          '<rect x="36" y="14" width="66" height="6" fill="' + stroke + '"/>' +
          '<circle cx="44" cy="64" r="10" fill="#ffffff" stroke="#0f172a" stroke-width="2"/>' +
          '<circle cx="44" cy="64" r="3.8" fill="' + stroke + '"/>' +
          '<circle cx="136" cy="64" r="10" fill="#ffffff" stroke="#0f172a" stroke-width="2"/>' +
          '<circle cx="136" cy="64" r="3.8" fill="' + stroke + '"/>' +
          '<line x1="8" y1="75" x2="172" y2="75" stroke="#cbd5e1" stroke-width="1.2"/>' +
          "</svg>"
        );
      case "mobile_crane":
        return (
          '<svg viewBox="0 0 180 84" fill="none" aria-hidden="true">' +
          '<line x1="48" y1="46" x2="146" y2="12" stroke="' + stroke + '" stroke-width="3.2"/>' +
          '<line x1="146" y1="12" x2="146" y2="34" stroke="#0f172a" stroke-width="1.4" stroke-dasharray="3 2"/>' +
          '<path d="M142 34 L150 34 L148 40 L144 40 Z" fill="' + stroke + '"/>' +
          '<rect x="20" y="44" width="112" height="18" fill="' + fillSoft + '" stroke="' + stroke + '" stroke-width="1.8"/>' +
          '<rect x="104" y="30" width="28" height="14" fill="#ffffff" stroke="' + stroke + '" stroke-width="1.6"/>' +
          '<circle cx="38" cy="64" r="9.5" fill="#ffffff" stroke="#0f172a" stroke-width="2"/>' +
          '<circle cx="72" cy="64" r="9.5" fill="#ffffff" stroke="#0f172a" stroke-width="2"/>' +
          '<circle cx="114" cy="64" r="9.5" fill="#ffffff" stroke="#0f172a" stroke-width="2"/>' +
          '<line x1="10" y1="75" x2="170" y2="75" stroke="#cbd5e1" stroke-width="1.2"/>' +
          "</svg>"
        );
      case "ev_battery":
        return (
          '<svg viewBox="0 0 180 84" fill="none" aria-hidden="true">' +
          '<rect x="34" y="22" width="106" height="44" fill="' + fillSoft + '" stroke="' + stroke + '" stroke-width="2"/>' +
          '<rect x="140" y="35" width="8" height="18" fill="' + stroke + '"/>' +
          '<rect x="44" y="30" width="18" height="28" fill="#ffffff" stroke="' + stroke + '" stroke-width="1.4"/>' +
          '<rect x="68" y="30" width="18" height="28" fill="#ffffff" stroke="' + stroke + '" stroke-width="1.4"/>' +
          '<rect x="92" y="30" width="18" height="28" fill="#ffffff" stroke="' + stroke + '" stroke-width="1.4"/>' +
          '<path d="M124 31 L117 45 L123 45 L120 57 L131 42 L125 42 Z" fill="' + stroke + '"/>' +
          '<line x1="20" y1="74" x2="160" y2="74" stroke="#cbd5e1" stroke-width="1.2"/>' +
          "</svg>"
        );
      case "eyewear":
        return (
          '<svg viewBox="0 0 180 84" fill="none" aria-hidden="true">' +
          '<rect x="26" y="26" width="52" height="30" fill="' + fillSoft + '" stroke="' + stroke + '" stroke-width="2"/>' +
          '<rect x="102" y="26" width="52" height="30" fill="' + fillSoft + '" stroke="' + stroke + '" stroke-width="2"/>' +
          '<line x1="78" y1="36" x2="102" y2="36" stroke="#0f172a" stroke-width="2.2"/>' +
          '<line x1="14" y1="34" x2="26" y2="34" stroke="#0f172a" stroke-width="2"/>' +
          '<line x1="154" y1="34" x2="166" y2="34" stroke="#0f172a" stroke-width="2"/>' +
          '<line x1="34" y1="48" x2="54" y2="32" stroke="' + stroke + '" stroke-width="1.3" opacity="0.65"/>' +
          '<line x1="110" y1="48" x2="130" y2="32" stroke="' + stroke + '" stroke-width="1.3" opacity="0.65"/>' +
          "</svg>"
        );
      case "ceramic_tile":
        return (
          '<svg viewBox="0 0 180 84" fill="none" aria-hidden="true">' +
          '<rect x="44" y="16" width="44" height="24" fill="' + fillSoft + '" stroke="' + stroke + '" stroke-width="1.8"/>' +
          '<rect x="92" y="16" width="44" height="24" fill="#ffffff" stroke="' + stroke + '" stroke-width="1.8"/>' +
          '<rect x="44" y="44" width="44" height="24" fill="#ffffff" stroke="' + stroke + '" stroke-width="1.8"/>' +
          '<rect x="92" y="44" width="44" height="24" fill="' + fillSoft + '" stroke="' + stroke + '" stroke-width="1.8"/>' +
          '<line x1="50" y1="28" x2="82" y2="28" stroke="' + stroke + '" stroke-width="1.1" stroke-dasharray="3 3"/>' +
          '<line x1="98" y1="56" x2="130" y2="56" stroke="' + stroke + '" stroke-width="1.1" stroke-dasharray="3 3"/>' +
          "</svg>"
        );
      case "car_sedan":
      default:
        return (
          '<svg viewBox="0 0 180 84" fill="none" aria-hidden="true">' +
          '<path d="M18 59 L22 44 L48 40 L68 26 L116 26 L138 41 L162 45 L162 59 Z" fill="' + fillSoft + '" stroke="' + stroke + '" stroke-width="1.8" stroke-linejoin="miter"/>' +
          '<path d="M70 30 L92 30 L92 41 L55 41 Z" fill="#ffffff" stroke="' + stroke + '" stroke-width="1.3"/>' +
          '<path d="M97 30 L114 30 L130 41 L97 41 Z" fill="#ffffff" stroke="' + stroke + '" stroke-width="1.3"/>' +
          '<circle cx="48" cy="61" r="11" fill="#ffffff" stroke="#0f172a" stroke-width="2"/>' +
          '<circle cx="48" cy="61" r="4" fill="' + stroke + '"/>' +
          '<circle cx="134" cy="61" r="11" fill="#ffffff" stroke="#0f172a" stroke-width="2"/>' +
          '<circle cx="134" cy="61" r="4" fill="' + stroke + '"/>' +
          '<line x1="10" y1="73" x2="170" y2="73" stroke="#cbd5e1" stroke-width="1.2"/>' +
          "</svg>"
        );
    }
  }

  /* ---- Unified Proof Card Launcher (Delegates to proof_cards.js with Fallback) ---- */
  function openCard(cardData, triggerEl) {
    if (typeof SW2.openProofCard === "function") {
      SW2.openProofCard(cardData, triggerEl);
      return;
    }
    // Lightweight standalone fallback dialog (only when proof_cards.js is absent)
    if (typeof document === "undefined") return;
    var existing = document.getElementById("sw2-oo-fallback-modal");
    if (existing && existing.parentNode) existing.parentNode.removeChild(existing);

    var scrim = document.createElement("div");
    scrim.id = "sw2-oo-fallback-modal";
    scrim.className = "sw2-oo-fb-scrim";
    scrim.setAttribute("role", "dialog");
    scrim.setAttribute("aria-modal", "true");
    scrim.setAttribute("aria-label", cardData.title || "Proof Card");

    var rowsHtml = (cardData.fields || [])
      .map(function (f) {
        return (
          '<div class="sw2-oo-fb-row">' +
          '<span style="color:#64748b;">' + esc(f.label) + "</span>" +
          '<span style="text-align:right;font-weight:600;overflow-wrap:anywhere;' +
          (f.mono ? "font-family:var(--sw2-font-mono,'IBM Plex Mono',monospace);font-size:11.5px;" : "") +
          '">' + esc(f.value) + "</span>" +
          "</div>"
        );
      })
      .join("");

    var linksHtml = (cardData.links || [])
      .map(function (l) {
        return (
          '<a class="sw2-oo-fb-link' + (l.primary ? " sw2-oo-fb-link--primary" : "") + '" href="' +
          esc(l.url) + '" target="_blank" rel="noopener noreferrer">' + esc(l.label) + "</a>"
        );
      })
      .join("");

    scrim.innerHTML =
      '<div class="sw2-oo-fb-dialog">' +
      '<div class="sw2-oo-fb-head">' +
      "<div>" +
      '<div class="sw2-oo-tag ' + (cardData.isDemo ? "sw2-oo-tag--demo" : "sw2-oo-tag--siv") + '" style="margin-bottom:6px;">' +
      esc(cardData.provenanceLabel || cardData.categoryBadge || "ON-CHAIN PROOF") +
      "</div>" +
      '<div style="font-size:17px;font-weight:700;line-height:1.25;">' + esc(cardData.title) + "</div>" +
      (cardData.subtitle ? '<div style="font-size:13px;color:#475569;margin-top:3px;">' + esc(cardData.subtitle) + "</div>" : "") +
      "</div>" +
      '<button type="button" class="sw2-oo-fb-close" aria-label="Close proof card">&times;</button>' +
      "</div>" +
      '<div class="sw2-oo-fb-rows">' + rowsHtml + "</div>" +
      (cardData.privacyNote
        ? '<div class="sw2-note-bar ' + (cardData.isDemo ? "sw2-note-bar--warn" : "sw2-note-bar--privacy") + '">' + esc(cardData.privacyNote) + "</div>"
        : "") +
      (linksHtml ? '<div class="sw2-oo-fb-links">' + linksHtml + "</div>" : "") +
      "</div>";

    function closeFb() {
      if (scrim.parentNode) scrim.parentNode.removeChild(scrim);
      document.removeEventListener("keydown", onKey);
    }
    function onKey(ev) {
      if (ev.key === "Escape") closeFb();
    }
    scrim.addEventListener("click", function (ev) {
      if (ev.target === scrim || (ev.target && ev.target.closest && ev.target.closest(".sw2-oo-fb-close"))) {
        closeFb();
      }
    });
    document.addEventListener("keydown", onKey);
    document.body.appendChild(scrim);
  }

  /* ---- Scroll-Safe Tap Binder (Prevents Accidental Mobile Opens While Scrolling) ---- */
  function bindScrollSafeCards(rootEl, selector, attrName, onActivate) {
    var downPos = null;
    rootEl.addEventListener("pointerdown", function (ev) {
      downPos = { x: ev.clientX, y: ev.clientY, pointerType: ev.pointerType };
    });
    rootEl.addEventListener("click", function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest(selector) : null;
      if (!btn) return;
      if (downPos && downPos.pointerType === "touch") {
        var dx = Math.abs(ev.clientX - downPos.x);
        var dy = Math.abs(ev.clientY - downPos.y);
        if (dx >= 8 || dy >= 8) {
          downPos = null;
          return;
        }
      }
      downPos = null;
      var id = btn.getAttribute(attrName);
      if (id) onActivate(id, btn);
    });
  }

  /* ==========================================================================
   * PART 1 — OTOMORPH CAR PASSPORT VISUAL GALLERY
   * ========================================================================== */

  var BRAND_MONOGRAMS = {
    MERCEDES: "MB",
    PEUGEOT: "PEU",
    RENAULT: "REN",
    CITROEN: "CIT",
    BMW: "BMW",
    MINI: "MINI",
    FIAT: "FIAT",
    OPEL: "OPEL",
    KIA: "KIA",
    FORD: "FORD",
    PORSCHE: "POR",
    DACIA: "DAC",
    NISSAN: "NIS",
    AUDI: "AUD",
    VOLKSWAGEN: "VW",
    LUCID: "LUC",
    TESLA: "TSL",
    RIVIAN: "RIV",
    BYD: "BYD",
    XPENG: "XPG",
  };

  function getBrandMonogram(brand) {
    var u = String(brand || "").trim().toUpperCase();
    if (BRAND_MONOGRAMS[u]) return BRAND_MONOGRAMS[u];
    return u.replace(/[^A-Z0-9]/g, "").slice(0, 4) || "CAR";
  }

  function inferCarBodyKind(brand, model) {
    var m = (String(brand || "") + " " + String(model || "")).toUpperCase();
    if (/(SPRINTER|FOURGON|JUMPY|CYBERTRUCK|TRAFIC|MASTER|KANGOO|BERLINGO)/.test(m)) return "car_van";
    if (/(5008|3008|SPORTAGE|SCENIC|CAPTUR|SYMBIOZ|CAYENNE|DUSTER|T-ROC|TROC|ARIYA|G9|R2|GRAVITY|IX3|SUV|QASHQAI)/.test(m)) return "car_suv";
    if (/(500|C1|CLIO|208|206|MINI|FIESTA|R5|A1|TWINGO|CORSA|POLO)/.test(m)) return "car_compact";
    return "car_sedan";
  }

  function isRealSivHeuristic(c) {
    if (typeof c.is_siv_real === "boolean") return c.is_siv_real;
    var b = String(c.brand || "").trim();
    var m = String(c.model || "").trim();
    var vh = String(c.vin_hash_prefix || c.vin_hash || c.vin || "");
    if (!b || b !== b.toUpperCase()) return false;
    // Exclude 12x repeated internal dev Ford Fiesta 2019 86hp
    if (b === "FORD" && m.toUpperCase() === "FIESTA" && (vh.indexOf("931f2c16") === 0 || vh.indexOf("WF0JXX") === 0)) {
      return false;
    }
    // Exclude mixed-case manual model tests (BMW iX3, BYD Seal)
    if (/[a-z]/.test(m) && m.indexOf("Fourgon") === -1) return false;
    return true;
  }

  function isElectricFuel(fuel) {
    var f = String(fuel || "").toUpperCase();
    return f === "BEV" || f === "EV" || f === "MHEV" || f === "PHEV" || f === "HYBRID";
  }

  function formatFuelLabel(fuel, brand, model) {
    var f = String(fuel || "").toUpperCase();
    if (f === "BEV" || f === "EV") return "BEV · Electric";
    if (f === "MHEV") return "MHEV · Mild Hybrid";
    if (f === "ICE") return "ICE · Combustion";
    if (f === "UNKNOWN" && String(model || "").toUpperCase().indexOf("CAPTUR") !== -1) {
      return "Hybrid (SIV unmapped)";
    }
    return f || "Unknown";
  }

  // Exact Mainnet-verified fallback catalog (used ONLY if snapshot.json lacks car_passports[])
  var FALLBACK_OTOMORPH_CARS = [
    { object_id: "0x2f5dbbb66a901ee27c2afb46b462a8e3c7f5a5032663e75029f02f8571af90c2", brand: "RENAULT", model: "CLIO", year: 2009, fuel: "ICE", power_hp: 68, mileage_km: 50000, vin_hash_prefix: "33b87f7ca8ce96d6", image_url: "ipfs://QmViicQtWxeyrAGnThgiCSx96VF8Pg4246TJnxmAoR9AsL", mint_date: "2026-12-24", owner_short: "0xd97845…eda99", last_tc_status: "Pending", last_maintenance_date: "NA", is_siv_real: true },
    { object_id: "0xbb96ea9631632431d6fa1876f32597b8db6c063bdc5ef8f180c0933fbcb12318", brand: "CITROEN", model: "JUMPY", year: 2013, fuel: "ICE", power_hp: 128, mileage_km: 204730, vin_hash_prefix: "8e660cce595cc926", image_url: "ipfs://QmdNhJJj5E3CEQ49uHiG7oekeUQ6f13LKz6qamFniuDd5Q", mint_date: "2026-12-08", owner_short: "0x6bf4ed…8f10f", last_tc_status: "Pending", last_maintenance_date: "NA", is_siv_real: true },
    { object_id: "0xa77e96e0df791de5a2fb281b8daaf6a9ddc52d33d757c1e64f3ab3c93a7b2871", brand: "PEUGEOT", model: "206", year: 2002, fuel: "ICE", power_hp: 109, mileage_km: 235000, vin_hash_prefix: "eac1941697828178", image_url: "ipfs://QmS97Rh3VRyVSRzBkgaSmykVvwshT69C1nEfNT4huMfc4G", mint_date: "2026-12-08", owner_short: "0x92af38…b9dc9", last_tc_status: "Pending", last_maintenance_date: "NA", is_siv_real: true },
    { object_id: "0xedf8387272829c14f669a798df35a8c5400205cfb7d70b7341df0f3cb6623503", brand: "RENAULT", model: "SYMBIOZ", year: 2025, fuel: "MHEV", power_hp: 158, mileage_km: 32000, vin_hash_prefix: "0733e92b5af02e46", image_url: "ipfs://QmVZcf9i5rY6EHNXcZyyjyXGfoEEBZWDE44iwC649RizeQ", mint_date: "2026-11-29", owner_short: "0x65673d…10ea0", last_tc_status: "Pending", last_maintenance_date: "NA", is_siv_real: true },
    { object_id: "0x70628cc75817be2e6e536fa40371d622bf5fbe23abe2620c692452bc560d33ac", brand: "PEUGEOT", model: "208", year: 2025, fuel: "ICE", power_hp: 101, mileage_km: 36000, vin_hash_prefix: "a3561817c39fa397", image_url: "ipfs://QmUkbF2QcKK1zYXFusH8Dvsm29Q72WJGAT6Dgdf19Tgyj9", mint_date: "2026-11-24", owner_short: "0x2e335e…bc032", last_tc_status: "Pending", last_maintenance_date: "NA", is_siv_real: true },
    { object_id: "0x11516912f7d012186050184b55bb375de0458f29d4215ac8a87101c5c6498c39", brand: "PEUGEOT", model: "3008", year: 2019, fuel: "ICE", power_hp: 131, mileage_km: 32500, vin_hash_prefix: "fc43ebef31ee833a", image_url: "ipfs://QmfKPrZ2NWVEGnTBGca9MtHvQyZqxcdU3VWfzKrEyvFTDQ", mint_date: "2026-11-22", owner_short: "0x3a571a…6ec8d", last_tc_status: "Pending", last_maintenance_date: "NA", is_siv_real: true },
    { object_id: "0x45b30ad9a739bca6d58708b2d70832cde78c2ade189f04783ecb171bbc0b42e7", brand: "OPEL", model: "ASTRA", year: 2002, fuel: "ICE", power_hp: 125, mileage_km: 25000, vin_hash_prefix: "c473515484f7a19d", image_url: "ipfs://QmTf7R7ezU5hfC4GaKuc9U2rct1aJTemt5wEf5A12kyWJM", mint_date: "2026-11-21", owner_short: "0x2dd091…4f525", last_tc_status: "Pending", last_maintenance_date: "NA", is_siv_real: true },
    { object_id: "0x13355e5a9432b430f2af4ee1a8051d36ce76e6bf958b28a75fcc32599268d4b1", brand: "RENAULT", model: "CLIO", year: 2008, fuel: "ICE", power_hp: 68, mileage_km: 80000, vin_hash_prefix: "684dbae48230973a", image_url: "ipfs://QmViicQtWxeyrAGnThgiCSx96VF8Pg4246TJnxmAoR9AsL", mint_date: "2026-11-18", owner_short: "0xd32945…cf3ad", last_tc_status: "Pending", last_maintenance_date: "NA", is_siv_real: true },
    { object_id: "0xe0c8109470ae992e70e6b27b8bc26449da6a764867bcccd35aa500ce470dae3c", brand: "BMW", model: "SERIE 1", year: 2017, fuel: "ICE", power_hp: 136, mileage_km: 110000, vin_hash_prefix: "1257baafad1f7c1b", image_url: "ipfs://QmdUzu386a1QMci5vdndkC8HWiZWoVYBTKeJyrBDsuQnsm", mint_date: "2026-11-07", owner_short: "0xd3a3fe…ee085", last_tc_status: "Pending", last_maintenance_date: "NA", is_siv_real: true },
    { object_id: "0xe7b4936cd33b7fec06b3bb327c4dbd882ffd99f03286e5c43ca0f3546b5b60ff", brand: "CITROEN", model: "C1", year: 2007, fuel: "ICE", power_hp: 68, mileage_km: 110000, vin_hash_prefix: "9c5738613c6d2ea3", image_url: "ipfs://QmSYbwBuGJ2tYkqGQX9U1kaNw3Ye4QPkJTALutkjarzWvY", mint_date: "2026-11-06", owner_short: "0xbb9f18…d8484", last_tc_status: "Pending", last_maintenance_date: "NA", is_siv_real: true },
    { object_id: "0x8e24454f7cf940a1d56724002cf836d9aec26c39969c4dc8dfccd45f315dd334", brand: "FIAT", model: "500", year: 2020, fuel: "ICE", power_hp: 69, mileage_km: 35000, vin_hash_prefix: "4c7a16d78b7d3920", image_url: "ipfs://QmZ8KoCnVcN2594Ue4JZxBP4GA7bx76V88vT4SiLsKBqMi", mint_date: "2026-10-31", owner_short: "0x3f6600…eafa9", last_tc_status: "Pending", last_maintenance_date: "NA", is_siv_real: true },
    { object_id: "0x3cc6addd9d67cf5066fab2d92281d2ba3a54cd266fe43b68754f9e70263016b4", brand: "PEUGEOT", model: "5008", year: 2026, fuel: "BEV", power_hp: 213, mileage_km: 7200, vin_hash_prefix: "49d5cc92a3b5e967", image_url: "ipfs://QmSktiLwAmKMF2A4A9Cbh9e6tRthkqduNz6D5knNowM6zA", mint_date: "2026-10-30", owner_short: "0x6a7e50…ac5a5", last_tc_status: "Pending", last_maintenance_date: "NA", is_siv_real: true, note: "2nd mint — odometer advanced 3,034 -> 7,200 km" },
    { object_id: "0x3b5a4681efcda7480c5068692ae19de8820bcdc63f906077237aa62de3f49c42", brand: "RENAULT", model: "SCENIC", year: 2025, fuel: "BEV", power_hp: 220, mileage_km: 11000, vin_hash_prefix: "bb99b7734c8513fd", image_url: "ipfs://QmdmUoUbHThoDKnQUmTdcBQVjCEmtHPkDHcsYXXzptFeNR", mint_date: "2026-10-04", owner_short: "0x24b6f5…2e9bd", last_tc_status: "Pending", last_maintenance_date: "NA", is_siv_real: true, note: "2nd mint — odometer advanced 9,200 -> 11,000 km" },
    { object_id: "0xf9474db38e006da2b5b0158b11db556e87b9bd7be7a29429fa6f1db91a349bf5", brand: "MINI", model: "MINI", year: 2017, fuel: "ICE", power_hp: 136, mileage_km: 106104, vin_hash_prefix: "822c1f95b9860283", image_url: "ipfs://QmZoP86FZCCyC2iu6tjL9rcDA9oKt9ZcWcSxcfCSNG3jmj", mint_date: "2026-08-24", owner_short: "0x6f56d1…e589f", last_tc_status: "Pending", last_maintenance_date: "NA", is_siv_real: true },
    { object_id: "0x35930ebddfb0b9cb1ddeae05bc19bf904ff419363bddbf2e1623baf6b3b66599", brand: "RENAULT", model: "CAPTUR", year: 2024, fuel: "UNKNOWN", power_hp: 145, mileage_km: 30000, vin_hash_prefix: "2b7ef4c041f75ae2", image_url: "ipfs://QmRP525BLYdbPyAQFxVJrfarEi5Rsf3moqCfC9WxxqAnAX", mint_date: "2026-08-13", owner_short: "0x19f7c3…59948", last_tc_status: "Pending", last_maintenance_date: "NA", is_siv_real: true },
    { object_id: "0x93297a902cd0ea644e0392de5755482b985f13be92d437b7dc6523467441c91c", brand: "KIA", model: "SPORTAGE", year: 2014, fuel: "ICE", power_hp: 115, mileage_km: 170000, vin_hash_prefix: "740850c42533bbd1", image_url: "ipfs://QmP6bK83qzcGLueeeYVpiFocvRgeA8HmxtfcQTuGc31yPE", mint_date: "2026-07-03", owner_short: "0xeeaaaf…838ab", last_tc_status: "Pending", last_maintenance_date: "NA", is_siv_real: true },
    { object_id: "0x3fd6586ba02d9e5134a95f346e72b998d38803e8aad0f14ef1627f150b970e7c", brand: "PEUGEOT", model: "308", year: 2020, fuel: "ICE", power_hp: 176, mileage_km: 21000, vin_hash_prefix: "8501c4fef8691242", image_url: "ipfs://QmPARZ5oP1VVxi6bhDRV5h6WRYT3DioChqQLaP42EFfVVy", mint_date: "2026-06-10", owner_short: "0x3ec8a9…0387e", last_tc_status: "Pending", last_maintenance_date: "NA", is_siv_real: true },
    { object_id: "0xba55c76d66a9f29ec464116459b779328c61e0d05a927bee842c82a8c472fb73", brand: "MERCEDES", model: "SPRINTER 4-t Fourgon", year: 2020, fuel: "ICE", power_hp: 142, mileage_km: 62000, vin_hash_prefix: "e7fb6682f4e49bf2", image_url: "https://bafybeidnvfqknuwwg2u4snzzmk2gxhtyxe6htk76jjmul3cdjle3hdp6k4.ipfs.w3s.link/FuturisticCar.jpeg", mint_date: "2026-05-18", owner_short: "0x55005b…215eff", last_tc_status: "Pending", last_maintenance_date: "NA", is_siv_real: true },
    { object_id: "0x2d8fc6fb90319b37cb493fa594698443204aafef94fd81d6d25bb346a947d0a6", brand: "FORD", model: "FIESTA", year: 2019, fuel: "ICE", power_hp: 86, mileage_km: 57200, vin_hash_prefix: "931f2c16a6d14b23", image_url: "ipfs://QmWh69oo9G4LesdPP3c6CPnKL6iuDTqWh4MtW4rCTzJf3J", mint_date: "2026-12-19", owner_short: "0xcddb99…f1260", last_tc_status: "Pending", last_maintenance_date: "NA", is_siv_real: false, is_dev_test: true, note: "Internal dev test car (12x re-minted across v0-v3)" },
    { object_id: "0x142531961ebf6404b4019de372ac51c34da28385169313a05c815ba8394b9012", brand: "Lucid", model: "Air Saphire", year: 2024, fuel: "BEV", power_hp: 600, mileage_km: 48000, vin_hash_prefix: "6163f4cc976eb250", image_url: "ipfs://QmWNAjCLSstjfSXfU1rBqZuUrS4AtswHBkaLLupjsLRDWa", mint_date: "2026-12-01", owner_short: "0x6f07a9…4d798", last_tc_status: "No technical checks", last_maintenance_date: "23/12/2026", is_siv_real: false, note: "Only CarNFT with live update_car_nft edits (45k -> 48k km)" },
  ];

  function normalizeOtomorphCar(raw, idx) {
    var objId = String(raw.object_id || raw.id || "").trim();
    var version = String(raw.version || "v3").trim();
    var brand = String(raw.brand || "Unknown").trim();
    var model = String(raw.model || "").trim();
    var yearNum = num(raw.year);
    var year = raw.year != null && raw.year !== "" ? String(raw.year) : "—";
    var fuel = String(raw.fuel || "UNKNOWN").trim().toUpperCase();
    var hp = num(raw.power_hp != null ? raw.power_hp : raw.power);
    var km = num(raw.mileage_km != null ? raw.mileage_km : raw.mileage);
    var serialNum = String(raw.serial_number || "").trim();
    var vinPrefix = String(raw.vin_hash_prefix || raw.vin_hash || raw.vin || "").trim();
    var rawImg = String(raw.raw_image_url || raw.image_url || "").trim();
    var safeImg = sanitizeIpfsUrl(raw.raw_image_url, raw.image_url);
    var mintDate = String(raw.mint_date || raw.mint_ts || raw.mint_date_utc || "").slice(0, 10);
    var ownerFull = String(raw.owner_address || raw.owner || raw.current_owner || "").trim();
    var ownerShort = String(raw.owner_short || shortHex(ownerFull, 8, 5));
    var prevTx = String(raw.previous_tx_digest || "").trim();
    var lastTc = String(raw.last_tc_status || raw.last_TC_status || "Pending");
    var lastMaint = String(raw.last_maintenance_date || "NA");
    var isSiv = isRealSivHeuristic(raw);
    var isDevFiesta =
      Boolean(raw.is_dev_test) ||
      (brand.toUpperCase() === "FORD" &&
        model.toUpperCase() === "FIESTA" &&
        (vinPrefix.indexOf("931f2c16") === 0 || vinPrefix.indexOf("WF0JXX") === 0));
    var bodyKind = inferCarBodyKind(brand, model);
    var monogram = getBrandMonogram(brand);
    var explorerUrl =
      raw.explorer_url ||
      (objId
        ? "https://iotascan.com/mainnet/object/" + encodeURIComponent(objId)
        : "https://iotascan.com/mainnet/object/0xb10fd3ba341319f02b97aa65ceaad51571b0b9a5226e1201d4010c6c8ff9a85f");

    return {
      key: "oto-" + (objId ? objId.slice(0, 12) : "row-" + idx),
      object_id: objId,
      version: version,
      brand: brand,
      model: model,
      year: year,
      year_num: yearNum || 0,
      fuel: fuel,
      fuel_label: formatFuelLabel(fuel, brand, model),
      power_hp: hp,
      mileage_km: km,
      serial_number: serialNum,
      vin_hash_prefix: vinPrefix ? (vinPrefix.length > 18 ? vinPrefix.slice(0, 16) + "…" : vinPrefix) : "—",
      raw_image_url: rawImg,
      image_url: safeImg,
      mint_date: mintDate,
      owner_address: ownerFull,
      owner_short: ownerShort,
      previous_tx_digest: prevTx,
      car_did: String(raw.car_did || (raw.owner_has_did ? "Sponsored DID attached" : "")),
      last_tc_status: lastTc,
      last_maintenance_date: lastMaint,
      is_siv_real: isSiv,
      is_dev_test: isDevFiesta,
      body_kind: bodyKind,
      monogram: monogram,
      note: raw.note || "",
      explorer_url: explorerUrl,
      search_text: (brand + " " + model + " " + year + " " + fuel + " " + objId + " " + vinPrefix + " " + serialNum).toLowerCase(),
    };
  }

  function buildOtomorphProofCard(car, otoMeta) {
    var accent = car.is_siv_real ? "#15803d" : "#b45309";
    var badge = car.is_siv_real
      ? "REAL FRENCH SIV CAR"
      : car.is_dev_test
      ? "INTERNAL DEV TEST CAR"
      : "APP DEMO MINT";
    var provLabel = car.is_siv_real
      ? "TIER 1 · ON-CHAIN CARNFT (SIV)"
      : "DEMO / TEST · ON-CHAIN CARNFT";

    var fields = [
      { label: "On-Chain Object ID", value: shortHex(car.object_id, 14, 8), fullValue: car.object_id || "—", mono: true, copyable: Boolean(car.object_id) },
      { label: "Brand & Model (Exact)", value: car.brand + " " + car.model, mono: false },
      { label: "Model Year & Powertrain", value: car.year + " · " + car.fuel_label, mono: false },
      { label: "Engine Output", value: car.power_hp !== null ? fmtInt(car.power_hp) + " hp" : "—", mono: true },
      { label: "Recorded Odometer", value: car.mileage_km !== null ? fmtInt(car.mileage_km) + " km" : "—", mono: true },
      { label: "Salted VIN Hash Prefix", value: car.vin_hash_prefix, fullValue: car.vin_hash_prefix, mono: true, copyable: car.vin_hash_prefix !== "—" },
      { label: "Contract Package Version", value: car.version.toUpperCase() + (car.serial_number ? " · Serial #" + car.serial_number : ""), mono: true },
      { label: "Technical Check (CT)", value: car.last_tc_status, mono: false },
      { label: "Last Service Field", value: car.last_maintenance_date, mono: true },
      { label: "Owner Wallet (Gasless)", value: car.owner_short, fullValue: car.owner_address || car.owner_short, mono: true, copyable: Boolean(car.owner_address) },
    ];
    if (car.mint_date) {
      fields.splice(6, 0, { label: "Mint Date (UTC)", value: car.mint_date, mono: true });
    }
    if (car.previous_tx_digest) {
      fields.push({ label: "Latest TX Digest", value: shortHex(car.previous_tx_digest, 12, 8), fullValue: car.previous_tx_digest, mono: true, copyable: true });
    }
    if (car.car_did) {
      fields.push({ label: "Issuer Identity (DID)", value: shortHex(car.car_did, 18, 8), fullValue: car.car_did, mono: true, copyable: true });
    }
    if (car.raw_image_url) {
      fields.push({ label: "IPFS Media URI", value: car.raw_image_url, fullValue: car.raw_image_url, mono: true, copyable: true });
    }
    if (car.note) {
      fields.push({ label: "Forensic Audit Note", value: car.note, mono: false });
    }

    var privNote = car.is_siv_real
      ? "Real French SIV (national vehicle registry) lookup identified by ALL-CAPS homologation strings and exact engine power. The vehicle's VIN is protected by a server-side salted hash — zero owner personal data lives on IOTA. Note: the 25 Autosur/Norauto maintenance records on Otomorph's private package (0xd69b2e42…) belong strictly to 2 internal demo VINs, not commercial garage integrations."
      : "Identified as a manual app-demo or internal test mint (Title-Case entry or repeated dev test Ford Fiesta). Shown transparently for full Mainnet completeness alongside verified French SIV cars. Note: the 25 Autosur/Norauto maintenance records on 0xd69b2e42… also belong strictly to 2 repeated demo VINs.";

    var demoNotice = !car.is_siv_real
      ? (car.is_dev_test
          ? "Repeated internal developer test vehicle (12× re-minted Ford Fiesta 2019 across v0–v3) — excluded from the default Real French SIV Cars filter."
          : "Manual Title-Case app-demo mint (synthetic or test specs) — shown transparently in All Mints alongside verified French SIV cars.")
      : "";

    var links = [
      { label: "Verify CarNFT on IOTA Explorer ↗", url: car.explorer_url, primary: true },
    ];
    if (car.previous_tx_digest) {
      links.push({
        label: "Inspect TX Digest ↗",
        url: "https://iotascan.com/mainnet/tx/" + encodeURIComponent(car.previous_tx_digest),
        primary: false,
      });
    }
    if (car.image_url) {
      links.push({ label: "Open IPFS Photo ↗", url: car.image_url, primary: false });
    }

    return {
      id: car.key,
      projectId: "otomorph-car-nft",
      projectName: "Otomorph Car Passport",
      categoryBadge: badge,
      provenanceTier: car.is_siv_real ? "tier1_onchain" : "demo",
      provenanceLabel: provLabel,
      isDemo: !car.is_siv_real,
      demoNotice: demoNotice,
      title: car.brand + " " + car.model,
      subtitle: car.year + " · " + car.fuel_label + (otoMeta && otoMeta.total_car_nfts ? " · 1 of " + fmtInt(otoMeta.total_car_nfts) + " Mainnet CarNFTs" : ""),
      emblem: { kind: car.body_kind, monogram: car.monogram, accent: accent },
      media: {
        imageUrl: car.image_url || "",
        fallbackKind: car.body_kind,
        alt: car.brand + " " + car.model + " (" + car.year + ") on-chain vehicle passport",
      },
      heroStat: {
        label: "ON-CHAIN ODOMETER",
        value: car.mileage_km !== null ? fmtInt(car.mileage_km) + " km" : "—",
        sub: (car.power_hp !== null ? fmtInt(car.power_hp) + " hp · " : "") + (car.mint_date ? "Minted " + car.mint_date : "Package " + car.version.toUpperCase() + " · " + car.year),
      },
      timestampUtc: car.mint_date || ("Contract " + car.version.toUpperCase() + " · MY " + car.year),
      fields: fields,
      privacyNote: privNote,
      links: links,
    };
  }

  function renderOtomorphGallery(container, snapshot, opts) {
    if (!container) return;
    ensureGalleryCss();

    var snap = snapshot || {};
    var o = opts || {};
    var rwt = snap.realworld_live_telemetry || {};
    var otoWrap = rwt.otomorph_and_secondary_live || {};
    var otoData = otoWrap.data || otoWrap || {};
    var oto = otoData.otomorph || {};

    var rawCars = Array.isArray(oto.car_passports) && oto.car_passports.length
      ? oto.car_passports
      : Array.isArray(oto.cars) && oto.cars.length
      ? oto.cars
      : FALLBACK_OTOMORPH_CARS;

    var usingLiveArray = rawCars !== FALLBACK_OTOMORPH_CARS;
    var cars = rawCars.map(normalizeOtomorphCar);

    // Sort: SIV real first in All mode, newest mint date or newest model year first
    cars.sort(function (a, b) {
      if (a.mint_date && b.mint_date && a.mint_date !== b.mint_date) {
        return a.mint_date < b.mint_date ? 1 : -1;
      }
      if (a.is_siv_real !== b.is_siv_real) return a.is_siv_real ? -1 : 1;
      if (a.year_num !== b.year_num) return b.year_num - a.year_num;
      if (a.brand !== b.brand) return a.brand.localeCompare(b.brand);
      return a.model.localeCompare(b.model);
    });

    // Annotate repeated SIV VIN progressions (e.g. Renault Scenic & Peugeot 5008)
    var vinCounts = {};
    cars.forEach(function (c) {
      if (c.is_siv_real && c.vin_hash_prefix && c.vin_hash_prefix !== "—") {
        vinCounts[c.vin_hash_prefix] = (vinCounts[c.vin_hash_prefix] || 0) + 1;
      }
    });

    var sivCars = cars.filter(function (c) { return c.is_siv_real; });
    var evCars = cars.filter(function (c) { return isElectricFuel(c.fuel); });
    var iceCars = cars.filter(function (c) { return c.fuel === "ICE"; });

    var brandSet = {};
    cars.forEach(function (c) {
      if (c.brand) brandSet[c.brand.toUpperCase()] = true;
    });
    var totalCarNfts = num(oto.total_car_nfts) || (usingLiveArray ? cars.length : 86);
    var brandCount = usingLiveArray ? Object.keys(brandSet).length : 20;
    var totalDids = num(oto.total_dids) || 89;
    var sponsorBal = num(oto.cluster_balance_iota) || 865.17;
    var demoCount = num(oto.demo_titlecase_mints) || 52;
    var privRecords = num(oto.private_notarization_records) || 25;

    var state = {
      filter: o.initialFilter || "siv_real",
      query: "",
      expanded: !o.compact,
    };

    var section = document.createElement("section");
    section.className = "sw2-section" + (o.inline ? " sw2-section--inline" : "");
    section.setAttribute("data-sw2-module", "otomorph-gallery");

    section.innerHTML =
      '<div class="sw2-header">' +
      "<div>" +
      '<div class="sw2-kicker">OTOMORPH CAR PASSPORT · LIVE ON-CHAIN VEHICLE GALLERY</div>' +
      '<h2 class="sw2-title">French Vehicle Passports on IOTA Mainnet</h2>' +
      '<p class="sw2-subtitle">Live on-chain vehicle passports (<code>CarNFT</code>) minted by Otomorph France with ' +
      termBtn("gas_sponsorship", "gasless onboarding") +
      ' (Otomorph pays the IOTA fee). Filtered by default to genuine French SIV (national vehicle registry) license-plate lookups — click any vehicle to inspect its cryptographic proof card.</p>' +
      "</div>" +
      '<div class="sw2-mono sw2-c-muted" style="font-size:11.5px;">' +
      "<strong>" + fmtInt(sivCars.length) + "</strong> SIV cars · <strong>" + fmtInt(totalCarNfts) + "</strong> total mints · <strong>0</strong> user PII" +
      "</div>" +
      "</div>" +
      '<div class="sw2-kpi-strip sw2-kpi-strip--4">' +
      '<div class="sw2-kpi"><div class="sw2-kpi-label">Verified French SIV Cars</div><div class="sw2-kpi-value sw2-c-emerald">' + fmtInt(sivCars.length) + '</div><div class="sw2-kpi-sub">of ' + fmtInt(totalCarNfts) + " total CarNFTs (" + fmtInt(demoCount) + " demo)</div></div>" +
      '<div class="sw2-kpi"><div class="sw2-kpi-label">Auto Brands On-Chain</div><div class="sw2-kpi-value">' + fmtInt(brandCount) + '</div><div class="sw2-kpi-sub">Renault, Peugeot, Mercedes, BMW, Fiat…</div></div>' +
      '<div class="sw2-kpi"><div class="sw2-kpi-label">Gasless User ' + termBtn("did", "DIDs") + '</div><div class="sw2-kpi-value sw2-c-cobalt">' + fmtInt(totalDids) + '</div><div class="sw2-kpi-sub">0 IOTA user fee · 6 Move packages</div></div>' +
      '<div class="sw2-kpi"><div class="sw2-kpi-label">Treasury Runway</div><div class="sw2-kpi-value">' + fmtIota(sponsorBal, 1) + '</div><div class="sw2-kpi-sub">3 synchronized sponsor wallets</div></div>' +
      "</div>" +
      '<div class="sw2-toolbar">' +
      '<div class="sw2-pills" role="tablist" aria-label="Filter Otomorph vehicles"></div>' +
      '<input type="search" class="sw2-search" placeholder="Search brand, model, year…" aria-label="Search Otomorph car passports" />' +
      "</div>" +
      '<div class="sw2-oo-grid" data-oo-grid="otomorph"></div>' +
      '<div class="sw2-oo-more-row" data-oo-more="otomorph"></div>' +
      '<div class="sw2-note-bar sw2-note-bar--warn">' +
      "<strong>Honest On-Chain Maintenance Guardrail:</strong> All <strong>" + fmtInt(privRecords) + "</strong> maintenance records naming <code>Autosur</code> or <code>Norauto</code> on Otomorph’s private notarization package (<code>0xd69b2e42…</code>) belong strictly to <strong>2 repeated internal demo VINs</strong> — not commercial garage contracts. Real owner VINs minted after v1 are protected with a server-salted hash (0 owner names exposed)." +
      "</div>";

    container.innerHTML = "";
    container.appendChild(section);

    var pillsWrap = section.querySelector(".sw2-pills");
    var searchInput = section.querySelector(".sw2-search");
    var gridWrap = section.querySelector('[data-oo-grid="otomorph"]');
    var moreWrap = section.querySelector('[data-oo-more="otomorph"]');

    var cardByKey = {};
    cars.forEach(function (c) { cardByKey[c.key] = c; });

    var FILTER_DEFS = [
      { id: "siv_real", label: "Real French SIV Cars", count: sivCars.length },
      { id: "all", label: usingLiveArray ? "All " + cars.length + " Mints (incl. Demo)" : "All Featured Mints", count: cars.length },
      { id: "ev", label: "Electric (BEV / MHEV)", count: evCars.length },
      { id: "ice", label: "Combustion (ICE)", count: iceCars.length },
    ];

    function renderPills() {
      pillsWrap.innerHTML = FILTER_DEFS.map(function (f) {
        var active = state.filter === f.id;
        return (
          '<button type="button" class="sw2-pill' + (active ? " is-active" : "") + '" data-oo-filter="' + esc(f.id) + '" aria-pressed="' + (active ? "true" : "false") + '">' +
          esc(f.label) + ' <span class="sw2-mono" style="opacity:0.78;">(' + fmtInt(f.count) + ")</span></button>"
        );
      }).join("");
    }

    function getFiltered() {
      var q = state.query.trim().toLowerCase();
      return cars.filter(function (c) {
        if (state.filter === "siv_real" && !c.is_siv_real) return false;
        if (state.filter === "ev" && !isElectricFuel(c.fuel)) return false;
        if (state.filter === "ice" && c.fuel !== "ICE") return false;
        if (q && c.search_text.indexOf(q) === -1) return false;
        return true;
      });
    }

    function renderGrid() {
      var filtered = getFiltered();
      var cap = !state.expanded && !state.query.trim() ? 6 : filtered.length;
      var visible = filtered.slice(0, cap);

      if (!visible.length) {
        gridWrap.innerHTML =
          '<div class="sw2-empty" style="grid-column:1 / -1;">No Otomorph vehicle passports match "' +
          esc(state.query) + '". Try switching to <strong>All Mints</strong> or searching for Renault, Peugeot, Sprinter, or BEV.</div>';
        moreWrap.innerHTML = "";
        return;
      }

      gridWrap.innerHTML = visible
        .map(function (c, idx) {
          var toneClass = c.is_siv_real ? "sw2-oo-card--siv" : "sw2-oo-card--demo";
          var tagClass = c.is_siv_real ? "sw2-oo-tag--siv" : "sw2-oo-tag--demo";
          var tagText = c.is_siv_real ? "FRENCH SIV" : c.is_dev_test ? "DEV TEST" : "APP DEMO";
          var accent = c.is_siv_real ? "#15803d" : "#b45309";
          var specParts = [];
          if (c.power_hp !== null) specParts.push(fmtInt(c.power_hp) + " hp");
          if (c.mileage_km !== null) specParts.push(fmtInt(c.mileage_km) + " km");
          var specLine = specParts.join(" · ") || "On-chain spec";
          var reMintBadge =
            c.is_siv_real && vinCounts[c.vin_hash_prefix] > 1
              ? " · 2x mint"
              : "";
          var loadAttr = idx < 20 ? 'loading="eager"' : 'loading="lazy"';
          var footLeftText = c.mint_date
            ? "Minted " + c.mint_date
            : c.version.toUpperCase() + (c.serial_number ? " · #" + c.serial_number : " · " + c.owner_short);
          return (
            '<button type="button" class="sw2-oo-card ' + toneClass + '" data-oto-card="' + esc(c.key) + '" aria-label="Inspect ' + esc(c.brand + " " + c.model) + ' proof card">' +
            '<div class="sw2-oo-card-top">' +
            '<span class="sw2-oo-tag ' + tagClass + '">' + esc(tagText) + "</span>" +
            '<span class="sw2-oo-meta-right">' + esc(c.year) + " · " + esc(c.fuel === "UNKNOWN" ? "HYB" : c.fuel) + "</span>" +
            "</div>" +
            '<div class="sw2-oo-media">' +
            '<span class="sw2-oo-monogram">' + esc(c.monogram) + "</span>" +
            '<div class="sw2-oo-silhouette">' + silhouetteSvg(c.body_kind, accent) + "</div>" +
            (c.image_url
              ? '<img class="sw2-oo-car-img" src="' + esc(c.image_url) + '" alt="' + esc(c.brand + " " + c.model) + '" ' + loadAttr + ' decoding="async" referrerpolicy="no-referrer" />'
              : "") +
            '<span class="sw2-oo-media-pill" data-oo-media-label="1">ON-CHAIN SPEC</span>' +
            "</div>" +
            '<div class="sw2-oo-body">' +
            '<div class="sw2-oo-title">' + esc(c.brand + " " + c.model) + "</div>" +
            '<div class="sw2-oo-spec">' + esc(specLine) + "</div>" +
            '<div class="sw2-oo-sub">VIN hash <code>' + esc(c.vin_hash_prefix.slice(0, 12)) + "…</code>" + esc(reMintBadge) + "</div>" +
            '<div class="sw2-oo-foot">' +
            "<span>" + esc(footLeftText) + "</span>" +
            '<span class="sw2-oo-cta">Inspect Proof ↗</span>' +
            "</div>" +
            "</div>" +
            "</button>"
          );
        })
        .join("");

      // Bind safe image load/decode/error handlers (zero blank boxes, zero broken icons!)
      var imgs = gridWrap.querySelectorAll("img.sw2-oo-car-img");
      for (var i = 0; i < imgs.length; i++) {
        (function (img) {
          var mediaBox = img.parentNode;
          var pill = mediaBox ? mediaBox.querySelector('[data-oo-media-label="1"]') : null;
          function reveal() {
            if (img.naturalWidth > 0) {
              img.classList.add("is-loaded");
              if (pill) pill.textContent = "IPFS PHOTO";
            } else {
              markFailed();
            }
          }
          function markLoaded() {
            if (typeof img.decode === "function") {
              img.decode().then(reveal, reveal);
            } else {
              reveal();
            }
          }
          function markFailed() {
            img.classList.add("is-failed");
            if (pill) pill.textContent = "ON-CHAIN SPEC";
          }
          img.addEventListener("load", markLoaded);
          img.addEventListener("error", markFailed);
          if (img.complete) {
            if (img.naturalWidth > 0) markLoaded();
            else markFailed();
          }
        })(imgs[i]);
      }

      var remaining = filtered.length - visible.length;
      if (remaining > 0) {
        moreWrap.innerHTML =
          '<span class="sw2-mono sw2-c-muted" style="font-size:11.5px;">Showing ' +
          fmtInt(visible.length) + " of " + fmtInt(filtered.length) + " matching vehicles · Click any card for on-chain proof</span>" +
          '<button type="button" class="sw2-toggle-btn" data-oo-expand="all">Show all ' +
          fmtInt(filtered.length) + " vehicles (+" + fmtInt(remaining) + " more) ▾</button>";
      } else {
        moreWrap.innerHTML =
          '<span class="sw2-mono sw2-c-muted" style="font-size:11.5px;">Showing all ' +
          fmtInt(filtered.length) + " matching vehicles · Click any car card to open its cryptographic proof</span>" +
          (o.compact && filtered.length > 6 && !state.query.trim()
            ? '<button type="button" class="sw2-toggle-btn" data-oo-expand="collapse">Show top 6 only ▴</button>'
            : "");
      }
    }

    pillsWrap.addEventListener("click", function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest("[data-oo-filter]") : null;
      if (!btn) return;
      state.filter = btn.getAttribute("data-oo-filter") || "siv_real";
      renderPills();
      renderGrid();
    });

    searchInput.addEventListener("input", function () {
      state.query = searchInput.value || "";
      renderGrid();
    });

    moreWrap.addEventListener("click", function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest("[data-oo-expand]") : null;
      if (!btn) return;
      state.expanded = btn.getAttribute("data-oo-expand") === "all";
      renderGrid();
    });

    bindScrollSafeCards(gridWrap, "[data-oto-card]", "data-oto-card", function (key, btnEl) {
      var car = cardByKey[key];
      if (!car) return;
      openCard(buildOtomorphProofCard(car, oto), btnEl);
    });

    renderPills();
    renderGrid();

    if (typeof SW2.bindGlossary === "function") {
      SW2.bindGlossary(section, snap);
    }
  }

  /* ==========================================================================
   * PART 2 — OROBO COMPANY-BADGED EU DIGITAL PRODUCT PASSPORT GALLERY
   * ========================================================================== */

  var FALLBACK_OROBO_PASSPORTS = [
    {
      uuid: "9769021c-8f30-4516-84fb-3ebc955c0e3a",
      company: "VDL Bus & Coach B.V.",
      manufacturer: "Durapower",
      eu_vat: "0223:NL009104070B01",
      product_model: "DPBEVV50302S (EV Bus Pack)",
      category: "battery_passport",
      rated_energy_kwh: 504.0,
      mass_kg: 2730,
      sha256_prefix: "Verified 1:1 EN 18223",
      lock_days: 3652,
      date: "2026-12-10",
      is_demo: false,
      emblem_kind: "ev_bus",
      monogram: "VDL",
    },
    {
      uuid: "9b7d4e01-01e3-4b4b-924b-a9224c08ce50",
      company: "Spierings Mobile Cranes B.V.",
      manufacturer: "Durapower",
      eu_vat: "0223:NL807640086B01",
      product_model: "DPHEVV032CA1 (Hybrid Crane Pack)",
      category: "battery_passport",
      rated_energy_kwh: 31.97,
      mass_kg: 284,
      sha256_prefix: "5ac2b64475209…",
      lock_days: 3652,
      date: "2026-12-02",
      is_demo: false,
      emblem_kind: "mobile_crane",
      monogram: "SMC",
    },
    {
      uuid: "8490ff24-d43a-4079-a9fc-ca6c83ba39a0",
      company: "GLC Recycle",
      manufacturer: "CATS Co., Limited",
      eu_vat: "Singapore (glcrecycle.com)",
      product_model: "GLC039 (Recycled EV Battery · 18% Li)",
      category: "battery_passport",
      rated_energy_kwh: 100.0,
      mass_kg: null,
      sha256_prefix: "0f55a235b8f55…",
      lock_days: 3652,
      date: "2026-01-26",
      is_demo: false,
      emblem_kind: "ev_battery",
      monogram: "GLC",
    },
    {
      uuid: "fd7e0584-b6c2-4dbc-be8d-01817c81eb40",
      company: "MoovWave Pte Ltd",
      manufacturer: "MoovWave Mfg (Shenzhen → EU)",
      eu_vat: "Singapore (moovwave.com)",
      product_model: "Model GM100 Bio-Acetate Sunglasses",
      category: "fashion_apparel",
      rated_energy_kwh: null,
      mass_kg: null,
      sha256_prefix: "e947d510bae1e…",
      lock_days: 3652,
      date: "2026-09-24",
      is_demo: false,
      emblem_kind: "eyewear",
      monogram: "MW",
    },
    {
      uuid: "610d01c9-fa79-43d5-855e-84ad2b7428f5",
      company: "Alba Concepts",
      manufacturer: "Demo Cerámica S.L. (Template)",
      eu_vat: "Netherlands (Customer Demo)",
      product_model: "ALBA-001 Ceramic Tile (Demo)",
      category: "building_materials",
      rated_energy_kwh: null,
      mass_kg: null,
      sha256_prefix: "49c39bfeac581…",
      lock_days: 3652,
      date: "2026-10-15",
      is_demo: true,
      emblem_kind: "ceramic_tile",
      monogram: "AC",
    },
    {
      uuid: "3a4da24f-1939-43f5-bdae-d05e1f01482d",
      company: "Alba Concepts",
      manufacturer: "Demo Cerámica S.L. (Template)",
      eu_vat: "Netherlands (Customer Demo)",
      product_model: "ALBA-002 Ceramic Tile (23.26 kg CO2e)",
      category: "building_materials",
      rated_energy_kwh: null,
      mass_kg: null,
      sha256_prefix: "7a2ee76022a7e…",
      lock_days: 3652,
      date: "2026-10-15",
      is_demo: true,
      emblem_kind: "ceramic_tile",
      monogram: "AC",
    },
  ];

  function inferOroboEmblem(company, category) {
    var s = (String(company || "") + " " + String(category || "")).toLowerCase();
    if (s.indexOf("vdl") !== -1 || s.indexOf("bus") !== -1) return { kind: "ev_bus", monogram: "VDL", accent: "#1e40af" };
    if (s.indexOf("spierings") !== -1 || s.indexOf("crane") !== -1) return { kind: "mobile_crane", monogram: "SMC", accent: "#1e40af" };
    if (s.indexOf("glc") !== -1 || s.indexOf("recycle") !== -1) return { kind: "ev_battery", monogram: "GLC", accent: "#15803d" };
    if (s.indexOf("moovwave") !== -1 || s.indexOf("sunglass") !== -1 || s.indexOf("fashion") !== -1) return { kind: "eyewear", monogram: "MW", accent: "#15803d" };
    if (s.indexOf("alba") !== -1 || s.indexOf("tile") !== -1 || s.indexOf("ceramic") !== -1) return { kind: "ceramic_tile", monogram: "AC", accent: "#b45309" };
    return { kind: "ev_battery", monogram: "DPP", accent: "#1e40af" };
  }

  function normalizeSamplePassport(raw, idx, storeUrl) {
    var uuid = String(raw.uuid || raw.dpp_uuid || raw.id || "").trim();
    var objId = String(raw.object_id || "").trim();
    var company = String(raw.company || raw.entity || "Orobo Issuer").trim();
    var model = String(raw.product_model || raw.model || raw.title || "EU Product Passport").trim();
    var isDemo = Boolean(raw.is_demo) || company.toLowerCase().indexOf("alba") !== -1;
    var emb = inferOroboEmblem(company + " " + model, raw.category);
    var verifyUrl = raw.verify_url || raw.passport_url || (uuid ? "https://orobo.io/dpp/" + encodeURIComponent(uuid) : "https://orobo.io");
    var energy = num(raw.rated_energy_kwh != null ? raw.rated_energy_kwh : raw.energy_kwh);
    var mass = num(raw.mass_kg);
    var lockDays = num(raw.lock_days) || 3652;
    var lockUntil = String(raw.lock_until || "").trim();
    var date = String(raw.date || raw.mint_date_utc || raw.date_utc || "2026-12").slice(0, 10);
    var shaFull = String(raw.sha256_full || "").trim();
    var shaPrefix = String(raw.sha256_prefix || (shaFull ? shaFull.slice(0, 16) + "…" : "Verified 1:1 on-chain"));

    return {
      key: "oro-p-" + (uuid ? uuid.slice(0, 8) : idx),
      uuid: uuid,
      object_id: objId,
      company: company,
      country: String(raw.country || ""),
      manufacturer: String(raw.manufacturer || raw.oem || "—"),
      eu_vat: String(raw.eu_vat || raw.vat_id || "—"),
      product_model: model,
      serial: String(raw.serial || ""),
      specs: String(raw.specs || ""),
      category: String(raw.category || "battery_passport"),
      rated_energy_kwh: energy,
      mass_kg: mass,
      sha256_prefix: shaPrefix,
      sha256_full: shaFull,
      lock_days: lockDays,
      lock_until: lockUntil,
      date: date,
      is_demo: isDemo,
      emblem_kind: raw.emblem_kind || emb.kind,
      monogram: raw.monogram || emb.monogram,
      accent: isDemo ? "#b45309" : (raw.accent || emb.accent),
      verify_url: verifyUrl,
      explorer_url: raw.explorer_url || storeUrl,
      store_url: storeUrl,
    };
  }

  function buildOroboCompanyCards(en, storeUrl, samplePassports) {
    var vdlCount = num(en.vdl_bus_packs) || 71;
    var spieringsCount = num(en.spierings_cranes_packs) || 18;
    var glcCount = num(en.glc_recycle_packs) || 1;
    var moovCount = num(en.moovwave_items) || 1;
    var albaCount = num(en.alba_concepts_demo_items) || 2;

    function findSample(matchStr) {
      var target = matchStr.toLowerCase();
      for (var i = 0; i < samplePassports.length; i++) {
        if (samplePassports[i].company.toLowerCase().indexOf(target) !== -1) {
          return samplePassports[i];
        }
      }
      return null;
    }

    var vdlSample = findSample("vdl");
    var spSample = findSample("spierings");
    var glcSample = findSample("glc");
    var mwSample = findSample("moovwave");
    var albaSample = findSample("alba");

    return [
      {
        key: "oro-co-vdl",
        filterGroup: "batteries",
        isDemo: false,
        toneClass: "sw2-oo-card--industrial",
        tagClass: "sw2-oo-tag--siv",
        tagText: "EN 18223 · 1:1 HASH MATCH",
        metaRight: fmtInt(vdlCount) + " EV BUS PACKS",
        emblemKind: "ev_bus",
        monogram: "VDL",
        accent: "#1e40af",
        title: "VDL Bus & Coach B.V. × Durapower",
        spec: "22.17 MWh · 134.75 t · 71 Packs",
        sub: "34× DPBEVV50302S (504 kWh / 2,730 kg) · 20× DPBEVM252S (251.75 kWh) · 17× Mar-26 FC03 sub-packs",
        footLeft: "Netherlands · VAT NL009104070B01",
        sampleUrl: vdlSample ? vdlSample.verify_url : "https://orobo.io/dpp/9769021c-8f30-4516-84fb-3ebc955c0e3a",
        sampleUuid: vdlSample ? vdlSample.uuid : "9769021c-8f30-4516-84fb-3ebc955c0e3a",
        proofCard: {
          id: "oro-co-vdl",
          projectId: "orobo",
          projectName: "Orobo EU Product Passports (EN 18223)",
          categoryBadge: "COMMERCIAL EV BUS FLEET",
          provenanceTier: "tier1_onchain",
          provenanceLabel: "TIER 1 · EN 18223 SHA-256 MATCH",
          isDemo: false,
          title: "VDL Bus & Coach B.V. × Durapower",
          subtitle: fmtInt(vdlCount) + " production lithium-ion NMC bus battery packs anchored on IOTA Mainnet",
          emblem: { kind: "ev_bus", monogram: "VDL", accent: "#1e40af" },
          heroStat: {
            label: "VERIFIED BATTERY CAPACITY",
            value: "22.17 MWh",
            sub: "134.75 metric tons (54 Dec 2026 packs) · 29.51 MWh incl. Mar 2026 FC03",
          },
          timestampUtc: "2026-12-10",
          fields: [
            { label: "Legal Entity (Operator)", value: "VDL Bus & Coach B.V. (Netherlands)", mono: false },
            { label: "Battery OEM", value: "Durapower Group (durapowergroup.com)", mono: false },
            { label: "EU VAT Identifier", value: "0223:NL009104070B01", mono: true, copyable: true },
            { label: "Verified Pack Breakdown", value: "34× DPBEVV50302S (504 kWh / 2,730 kg) + 20× DPBEVM252S (251.75 kWh / 1,959.5 kg) + 17× Mar-26 FC03", mono: false },
            { label: "Immutability Lock", value: "3,652 days (locked until " + (vdlSample && vdlSample.lock_until ? vdlSample.lock_until : "2036-12-09") + ")", mono: true },
            { label: "Sample Live DPP UUID", value: vdlSample ? vdlSample.uuid : "9769021c-8f30-4516-84fb-3ebc955c0e3a", mono: true, copyable: true },
            { label: "Sample SHA-256 Digest", value: vdlSample ? vdlSample.sha256_prefix : "bfb705166816981f", fullValue: (vdlSample && vdlSample.sha256_full) || "bfb705166816981fa8b45046f32ce02acc31991f806b81c4af98001e4617a882", mono: true, copyable: true },
            { label: "On-Chain Traceability Store", value: "0x206422a1… (457 total DPPs)", fullValue: "0x206422a1e17d20b566d3431c390dc5b66ebdf34678791479901841227b9d6796", mono: true, copyable: true },
          ],
          privacyNote: "Every pack's public EU EN 18223 JSON passport matches the SHA-256 hash stored on IOTA Mainnet byte-for-byte. Commercial invoice prices and fleet buyer contracts stay private off-chain.",
          links: [
            { label: "Open Live EN 18223 Passport ↗", url: vdlSample ? vdlSample.verify_url : "https://orobo.io/dpp/9769021c-8f30-4516-84fb-3ebc955c0e3a", primary: true },
            { label: "Verify On-Chain Object ↗", url: vdlSample ? vdlSample.explorer_url : storeUrl, primary: false },
          ],
        },
      },
      {
        key: "oro-co-spierings",
        filterGroup: "batteries",
        isDemo: false,
        toneClass: "sw2-oo-card--industrial",
        tagClass: "sw2-oo-tag--siv",
        tagText: "EN 18223 · 1:1 HASH MATCH",
        metaRight: fmtInt(spieringsCount) + " CRANE PACKS",
        emblemKind: "mobile_crane",
        monogram: "SMC",
        accent: "#1e40af",
        title: "Spierings Mobile Cranes B.V. × Durapower",
        spec: "575.46 kWh · 5.11 t · 18 Packs",
        sub: "18× DPHEVV032CA1 hybrid mobile crane battery packs (31.97 kWh / 284 kg each · serials 0308AP13073–13090)",
        footLeft: "Netherlands · VAT NL807640086B01",
        sampleUrl: spSample ? spSample.verify_url : "https://orobo.io/dpp/9b7d4e01-01e3-4b4b-924b-a9224c08ce50",
        sampleUuid: spSample ? spSample.uuid : "9b7d4e01-01e3-4b4b-924b-a9224c08ce50",
        proofCard: {
          id: "oro-co-spierings",
          projectId: "orobo",
          projectName: "Orobo EU Product Passports (EN 18223)",
          categoryBadge: "HYBRID MOBILE CRANES",
          provenanceTier: "tier1_onchain",
          provenanceLabel: "TIER 1 · EN 18223 SHA-256 MATCH",
          isDemo: false,
          title: "Spierings Mobile Cranes B.V. × Durapower",
          subtitle: fmtInt(spieringsCount) + " commercial hybrid mobile-crane battery packs verified on IOTA Mainnet",
          emblem: { kind: "mobile_crane", monogram: "SMC", accent: "#1e40af" },
          heroStat: {
            label: "COMBINED PACK ENERGY",
            value: "575.46 kWh",
            sub: "5,112 kg total battery mass · 18 consecutive serials",
          },
          timestampUtc: "2026-12-02",
          fields: [
            { label: "Legal Entity", value: "Spierings Mobile Cranes B.V. (Oss, Netherlands)", mono: false },
            { label: "Battery OEM", value: "Durapower Group", mono: false },
            { label: "EU VAT Identifier", value: "0223:NL807640086B01", mono: true, copyable: true },
            { label: "Hardware Model", value: "DPHEVV032CA1 (31.97 kWh / 284 kg per pack)", mono: true },
            { label: "Serial Range", value: "0308AP13073 — 0308AP13090", mono: true },
            { label: "Sample Live UUID", value: spSample ? spSample.uuid : "9b7d4e01-01e3-4b4b-924b-a9224c08ce50", mono: true, copyable: true },
            { label: "On-Chain SHA-256 Digest", value: spSample ? spSample.sha256_prefix : "5ac2b64475209010", fullValue: (spSample && spSample.sha256_full) || "5ac2b64475209010d7efb7cf615b521bd1e15b89a7aa94fba39d47097338d8ec", mono: true, copyable: true },
          ],
          privacyNote: "Matched 1:1 against Orobo's immutable IOTA Mainnet traceability store with a 10-year (3,652-day) EU Battery Regulation lock.",
          links: [
            { label: "Open Live EN 18223 Passport ↗", url: spSample ? spSample.verify_url : "https://orobo.io/dpp/9b7d4e01-01e3-4b4b-924b-a9224c08ce50", primary: true },
            { label: "Verify On-Chain Object ↗", url: spSample ? spSample.explorer_url : storeUrl, primary: false },
          ],
        },
      },
      {
        key: "oro-co-glc",
        filterGroup: "recycled_consumer",
        isDemo: false,
        toneClass: "sw2-oo-card--siv",
        tagClass: "sw2-oo-tag--siv",
        tagText: "EN 18223 · 1:1 HASH MATCH",
        metaRight: fmtInt(glcCount) + " RECYCLED PACK",
        emblemKind: "ev_battery",
        monogram: "GLC",
        accent: "#15803d",
        title: "GLC Recycle × CATS Co., Limited",
        spec: "100 kWh · 18% Recycled Lithium",
        sub: "Model GLC039 circular EV battery recycling passport anchored in Jan 2026",
        footLeft: "Singapore · glcrecycle.com CNAME",
        sampleUrl: glcSample ? glcSample.verify_url : "https://orobo.io/dpp/8490ff24-d43a-4079-a9fc-ca6c83ba39a0",
        sampleUuid: glcSample ? glcSample.uuid : "8490ff24-d43a-4079-a9fc-ca6c83ba39a0",
        proofCard: {
          id: "oro-co-glc",
          projectId: "orobo",
          projectName: "Orobo EU Product Passports (EN 18223)",
          categoryBadge: "CIRCULAR BATTERY RECYCLING",
          provenanceTier: "tier1_onchain",
          provenanceLabel: "TIER 1 · EN 18223 SHA-256 MATCH",
          isDemo: false,
          title: "GLC Recycle — Pack GLC039",
          subtitle: "Recycled EV battery passport with verified recycled lithium content",
          emblem: { kind: "ev_battery", monogram: "GLC", accent: "#15803d" },
          heroStat: {
            label: "RATED PACK CAPACITY",
            value: "100 kWh",
            sub: "18% recycled lithium · CATS Co., Limited",
          },
          timestampUtc: "2026-01-26",
          fields: [
            { label: "Recycler / Issuer", value: "GLC Recycle (Singapore · glcrecycle.com)", mono: false },
            { label: "Battery Model", value: "GLC039 (CATS Co., Limited)", mono: true },
            { label: "Recycled Material Content", value: "18% recycled lithium · 317 V / 105 Ah · 60 kg CO2e", mono: false },
            { label: "Live DPP UUID", value: glcSample ? glcSample.uuid : "8490ff24-d43a-4079-a9fc-ca6c83ba39a0", mono: true, copyable: true },
            { label: "On-Chain SHA-256 Digest", value: glcSample ? glcSample.sha256_prefix : "0f55a235b8f55461", fullValue: (glcSample && glcSample.sha256_full) || "0f55a235b8f5546178ea1aabb7df911b461e7fe97436abe08a9b0934b77e8916", mono: true, copyable: true },
          ],
          privacyNote: "Both the on-chain SHA-256 hash and the live DNS CNAME (orobo-dpp-id.glcrecycle.com) are verified. Detailed smelting batch contracts remain off-chain.",
          links: [
            { label: "Open Live EN 18223 Passport ↗", url: glcSample ? glcSample.verify_url : "https://orobo.io/dpp/8490ff24-d43a-4079-a9fc-ca6c83ba39a0", primary: true },
            { label: "Verify On-Chain Object ↗", url: glcSample ? glcSample.explorer_url : storeUrl, primary: false },
          ],
        },
      },
      {
        key: "oro-co-moovwave",
        filterGroup: "recycled_consumer",
        isDemo: false,
        toneClass: "sw2-oo-card--siv",
        tagClass: "sw2-oo-tag--siv",
        tagText: "EN 18223 · 1:1 HASH MATCH",
        metaRight: fmtInt(moovCount) + " CONSUMER ITEM",
        emblemKind: "eyewear",
        monogram: "MW",
        accent: "#15803d",
        title: "MoovWave Pte Ltd",
        spec: "Model GM100 · Bio-Acetate Eyewear",
        sub: "Serial 6NUEWEAB · Shenzhen → EU consumer product passport anchored Sep 2026",
        footLeft: "Singapore · moovwave.com CNAME",
        sampleUrl: mwSample ? mwSample.verify_url : "https://orobo.io/dpp/fd7e0584-b6c2-4dbc-be8d-01817c81eb40",
        sampleUuid: mwSample ? mwSample.uuid : "fd7e0584-b6c2-4dbc-be8d-01817c81eb40",
        proofCard: {
          id: "oro-co-moovwave",
          projectId: "orobo",
          projectName: "Orobo EU Product Passports (EN 18223)",
          categoryBadge: "CONSUMER APPAREL & EYEWEAR",
          provenanceTier: "tier1_onchain",
          provenanceLabel: "TIER 1 · EN 18223 SHA-256 MATCH",
          isDemo: false,
          title: "MoovWave Pte Ltd — Sunglasses GM100",
          subtitle: "Bio-acetate consumer eyewear tracked from Shenzhen factory to EU compliance",
          emblem: { kind: "eyewear", monogram: "MW", accent: "#15803d" },
          heroStat: {
            label: "VERIFIED PRODUCT ITEM",
            value: "Model GM100",
            sub: "Serial 6NUEWEAB · 1:1 SHA-256 match on IOTA",
          },
          timestampUtc: "2026-09-24",
          fields: [
            { label: "Brand / Issuer", value: "MoovWave Pte Ltd (moovwave.com)", mono: false },
            { label: "Product & Material", value: "Model GM100 · 100% Bio-Acetate · UV400 · Stainless Steel", mono: false },
            { label: "Item Serial / UPI", value: "6NUEWEAB (MW-GM100-UNIT-001)", mono: true },
            { label: "Manufacturing Corridor", value: "Shenzhen, China → European Union", mono: false },
            { label: "Live DPP UUID", value: mwSample ? mwSample.uuid : "fd7e0584-b6c2-4dbc-be8d-01817c81eb40", mono: true, copyable: true },
            { label: "On-Chain SHA-256 Digest", value: mwSample ? mwSample.sha256_prefix : "e947d510bae1ef5a", fullValue: (mwSample && mwSample.sha256_full) || "e947d510bae1ef5a38bbd61bfd581a4159b431541a13ad89b98759fadd88dca4", mono: true, copyable: true },
          ],
          privacyNote: "Verified 1:1 against IOTA Mainnet storage and moovwave.com's live DNS CNAME. Retail buyer identities are never stored on-chain.",
          links: [
            { label: "Open Live EN 18223 Passport ↗", url: mwSample ? mwSample.verify_url : "https://orobo.io/dpp/fd7e0584-b6c2-4dbc-be8d-01817c81eb40", primary: true },
            { label: "Verify On-Chain Object ↗", url: mwSample ? mwSample.explorer_url : storeUrl, primary: false },
          ],
        },
      },
      {
        key: "oro-co-alba",
        filterGroup: "demo",
        isDemo: true,
        toneClass: "sw2-oo-card--demo",
        tagClass: "sw2-oo-tag--demo",
        tagText: "CUSTOMER DEMO · HASH VERIFIED",
        metaRight: fmtInt(albaCount) + " CERAMIC TILES",
        emblemKind: "ceramic_tile",
        monogram: "AC",
        accent: "#b45309",
        title: "Alba Concepts (Customer Demo)",
        spec: "23.26 kg CO2e · 87% Recyclable",
        sub: "ALBA-001 & ALBA-002 ceramic tile templates listing placeholder maker “Demo Cerámica S.L.”",
        footLeft: "Netherlands · Onboarding Demo",
        sampleUrl: albaSample ? albaSample.verify_url : "https://orobo.io/dpp/610d01c9-fa79-43d5-855e-84ad2b7428f5",
        sampleUuid: albaSample ? albaSample.uuid : "610d01c9-fa79-43d5-855e-84ad2b7428f5",
        proofCard: {
          id: "oro-co-alba",
          projectId: "orobo",
          projectName: "Orobo EU Product Passports (EN 18223)",
          categoryBadge: "CUSTOMER DEMO",
          provenanceTier: "demo",
          provenanceLabel: "CUSTOMER DEMO · SHA-256 VERIFIED",
          isDemo: true,
          demoNotice: "Customer template demo: both SHA-256 hashes match IOTA Mainnet 1:1, but the JSON manufacturer field (“Demo Cerámica S.L.”) proves these 2 tiles are onboarding templates rather than commercial shipments.",
          title: "Alba Concepts — Ceramic Tile Demo (ALBA-001 & 002)",
          subtitle: "Real IOTA Mainnet hash anchors created as a circular-construction customer demo",
          emblem: { kind: "ceramic_tile", monogram: "AC", accent: "#b45309" },
          heroStat: {
            label: "DISCLOSED CARBON & CIRCULARITY",
            value: "23.26 kg CO2e",
            sub: "87% recyclability · labeled Customer Demo",
          },
          timestampUtc: "2026-09-24",
          fields: [
            { label: "Customer Organization", value: "Alba Concepts (Netherlands — Circular Construction)", mono: false },
            { label: "Template Manufacturer Field", value: "Demo Cerámica S.L. (confirms pilot/template status)", mono: false },
            { label: "ALBA-001 UUID / SHA-256", value: "610d01c9-fa79-43d5-855e-84ad2b7428f5 (49c39bfeac581…)", fullValue: "610d01c9-fa79-43d5-855e-84ad2b7428f5", mono: true, copyable: true },
            { label: "ALBA-002 UUID / SHA-256", value: "3a4da24f-1939-43f5-bdae-d05e1f01482d (7a2ee76022a7e…)", fullValue: "3a4da24f-1939-43f5-bdae-d05e1f01482d", mono: true, copyable: true },
          ],
          privacyNote: "Explicitly badged CUSTOMER DEMO: while both hashes match IOTA Mainnet 1:1, the JSON manufacturer name “Demo Cerámica S.L.” proves these 2 items are onboarding/sales templates rather than shipped commercial tiles.",
          links: [
            { label: "Open Live Demo Passport (ALBA-001) ↗", url: "https://orobo.io/dpp/610d01c9-fa79-43d5-855e-84ad2b7428f5", primary: true },
            { label: "Verify On-Chain Object ↗", url: albaSample ? albaSample.explorer_url : storeUrl, primary: false },
          ],
        },
      },
    ];
  }

  function buildIndividualOroboProofCard(p) {
    var specSummary = [];
    if (p.rated_energy_kwh !== null) specSummary.push(fmtDec(p.rated_energy_kwh, p.rated_energy_kwh >= 100 ? 0 : 2) + " kWh");
    if (p.mass_kg !== null) specSummary.push(fmtDec(p.mass_kg, p.mass_kg >= 100 ? 0 : 2) + " kg");
    if (!specSummary.length) specSummary.push(p.is_demo ? "Customer template demo" : "Consumer DPP item");

    var fields = [
      { label: "Live EN 18223 UUID", value: p.uuid || "—", fullValue: p.uuid || "—", mono: true, copyable: Boolean(p.uuid) },
      { label: "Verified Company", value: p.company + (p.country ? " (" + p.country + ")" : ""), mono: false },
      { label: "Manufacturer / OEM", value: p.manufacturer, mono: false },
      { label: "Product / Hardware Model", value: p.product_model, mono: false },
      { label: "EU VAT / UPI Identifier", value: p.eu_vat, fullValue: p.eu_vat, mono: true, copyable: p.eu_vat !== "—" },
      { label: "On-Chain SHA-256 Digest", value: p.sha256_prefix, fullValue: p.sha256_full || p.sha256_prefix, mono: true, copyable: true },
      { label: "Immutability Lock", value: fmtInt(p.lock_days) + " days" + (p.lock_until ? " (until " + p.lock_until + ")" : " (~10 years)"), mono: true },
      { label: "Anchored Date (UTC)", value: p.date, mono: true },
    ];
    if (p.object_id) {
      fields.splice(1, 0, { label: "On-Chain Dynamic Field ID", value: shortHex(p.object_id, 14, 8), fullValue: p.object_id, mono: true, copyable: true });
    }
    if (p.serial) {
      fields.splice(4, 0, { label: "Serial / Fleet Range", value: p.serial, mono: true });
    }
    if (p.specs) {
      fields.splice(5, 0, { label: "Disclosed Technical Specs", value: p.specs, mono: false });
    }

    var links = [
      { label: "Open Live EN 18223 Passport ↗", url: p.verify_url, primary: true },
      { label: "Verify On-Chain Object ↗", url: p.explorer_url, primary: false },
    ];
    if (p.store_url && p.store_url !== p.explorer_url) {
      links.push({ label: "Inspect Traceability Store ↗", url: p.store_url, primary: false });
    }

    return {
      id: p.key,
      projectId: "orobo",
      projectName: "Orobo EU Product Passports (EN 18223)",
      categoryBadge: p.is_demo ? "CUSTOMER DEMO" : "EN 18223 LIVE PASSPORT",
      provenanceTier: p.is_demo ? "demo" : "tier1_onchain",
      provenanceLabel: p.is_demo ? "CUSTOMER DEMO · SHA-256 MATCH" : "TIER 1 · EN 18223 SHA-256 MATCH",
      isDemo: p.is_demo,
      demoNotice: p.is_demo
        ? "Flagged transparently as a customer onboarding demo: SHA-256 hash matches IOTA Mainnet 1:1, while the JSON manufacturer field lists placeholder “Demo Ceramica S.L.”."
        : "",
      title: p.product_model,
      subtitle: p.company + (p.manufacturer && p.manufacturer !== "—" ? " × " + p.manufacturer : ""),
      emblem: { kind: p.emblem_kind, monogram: p.monogram, accent: p.accent },
      heroStat: {
        label: p.rated_energy_kwh !== null ? "PACK SPECIFICATION" : "PASSPORT RECORD",
        value: specSummary.join(" · "),
        sub: "Anchored " + p.date + " · Locked " + fmtInt(p.lock_days) + "d",
      },
      timestampUtc: p.date,
      fields: fields,
      privacyNote: p.is_demo
        ? "This passport's SHA-256 digest is genuinely anchored on IOTA Mainnet, but its manufacturer field (“Demo Cerámica S.L.”) identifies it as an onboarding template rather than commercial inventory."
        : "Public EN 18223 product technical sheet matches Orobo's on-chain IOTA Mainnet traceability hash byte-for-byte. Private supplier pricing and buyer details remain off-chain.",
      links: links,
    };
  }

  function renderOroboGallery(container, snapshot, opts) {
    if (!container) return;
    ensureGalleryCss();

    var snap = snapshot || {};
    var o = opts || {};
    var rwt = snap.realworld_live_telemetry || {};
    var oroWrap = rwt.orobo_dpp_store || {};
    var oro = oroWrap.data || oroWrap || {};
    var en = oro.en18223_verified_partners || {};

    var storeId = String(oro.traceability_store_id || "0x206422a1e17d20b566d3431c390dc5b66ebdf34678791479901841227b9d6796");
    var storeUrl = "https://iotascan.com/mainnet/object/" + encodeURIComponent(storeId);

    var rawSamples =
      Array.isArray(en.featured_passports) && en.featured_passports.length
        ? en.featured_passports
        : FALLBACK_OROBO_PASSPORTS;
    var samplePassports = rawSamples.map(function (item, idx) {
      return normalizeSamplePassport(item, idx, storeUrl);
    });

    var companyCards = buildOroboCompanyCards(en, storeUrl, samplePassports);
    var totalStoreDpps = num(oro.total_dpps_store) || 457;
    var matchedDpps = num(en.matched_dpps_count) || 93;
    var unpublishedPrivate = num(en.unpublished_private_dpps) || Math.max(0, totalStoreDpps - matchedDpps);
    var durapowerPacks = num(en.durapower_total_packs) || 89;
    var durapowerMwh = num(en.durapower_mwh_dec_packs) || 22.75;
    var durapowerMass = num(en.durapower_mass_metric_tons) || 139.86;
    var allTimeGas = num(en.all_time_gas_cost_iota) || 4.7733;
    var sponsorBal = num(oro.sponsor_balance_iota) || 15.57;
    var totalDids = num(en.total_mainnet_dids) || 23;
    var cnameCount = num(en.live_cname_domains_count) || 9;
    var cats = oro.categories || {};
    var privConstruction = num(cats.construction) || 294;
    var privFood = num(cats.food_beverages) || 43;
    var privElec = (num(cats.consumer_electronics) || 12) + (num(cats.electronics) || 1) - 2;

    var state = {
      filter: o.initialFilter || "all",
    };

    var section = document.createElement("section");
    section.className = "sw2-section" + (o.inline ? " sw2-section--inline" : "");
    section.setAttribute("data-sw2-module", "orobo-gallery");

    section.innerHTML =
      '<div class="sw2-header">' +
      "<div>" +
      '<div class="sw2-kicker">OROBO EU DIGITAL PRODUCT PASSPORTS · EN 18223 CRYPTOGRAPHIC AUDIT</div>' +
      '<h2 class="sw2-title">Verified European Industrial &amp; Battery Passports</h2>' +
      '<p class="sw2-subtitle">Byte-for-byte SHA-256 cryptographic matches linking public ' +
      termBtn("en_18223_dpp", "EN 18223 product passports") +
      " (<code>orobo.io/dpp/</code>) directly to Orobo’s immutable IOTA Mainnet store (<code>" +
      esc(shortHex(storeId, 10, 4)) +
      "</code>). Click any company card or sample passport below to inspect the live proof.</p>" +
      "</div>" +
      '<div class="sw2-mono sw2-c-muted" style="font-size:11.5px;">' +
      "<strong>" + fmtInt(matchedDpps) + "</strong> matched · <strong>" + fmtInt(unpublishedPrivate) + "</strong> private · <strong>" + fmtInt(cnameCount) + "</strong> DNS CNAMEs" +
      "</div>" +
      "</div>" +
      '<div class="sw2-kpi-strip sw2-kpi-strip--4">' +
      '<div class="sw2-kpi"><div class="sw2-kpi-label">Hash-Matched ' + termBtn("dpp", "DPPs") + '</div><div class="sw2-kpi-value sw2-c-emerald">' + fmtInt(matchedDpps) + '</div><div class="sw2-kpi-sub">of ' + fmtInt(totalStoreDpps) + " store DPPs (" + fmtInt(unpublishedPrivate) + " private)</div></div>" +
      '<div class="sw2-kpi"><div class="sw2-kpi-label">Durapower EV Packs</div><div class="sw2-kpi-value sw2-c-cobalt">' + fmtInt(durapowerPacks) + '</div><div class="sw2-kpi-sub">' + fmtDec(durapowerMwh, 2) + " MWh · " + fmtDec(durapowerMass, 2) + " t (Dec 2026)</div></div>" +
      '<div class="sw2-kpi"><div class="sw2-kpi-label">Named Legal Entities</div><div class="sw2-kpi-value">5</div><div class="sw2-kpi-sub">4 commercial + 1 customer demo</div></div>' +
      '<div class="sw2-kpi"><div class="sw2-kpi-label">All-Time IOTA Gas</div><div class="sw2-kpi-value">' + fmtIota(allTimeGas, 2) + '</div><div class="sw2-kpi-sub">' + fmtIota(sponsorBal, 2) + " runway · " + fmtInt(totalDids) + " DIDs</div></div>" +
      "</div>" +
      '<div class="sw2-toolbar">' +
      '<div class="sw2-pills" role="tablist" aria-label="Filter Orobo companies"></div>' +
      "</div>" +
      '<div class="sw2-oo-grid sw2-oo-grid--companies" data-oo-grid="orobo-companies"></div>' +
      '<div class="sw2-oo-subhead">' +
      '<div class="sw2-h3" style="margin:0;">Direct Live EN 18223 Sample Passports</div>' +
      '<span class="sw2-mono sw2-c-muted" style="font-size:11px;">1-click verification to orobo.io/dpp/ &amp; IOTA Explorer</span>' +
      "</div>" +
      '<div class="sw2-oo-samples" data-oo-grid="orobo-samples"></div>' +
      '<div class="sw2-oo-privacy-grid">' +
      '<div class="sw2-note-bar sw2-note-bar--privacy">' +
      "<strong>" + fmtInt(unpublishedPrivate) + " Unpublished Private DPPs (Privacy Boundary):</strong> Includes <strong>" +
      fmtInt(privConstruction) + "</strong> construction, <strong>" + fmtInt(privFood) + "</strong> food &amp; beverage, <strong>" +
      fmtInt(Math.max(11, privElec)) + "</strong> electronics, <strong>11</strong> Dec-21 battery packs, and <strong>1</strong> <code>pending_deletion</code> record (locked until 2030-12-24). Only hashes &amp; category tags live on IOTA; product sheets stay private off-chain." +
      "</div>" +
      '<div class="sw2-note-bar sw2-note-bar--warn">' +
      "<strong>" + fmtInt(cnameCount) + " Live Partner DNS CNAMEs &amp; JWS Audit:</strong> Partner domains (<code>durapowergroup.com</code>, <code>glcrecycle.com</code>, <code>moovwave.com</code>, <code>worldfoodchain.io</code>, <code>metafarms.io</code>, <code>re-useproperties.nl</code>, <code>xctuality.com</code>, <code>ndara.io</code>, <code>orobo.tech</code>) route via live CNAME to Orobo. Transparent audit note: 9/9 currently fail strict cryptographic JWS signature verification against on-chain <code>#key-1</code> (6/9 expired Dec 2026)." +
      "</div>" +
      "</div>";

    container.innerHTML = "";
    container.appendChild(section);

    var pillsWrap = section.querySelector(".sw2-pills");
    var compWrap = section.querySelector('[data-oo-grid="orobo-companies"]');
    var sampWrap = section.querySelector('[data-oo-grid="orobo-samples"]');

    var compByKey = {};
    companyCards.forEach(function (c) { compByKey[c.key] = c; });
    var sampByKey = {};
    samplePassports.forEach(function (p) { sampByKey[p.key] = p; });

    var FILTER_DEFS = [
      { id: "all", label: "All Proven (5 Companies)", count: 5 },
      { id: "batteries", label: "EV Bus & Crane Batteries (89)", count: 2 },
      { id: "recycled_consumer", label: "Recycled & Consumer (2)", count: 2 },
      { id: "demo", label: "Customer Demo (2)", count: 1 },
    ];

    function renderPills() {
      pillsWrap.innerHTML = FILTER_DEFS.map(function (f) {
        var active = state.filter === f.id;
        return (
          '<button type="button" class="sw2-pill' + (active ? " is-active" : "") + '" data-oro-filter="' + esc(f.id) + '" aria-pressed="' + (active ? "true" : "false") + '">' +
          esc(f.label) + "</button>"
        );
      }).join("");
    }

    function renderCompanies() {
      var list = companyCards.filter(function (c) {
        if (state.filter === "all") return true;
        return c.filterGroup === state.filter;
      });

      compWrap.innerHTML = list
        .map(function (c) {
          return (
            '<button type="button" class="sw2-oo-card ' + esc(c.toneClass) + '" data-oro-company="' + esc(c.key) + '" aria-label="Inspect ' + esc(c.title) + ' EN 18223 proof">' +
            '<div class="sw2-oo-card-top">' +
            '<span class="sw2-oo-tag ' + esc(c.tagClass) + '">' + esc(c.tagText) + "</span>" +
            '<span class="sw2-oo-meta-right">' + esc(c.metaRight) + "</span>" +
            "</div>" +
            '<div class="sw2-oo-media sw2-oo-media--company">' +
            '<span class="sw2-oo-monogram">' + esc(c.monogram) + "</span>" +
            '<div class="sw2-oo-silhouette">' + silhouetteSvg(c.emblemKind, c.accent) + "</div>" +
            '<span class="sw2-oo-media-pill">EN 18223</span>' +
            "</div>" +
            '<div class="sw2-oo-body">' +
            '<div class="sw2-oo-title">' + esc(c.title) + "</div>" +
            '<div class="sw2-oo-spec">' + esc(c.spec) + "</div>" +
            '<div class="sw2-oo-sub">' + esc(c.sub) + "</div>" +
            '<div class="sw2-oo-foot">' +
            "<span>" + esc(c.footLeft) + "</span>" +
            '<span class="sw2-oo-cta">Inspect Proof ↗</span>' +
            "</div>" +
            "</div>" +
            "</button>"
          );
        })
        .join("");

      // Filter sample strip synchronously
      var visibleSamples = samplePassports.filter(function (p) {
        if (state.filter === "all") return true;
        if (state.filter === "demo") return p.is_demo;
        if (state.filter === "batteries") {
          return !p.is_demo && (p.company.toLowerCase().indexOf("vdl") !== -1 || p.company.toLowerCase().indexOf("spierings") !== -1);
        }
        if (state.filter === "recycled_consumer") {
          return !p.is_demo && (p.company.toLowerCase().indexOf("glc") !== -1 || p.company.toLowerCase().indexOf("moovwave") !== -1);
        }
        return true;
      });

      sampWrap.innerHTML = visibleSamples
        .map(function (p) {
          var badgeCls = p.is_demo ? "sw2-oo-tag--demo" : "sw2-oo-tag--cobalt";
          var badgeLbl = p.is_demo ? "CUSTOMER DEMO" : "LIVE UUID";
          var statTxt =
            p.rated_energy_kwh !== null
              ? fmtDec(p.rated_energy_kwh, p.rated_energy_kwh >= 100 ? 0 : 2) + " kWh" + (p.mass_kg ? " · " + fmtInt(p.mass_kg) + " kg" : "")
              : p.mass_kg !== null
              ? fmtDec(p.mass_kg, 2) + " kg" + (p.is_demo ? " · Tile Demo" : "")
              : p.is_demo
              ? "Ceramic Tile Demo"
              : "Bio-Acetate DPP";
          return (
            '<button type="button" class="sw2-oo-sample-btn" data-oro-sample="' + esc(p.key) + '" aria-label="Open live passport ' + esc(p.product_model) + '">' +
            '<div class="sw2-oo-sample-top">' +
            '<span class="sw2-oo-tag ' + badgeCls + '">' + esc(badgeLbl) + "</span>" +
            '<span class="sw2-oo-meta-right">' + esc(p.date) + "</span>" +
            "</div>" +
            '<div class="sw2-oo-sample-title">' + esc(p.company + " · " + p.product_model) + "</div>" +
            '<div class="sw2-oo-sample-meta">' + esc(statTxt) + " · <code>" + esc(p.uuid ? p.uuid.slice(0, 13) + "…" : "—") + "</code></div>" +
            "</button>"
          );
        })
        .join("");
    }

    pillsWrap.addEventListener("click", function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest("[data-oro-filter]") : null;
      if (!btn) return;
      state.filter = btn.getAttribute("data-oro-filter") || "all";
      renderPills();
      renderCompanies();
    });

    bindScrollSafeCards(compWrap, "[data-oro-company]", "data-oro-company", function (key, btnEl) {
      var c = compByKey[key];
      if (!c) return;
      openCard(c.proofCard, btnEl);
    });

    bindScrollSafeCards(sampWrap, "[data-oro-sample]", "data-oro-sample", function (key, btnEl) {
      var p = sampByKey[key];
      if (!p) return;
      openCard(buildIndividualOroboProofCard(p), btnEl);
    });

    renderPills();
    renderCompanies();

    if (typeof SW2.bindGlossary === "function") {
      SW2.bindGlossary(section, snap);
    }
  }

  SW2.renderOtomorphGallery = renderOtomorphGallery;
  SW2.renderOroboGallery = renderOroboGallery;
})(typeof window !== "undefined" ? window : globalThis);
