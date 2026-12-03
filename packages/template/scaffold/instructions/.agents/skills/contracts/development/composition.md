# Composition

When composition is selected, these items apply to exported functions and methods in `src/composition/scenes/` outside `catalog/`. Answer them beside [implementation](implementation.md) in place of [common](common.md). Screenplay films answer [films](films.md). Catalogs answer [catalog](catalog.md).

For authored text, cite each realized H2 section and H3 beat with `@evidence docs/body/screenplay/<film folder>/<scene file>#<anchor> <what it realizes>`. For fixed text, cite the whole scene file without an anchor. Identify the realized passage or existing heading in the answer. Without narrative passes, cite the instruction sections the composition realizes.

Account for each scene's action, cues and state changes. For an `OMITTED` authored section or beat, add an `@evidenceExclude` to its scene composition. Exclude a whole omitted scene on its film under [scene order](films.md#scene-order).

## Screenplay realization

Can each cited beat's cues, action, outcome and state be traced through the choices that realize it?

Open the scene comment with the screenplay citation and the action it realizes. Preserve tracked identities, fixed views and cues assigned to the composition.

- Cite the [sound list](films.md#sound-list) or adopted track for rendered audio.
- Identify required cues that generation or finishing must supply.

Return missing story decisions under [concretization](../../story/correction/repair.md#concretization).

### Beat annotations

<!-- @reference `AutoMovieMotionHumanChainCore.play`, `over` and `sync`, and the `stand` and `headTilt` templates in `@automovie/motions`. -->

Follow the [source comment rules](../../development/modules.md#documenting-source).

The example expects at least three `beat` events on the performance's `cues.score` track.

```ts
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
} from "@automovie/motions";

const composition = AutoMovieMotionHumanChain.subject("mara")
  .play({
    name: "stand",
    template: AutoMovieMotionHumanEveryday.stand,
    // #s02-b03 Mara stays in place through Jun's last line.
    params: { hold: 1 },
  })
  .over((upper) =>
    upper.play({
      name: "headTilt",
      template: AutoMovieMotionHumanEveryday.headTilt,
      // #s02-b03 Her head tilt shows that she is listening.
      params: { degrees: 8, duration: 0.9 },
    }),
  )
  .sync({
    // #s02-b03 "She begins at the third beat."
    of: "score",
    event: "beat",
    index: 2,
  }).node;
```

## Composition only

Does the scene realize its choices with accepted capabilities, locally authored actions and installed operators?

Follow [composition rules](../../development/modules.md#how-the-parts-work-together) and [frame evaluation](../../motion/frame-evaluation.md#output-time-and-performance). [Retarget clips](../../motion/retargeting.md) to their performers and fix [refusals](../../motion/compose/refusals.md) at the named axis.

Identify the capabilities and [scene-local templates](../../development/source-layout.md#laws-interactions-and-consequences) used for the body, load, support and partner conditions. Use [catalog cases](../../motion/catalog-cases.md) for separate capability checks.

## Living scene

Does the composition give each participant the actions and framing their part requires throughout the interval?

Account for each participant's cues, responses and purposeful holds. Locate the study's timing and responses for skilled practice. Follow [staging](../../motion/staging.md) for action and framing.
