import type {
  IAutoMovieMotionHumanProp,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { testAffordance } from "../../../../tooling/test-runner/src/support/motions/testAffordance";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const ROLL: IAutoMovieQuaternion = {
  x: 0,
  y: 0,
  z: Math.SQRT1_2,
  w: Math.SQRT1_2,
};

/**
 * Read placed props on their own trajectories and on a moving socket.
 *
 * Scenarios:
 *
 * 1. The cup stays at its declared placement. The rack travels along +X.
 * 2. A mounted cup follows the rack's peg with its offset rotated by the peg.
 * 3. A cycle of initial mounts refuses during construction.
 */
export function test_motions_perform_hold(): void {
  const cup: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "cup",
    { affordances: [testAffordance("rim", "socket", { x: 0, y: 0.1, z: 0 })] },
    { type: "floor", at: { x: 0, y: 0, z: 2 }, yaw: 0 },
  );
  const rack: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "rack",
    { affordances: [testAffordance("peg", "hook", { x: 0, y: 1, z: 0 }, ROLL)] },
    { type: "floor", at: { x: 3, y: 0, z: 0 }, yaw: 0 },
    (t: number) => ({
      type: "floor",
      at: { x: 3 + t, y: 0, z: 0 },
      yaw: 0,
    }),
  );
  const mounted: IAutoMovieMotionHumanProp = {
    ...cup,
    mounted: {
      prop: "rack",
      point: "peg",
      offset: { position: { x: 0, y: 0.05, z: 0 }, rotation: IDENTITY },
    },
  };
  const free: AutoMovieMotionHumanPerformance = prepareProps(cup, rack);
  const readCup = free.prop("cup");
  const readRack = free.prop("rack");
  const readMounted = prepareProps(mounted, rack).prop("cup");
  const t: number = 2;
  TestValidator.predicate(
    "the cup rests in its source frame",
    vclose(readCup(t).position, { x: 0, y: 0, z: 2 }, 1e-9),
  );
  TestValidator.predicate(
    "the rack follows its own track",
    vclose(readRack(t).position, { x: 5, y: 0, z: 0 }, 1e-9),
  );
  const onPeg: IAutoMovieRigidTransform = readMounted(t);
  TestValidator.predicate(
    "a quarter turn about +Z sends the seat offset along -X",
    vclose(onPeg.position, { x: 4.95, y: 1, z: 0 }, 1e-9) &&
      qclose(onPeg.rotation, ROLL, 1e-9),
  );
  TestValidator.predicate(
    "the socket is sampled on the film clock",
    vclose(readMounted(0).position, { x: 2.95, y: 1, z: 0 }, 1e-9),
  );

  const fixedRack: IAutoMovieMotionHumanProp = {
    subject: "rack",
    frame: rack.frame,
    points: rack.points,
    affordances: rack.affordances,
    mounted: {
      prop: "cup",
      point: "rim",
      offset: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
    },
  };
  const cycle: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () => prepareProps(mounted, fixedRack),
  );
  TestValidator.equals(
    "initial mount cycle axis",
    cycle?.axis,
    "props.cup.mounted",
  );
  TestValidator.equals("initial mount cycle path", cycle?.value, [
    "cup",
    "rack",
    "cup",
  ]);
}

/** Prepare a prop display without performers or actions. */
function prepareProps(
  ...props: IAutoMovieMotionHumanProp[]
): AutoMovieMotionHumanPerformance {
  return new AutoMovieMotionHumanPerformance({
    seed: "hold",
    performers: [],
    props,
    composition: { type: "sequence", parts: [] },
  });
}
