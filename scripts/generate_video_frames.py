import cv2
import numpy as np
import json
import os

RAMP = np.frombuffer(b" .'`:,;-~+=*xX#%@", dtype=np.uint8)

class Tone:
    lo, hi = None, None
    def stretch(self, lum):
        lo, hi = np.percentile(lum, (2, 98))
        if self.lo is None: self.lo, self.hi = lo, hi
        else: self.lo += (lo - self.lo) * .1; self.hi += (hi - self.hi) * .1
        return np.clip((lum - self.lo) / max(self.hi - self.lo, 1e-3), 0, 1)

def to_cells(frame, cols, rows, tone):
    small = cv2.resize(frame, (cols, rows), interpolation=cv2.INTER_AREA)
    blur = cv2.GaussianBlur(small, (0, 0), 1.0)
    small = cv2.addWeighted(small, 1.6, blur, -.6, 0)
    f = small.astype(np.float32) / 255
    lum = tone.stretch(.114 * f[..., 0] + .587 * f[..., 1] + .299 * f[..., 2])
    idx = np.maximum((lum ** .9 * (len(RAMP) - 1) + .5).astype(np.int32), 1)
    chars = RAMP[idx]
    hsv = cv2.cvtColor(small, cv2.COLOR_BGR2HSV).astype(np.float32)
    hsv[..., 1] = np.minimum(255, hsv[..., 1] * 1.25)
    fg_hsv = hsv.copy()
    fg_hsv[..., 2] = np.minimum(255, hsv[..., 2] * 1.5 + 50)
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
            rgb = tuple(int(x) for x in fg[r, c])
            # Only emit color escape sequence when color changes noticeably (distance > 12)
            if last_col is None or max(abs(rgb[i] - last_col[i]) for i in range(3)) > 12:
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

    # Sample evenly spaced frames across the 5-second duration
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

def main():
    video_path = r'C:/Users/Asus/.gemini/antigravity/brain/e1668f76-5c5d-4ef6-9c28-919a3048d0a7/.user_uploaded/media_1794322768590_d31bf328.mp4'
    if not os.path.exists(video_path):
        print("Video not found:", video_path)
        return

    print("Generating ASCII video frames from mp4...")
    # Tiers fitting 16:9 video with char aspect ratio 0.5 (aspect = 1.777, cols = rows * 3.555)
    tiers = {
        "compact": {"cols": 44, "rows": 12, "frames": process_tier(video_path, 44, 12, 50)},
        "standard": {"cols": 56, "rows": 16, "frames": process_tier(video_path, 56, 16, 50)},
        "large": {"cols": 76, "rows": 21, "frames": process_tier(video_path, 76, 21, 50)}
    }

    out_dir = r'C:/Users/Asus/projects/portfolio-ssh/src/assets'
    os.makedirs(out_dir, exist_ok=True)
    out_file = os.path.join(out_dir, 'videoData.json')

    with open(out_file, 'w', encoding='utf-8') as f:
        json.dump(tiers, f)

    size_mb = os.path.getsize(out_file) / (1024 * 1024)
    print(f"Successfully generated {out_file} ({size_mb:.2f} MB)")

if __name__ == "__main__":
    main()
