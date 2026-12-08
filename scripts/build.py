#!/usr/bin/env python3
"""Validate the catalogue, generate narration, and assemble the static site in ./site.

Usage:
  python scripts/build.py            # use existing narration only (local check)
  python scripts/build.py --tts      # also create missing narration with edge-tts (CI)

A card whose Hebrew narration is incomplete is quarantined (left out of the release),
never shipped half-working. If no card survives, the build fails and the live
release stays as it is.
"""
import argparse
import asyncio
import hashlib
import json
import os
import re
import shutil
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
APP = ROOT / "app"
CONTENT = ROOT / "content"
AUDIO = ROOT / "audio"
SITE = ROOT / "site"

SCHEMA = 1
LANGS = ["he", "pt", "en"]
REQUIRED_AUDIO = ["he"]  # missing Hebrew blocks a card; pt/en fall back to the device voice
VOICES = {"he": "he-IL-HilaNeural", "pt": "pt-PT-RaquelNeural", "en": "en-GB-SoniaNeural"}
RATE = "-8%"
TOPICS = {"human-body", "world", "space", "football", "origami", "gymnastics",
          "mathematics", "judo", "cooking", "magic", "surprise"}
LABELS = {"illusion", "science", "stage-trick", "fiction", "craft", "puzzle"}
MATERIAL_ICONS = {"paper", "marker", "books", "coins", "tube", "tape", "glass", "water", "plate", "salt", "soap",
                  "pencil", "scissors", "dice", "chair", "door", "cream", "jar", "egg", "spoon", "milk", "colors",
                  "stick", "fruit", "ball", "shoes", "bread",
                  "lemon", "lamp", "mirror", "grass", "bottle", "friend"}
ALTERNATIVES = {None, "screen"}


def templates_available():
    src = (APP / "templates.js").read_text(encoding="utf-8")
    names = set(re.findall(r"T\['([a-z0-9-]+)'\]\s*=", src))
    names.add("screen-dot")  # drawn by the app itself
    isrc = (APP / "interactive.js").read_text(encoding="utf-8")
    names |= set(re.findall(r"I\['(i-[a-z0-9-]+)'\]\s*=", isrc))
    return names


def audio_path(lang, text):
    h = hashlib.sha1(f"{VOICES[lang]}|{RATE}|{text}".encode("utf-8")).hexdigest()[:16]
    return f"audio/{lang}/{h}.mp3"


class Problems(list):
    def add(self, where, msg):
        self.append(f"{where}: {msg}")


def check_loc(obj, where, probs):
    if not isinstance(obj, dict):
        probs.add(where, "missing localized text")
        return
    for lang in LANGS:
        v = obj.get(lang)
        if not isinstance(v, str) or not v.strip():
            probs.add(where, f"missing {lang}")


NIKUD_RE = re.compile("[\u0591-\u05C7]")


def strip_nikud(s):
    return NIKUD_RE.sub("", s)


def same_text(pointed, plain):
    """True if the pointed text is the plain text with vowel points added.
    Pointed Hebrew may drop the helper letters alef, vav and yod (full spelling
    becomes the standard spelling used with nikud); nothing else may change."""
    drop = str.maketrans("", "", "\u05D0\u05D5\u05D9")
    return pointed != plain and strip_nikud(pointed).translate(drop) == plain.translate(drop)


def hebrew_strings(obj):
    """Every Hebrew text in a structure: values under a 'he' key."""
    if isinstance(obj, dict):
        for k, v in obj.items():
            if k == "he" and isinstance(v, str):
                yield v
            elif k != "audio":
                yield from hebrew_strings(v)
    elif isinstance(obj, list):
        for v in obj:
            yield from hebrew_strings(v)


def narration_items(card):
    """Every piece of text a child may need to hear, keyed by field."""
    items = {"title": card["title"], "hook": card["hook"], "reveal": card["reveal"]["say"]}
    if card.get("share"):
        items["share"] = card["share"]
    for i, m in enumerate(card["materials"]):
        items[f"materials.{i}"] = m["name"]
    for group in ("steps", "screenSteps"):
        for i, st in enumerate(card.get(group) or []):
            items[f"{group}.{i}.say"] = st["say"]
            if st.get("hint"):
                items[f"{group}.{i}.hint"] = st["hint"]
    return items


def validate_card(card, tpls, ids, probs):
    cid = card.get("id", "?")
    w = f"card {cid}"
    if card.get("schema") != SCHEMA:
        probs.add(w, f"schema must be {SCHEMA}")
    if card.get("status") != "verified":
        probs.add(w, "status is not 'verified'")
    for k in ("title", "hook"):
        check_loc(card.get(k), f"{w}.{k}", probs)
    if not card.get("topics") or not set(card["topics"]) <= TOPICS:
        probs.add(w, f"topics must be from {sorted(TOPICS)}")
    if not card.get("formats"):
        probs.add(w, "needs format tags")
    if card.get("label") not in LABELS:
        probs.add(w, "label must say if it is an illusion, science, a stage trick or fiction")
    if card.get("alternative") not in ALTERNATIVES:
        probs.add(w, "unknown alternative")
    src = card.get("source") or {}
    if not str(src.get("url", "")).startswith("https://") or not src.get("note"):
        probs.add(w, "needs a source URL and supporting note")
    if not card.get("rights"):
        probs.add(w, "needs a media rights note")
    for i, m in enumerate(card.get("materials") or []):
        if m.get("icon") not in MATERIAL_ICONS:
            probs.add(f"{w}.materials.{i}", "unknown icon")
        check_loc(m.get("name"), f"{w}.materials.{i}", probs)
    specs = [card.get("hero"), card.get("demo"), (card.get("reveal") or {}).get("visual")]
    for group in ("steps", "screenSteps"):
        steps = card.get(group)
        if group == "steps" and not steps:
            probs.add(w, "needs steps")
        if group == "screenSteps" and card.get("alternative") and not steps:
            probs.add(w, "alternative needs screenSteps")
        if steps and not any(s.get("try") or s.get("predict") for s in steps):
            probs.add(f"{w}.{group}", "one step must be marked try or predict")
        if steps and steps[-1].get("predict") is None and not any(s.get("try") for s in steps):
            probs.add(f"{w}.{group}", "needs a try step")
        for i, st in enumerate(steps or []):
            check_loc(st.get("say"), f"{w}.{group}.{i}.say", probs)
            if st.get("hint"):
                check_loc(st["hint"], f"{w}.{group}.{i}.hint", probs)
            specs += [st.get("visual"), st.get("hintVisual")]
    for s in specs:
        if s and s.get("t") not in tpls:
            probs.add(w, f"template '{s.get('t')}' does not exist; it must be authored first")
        if s and s.get("t") == "i-choice":
            opts = (s.get("params") or {}).get("options") or []
            if len(opts) < 2 or not isinstance((s.get("params") or {}).get("answer"), int):
                probs.add(w, "i-choice needs options and an answer")
            for o in opts:
                check_loc(o.get("label"), f"{w}.choice", probs)
        if s and s.get("t") == "scene":
            for it in (s.get("params") or {}).get("items", []):
                if not isinstance(it.get("e"), str) or len(it["e"]) > 16:
                    probs.add(w, "scene item needs a short emoji")
    ages = card.get("ages")
    if not (isinstance(ages, list) and len(ages) == 2 and all(isinstance(a, int) for a in ages)):
        probs.add(w, "ages must be [youngest, oldest]")
    if not card.get("hero") or not card.get("demo") or not (card.get("reveal") or {}).get("visual"):
        probs.add(w, "needs hero, demo and reveal visuals")
    check_loc((card.get("reveal") or {}).get("say"), f"{w}.reveal", probs)
    if card.get("share"):
        check_loc(card["share"], f"{w}.share", probs)
    for r in card.get("related") or []:
        if r not in ids:
            probs.add(w, f"related card '{r}' does not exist")


async def synth(jobs, attempts=3):
    import edge_tts  # only needed with --tts

    sem = asyncio.Semaphore(6)

    async def one(lang, text, path):
        out = ROOT / path
        out.parent.mkdir(parents=True, exist_ok=True)
        for n in range(attempts):
            try:
                async with sem:
                    tmp = out.with_suffix(".part")
                    await asyncio.wait_for(
                        edge_tts.Communicate(text, VOICES[lang], rate=RATE).save(str(tmp)), timeout=45)
                if tmp.stat().st_size > 1000:
                    tmp.replace(out)
                    return True
            except Exception as e:  # network or service change
                print(f"  tts retry {n + 1} for {path}: {e}", file=sys.stderr)
                await asyncio.sleep(2 * (n + 1))
        return False

    return await asyncio.gather(*(one(*j) for j in jobs))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--tts", action="store_true", help="generate missing narration with edge-tts")
    ap.add_argument("--allow-missing-audio", action="store_true", help="local preview without narration")
    args = ap.parse_args()

    tpls = templates_available()
    ui = json.loads((CONTENT / "ui.json").read_text(encoding="utf-8"))
    raw = [json.loads(p.read_text(encoding="utf-8")) for p in sorted((CONTENT / "cards").glob("*.json"))]
    ids = {c.get("id") for c in raw}

    probs = Problems()
    for k, v in ui.items():
        check_loc(v, f"ui.{k}", probs)
    seen = set()
    for c in raw:
        if c.get("id") in seen:
            probs.add(f"card {c.get('id')}", "duplicate id")
        seen.add(c.get("id"))
    hooks = {}
    for c in raw:
        key = (c.get("hook") or {}).get("en", "").strip().lower()
        if key in hooks:
            probs.add(f"card {c.get('id')}", f"same hook as {hooks[key]} (duplicate idea?)")
        hooks[key] = c.get("id")

    quarantined = {}
    good = []
    for c in raw:
        before = len(probs)
        validate_card(c, tpls, ids, probs)
        if len(probs) > before:
            quarantined[c.get("id")] = probs[before:]
            del probs[before:]
        else:
            good.append(c)
    if probs:  # problems in shared UI text stop the build
        print("Build stopped:\n  " + "\n  ".join(probs), file=sys.stderr)
        sys.exit(1)

    # Narration
    wanted = []  # (lang, text, path)
    for c in good:
        for field, loc in narration_items(c).items():
            for lang in LANGS:
                wanted.append((lang, loc[lang], audio_path(lang, loc[lang])))
    for k, v in ui.items():
        if v.get("speak"):
            for lang in LANGS:
                wanted.append((lang, v[lang], audio_path(lang, v[lang])))
    missing = sorted({j for j in wanted if not (ROOT / j[2]).exists()})
    if missing and args.tts:
        print(f"Generating {len(missing)} narration clips…")
        asyncio.run(synth(missing))
    have = lambda p: (ROOT / p).exists()

    bundle_cards = []
    for c in good:
        audio = {}
        incomplete = []
        for field, loc in narration_items(c).items():
            audio[field] = {}
            for lang in LANGS:
                p = audio_path(lang, loc[lang])
                if have(p):
                    audio[field][lang] = p
                elif lang in REQUIRED_AUDIO:
                    incomplete.append(f"{field}/{lang}")
        if incomplete and not args.allow_missing_audio:
            quarantined[c["id"]] = [f"missing Hebrew narration: {', '.join(incomplete[:4])}…"]
            continue
        bundle_cards.append({**c, "audio": audio})

    ui_audio = {}
    for k, v in ui.items():
        if v.get("speak"):
            ui_audio[k] = {lang: audio_path(lang, v[lang]) for lang in LANGS if have(audio_path(lang, v[lang]))}
            if not args.allow_missing_audio and "he" not in ui_audio[k]:
                print(f"Build stopped: missing Hebrew narration for UI line '{k}'", file=sys.stderr)
                sys.exit(1)

    for cid, why in quarantined.items():
        print(f"QUARANTINED {cid}:\n  " + "\n  ".join(why), file=sys.stderr)
    if not bundle_cards:
        print("Build stopped: no card passed the checks.", file=sys.stderr)
        sys.exit(1)

    # Release
    sha = os.environ.get("GITHUB_SHA", "")[:7] or "local"
    release = time.strftime("%Y%m%d-%H%M%S", time.gmtime()) + "-" + sha
    nikud_all = {}
    nk = CONTENT / "nikud.json"
    if nk.exists():
        nikud_all = json.loads(nk.read_text(encoding="utf-8"))
    used_he = set(hebrew_strings({"ui": ui, "cards": bundle_cards}))
    # only accept pointed text that is exactly the original once the points are removed
    nikud = {k: v for k, v in nikud_all.items() if k in used_he and v and same_text(v, k)}
    bundle = {"schema": SCHEMA, "release": release, "ui": ui, "uiAudio": ui_audio, "nikud": nikud, "cards": bundle_cards}

    if SITE.exists():
        shutil.rmtree(SITE)
    shutil.copytree(APP, SITE)
    (SITE / "sw.js").write_text((APP / "sw.js").read_text(encoding="utf-8").replace("__RELEASE__", release), encoding="utf-8")
    (SITE / "content").mkdir()
    (SITE / "content" / "bundle.json").write_text(json.dumps(bundle, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    used = set()
    for c in bundle_cards:
        for per in c["audio"].values():
            used.update(per.values())
    for per in ui_audio.values():
        used.update(per.values())
    for p in sorted(used):
        dst = SITE / p
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(ROOT / p, dst)
    (SITE / ".nojekyll").write_text("")

    files = ["./"] + sorted(
        str(p.relative_to(SITE)).replace(os.sep, "/")
        for p in SITE.rglob("*")
        if p.is_file() and p.name not in ("sw.js", ".nojekyll", "release.json")
        and not str(p.relative_to(SITE)).startswith("audio")  # narration is cached on demand
    )
    checksums = {str(p.relative_to(SITE)).replace(os.sep, "/"): hashlib.sha256(p.read_bytes()).hexdigest()
                 for p in SITE.rglob("*") if p.is_file() and p.name not in ("sw.js", ".nojekyll")}
    (SITE / "release.json").write_text(json.dumps(
        {"release": release, "schema": SCHEMA, "files": files, "checksums": checksums}, indent=1), encoding="utf-8")

    print(f"Nikud: {len(nikud)} of {len(used_he)} Hebrew texts pointed.")
    print(f"Release {release}: {len(bundle_cards)} cards, {len(used)} narration clips, "
          f"{len(quarantined)} quarantined, {len(files)} files.")


if __name__ == "__main__":
    main()
