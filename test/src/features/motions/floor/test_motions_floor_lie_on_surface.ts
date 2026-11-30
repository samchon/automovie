import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanLieOnSurface,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanProp,
  IAutoMovieQuaternion,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanFloor,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * Lying on a raised support uses its declared edge seat and dimensioned face.
 *
 * Scenarios:
 *
 * 1. A seated body lies on a 2.5 by 1.6 m bed and the seat contact ends at the
 *    first named arrival, one second into a three-second act.
 * 2. A face shorter than the stature or narrower than the shoulders is refused on
 *    the corresponding dimension.
 * 3. A missing seat and a seat passed as a surface report separate axes.
 * 4. Back-to-side arrival order and a standing entry each report a refusal.
 * 5. The surface law publishes the side and back arrivals and releases the seat on
 *    the side arrival for two different seeds.
 */
export async function test_motions_floor_lie_on_surface(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const rotation: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  const surface: IAutoMovieAffordance = {
    id: "surface",
    kind: "surface",
    frame: {
      translation: { x: 0, y: 0.5, z: 0 },
      rotation,
      scale: { x: 1, y: 1, z: 1 },
    },
    extent: null,
    depth: 2.5,
    width: 1.6,
  };
  const edge: IAutoMovieAffordance = {
    ...surface,
    id: "leftSide",
    kind: "seat",
    frame: {
      ...surface.frame,
      translation: { x: 0.8, y: 0.5, z: 0 },
      rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
    },
  };
  const support: IAutoMovieMotionHumanEntryState.ISupport = {
    part: "seat",
    kind: "seat",
    support: { kind: "prop", subject: "bed", point: "leftSide" },
  };
  const entry: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "onSide" | "onBack" | "end"
  > = AutoMovieMotionHumanPhases.sequence(entry, {
    phases: [
      { name: "lowering", length: 1, fixed: true },
      { name: "rolling", length: 1, fixed: true },
      { name: "holding", length: 1, still: true },
    ],
    names: { rolling: "onSide", holding: "onBack" },
  });
  function placed<P extends object>(
    params: P,
    dims: Pick<IAutoMovieAffordance, "depth" | "width">,
    seated: boolean = true,
    seed?: string,
  ): IAutoMovieMotionHumanActionContext<P> {
    const bed: IAutoMovieMotionHumanProp = {
      subject: "bed",
      frame: { position: { x: 0, y: 0, z: 0 }, rotation },
      points: {},
      affordances: [{ ...surface, ...dims }, edge],
    };
    return motionActionContext(body, params, {
      props: [bed],
      ...(seed === undefined ? {} : { seed }),
      ...(seated
        ? {
            base: { kind: "seated" as const },
            supports: [support],
            posture: {
              ...entry.entry.posture,
              root: { x: 0.8, y: 0.5 - body.rest.get("hips")!.y, z: 0 },
              yaw: 90,
              joints: {
                ...entry.entry.posture.joints,
                leftUpperLeg: [90, 0, 0],
                rightUpperLeg: [90, 0, 0],
                leftLowerLeg: [90, 0, 0],
                rightLowerLeg: [90, 0, 0],
              },
            },
          }
        : {}),
    });
  }
  function plan(
    dims: Pick<IAutoMovieAffordance, "depth" | "width"> = {},
    props: Partial<
      IAutoMovieMotionHumanBase.ILieOn<"start" | "onSide" | "onBack">
    > = {},
    seated: boolean = true,
  ): IAutoMovieMotionHumanActionPlan {
    return AutoMovieMotionHumanBase.lieOn(placed({}, dims, seated), {
      phases,
      prop: "bed",
      edge: "leftSide",
      from: "start",
      at: ["onSide", "onBack"],
      ...props,
    });
  }

  const lying: IAutoMovieMotionHumanActionPlan = plan();
  TestValidator.predicate(
    "the lower stage leaves the edge seat at the first named arrival",
    lying.base?.kind === "lying" &&
      nclose(lying.duration, 3) &&
      lying.contacts.some(
        (window) =>
          window.part === "seat" &&
          window.support.kind === "prop" &&
          window.support.point === "leftSide" &&
          nclose(window.from, 0) &&
          nclose(window.to, 1 / 3),
      ),
  );
  for (const [kind, axis, run] of [
    ["reach", "length", () => plan({ depth: body.measure.stature })],
    ["reach", "width", () => plan({ width: 0.1 })],
    ["affordance", "edge", () => plan({}, { edge: "rightSide" })],
    ["affordance", "surface", () => plan({}, { surface: "leftSide" })],
    ["parameter", "at", () => plan({}, { at: ["onBack", "onSide"] })],
    ["parameter", "at", () => plan({}, { at: ["onSide"] })],
    ["base", "edge", () => plan({}, {}, false)],
  ] as const) {
    const failure: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      run,
    );
    TestValidator.predicate(
      `${kind} on ${axis}`,
      failure?.kind === kind && failure.axis === axis,
    );
  }

  const down: IAutoMovieMotionHumanLieOnSurface = {
    prop: "bed",
    edge: "leftSide",
    hold: 0.5,
  };
  const takes: IAutoMovieMotionHumanActionPlan[] = ["a", "b", "a"].map(
    (seed: string): IAutoMovieMotionHumanActionPlan =>
      AutoMovieMotionHumanFloor.lieOnSurface.plan(placed(down, {}, true, seed)),
  );
  TestValidator.predicate(
    "each take keeps the named arrivals and hands off the edge seat on its side arrival",
    takes.every((take: IAutoMovieMotionHumanActionPlan): boolean => {
      const side: number | undefined = take.events.find(
        (event) => event.name === "lateral",
      )?.share;
      const back: number | undefined = take.events.find(
        (event) => event.name === "supine",
      )?.share;
      const settled: number | undefined = take.events.find(
        (event) => event.name === "settled",
      )?.share;
      return (
        side !== undefined &&
        back !== undefined &&
        settled !== undefined &&
        side > 0 &&
        side < back &&
        nclose(back, settled) &&
        nclose((1 - settled) * take.duration, 0.5) &&
        take.contacts.some(
          (window) => window.kind === "seat" && nclose(window.to, side),
        )
      );
    }),
  );
  TestValidator.predicate(
    "the moving stages vary by seed and replay",
    !nclose(takes[0]!.duration, takes[1]!.duration) &&
      nclose(takes[0]!.duration, takes[2]!.duration),
  );
}
