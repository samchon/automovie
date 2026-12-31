/** One sliding or sticking interval of a joint, in metres or radians and seconds. */
export interface IJointArc {
  readonly start: number;
  readonly end: number;
  readonly place: number;
  readonly speed: number;
  readonly acceleration: number;
  /** Stiffness and damping divided by generalized inertia. */
  readonly spring: number;
  readonly drag: number;
  readonly final: number;
  readonly rate: number;
  /** Signed load held by the friction grip at the end. */
  readonly friction: number;
}
