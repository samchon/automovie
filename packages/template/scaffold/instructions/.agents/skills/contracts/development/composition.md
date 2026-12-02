# Composition

Each exported function and method in `src/composition/scenes/<film>/<scene>/` answers these items and [implementation](implementation.md) in its doc comment. Use these realization items in place of [common](common.md). Screenplay films answer [films](films.md). Catalogs answer [catalog](catalog.md).

A scene cites its screenplay scene file, or each section and beat of it, as `@evidence docs/body/screenplay/<film folder>/<scene file>#<anchor> <what it realizes>`. Omit the anchor for a whole file.

Without narrative passes, scenes also cite the instructions they realize. Ask the user to add missing section or beat headings to a fixed screenplay before citing it.

Every section and beat is realized. An `OMITTED` one is covered by an `@evidenceExclude` on the scene composition that would have realized it. A whole omitted scene file is excluded on its film under [scene order](films.md#scene-order).

## Screenplay realization

Can each cited beat's cues, action, outcome and state be traced through the choices that realize it?

Open the scene comment with the screenplay citation and the action it realizes. Preserve each tracked instance's identity through movement, handovers, cuts and time out of view. Preserve the fixed views and cues the composition is commissioned to carry.

- Cite the [sound list](films.md#sound-list) or adopted track for rendered audio.
- Identify required cues that generation or finishing must supply.

Return missing story decisions under [concretization](../../story/correction/repair.md#concretization).

### Beat annotations

Locate each required cue and state change assigned to the composition. Trace staging choices and authored values under [source comments](../../development/modules.md#documenting-source).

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
    // #s02-b03 The two-second hold leaves room for Jun to answer.
    params: { hold: 2 },
  })
  .over((upper) =>
    upper.play({
      name: "gesture",
      template: AutoMovieMotionHumanEveryday.gesture,
      // #s02-b03 Her raised hands make the appeal legible in the wide.
      params: { kind: "palmsTogether" },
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

Does the scene use accepted module capabilities and installed operators for its realization choices?

Follow [composition rules](../../development/modules.md#how-the-parts-work-together) and [frame evaluation](../../motion/frame-evaluation.md#output-time-and-performance). [Retarget clips](../../motion/retargeting.md) to their performers and fix [refusals](../../motion/compose/refusals.md) at the named axis.

Verify the module in an interval that exhibits the scene's body, load, support and partner conditions. Use a [separate case](../../motion/catalog-cases.md) when those conditions need an independent check. Recheck affected capabilities after a repair or change of conditions.

## Living scene

Does the composition give each participant the actions and framing their part requires throughout the interval?

Follow every presence through the interval. Locate what motivates each hold. Combine the action axes the exchange requires, including [secondary actions](../../motion/compose/composition.md#action-axes).

Stage movement between the set's zones and landmarks. Check [framing](../../motion/cameras-and-lights.md#framing-checks) against the beat's intended reveal. For skilled practice, locate the study's cues, timing and responses that the composition carries.
