import { AutoMovieArchetypeCyclingHelmet } from "@automovie/archetypes";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanGrip,
  AutoMovieMotionHumanObject,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * The stock cycling helmet's crown accepts a power grasp from above, palm down,
 * by either hand.
 */
export async function test_motions_authoring_cycling_helmet_grip(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const prop: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "helmet",
    AutoMovieArchetypeCyclingHelmet.create({ id: "helmet" }),
    { at: { x: 0, y: 0, z: 0 }, yaw: 0 },
  );
  const context = motionActionContext(body, {}, { props: [prop] });
  for (const side of ["left", "right"] as const) {
    const hold: IAutoMovieMotionHumanGrip.IHeld = AutoMovieMotionHumanGrip.at(
      context,
      {
        target: { type: "site", entity: "helmet", site: "hold" },
        side,
        seconds: 0,
      },
    );
    TestValidator.predicate(
      `the ${side} power grasp closes all five digits on the crown`,
      (["Thumb", "Index", "Middle", "Ring", "Little"] as const).every(
        (digit): boolean => {
          const gap: number | undefined = hold.closure.gaps[digit];
          return gap !== undefined && gap >= 0 && nclose(gap, 0, 1e-6);
        },
      ),
    );
  }
}
