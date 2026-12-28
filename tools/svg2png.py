#!/usr/bin/env python3
"""Rasterize an animated SVG scene to PNG for engine use.

Phaser/canvas can't play SVG animation, so we convert: render the SVG at a
chosen scale to a still PNG (static backdrop / sprite), optionally at several
animation offsets by pausing CSS animations at a given time.

Usage: python3 tools/svg2png.py mocks/shop.svg .verify/shop.png [scale]
"""
import sys, pathlib
from playwright.sync_api import sync_playwright

src = pathlib.Path(sys.argv[1]).resolve()
out = pathlib.Path(sys.argv[2]).resolve()
scale = float(sys.argv[3]) if len(sys.argv) > 3 else 2.0

with sync_playwright() as p:
    b = p.chromium.launch(headless=True, args=['--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 720, 'height': 1560}, device_scale_factor=scale)
    pg.goto(src.as_uri(), wait_until='networkidle')
    pg.wait_for_timeout(400)
    out.parent.mkdir(parents=True, exist_ok=True)
    pg.screenshot(path=str(out), clip={'x': 0, 'y': 0, 'width': 720, 'height': 1560})
    b.close()
print(f'wrote {out} at {scale}x')
