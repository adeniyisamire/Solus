#!/usr/bin/env python3
"""Build Solus launch images (link card, square, vertical, QR, Instagram frames).

Reads live URL from assets/launch/launch-kit.json and uses fresh screenshots in
docs/screenshots/ (run tests/verify_site.mjs first when UI copy changes).
Outputs into assets/launch/ — public files staged by tools/stage_public.py.
"""
from __future__ import annotations

import json
import math
from pathlib import Path

import qrcode
import qrcode.image.svg
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "launch"
SHOTS = ROOT / "docs" / "screenshots"
KIT = json.loads((OUT / "launch-kit.json").read_text(encoding="utf-8"))
LIVE_URL = KIT["liveUrl"]
HOST = LIVE_URL.replace("https://", "").rstrip("/")
CREATOR = KIT.get("creator", "Samuel Adeniyi")

BG = (6, 7, 10)
PANEL = (13, 16, 23)
LINE = (34, 38, 48)
TEXT = (246, 244, 239)
WARM = (245, 242, 236)
MUTED = (182, 182, 186)
DIM = (139, 148, 166)
SIGNAL = (255, 121, 67)
SIGNAL_SOFT = (255, 205, 170)
BLUE = (147, 185, 255)
AMBER = (255, 203, 136)
GREEN = (143, 232, 192)
FONT_DIR = Path("C:/Windows/Fonts")


def font(name: str, size: int) -> ImageFont.FreeTypeFont:
    candidates = [
        FONT_DIR / name,
        Path("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"),
        Path("/Library/Fonts/Arial.ttf"),
    ]
    for p in candidates:
        if p.exists():
            return ImageFont.truetype(str(p), size)
    return ImageFont.load_default()


def sans(size: int, weight: str = "regular") -> ImageFont.FreeTypeFont:
    return font({"regular": "segoeui.ttf", "bold": "segoeuib.ttf", "semibold": "seguisb.ttf", "light": "segoeuil.ttf"}[weight], size)


def mono(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    return font("consolab.ttf" if bold else "consola.ttf", size)


def serif_italic(size: int) -> ImageFont.FreeTypeFont:
    return font("georgiai.ttf", size)


def rounded(draw: ImageDraw.ImageDraw, box, radius, fill=None, outline=None, width=1):
    draw.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)


def tw(draw: ImageDraw.ImageDraw, text: str, fnt, spacing: int = 0) -> int:
    if not spacing:
        return int(draw.textlength(text, font=fnt))
    return sum(int(draw.textlength(ch, font=fnt)) + spacing for ch in text) - spacing


def draw_tracked(draw, xy, text, fnt, fill, spacing=0):
    x, y = xy
    for ch in text:
        draw.text((x, y), ch, font=fnt, fill=fill)
        x += int(draw.textlength(ch, font=fnt)) + spacing
    return x


def background(w: int, h: int) -> Image.Image:
    img = Image.new("RGB", (w, h), BG)
    px = img.load()
    cx, cy = w * 0.78, h * 0.42
    maxd = math.hypot(w, h) * 0.72
    for y in range(h):
        for x in range(w):
            if x % 2 or y % 2:
                continue
            d = math.hypot(x - cx, y - cy) / maxd
            g = max(0.0, 1.0 - d)
            r, gg, b = px[x, y]
            px[x, y] = (min(255, int(r + g * 30)), min(255, int(gg + g * 16)), min(255, int(b + g * 9)))
    draw = ImageDraw.Draw(img)
    for x in range(0, w, 64):
        draw.line([(x, 0), (x, h)], fill=(14, 16, 22), width=1)
    for y in range(0, h, 64):
        draw.line([(0, y), (w, y)], fill=(14, 16, 22), width=1)
    return img


def draw_orbit(draw: ImageDraw.ImageDraw, cx: float, cy: float, rx: float, ry: float, tilt: float = -0.34):
    rings = [(BLUE, 0.56, 46, 0.16), (AMBER, 0.80, 56, 0.18), (GREEN, 1.05, 66, 0.15)]
    for color, scale, count, alpha in rings:
        a = rx * scale
        b = ry * scale
        for i in range(count):
            th = (i / count) * math.tau
            x0 = a * math.cos(th)
            y0 = b * math.sin(th)
            x = x0 * math.cos(tilt) - y0 * math.sin(tilt)
            y = x0 * math.sin(tilt) + y0 * math.cos(tilt)
            rr = 2.0 + (i % 3) * 0.7
            draw.ellipse([cx + x - rr, cy + y - rr, cx + x + rr, cy + y + rr], fill=color)
    for rr, color in [(12, SIGNAL), (6, (255, 234, 214))]:
        draw.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], fill=color)


def wrap(draw, text: str, fnt, max_width: int) -> list[str]:
    lines, cur = [], ""
    for word in text.split():
        trial = (cur + " " + word).strip()
        if tw(draw, trial, fnt) <= max_width or not cur:
            cur = trial
        else:
            lines.append(cur)
            cur = word
    if cur:
        lines.append(cur)
    return lines


def draw_paragraph(draw, xy, text, fnt, fill, max_width, line_gap=8):
    x, y = xy
    lines = wrap(draw, text, fnt, max_width)
    asc, desc = fnt.getmetrics()
    step = asc + desc + line_gap
    for line in lines:
        draw.text((x, y), line, font=fnt, fill=fill)
        y += step
    return y


def pill(draw, xy, text, fnt, fill, outline, text_fill):
    x, y = xy
    pad_x, pad_y = 15, 8
    asc, desc = fnt.getmetrics()
    w = tw(draw, text, fnt) + pad_x * 2
    h = asc + desc + pad_y * 2
    rounded(draw, [x, y, x + w, y + h], radius=h // 2, fill=fill, outline=outline, width=2)
    draw.text((x + pad_x, y + pad_y), text, font=fnt, fill=text_fill)
    return x + w, h


def save(img: Image.Image, name: str, quality: int = 92):
    path = OUT / name
    if name.lower().endswith(".jpg"):
        img.convert("RGB").save(path, "JPEG", quality=quality, optimize=True, progressive=True)
    else:
        img.save(path, "PNG", optimize=True)
    print(f"wrote {path.relative_to(ROOT)} ({path.stat().st_size:,} bytes)")


def make_qr():
    qr = qrcode.QRCode(version=None, error_correction=qrcode.constants.ERROR_CORRECT_M, box_size=18, border=4)
    qr.add_data(LIVE_URL)
    qr.make(fit=True)
    img = qr.make_image(fill_color="#06070a", back_color="#f6f4ef").convert("RGB")
    # Pad/crop to a clean 720×720 canvas with the quiet zone preserved.
    canvas = Image.new("RGB", (720, 720), (246, 244, 239))
    w, h = img.size
    scale = min(720 / w, 720 / h)
    img = img.resize((int(w * scale), int(h * scale)), Image.Resampling.NEAREST)
    canvas.paste(img, ((720 - img.width) // 2, (720 - img.height) // 2))
    save(canvas, "qr-code.png")
    svg = qr.make_image(image_factory=qrcode.image.svg.SvgPathImage, fill_color="#06070a", back_color="#f6f4ef")
    svg_path = OUT / "qr-code.svg"
    svg.save(str(svg_path))
    print(f"wrote {svg_path.relative_to(ROOT)} ({svg_path.stat().st_size:,} bytes)")
    return canvas


def make_link_card():
    w, h = 1200, 630
    img = background(w, h)
    draw = ImageDraw.Draw(img)
    draw_orbit(draw, 1002, 262, 158, 158, -0.3)
    draw_tracked(draw, (70, 58), "SOLUS / DIGITAL TRUST. CYBERSECURITY. INTELLIGENCE.", mono(18, True), SIGNAL_SOFT, 1)
    draw.text((64, 112), "Evidence,", font=sans(112, "semibold"), fill=TEXT)
    draw.text((64, 218), "not ", font=sans(112, "semibold"), fill=TEXT)
    draw.text((64 + tw(draw, "not ", sans(112, "semibold")), 212), "assurances.", font=serif_italic(118), fill=(241, 227, 213))
    draw_paragraph(draw, (70, 358), "On-device media checks. Signed Trust Cards. Defensive log review. One clear console — never a merged trust score.", sans(25), MUTED, 800, 5)
    x, _ = pill(draw, (70, 456), "PUBLIC BETA", mono(17, True), (41, 31, 22), (150, 104, 65), AMBER)
    pill(draw, (x + 12, 456), "ON-DEVICE AI · OFFLINE-READY", mono(17, True), (20, 29, 38), (66, 121, 170), BLUE)
    draw.line([(70, 520), (1130, 520)], fill=LINE, width=1)
    draw.text((70, 548), f"Created by {CREATOR}", font=sans(25, "semibold"), fill=WARM)
    draw.text((70, 586), HOST, font=mono(20), fill=DIM)
    draw.text((930, 548), "Free · local-first", font=sans(21), fill=MUTED)
    draw.text((930, 580), "No account required", font=mono(16), fill=DIM)
    save(img, "social-card-1200x630.png")


def make_square():
    s = 1080
    img = background(s, s)
    draw = ImageDraw.Draw(img)
    draw_tracked(draw, (64, 58), "SOLUS / PUBLIC BETA", mono(22, True), SIGNAL_SOFT, 2)
    draw_orbit(draw, 866, 218, 136, 136, -0.28)
    draw.text((58, 128), "Evidence,", font=sans(118, "semibold"), fill=TEXT)
    draw.text((58, 236), "not ", font=sans(118, "semibold"), fill=TEXT)
    draw.text((58 + tw(draw, "not ", sans(118, "semibold")), 230), "assurances.", font=serif_italic(124), fill=(241, 227, 213))
    draw_paragraph(draw, (64, 408), "Three separate evidence systems. One deterministic explanation layer. Never one merged trust score.", sans(30), MUTED, 940, 8)
    rows = [
        ("A", "On-device media check · AI + separate signals", BLUE),
        ("B", "Trust Card · SHA-256 + Ed25519", AMBER),
        ("C", "Defensive log review · 5 documented rules", GREEN),
    ]
    y = 548
    for tag, label, color in rows:
        rounded(draw, [64, y, 1016, y + 76], radius=14, fill=PANEL, outline=LINE, width=2)
        rounded(draw, [82, y + 18, 124, y + 58], radius=10, fill=(20, 24, 34), outline=color, width=2)
        draw.text((92, y + 23), tag, font=mono(23, True), fill=color)
        draw.text((146, y + 24), label, font=sans(26, "semibold"), fill=WARM)
        y += 92
    draw_paragraph(draw, (64, 838), "Core analysis stays on your device. Install the offline-ready web app and keep working in airplane mode.", sans(23), DIM, 950, 5)
    draw.line([(64, 944), (1016, 944)], fill=LINE, width=1)
    draw.text((64, 970), f"Created by {CREATOR}", font=sans(28, "semibold"), fill=WARM)
    draw.text((64, 1012), HOST, font=mono(21), fill=DIM)
    draw.text((760, 982), "Try the live beta", font=sans(22, "semibold"), fill=SIGNAL_SOFT)
    save(img, "square-1080.jpg")


def make_vertical(qr_img: Image.Image):
    w, h = 1080, 1920
    img = background(w, h)
    draw = ImageDraw.Draw(img)
    draw_tracked(draw, (78, 92), "SOLUS / PUBLIC BETA", mono(27, True), SIGNAL_SOFT, 2)
    draw_orbit(draw, 540, 455, 270, 270, -0.28)
    draw.text((74, 758), "Evidence,", font=sans(130, "semibold"), fill=TEXT)
    draw.text((74, 878), "not ", font=sans(130, "semibold"), fill=TEXT)
    draw.text((74 + tw(draw, "not ", sans(130, "semibold")), 872), "assurances.", font=serif_italic(136), fill=(241, 227, 213))
    draw_paragraph(draw, (80, 1054), "On-device media analysis. Signed Trust Cards. Defensive log review. One clear console — and no merged trust score.", sans(34), MUTED, 920, 10)
    x, _ = pill(draw, (80, 1248), "PUBLIC BETA", mono(20, True), (41, 31, 22), (150, 104, 65), AMBER)
    pill(draw, (x + 14, 1248), "ON-DEVICE AI · OFFLINE-READY", mono(19, True), (20, 29, 38), (66, 121, 170), BLUE)
    draw_paragraph(draw, (80, 1326), "Free, local-first, and private by design: core analysis runs in your browser with no account and no cloud inference. Install the web app and save the on-device AI pack for airplane mode.", sans(27), MUTED, 920, 8)
    qr = qr_img.resize((300, 300), Image.Resampling.NEAREST)
    img.paste(qr, (80, 1580))
    draw.text((420, 1606), "Scan to try", font=sans(36, "semibold"), fill=TEXT)
    draw.text((420, 1662), HOST, font=mono(22), fill=SIGNAL_SOFT)
    draw.text((420, 1710), "Free · local-first · no account", font=sans(24), fill=MUTED)
    draw.text((420, 1758), f"Created by {CREATOR}", font=sans(26, "semibold"), fill=WARM)
    draw.line([(80, 1540), (1000, 1540)], fill=LINE, width=1)
    save(img, "vertical-1080x1920.jpg")


def make_instagram_frames():
    specs = [
        ("home.png", "instagram-01-home.jpg", "01 · HOME", "Evidence, not assurances."),
        ("dashboard.png", "instagram-02-dashboard.jpg", "02 · DASHBOARD", "Three systems. Separated answers."),
        ("console.png", "instagram-03-console.jpg", "03 · EVIDENCE CONSOLE", "Inspect the evidence."),
        ("verify.png", "instagram-04-verify.jpg", "04 · TRUST CARD", "Verify a signed file record."),
    ]
    for src, out, kicker, title in specs:
        screen_path = SHOTS / src
        if not screen_path.exists():
            raise SystemExit(f"Missing screenshot {screen_path}; run tests/verify_site.mjs first.")
        s = 1080
        img = Image.new("RGB", (s, s), BG)
        draw = ImageDraw.Draw(img)
        draw.rectangle([0, 0, s, 8], fill=SIGNAL)
        draw_tracked(draw, (58, 38), "SOLUS / PUBLIC BETA", mono(20, True), SIGNAL_SOFT, 2)
        draw.text((56, 78), title, font=sans(48, "semibold"), fill=TEXT)
        draw_tracked(draw, (58, 146), kicker, mono(18, True), DIM, 1)
        shot = Image.open(screen_path).convert("RGB")
        max_w = 984
        max_h = 744
        scale = min(max_w / shot.width, max_h / shot.height)
        shot = shot.resize((int(shot.width * scale), int(shot.height * scale)), Image.Resampling.LANCZOS)
        x = (s - shot.width) // 2
        y = 190
        rounded(draw, [x - 8, y - 8, x + shot.width + 8, y + shot.height + 8], radius=14, fill=PANEL, outline=LINE, width=2)
        img.paste(shot, (x, y))
        draw.line([(58, 976), (1022, 976)], fill=LINE, width=1)
        draw.text((58, 996), f"Created by {CREATOR}", font=sans(24, "semibold"), fill=WARM)
        draw.text((58, 1034), f"{HOST} · public beta · free · local-first", font=mono(15), fill=DIM)
        save(img, out)

    # Frame 5: a benefit-led feature card instead of a limitations screenshot.
    s = 1080
    img = Image.new("RGB", (s, s), BG)
    draw = ImageDraw.Draw(img)
    draw.rectangle([0, 0, s, 8], fill=SIGNAL)
    draw_tracked(draw, (58, 38), "SOLUS / PUBLIC BETA", mono(20, True), SIGNAL_SOFT, 2)
    draw.text((56, 78), "Built for the real world.", font=sans(52, "semibold"), fill=TEXT)
    draw_tracked(draw, (58, 150), "05 · WHY SOLUS", mono(18, True), DIM, 1)
    features = [
        ("A", "On-device AI media analysis", "Real Vision Transformer + a separate four-signal checklist", BLUE),
        ("B", "Trust Cards for file integrity", "SHA-256 fingerprints + Ed25519 signatures", AMBER),
        ("C", "Defensive log review", "5 documented rules · reviewable alerts + audit trail", GREEN),
        ("PWA", "Offline-ready web app", "Install in the browser · save the on-device AI pack", SIGNAL_SOFT),
    ]
    y = 220
    for tag, title, desc, color in features:
        rounded(draw, [58, y, 1022, y + 148], radius=16, fill=PANEL, outline=LINE, width=2)
        rounded(draw, [80, y + 28, 172, y + 76], radius=12, fill=(20, 24, 34), outline=color, width=2)
        tag_size = 22 if len(tag) <= 1 else 17
        tag_w = int(draw.textlength(tag, font=mono(tag_size, True)))
        draw.text((80 + (92 - tag_w) // 2, y + (40 if len(tag) <= 1 else 43)), tag, font=mono(tag_size, True), fill=color)
        draw.text((196, y + 26), title, font=sans(31, "semibold"), fill=WARM)
        draw_paragraph(draw, (196, y + 78), desc, sans(23), MUTED, 790, 5)
        y += 174
    draw.line([(58, 976), (1022, 976)], fill=LINE, width=1)
    draw.text((58, 996), f"Created by {CREATOR}", font=sans(24, "semibold"), fill=WARM)
    draw.text((58, 1034), f"{HOST} · public beta · free · local-first", font=mono(15), fill=DIM)
    save(img, "instagram-05-features.jpg")

    # Final title card uses the square brand card.
    card = Image.open(OUT / "square-1080.jpg").convert("RGB")
    save(card, "instagram-06-card.jpg")


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    qr = make_qr()
    make_link_card()
    make_square()
    make_vertical(qr)
    make_instagram_frames()
    print("Launch assets built.")


if __name__ == "__main__":
    main()
