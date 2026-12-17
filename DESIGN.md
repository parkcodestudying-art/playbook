# Design

Where design work starts. Decision contracts in `docs/decisions/` own every
rule; this file holds values and points at the contract that owns each element.

## Values

Source: `app/globals.css`. Update this section when that source changes.

| Token | Light | Dark |
| --- | --- | --- |
| `background` | `oklch(1 0 0)` | `oklch(0.141 0.005 285.823)` |
| `foreground` | `oklch(0.141 0.005 285.823)` | `oklch(0.985 0 0)` |
| `card` | `oklch(1 0 0)` | `oklch(0.21 0.006 285.885)` |
| `primary` | `oklch(0.52 0.105 223.128)` | `oklch(0.45 0.085 224.283)` |
| `muted` | `oklch(0.967 0.001 286.375)` | `oklch(0.274 0.006 286.033)` |
| `muted-foreground` | `oklch(0.552 0.016 285.938)` | `oklch(0.705 0.015 286.067)` |
| `destructive` | `oklch(0.577 0.245 27.325)` | `oklch(0.704 0.191 22.216)` |
| `border` | `oklch(0.92 0.004 286.32)` | `oklch(1 0 0 / 10%)` |

Radius and spacing: `--radius` 0.625rem.

## Components

Source: `components/ui`. Update this section when it changes.

- `Button`
- `Card`

## Rejected patterns

- Custom markup for buttons and dialogs over the game → [ui-composition](docs/decisions/ui-composition.md)
- Dotted-pattern lighting or the same pose and face repeated across ending scenes → [game-presentation](docs/decisions/game-presentation.md)
- Pill or glass buttons on the cover and story cuts → [game-presentation](docs/decisions/game-presentation.md)
- Smooth or non-pixel art style in game scenes → [game-presentation](docs/decisions/game-presentation.md)

## Map

- Pause, countdown and result overlays → [ui-composition](docs/decisions/ui-composition.md)
- Cover, story cuts, game logo and their pixel buttons → [game-presentation](docs/decisions/game-presentation.md)
- Running scene, characters, bosses, obstacles, HUD and ending art → [game-presentation](docs/decisions/game-presentation.md)
