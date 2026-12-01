import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCover,
  IAutoMovieMotionHumanCoverSidle,
  IAutoMovieMotionHumanCoverWindow,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { HumanCover } from "../../../../../packages/motions/src/lexicon/internal/HumanCover";

/**
 * A fixed wall's own axes determine the sidle and window lanes.
 *
 * Scenarios:
 *
 * 1. A sidle along +X ends at the requested metre mark without rotating the torso
 *    to face along the route. It reports the default wall gap.
 * 2. A window passage takes the path's heading and closes both floor plants.
 * 3. A stop beyond the wall and a sill lower than the deepest crouch refuse on
 *    `along` and `window`, respectively.
 */
export async function test_motions_cover_travel(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const face: IAutoMovieAffordance = {
    id: "face",
    kind: "surface",
    extent: null,
    width: 4,
    frame: {
      translation: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
  };
  function wall(sill: number): IAutoMovieMotionHumanProp {
    return {
      subject: "wall",
      fixed: true,
      frame: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      points: {},
      affordances: [
        face,
        { ...face, id: "aperture" },
        {
          ...face,
          id: "sill",
          frame: { ...face.frame, translation: { x: 0, y: sill, z: 0 } },
        },
      ],
    };
  }
  function run(
    params: IAutoMovieMotionHumanCover.IParams,
    sill: number = body.measure.headHeight - 0.1,
  ): IAutoMovieMotionHumanActionPlan {
    const sidle: boolean = params.kind === "sidle";
    const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCover.IParams> =
      motionActionContext(body, params, {
        at: {
          x: -1,
          y: 0,
          z: sidle
            ? 0.05 + body.measure.chestDepth / 2
            : body.measure.chestDepth + body.measure.footLength,
        },
        yaw: sidle ? 0 : 90,
        props: [wall(sill)],
      });
    return HumanCover.moveInCover.plan(context);
  }
  const sidle: IAutoMovieMotionHumanCoverSidle = {
    kind: "sidle",
    face: "face",
    wall: "wall",
    along: 1,
  };
  const passage: IAutoMovieMotionHumanCoverWindow = {
    kind: "window",
    window: "wall",
    along: 1,
  };
  const sideways: IAutoMovieMotionHumanActionPlan = run(sidle);
  const window: IAutoMovieMotionHumanActionPlan = run(passage);
  const sideEnd = sideways.posture(sideways.duration);
  const windowEnd = window.posture(window.duration);
  TestValidator.predicate(
    "the sidle ends on its wall lane with the back toward the wall",
    nclose(sideEnd.root.x, 1, 0.01) &&
      nclose(
        (sideEnd.limbs.leftLeg!.point.z + sideEnd.limbs.rightLeg!.point.z) / 2,
        0.05 + body.measure.chestDepth / 2,
        0.01,
      ) &&
      Math.cos((sideEnd.yaw * Math.PI) / 180) > 0.999 &&
      sideways.defaults?.some(({ key }): boolean => key === "cover.offset") ===
        true,
  );
  TestValidator.predicate(
    "the window passage faces its direction of travel and ends on both feet",
    nclose(
      (windowEnd.limbs.leftLeg!.point.x + windowEnd.limbs.rightLeg!.point.x) /
        2,
      1,
      0.01,
    ) &&
      Math.sin((windowEnd.yaw * Math.PI) / 180) > 0.999 &&
      window.contacts.some(
        ({ part, to }): boolean => part === "leftFoot" && to === 1,
      ) &&
      window.contacts.some(
        ({ part, to }): boolean => part === "rightFoot" && to === 1,
      ),
  );
  function refuses(
    params: IAutoMovieMotionHumanCover.IParams,
    axis: string,
    sill?: number,
  ): boolean {
    try {
      run(params, sill);
    } catch (error: unknown) {
      if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
      return error.axis === axis;
    }
    return false;
  }
  TestValidator.predicate(
    "out-of-face and low-sill requests name their respective parameters",
    refuses({ ...sidle, along: 3 }, "along") && refuses(passage, "window", 0.4),
  );
}
