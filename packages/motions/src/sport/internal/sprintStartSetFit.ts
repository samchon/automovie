import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanFitGoals,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_FIT_VARIABLES_BODY } from "../../posture/internal/HUMAN_FIT_VARIABLES_BODY";
import { HumanHand } from "../../posture/internal/HumanHand";
import { HumanHandShape } from "../../posture/internal/HumanHandShape";
import { prepareHumanBodyFitFit } from "../../internal/body-fit/prepareHumanBodyFitFit";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";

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

/*
 * Fit the set and refuse it when a row is not met.
 * Parameter props: The fit's rows and seed.
 * Returns: The feasible fit.
 * When any contact, angle or centre row is not met, with
 * every residual.
 */
export function sprintStartSetFit(
  props: sprintStartSetFit.IProps,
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

/*
 * The sprint set's one whole-body fit: both feet on their blocks, each hand's
 * thumb and index bridge at the line, the measured knee and hip angles and, on
 * the anthropometric setting, the measured centre of mass behind the line
 * (`sprintStartSet`, which prepares every input).
 */
export namespace sprintStartSetFit {
  /*
   * What the fit is asked.
   */
  export interface IProps {
    /*
     * The body.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The seed posture, its limbs cleared.
     */
    posture: IAutoMovieMotionHumanPosture;

    /*
     * The seed's resolved pose, whose joints start the fit.
     */
    seed: IAutoMoviePose;

    /*
     * Each foot's placement on its block, world metres.
     */
    feet: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>;

    /*
     * Whether the feet stand on placed plates, held in all three axes, rather
     * than on body-scaled blocks held along the floor.
     */
    placed: boolean;

    /*
     * Each hand's bridge targets at the line.
     */
    bridges: Record<
      AutoMovieHumanSide,
      IAutoMovieMotionHumanBodyFitTypes.ITarget[]
    >;

    /*
     * The front foot.
     */
    front: AutoMovieHumanSide;

    /*
     * The front knee's included angle, degrees: a value or a range.
     */
    knee: IAutoMovieMotionHumanFitGoals.IDegrees;

    /*
     * The rear knee's included angle range, degrees.
     */
    rear: IAutoMovieMotionHumanFitGoals.IDegrees;

    /*
     * The front hip's included angle range, degrees.
     */
    hip: IAutoMovieMotionHumanFitGoals.IDegrees;

    /*
     * The centre of mass row, absent on placed plates.
     */
    centre: IAutoMovieMotionHumanFitGoals.ICentre | undefined;
  }

  /*
   * One palm's frame where the bridge leaves it, raised off the track.
   */
  export interface IPalm {
    /*
     * The palm's centre, world metres.
     */
    point: IAutoMovieVector3;

    /*
     * The palm's outward normal, a unit world vector.
     */
    facing: IAutoMovieVector3;

    /*
     * The fingers' direction, a unit world vector.
     */
    forward: IAutoMovieVector3;
  }

  /*
   * The fitted set as the athletics law reads it.
   */
  export interface ISet {
    /*
     * The hips joint, world metres.
     */
    hips: IAutoMovieVector3;

    /*
     * The trunk's pitch, degrees.
     */
    pitch: number;

    /*
     * The fitted joints.
     */
    joints: IAutoMovieMotionHumanPosture["joints"];

    /*
     * Each palm where its bridge leaves it.
     */
    palms: Record<AutoMovieHumanSide, IPalm>;

    /*
     * Each foot's achieved placement on its block.
     */
    feet: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>;
  }

  /*
   * Prepare the read of the set off its fitted posture.
   * Parameter body: The body.
   * Returns: The reader of the set from the fitted posture.
   */
  export function prepareRead(
    body: IAutoMovieMotionHumanBody,
  ): (posture: IAutoMovieMotionHumanPosture) => ISet {
    const resolve: ReturnType<typeof prepareResolveHumanPosture> =
      prepareResolveHumanPosture(body);
    const bonesOf: ReturnType<typeof preparePoseBones> = preparePoseBones(
      body,
      ["hips", "leftHand", "rightHand", "leftFoot", "rightFoot"],
    );
    const palms: Record<
      AutoMovieHumanSide,
      ReturnType<typeof HumanHand.prepareFrame>
    > = {
      left: HumanHand.prepareFrame(body, "left", "palm", "bridge"),
      right: HumanHand.prepareFrame(body, "right", "palm", "bridge"),
    };
    return (posture: IAutoMovieMotionHumanPosture): ISet => {
      const bones: IAutoMovieResolvedBones = bonesOf(resolve(posture).pose);
      function palm(side: AutoMovieHumanSide): IPalm {
        const at: IAutoMovieMotionHumanHand.IFrame = palms[side](bones);
        return { point: at.point, facing: at.normal, forward: at.forward };
      }
      const left: IAutoMovieResolvedBone =
        bones[AutoMovieEngineBoneIndex.leftFoot]!;
      const right: IAutoMovieResolvedBone =
        bones[AutoMovieEngineBoneIndex.rightFoot]!;
      return {
        hips: bones[AutoMovieEngineBoneIndex.hips]!.worldPosition,
        pitch: posture.pitch,
        joints: posture.joints,
        palms: { left: palm("left"), right: palm("right") },
        feet: {
          left: { ankle: left.worldPosition, rotation: left.worldRotation },
          right: { ankle: right.worldPosition, rotation: right.worldRotation },
        },
      };
    };
  }
}
