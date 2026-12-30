"""Chinese narration for Town Story Engine.

    python audio_tools/narrate_zh.py bounce/clips/zh_yunxi_test [--target-cps 3.5]

Why this file exists: the original pipeline is English-only.
``audio_tools/narrate.py`` strips every non-a-z character, force-aligns
with an English pocketsphinx model, and Kokoro is called with lang="en-us".
None of that can time Chinese speech. This module instead:

* segments Chinese with jieba, grouped into phrases at punctuation
  (，。！？；、), so one caption / one action cue is one phrase, not one
  English-style "word";
* synthesises each phrase separately with Microsoft edge-tts
  (default voice zh-CN-YunxiNeural, a male voice) and reads the
  WordBoundary events the service returns -- exact per-word offsets,
  no force-alignment needed;
* measures each phrase at natural speed (rate +0%), then re-synthesises
  it at its own speed factor so the pace evens out to the target
  characters-per-second (clamped to 0.85x-1.25x, the range edge-tts
  still sounds natural at). The *post-speed* timings are what get
  written out, so actions and subtitles line up with the audio that
  actually plays.

Writes <clip>/audio/vo.wav (48 kHz mono), <clip>/timings.json
([[start, end], ...] per phrase, in the same format narrate.py uses)
and <clip>/audio/narration_report_zh.json (per phrase: text, natural
seconds, speed factor, final seconds, start/end).

Environment note (this Linux / proxy setup): edge-tts needs two things
the stock code does not do -- an explicit proxy, and an SSL context
that trusts the egress CA bundle as well as certifi. Both are handled
here (see _patch_edge_ssl). Without them you get, in order,
SSL WRONG_VERSION_NUMBER (no proxy), CERTIFICATE_VERIFY_FAILED
(certifi only), then a 403 from speech.platform.bing.com if the
egress proxy blocks the wss endpoint -- in that case the error is
reported plainly and no timings are invented.
"""
import asyncio
import json
import os
import re
import ssl
import sys
import wave

import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)

SR = 24000
GAP_PHRASE = 0.28          # silence between phrases (a breath / a cut point)
LEAD = 0.02
TARGET_CPS = 3.5           # characters per second to aim for, after speed change
SPEED_MIN, SPEED_MAX = 0.85, 1.25
PUNCT = "，。！？；、"
VOICE = "zh-CN-YunxiNeural"


def _patch_edge_ssl():
    """Trust certifi *and* the Hatch egress CA, for edge-tts's wss calls."""
    import certifi
    import edge_tts.communicate
    import edge_tts.network
    ctx = ssl.create_default_context(cafile=certifi.where())
    bundle = os.environ.get("SSL_CERT_FILE", "/run/hatch/egress-tls/ca-bundle.pem")
    if os.path.exists(bundle):
        ctx.load_verify_locations(cafile=bundle)
    edge_tts.network.SSL_CTX = ctx
    edge_tts.communicate.SSL_CTX = ctx
    # list_voices uses its own copy of the context
    try:
        import edge_tts.voices
        edge_tts.voices.SSL_CTX = ctx
    except Exception:
        pass
    return ctx


def phrases(text):
    """Split a Chinese script into phrases at punctuation, then jieba words.

    Returns [(phrase_text, [words...]), ...]. Punctuation itself is kept
    out of the spoken text but marks a pause. A custom word such as
    越长越长 is kept whole: jieba alone splits it as 越长越 + 长.
    """
    import jieba
    jieba.add_word("越长越长")
    jieba.add_word("小镇")
    out = []
    for chunk in re.split("([%s])" % re.escape(PUNCT), text):
        chunk = chunk.strip()
        if not chunk or chunk in PUNCT:
            continue
        words = [w for w in jieba.lcut(chunk) if w.strip()]
        if words:
            out.append((chunk, words))
    return out


async def _say(text, voice, rate_pct, proxy):
    """One edge-tts call. Returns (mp3_bytes, word_boundaries)."""
    import edge_tts
    import io
    comm = edge_tts.Communicate(
        text, voice, rate="%+d%%" % rate_pct, boundary="WordBoundary",
        proxy=proxy, connect_timeout=30, receive_timeout=120)
    buf, bounds = io.BytesIO(), []
    async for chunk in comm.stream():
        if chunk["type"] == "audio":
            buf.write(chunk["data"])
        elif chunk["type"] == "WordBoundary":
            bounds.append({
                "text": chunk["text"],
                "offset_s": round(chunk["offset"] / 10_000_000, 3),
                "duration_s": round(chunk["duration"] / 10_000_000, 3),
            })
    return buf.getvalue(), bounds


def _mp3_to_wav(mp3_bytes):
    import subprocess
    import tempfile
    with tempfile.NamedTemporaryFile(suffix=".mp3", delete=False) as f:
        f.write(mp3_bytes)
        src = f.name
    dst = src + ".wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-ar", str(SR),
                    "-ac", "1", dst], check=True)
    os.remove(src)
    w = wave.open(dst)
    a = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
    w.close()
    os.remove(dst)
    return a


def narrate(clip, target_cps=TARGET_CPS, voice=VOICE):
    _patch_edge_ssl()
    proxy = os.environ.get("https_proxy") or os.environ.get("HTTPS_PROXY")
    text = open(os.path.join(clip, "script.txt"), encoding="utf8").read().strip()
    phr = phrases(text)
    print("phrases (%d): %s" % (len(phr), [p for p, _ in phr]))
    out, times, report = [np.zeros(int(LEAD * SR), dtype=np.float32)], [], []
    pos = LEAD
    for phrase_text, words in phr:
        # Pass 1: natural speed, to learn how long this phrase really runs.
        # Keep its WordBoundary events: they are the timings for this take.
        raw, bounds = asyncio.run(_say(phrase_text, voice, 0, proxy))
        a0 = _mp3_to_wav(raw)
        natural = len(a0) / SR
        # One speed factor for this phrase only.
        want = len(phrase_text) / target_cps if target_cps else natural
        factor = float(np.clip(natural / want, SPEED_MIN, SPEED_MAX)) if want else 1.0
        rate_pct = round((factor - 1.0) * 100)
        if abs(factor - 1.0) > 0.03:
            # Pass 2 at this phrase's own speed; its boundaries are the
            # post-speed timings that actions/subtitles must use.
            raw, bounds = asyncio.run(_say(phrase_text, voice, rate_pct, proxy))
            a = _mp3_to_wav(raw)
        else:
            factor, rate_pct = 1.0, 0
            a = a0
        dur = len(a) / SR
        # WordBoundary offsets are relative to this phrase; shift to the clip.
        # If the service gave no boundaries, fall back to even spacing by
        # character count *within this phrase only* (never across phrases).
        if not bounds:
            bounds = _even_bounds(phrase_text, dur)
        for b in bounds:
            times.append([round(pos + b["offset_s"], 3),
                          round(pos + b["offset_s"] + b["duration_s"], 3)])
        report.append(dict(text=phrase_text, words=words,
                           natural_seconds=round(natural, 2),
                           speed=round(factor, 2), rate_pct=rate_pct,
                           seconds=round(dur, 2),
                           start=round(pos, 3), end=round(pos + dur, 3),
                           boundaries=bounds))
        print("  %-18s natural %.2fs -> x%.2f (%+d%%) -> %.2fs  [%s-%.2fs]"
              % (phrase_text, natural, factor, rate_pct, dur, pos, pos + dur))
        fade = int(0.004 * SR)
        a[:fade] *= np.linspace(0, 1, fade)
        a[-fade:] *= np.linspace(1, 0, fade)
        out += [a, np.zeros(int(GAP_PHRASE * SR), dtype=np.float32)]
        pos += dur + GAP_PHRASE
    out = out[:-1]
    audio = np.concatenate(out)
    # 24k -> 48k, same finish as narrate.py
    from scipy.signal import resample_poly
    peak = np.abs(audio).max() or 1
    audio48 = resample_poly(audio / peak * 0.89, 2, 1)
    os.makedirs(os.path.join(clip, "audio"), exist_ok=True)
    w = wave.open(os.path.join(clip, "audio", "vo.wav"), "w")
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(48000)
    w.writeframes((np.clip(audio48, -1, 1) * 32767).astype(np.int16).tobytes())
    w.close()
    json.dump(times, open(os.path.join(clip, "timings.json"), "w"), ensure_ascii=False)
    json.dump(dict(voice=voice, phrases=len(phr), seconds=round(len(audio) / SR, 2),
                   target_cps=target_cps, phrases_detail=report),
              open(os.path.join(clip, "audio", "narration_report_zh.json"), "w"),
              ensure_ascii=False, indent=1)
    print("zh narration (%s): %d phrases, %.2fs -> %s"
          % (voice, len(phr), len(audio) / SR, os.path.join(clip, "audio", "vo.wav")))


def _even_bounds(phrase_text, dur):
    chars = list(phrase_text)
    step = dur / max(1, len(chars))
    return [{"text": c, "offset_s": round(i * step, 3),
             "duration_s": round(step, 3)} for i, c in enumerate(chars)]


if __name__ == "__main__":
    import argparse
    ap = argparse.ArgumentParser()
    ap.add_argument("clip")
    ap.add_argument("--target-cps", type=float, default=TARGET_CPS)
    ap.add_argument("--voice", default=VOICE)
    ap.add_argument("--dry-run", action="store_true",
                    help="only segment and show phrases, no TTS call")
    a = ap.parse_args()
    if a.dry_run:
        text = open(os.path.join(a.clip, "script.txt"), encoding="utf8").read().strip()
        for i, (p, w) in enumerate(phrases(text)):
            print("%d. %s  | jieba: %s" % (i + 1, p, " / ".join(w)))
    else:
        narrate(a.clip, a.target_cps, a.voice)
