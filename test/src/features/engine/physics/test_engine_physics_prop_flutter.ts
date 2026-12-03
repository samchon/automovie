import { AutoMovieEnginePhysicalProp } from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";

/**
 * Pins thin-plate descent, relative wind, and the landing event.
 *
 * Scenarios:
 * 1. A broadside plate follows the added-mass and quadratic drag solution.
 * 2. Launch with spin and observe the predicted rotational lift at release.
 * 3. A dense plate turns its broad face over before touching the ground.
 * 4. An initially intersecting plate or a nonhorizontal span is refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes the expected descent, release lift, visible turn, and refusal conditions.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public flutter kernel and reads its pose, rates, landing, and refusals directly.
 * @evidence contracts/development/testing.md#independent-expectations Uses the closed-form broadside fall, circulation at release, a broad-face inversion before ground, and the declared clearance and tilt limits.
 */
export function test_engine_physics_prop_flutter(): void {
  const props: AutoMovieEnginePhysicalProp.IFlutter = {
    chord: 0.2,
    thickness: 0.002,
    density: 350,
    from: {
      position: { x: 0, y: 1.5, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    velocity: { x: 0.4, y: 0, z: 0.2 },
    spin: 0,
    start: 6,
    ground: 0.3,
    wind: (): IAutoMovieVector3 => ({ x: 0.4, y: 0, z: 0 }),
  };
  const result: ReturnType<typeof AutoMovieEnginePhysicalProp.flutter> =
    AutoMovieEnginePhysicalProp.flutter(props);
  if (!result.success) throw new Error(result.fix);
  const plan: AutoMovieEnginePhysicalProp.IFlutterPlan = result.value;
  const air: number = 1.225;
  const chord: number = 0.2;
  const mass: number = 350 * 0.002 * chord;
  const effectiveMass: number = mass + Math.PI * air * chord ** 2 / 4;
  const load: number = (350 - air) * 0.002 * chord * 9.80665;
  const drag: number = air * chord;
  const terminal: number = Math.sqrt(load / drag);
  const response: number = Math.sqrt(load * drag) / effectiveMass;
  const flight: number = Math.acosh(Math.exp(drag * 1.199 / effectiveMass)) / response;
  TestValidator.predicate("steady broadside pitch", plan.regime === "steady");
  TestValidator.predicate(
    "first crossing of plate thickness",
    nclose(plan.landing, 6 + flight, 1e-5),
  );
  TestValidator.predicate("landing instant", plan.instants.length === 1 &&
    plan.instants[0]?.label === "landing" && plan.instants[0]?.time === plan.landing);
  for (const elapsed of [0.41, 0.03, 0.2, 0, 0.41]) {
    const sample: ReturnType<typeof plan.at> = plan.at(6 + elapsed);
    const hyperbolic: number = Math.cosh(response * elapsed);
    const point: IAutoMovieVector3 = sample.transform.position;
    TestValidator.predicate(
      "downward position",
      nclose(point.y, 1.5 - effectiveMass / drag * Math.log(hyperbolic), 1e-5),
    );
    TestValidator.predicate(
      "downward speed",
      nclose(sample.velocity.y, -terminal * Math.tanh(response * elapsed), 1e-5),
    );
    TestValidator.predicate(
      "downward acceleration",
      nclose(
        sample.acceleration.y,
        -load / effectiveMass / hyperbolic ** 2,
        1e-4,
      ),
    );
    TestValidator.predicate(
      "coasting translation",
      nclose(point.x, 0.4 * elapsed, 1e-9) && nclose(point.z, 0.2 * elapsed, 1e-9),
    );
  }
  TestValidator.predicate("flat landing hold", nclose(plan.at(plan.landing + 1).transform.position.y, 0.301, 1e-9) &&
    nclose(plan.at(plan.landing).velocity.y, 0, 1e-9));

  const spinning: ReturnType<typeof AutoMovieEnginePhysicalProp.flutter> =
    AutoMovieEnginePhysicalProp.flutter({
      ...props,
      spin: 180,
      velocity: { x: 0.4, y: -0.5, z: 0 },
    });
  if (!spinning.success) throw new Error(spinning.fix);
  const release: ReturnType<typeof plan.at> = spinning.value.at(6);
  const addedChord: number = Math.PI * air * 0.002 ** 2 / 4;
  const addedFace: number = effectiveMass - mass;
  const circulation: number = 1.1 * chord ** 2 * Math.PI / 2;
  const horizontal: number = ((addedFace - addedChord) * Math.PI - air * circulation) * -0.5 / (mass + addedChord);
  TestValidator.predicate(
    "rotational lift and added-mass coupling",
    nclose(release.acceleration.x, horizontal, 1e-8),
  );
  TestValidator.predicate(
    "release pitch rate",
    nclose(release.angularVelocity.z, Math.PI, 1e-9),
  );

  const tumbling: ReturnType<typeof AutoMovieEnginePhysicalProp.flutter> =
    AutoMovieEnginePhysicalProp.flutter({
      ...props,
      density: 19_300,
      thickness: 0.005,
      spin: 720,
    });
  if (!tumbling.success) throw new Error(tumbling.fix);
  // Two turns per second invert the broad face near one quarter second.
  // A dense plate keeps turning through this point despite air resistance.
  const inversion: number = props.start + 0.27;
  const turned: ReturnType<typeof plan.at> = tumbling.value.at(inversion);
  const q: IAutoMovieQuaternion = turned.transform.rotation;
  TestValidator.predicate(
    "the plate turns over while falling",
    tumbling.value.landing > inversion &&
      turned.velocity.y < 0 &&
      turned.angularVelocity.z > 0 &&
      1 - 2 * (q.x ** 2 + q.z ** 2) < -0.9 &&
      tumbling.value.regime === "tumble",
  );

  const ground: ReturnType<typeof AutoMovieEnginePhysicalProp.flutter> =
    AutoMovieEnginePhysicalProp.flutter({ ...props, ground: 1.49901 });
  TestValidator.predicate(
    "cross section already intersects",
    !ground.success && ground.type === "ground" && ground.axis === "ground",
  );
  const half: number = Math.PI / 360 * 0.51;
  const tilted: ReturnType<typeof AutoMovieEnginePhysicalProp.flutter> =
    AutoMovieEnginePhysicalProp.flutter({
      ...props,
      from: {
        ...props.from,
        rotation: { x: Math.sin(half), y: 0, z: 0, w: Math.cos(half) },
      },
    });
  TestValidator.predicate(
    "span exceeds the angular threshold",
    !tilted.success && tilted.type === "tilt" && tilted.axis === "from.rotation",
  );
}
