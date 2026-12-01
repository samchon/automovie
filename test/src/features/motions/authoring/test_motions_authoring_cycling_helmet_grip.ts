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
 * The stock cycling helmet's side walls, its `hold` and its `brace`, each
 * accept a power grasp, palm on the wall and fingers up over the dome, by
 * either hand, all five digits closing on the shell: a pick up takes whichever
 * wall is near and the put-on gives the other hand the opposite one.
 */
export async function test_motions_authoring_cycling_helmet_grip(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const prop: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "helmet",
    AutoMovieArchetypeCyclingHelmet.create({ id: "helmet" }),
    { at: { x: 0, y: 0, z: 0 }, yaw: 0 },
  );
  const context = motionActionContext(body, {}, { props: [prop] });
  for (const site of ["hold", "brace"] as const)
    for (const side of ["left", "right"] as const) {
      const held: IAutoMovieMotionHumanGrip.IHeld = AutoMovieMotionHumanGrip.at(
        context,
        {
          target: { type: "site", entity: "helmet", site },
          side,
          seconds: 0,
        },
      );
      TestValidator.predicate(
        `the ${side} power grasp closes all five digits on the ${site} wall`,
        (["Thumb", "Index", "Middle", "Ring", "Little"] as const).every(
          (digit): boolean => {
            const gap: number | undefined = held.closure.gaps[digit];
            return gap !== undefined && gap >= 0 && nclose(gap, 0, 1e-6);
          },
        ),
      );
    }
}
