# Kalora

Monorepo starter for a Next.js frontend and Go backend.

## Structure

- `apps/web` — Next.js 16 App Router frontend with TypeScript, Tailwind CSS, and ESLint
- `services/api` — Go HTTP API with a health endpoint and graceful shutdown

## Dashboard preview

The home page is a supervisor dashboard prototype: an interactive four-zone
platen heat map, a temperature trend, energy-per-cycle bars, and a zone spread
chart in the detail view. The heat-map tiles share the leaf shape and use muted
sage and sand colors; selecting one opens its detail with a brief wind-swept
leaf transition on pointer input. Keyboard and reduced-motion navigation skip it.
The leaf-and-bolt mark is available at `apps/web/public/kalora-mark.svg`.

The dashboard starts in **simulated data** mode. Toggle "Simulasi aktif" in the
top bar to see the no-data state. Use the adjacent theme button to switch between
light and dark mode; the choice is saved in the browser. Neither mode reads from the Go API
or controls the press. Illustrated thresholds and recommendations are not
calibrated for production use; the machine safety system remains separate.

On desktop, the navigation rail expands on hover or keyboard focus and the
dashboard reflows instead of being covered. Expanded navigation uses leaf-shaped
buttons; collapsed navigation highlights only the active icon. Selecting another
button in the expanded rail breaks the active outline into fragments that travel
to the new button and reassemble. This motion is skipped when reduced motion is
requested. On mobile, navigation is an
always-labeled drawer.

## Requirements

- Node.js 24+
- Go 1.26+

## Development

Run the frontend and backend in separate terminals:

```bash
make web-dev
make api-dev
```

- Frontend: http://localhost:3000
- API health: http://localhost:8080/health

## Verification

```bash
make check
```
