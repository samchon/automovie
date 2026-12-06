import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  readHumanPerformancePerson,
} from "../human-performance-reading/readHumanPerformancePerson";
import type { HumanSoftBoundaryBoneReader } from "./HumanSoftBoundaryBoneReader";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";

/** Bind each gripping hand's socket and prepared bone read once for all replays. */
export function prepareHumanSoftGripSockets(
  state: IHumanPerformanceState,
  bones: HumanSoftBoundaryBoneReader,
  windows: readonly IAutoMovieMotionHumanPerformanceState.IGrip[],
): (person: string, side: AutoMovieHumanSide) => (k: number) => IAutoMovieVector3 {
  const hands = new Map<string, Map<AutoMovieHumanSide, (k: number) => IAutoMovieVector3>>();
  for (const { subject, side } of windows) {
    let own = hands.get(subject);
    if (own === undefined) hands.set(subject, (own = new Map()));
    if (!own.has(side)) own.set(side, prepareHumanSoftGripSocket(state, bones, subject, side));
  }
  return (person, side) => hands.get(person)!.get(side)!;
}

/**
 * A hand's grip socket in the world at a step.
 */
function prepareHumanSoftGripSocket(
  state: IHumanPerformanceState,
  bones: HumanSoftBoundaryBoneReader,
  person: string,
  side: AutoMovieHumanSide,
): (k: number) => IAutoMovieVector3 {
  const { sockets } = readHumanPerformancePerson(state, person).performer
    .body.surfaces;
  const socket: IAutoMovieHumanoidSurfaces.IFrame =
    sockets[side === "left" ? "gripLeft" : "gripRight"];
  const read: (k: number) => IAutoMovieResolvedBones = bones(person);
  const index: number = AutoMovieEngineBoneIndex[`${side}Hand`];
  return (k: number): IAutoMovieVector3 => {
    const hand: IAutoMovieResolvedBone = read(k)[index]!;
    return AutoMovieEngineVector3.add(
      hand.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(
        hand.worldRotation,
        socket.point,
      ),
    );
  };
}
