# Daily Discoveries

A private, tablet-first discovery app: three new hands-on mysteries a day, narrated in Hebrew, European Portuguese and English. No accounts, no ads, no trackers. Each tablet keeps its own likes, favorites and history on the device.

## How it works

- `content/cards/*.json`: one file per activity, with steps, hints, reveal, source and tags in all three languages.
- `content/ui.json`: interface text.
- `app/`: the static web app (no framework, no build step). `templates.js` holds the demonstration drawings; a card can only use a template that exists there.
- `scripts/build.py`: checks every card, creates missing narration with edge-tts, and assembles the site. A card with missing Hebrew narration or any failed check is left out of the release (quarantined). If nothing passes, the build fails and the live version stays as it was.
- `.github/workflows/deploy.yml`: on every push to `main`, runs the tests, builds, stores new narration in `audio/`, and publishes to GitHub Pages.

## Nikud

`scripts/nikud.py` adds vowel points to every Hebrew text with Dicta's open model (dicta-il/dictabert-large-char-menaked, CC BY 4.0) and stores the result in `content/nikud.json`. It runs in the build only for texts that don't have nikud yet. If it fails, the app shows Hebrew without nikud.

## Updates on the tablets

Each release is cached as a whole. A new release downloads completely in the background and switches in only when the child is not in the middle of an activity. Ratings and favorites live in the browser's storage and survive updates. Clearing site data or changing tablet starts a fresh profile.

## Local check

```
node --test tests/*.test.mjs
python scripts/build.py --allow-missing-audio
cd site && python -m http.server 8765
```

## Cost

Public repository on GitHub Pages and GitHub Actions: free. Narration uses the free edge-tts voices at build time only, never during a child's session.
