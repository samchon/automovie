import type {
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanPartGripDrive,
  IAutoMovieMotionHumanPartGripDriveTool,
  IAutoMovieMotionHumanPartGripOn,
  IAutoMovieMotionHumanPartHandBack,
} from "@automovie/interface";

/**
 * Declares how a hand takes hold of a site, moves what it holds and lets go.
 *
 * Each function returns one operation of a composition, and its instants name
 * those of the clock it is bound on. A site belongs to any entity: a prop's
 * affordance, a partner's palm or the performer's own wrist. The digits close
 * on the site's solids.
 *
 * Place, hand over or launch a prop the hand already holds with
 * `AutoMovieMotionHumanCustody`. Touch a surface without closing on it with
 * `AutoMovieMotionHumanReach.arm`. Time the reach with an `aimed` phase whose
 * `target` is the grip's own width.
 */
export namespace AutoMovieMotionHumanGrip {
  /**
   * Rest the back of an open hand on the performer's own body.
   *
   * @param props The contacted site, the hand, its turn on the site in degrees
   *   and the instants it arrives, leaves and is back.
   * @returns The contact, with `grip` and `release` events.
   * @todo Waits for an arm solve that keeps the hand and its fingers outside the own
   *   body and finds an elbow within the joints' ranges. The fingers can pass
   *   through the hips today, and the back of the hand can miss a place behind them.
   */
  export function handBack<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanGrip.IHandBack<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartHandBack<Instant> {
    return { type: "handBack", props };
  }

  /**
   * Reach a site, close the digits on it, move it through stages and open.
   *
   * Without a `release`, the hand keeps the prop past the action. A grip on a
   * body, a grip with a release and a grip on a prop the other hand holds take
   * no custody unless `take` says so. `stages` place the gripped prop, and the
   * hand follows it. `place` sets the prop down at the release.
   *
   * Give each hand its own `along` share to hold one handle with both hands.
   * Target a soft prop's material to gather it in the fingers.
   *
   * @param props The site, the hand, the instants, and the freedoms, stages and
   *   later use of the grip.
   * @returns The grip, with a `grip` event at the closure and a `release` event
   *   at the opening.
   */
  export function on<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanGrip.IOn<Instant>, "phases" | "beneath">,
  ): IAutoMovieMotionHumanPartGripOn<Instant> {
    return { type: "gripOn", props };
  }

  /**
   * Drive a mechanism with a gripping hand or a fingertip.
   *
   * The hand presses against the target's +Y, turns about it, slides along its
   * +X or swings about a hinge. It stays on the moving site, and the joint
   * behind the site takes the same travel. The joint keeps its final travel.
   *
   * @param props The target, the hand surface, the mechanism's amount in metres
   *   or degrees, an optional travel profile and the instants.
   * @returns The stroke, with a `drive` event where it starts and a `driven`
   *   event where it ends.
   */
  export function drive<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanGrip.IDrive<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartGripDrive<Instant> {
    return { type: "gripDrive", props };
  }

  /**
   * Seat a held tool in a contact and turn the joint that carries it.
   *
   * @param props The tool's and the contact's mating sites, the signed angle in
   *   degrees, the axial clearance in metres and the instants.
   * @returns The seating, the turn and the withdrawal, with the tool still held.
   */
  export function driveTool<Instant extends string>(
    props: Omit<IAutoMovieMotionHumanGrip.IToolDrive<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartGripDriveTool<Instant> {
    return { type: "gripDriveTool", props };
  }
}
