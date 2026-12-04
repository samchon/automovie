import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_FIT_VARIABLES_BODY } from "../body-fit/variables/HUMAN_FIT_VARIABLES_BODY";
import { HumanHandShape } from "../hand-kinematics/presets/HumanHandShape";
import { prepareHumanBodyFitFit } from "../body-fit/prepareHumanBodyFitFit";
import type { ISprintSetFitProps } from "./ISprintSetFitProps";

/** Fit sprint set support targets against the displayable body. */
export function sprintStartSetFit(
  props: ISprintSetFitProps,
): IAutoMovieMotionHumanBodyFitTypes.IResult {
  const rear: AutoMovieHumanSide = props.front === "left" ? "right" : "left";
  const targets: IAutoMovieMotionHumanBodyFitTypes.ITarget[] = [];
  for (const side of ["left", "right"] as const) {
    targets.push({
      bone: `${side}Foot`,
      goal: props.feet[side].ankle,
      ...(props.placed ? {} : { axes: ["x", "z"] }),
      rotation: props.feet[side].rotation,
    });
    targets.push(...props.bridges[side]);
  }
  const seeded: IAutoMovieMotionHumanPosture["joints"] = {};
  for (const joint of props.seed.joints)
    seeded[joint.bone] = [
      joint.flexion ?? 0,
      joint.abduction ?? 0,
      joint.twist ?? 0,
    ];
  const fit: ReturnType<typeof prepareHumanBodyFitFit> = prepareHumanBodyFitFit(
    {
      body: props.body,
      variables: SET_VARIABLES,
    },
  );
  const solved: IAutoMovieMotionHumanBodyFitTypes.IResult = fit({
    posture: {
      ...props.posture,
      // Match the placed-arm consumer's bridge hand before reading the floor;
      // the body fit does not optimize fixed digit-shape coordinates.
      joints: {
        ...seeded,
        ...HumanHandShape("left", "bridge"),
        ...HumanHandShape("right", "bridge"),
      },
    },
    targets,
    angles: [
      {
        points: [
          [{ bone: `${props.front}UpperLeg` }],
          [{ bone: `${props.front}LowerLeg` }],
          [{ bone: `${props.front}Foot` }],
        ],
        degrees: props.knee,
      },
      {
        points: [
          [{ bone: `${rear}UpperLeg` }],
          [{ bone: `${rear}LowerLeg` }],
          [{ bone: `${rear}Foot` }],
        ],
        degrees: props.rear,
      },
      {
        points: [
          [{ bone: `${props.front}LowerLeg` }],
          [{ bone: `${props.front}UpperLeg` }],
          [{ bone: "leftUpperArm" }, { bone: "rightUpperArm" }],
        ],
        degrees: props.hip,
      },
    ],
    ...(props.centre === undefined ? {} : { centre: props.centre }),
    bearing: [
      // Body-scaled blocks leave the toes bearing on the track. The
      // placed plates supply both feet's full world targets themselves.
      ...(props.placed ? [] : [/^left(Foot|Toes)$/, /^right(Foot|Toes)$/]),
      // Each digit of the bridge bears on its own.
      /^leftThumbDistal$/,
      /^leftIndexDistal$/,
      /^rightThumbDistal$/,
      /^rightIndexDistal$/,
    ],
  });

  // The set needs a posture satisfying all the contact and measurement
  // rows. Further improvement of the preference within that feasible set
  // is a separate optimisation question (Wright and Tenny 2004, SIAM J.
  // Optim. 14(4), sec. 1, https://pages.cs.wisc.edu/~swright/papers/WriT04a.pdf).
  if (!solved.feasible)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "set",
      value: Math.max(
        solved.centre,
        ...solved.residuals.map(
          (
            r: IAutoMovieMotionHumanBodyFitTypes.IResult["residuals"][number],
          ): number => r.point,
        ),
      ),
      reason: `the sprint set did not meet its contacts, measured angles and centre: contacts ${solved.residuals.map((r: IAutoMovieMotionHumanBodyFitTypes.IResult["residuals"][number]): string => r.point.toFixed(2)).join(", ")} mm; angles ${solved.angles.map((angle: number): string => angle.toFixed(2)).join(", ")} degrees; centre ${solved.centre.toFixed(2)} mm (${solved.reason})`,
      fix: "use a stance whose contacts and measured set constraints are jointly reachable",
    });
  return solved;
}

// Keep the unused neck, roll and frontal hip axes out of the sagittal fit.
const SET_VARIABLES: typeof HUMAN_FIT_VARIABLES_BODY =
  HUMAN_FIT_VARIABLES_BODY.filter((variable): boolean => {
    if (variable.kind === "place") return true;
    if (variable.kind === "heading") return variable.axis === "pitch";
    if (/^(neck|head)$/.test(variable.bone)) return false;
    if (/^(spine|chest)$/.test(variable.bone)) return variable.axis === 0;
    if (/(UpperLeg|LowerLeg)$/.test(variable.bone)) return variable.axis === 0;
    return true;
  });
