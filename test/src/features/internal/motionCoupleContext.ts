import type {
  IAutoMovieMotionCoupling,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionMeeting,
  IAutoMovieMotionMeetingKind,
  IAutoMovieMotionMeetingRole,
  IAutoMovieVector3,
} from "@automovie/interface";
import { motionActionContext } from "./motionActionContext";
import { syntheticHumanPlan } from "./synthetic/syntheticHumanPlan";
import { standPosture } from "../../../../packages/motions/src/compose/locomotion/stand";

/**
 * A typed synthetic context for one performer of a cast whose members each
 * stand still at their own floor point and heading: every other member is a
 * partner holding its quiet stance, and the meeting solves a coupling kind
 * (`AutoMovieMotionHumanBearing.couple`) as the performance would, recording
 * each solve, so a unit test can plan any role of a body borne on others
 * without a performance.
 *
 * @param subject The performer whose context this is.
 * @param cast Each member's body and floor point, by subject.
 * @param roles The meeting role each subject plays, by role name.
 * @param solves Receives every coupling the meeting solves, in order.
 * @param params The law's parameters; none when absent.
 * @returns The context.
 */
export function motionCoupleContext<P extends object>(
  subject: string,
  cast: Readonly<Record<string, motionCoupleContext.IMember>>,
  roles: Readonly<Record<string, string>>,
  solves: IAutoMovieMotionCoupling[],
  params: P = {} as P,
): IAutoMovieMotionHumanActionContext<P> {
  const standing = (who: string): IAutoMovieMotionHumanPosture =>
    standPosture(cast[who]!.body, cast[who]!.at, cast[who]!.yaw ?? 0);
  return motionActionContext(cast[subject]!.body, params, {
    subject,
    at: cast[subject]!.at,
    posture: standing(subject),
    partners: Object.keys(cast)
      .filter((who: string): boolean => who !== subject)
      .map((who: string) => ({
        subject: who,
        body: cast[who]!.body,
        plan: syntheticHumanPlan({ duration: 10, posture: standing(who) }),
      })),
    meeting: (kind: IAutoMovieMotionMeetingKind): IAutoMovieMotionMeeting => {
      const members: IAutoMovieMotionMeetingRole[] = kind.roles.map(
        (name: string) =>
          ({
            name,
            subject: roles[name]!,
            body: cast[roles[name]!]!.body,
          }) as IAutoMovieMotionMeetingRole,
      );
      const coupling: IAutoMovieMotionCoupling = kind.couple!(members, {
        ready: 0,
        stroke: 0,
        relax: 0,
      });
      solves.push(coupling);
      return {
        kind: kind.name,
        frame: { origin: { x: 0, y: 0, z: 0 }, yaw: 0 },
        contacts: {},
        instants: { ready: 0, stroke: 0, relax: 0 },
        roles: members,
        solid: true,
        coupling,
      };
    },
  });
}

/** Companion types of {@link motionCoupleContext}. */
export namespace motionCoupleContext {
  /** One member of the cast. */
  export interface IMember {
    /** Its body. */
    body: IAutoMovieMotionHumanBody;

    /** The floor point it stands at, world metres. */
    at: IAutoMovieVector3;

    /** Its heading about +Y, degrees; facing +Z when absent. */
    yaw?: number;
  }
}
