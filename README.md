# Canopy Ultimate — Beyond the Canopy

**Ooty Hacks 2026 · Mission 02 · Multimodal AI for Biodiversity Discovery & Unknown Species Recognition**

The forest is speaking. Canopy Ultimate fuses wildlife sound, camera-trap imagery
and ecological context to identify known species — and flags **unknown biological
patterns** for scientific investigation instead of force-classifying them.

> Unknown is not failure. Unknown is discovery.
>
> Created by TEAM SPARTANZZ

## Run it (VS Code, no npm)

1. Extract `Canopy_Ultimate.zip`.
2. Open the inner **`canopy-ultimate`** folder in VS Code
   (File → Open Folder → select `canopy-ultimate`).
3. Open **`index.html`**.
4. Click **Go Live** (Live Server extension, bottom-right of VS Code).
   No terminal, no `npm install`, no build step.
5. If an old version shows, hard-refresh: `Ctrl + Shift + R`.

> Mic recording needs Live Server (or HTTPS) and browser permission.
> Everything else also works by double-clicking `index.html`.

## Admin login

Entry flow: **arrival animation → Admin Login front screen → Admin Dashboard inside**. The project stays locked behind the login until the correct User ID and Password are entered; after login, the Admin Dashboard is the first screen inside.

| Field | Value |
|---|---|
| User ID | `admin` |
| Password | `spartanzz123` |

- Wrong User ID / Password shows an error and stays on the login screen.
- Correct login opens the Admin Dashboard first, at the front inside the project. Use **Logout** (top bar or Admin section) to return to the login gate.
- **Admin Dashboard** section (nav → Admin): live stats, team users (add / activate / deactivate),
  latest observations + CSV export, EchoGuard alert log, and system settings
  (unknown-detection threshold, EchoGuard / Tamil voice / WildMap heatmap switches).
  Users and settings save in the browser's `localStorage`.

## What's inside

| Module | Mission 02 requirement it answers |
|---|---|
| Cinematic arrival animation + dashboard | Giant CANOPY ULTIMATE type, “Unknown is not failure. Unknown is discovery.” quote reveal, Skip intro, auto-enter |
| Multi-colour dashboard | Emerald/maroon/gold/coral/amber/pink/lime/ivory module cards, 7-day trend chart + live verdict-mix donut, colour-coded stats |
| Identify (sound + photo fusion) | Acoustic & visual recognition, multimodal intelligence, conflict resolution |
| Open-set verdicts | Known / unknown / noise / ambiguous — never force-classify |
| Spectrogram + waveform | Acoustic signal processing, noise separation |
| Unknown clusters + priority queue | Novelty detection, clustering, investigation prioritisation |
| EchoGuard live listening | Threat patterns (chainsaw/gunshot) → ranger alerts |
| WildMap heatmap + pins | Biodiversity trends, ecological correlation |
| Sound fingerprint library | 12 Nilgiri species, frequency bands, habitat plausibility |
| Ask Canopy AI | Explainability, Q&A, project workflow answers |
| Field ledger + CSV export | Data integration, records for scientists |
| Project Tour + Presentation mode | Guided live workflow through every module |
| Project Features & Workflow | Capture → Analyse → Fuse → Discover → Protect & Map |
| Admin login + Admin Dashboard | Login gate before dashboard, stats, users, observations, alerts, settings, logout |

## Project workflow

1. **Identify → "Unknown call U-07" → Fuse Evidence** — verdict: UNKNOWN, not guessed.
2. **Laughingthrush call + camera-trap record → Fuse** — high-confidence multimodal ID.
3. **Test Rain Noise → Fuse** — noise rejected, never labelled.
4. **EchoGuard → Test Poacher Sound** — ranger alert created.
5. **WildMap** — amber `?` pins are discoveries; click one.
6. Or click **▶ Run Project Tour** on the dashboard for the guided live workflow.

## System

Canopy Ultimate analyses signal features (waveform peaks, spectrogram
bands, dominant-frequency estimate and image features) and matches them
against Nilgiri species fingerprints, with open-set thresholding,
habitat/time plausibility and explainable evidence bars. Observations
save in the browser's `localStorage` field ledger and export to CSV.

## Files

- `index.html` — structure
- `style.css` — giant-typography multi-colour design (emerald/maroon/gold/coral/amber/pink/lime/ivory), 3D orb, scroll animation, animations
- `script.js` — all logic (no libraries, no build)
- `README.md` — this file
