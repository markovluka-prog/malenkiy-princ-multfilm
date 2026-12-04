---
name: "procedural-3d-cartoon-maker"
description: "Use when asked to make a short 3D cartoon or animated film from code-built models: story, shots, camera, sound, deterministic frame render and MP4 export. Pairs with procedural-3d-animation."
---

# 3D cartoon maker (code-built short films)

Builds a short animated film (15-90 s) from procedural 3D models. Models, rigs and physics come from the `procedural-3d-animation` skill; this skill adds story, shots, camera, sound and export.

## 1. Brief (keep it tiny)
One line each: **hero**, **want**, **obstacle**, **ending**, **style** (cute low-poly / clay / toon-shaded), **format** (16:9 1080p, or 9:16 for Reels/Shorts), **length**. Make reasonable choices instead of asking when something is missing.

## 2. Story and shot list
- Structure: setup (10-15%) -> escalation (60%) -> punchline or payoff (25%).
- Write a **shot list table**: `#, seconds, camera (wide/medium/close, move), action, sound`. 4-10 shots; hold each 1.5-5 s; vary scale (wide, close) and cut on action.
- One gag or emotion per shot. No dialogue unless asked; use pantomime, music and sound effects.

## 3. Assets (build once, reuse)
- Characters and props as named-part hierarchies with pivots at joints, expressive faces (eyes with blink, brows, mouth shapes).
- Toon look: `MeshToonMaterial` or custom ramp, outline via inverted-hull mesh, 3-4 flat colors, rim light, soft ground shadow. Keep a fixed palette.
- Sets: ground, sky gradient, 5-10 simple props, fog for depth.

## 4. Animation rules (what makes it look like a cartoon)
- **Squash and stretch** on bounces and impacts, **anticipation** before big moves, **overshoot and settle** (spring easing), **follow-through** on tails, ears, cloth, **arcs** instead of straight lines, **holds** on key poses, **timing**: fast actions 4-8 frames, slow 20+.
- Drive everything from one **master timeline** `render(t)`: pure function of time, no wall-clock, no `Math.random()` (use a seeded RNG). Physics runs on fixed 1/60 steps and is replayed deterministically to reach time t (or pre-baked into arrays).
- Camera: keyframed position/target/FOV with easing; gentle handheld noise; push-ins for emotion; never a move without purpose.

## 5. Sound (synthesized, no downloads)
- Music: simple loop from WebAudio or Python (numpy) - bass + chord + melody in a pentatonic scale, tempo fitted to cuts.
- SFX on every impact/whoosh/pop, triggered from the same timeline event list as the animation so they stay in sync.
- Write to WAV, mix with `ffmpeg`.

## 6. Render (deterministic, frame by frame)
1. Page exposes `window.renderFrame(i)` that sets t = i/fps and draws one frame; `preserveDrawingBuffer: true`.
2. Headless Chrome/Playwright loops frames and saves PNGs (24 or 30 fps; 60 for smooth action). Use `--use-gl=swiftshader` or `angle` if no GPU.
3. `ffmpeg -framerate 30 -i frames/%05d.png -i audio.wav -c:v libx264 -preset veryfast -crf 20 -pix_fmt yuv420p -c:a aac -shortest out.mp4`.
4. First do a **draft pass**: 480p, 12 fps, check story and timing, then the final pass.

## 7. QA before delivering (look at frames, not just code)
- Contact sheet of 1 frame per 0.5 s: check pose clarity, clipping, lighting continuity, subject always in frame.
- Every shot has a clear focus; no dead time; ending lands on a held final pose or title card.
- Audio peaks do not clip; SFX line up with impacts within 2 frames.
- Loop or end cleanly; file plays in a normal player (yuv420p, even dimensions).

## 8. Delivery
Send the MP4 and, if useful, the interactive HTML version (same timeline with scrubber). One line on what is in the film; mention the limit honestly: stylized code-built characters, not studio-grade rigs. Offer next steps: second scene, new character, change of style.