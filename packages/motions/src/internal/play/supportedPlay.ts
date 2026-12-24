import type {
  IAutoMovieMotionHumanAgreedRole,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartEntered,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanTemplateParams,
} from "@automovie/interface";

import { contactPlay } from "./contactPlay";

/** One act that moves the whole body on a base of its own, with the work done over it. */
export function supportedPlay(
  props: supportedPlay.IProps,
): IAutoMovieMotionHumanPlay {
  const { name, base, work, decisive, cast } = props;
  const sequence = contactPlay.clock(props, props.phases);
  const roles: Record<string, IAutoMovieMotionHumanAgreedRole<string, string>> = {};
  for (const { role } of cast?.participants ?? [])
    roles[role] = { action: name, props: sequence };
  return {
    name,
    ...(cast === undefined ? {} : { role: cast.role }),
    law: {
      type: "human",
      timing: cast === undefined
        ? { type: "input" }
        : { type: "agreed", act: name, role: cast.role, roles },
      base: base.type === "entered" ? base : { type: "input", name: "support", operation: base.type },
      parts: [{ type: "inputs", name: "work", over: ["base"], chained: true }],
      policy: { decisive },
    },
    binding: {
      ...(cast === undefined ? { timing: sequence } : {
        partners: cast.participants
          .filter((row) => row.role !== cast.role)
          .map(({ performer, action, role }) => ({ performer, action, role })),
      }),
      ...(base.type === "entered" ? {} : { operands: { support: base } }),
      groups: { work },
    },
  };
}

/** Companion types of {@link supportedPlay}. */
export namespace supportedPlay {
  export interface IProps extends IAutoMovieMotionHumanTemplateParams {
    name: string;
    phases: readonly IAutoMovieMotionHumanPhases.IPhase<string>[];

    /** What moves the body, or the entered posture with what it requires, such as a seat. */
    base: IAutoMovieMotionHumanOperand<string> | IAutoMovieMotionHumanPartEntered;

    work: readonly IAutoMovieMotionHumanOperand<string>[];
    decisive: string;
    cast?: contactPlay.Cast;
  }
}
