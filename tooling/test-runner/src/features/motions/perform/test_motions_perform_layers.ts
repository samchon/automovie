import type {
  IAutoMovieMotionHumanLayer,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import {
  readHumanPerformanceInstant,
} from "../../../../../../packages/motions/src/internal/performance-layers/readHumanPerformanceInstant";
import {
  createHumanLayerInstants,
} from "../../../../../../packages/motions/src/internal/performance-layers/createHumanLayerInstants";
import {
  prepareHumanLayerWindow,
} from "../../../../../../packages/motions/src/internal/performance-layers/prepareHumanLayerWindow";
import { sourceHumanLayers } from "../../../../../../packages/motions/src/internal/performance-layers/sourceHumanLayers";
import { standingPerformanceState } from "../../../support/motions/standingPerformanceState";
import { FADE as HUMAN_SEGMENT_CLOCK_FADE } from "../../../../../../packages/motions/src/internal/action-placement/human-segment-clock/FADE";
import type { IHumanPerformanceState } from "../../../../../../packages/motions/src/internal/performance-state/IHumanPerformanceState";
import { indexHumanPerformanceView } from "../../../support/motions/indexHumanPerformanceView";

/**
 * `readHumanPerformanceInstant` resolves a scheduled instant: a second as
 * given, a cue track's or a placed layer's named instant, or an anchored
 * action's start, event or end; `window` places a scheduled layer between two
 * instants, refusing an empty window, a channel an action holds there, and an
 * anchor an action already has.
 *
 * A `wave` anchored action enters at 1 s from its zero at 0.8 s, lasts 2 s,
 * peaks at half of it and ends at 2.6 s; a `drums` track beats at 1 and 2 s; a
 * `sway` layer already placed is in from 4 s, and a `later` layer waits.
 *
 * Scenarios:
 *
 * 1. A number is its own second.
 * 2. `drums` beat 1 offset by 0.5 is 2.5 s; beat 0 is 1 s; `sway`'s `full` is its
 *    instant.
 * 3. `wave` alone is its entry plus the offset; its `start` 1 s, `peak` 1.8 s and
 *    `end` 2.6 s, or the clipped end where its entry was cut.
 * 4. Refused: an unknown name, offering the anchors, tracks and placed layers; a
 *    waiting layer; a missing event; an index past a repeated event.
 * 5. `window` places a layer from 1 to 3 s with its fade, publishes an anchored
 *    layer's instants, runs a missing window over the whole film, caps the fade
 *    at half the window and builds a layer the window makes.
 * 6. `window` refuses an empty window, a layer writing the right arm while an
 *    action grips with the right hand there, and an anchor an action has; a
 *    grip outside the window is no conflict.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Scheduled instants come from literal seconds, tracks, placed layers or anchored actions. Window cases cover fade, generated layers, conflicts and omissions.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the layer instant and window owners on a staged performance with named cues, an already placed layer, and anchored actions. It observes returned seconds, placed layer records, the published cues on the declared layer, and the refused windows.
 * @evidence contracts/development/testing.md#independent-expectations The second drum beat at 2 s plus offset 0.5 gives 2.5. The wave has origin 0.8 s, so its half-share peak lies at 1.8 s. Ordinary and clipped ends are 2.6 and 2.2. The whole-film window caps the requested fade at half the film length.
 */
export async function test_motions_perform_layers(): Promise<void> {
  const { state } = await standingPerformanceState();
  const person: IAutoMovieMotionHumanSegment.IPerson = state.people[0]!;
  const template: IAutoMovieMotionHumanSegment = person.segments[0]!;
  const wave: IAutoMovieMotionHumanPerformanceState.IPlacedSubject = {
    ...template,
    subject: "actor",
    id: "wave",
    entry: 99,
    entryTime: 1,
    offset: 0.8,
    end: 2.6,
    motion: {
      ...template.motion,
      end: 2,
      events: [{ name: "peak", time: 1 }],
    },
  };
  const sway: IAutoMovieMotionHumanLayer = {
    name: "sway",
    channels: ["trunk"],
    prepare: () => ({ ...template.motion, tracks: [] }),
  };
  const swayed: IAutoMovieMotionHumanLayer.IInput = {
    type: "value",
    layer: sway,
    anchor: "sway",
    start: 4,
    end: 6,
    fade: 0.5,
  };
  const self: IHumanPerformanceState = indexHumanPerformanceView({
    ...state,
    anchors: [wave],
    cues: {
      drums: [
        { name: "beat", time: 1 },
        { name: "beat", time: 2 },
      ],
    },
    layered: sourceHumanLayers({
      actor: [swayed, { layer: sway, anchor: "later" }],
    }),
    clipped: [],
  });
  const layers = self.layered[0]!.layers;
  layers[0]!.cues = createHumanLayerInstants(4, 6, 0.5);
  layers[1]!.cues = [];
  function at(
    instant: Parameters<typeof readHumanPerformanceInstant>[1],
    within: IHumanPerformanceState = self,
  ): number {
    return readHumanPerformanceInstant(within, instant);
  }

  // 1. A number.
  TestValidator.equals("a second", at(1.25), 1.25);

  TestValidator.equals(
    "tagged film seconds keep the same clock",
    at({ type: "film", time: 1.25 }),
    1.25,
  );
  TestValidator.equals(
    "a tagged reference keeps the same occurrence and offset",
    at({
      type: "reference",
      of: "drums",
      event: "beat",
      index: 1,
      offset: 0.5,
    }),
    2.5,
  );

  // 2. Tracks.
  TestValidator.predicate(
    "track instants",
    near(at({ of: "drums", event: "beat", index: 1, offset: 0.5 }), 2.5) &&
      near(at({ of: "drums", event: "beat" }), 1) &&
      near(at({ of: "sway", event: "full" }), 4.5),
  );

  // 3. An anchored action.
  const cut: IHumanPerformanceState = indexHumanPerformanceView({
    ...self,
    anchors: [{ ...wave, entry: 0 }],
    clipped: [2.2],
  });
  TestValidator.predicate(
    "an anchored action's instants",
    near(at({ of: "wave", offset: 0.1 }), 1.1) &&
      near(at({ of: "wave", event: "start" }), 1) &&
      near(at({ of: "wave", event: "peak" }), 1.8) &&
      near(at({ of: "wave", event: "end" }), 2.6) &&
      near(at({ of: "wave", event: "end" }, cut), 2.2),
  );

  // 4. Refusals.
  TestValidator.predicate(
    "refused instants",
    refused(
      () => at({ of: "bell" }),
      (error: AutoMovieMotionHumanRefusal): boolean =>
        error.axis === "of" &&
        error.kind === "participant" &&
        error.feasible?.kind === "alternatives" &&
        error.feasible.values.join() === "wave,drums,sway",
    ) &&
      refused(
        () => at({ of: "later" }),
        (error: AutoMovieMotionHumanRefusal): boolean =>
          error.axis === "of" && error.reason.includes("not placed yet"),
      ) &&
      refused(
        () => at({ of: "wave", event: "bow" }),
        (error: AutoMovieMotionHumanRefusal): boolean =>
          error.axis === "event" &&
          error.feasible?.kind === "alternatives" &&
          error.feasible.values.join() === "start,peak,end",
      ) &&
      refused(
        () => at({ of: "drums", event: "beat", index: 5 }),
        (error: AutoMovieMotionHumanRefusal): boolean =>
          error.axis === "event" && error.value === "beat (index 5)",
      ),
  );

  // 5. Windows.
  const free: IAutoMovieMotionHumanSegment.IPerson = {
    ...person,
    segments: [],
  };
  const fresh: IHumanPerformanceState = indexHumanPerformanceView({
    ...self,
    layered: sourceHumanLayers({ actor: [{ layer: sway, anchor: "swayed" }] }),
  });
  const window = fresh.layered[0]!.layers[0]!;
  window.cues = [];
  const placed = prepareHumanLayerWindow(fresh, free, {
    type: "value",
    layer: sway,
    start: 1,
    end: 3,
    fade: 0.5,
    anchor: "swayed",
  });
  const whole = prepareHumanLayerWindow(fresh, free, {
    type: "factory",
    factory: (window: IAutoMovieMotionHumanLayer.IWindow) => ({
      ...sway,
      name: `sway ${window.start}-${window.end}`,
    }),
    fade: 100,
  });
  const fallback = prepareHumanLayerWindow(fresh, free, {
    layer: sway,
    start: 1,
    end: 1 + 4 * HUMAN_SEGMENT_CLOCK_FADE,
  });
  TestValidator.predicate(
    "placed windows",
    placed.start === 1 &&
      placed.end === 3 &&
      placed.fade === 0.5 &&
      placed.layer === sway &&
      whole.start === 0 &&
      whole.end === self.schedule.end &&
      near(whole.fade, self.schedule.end / 2) &&
      whole.layer.name === `sway 0-${self.schedule.end}` &&
      near(fallback.fade, HUMAN_SEGMENT_CLOCK_FADE),
  );

  TestValidator.equals("published cue times", window.cues, [
    { name: "onset", time: 1 },
    { name: "full", time: 1.5 },
    { name: "offset", time: 2.5 },
    { name: "end", time: 3 },
  ]);

  const savedFactory: IAutoMovieMotionHumanLayer.LayerFactory = () => sway;
  const sources = sourceHumanLayers({
    actor: [sway, { layer: sway, start: 1 }, { layer: savedFactory, end: 3 }],
  })[0]!.layers.map(({ source }) => source);
  TestValidator.predicate(
    "saved whole-film, window value and factory sources keep order and timing",
    sources?.length === 3 &&
      sources[0]?.type === "wholeFilm" &&
      sources[0].layer === sway &&
      sources[1]?.type === "value" &&
      sources[1].layer === sway &&
      sources[1].start === 1 &&
      sources[2]?.type === "factory" &&
      sources[2].factory === savedFactory &&
      sources[2].end === 3,
  );

  // 6. Window refusals.
  const gripping: IAutoMovieMotionHumanSegment.IPerson = {
    ...person,
    segments: [
      {
        ...template,
        entryTime: 0,
        offset: 0,
        end: 2,
        motion: {
          ...template.motion,
          end: 2,
          contacts: [
            {
              part: "rightHand",
              kind: "grip",
              start: 0.5,
              end: 0.75,
              support: { kind: "prop", subject: "cup" },
            },
          ],
        },
      },
    ],
  };
  const arm: IAutoMovieMotionHumanLayer = { ...sway, channels: ["rightArm"] };
  TestValidator.predicate(
    "refused windows",
    refused(
      () =>
        prepareHumanLayerWindow(fresh, free, {
          layer: sway,
          start: 2,
          end: 2,
        }),
      (error: AutoMovieMotionHumanRefusal): boolean =>
        error.axis === "layers" && error.kind === "parameter",
    ) &&
      refused(
        () =>
          prepareHumanLayerWindow(fresh, gripping, {
            layer: arm,
            start: 0,
            end: 1.2,
          }),
        (error: AutoMovieMotionHumanRefusal): boolean =>
          error.kind === "channel" && error.performer === "actor",
      ) &&
      refused(
        () =>
          prepareHumanLayerWindow(fresh, free, {
            layer: sway,
            start: 0,
            end: 1,
            anchor: "wave",
          }),
        (error: AutoMovieMotionHumanRefusal): boolean =>
          error.axis === "layers" && error.value === "wave",
      ) &&
      prepareHumanLayerWindow(fresh, gripping, {
        layer: arm,
        start: 1.5,
        end: 3,
      }).start === 1.5 &&
      prepareHumanLayerWindow(fresh, gripping, {
        layer: sway,
        start: 0,
        end: 3,
      }).end === 3,
  );
}

/**
 * How far a placed instant may stand from its closed form, seconds: a share of
 * a duration plus an offset, far above their rounding.
 */
const INSTANT: number = 1e-12;

/** Whether a second is the expected one. */
function near(actual: number, expected: number): boolean {
  return Math.abs(actual - expected) <= INSTANT;
}

/** Whether a task throws a refusal the check accepts. */
function refused(
  task: () => unknown,
  check: (error: AutoMovieMotionHumanRefusal) => boolean,
): boolean {
  try {
    task();
    return false;
  } catch (error) {
    return error instanceof AutoMovieMotionHumanRefusal && check(error);
  }
}
