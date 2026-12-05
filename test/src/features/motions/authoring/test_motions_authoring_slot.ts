import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanPhases } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanSlot } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanSlot";
import {
  prepareStandPosture,
} from "../../../../../packages/motions/src/internal/locomotion/prepareStandPosture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { qclose } from "../../internal/qclose";
import { vclose } from "../../internal/vclose";
import { point as seatedPoint } from "../../../../../packages/motions/src/internal/seated-placement/seated/point";
import { prepareRoot as seatedPrepareRoot } from "../../../../../packages/motions/src/internal/seated-placement/seated/prepareRoot";

/**
 * `AutoMovieMotionHumanSlot` states a person's occupancy of a site and places
 * the body to use one.
 *
 * Scenarios:
 *
 * 1. `claim` carries one claim at the phases' instants, the performer as holder,
 *    its hand's effector when a side is given, and no end for `after`.
 * 2. `frame` for `seat` puts the seat socket where `seated.point` places it on the
 *    seat's frame, facing the seat's +Z: a seat turned 90° about +Y faces the
 *    body along +X.
 * 3. `frame` for `stand` stands the root back from the site along its +Y by the
 *    forearm and hand, at hip height over the entry's floor, facing the site;
 *    `kneel` lowers it by the shank.
 */
export async function test_motions_authoring_slot(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const rest: IAutoMovieMotionHumanPosture = prepareStandPosture(body)(
    { x: 0, y: 0, z: 0 },
    0,
  );
  const base: IAutoMovieMotionHumanActionContext<object> = motionActionContext(
    body,
    {},
    { subject: "a", posture: rest },
  );

  // 1. Claims.
  const phases = AutoMovieMotionHumanPhases.sequence(base, {
    phases: [
      { name: "opening", length: 1.5, fixed: true },
      { name: "contact", length: 1.5, fixed: true },
      { name: "release", length: 1, fixed: true },
    ],
  });
  const held: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanSlot.claim(base, {
      phases,
      entity: "ladder",
      site: "foot",
      role: "stand",
      side: "left",
      start: "contact",
      end: "release",
    });
  const open: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanSlot.claim(base, {
      phases,
      entity: "ladder",
      site: "foot",
      role: "stand",
      start: "contact",
      end: "after",
    });
  TestValidator.predicate(
    "claims carry their window and holder",
    held.claims.length === 1 &&
      held.claims[0]!.start === 1.5 &&
      held.claims[0]!.end === 3 &&
      held.claims[0]!.holder.entity === "a" &&
      held.claims[0]!.holder.effector === "leftHand" &&
      open.claims[0]!.end === Infinity &&
      open.claims[0]!.holder.effector === undefined,
  );

  // 2. Seat.
  const seatFrame: IAutoMovieRigidTransform = {
    position: { x: 2, y: 0.45, z: 1 },
    rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
      90,
    ),
  };
  const seatedRoot: IAutoMovieRigidTransform = AutoMovieMotionHumanSlot.frame(
    withSite(base, seatFrame),
    { entity: "chair", site: "seat", posture: "seat" },
  );
  const socket: IAutoMovieVector3 = seatedPoint(body, {
    at: seatFrame.position,
    yaw: 90,
    pitch: 0,
    roll: 0,
  });
  TestValidator.predicate(
    "seat root puts the socket on the seat, facing +X",
    vclose(
      seatedRoot.position,
      seatedPrepareRoot(body)(socket, { yaw: 90, pitch: 0, roll: 0 }),
      1e-9,
    ) && qclose(seatedRoot.rotation, seatFrame.rotation, 1e-9),
  );

  // 3. Stand and kneel.
  const handle: IAutoMovieRigidTransform = {
    position: { x: 0, y: 1, z: 3 },
    // +Y of the handle points along world -Z, toward where the hand comes from.
    rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(
      -90,
    ),
  };
  const standing: IAutoMovieRigidTransform = AutoMovieMotionHumanSlot.frame(
    withSite(base, handle),
    { entity: "door", site: "handle", posture: "stand" },
  );
  const reach: number = body.measure.forearm + body.measure.hand;
  const floor: number =
    Math.min(base.entry.feet.left.ankle.y, base.entry.feet.right.ankle.y) -
    body.measure.ankleHeight;
  TestValidator.predicate(
    "standing root back from the handle, facing it",
    vclose(
      standing.position,
      { x: 0, y: floor + body.measure.hipHeight, z: 3 - reach },
      1e-9,
    ) && qclose(standing.rotation, { x: 0, y: 0, z: 0, w: 1 }, 1e-9),
  );
  const kneeling: IAutoMovieRigidTransform = AutoMovieMotionHumanSlot.frame(
    withSite(base, handle),
    { entity: "door", site: "handle", posture: "kneel" },
  );
  TestValidator.predicate(
    "kneeling root lower by the shank",
    nclose(
      kneeling.position.y,
      standing.position.y - body.measure.shank,
      1e-12,
    ),
  );
}

/*
 * The context with one prop whose every site reads at the given frame.
 */
function withSite(
  context: IAutoMovieMotionHumanActionContext<object>,
  frame: IAutoMovieRigidTransform,
): IAutoMovieMotionHumanActionContext<object> {
  const reader: IAutoMovieMotionHumanPropReader = {
    prop: { subject: "thing", frame, points: {} },
    frame: (): IAutoMovieRigidTransform => frame,
    prepareSite: () => (): IAutoMovieRigidTransform => frame,
  };
  return {
    ...context,
    performer: (): never => {
      throw new Error("no performer");
    },
    prop: (): IAutoMovieMotionHumanPropReader => reader,
  };
}
