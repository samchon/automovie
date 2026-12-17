import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IFixedHumanHandover } from "../../action-preparation/IFixedHumanHandover";
import { prepareAssembleHumanPosture } from "../../body-kinematics/prepareAssembleHumanPosture";
import { prepareFitHumanPosture } from "../../body-kinematics/prepareFitHumanPosture";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import type { IRideFootFit } from "./IRideFootFit";
import type { IRideFootFits } from "./IRideFootFits";
import type { IRideFootFrames } from "./IRideFootFrames";
import { prepareRideFootKey } from "./prepareRideFootKey";

/** Share only displayed foot frames. Every pass still reads the live plates. */
export function prepareRideFootFrames(
  context: Pick<IAutoMovieMotionHumanActionContext, "body" | "handover">,
  sockets: readonly AutoMovieHumanoidBone[],
): IRideFootFrames {
  const { body } = context;
  const bones: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    sockets,
  );
  const indices: number[] = sockets.map((bone) => AutoMovieCoreBoneIndex[bone]);
  // Both legs must fit in order even for one socket. An earlier refusal
  // leaves the displayed prefix unchanged.
  const requested: AutoMovieHumanoidBone[] = [
    ...new Set<AutoMovieHumanoidBone>([...sockets, "leftFoot", "rightFoot"]),
  ];
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> = prepareAssembleHumanPosture(
    body,
  );
  const fit: ReturnType<typeof prepareFitHumanPosture> = prepareFitHumanPosture(
    body,
    requested,
  );
  const handover: IFixedHumanHandover | undefined = context.handover;
  const fixed: IFixedHumanHandover["fixed"] = handover?.fixed;
  const prior: IRideFootFits | undefined = fixed?.rideFeet;
  if (prior !== undefined && fixed !== undefined) delete fixed.rideFeet;
  const placing: boolean = fixed !== undefined && handover?.placing === true;
  const earlier: IRideFootFits["rows"] | undefined =
    !placing && prior?.body === body && prior.sockets.length === sockets.length &&
    sockets.every((bone, index) => bone === prior.sockets[index]) ? prior.rows : undefined;
  const rows: IRideFootFits["rows"] = [];
  const key: ReturnType<typeof prepareRideFootKey> | undefined =
    placing || earlier !== undefined
      ? prepareRideFootKey(body, requested)
      : undefined;
  return {
    read(
      index: number,
      time: number,
      posture: IAutoMovieMotionHumanPosture,
    ): readonly IAutoMovieRigidTransform[] {
      // Admit every direct joint and turn before selecting independent legs.
      const assembled: IAutoMovieMotionHumanPosture.IAssembled = assemble(posture);
      const input: Float64Array | undefined = key?.(assembled, time);
      const saved: IRideFootFit | undefined = earlier?.[index];
      if (input !== undefined && saved !== undefined && input.length === saved.input.length &&
          input.every((value, i) => Object.is(value, saved.input[i]))) return saved.frames;
      const pose: IAutoMoviePose = fit(assembled).pose;
      const placed: IAutoMovieResolvedBones = bones(posture.compression === undefined
        ? pose
        : { ...pose, compression: posture.compression });
      const frames: IAutoMovieRigidTransform[] = indices.map((slot) => {
        const bone: IAutoMovieResolvedBone = placed[slot]!;
        return { position: bone.worldPosition, rotation: bone.worldRotation };
      });
      if (placing && input !== undefined) rows[index] = { input, frames };
      return frames;
    },
    admit(): void {
      if (placing && fixed !== undefined && rows.length !== 0)
        fixed.rideFeet = { body, sockets, rows };
    },
  };
}
