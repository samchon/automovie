import type {
  IAutoMovieAffordance,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionHumanAquaticCrew,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionPose,
  IAutoMovieMotionSlot,
  IAutoMovieQuaternion,
  IAutoMovieSite,
  IAutoMovieTransform,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAquatic,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Publish one placed double-scull stroke as a shared cue track.
 *
 * Scenarios:
 *
 * 1. A stroke on hull seconds 4, 4.98 and 6 is placed at film seconds
 *    13, 14.47 and 16. Both stations share the three cues.
 * 2. Bow and stroke keep different seat, grip and stretcher identities.
 *    The contacts can be read between and outside the cues.
 * 3. The adjacent incomplete stroke refuses on the selected stroke.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios specify the shared film clock, each station's identity and an incomplete stroke.
 * @evidence contracts/development/testing.md#behavioral-verification The public template consumes a scheduled hull and exposes its cue track and station contact reader.
 * @evidence contracts/development/testing.md#independent-expectations Explicit native cues, affine film placement, and authored distinct site ids determine the expected plan.
 */
export async function test_motions_sport_double_scull_template_plan(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const props: IAutoMovieMotionHumanAquaticCrew.IProps<"hull"> = fixture(body);
  const plan: AutoMovieMotionHumanAquatic.IDoubleScull =
    AutoMovieMotionHumanAquatic.doubleScull(props);
  TestValidator.equals(
    "film cue names",
    plan.cues.map(({ name }): string => name),
    ["catch", "extraction", "nextCatch"],
  );
  for (const [index, expected] of [13, 14.47, 16].entries())
    TestValidator.predicate(
      `cue ${index} uses the placed hull clock`,
      nclose(plan.cues[index]!.time, expected, 1e-9),
    );
  TestValidator.equals(
    "prepared hull and each station's identities",
    [
      plan.stroke.hull,
      plan.stroke.crew.bow.seat,
      plan.stroke.crew.bow.leftGrip,
      plan.stroke.crew.stroke.rightFoot,
      plan.stroke.crew.stroke.performer,
    ],
    ["shell", "bowSeat", "bowLeftHandle", "strokeRightFoot", "Ben"],
  );
  const atDrive: ReturnType<typeof plan.stroke.at> = plan.stroke.at(13.75);
  const atCatch: ReturnType<typeof plan.stroke.at> = plan.stroke.at(13);
  TestValidator.predicate(
    "both station readers use the same placed clock and hold at the catch",
    nclose(atDrive.bow.seatPoint.z - atCatch.bow.seatPoint.z, 0.5, 1e-9) &&
      nclose(atDrive.stroke.seatPoint.z - atCatch.stroke.seatPoint.z, 0.5, 1e-9) &&
      nclose(plan.stroke.at(12).bow.seatPoint.z, atCatch.bow.seatPoint.z, 1e-9) &&
      nclose(plan.stroke.at(13.75).bow.seatPoint.z, atDrive.bow.seatPoint.z, 1e-9),
  );
  const incomplete: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () => AutoMovieMotionHumanAquatic.doubleScull({ ...props, stroke: 2 }),
  );
  TestValidator.equals(
    "incomplete stroke refusal",
    [incomplete?.kind, incomplete?.axis, incomplete?.value],
    ["parameter", "stroke", 2],
  );
}

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** Named hull sites and an independently timed, constant-speed stroke. */
function fixture(
  body: IAutoMovieMotionHumanBody,
): IAutoMovieMotionHumanAquaticCrew.IProps<"hull"> {
  const sites: IAutoMovieSite<"hull">[] = [];
  const slots: IAutoMovieMotionSlot.ISlot[] = [];
  function site(
    id: string,
    kind: IAutoMovieAffordance["kind"],
    frame: IAutoMovieTransform,
    depth?: number,
  ): string {
    sites.push({
      id,
      link: "hull",
      affordance: { id, kind, frame, extent: null, depth },
    });
    if (kind === "seat" || kind === "handle")
      slots.push({
        site: id,
        roles: [kind === "seat" ? "seat" : "grip"],
        capacity: 1,
        load: Infinity,
      });
    return id;
  }
  function station(
    role: string,
    centre: number,
    performer: string,
  ): IAutoMovieMotionHumanAquaticCrew.IStation {
    return {
      body,
      performer,
      seat: site(
        `${role}Seat`,
        "seat",
        frame(0, 0.15, centre - 0.1, { x: 0, y: 1, z: 0, w: 0 }),
        0.2,
      ),
      leftFoot: site(
        `${role}LeftFoot`,
        "surface",
        frame(-0.1, -0.07, centre - 0.52),
      ),
      rightFoot: site(
        `${role}RightFoot`,
        "surface",
        frame(0.1, -0.07, centre - 0.52),
      ),
      leftGrip: site(
        `${role}LeftHandle`,
        "handle",
        frame(-0.16, 0.52, centre - 0.12),
      ),
      rightGrip: site(
        `${role}RightHandle`,
        "handle",
        frame(0.16, 0.52, centre - 0.12),
      ),
      leftBlade: site(`${role}LeftBlade`, "surface", frame(-0.8, -0.03, centre)),
      rightBlade: site(
        `${role}RightBlade`,
        "surface",
        frame(0.8, -0.03, centre),
      ),
    };
  }
  const crew: IAutoMovieMotionHumanAquaticCrew.IProps<"hull">["crew"] = {
    bow: station("bow", 1, "Anna"),
    stroke: station("stroke", -1, "Ben"),
  };
  const hull: IAutoMovieMotionEntityPlan<"hull"> = {
    entity: {
      id: "shell",
      profile: null,
      rig: {
        id: "shell",
        bones: [
          {
            bone: "hull",
            parent: null,
            joint: { type: "fixed" },
            rest: frame(0, 0, 0),
          },
        ],
      },
      bodies: [],
      sites,
      slots,
      effectors: [],
    },
    start: 2,
    end: 6,
    cycles: [],
    instants: [
      { name: "catch1", time: 4 },
      { name: "extract1", time: 4.98 },
      { name: "catch2", time: 6 },
    ],
    pose: (time: number): IAutoMovieMotionPose<"hull"> => ({
      root: { position: { x: 0, y: 0, z: time }, rotation: IDENTITY },
      links: {},
      travels: {},
    }),
    rate: (): null => null,
  };
  return {
    hull,
    crew,
    stroke: 1,
    waterline: 0,
    placement: { offset: 7, scale: 1.5 },
  };
}

function frame(
  x: number,
  y: number,
  z: number,
  rotation: IAutoMovieQuaternion = IDENTITY,
): IAutoMovieTransform {
  return { translation: { x, y, z }, rotation, scale: { x: 1, y: 1, z: 1 } };
}
