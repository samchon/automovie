import {
  AutoMovieEngineXpbdWorld,
  type AutoMovieEngineXpbdCollider,
} from "@automovie/engine";
import type { IAutoMoviePhysicalShape } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/**
 * A predicted wake offers both touching pairs in collider creation order.
 * The two spheres on the waking body share a center, and all the other bodies
 * are initially inactive. Each exact touch is one diameter away along Y.
 */
export function test_engine_physics_xpbd_broadphase_wake(): void {
  const origin = { x: 0, y: 0, z: 0 };
  const rotation = { x: 0, y: 0, z: 0, w: 1 };
  const shape: IAutoMoviePhysicalShape = {
    id: "sphere",
    material: "solid",
    kind: "sphere",
    radius: 0.25,
    transform: { position: origin, rotation },
  };
  const world: AutoMovieEngineXpbdWorld = new AutoMovieEngineXpbdWorld(origin);
  const place = (y: number): AutoMovieEngineXpbdCollider => {
    const body = world.createBody(false, {
      position: { x: 0, y, z: 0 },
      rotation,
    });
    body.setMass(1, origin, { x: 1, y: 1, z: 1 }, rotation);
    return world.createCollider(body, shape, 0, 0, true);
  };
  const first: AutoMovieEngineXpbdCollider = place(0.5);
  const separated: AutoMovieEngineXpbdCollider[] = Array.from(
    { length: 38 },
    (_, index: number): AutoMovieEngineXpbdCollider => place(index + 2),
  );
  const waking: AutoMovieEngineXpbdCollider = place(0);
  const second: AutoMovieEngineXpbdCollider = world.createCollider(
    waking.body,
    shape,
    0,
    0,
    true,
  );
  const last: AutoMovieEngineXpbdCollider = place(-0.5);
  const offered: [number, number][] = [];
  const step: (predicted?: () => void) => void = world.prepareStep((a, b) => {
    offered.push([a.handle, b.handle]);
    return a !== first;
  });
  step();
  TestValidator.equals("the inactive world offers no pairs", offered, []);
  step(() => {
    waking.body.setDynamic(true);
    waking.body.freezeInverseInertia();
  });
  TestValidator.equals("touching pairs offered after wake", offered, [
    [first.handle, waking.handle],
    [first.handle, second.handle],
    [waking.handle, last.handle],
    [second.handle, last.handle],
  ]);
  TestValidator.equals(
    "admitted sensor touches have zero gap and consecutive pair IDs",
    world.lastContacts().map(({ a, b, pair, detected }) => ({
      a: a.handle,
      b: b.handle,
      pair,
      detected,
    })),
    [
      { a: waking.handle, b: last.handle, pair: 0, detected: 0 },
      { a: second.handle, b: last.handle, pair: 1, detected: 0 },
    ],
  );
  TestValidator.equals(
    "sensor touches leave the waking pose fixed",
    waking.body.translation(),
    origin,
  );

  offered.length = 0;
  step(() => {
    waking.body.setDynamic(false);
    separated[0]!.body.setDynamic(true);
    separated[0]!.body.freezeInverseInertia();
  });
  TestValidator.equals(
    "the far-separated active body offers no pairs",
    offered,
    [],
  );
  TestValidator.equals(
    "separation clears the prior contacts",
    world.lastContacts(),
    [],
  );
}
