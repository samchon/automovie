import { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type {
  IAutoMovieMotionLeggedFailure,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ILimbKey } from "./ILimbKey";
import type { IPostureLimb } from "./IPostureLimb";
import type { IPostureLimbReader } from "./IPostureLimbReader";
import { refuseLeggedPosture } from "./refuseLeggedPosture";

/** Compile joint guides and tip paths once for the analytic limb reader. */
export function prepareLeggedPostureLimbCurves<Link extends string>(
  limb: IPostureLimb<Link>,
): IPostureLimbReader<Link> | IAutoMovieMotionLeggedFailure {
  const { keys, links, parent, close, bend } = limb;
  const position = AutoMovieEngineMotionKeyCurve.prepareVector(
    keys.map(
      (key: ILimbKey): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
        time: key.time,
        type: key.type,
        value: key.tip.position,
      }),
    ),
  );
  const orientation = AutoMovieEngineMotionKeyCurve.prepareRotation(
    keys.map(
      (key: ILimbKey): AutoMovieEngineMotionKeyCurve.IRotationKey => ({
        time: key.time,
        type: key.type,
        value: key.tip.rotation,
      }),
    ),
  );
  if (!position.success || !orientation.success)
    return refuseLeggedPosture(
      "keys", limb.id, "Give finite leg goals over strictly increasing seconds.",
    );
  const tipPosition: (t: number) => IAutoMovieVector3 = position.value.at;
  const tipRotation: (t: number) => IAutoMovieQuaternion = orientation.value.at;
  // The cannon fixes the hock's offset from the planted paw. Its own local
  // curve would also inherit both changing proximal turns, which can carry
  // the hock and the tibia's lower rim below the ground during the rise.
  let distalAt: ((t: number) => IAutoMovieQuaternion) | undefined;
  if (keys[0]!.distal !== undefined) {
    const distal = AutoMovieEngineMotionKeyCurve.prepareRotation(
      keys.map(
        (key: ILimbKey): AutoMovieEngineMotionKeyCurve.IRotationKey => ({
          time: key.time,
          type: key.type,
          value: key.distal!,
        }),
      ),
    );
    if (!distal.success)
      return refuseLeggedPosture("keys", limb.id, "Give the hock compatible world attitudes.");
    distalAt = distal.value.at;
  }
  let bendAt: ((t: number) => number) | undefined;
  if (bend !== null) {
    const weight = AutoMovieEngineMotionKeyCurve.prepare(
      keys.map(
        (key: ILimbKey): AutoMovieEngineMotionKeyCurve.IKey => ({
          time: key.time,
          type: key.type,
          value: key.seated ? 1 : 0,
        }),
      ),
    );
    if (!weight.success)
      return refuseLeggedPosture("keys", limb.id, "Give ordered seated bend keys.");
    bendAt = weight.value.at;
  }
  const rotations: ((t: number) => IAutoMovieQuaternion)[] = [];
  for (let slot: number = 0; slot < links.length; ++slot) {
    const guide = AutoMovieEngineMotionKeyCurve.prepareRotation(
      keys.map(
        (key: ILimbKey): AutoMovieEngineMotionKeyCurve.IRotationKey => ({
          time: key.time,
          type: key.type,
          value: key.rotations[slot]!,
        }),
      ),
    );
    if (!guide.success)
      return refuseLeggedPosture("keys", limb.id, "Give the limb compatible quaternion keys.");
    rotations.push(guide.value.at);
  }
  return {
    parent,
    place(
      t: number,
      carrier: IAutoMovieRigidTransform,
      pose: Partial<Record<Link, IAutoMovieQuaternion>>,
    ): void {
      const placed: readonly IAutoMovieQuaternion[] = close(
        carrier,
        rotations.map((read: (t: number) => IAutoMovieQuaternion): IAutoMovieQuaternion => read(t)),
        tipPosition(t),
        tipRotation(t),
        bend === null ? undefined : {
          bend: bend(carrier, bendAt!(t)),
          distal: distalAt?.(t),
        },
      );
      for (const [slot, link] of links.entries()) pose[link] = placed[slot]!;
    },
  };
}
