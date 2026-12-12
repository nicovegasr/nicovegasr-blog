# Achievements

The site's achievements, counted together in the header: the camp's easter eggs on the home page and the labs' challenges.

## Inside

- `catalogue.ts`: every achievement, its section, its short name and where it is won.
- `store.ts`: what this browser has unlocked, in `localStorage`, announced with an event.
- `AchievementsBadge.astro`: the trophy in the header and its panel, grouped by section; each achievement links to where it is won.

## Notes

- Locked achievements show only their name: no hints.
- Each feature keeps its own short ids and its in-place notice; it calls `unlockAchievements` with `<section>/<id>`.
