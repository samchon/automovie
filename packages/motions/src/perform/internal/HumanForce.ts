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
        seconds: hit.time,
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
   * Parameter from: Film seconds, start.
   * Parameter to: Film seconds, end.
   * Returns: The forces, in the order given.
   */
  export function within(
    forces: readonly IAutoMovieMotionHumanForce[],
    subject: string,
    from: number,
    to: number,
  ): IAutoMovieMotionHumanForce[] {
    return forces.filter(
      (f: IAutoMovieMotionHumanForce): boolean =>
        f.subject === subject &&
        (f.kind === "impulse"
          ? f.seconds >= from && f.seconds <= to
          : f.to >= from && f.from <= to),
    );
  }

  /*
   * A sustained force's value at a second.
   * Parameter force: The force.
   * Parameter seconds: Film seconds.
   * Returns: World newtons; zero outside its span.
   */
  export function at(
    force: IAutoMovieMotionHumanSustainedForce,
    seconds: number,
  ): IAutoMovieVector3 {
    if (seconds < force.from || seconds > force.to) return { x: 0, y: 0, z: 0 };
    return force.force.type === "rule"
      ? force.force.read(seconds)
      : force.force.value;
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
      read: (seconds: number): IAutoMovieVector3 => value.call(input, seconds),
    };
  return "type" in value ? value : { type: "constant", value };
}
/*
 * The alternatives of `OfHitStill`'s site.
 */
type OfHitStill = "restitution" | "hardness" | "penetrability";
