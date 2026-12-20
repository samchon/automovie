import type {
  IAutoMovieMotionHumanAgreedRole,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";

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
}

/** Bind the same phase sequence to every role, keeping each occurrence's own partners. */
export function contactPlay(
  name: string, timing: Timing, operations: readonly Operand[],
  enter: string, leave: string, cast?: Cast,
): Play {
  const props: IAutoMovieMotionHumanPhases.ISequence<string, string> = {
    phases: [
      { name: "approach", length: timing.approach, fixed: true, event: false },
      { name: enter, length: timing.hold, fixed: true },
      { name: leave, length: timing.withdraw, fixed: true },
    ],
  };
  const roles: Record<string, IAutoMovieMotionHumanAgreedRole<string, string>> = {};
  if (cast)
    for (const participant of cast.participants)
      roles[participant.role] = { action: name, props };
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
