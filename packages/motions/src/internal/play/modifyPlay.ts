import type {
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanComposition,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanPlayChange,
  IAutoMovieMotionHumanPreparedCuts,
} from "@automovie/interface";

import { AutoMovieMotionHumanFaceExpression } from "../../primitives/human/authoring/face/AutoMovieMotionHumanFaceExpression";
import { AutoMovieMotionHumanLook } from "../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanPose } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";

/** Rewrite a play's declaration with the changes of a production. */
export function modifyPlay(
  play: IAutoMovieMotionHumanPlay,
  change: IAutoMovieMotionHumanPlayChange,
): IAutoMovieMotionHumanPlay {
  const { face, gaze, posture, manner, keepFree = [], release, loop, mirror } = change;
  const { law } = play;
  const added: IAutoMovieMotionHumanOperand<string>[] = [
    ...(posture === undefined ? [] : [AutoMovieMotionHumanPose.add(posture)]),
    ...(gaze === undefined ? [] : [AutoMovieMotionHumanLook.at(gaze)]),
    ...(face === undefined ? [] : [AutoMovieMotionHumanFaceExpression.expression(face)]),
  ];
  // A second change of one play finds the group of the first among its parts.
  const group: string = `change${law.parts.length}`;

  /** Inputs that replace one another each need the whole change. */
  function bind(binding: Binding): Binding {
    const { sided, against, instead, groups, timing, yields, interrupts } = binding;
    return {
      ...binding,
      ...(sided === undefined ? {} : { sided: { ...sided, left: bind(sided.left), right: bind(sided.right) } }),
      ...(against === undefined ? {} : {
        against: { ...against, match: bind(against.match), otherwise: bind(against.otherwise) },
      }),
      ...(instead === undefined ? {} : { instead: { ...instead, play: bind(instead.play) } }),
      ...(added.length === 0 ? {} : { groups: { ...groups, [group]: added } }),
      ...(timing === undefined || manner === undefined ? {} : {
        timing: { ...timing, manner: { ...timing.manner, ...manner } },
      }),
      ...(yields === undefined ? {} : { yields: [...new Set([...yields, ...keepFree])] }),
      ...(interrupts === undefined || release === undefined ? {} : { interrupts: released(interrupts, release) }),
      ...(loop === undefined ? {} : { loop }),
      ...(mirror === undefined ? {} : { mirror }),
    };
  }

  function time(timing: Timing): Timing {
    if (manner === undefined) return timing;
    if (timing.type === "sequence")
      return { ...timing, props: { ...timing.props, manner: { ...timing.props.manner, ...manner } } };
    if (timing.type !== "agreed") return timing;
    return {
      ...timing,
      roles: Object.fromEntries(
        Object.entries(timing.roles).map(([name, role]) => [
          name,
          {
            ...role,
            props: {
              ...role.props,
              manner: { ...role.props.manner, ...manner },
            },
          },
        ]),
      ),
    };
  }

  return {
    ...play,
    law: {
      ...law,
      timing: time(law.timing),
      parts: added.length === 0 ? law.parts : [...law.parts, { type: "inputs", name: group }],
      policy: {
        ...law.policy,
        ...(keepFree.length === 0 ? {} : { yields: [...new Set([...(law.policy.yields ?? []), ...keepFree])] }),
        ...(law.policy.interrupts === undefined || release === undefined ? {} : {
          interrupts: released(law.policy.interrupts, release),
        }),
      },
    },
    binding: bind(play.binding ?? {}),
  };
}
type Binding = IAutoMovieMotionHumanBinding<string, string>;

type Timing = IAutoMovieMotionHumanComposition<string, string>["timing"];

/** Give every cut that decays these seconds. */
function released(
  cuts: IAutoMovieMotionHumanPreparedCuts,
  blend: number,
): IAutoMovieMotionHumanPreparedCuts {
  return Object.fromEntries(
    Object.entries(cuts).map(([target, rows]) => [
      target,
      rows?.map((row) => row.kind === "redirect" ? row : { ...row, blend }),
    ]),
  );
}
