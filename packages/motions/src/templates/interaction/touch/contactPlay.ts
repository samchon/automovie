import type {
  IAutoMovieMotionHumanAgreedRole,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";

/** Bind the same phase sequence to every role, keeping each occurrence's own partners. */
export function contactPlay(
  name: string, timing: contactPlay.Timing, operations: readonly contactPlay.Operand[],
  enter: string, leave: string, cast?: contactPlay.Cast,
): contactPlay.Play {
  const props: IAutoMovieMotionHumanPhases.ISequence<string, string> = {
    phases: [
      { name: "approach", length: timing.approach, fixed: true, event: false },
      { name: enter, length: timing.hold, fixed: true },
      { name: leave, length: timing.withdraw, fixed: true },
    ],
  };
  return contactPlay.sequence(name, props, operations, enter, cast);
}

/** Companion types and sequence helper for {@link contactPlay}. */
export namespace contactPlay {
  export type Play = Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding" | "role">;
  export type Operand = IAutoMovieMotionHumanOperand<string>;

  export interface Timing {
    /** Seconds to contact, in contact and returning to the entered posture. */
    approach: number;
    hold: number;
    withdraw: number;
  }

  export interface Role {
    performer: string;
    action: string;
    role: string;
  }

  export interface Cast {
    role: string;
    participants: readonly Role[];
    names?: Readonly<Record<string, Readonly<Record<string, string>>>>;
  }

  /** Use the same authored clock for every participant, with role-specific event aliases. */
  export function sequence(
    name: string, props: IAutoMovieMotionHumanPhases.ISequence<string, string>,
    operations: readonly Operand[], enter: string, cast?: Cast,
  ): Play {
    const roles: Record<string, IAutoMovieMotionHumanAgreedRole<string, string>> = {};
    if (cast)
      for (const participant of cast.participants) {
        const names = cast.names?.[participant.role];
        roles[participant.role] = {
          action: name, props: names ? { ...props, names: { ...props.names, ...names } } : props,
        };
      }
    return {
      name,
      ...(cast ? { role: cast.role } : {}),
      law: {
        type: "human",
        timing: cast ? { type: "agreed", act: name, role: cast.role, roles } : { type: "input" },
        base: { type: "entered", props: {} },
        parts: [{ type: "inputs", name: "contact", over: ["base"], chained: true }],
        policy: { decisive: enter },
      },
      binding: {
        ...(cast ? {
          partners: cast.participants
            .filter((row) => row.role !== cast.role)
            .map(({ performer, action, role }) => ({ performer, action, role })),
        } : { timing: props }),
        groups: { contact: operations },
      },
    };
  }
}
