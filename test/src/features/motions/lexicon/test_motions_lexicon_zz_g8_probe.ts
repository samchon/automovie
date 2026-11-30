import { AutoMovieArchetypeBox } from "@automovie/archetypes";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanGrip,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPhases,
} from "@automovie/motions";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/** Scratch probe; deleted after use. */
export async function test_motions_lexicon_zz_g8_probe(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const carton: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "carton",
    AutoMovieArchetypeBox.create({ width: 0.43, height: 0.33, depth: 0.36, sideHandles: true }),
    { at: { x: 0, y: 0.8, z: 0.45 }, yaw: 0 },
  );
  for (const [label, carried, back, both] of [
    ["plain", false, false, false],
    ["back", false, true, false],
    ["carrier", true, false, false],
    ["both", false, false, true],
  ] as const) {
    const placed: IAutoMovieMotionHumanActionContext = motionActionContext(body, {}, { props: [carton] });
    const context: IAutoMovieMotionHumanActionContext = carried
      ? { ...placed, carrier: { name: "walk", posture: (): IAutoMovieMotionHumanPosture => placed.entry.posture } }
      : placed;
    try {
      const phases = AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          { name: "reach", length: 0.5, fixed: true },
          { name: "held", length: 2, still: true },
          { name: "letGo", length: 0.5, fixed: true },
        ],
      });
      const sides = both ? (["left", "right"] as const) : (["left"] as const);
      AutoMovieMotionHumanAuthoring.act(context, {
        phases,
        base: AutoMovieMotionHumanBase.entered(context, { phases }),
        parts: sides.map((side) =>
          AutoMovieMotionHumanGrip.on(context, {
            phases,
            target: { type: "site", entity: "carton", site: side },
            side,
            at: "held",
            release: "letGo",
            ...(back ? { back: "end" as const } : {}),
          }),
        ),
      }).posture(1);
      console.log(label, "ok");
    } catch (e) {
      console.log(label, "FAIL", (e as Error).message);
    }
  }
}
