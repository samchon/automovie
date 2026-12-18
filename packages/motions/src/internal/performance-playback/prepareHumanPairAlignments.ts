import { AutoMovieCoreMath } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import type { IMotionFilmInput } from "../motion-compiler/film/IMotionFilmInput";
import { prepareHumanFramePoint } from "../reference-frames/prepareHumanFramePoint";

/** Place each pair once, before either standing pose or grip is fitted. */
export function prepareHumanPairAlignments<
  Input extends Pick<
    IMotionFilmInput,
    "performers" | "pairAlignments" | "groupContacts"
  >,
>(input: Input): IAutoMovieResult<Input, IAutoMovieMotionError> {
  const errors: IAutoMovieMotionError[] = [];
  const performers: IAutoMovieMotionHumanPerformer[] = [...input.performers];
  const index: Map<string, number> = new Map(
    performers.map(({ subject }, i) => [subject, i]),
  );
  const placed: Set<string> = new Set();
  for (const group of input.groupContacts ?? [])
    if (group.anchor !== undefined)
      for (const subject of group.members) placed.add(subject);
  for (const [i, pair] of (input.pairAlignments ?? []).entries()) {
    const before: number = errors.length;
    const { first, second } = pair;
    function reject(
      field: string,
      value: unknown,
      reason: string,
      fix: string,
    ): void {
      errors.push(
        toHumanMotionError(
          {
            kind: field.endsWith(".subject") ? "participant" : "parameter",
            axis: `pairAlignments[${i}].${field}`,
            value,
            reason,
            fix,
          },
          0,
        ),
      );
    }
    for (const name of ["first", "second"] as const) {
      const role: IAutoMovieMotionHumanPerformance.IPairRole = pair[name];
      if (!index.has(role.subject) || placed.has(role.subject))
        reject(`${name}.subject`, role.subject, "each root needs one placement",
          "name a distinct performer outside other pairs and anchored groups");
      placed.add(role.subject);
      for (const channel of ["translation", "rotation"] as const)
        if (!(role[channel] >= 0 && role[channel] <= 1))
          reject(`${name}.${channel}`, role[channel], "invalid alignment weight",
            "give a finite weight from zero to one");
    }
    for (const channel of ["translation", "rotation"] as const)
      if (first[channel] === 0 && second[channel] === 0)
        reject(channel, 0, "both roles are fixed on this channel",
          "give at least one role a positive weight");
    for (const field of ["x", "z", "yaw"] as const)
      if (!Number.isFinite(pair[field]))
        reject(field, pair[field], "nonfinite relative pose", "give a finite offset or heading");
    if (errors.length !== before) continue;
    const a: number = index.get(first.subject)!;
    const b: number = index.get(second.subject)!;
    const left: IAutoMovieMotionHumanPerformer = performers[a]!;
    const right: IAutoMovieMotionHumanPerformer = performers[b]!;
    // Opposite corrections add to the requested relative turn. Resolve the
    // local offset in the corrected heading so turning cannot reopen the gap.
    const turn: number = AutoMovieCoreMath.shortestDegrees(
      pair.yaw - (right.yaw - left.yaw),
    );
    const rotation: number = first.rotation + second.rotation;
    const yawA: number = left.yaw - turn * (first.rotation / rotation);
    const yawB: number = right.yaw + turn * (second.rotation / rotation);
    const target: IAutoMovieVector3 = prepareHumanFramePoint({
      origin: left.at, yaw: yawA,
    })({ x: pair.x, y: 0, z: pair.z });
    const dx: number = target.x - right.at.x;
    const dz: number = target.z - right.at.z;
    const translation: number = first.translation + second.translation;
    function move(
      person: IAutoMovieMotionHumanPerformer,
      yaw: number,
      weight: number,
    ): IAutoMovieMotionHumanPerformer {
      const at: IAutoMovieVector3 = weight === 0
        ? person.at
        : {
            x: person.at.x + dx * weight,
            y: person.at.y,
            z: person.at.z + dz * weight,
          };
      return { ...person, at, yaw };
    }
    const one: IAutoMovieMotionHumanPerformer = move(
      left,
      yawA,
      -first.translation / translation,
    );
    const two: IAutoMovieMotionHumanPerformer = move(
      right,
      yawB,
      second.translation / translation,
    );
    if (
      ![one.at.x, one.at.z, two.at.x, two.at.z, yawA, yawB].every(
        Number.isFinite,
      )
    ) {
      reject(
        "roles",
        pair,
        "the aligned roots overflow",
        "reduce the starting coordinates or offsets",
      );
      continue;
    }
    performers[a] = one;
    performers[b] = two;
  }
  const value: Input = {
    ...input,
    performers,
  };
  return errors.length === 0
    ? { success: true, value }
    : { success: false, value, errors };
}
