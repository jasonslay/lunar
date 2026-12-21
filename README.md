# Lunar Lander

A physics-based 2D lunar lander built in Rust with [Bevy](https://bevyengine.org/) 0.19.1. Fly a powered descent from downrange, bleed off horizontal speed over procedural terrain, and touch down on the landing pad.

![Approach from downrange](docs/screenshots/approach.png)

## Features

- **Rigid-body physics** — 16,000 kg lander, 45 kN main engine, attitude thrusters with realistic torque from offset thrust
- **Lunar gravity** — 1.62 m/s² surface gravity in SI units (meters, m/s, kg, newtons)
- **Procedural terrain** — rolling hills with a flat pad in the left portion of a 760 m wide map
- **Apollo-style approach** — spawn 520 m downrange at ~36 m/s horizontal velocity toward the pad
- **Autopilot** — press `P` for guided landing with attitude damping and glide-slope guidance
- **Retro HUD** — altitude, signed range to the pad, velocities, angle, fuel, autopilot status. Speed and tilt turn amber/red past the landing limits
- **Landing score** — up to 10,000 points from remaining fuel and how soft the touchdown was

## Screenshots

| Downrange approach | Final approach (autopilot) | Safe touchdown |
|----------|-------------------|----------------|
| ![Approach](docs/screenshots/approach.png) | ![Autopilot final approach with main engine firing](docs/screenshots/autopilot.png) | ![Landed on pad](docs/screenshots/landed.png) |

## Requirements

- **Native:** Rust 1.95+ (edition 2024), GPU with Vulkan/Metal/DX12
- **Web:** A modern browser with WebGL2 (no install required)

## Run

### Native

```bash
cargo run --release
```

### Web (local)

```bash
# Install once
rustup target add wasm32-unknown-unknown
cargo install trunk --locked --version 0.21.14

# Build or serve (use --release; enables wasm-opt + wasm-release profile)
NO_COLOR=false trunk build --release
NO_COLOR=false trunk serve --release
```

Open `http://127.0.0.1:8080/lunar/` (Trunk serves under `public_url`).

### Play online

**https://jtslay.com/lunar/**

Each deploy to `main` publishes a GitHub Release from the semver in `Cargo.toml` (e.g. [`v0.1.0`](https://github.com/jasonslay/lunar/releases/latest), asset `lunar-web.tar.gz`), which [jtslay.com](https://jtslay.com) downloads for `/lunar/`. Bump `version` in `Cargo.toml` to cut a new release tag; pushing the same version refreshes that release’s asset.

## Controls

| Key | Action |
|-----|--------|
| `Up` / `W` / `Space` | Main engine (full thrust) |
| `Down` / `S` / `Shift` | Main engine hover thrust (compensates for pitch) |
| `Left` / `A` | Tilt left (CCW) |
| `Right` / `D` | Tilt right (CW) |
| `P` | Toggle autopilot |
| `R` | Reset current terrain |
| `N` | New procedural terrain (new seed) |

On touch devices, on-screen buttons appear below the game (hold ◀ LO ▲ ▶ to fly; LO is pitch-aware hover thrust; tap AP / R / N for actions).

`RNG` is signed meters to pad center: negative means the pad is to the left. An edge arrow points at the pad while it is off-screen.

## Landing criteria

A safe landing requires:

- Center of mass over the pad
- Vertical speed ≤ 3 m/s
- Horizontal speed ≤ 2 m/s
- Tilt ≤ 15°

A successful landing scores up to **10,000** points:

- **Fuel** (up to 5,000) — remaining propellant as a fraction of capacity
- **Landing** (up to 5,000) — how gentle the touchdown was versus the crash limits (vertical speed weighted most, then horizontal, then tilt)

## Development

```bash
# Debug build (native)
cargo build

# Run tests (autopilot simulation + world checks)
cargo test

# Release build (native)
cargo build --release

# Web release bundle (output in dist/)
trunk build --release
```

### Regenerating screenshots

```bash
./scripts/capture_screenshots.sh
```

This uses the built-in screenshot helper (`LUNAR_SCREENSHOT`, `LUNAR_SCENE`) to capture images into `docs/screenshots/`.

## Project layout

```
src/
  lib.rs        — Shared App builder (native + WASM)
  main.rs       — Native binary entry
  game.rs       — Game state, physics loop, landing detection
  physics.rs    — Rigid-body integration, thruster forces
  lander.rs     — Lander geometry and thruster layout
  world.rs      — Terrain generation, collision, altitude
  autopilot.rs  — Guided descent controller + simulation tests
  render.rs     — Gizmo world draw, HUD, solid lander mesh
  input.rs      — Keyboard mapping
  screenshot.rs — Native-only screenshot capture for docs
index.html      — Standalone web page shell
Trunk.toml      — WASM build config (`public_url = /lunar/`)
web/style.css   — Page styling around the game canvas
```

## License

MIT — see [LICENSE](LICENSE).
