import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanVariation,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanVariation } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanVariation";
import { IDENTITY } from "../reference-frames/IDENTITY";
import { ZERO } from "../reference-frames/ZERO";
import { prepareLiveHumanFrame } from "../reference-frames/prepareLiveHumanFrame";
import { HUMAN_REACH_OPPOSED } from "./HUMAN_REACH_OPPOSED";
import type { HumanReachEffectorFrame } from "./HumanReachEffectorFrame";
import type { IHumanReachTrajectoryGoal } from "./IHumanReachTrajectoryGoal";
import { humanReachSocketTurn } from "./humanReachSocketTurn";
import { humanReachTrajectoryPartner } from "./humanReachTrajectoryPartner";
import { humanReachTrajectoryTracked } from "./humanReachTrajectoryTracked";

/**
 * The effector frame of a goal at a second on the posture so far there: the
 * target read live at that second or frozen at the hold's opening, a partner
 * read a reaction delay earlier until the contact instant, composed with the
 * goal's offset, turned for a hand on a body socket's surface frame
 * (`humanReachSocketTurn`), turned to oppose a contact, and moved back along
 * the approach by the read's distance. The two turns are published as the
 * effector's own turn (`HumanReachEffectorFrame.face`).
 */
export function prepareHumanReachEffectorFrame(
  context: IAutoMovieMotionHumanActionContext,
  props: IHumanReachTrajectoryGoal,
): HumanReachEffectorFrame {
  const goal: IAutoMovieMotionHumanEffectorGoal = props.goal;
  const live: boolean =
    goal.track === undefined
      ? humanReachTrajectoryTracked(context, goal.target)
      : goal.track === "live";
  const partner: string | undefined = humanReachTrajectoryPartner(
    context,
    goal.target,
  );
  const reaction: IAutoMovieMotionHumanVariation.IReacted | undefined =
    partner === undefined || !live || goal.delay !== undefined
      ? undefined
      : AutoMovieMotionHumanVariation.reaction(context, { stimulus: partner });
  if (reaction !== undefined) props.variations.push(...reaction.uses);
  const delay: number =
    partner === undefined || !live ? 0 : (goal.delay ?? reaction?.delay ?? 0);
  const contact: boolean =
    (goal.align ?? (goal.target.type === "site" ? "contact" : "frame")) ===
    "contact";
  const approach: IAutoMovieVector3 = goal.approach ?? { x: 0, y: -1, z: 0 };
  // The effector's frame in the target's, bound once: the goal's offset, the
  // contact's half turn and the setback along the approach composed in the
  // target's own frame, so a read is one rigid product with the target's
  // frame at its second, as MoveIt binds an attached body's pose in its
  // link's frame and updates only the product (moveit2 5399d2990c18,
  // `moveit_core/robot_state/src/attached_body.cpp`,
  // `AttachedBody::computeTransform`).
  const turn: IAutoMovieQuaternion = goal.offset?.rotation ?? IDENTITY;
  // The effector's own turn in the goal's frame, decided here once: a hand
  // on a body socket's surface frame takes its forward from the socket's +X
  // (`humanReachSocketTurn`), and a contact then turns it half a turn.
  const socket: IAutoMovieQuaternion | undefined = humanReachSocketTurn(
    context,
    goal,
  );
  const face: IAutoMovieQuaternion | undefined = contact
    ? socket === undefined
      ? HUMAN_REACH_OPPOSED
      : AutoMovieCoreQuaternion.multiply(socket, HUMAN_REACH_OPPOSED)
    : socket;
  const local: IAutoMovieRigidTransform = {
    position: AutoMovieCoreVector3.subtract(
      goal.offset?.position ?? ZERO,
      AutoMovieCoreVector3.scale(
        AutoMovieCoreQuaternion.rotateVector(turn, approach),
        props.back,
      ),
    ),
    rotation: face === undefined
      ? turn
      : AutoMovieCoreQuaternion.multiply(turn, face),
  };
  const faced: Pick<HumanReachEffectorFrame, "face"> = face === undefined
    ? {}
    : { face };
  const contactTime: number = context.offset + props.contact;
  const target: ReturnType<typeof prepareLiveHumanFrame> = prepareLiveHumanFrame(
    context,
    goal.target,
    delay > 0
      ? (film: number): number => (film < contactTime ? delay : 0)
      : undefined,
  );
  function locate(frame: IAutoMovieRigidTransform): IAutoMovieRigidTransform {
    return {
      position: AutoMovieCoreVector3.add(
        frame.position,
        AutoMovieCoreQuaternion.rotateVector(frame.rotation, local.position),
      ),
      rotation: AutoMovieCoreQuaternion.normalize(
        AutoMovieCoreQuaternion.multiply(frame.rotation, local.rotation),
      ),
    };
  }
  // A direct external selector at the frozen opening has no dependency
  // on the actor's current posture. Composite targets can still depend on
  // the actor through a second selector. Keep the external opening's
  // findings together with its value, even if the provider later changes.
  const external: boolean = !live &&
    (goal.target.type === "root" || goal.target.type === "link" ||
      goal.target.type === "site" || goal.target.type === "segment") &&
    goal.target.entity !== undefined && goal.target.entity !== context.subject;
  if (goal.target.type === "world" || external) {
    const sample: ReturnType<typeof target.at> = target.at(
      (): IAutoMovieMotionHumanPosture => context.entry.posture,
      props.opening,
    );
    if (external && !sample.success) {
      // Playback admits no refused frame. Report the original failure to
      // preparation without requesting a possibly different second reading.
      return Object.assign(
        (): never => {
          throw new Error(
            "An admitted frame lost its transform during playback.",
            { cause: sample },
          );
        },
        { observe: (): typeof sample => sample },
      );
    }
    if (sample.success && (external || !sample.warnings?.length)) {
      const fixed: IAutoMovieRigidTransform = locate(sample.value);
      const warnings: readonly IAutoMovieMotionError[] | undefined = sample.warnings;
      // The provider may reuse its rotation. Neither its next read nor a
      // consumer writing through the returned transform may alter this key.
      const orientation: IAutoMovieQuaternion = { ...sample.value.rotation };
      function snapshot(): IAutoMovieRigidTransform {
        return {
          position: { ...fixed.position },
          rotation: { ...fixed.rotation },
        };
      }
      return Object.assign(snapshot, {
        ...(warnings?.length ? {} : { fixed: snapshot() }),
        ...faced,
        observe(
          _posture: IAutoMovieMotionHumanPosture,
          _time: number,
          axes?: (rotation: IAutoMovieQuaternion) => void,
        ): IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieMotionError, null> {
          axes?.({ ...orientation });
          return {
            success: true,
            value: snapshot(),
            ...(warnings === undefined ? {} : { warnings }),
          };
        },
      });
    }
  }
  function read(
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieRigidTransform {
    return locate(
      target.pose(
        (): IAutoMovieMotionHumanPosture => posture,
        live ? t : props.opening,
      ),
    );
  }
  function observe(
    posture: IAutoMovieMotionHumanPosture,
    t: number,
    axes?: (rotation: IAutoMovieQuaternion) => void,
  ): IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieMotionError, null> {
    const frame: ReturnType<typeof target.at> = target.at(
      (): IAutoMovieMotionHumanPosture => posture,
      live ? t : props.opening,
    );
    if (!frame.success) return frame;
    const value: IAutoMovieRigidTransform = locate(frame.value);
    axes?.({ ...frame.value.rotation });
    return { ...frame, value };
  }
  return Object.assign(read, { ...faced, observe });
}
