import cv2
import numpy as np
import json
import os
import time

RAMP = np.frombuffer(b" .'`:,;-~+=*xX#%@", dtype=np.uint8)

class Tone:
    lo, hi = None, None
    def stretch(self, lum):
        lo, hi = np.percentile(lum, (2, 98))
        if self.lo is None: self.lo, self.hi = lo, hi
        else: self.lo += (lo - self.lo) * 0.1; self.hi += (hi - self.hi) * 0.1
        return np.clip((lum - self.lo) / max(self.hi - self.lo, 1e-3), 0, 1)

def to_cells(frame, cols, rows, tone):
    small = cv2.resize(frame, (cols, rows), interpolation=cv2.INTER_AREA)
    blur = cv2.GaussianBlur(small, (0, 0), 1.0)
    # Sharpen to preserve edge contrast
    small = cv2.addWeighted(small, 1.65, blur, -0.65, 0)
    f = small.astype(np.float32) / 255
    lum = tone.stretch(0.114 * f[..., 0] + 0.587 * f[..., 1] + 0.299 * f[..., 2])
    idx = np.maximum((lum ** 0.88 * (len(RAMP) - 1) + 0.5).astype(np.int32), 1)
    chars = RAMP[idx]
    hsv = cv2.cvtColor(small, cv2.COLOR_BGR2HSV).astype(np.float32)
    hsv[..., 1] = np.minimum(255, hsv[..., 1] * 1.25)
    fg_hsv = hsv.copy()
    fg_hsv[..., 2] = np.minimum(255, hsv[..., 2] * 1.55 + 45)
    fg = cv2.cvtColor(fg_hsv.astype(np.uint8), cv2.COLOR_HSV2RGB)
    return chars, fg

def frame_to_ansi(chars, fg):
    rows, cols = chars.shape
    lines = []
    for r in range(rows):
        line = ""
        last_col = None
        for c in range(cols):
            ch = chr(chars[r, c])
            # Spaces don't have visible glyphs; avoid emitting useless 19-byte color escape codes for blank spaces
            if ch == ' ':
                line += ' '
                last_col = None
                continue
            rgb = tuple(int(x) for x in fg[r, c])
            # Run-length color grouping: cluster visually identical colors (delta > 26) to save ~35% bandwidth
            if last_col is None or max(abs(rgb[i] - last_col[i]) for i in range(3)) > 26:
                line += f"\x1b[38;2;{rgb[0]};{rgb[1]};{rgb[2]}m"
                last_col = rgb
            line += ch
        line += "\x1b[0m"
        lines.append(line)
    return lines

def process_tier(video_path, cols, rows, target_frames=50):
    cap = cv2.VideoCapture(video_path)
    total_src = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    tone = Tone()
    frames = []

    indices = [int(i * (total_src - 1) / (target_frames - 1)) for i in range(target_frames)]
    for idx in indices:
        cap.set(cv2.CAP_PROP_POS_FRAMES, idx)
        ret, frame = cap.read()
        if not ret:
            break
        chars, fg = to_cells(frame, cols, rows, tone)
        lines = frame_to_ansi(chars, fg)
        frames.append(lines)
    cap.release()
    return frames

TIER_SPECS = [
    ("compact", 48, 14),
    ("standard", 64, 18),
    ("large", 80, 22),
    ("xlarge", 96, 27),
]

VIDEOS = [
    {
        "id": "gemini_ai",
        "title": "Gemini AI",
        "path": "C:/Users/Asus/.gemini/antigravity/brain/e1668f76-5c5d-4ef6-9c28-919a3048d0a7/.user_uploaded/media_1794324074699_f9a38ef9.mp4"
    },
    {
        "id": "cosmic_flow",
        "title": "Cosmic Flow",
        "path": "C:/Users/Asus/.gemini/antigravity/brain/e1668f76-5c5d-4ef6-9c28-919a3048d0a7/.user_uploaded/media_1794324141093_4cddc440.mp4"
    },
    {
        "id": "neon_core",
        "title": "Neon Core",
        "path": "C:/Users/Asus/.gemini/antigravity/brain/e1668f76-5c5d-4ef6-9c28-919a3048d0a7/.user_uploaded/media_1794322768590_d31bf328.mp4"
    }
]

def main():
    t0 = time.time()
    playlist = []

    for v in VIDEOS:
        if not os.path.exists(v["path"]):
            print(f"File missing for {v['title']}: {v['path']}", flush=True)
            continue
        print(f"Processing '{v['title']}'...", flush=True)
        v_tiers = {}
        for tier_name, cols, rows in TIER_SPECS:
            print(f"  Generating tier {tier_name} ({cols}x{rows})...", flush=True)
            v_tiers[tier_name] = {
                "cols": cols,
                "rows": rows,
                "frames": process_tier(v["path"], cols, rows, 50)
            }
        playlist.append({
            "id": v["id"],
            "title": v["title"],
            "durationSec": 5,
            "tiers": v_tiers
        })

    out_file = "C:/Users/Asus/projects/portfolio-ssh/src/assets/videoData.json"
    print("Writing output to", out_file, flush=True)
    with open(out_file, "w", encoding="utf-8") as f:
        json.dump({
            "version": 2,
            "playlist": playlist
        }, f)

    size_mb = os.path.getsize(out_file) / (1024 * 1024)
    print(f"Done in {time.time() - t0:.1f}s! Total JSON size: {size_mb:.2f} MB", flush=True)

if __name__ == "__main__":
    main()
