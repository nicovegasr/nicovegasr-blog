# Technical architecture

## Overview

The blog is an Astro static site. Spanish, the default locale, is served at the root and English under `/en/`, with equivalent routes where translations exist. Spanish used to live under `/es/`; `public/_redirects` answers those links with a Cloudflare Pages 301 to the same path at the root. The locale root is the About page. Content indexes live at `/contenido/blog/` (where `/contenido/` redirects), `/contenido/pildoras/` and `/contenido/laboratorios/`, with English equivalents under `/en/content/`. Published articles, pills and labs keep their paths below the locale, and the former index addresses redirect through `astro.config.mjs`. Content is rendered at build time, so deployment requires static hosting rather than an application server.

Application code is grouped by functionality. A feature owns a coherent part of the site; it does not have to correspond to one page or one content collection. For example, posts support article pages, listings, search, and RSS.

## Architecture map

`npm run architecture` builds an interactive map of this structure from the code: every feature and shared piece, its file count, the real imports between them and the explanation in its README. CI runs it on every commit and fails when a feature or shared piece has no `README.md` or an import breaks the dependency direction; on every push to `main` the map is published to [GitHub Pages](https://nicovegasr.github.io/nicovegasr-blog/). Write each README with a first paragraph that says what the part does, and optional `## Inside` and `## Notes` lists: the map shows them as they are.

## Structure

```text
src/
├── content.config.ts       # Astro collection loaders and Zod schemas
├── content/                # Localized Markdown and editorial assets
├── features/
│   ├── about-me/           # Home page: the scroll-driven camp trail, journey, contributions, skill areas and GitHub figures
│   ├── labs/               # Every lab and their catalogue
│   │   ├── catalogue/      # Labs index; each lab supplies its entry and preview
│   │   ├── async-chaos-lab/ # Queues, retries and scaling; see its own README
│   │   └── exit-137/       # A card game about keeping a log job inside its memory
│   ├── pills/              # Series, individual pills, and the notebook reader
│   └── posts/              # Articles, listings, search, pagination, related posts, and feeds
├── shared/
│   ├── achievements/       # Site-wide achievements: catalogue, browser store and the header trophy
│   ├── discovery/          # Author identity, schema.org JSON-LD and the llms.txt renderer
│   ├── friend-blogs/       # Self-contained friends' blogs block: data, repository and its coverflow/ gallery
│   ├── mascot/             # Sprite atlases shared by the labs and the pills
│   └── reading-time/       # Calculation, tests, and UI used by posts and pills
├── i18n/                   # Locales, site-wide dictionary, and route builders
├── layouts/                # Site-wide shell, navigation, footer, and controls
├── pages/                  # Astro routes, separated by locale
└── styles/                 # Design tokens and global styles
```

### Responsibilities within a feature

Keep small features flat, separating responsibilities with files:

- Model files contain types and pure logic.
- `*-repository.ts` files adapt `astro:content` entries to application types and expose rendered content when needed.
- `components/` contains feature-specific UI and page composition.
- Tests live beside the logic they verify.

There are no mandatory `domain/`, `application/`, or `infrastructure/` directories. Add subdirectories when the amount of code makes navigation easier, rather than creating empty layers in advance.

Route files in `src/pages/` stay thin: they declare `getStaticPaths` and render one page component from the feature (`PostPage.astro`, `PillNotebook.astro`, `LabsPage.astro`), so each locale's route adds no logic of its own.

Pages and components consume repositories instead of importing `astro:content` directly. This keeps collection identifiers, validation, and Markdown rendering behind one boundary. Pure logic remains testable without Astro.

### Feature ownership and shared code

`about-me` owns the personal journey, told as life chapters where work is a secondary credit, because it is the localized home page. The underlying content collection remains named `timeline`: content storage and feature ownership need not have identical directory names.

`shared/` contains focused pieces used by more than one feature. Reading-time calculation and presentation belong together there because posts and pills both use them. The mascot sprite atlases live there too, because the labs and the pills both use them. Shared code must not depend on feature modules. `shared/friend-blogs/` is the one shared block that reads its own content collection: it is a self-contained widget any page can drop in. Do not use this directory as a catch-all for code with unclear ownership. ESLint enforces the direction: `shared/` cannot import `@/features/`, and a feature cannot import another unless a door is declared in `FEATURE_DOORS` in `eslint.config.js` (there are none today). A second local rule (`boundaries/relative-imports-stay-inside`) makes any relative import that leaves its feature or shared piece fail, so every such import goes through the `@/` alias the first rule checks.

Feature-specific page composition stays in the feature. `PillNotebook.astro`, for example, composes the pills experience using the site-wide `BaseLayout.astro`; it is not part of the global shell.

### Content

`src/content/` follows Astro's content conventions. Collection schemas live in `src/content.config.ts`, which imports one list from a feature on purpose: the valid pill moment stages from `pills/moments/moment-stage.ts`, so a misspelt stage fails validation while the list stays beside the code that draws it. The locale is part of each Markdown entry's path. Keep editorial content outside `features/`.

To withhold an entire pill series, set `draft: true` in its localized `overview.md` files. Draft series and all their individual pill routes are excluded from page generation and the sitemap. The home page and pills index use a separate metadata-only catalogue: once their announcement date is reached, draft titles and icons appear as Under construction books, with no pill index. Their overview body, editorial summary, and individual articles are not rendered.

The pills index (`pills/components/PillShelf.astro`) stands each series as a book spine on a shelf, taller the more pills it holds. Selecting a spine opens that series beside it with its full index of pills (`pills/pill-shelf.ts`); the open series is kept in the URL fragment (`#serie-<slug>`), and a cursor over its spine moves with the left and right arrow keys. Every book shares one slot as tall as the tallest, so changing series never moves the page. Without JavaScript every series stays open and each spine jumps to its own. Remove the flag or set it to `false` when the series is ready.

The labs index (`labs/catalogue/LabsPage.astro`) shows each lab as a notebook page: its live, decorative preview taped on as a figure, and a list of its levels, each linking straight to that level (Exit 137 opens a challenge with `?reto=N`). Each lab builds its own entry in `catalogue-entry.ts`, typed by `labs/catalogue/lab-entry.ts`. The previews are an assembly line of payments for Async Chaos Lab (`labs/async-chaos-lab/catalogue-preview/`) and a terminal whose memory climbs to `exit code 137` for Exit 137 (`labs/exit-137/catalogue-preview/`). Both pause offscreen and stay still with reduced motion, and both keep a fixed size so their changing text never moves the page.

Exit 137 (`/laboratorios/exit-137/`, `/en/labs/exit-137/`) is a pure engine (`engine.ts`, `challenges.ts`, `guide.ts`) driven by `controller.ts`, which only orchestrates focused views: `briefing.ts` (the sheet before each challenge), `hud-view.ts`, `code-view.ts`, `result-view.ts`, `stage-animator.ts` (the mascot) and `coach-overlay.ts` (tutorial and tips). The engine holds no words: every text lives in `copy-es.ts` and `copy-en.ts` behind the `LabCopy` type, and `lab-text.ts` pairs it with the number format of each language. `guide.ts` returns a hint key that the views translate. Numbers are deliberately round: the lab teaches orders of magnitude, not a benchmark.

The header menu links directly to the blog, pills and labs indexes. `ContentLayout.astro` gives each index its own title and sentence, and shows section tabs only at the hamburger breakpoint and below.

The active collections are posts, timeline, pills, and `friendBlogs`. `friendBlogs` is a single JSON file (`src/content/friend-blogs.json`) with one entry per colleague: author, blog URL, preview image, display order, an optional `feedUrl`, and a short description per locale. Update entries there; the feature adapter maps them into the shared Coverflow component.

The blog index lays articles out as a card grid (three columns that drop to two and one) and paginates on the client, nine articles per page, with the page kept in `?page=`. Without JavaScript every article stays visible. Search spans every page: while there is a query the pager hides and only the matches show. Titles shaped "Series — Chapter" that share a prefix with another post form a series: the card shows "Series · n/total" and only the chapter title (`post-series.ts`). Articles published on Lean Mind render with that blog's own identity (`LeanMindPostPreview.astro`: black card, Open Sans, its teal keyboard keys and logo) and open in a new tab.

Below the articles, the friends' blogs section renders the Coverflow gallery (`src/shared/friend-blogs/coverflow/`, see its README): the blogs drift past continuously and the motion stops on whichever one the visitor chooses. Without JavaScript it is a grid of plain links. The retired Principles and current-work sections have no remaining collections, modules, or editorial files. When retiring another section, check its consumers, schema, Markdown, translations, components, and styles together.

## Internationalization

`src/i18n/` is cross-cutting:

- `locale.ts` defines supported locales and the default language.
- `es.ts` and `en.ts` contain the site-wide interface text (shell, navigation, footer); the English dictionary must implement the Spanish dictionary's keys.
- `translator.ts` provides typed dictionary access.
- `routes.ts` builds and translates logical routes.
- `entry-identifier.ts` extracts locale and slug from content entry identifiers.

Text that belongs to one feature lives in that feature's `copy.ts`: `export const <feature>Copy = defineCopy({ es, en })`, from `i18n/copy.ts`, gives a `(locale) => text` function. Spanish sets the shape and English must match it, so a missing text fails the build. Copy functions take a `Locale`, never a boolean, and there are no exceptions: text that depends on the state is a function in the catalogue (`processing(job)`, `records(count)`), and nothing chooses between two literals with `es ? … : …`. `localeFrom(value)` reads a locale from a `data-locale` attribute and `otherLocale(locale)` names the translation of a page. The shell uses `getTranslator(locale)`. Do not hard-code localized route segments in feature UI. Technical identifiers, proper nouns, and authored Markdown remain separate from interface translations.

## Presentation and static navigation

`BaseLayout.astro` owns the document shell, global styles, self-hosted fonts, SEO metadata, alternate-language links, the site-wide WebSite and Person JSON-LD, and theme initialization. Pages add their own head tags through its `head` slot: `PostPage.astro` adds the `BlogPosting` JSON-LD, the `article:*` Open Graph tags and a `text/markdown` alternate link. Reusable site controls live alongside it in `layouts/`; feature-specific UI stays with its feature.

### Search engines and agents

- Every hosted article also builds as plain Markdown at its URL plus `.md` (`/blog/<slug>.md`, `/en/blog/<slug>.md`): front matter for citations, then the body, with relative images replaced by their alt text (`posts/post-markdown.ts`).
- Every hosted article gets its own share card at `/og/<locale>/<slug>.png`, drawn at build time with Satori and Resvg (`posts/social-image/`): tags, title, author photo and reading time. Satori needs WOFF fonts, so the static `@fontsource/space-grotesk` package sits beside the variable one the site uses. Other pages keep `og-campamento.png`.
- `/llms.txt` indexes the articles' Markdown copies, the pill series and the labs (`pages/llms.txt.ts`, rendered by `shared/discovery/llms-text.ts`).
- After each push to `main`, the IndexNow workflow waits for the Cloudflare deploy and submits every sitemap URL (`scripts/submit-indexnow.mjs`). The key file is `public/<key>.txt`; changing the key means changing both.

Design tokens live in `src/styles/tokens.css`. `base.css` contains the reset, typography, and genuinely global patterns. Components use scoped styles and theme-independent color tokens. See the visual guide for the palette, typography, depth, and motion rules.

Series and individual pill routes render the same notebook component. Individual routes select their article during the build. Reader links point to generated HTML pages, so direct visits, reloads, and navigation without JavaScript remain available. The pill title is the page's `h1`. On screens up to 800px the index starts closed behind one line and closes again after choosing a pill; without JavaScript it stays open.

The notebook opts into Astro's `ClientRouter` through `BaseLayout`. It loads generated pages without a full document reload, updating the URL, history, metadata, and translated links. Within the same locale and series, a custom swap replaces only `.reading-desk` and the translated language link, preserving the shell and index DOM.

Browser behavior stays in the pills feature, separated by responsibility:

- `reader-navigation.ts` coordinates panel replacement, selection, scroll, focus, and animation. Named operations follow Astro's before-swap, after-swap, and page-load events. New chapter visits align the reader below the header; history traversal retains Astro's saved scroll. The index scrolls just enough to reveal the selected pill. Hash-only summary visits also synchronize selection because they do not trigger a document swap.
- `reader-actions.ts` exposes `changePill('previous' | 'next')`. It owns adjacent-pill lookup, the generated next-series continuation, visibility and selection checks, the shared loading lock, and fallback to the real static link. It returns whether navigation started so keyboard handling can prevent only accepted shortcuts. Input methods coexist on hybrid devices; there is no device-type switch or required interface hierarchy. The final pill links directly to the first available pill of the next published series in catalogue order. Draft, future and empty series are skipped. This static link also drives keyboard and swipe continuation; previous stays within the current series and the final available series does not wrap.
- `reader-keyboard-navigation.ts` translates left/right arrow keys into that action. Up/down retain native reading scroll. Editing controls, horizontal code/table navigation, text selection, and browser shortcuts keep their own key behavior.
- `reader-swipe-navigation.ts` translates a left swipe into next and a right swipe into previous, only inside the article marked `data-pill-swipe`. A swipe must travel at least 72 CSS pixels within 700ms and be clearly horizontal. Vertical movement, page scrolling, multiple touches, cancellation, and navigation discard the pending gesture. Touches within 32px of either screen edge, text selection, links, controls, code blocks, tables, and media keep their native behavior. Touch listeners are passive and do not change `touch-action` or prevent native scrolling/zooming.
- `reader-image-zoom.ts` opens article images in a full-screen native dialog. Activating the image toggles between fitting the screen and its natural size, which scrolls.
- `reader-keyboard-tip.ts` controls the hint: a floating arrow-key tip for fine pointers with hover support, and a swipe hint that briefly replaces the reading time on other devices. It counts down three seconds across chapter changes and then closes itself for the session. Dismissal uses session storage with an in-memory fallback.

The reading panel uses a direct Web Animation rather than browser view-transition snapshots. Its duration is controlled by `--motion-duration-reading` in `tokens.css` (400ms by default); reduced-motion preferences disable it. Skipping the native snapshot handles the expected rejected `ready` promise. No server-side session or persisted reading state is required.

Shared controls use event delegation, and viewport reveals initialize on `astro:page-load`, so controls continue working after client-side navigation. Pages outside the notebook do not opt into the router.

## Development and verification

Use the Node.js version and startup commands documented in the root README. For a change:

1. Read the owning feature, its consumers, and the relevant design guidance.
2. Keep ES/EN routes and interface dictionaries aligned.
3. Keep the diff focused and preserve unrelated working-tree changes. Write new source comments in English.
4. Run the standard checks:

   ```bash
   git diff --check
   npm run typecheck
   npm run test:run
   npm run build
   ```

5. After route or page-composition changes, inspect the generated ES/EN HTML and verify links and selected content. After visual changes, inspect desktop and mobile layouts; a passing build does not establish visual quality.
6. Before pushing, ask for an independent review of the branch (Codex, read-only) and fix or answer each finding:

   ```bash
   codex exec -s read-only "Audit git diff origin/main..HEAD for correctness bugs and regressions …"
   ```

### Rules learned the hard way

Each one comes from a bug that reached `main` or a test that could not catch it.

- **One source for each value.** A number that appears in two files (TS and Astro, scene and CSS, code and test) drifts apart without failing. Export it from the code that owns it and read it everywhere else; tests derive their inputs from those exports instead of copying numbers. Example: `contactAt()` and `scrollShareAt()` in the camp trail.
- **A refactor proves the page did not change.** For a change that should not alter the look, run `npm run test:visual:baseline` on `main`, then `npm run test:visual` on the branch: every screenshot must match pixel for pixel. The camp trail also keeps a golden of its frames (`trail-frame.golden.test.ts`); update it only for an intended change to the drawing, and say why in the commit.
- **Test outcomes by playing them.** A rule, an achievement or a result is tested by running the real simulation or scene to it, never by building the finished state by hand: the "No rework" achievement could not be won, and its test, which set `skipped: 5, wasted: 0` itself, passed anyway.
- **Names that bind code to markup are checked.** The camp trail's markup and frame meet only by name; `binding-contract.test.ts` fails when a bound name is not painted, a painted name is not bound, or an event does not exist. Any new name-based binding gets the same kind of check.
- **Test behaviour, not styling.** Pixel offsets, underline widths and animation details belong to the visual check above, not to assertions that break on every design change. A test that rebuilds a formula from the code it tests proves nothing.
- **Measure before optimising.** Measure the cost first (a whole trail frame takes about 0.02 ms) and optimise what the measurement shows, such as an animation loop that never sleeps.
- **The home trail and the labs are feature-frozen** until each lab's achievements are tested by playing them and its controller no longer mixes state with the DOM: new work there is fixes and these refactors.

See the [visual guide](../design/styleguide.md). Before creating or editing graphical assets, read the image guide in the private studio repository (`images/images-styles.md`).
