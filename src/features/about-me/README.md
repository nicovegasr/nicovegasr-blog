# About me

The home page: a scroll-driven walk from the camp down to the moor that tells what I bring, my journey, what I know and, when there are figures, my last year on GitHub.

## Inside

- `timeline-entry.ts` and `timeline-repository.ts`: the journey, read from the `timeline` collection (with each organization's website and logo).
- `skills.ts` and `contributions.ts`: the skill areas and the contributions, in both languages.
- `copy.ts`: every interface text of the page.
- `github-activity/`: the GitHub figures, read at build time, and the board that shows them.
- `components/camp-trail/`: the trail.
  - `CampTrail.astro` chooses between the scene and `CampSummary.astro`, the same content as a plain page for phones, short screens and reduced motion.
  - `CampStage.astro`, `TrailPanel.astro` and `TrailExplainer.astro`: the 1280 × 720 scene, its text panel and the card each skill area shows on the moor.
  - `scenery/`: the four landscapes, one component each (camp, descent, staircase and moor, with the standing desk).
  - `trail-content.ts`: what the scene needs, built on the server and handed to the browser as JSON.
  - `camp-trail.ts`: the browser entry; `trail-scroll.ts` turns the scroll into the trail time and `binder.ts` writes each frame into the `data-*` bindings.
  - `scene/`: pure functions from the trail state to the frame bindings, one module per scene, with unit tests.

## Notes

- The collection is still named `timeline`: content storage and feature ownership need not share a name.
- The GitHub token is only read at build time (`GITHUB_TOKEN`). Without it the board and its stop are left out. Private repositories only add to the totals; their names never reach the page.
- The dark theme turns the scene into night: CSS variables in `CampTrail.astro` and two colour filters in `CampStage.astro` (moonlight for the landscape, the trail keeps its lime). Fire, eyes, signs and text keep their own light.
- The camp's easter eggs are achievements (`scene/achievements.ts`); `CampAchievements.astro` is their in-scene notice. The header counts and lists them with the rest of the site's (`shared/achievements/`).
- The bindings replace inline styles whole, so static styles live in the scoped CSS and the bindings carry only what moves (the animals' sprite cell goes through `--cell` and `--face`). What never changes at all, like the birds, the smoke and the gusts, is drawn once in the markup.
- Each scene names its layout in one place: `CAMP`, `WILD`, `DESCENT`, `STAIRCASE`, `MOOR` (with its timings in `trail-timeline.ts`) and the map's `MAP`; `STAGE` and the mascot's `FEET` are shared in `scene-parts.ts`.
