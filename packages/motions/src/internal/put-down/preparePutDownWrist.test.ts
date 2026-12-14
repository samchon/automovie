import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieCoreBoneIndex, AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPutDown,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { preparePutDownWrist } from "./preparePutDownWrist";

/**
 * A spoon lying on its side has a vertical local forward axis.
 *
 * Scenarios:
 *
 * 1. A zero heading keeps its authored handle direction and the offset
 *    from the hand places its origin exactly at the requested mark.
 */
test("keeps the handle heading when the prop's forward axis is vertical", async () => {
  const body = await humanFixtureBody("m-average");
  const entry = motionActionContext(body, {}).entry.posture;
  const hand = motionActionContext.prepareDisplay(body)(entry).bones[AutoMovieCoreBoneIndex.rightHand]!;
  const rotation = { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 };
  const to = { x: -0.31, y: 0.9, z: 0.345 };
  const params: IAutoMovieMotionHumanPutDown.IParams = { prop: "spoon", to, yaw: 0 };
  const context = motionActionContext(body, params, {
    props: [{
      subject: "spoon",
      frame: {
        position: AutoMovieCoreVector3.add(hand.worldPosition, { x: 0, y: 0, z: 0.075 }),
        rotation,
      },
      points: {},
    }],
    holds: { right: "spoon" },
  });
  const { chosen, offset } = requireMotionValue(preparePutDownWrist(context, "right", body, entry)).first;
  const laid = AutoMovieCoreQuaternion.multiply(chosen.rotation, offset.rotation);
  const handle = AutoMovieCoreQuaternion.rotateVector(laid, { x: 0, y: 1, z: 0 });
  assert.ok(handle.z > 1 - 1e-12);
  const origin = AutoMovieCoreVector3.add(
    chosen.point,
    AutoMovieCoreQuaternion.rotateVector(chosen.rotation, offset.position),
  );
  assert.ok(AutoMovieCoreVector3.distance(origin, to) < 1e-12);
});

/**
 * A free placement refitted on a leaning posture chooses its heading by the
 * shoulder that posture leans to, not by the shoulder it entered with.
 *
 * Scenarios:
 *
 * 1. A tray held at arm's length from its handle is set down with no authored
 *    heading. Its wrist candidates lie on a circle about the destination,
 *    which the entry shoulder reaches only on its own side and the leaning
 *    shoulder only on the opposite side. Refitted on the leaning posture, the
 *    chosen wrist lies within the straight arm of the leaning shoulder.
 */
test("refits a free placement's heading from the leaning shoulder", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const display = motionActionContext.prepareDisplay(body);
  const point = (bones: IAutoMovieResolvedBones, bone: "rightUpperArm" | "rightHand"): IAutoMovieVector3 => {
    const { x, y, z } = bones[AutoMovieCoreBoneIndex[bone]]!.worldPosition;
    return { x, y, z };
  };
  const entry: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry.posture;
  const entered: IAutoMovieResolvedBones = display(entry).bones;
  const hand: IAutoMovieVector3 = point(entered, "rightHand");
  const upright: IAutoMovieVector3 = point(entered, "rightUpperArm");
  // The trunk leans in: the root forward and down, the spine flexed.
  const [flexion, abduction, twist] = entry.joints.spine ?? [0, 0, 0];
  const leaning: IAutoMovieMotionHumanPosture = {
    ...entry,
    root: { x: entry.root.x, y: entry.root.y - 0.1, z: entry.root.z + 0.35 },
    joints: { ...entry.joints, spine: [flexion + 25, abduction, twist] },
  };
  const leaned: IAutoMovieVector3 = point(display(leaning).bones, "rightUpperArm");
  const limit: number = body.measure.upperArm + body.measure.forearm;

  // The tray's origin lies a horizontal radius from the hand, toward the
  // leaning shoulder, so each heading turns the wrist about the destination
  // on that radius: the unturned wrist under the entry shoulder, the
  // half-turned one under the leaning shoulder.
  const across: IAutoMovieVector3 = { x: leaned.x - upright.x, y: 0, z: leaned.z - upright.z };
  const separation: number = Math.hypot(across.x, across.z);
  const radius: number = separation / 2;
  const toward: IAutoMovieVector3 = { x: across.x / separation, y: 0, z: across.z / separation };
  const height: number = upright.y - (limit - 0.02);
  const to: IAutoMovieVector3 = { x: (upright.x + leaned.x) / 2, y: height, z: (upright.z + leaned.z) / 2 };
  const drops: readonly [number, number] = [upright.y - height, leaned.y - height];
  assert.ok(Math.max(...drops) <= limit, `each shoulder reaches the wrist beneath it, ${drops} m down within ${limit} m`);
  // A wrist both shoulders reach would lie 2r sin(t/2) and 2r cos(t/2) from
  // them across: the squares sum past twice the reach's, so there is none.
  assert.ok(
    4 * radius ** 2 + drops[0] ** 2 + drops[1] ** 2 > 2 * limit ** 2 + 1e-3,
    `the shoulders ${separation} m apart share no heading's wrist`,
  );

  const params: IAutoMovieMotionHumanPutDown.IParams = { prop: "tray", to };
  const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPutDown.IParams> = motionActionContext(body, params, {
    props: [{
      subject: "tray",
      frame: {
        position: { x: hand.x + radius * toward.x, y: hand.y, z: hand.z + radius * toward.z },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      points: {},
    }],
    holds: { right: "tray" },
  });
  const prepared = requireMotionValue(preparePutDownWrist(context, "right", body, entry));
  const reach = (wrist: IAutoMovieVector3, shoulder: IAutoMovieVector3): number =>
    Math.hypot(wrist.x - shoulder.x, wrist.y - shoulder.y, wrist.z - shoulder.z);
  const first: IAutoMovieVector3 = prepared.first.chosen.point;
  assert.ok(reach(first, upright) <= limit + 1e-6, `the entry wrist lies ${reach(first, upright)} m from the entry shoulder`);
  const refitted: IAutoMovieVector3 = requireMotionValue(prepared.refit(leaning)).chosen.point;
  assert.ok(
    reach(refitted, leaned) <= limit + 1e-6,
    `the refitted wrist lies ${reach(refitted, leaned)} m from the leaning shoulder, past its ${limit} m reach`,
  );
});
