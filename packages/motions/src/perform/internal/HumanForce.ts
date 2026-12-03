import {
  AutoMovieEnginePhysics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanForceSite,
  IAutoMovieImpact,
  IAutoMovieImpactBodyState,
  IAutoMovieInteractionEvent,
  IAutoMovieMotionHumanForce,
  IAutoMovieMotionHumanForceSustainedInput,
  IAutoMovieMotionHumanImpulse,
  IAutoMovieMotionHumanSustainedForce,
  IAutoMovieMotionHumanSustainedForceValue,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * Forces on a performer as input to a performance: an impulse at an instant (a
 * blow, a shove, a hit) or a force sustained over a span (a load, a pull, a
 * braking support), each acting on a region or a point of a bone.
 *
 * Forces only inform the reactions a composition places, as layers never start
 * actions: a law reads the forces on its performer in its span through its
 * context (`IHumanActionContext.forces`), and the balance outcome of an impulse
 * is the engine's (`resolveBalanceOutcome`). A hit becomes an impulse
 * here and only here (`ofHit`), so a melee stop, a projectile and a blast reach
 * the body the same way.
 */
export namespace HumanForce {
  /*
   * A force with its site and sustained value under their tags.
   */
  export function prepare(
    input: IAutoMovieMotionHumanForce.IInput,
  ): IAutoMovieMotionHumanForce {
    const at: IAutoMovieHumanForceSite = prepareSite(input.at);
    if (input.kind === "impulse") return { ...input, at };
    return { ...input, at, force: prepareValue(input) };
  }

  /*
   * The tagged site of a force. A region name is the region shorthand and an
   * untagged bone point predates the tag.
   */
  export function prepareSite(
    input: IAutoMovieHumanForceSite.Input,
  ): IAutoMovieHumanForceSite {
    if (typeof input === "string") return { type: "region", region: input };
    if (input.type !== undefined) return input;
    return { type: "bone", bone: input.bone, point: input.point };
  }
  /*
   * The impulse a hit delivers to the struck person, the only conversion of a
   * hit record into a force (P1).
   *
   * A record carrying its own `impulse` (a blast) is taken unchanged. A record
   * with the striker's velocity after contact (`exit`, zero for a stick)
   * delivers the momentum the striker lost, `mass (velocity - exit)`. Otherwise
   * the two-mass normal impulse of the engine's `resolveImpact` is taken across
   * the struck surface's outward `normal`, the receiver as one body and the
   * striker as the other, with no restitution, the least the contact can
   * deliver, since the record names none.
   * Parameter hit: The hit record.
   * Parameter receiver: The struck person's mass and velocity.
   * Returns: The impulse on the struck person, or null for a record that names
   * no person, no velocity or no mass.
   */
  export function ofHit(
    hit: IAutoMovieInteractionEvent,
    receiver: IAutoMovieMotionHumanForce.IReceiver,
  ): IAutoMovieMotionHumanImpulse | null {
    if (hit.target === null) return null;
    const at: IAutoMovieHumanForceSite =
      hit.region === undefined
        ? {
            type: "bone",
            bone: hit.bone ?? "hips",
            point: { x: 0, y: 0, z: 0 },
          }
        : { type: "region", region: hit.region };
    function of(impulse: IAutoMovieVector3): IAutoMovieMotionHumanImpulse {
      return {
        kind: "impulse",
        subject: hit.target!,
        at,
        time: hit.time,
        impulse,
      };
    }
    if (hit.impulse !== undefined) return of(hit.impulse);
    if (hit.velocity === undefined || hit.mass === undefined) return null;
    if (hit.exit !== undefined)
      return of(
        AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.subtract(hit.velocity, hit.exit),
          hit.mass,
        ),
      );
    if (hit.normal === undefined) return null;
    const still: Pick<IAutoMovieImpactBodyState, OfHitStill> = {
      restitution: 0,
      hardness: 0,
      penetrability: 0,
    };
    const response: IAutoMovieImpact = AutoMovieEnginePhysics.resolveImpact(
      { mass: receiver.mass, velocity: receiver.velocity, ...still },
      { mass: hit.mass, velocity: hit.velocity, ...still },
      hit.normal,
    );

    // The engine's impulse acts along the normal on the striker; the
    // receiver takes its opposite.
    return of(AutoMovieEngineVector3.scale(response.impulse, -1));
  }

  /*
   * The forces on a person within a span: impulses at an instant inside it and
   * sustained forces that overlap it.
   * Parameter forces: Every force of the performance.
   * Parameter subject: The person.
   * Returns: The reader on a span, its start and end in film seconds, of the
   * forces, in the order given. The span holds its start and not its end: an
   * impulse at its start is in it, one at its end belongs to the span that
   * starts there. Equal endpoints read the sustained forces active at that
   * second, including one that starts there.
   */
  export function prepareWithin(
    forces: readonly IAutoMovieMotionHumanForce[],
    subject: string,
  ): (start: number, end: number) => IAutoMovieMotionHumanForce[] {
    const own: readonly IAutoMovieMotionHumanForce[] = forces.filter(
      (f: IAutoMovieMotionHumanForce): boolean => f.subject === subject,
    );
    return (start: number, end: number): IAutoMovieMotionHumanForce[] => {
      if (start === end)
        return own.filter(
          (f: IAutoMovieMotionHumanForce): boolean =>
            f.kind === "sustained" && f.start <= start && start < f.end,
        );
      return own.filter((f: IAutoMovieMotionHumanForce): boolean =>
        f.kind === "impulse"
          ? start <= f.time && f.time < end
          : start < f.end && f.start < end,
      );
    };
  }

  /*
   * A sustained force's value at a film second.
   * Parameter force: The force.
   * Returns: The reader of world newtons; zero outside its span.
   */
  export function prepareAt(
    force: IAutoMovieMotionHumanSustainedForce,
  ): (t: number) => IAutoMovieVector3 {
    const { start: start, end: end }: IAutoMovieMotionHumanSustainedForce = force;
    const value: IAutoMovieMotionHumanSustainedForceValue = force.force;
    const read: (t: number) => IAutoMovieVector3 =
      value.type === "rule"
        ? (t: number): IAutoMovieVector3 => value.read(t)
        : (): IAutoMovieVector3 => value.value;
    return (t: number): IAutoMovieVector3 =>
      start <= t && t < end ? read(t) : { x: 0, y: 0, z: 0 };
  }
}

/*
 * The tagged value of a sustained force. A bare rule of film time and a bare
 * vector are the shorthands; a vector declares no tag.
 */
function prepareValue(
  input: IAutoMovieMotionHumanForceSustainedInput,
): IAutoMovieMotionHumanSustainedForceValue {
  const value: IAutoMovieMotionHumanSustainedForce.IValueInput = input.force;
  if (typeof value === "function")
    return {
      type: "rule",
      read: (t: number): IAutoMovieVector3 => value.call(input, t),
    };
  return "type" in value ? value : { type: "constant", value };
}

/*
 * The alternatives of `OfHitStill`'s site.
 */
type OfHitStill = "restitution" | "hardness" | "penetrability";
