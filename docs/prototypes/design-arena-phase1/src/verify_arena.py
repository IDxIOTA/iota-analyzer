#!/usr/bin/env python3
"""Headless Playwright verification suite for the IOTA Analyzer Phase-1 Design Preference Arena.

Verifies against the actual file:/// index.html:
1. All 18 <img> assets across rounds 1..6 load cleanly with exact naturalWidth=1600, naturalHeight=900.
2. Strict blindness across all 6 voting rounds (no variantId, source, or internalTitle in visible body text).
3. Automated forbidden-unit regex audit (?i)\\b[nkmgt]iota\\b|\\bsmr\\b across HTML source artifacts.
4. Interactive controls: quick tag toggling, note input blocking hotkeys ('12ts'), voting via click and keyboard
   shortcuts, Full-Screen Zoom & Flip Lightbox (ArrowRight, '2', Escape), Auswertung reveal toggle,
   copy feedback action, votes.json download trigger, and zero console/page errors.
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
SPEC_PATH = ROOT / "arena-spec.json"
INDEX_PATH = ROOT / "index.html"
HTML_RAW_DIR = ROOT / "src" / "html_raw"

FORBIDDEN_UNIT_RE = re.compile(r"(?i)\b[nkmgt]iota\b|\bsmr\b")


def audit_forbidden_units() -> int:
    html_files = sorted(HTML_RAW_DIR.glob("*.html"))
    assert len(html_files) >= 12, f"Expected >= 12 raw HTML sources, found {len(html_files)}"
    for hf in html_files:
        text = hf.read_text(encoding="utf-8")
        hits = FORBIDDEN_UNIT_RE.findall(text)
        assert not hits, f"Forbidden unit(s) {hits} found in {hf.name}"
    print(f"[PASS] Forbidden-unit regex audit: 0 matches across {len(html_files)} HTML sources")
    return len(html_files)


def verify_arena() -> None:
    assert SPEC_PATH.is_file(), f"Missing {SPEC_PATH}"
    assert INDEX_PATH.is_file(), f"Missing {INDEX_PATH}"

    spec = json.loads(SPEC_PATH.read_text(encoding="utf-8"))
    rounds = spec["rounds"]
    assert len(rounds) == 6, f"Expected 6 rounds, found {len(rounds)}"

    # Build secret tokens list that MUST NOT leak during blind voting
    secret_tokens: list[tuple[str, str]] = []
    for rnd in rounds:
        for opt in rnd["options"]:
            secret_tokens.append((rnd["id"], opt["variantId"]))
            secret_tokens.append((rnd["id"], opt["source"]))
            secret_tokens.append((rnd["id"], opt["internalTitle"]))

    audit_forbidden_units()

    console_errors: list[str] = []
    page_errors: list[str] = []

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(
            viewport={"width": 1600, "height": 1000},
            accept_downloads=True,
        )
        page = context.new_page()

        page.on(
            "console",
            lambda msg: console_errors.append(msg.text)
            if msg.type == "error"
            else None,
        )
        page.on("pageerror", lambda err: page_errors.append(str(err)))

        file_url = INDEX_PATH.resolve().as_uri()
        page.goto(file_url, wait_until="load")

        # ------------------------------------------------------------------
        # 1. Image integrity + strict blindness check across ALL 6 rounds
        # ------------------------------------------------------------------
        total_imgs_checked = 0
        for r_idx, rnd in enumerate(rounds):
            if r_idx > 0:
                page.click(f'button[data-goto-round="{r_idx}"]')
            page.wait_for_selector(".option-img")

            # Wait for all images in current round to complete loading
            page.wait_for_function(
                """() => {
                    const imgs = Array.from(document.querySelectorAll('.option-img'));
                    return imgs.length > 0 && imgs.every(i => i.complete && i.naturalWidth > 0);
                }"""
            )
            dims = page.evaluate(
                """() => Array.from(document.querySelectorAll('.option-img')).map(i => ({
                    src: i.getAttribute('src'),
                    complete: i.complete,
                    w: i.naturalWidth,
                    h: i.naturalHeight
                }))"""
            )
            assert len(dims) == 3, f"Round {r_idx+1}: expected 3 option images, got {len(dims)}"
            for d in dims:
                assert d["complete"] and d["w"] == 1600 and d["h"] == 900, (
                    f"Image integrity failed on round {r_idx+1}: {d}"
                )
                total_imgs_checked += 1

            visible_text = page.evaluate("() => document.body.innerText")
            for src_rnd, token in secret_tokens:
                assert token not in visible_text, (
                    f"BLINDNESS LEAK on round {rnd['id']}: secret '{token}' (from {src_rnd}) visible!"
                )
            # Also assert blind labels Option A / Option B / Option C exist
            for lbl in ("Option A", "Option B", "Option C"):
                assert lbl in visible_text, f"Missing blind label '{lbl}' on round {rnd['id']}"

        assert total_imgs_checked == 18, f"Expected 18 images checked, got {total_imgs_checked}"
        print(f"[PASS] Image integrity: all {total_imgs_checked}/18 <img> loaded at exact 1600x900")
        print("[PASS] Strict blindness: 0 variantId/source/internalTitle leaks across rounds 1..6")

        # Return to Round 1 for interactive flow tests
        page.click('button[data-goto-round="0"]')
        page.wait_for_selector("#round-note-input")

        # ------------------------------------------------------------------
        # 2. Quick-feedback tag toggles
        # ------------------------------------------------------------------
        tag_btns = page.locator(".tag-chip")
        assert tag_btns.count() >= 2, "Expected at least 2 quick-tag pills"
        tag_btns.nth(0).click()
        tag_btns.nth(2).click()
        assert "is-selected" in (tag_btns.nth(0).get_attribute("class") or "")
        assert "is-selected" in (tag_btns.nth(2).get_attribute("class") or "")
        # Toggle second one off and back on to verify toggleability
        tag_btns.nth(2).click()
        assert "is-selected" not in (tag_btns.nth(2).get_attribute("class") or "")
        tag_btns.nth(2).click()
        assert "is-selected" in (tag_btns.nth(2).get_attribute("class") or "")
        print("[PASS] Quick-feedback tags toggle active state cleanly")

        # ------------------------------------------------------------------
        # 3. Note input MUST NOT trigger hotkeys ('1', '2', 't', 's')
        # ------------------------------------------------------------------
        note_input = page.locator("#round-note-input")
        note_input.click()
        note_input.type("Test 12ts — klare Linien")
        assert note_input.input_value() == "Test 12ts — klare Linien"
        # Confirm we are still on Round 01 / 06 and no vote was accidentally recorded
        round_ind = page.locator(".round-indicator").inner_text()
        assert round_ind.strip() == "01 / 06", f"Hotkey fired inside note input! Indicator={round_ind}"
        assert page.locator('button[data-goto-round="0"] .pill-check').count() == 0
        # Blur input via Escape
        page.keyboard.press("Escape")
        print("[PASS] Note input ('12ts') blocks global vote hotkeys")

        # ------------------------------------------------------------------
        # 4. Full-Screen Zoom & Flip Lightbox (ArrowRight, '2', Escape)
        # ------------------------------------------------------------------
        page.locator('.option-stage-btn[data-open-lb="0"]').click()
        page.wait_for_selector("#lightbox.is-open")
        lb_title_0 = page.locator("#lb-title").inner_text()
        assert "Option A" in lb_title_0, f"Expected Option A in lightbox title, got: {lb_title_0}"

        page.keyboard.press("ArrowRight")
        lb_title_1 = page.locator("#lb-title").inner_text()
        assert "Option B" in lb_title_1, f"ArrowRight did not flip to Option B: {lb_title_1}"

        page.keyboard.press("ArrowRight")
        lb_title_2 = page.locator("#lb-title").inner_text()
        assert "Option C" in lb_title_2, f"ArrowRight did not flip to Option C: {lb_title_2}"

        page.keyboard.press("2")
        lb_title_jump = page.locator("#lb-title").inner_text()
        assert "Option B" in lb_title_jump, f"Key '2' did not jump to Option B: {lb_title_jump}"

        # Blindness inside open lightbox too
        lb_text = page.locator("#lightbox").inner_text()
        for _, token in secret_tokens:
            assert token not in lb_text, f"BLINDNESS LEAK in lightbox: '{token}'"

        page.keyboard.press("Escape")
        assert "is-open" not in (page.locator("#lightbox").get_attribute("class") or "")
        print("[PASS] Zoom & Flip Lightbox (ArrowRight, '2', Escape, blind labels)")

        # ------------------------------------------------------------------
        # 5. Vote across all 6 rounds via click & hotkeys (1, 2, 3, T, B, S)
        # ------------------------------------------------------------------
        # Round 1: button click Option A
        page.click('button[data-vote-option="0"]')
        assert page.locator('button[data-goto-round="0"] .pill-check').count() == 1
        assert page.locator(".round-indicator").inner_text().strip() == "02 / 06"

        # Round 2: keyboard '2' (Option B)
        page.keyboard.press("2")
        assert page.locator('button[data-goto-round="1"] .pill-check').count() == 1
        assert page.locator(".round-indicator").inner_text().strip() == "03 / 06"

        # Round 3: keyboard '3' (Option C)
        page.keyboard.press("3")
        assert page.locator('button[data-goto-round="2"] .pill-check').count() == 1
        assert page.locator(".round-indicator").inner_text().strip() == "04 / 06"

        # Round 4: keyboard 't' (Tie)
        page.keyboard.press("t")
        assert page.locator('button[data-goto-round="3"] .pill-check').count() == 1
        assert page.locator(".round-indicator").inner_text().strip() == "05 / 06"

        # Round 5: keyboard '1' (Option A)
        page.keyboard.press("1")
        assert page.locator('button[data-goto-round="4"] .pill-check').count() == 1
        assert page.locator(".round-indicator").inner_text().strip() == "06 / 06"

        # Round 6: keyboard '3' (Option C) -> auto-advances to Auswertung summary!
        page.keyboard.press("3")
        page.wait_for_selector(".summary-shell")
        print("[PASS] Voting flow (click + keys 1/2/3/T) marked ✓ pills and auto-advanced to Auswertung")

        # ------------------------------------------------------------------
        # 6. Auswertung screen: all 6 rounds, blindness before reveal, reveal toggle, copy & export
        # ------------------------------------------------------------------
        assert page.locator(".summary-card").count() == 6, "Expected 6 round cards in Auswertung"

        # Before clicking reveal toggle, metadata MUST remain hidden (excluding collapsed <details> preview)
        summary_cards_text_before = page.locator(".summary-list").inner_text()
        for _, token in secret_tokens:
            assert token not in summary_cards_text_before, (
                f"Metadata leaked in summary cards before reveal toggle: '{token}'"
            )

        # Toggle reveal metadata ON
        page.click("#btn-toggle-reveal")
        page.wait_for_selector(".reveal-tally")
        summary_cards_text_after = page.locator(".summary-list").inner_text()
        for rnd in rounds:
            for opt in rnd["options"]:
                assert opt["internalTitle"] in summary_cards_text_after, (
                    f"Reveal toggle did not show internalTitle '{opt['internalTitle']}'"
                )
                assert opt["source"] in summary_cards_text_after, (
                    f"Reveal toggle did not show source '{opt['source']}'"
                )
                assert opt["variantId"] in summary_cards_text_after, (
                    f"Reveal toggle did not show variantId '{opt['variantId']}'"
                )

        # Test Copy Feedback Markdown button + expand Markdown preview
        page.click("#btn-copy-md")
        page.wait_for_selector("#copy-status-banner.is-visible")
        page.click(".markdown-preview-box summary")
        md_preview = page.locator("#md-preview-pre").inner_text()
        assert "iota-analyzer-phase1-v1" in md_preview
        assert "Test 12ts — klare Linien" in md_preview
        assert "r01-dual-rail-telemetry" in md_preview

        # Test Download votes.json button
        with page.expect_download() as dl_info:
            page.click("#btn-download-json")
        download = dl_info.value
        assert download.suggested_filename == "iota-analyzer-phase1-v1-votes.json"
        dl_path = download.path()
        assert dl_path is not None
        exported = json.loads(Path(dl_path).read_text(encoding="utf-8"))
        assert exported["arenaId"] == "iota-analyzer-phase1-v1"
        assert exported["votedCount"] == 6
        assert exported["totalRounds"] == 6
        assert len(exported["rounds"]) == 6
        print("[PASS] Auswertung screen: reveal toggle, Markdown copy, and votes.json export verified")

        browser.close()

    assert len(console_errors) == 0, f"Browser console errors detected: {console_errors}"
    assert len(page_errors) == 0, f"Uncaught page errors detected: {page_errors}"
    print("[PASS] Zero console errors and zero uncaught page errors")
    print("\nALL PLAYWRIGHT VERIFICATION GATES PASSED 100%!")


if __name__ == "__main__":
    verify_arena()
