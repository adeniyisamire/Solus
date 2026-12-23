"""Build the narration timeline and full voice track from beat WAVs.

Run from solus/:  python video/build_timeline.py
"""
import json
import os
import sys
import wave

ROOT = os.path.dirname(os.path.abspath(__file__))
PRE_ROLL = 1.0
END_HOLD = 5.0
RATE = 44100

def read_wav(path):
    with wave.open(path, 'rb') as w:
        assert w.getframerate() == RATE, (path, w.getframerate())
        assert w.getsampwidth() == 2, path
        assert w.getnchannels() == 1, path
        return w.readframes(w.getnframes()), w.getnframes()

def main():
    with open(os.path.join(ROOT, 'narration_beats.json'), encoding='utf-8') as f:
        data = json.load(f)
    beats = []
    t = PRE_ROLL
    for b in data['beats']:
        wav_path = os.path.join(ROOT, 'audio', b['id'] + '.wav')
        frames, nframes = read_wav(wav_path)
        dur = nframes / RATE
        beats.append({
            'id': b['id'], 'scene': b['scene'], 'text': b['text'],
            'start': round(t, 3), 'end': round(t + dur, 3), 'duration': round(dur, 3),
        })
        t += dur + float(b.get('gap', 0.0))
    total = round(t + END_HOLD, 3)

    # Concatenate narration with exact silence placement.
    out = os.path.join(ROOT, 'audio', 'narration_full.wav')
    silence = b'\x00\x00'
    with wave.open(out, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE)
        cursor = 0.0
        for b_info, b in zip(beats, data['beats']):
            gap_samples = round((b_info['start'] - cursor) * RATE)
            if gap_samples > 0:
                w.writeframes(silence * gap_samples)
            frames, _ = read_wav(os.path.join(ROOT, 'audio', b['id'] + '.wav'))
            w.writeframes(frames)
            cursor = b_info['end']
        tail = round((total - cursor) * RATE)
        w.writeframes(silence * tail)

    scenes = {}
    for b in beats:
        s = scenes.setdefault(b['scene'], {'start': b['start'], 'end': b['end'], 'beats': []})
        s['start'] = min(s['start'], b['start']); s['end'] = max(s['end'], b['end'])
        s['beats'].append(b['id'])

    timeline = {
        'audio': 'video/audio/narration_full.wav',
        'rate': RATE, 'preRoll': PRE_ROLL, 'endHold': END_HOLD,
        'total': total, 'beats': beats, 'scenes': scenes,
    }
    with open(os.path.join(ROOT, 'timeline.json'), 'w', encoding='utf-8') as f:
        json.dump(timeline, f, indent=2, ensure_ascii=False)

    print(f'TOTAL {total:.2f}s = {int(total // 60)}:{total % 60:05.2f}')
    for sid, s in scenes.items():
        print(f'  {sid:4s} {s["start"]:6.2f} -> {s["end"]:6.2f}  ({s["end"] - s["start"]:.2f}s)  beats: {" ".join(s["beats"])}')
    for b in beats:
        print(f'    {b["id"]:5s} {b["start"]:6.2f}-{b["end"]:6.2f} ({b["duration"]:5.2f}s)')

if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    main()
