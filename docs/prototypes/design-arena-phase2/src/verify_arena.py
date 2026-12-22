#!/usr/bin/env python3
"""Headless Playwright verification suite for the IOTA Analyzer Phase-2 Design Preference Arena.

Verifies under BOTH file:/// and isolated page.set_content(html) (srcdoc simulation):
1. All 9/9 <img> assets across rounds 1..3 load cleanly at exact naturalWidth=1600, naturalHeight=900,
   with 0 .option-img-error nodes.
2. Strict blindness across all 3 voting rounds, inside the open Lightbox, and on Auswertung prior to reveal
   (0 leaks of variantId, source, or internalTitle).
3. Forbidden-unit regex audit (?i)\\b[nkmgt]iota\\b|\\bsmr\\b and forbidden dismissive HFT framing audit
   across all 9 raw HTML sources + arena-spec.json.
4. Full interactive flow: quick-tag toggles, note input blocking hotkeys ('12ts'), click & keyboard voting,
   Zoom & Flip Lightbox (ArrowRight, '2', Escape), Auswertung reveal toggle, Markdown copy preview,
   and compact votes.json download (no Base64 data:image bloat, relative assets/p2-*.png paths preserved).
5. Zero console.error messages and zero uncaught pageerror exceptions across both contexts.
"""

from __future__ import annotations

import json
import re
from pathlib import Path

from playwright.sync_api import Page, sync_playwright

ROOT = Path(__file__).resolve().parent.parent
SPEC_PATH = ROOT / "arena-spec.json"
INDEX_PATH = ROOT / "index.html"
HTML_RAW_DIR = ROOT / "src" / "html_raw"

FORBIDDEN_UNIT_RE = re.compile(r"(?i)\b[nkmgt]iota\b|\bsmr\b")
FORBIDDEN_FRAMING_RE = re.compile(r"(?i)bot-heavy|hft noise|bot noise")


def audit_sources() -> None:
    html_files = sorted(HTML_RAW_DIR.glob("p2-*.html"))
    assert len(html_files) == 9, f"Expected 9 raw HTML sources, found {len(html_files)}"
    for hf in html_files:
        text = hf.read_text(encoding="utf-8")
        u_hits = FORBIDDEN_UNIT_RE.findall(text)
        assert not u_hits, f"Forbidden unit(s) {u_hits} found in {hf.name}"
        f_hits = FORBIDDEN_FRAMING_RE.findall(text)
        assert not f_hits, f"Forbidden framing {f_hits} found in {hf.name}"

    spec_text = SPEC_PATH.read_text(encoding="utf-8")
    assert not FORBIDDEN_UNIT_RE.findall(spec_text), "Forbidden unit found in arena-spec.json"
    assert not FORBIDDEN_FRAMING_RE.findall(spec_text), "Forbidden framing found in arena-spec.json"
    print(f"[PASS] Source audits: 0 forbidden units & 0 dismissive HFT tags across {len(html_files)} HTML files + spec")


def check_images_and_blindness(
    page: Page,
    rounds: list[dict],
    secret_tokens: list[tuple[str, str]],
    ctx_label: str,
) -> None:
    total_imgs = 0
    for r_idx, rnd in enumerate(rounds):
        if r_idx > 0:
            page.click(f'button[data-goto-round="{r_idx}"]')
        page.wait_for_selector(".option-img")
        page.wait_for_function(
            """() => {
                const imgs = Array.from(document.querySelectorAll('.option-img'));
                return imgs.length === 3 && imgs.every(i => i.complete && i.naturalWidth > 0);
            }"""
        )
        assert page.locator(".option-img-error").count() == 0, (
            f"[{ctx_label}] .option-img-error rendered on round {r_idx+1}"
        )
        dims = page.evaluate(
            """() => Array.from(document.querySelectorAll('.option-img')).map(i => ({
                complete: i.complete,
                w: i.naturalWidth,
                h: i.naturalHeight
            }))"""
        )
        assert len(dims) == 3, f"[{ctx_label}] Expected 3 images on round {r_idx+1}, got {len(dims)}"
        for d in dims:
            assert d["complete"] and d["w"] == 1600 and d["h"] == 900, (
                f"[{ctx_label}] Image integrity failed on round {r_idx+1}: {d}"
            )
            total_imgs += 1

        visible_text = page.evaluate("() => document.body.innerText")
        for src_rnd, token in secret_tokens:
            assert token not in visible_text, (
                f"[{ctx_label}] BLINDNESS LEAK on {rnd['id']}: '{token}' (from {src_rnd}) visible!"
            )
        for lbl in ("Option A", "Option B", "Option C"):
            assert lbl in visible_text, f"[{ctx_label}] Missing blind label '{lbl}' on {rnd['id']}"

    assert total_imgs == 9, f"[{ctx_label}] Expected 9 images checked, got {total_imgs}"
    print(f"[PASS] [{ctx_label}] Image integrity: all {total_imgs}/9 <img> loaded at exact 1600x900 (0 broken)")
    print(f"[PASS] [{ctx_label}] Strict blindness: 0 variantId/source/internalTitle leaks across rounds 1..3")


def verify_arena() -> None:
    assert SPEC_PATH.is_file(), f"Missing {SPEC_PATH}"
    assert INDEX_PATH.is_file(), f"Missing {INDEX_PATH}"

    spec = json.loads(SPEC_PATH.read_text(encoding="utf-8"))
    rounds = spec["rounds"]
    assert spec["arenaId"] == "iota-analyzer-phase2-v1"
    assert len(rounds) == 3, f"Expected 3 rounds, found {len(rounds)}"

    secret_tokens: list[tuple[str, str]] = []
    for rnd in rounds:
        for opt in rnd["options"]:
            secret_tokens.append((rnd["id"], opt["variantId"]))
            secret_tokens.append((rnd["id"], opt["source"]))
            secret_tokens.append((rnd["id"], opt["internalTitle"]))

    audit_sources()

    console_errors: list[str] = []
    page_errors: list[str] = []
    index_html = INDEX_PATH.read_text(encoding="utf-8")

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)

        # ------------------------------------------------------------------
        # CONTEXT A: isolated page.set_content(html) (simulating T3 srcdoc)
        # ------------------------------------------------------------------
        ctx_srcdoc = browser.new_context(viewport={"width": 1600, "height": 1000})
        page_srcdoc = ctx_srcdoc.new_page()
        page_srcdoc.on(
            "console",
            lambda msg: console_errors.append(f"[srcdoc] {msg.text}") if msg.type == "error" else None,
        )
        page_srcdoc.on("pageerror", lambda err: page_errors.append(f"[srcdoc] {err}"))
        page_srcdoc.set_content(index_html, wait_until="load")
        check_images_and_blindness(page_srcdoc, rounds, secret_tokens, "srcdoc")
        ctx_srcdoc.close()

        # ------------------------------------------------------------------
        # CONTEXT B: actual file:/// index.html + full interactive flow
        # ------------------------------------------------------------------
        ctx_file = browser.new_context(
            viewport={"width": 1600, "height": 1000},
            accept_downloads=True,
        )
        page = ctx_file.new_page()
        page.on(
            "console",
            lambda msg: console_errors.append(f"[file] {msg.text}") if msg.type == "error" else None,
        )
        page.on("pageerror", lambda err: page_errors.append(f"[file] {err}"))
        page.goto(INDEX_PATH.resolve().as_uri(), wait_until="load")

        check_images_and_blindness(page, rounds, secret_tokens, "file:///")

        # Return to Round 1
        page.click('button[data-goto-round="0"]')
        page.wait_for_selector("#round-note-input")

        # 1. Quick-feedback tags toggle
        tag_btns = page.locator(".tag-chip")
        assert tag_btns.count() >= 4, "Expected >= 4 quick-tag pills"
        tag_btns.nth(0).click()
        tag_btns.nth(4).click()
        assert "is-selected" in (tag_btns.nth(0).get_attribute("class") or "")
        assert "is-selected" in (tag_btns.nth(4).get_attribute("class") or "")
        tag_btns.nth(4).click()
        assert "is-selected" not in (tag_btns.nth(4).get_attribute("class") or "")
        tag_btns.nth(4).click()
        assert "is-selected" in (tag_btns.nth(4).get_attribute("class") or "")
        print("[PASS] Quick-feedback tags toggle active state cleanly")

        # 2. Note input blocks global hotkeys ('1', '2', 't', 's')
        note_input = page.locator("#round-note-input")
        note_input.click()
        note_input.type("Test 12ts — ruhiger Header & klares Raster")
        assert note_input.input_value() == "Test 12ts — ruhiger Header & klares Raster"
        assert page.locator(".round-indicator").inner_text().strip() == "01 / 03"
        assert page.locator('button[data-goto-round="0"] .pill-check').count() == 0
        page.keyboard.press("Escape")
        print("[PASS] Note input ('12ts') blocks global vote hotkeys")

        # 3. Full-Screen Zoom & Flip Lightbox
        page.locator('.option-stage-btn[data-open-lb="0"]').click()
        page.wait_for_selector("#lightbox.is-open")
        assert "Option A" in page.locator("#lb-title").inner_text()
        page.keyboard.press("ArrowRight")
        assert "Option B" in page.locator("#lb-title").inner_text()
        page.keyboard.press("ArrowRight")
        assert "Option C" in page.locator("#lb-title").inner_text()
        page.keyboard.press("2")
        assert "Option B" in page.locator("#lb-title").inner_text()

        lb_text = page.locator("#lightbox").inner_text()
        for _, token in secret_tokens:
            assert token not in lb_text, f"BLINDNESS LEAK in lightbox: '{token}'"

        page.keyboard.press("Escape")
        assert "is-open" not in (page.locator("#lightbox").get_attribute("class") or "")
        print("[PASS] Zoom & Flip Lightbox (ArrowRight, '2', Escape, 0 leaks)")

        # 4. Voting flow via click & hotkeys across all 3 rounds
        page.click('button[data-vote-option="0"]')  # Round 1 -> Option A
        assert page.locator('button[data-goto-round="0"] .pill-check').count() == 1
        assert page.locator(".round-indicator").inner_text().strip() == "02 / 03"

        page.keyboard.press("2")  # Round 2 -> Option B
        assert page.locator('button[data-goto-round="1"] .pill-check').count() == 1
        assert page.locator(".round-indicator").inner_text().strip() == "03 / 03"

        page.keyboard.press("3")  # Round 3 -> Option C -> auto-advances to Auswertung
        page.wait_for_selector(".summary-shell")
        print("[PASS] Voting flow (click + keys 2/3) marked ✓ pills & auto-advanced to Auswertung")

        # 5. Auswertung: blindness before reveal, reveal toggle, Markdown copy, compact votes.json export
        assert page.locator(".summary-card").count() == 3, "Expected 3 round cards in Auswertung"
        summary_before = page.locator(".summary-list").inner_text()
        for _, token in secret_tokens:
            assert token not in summary_before, (
                f"BLINDNESS LEAK in Auswertung summary cards before reveal: '{token}'"
            )

        page.click("#btn-toggle-reveal")
        page.wait_for_selector(".reveal-tally")
        summary_after = page.locator(".summary-list").inner_text()
        for rnd in rounds:
            for opt in rnd["options"]:
                assert opt["internalTitle"] in summary_after
                assert opt["source"] in summary_after
                assert opt["variantId"] in summary_after

        page.click("#btn-copy-md")
        page.wait_for_selector("#copy-status-banner.is-visible")
        page.click(".markdown-preview-box summary")
        md_preview = page.locator("#md-preview-pre").inner_text()
        assert "iota-analyzer-phase2-v1" in md_preview
        assert "Test 12ts — ruhiger Header & klares Raster" in md_preview
        assert "p2-r01-tabbed-workstation" in md_preview

        with page.expect_download() as dl_info:
            page.click("#btn-download-json")
        download = dl_info.value
        assert download.suggested_filename == "iota-analyzer-phase2-v1-votes.json"
        dl_path = download.path()
        assert dl_path is not None
        raw_json = Path(dl_path).read_text(encoding="utf-8")
        assert "data:image" not in raw_json, "Exported votes.json contains Base64 data:image bloat!"
        exported = json.loads(raw_json)
        assert exported["arenaId"] == "iota-analyzer-phase2-v1"
        assert exported["votedCount"] == 3
        assert exported["totalRounds"] == 3
        assert len(exported["rounds"]) == 3
        # Check relative image paths preserved
        assert "assets/p2-r01-a.png" in raw_json
        print(
            f"[PASS] Auswertung: blindness pre-reveal, reveal toggle, Markdown copy & compact votes.json ({len(raw_json)} bytes)"
        )

        ctx_file.close()
        browser.close()

    assert len(console_errors) == 0, f"Browser console errors: {console_errors}"
    assert len(page_errors) == 0, f"Uncaught page errors: {page_errors}"
    print("[PASS] Zero console errors and zero uncaught page errors across BOTH file:/// and srcdoc contexts")
    print("\nALL PHASE-2 PLAYWRIGHT VERIFICATION GATES PASSED 100%!")


if __name__ == "__main__":
    verify_arena()
