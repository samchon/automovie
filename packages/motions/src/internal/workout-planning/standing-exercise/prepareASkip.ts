import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanConditioning,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanEntry } from "../../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanPhases } from "../../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { SIDES } from "../../reference-frames/SIDES";
import { standingWorkoutUpright } from "../standing-workout/standingWorkoutUpright";
import { standingExerciseFeet } from "./standingExerciseFeet";

/** Lay the alternating single-foot hop over the keyed support command. */
export function prepareASkip(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanConditioning.ISkip>,
): IAutoMovieMotionHumanPrepared {
  AutoMovieMotionHumanEntry.base(context, ["standing"]);
  AutoMovieMotionHumanEntry.planted(context);
  for (const side of SIDES) AutoMovieMotionHumanEntry.free(context, { side, axis: "arms" });
  const { count, lead, timing, dip, knee, arms } = context.params;
  const { integer, above } = AutoMovieMotionHumanRefusal.Bound;
  const reps: number[] = Array.from({ length: integer("count", count) }, (_, index: number): number => index + 1);
  above("dip", dip, 0, "deg");
  for (const [name, seconds] of Object.entries(timing)) above(`timing.${name}`, seconds, 0, "s");
  const ground = standingWorkoutUpright(context.entry.posture.joints);
  const phases: IAutoMovieMotionHumanPhases<string> = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "prepare", length: timing.drive, fixed: true },
      ...reps.flatMap((n: number): IAutoMovieMotionHumanPhases.IPhase[] => [
      { name: `drive${n}`, length: timing.drive, fixed: true },
      { name: `loaded${n}`, length: timing.push, fixed: true },
      { name: `takeoff${n}`, length: timing.flight, fixed: true },
      { name: `landed${n}`, length: timing.absorb, fixed: true },
      { name: `absorbed${n}`, length: timing.return, fixed: true },
      ]),
      { name: "settled", length: timing.return, fixed: true },
    ],
  });
  const driven = (n: number): AutoMovieHumanSide => n % 2 === 1 ? lead : lead === "left" ? "right" : "left";
  const reset = (n: number): string => n === count ? "settled" : `drive${n + 1}`;
  const keys: readonly IAutoMovieMotionHumanBase.ISupportKey<string>[] = reps.flatMap(
    (n: number): IAutoMovieMotionHumanBase.ISupportKey<string>[] => {
      const raised: AutoMovieHumanSide = driven(n);
      const support: AutoMovieHumanSide = raised === "left" ? "right" : "left";
      function shape(bend: number): IAutoMovieMotionHumanExerciseKey.IKey {
        return standingWorkoutUpright({
          [`${raised}UpperLeg`]: [knee[0], 0, 0],
          [`${raised}LowerLeg`]: [knee[1], 0, 0],
          [`${support}UpperLeg`]: [bend / 2, 0, 0],
          [`${support}LowerLeg`]: [bend, 0, 0],
          [`${support}Foot`]: [bend / 2, 0, 0],
          [`${raised}UpperArm`]: [arms[1], 0, 0],
          [`${support}UpperArm`]: [arms[0], 0, 0],
          [`${raised}LowerArm`]: [arms[2], 0, 0],
          [`${support}LowerArm`]: [arms[2], 0, 0],
        });
      }
      const loaded = shape(dip);
      const tall = shape(0);
      return [
        { time: `loaded${n}`, posture: loaded },
        { time: `takeoff${n}`, posture: tall },
        { time: `landed${n}`, posture: tall },
        { time: `absorbed${n}`, posture: loaded },
        { time: reset(n), posture: ground },
      ];
    },
  );
  const contacts: readonly IAutoMovieMotionHumanBase.ISupportContact<string>[] = SIDES.flatMap(
    (side: AutoMovieHumanSide): IAutoMovieMotionHumanBase.ISupportContact<string>[] =>
      standingExerciseFeet(context, side, reps.map((n: number) => side === driven(n)
        ? { leave: `drive${n}`, time: reset(n) }
        : { leave: `takeoff${n}`, time: `landed${n}` }), "ball").filter(
          ({ start, end }): boolean => (start === undefined ? 0 : phases.time(start)) <
            (end === undefined ? phases.end : phases.time(end)),
        ),
  );
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.support(context, {
      phases, contacts, keys, balance: "static", ends: "standing",
      flights: reps.map((n: number) => ({ start: `takeoff${n}`, end: `landed${n}` })),
    }),
    parts: [],
    decisive: `landed${count}`,
  });
}
