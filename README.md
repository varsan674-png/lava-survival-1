# Lava Survival

## Game plan

The game opens to a start menu. Select **Play** to begin Level 1.

### Objective

Climb to the rescue platform and stay alive until its rescue timer runs out: 10 seconds in Level 1 and 30 seconds in Level 2. Level 1 uses broad, closely spaced platforms and lava rising at 8 px/s. Level 2 has faster lava rising at 10 px/s, narrow platforms, longer jumps, and moving blockers. Sprint to clear its widest gaps. The score adds one point per second survived.

### Player controls

| Action | Control |
| --- | --- |
| Move | `A` / `D` or left / right arrow keys |
| Jump | `W`, up arrow, or `Space` |
| Sprint | Hold `Shift` |
| Pause / resume | Pause button or `Esc` |
| Restart after a run | `R` |
| Continue after completing a level | `Enter` |

Use the on-screen Restart button to restart the current level at any time. The Continue button appears after completing a level.

Use the on-screen Pause button or `Esc` to pause; both the game and its timers remain frozen until resumed.

Jump, landing, lava-contact, and game-over sounds are synthesized with Web Audio after the first user interaction.

### Rules

- The lava rises throughout each round, making lower platforms unsafe over time.
- Touching lava or falling off the level ends the run.
- Platforms above the lava are safe places to stand; keep moving upward as the lava rises.
- Moving blockers appear in Level 2; touching one ends the run.
- Sprinting helps cover distance, but is not required to complete the course.
- Reach the marked rescue platform and stay alive until the timer ends to win. If the lava catches you or time runs out before you reach it, you lose.
- After a run, show the result and the player's survival time, then let them start again.
