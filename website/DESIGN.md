# Design

How the site's pages are laid out and styled, and why. The site's `AGENTS.md` sets what the site says and how a change is verified; this note owns how each page looks and is arranged, and the visual rules a change keeps. `src/app/site.css` imports every stylesheet in the order the cascade depends on, and the root layout imports it alone, so an import sorter cannot reorder them. The tokens are in `src/app/tokens.css`; `global.css` holds the faces, the footer and the application frame, `archetypes.css` the archetype viewport and controls, `shared.css` the buttons and pieces every page shares, `landing.css` and `landing-band.css` the landing page, `catalogue.css` the archetype catalogue, and `photo.css` the page that measures photos.

Two readers come. A visitor comes to learn what AutoMovie does, so the landing page follows one scene from the decision it rests on to the hint it delivers. A developer or a coding agent comes to look up what the packages hold, so the catalogue and the docs are dense, plain and exact, with ids, values and messages in monospace.

## What was studied

| Source | What was taken from it |
| --- | --- |
| [scroll-craft](https://github.com/nateherkai/scroll-craft) | A landing page as a short journey with one engineered peak and quieter sections around it; pinned acts only where the stage changes; no dead scroll; rise-in of about 14 px over about 600 ms with one ease-out curve. |
| [Anthropic frontend-design skill](https://github.com/anthropics/skills/tree/main/skills/frontend-design) | A palette and faces chosen for the subject rather than a default; the hero opening on the subject's most characteristic element; no card kit of identical rounded boxes; one orchestrated motion moment. |
| [Vercel web interface guidelines](https://github.com/vercel-labs/web-interface-guidelines) | CSS before script for motion, explicit media sizes, lazy media below the first screen, a still in place of motion under reduced motion, visible focus. |
| [impeccable](https://github.com/pbakaus/impeccable) | A persuading surface (the landing page) designed boldly and a reading surface (the docs) kept familiar, on one set of tokens. |
| Bun, Remotion, Motion Canvas, Astro and Linear | One line for what the tool is, the install command on the first screen, real code beside what it produces, and the command again at the end. |
| typia.io and ttsc.dev | Nextra 4 with a landing page of its own, docs with separators in the sidebar, and the same navigation bar on every page. |
| [Poly Haven](https://polyhaven.com/models) and the three.js editor | A catalogue as a grid of models grouped by family, and a 3D view on a flat neutral ground. |

Rejected:

- A scroll-driven animation library and scroll-scrubbed video. Sticky panels and one `IntersectionObserver` give the same reading in every browser, and degrade to a plain stack.
- Tailwind utilities. The pages have a few hundred rules, and stylesheets over tokens keep every value in one place.

## The frame

Nextra draws the logo, Docs, Archetypes, Motions, People, search and the repository link in the navigation bar. Its theme switch sits above the footer. The guide at `/docs/` serves the person who makes a film. Its sidebar opens with the Introduction, Setup and How AutoMovie works, follows the making of a film under Making a film, and ends with Development, which links the SDK guides and TypeDoc API reference. The archetype catalogue has its own index, and the motions are one page of cards.

The footer holds the brand line and three columns of links: Learn, Tools and Project.

## Landing

The page follows one scene, the kickboxing round, from its brief to its hint. Sections in order:

1. Hero. The headline "Stage a screenplay in 3D." in the display serif on the left; on the right one sentence, Read the docs, Explore the SDK and the copyable `npx automovie create my-film`. Under them, across the width, the screenplay scene file in the typewriter face with its beats.
2. Why. Two columns: the timing of the feint and how to check it in a generated take.
3. The chain. Pair Decide, Write, Program and Render with the brief, the beat record, the scene modules with the beats they play, and the channels of a hint.
4. The scene graph. Point at a node or press Tab to trace a choice from the brief to the screenplay, the module and the film. Toggle the final beat to inspect the gap in coverage.
5. The library. Show how to compose an action from primitives and link to the archetypes and the motions. Omit catalogue counts because the contents change with each release.
6. Change the cast. Check the reach. What to verify after changing a performer or adding clothing. The landing page creates no WebGL context.
7. Start. The commands, the kind of sentence to say to the agent, and links to Setup and Your first film.

Below 960 px every pair of columns stacks and nothing sticks.

## Motions

`/motions/` is a gallery for a visitor who knows nothing of 3D or animation. A short grid of large cards shows people in action. Each card holds a still pose, a plain title and one plain sentence, and plays while pointed at or focused. An opened card puts its motion above the grid at 16:9, or 4:3 below 760 px, and adds its name to the address. It plays at once, and Play or Pause, a time slider, dragging, the arrow keys and the zoom buttons are all its controls. Under reduced motion the cards keep still and an opened motion waits for Play.

Keep ids, seeds, findings, contacts, loads and every other word of the engine off this page. Choose an example because it is pleasant to watch, and leave out one that loads slowly.

`pnpm run motions` plays the examples when the site is built, so a browser only fetches poses and draws them. Every card and the opened motion draw on the page's one WebGL renderer. The styles that only this page needs are in `src/showcase/player/motions.module.css`.

## People

`/human/` shows one realistic adult at a time, in plain underwear and a neutral stance. Dragging and the arrow keys turn the view. Everyone starts at the same camera distance so that a taller person looks taller. Below 760 px the controls stand under the view.

By default, sex, age from 18, height and weight select the nearest finished person. `pnpm run people` builds this cast before export and reports the findings.

With “Build from measurements on this device” selected, the same controls describe a new adult. The browser estimates body dimensions from height, weight and sex, sets the age, and fits the clothing. A new edit cancels unfinished work. Selecting a cast member returns to the finished people.

Both modes withhold a person whose skin, clothing or coverage check fails. The browser displays the findings from local builds and reveals each new picture once it reaches the canvas.

## Archetypes

An index of the families, with the search above it, sticks beside a section per family, each with one sentence of what it holds and a grid of cards drawing the producer's first kind on the page's shared renderer, turning while pointed at. An archetype's page keeps its view at 4:3 with the named views and zoom under it, and beside it Specs (the dimensions the seed drew on their bands, the affordances by id and kind) and Customise (the seed and one slider per axis of each joint). Changing the seed or an articulation keeps the camera where it is.

A view of a card draws on the page's one WebGL renderer (`src/stage/SharedStage.ts`), which draws each view in turn into the corner of its canvas and copies it into the view's 2D canvas, because a browser keeps only a few contexts.

## Visual system

Type. Four faces from `next/font`: Instrument Serif for headings, Courier Prime for screenplay text, Geist Mono for code, ids and values, and Geist for the rest. Display sizes scale with the window between fixed bounds; body text is 15 to 18 px on the landing page and 14 to 16 px in the catalogue.

Colour. Every colour is a token with a light and a dark value:

| Role | Tokens |
| --- | --- |
| Surfaces | `--am-bg`, `--am-bg-panel`, `--am-bg-inset`, `--am-bg-hover` |
| Lines | `--am-border` for panels, `--am-border-control` for anything operated |
| Text | `--am-fg`, `--am-fg-muted` |
| Accent | `--am-accent`, `--am-accent-bg`, `--am-accent-fg`, `--am-accent-line` |
| Danger | `--am-danger`, `--am-danger-soft`, `--am-danger-border` |
| Focus | `--am-focus` |
| 3D views | `--am-viewport`, `--am-viewport-fg`, `--am-viewport-grid` |
| Marks on a photo | `--am-viewport-ink`, `--am-viewport-lit`, `--am-viewport-button` |
| Tags on a view | `--am-viewport-tag-bg`, `--am-viewport-tag-fg` |
| Dark band surfaces | `--am-room`, `--am-room-panel`, `--am-room-deep`, `--am-room-line`, `--am-room-edge` |
| Dark band text | `--am-room-fg`, `--am-room-muted`, `--am-room-code` |
| Dark band states | `--am-room-lit`, `--am-room-danger`, `--am-room-danger-fg`, `--am-room-success` |
| Dark band switch | `--am-room-switch-*`, and `--am-room-alarm-*` while pressed |
| Shadows | `--am-shadow` |

The ground is a warm off-white and the ink near black; the one accent is tungsten amber, the favicon's, used for what is selected and the one primary action. The viewport ground is the same warm grey in both themes, because the packages' coarse colours are chosen for a light ground. `pnpm run smoke` measures every text, field edge and focus ring on the ground it is shown on, in both themes, at rest, hovered and focused, and fails when one is below its bound.

Shape and space. Steps on a 4 px grid; a radius of 6 px for controls and 12 px for panels and views; pill-shaped buttons and chips.

Motion. One ease-out curve and 180 ms for interface responses; a block rises 14 px into place the first time it comes into the window; a card's canvas draws only while seen and turned. Under `prefers-reduced-motion` nothing eases, rises or turns.

## Rules a change keeps

- Every colour is a token in `tokens.css` with its light and dark value, or one value for the viewport and the dark band, which keep theirs in both themes.
- The display serif sets headings, the typewriter face screenplay text, the mono face code, ids and values, and the sans face the rest.
- The amber accent marks what is selected and the one primary action, and nothing else.
- A page has at most one dark band, and the landing page one engineered moment, the scene graph.
- Things move only through `transform` and `opacity`; a colour may fade.
- Every image and canvas has its size before it loads, and an image below the first screen loads lazily.
- A card's picture moves only while pointed at or focused.

## Accessibility

- Every region is a labelled landmark or a section with a heading; the catalogue's index is a navigation landmark.
- Give each control a visible label and a 2 px focus ring in `--am-focus`. On the scene graph, use `--am-room-lit` so the ring stays visible against the dark band in both themes.
- A card's view is decoration inside a link named by its title.
- Describe the scene graph in words. Its toggle removes and restores a beat in the illustration. Announce the updated coverage in a polite live region.
- A refusal and a load failure use `role="alert"`; progress and a copied command use `role="status"`.
- What a canvas shows is also text: an archetype's dimensions, affordances and joints.
