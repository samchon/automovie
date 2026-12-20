import type { IAutoMovieVector3 } from "@automovie/interface";

/** Types used by the disturbance solver. */
export namespace PhysicalBalanceTypes {

  /** Inputs and sampled results for prepared push-recovery spans. */
  /** The state just after the first push and the pushes after it. */
  export interface IPrepareDisturbanceSpanInput {
    /** The first push's time, local seconds. */
    seconds: number;

    /** The centre of mass just after it, world metres. */
    center: IAutoMovieVector3;

    /** Its velocity with the push's impulse over the mass added, m/s. */
    velocity: IAutoMovieVector3;

    /** The pendulum's rate, per second (IHMC's omega0). */
    omega: number;

    /** The body's mass, kilograms. */
    mass: number;

    /** Gravity's magnitude, metres per second squared. */
    gravity: number;

    /**
     * The two planted feet.
     *
     * Each sole frame has X forward and Y to the left
     * (`PhysicalSupportSole.foot`).
     */
    feet: readonly IPrepareDisturbanceSpanFoot[];

    /** The authored capture point and rate at the push, held for the span. */
    authored: IPrepareDisturbanceSpanInputAuthored;

    /** The pushes after the first, each its time and velocity jump. */
    pushes?: readonly IPrepareDisturbanceSpanPush[];

    /** The policy's longest step, metres. */
    maximumStep: number;

    /** The policy's reaction time before a step, seconds; zero when absent. */
    reactionSeconds?: number;

    /** The floor's height, metres. */
    floor: number;
  }


  /** The prepared span. */
  export interface IPrepareDisturbanceSpanResult {
    /** Its branch points in time order. */
    branches: IPrepareDisturbanceSpanBranch[];

    /** The last recovery step's foot and footstep, if it steps. */
    footstep?: IPrepareDisturbanceSpanResultFootstep;

    /**
     * When the body returns to the physics, local seconds.
     *
     * The response has settled within `maxErrorToStanding` after its last
     * branch point, or falls.
     */
    end: number;

    /**
     * Read the response at a time, in any order.
     *
     * Before the push, the state just after it.
     *
     * @param t Local seconds.
     * @returns The response.
     */
    sample(t: number): IPrepareDisturbanceSpanSample;
  }


  /** A branch point of the span. */
  export interface IPrepareDisturbanceSpanBranch {
    /** What happens there. */
    kind: "push" | "trigger" | "touchdown" | "standing" | "end" | "fall";

    /** When, local seconds. */
    time: number;

    /** The stepping foot, at a trigger or touchdown. */
    bone?: string;
  }


  /** A planted foot. */
  export interface IPrepareDisturbanceSpanFoot {
    /** Its endpoint bone. */
    bone: string;

    /** Its side. */
    side: "left" | "right";

    /** Its sole frame, world x and z. */
    frame: IPrepareDisturbanceSpanFootFrame;

    /** Its contact outline in the sole frame. */
    polygon: IPrepareDisturbanceSpanFootPolygonItem[];

    /**
     * Its leg's reach, when known, metres.
     *
     * The hip's horizontal offset from the centre of mass, its height and the
     * chain length; a footstep stays within `√(L² - h²)` of the hip at
     * touchdown.
     */
    leg?: IPrepareDisturbanceSpanFootLeg;
  }


  /** The response at a time. */
  export interface IPrepareDisturbanceSpanSample {
    /** The walking state the time falls in. */
    phase: "double" | "single" | "toStanding" | "standing" | "after";

    /** Whether the controller's pivot is held on the support. */
    saturated: boolean;

    /** The capture point, world x and z, metres. */
    capture: IPrepareDisturbanceSpanSampleCapture;

    /** Its rate, metres per second. */
    captureVelocity: IPrepareDisturbanceSpanSampleCaptureVelocity;

    /** The centroidal moment pivot, world x and z, metres. */
    pivot: IPrepareDisturbanceSpanSamplePivot;

    /** The centre of mass, world metres, its height held from the push. */
    center: IAutoMovieVector3;

    /** Its velocity, metres per second, horizontal. */
    centerVelocity: IAutoMovieVector3;

    /** Each foot's endpoint on the floor, world metres, by bone. */
    feet: Record<string, IAutoMovieVector3>;

    /** The ground's reaction at the pivot, `m ω² (c - cmp)` and weight, N. */
    reaction: IPrepareDisturbanceSpanSampleReaction;

    /** Each planted foot's share of the reaction, by bone, summing to one. */
    loads: Record<string, number>;
  }


  /** A later push of the stated disturbance. */
  export interface IPrepareDisturbanceSpanPush {
    /** When, local seconds. */
    seconds: number;

    /** The centre of mass's velocity jump, metres per second. */
    velocity: IAutoMovieVector3;
  }


  /** The authored object of {@link IPrepareDisturbanceSpanInput}. */
  export interface IPrepareDisturbanceSpanInputAuthored {
    /** The authored capture point, world x and z, metres. */
    position: IPrepareDisturbanceSpanInputAuthoredPosition;
    /** Its horizontal velocity, metres per second. */
    velocity: IPrepareDisturbanceSpanInputAuthoredVelocity;
  }


  /** The footstep object of {@link IPrepareDisturbanceSpanResult}. */
  export interface IPrepareDisturbanceSpanResultFootstep {
    /** The endpoint bone of the stepping foot. */
    bone: string;
    /** The footstep, world x and z, metres. */
    position: IPrepareDisturbanceSpanResultFootstepPosition;
    /** Whether the footstep is within the policy's reach. */
    viable: boolean;
  }


  /** The frame object of {@link IPrepareDisturbanceSpanFoot}. */
  export interface IPrepareDisturbanceSpanFootFrame {
    /** The sole origin, world x and z. */
    origin: IPrepareDisturbanceSpanFootFrameOrigin;
    /** The sole forward direction, x and z. */
    forward: IPrepareDisturbanceSpanFootFrameForward;
  }


  /** One element of `polygon` of `IPrepareDisturbanceSpanFoot`. */
  export interface IPrepareDisturbanceSpanFootPolygonItem {
    /** The forward coordinate in the sole frame, metres. */
    x: number;
    /** The lateral coordinate in the sole frame, metres. */
    y: number;
  }


  /** The leg object of {@link IPrepareDisturbanceSpanFoot}. */
  export interface IPrepareDisturbanceSpanFootLeg {
    /** The hip anchor, horizontal world x and z. */
    hip: IPrepareDisturbanceSpanFootLegHip;
    /** The hip height over the floor, metres. */
    height: number;
    /** The leg chain length, metres. */
    length: number;
  }


  /** The capture object of {@link IPrepareDisturbanceSpanSample}. */
  export interface IPrepareDisturbanceSpanSampleCapture {
    /** The world x coordinate, metres. */
    x: number;
    /** The world z coordinate, metres. */
    z: number;
  }


  /** The captureVelocity object of {@link IPrepareDisturbanceSpanSample}. */
  export interface IPrepareDisturbanceSpanSampleCaptureVelocity {
    /** The world x velocity, metres per second. */
    x: number;
    /** The world z velocity, metres per second. */
    z: number;
  }


  /** The pivot object of {@link IPrepareDisturbanceSpanSample}. */
  export interface IPrepareDisturbanceSpanSamplePivot {
    /** The world x coordinate, metres. */
    x: number;
    /** The world z coordinate, metres. */
    z: number;
  }


  /** The reaction object of {@link IPrepareDisturbanceSpanSample}. */
  export interface IPrepareDisturbanceSpanSampleReaction {
    /** The point on the floor where the reaction acts, world metres. */
    point: IAutoMovieVector3;
    /** The ground's force, world newtons. */
    force: IAutoMovieVector3;
  }


  /** The authored capture point, world x and z, metres. */
  export interface IPrepareDisturbanceSpanInputAuthoredPosition {
    /** The world x coordinate, metres. */
    x: number;
    /** The world z coordinate, metres. */
    z: number;
  }


  /** The authored capture point's horizontal velocity, metres per second. */
  export interface IPrepareDisturbanceSpanInputAuthoredVelocity {
    /** The world x velocity, metres per second. */
    x: number;
    /** The world z velocity, metres per second. */
    z: number;
  }


  /** The recovery footstep, world x and z, metres. */
  export interface IPrepareDisturbanceSpanResultFootstepPosition {
    /** The world x coordinate, metres. */
    x: number;
    /** The world z coordinate, metres. */
    z: number;
  }


  /** The sole frame's origin, world x and z, metres. */
  export interface IPrepareDisturbanceSpanFootFrameOrigin {
    /** The world x coordinate, metres. */
    x: number;
    /** The world z coordinate, metres. */
    z: number;
  }


  /** The sole frame's horizontal forward direction, x and z. */
  export interface IPrepareDisturbanceSpanFootFrameForward {
    /** The x component. */
    x: number;
    /** The z component. */
    z: number;
  }


  /** The hip anchor, horizontal world x and z, metres. */
  export interface IPrepareDisturbanceSpanFootLegHip {
    /** The hip anchor's world x coordinate, metres. */
    x: number;
    /** The hip anchor's world z coordinate, metres. */
    z: number;
  }
}
