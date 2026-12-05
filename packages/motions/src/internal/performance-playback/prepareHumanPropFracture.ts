import {
  AutoMovieEngineAir,
  AutoMovieEngineGravity,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import {
  type IAutoMovieInteractionEvent,
  type IAutoMovieMotionHumanObject,
  type IAutoMovieMotionHumanPropFracture,
  type IAutoMoviePhysicalShape,
  type IAutoMovieProjectile,
  type IAutoMovieProjectileState,
  type IAutoMovieRigidTransform,
  type IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Prepare one authored fracture from the performance's observed hit. Detached
 * pieces preserve their displayed orientation and fly under gravity until their
 * lowest collider point reaches the flat floor. The remainder continues on the
 * original prop carrier.
 */
export function prepareHumanPropFracture<
  Piece extends IAutoMovieMotionHumanObject.IModel,
>(
  request: IAutoMovieMotionHumanPropFracture.IRequest<Piece>,
  hit: IAutoMovieInteractionEvent,
  carrier: (t: number) => IAutoMovieRigidTransform,
): IAutoMovieMotionHumanPropFracture.IPlan<Piece> | null {
  const split: ReturnType<typeof request.model.broken> = request.model.broken(
    request.budget,
  );
  if (split === null) return null;

  const start: number = hit.time;
  const frame: IAutoMovieRigidTransform = carrier(start);
  const origin: IAutoMovieRigidTransform = {
    position: { ...frame.position },
    rotation: { ...frame.rotation },
  };
  const remainder: Piece | null = split.remainder;
  const contact: IAutoMovieInteractionEvent = {
    ...hit,
    id: `${hit.id}:fracture`,
    kind: "contact",
    source: "impactOutput",
  };
  const detached: IHumanPropFractureDetachedItem<Piece>[] = split.fragments.map(
    ({ id, archetype, velocity }: (typeof split.fragments)[number]) => ({
      fragment: id,
      model: archetype,
      at: prepareFlight(archetype, origin, velocity),
    }),
  );
  return {
    contact,
    at(
      t: number,
    ): readonly IAutoMovieMotionHumanPropFracture.IPlaced<Piece>[] | null {
      if (t < start) return null;

      const placed: IAutoMovieMotionHumanPropFracture.IPlaced<Piece>[] = [];
      if (remainder !== null)
        placed.push({
          fragment: null,
          model: remainder,
          frame: carrier(t),
        });
      for (const piece of detached)
        placed.push({
          fragment: piece.fragment,
          model: piece.model,
          frame: piece.at(t - start),
        });
      return placed;
    },
  };
}

/**
 * Prepare world gravity flight and the inelastic floor stop of one fragment.
 */
function prepareFlight(
  model: IAutoMovieMotionHumanObject.IModel,
  frame: IAutoMovieRigidTransform,
  localVelocity: IAutoMovieVector3,
): (t: number) => IAutoMovieRigidTransform {
  const shapes: readonly IAutoMoviePhysicalShape[] = model.shapes?.() ?? [];
  let height: number = Infinity;
  for (const shape of shapes)
    height = Math.min(
      height,
      AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape)(frame).min.y,
    );
  if (height < 0 || height === Infinity)
    throw new RangeError(
      "A departing fragment needs colliders on or above the floor at the fracture.",
    );

  const velocity: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    frame.rotation,
    localVelocity,
  );
  const projectile: IAutoMovieProjectile = {
    origin: frame.position,
    velocity,
    gravity: AutoMovieEngineGravity.DOWN,
  };

  // The positive root of h + vy*t - g*t²/2. Rationalize the descending
  // branch to avoid subtracting nearly equal speeds near the floor.
  const gravity: number = AutoMovieEngineGravity.STANDARD;
  const impactSpeed: number = Math.hypot(
    velocity.y,
    Math.sqrt(height) * Math.sqrt(2 * gravity),
  );
  const stop: number =
    velocity.y < 0
      ? height / (impactSpeed / 2 - velocity.y / 2)
      : velocity.y / gravity + impactSpeed / gravity;
  const fall: (t: number) => IAutoMovieProjectileState =
    AutoMovieEngineAir.prepareProjectile(projectile);
  const rest: IAutoMovieVector3 = {
    ...fall(stop).position,
    y: frame.position.y - height,
  };
  return (t: number): IAutoMovieRigidTransform => ({
    position: t < stop ? fall(t).position : { ...rest },
    rotation: { ...frame.rotation },
  });
}

interface IHumanPropFractureDetachedItem<
  Piece extends IAutoMovieMotionHumanObject.IModel,
> {
  fragment: string;
  model: Piece;
  at: (t: number) => IAutoMovieRigidTransform;
}
