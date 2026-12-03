import { AutoMovieEngineFluid } from "@automovie/engine";
import type {
  IAutoMovieFluidDomain,
  IAutoMovieFluidSpray,
  IAutoMovieFluidSprayParticle,
  IAutoMovieFluidSpraySample,
  IAutoMovieFluidState,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { fluidDomain } from "../internal/fluidFixtures";
import {
  namedFacts,
  nclose,
  throwsError,
  vclose,
} from "../internal/predicates";

const JET: IAutoMovieFluidSpray = {
  id: "jet",
  column: 1,
  row: 1,
  rate: 8,
  lifetime: 1,
  speed: 4,
  direction: { x: 0, y: 1, z: 0 },
  spread: 0,
  size: 0.1,
  seed: 42,
  maxParticles: 16,
  lodDistance: 10,
};

/**
 * Borrow the supplied emitter list in the original raised 4x4 flat-water
 * domain; its authored nozzle position and dyadic clock make the ballistic
 * expectation hand-computable.
 */
function misted(sprays: IAutoMovieFluidSpray[]): IAutoMovieFluidDomain {
  return fluidDomain({
    id: "jet-basin",
    grid: {
      columns: 4,
      rows: 4,
      cellX: 0.5,
      cellZ: 0.5,
      origin: { x: 2, y: 1, z: -3 },
    },
    solver: {
      fixedStepDuration: 0.015625,
      gravity: 8,
      drag: 0,
      dryDepth: 0,
      referenceDepth: 1,
      maxSteps: 5_000,
    },
    bed: new Array<number>(16).fill(0),
    depth: new Array<number>(16).fill(0.5),
    solid: new Array<boolean>(16).fill(false),
    sprays,
  });
}

/**
 * Observe CPU spray particles against the authored ballistic arc, selected
 * per-emitter cap and distance LOD, leaving the input water depths unchanged.
 *
 * The selected cap and LOD are observed before rendering; no GPU projection is
 * executed or compared here. The arc itself is hand-computable: with zero
 * spread the launch direction is exactly the declared axis, so particle `i` at
 * age `a` stands at `nozzle + (0, speed·a − ½·g·a², 0)`.
 *
 * With `rate = 8/s`, `lifetime = 1 s` and the sample taken at `t = 1 s`, the
 * live set is exactly the indices `1..8`: index 0 is precisely one lifetime old
 * and therefore dead, and index 8 was launched exactly now.
 *
 * Scenarios:
 *
 * 1. Eight particles are live, in ascending spawn order, and particle 6 stands at
 *    the hand-computed `y = 1.5 + 4·0.25 − 4·0.25² = 2.25` over the nozzle at
 *    the free surface, with the matching age ratio.
 * 2. The hard cap keeps the newest survivors: a cap of 3 yields exactly indices 6,
 *    7 and 8.
 * 3. Distance LOD thins deterministically: at 25 m with a 10 m LOD distance the
 *    stride is 3, so exactly indices 3 and 6 survive; a repeat preserves the
 *    particle count and positions with zero component tolerance.
 * 4. A spread jet still launches on the unit sphere: the ballistic term removed,
 *    every particle stands within `1e-9` of `speed · age` from the nozzle.
 * 5. Boundaries: a domain with no emitter samples nothing, a sample before the
 *    first lifetime has elapsed holds only the particles born so far, and the
 *    second declared emitter contributes eight particles.
 * 6. What cannot be sampled is refused rather than silently emptied: a state
 *    solved from another domain puts every nozzle at a free surface this
 *    lattice never had. A large camera distance thins hard and still returns.
 * 7. An emitter axis scaled by `1e200` or `1e-200`, whose squared length overflows
 *    or underflows, preserves the unit-axis particle count and positions within
 *    the vector predicate's `1e-6` component tolerance.
 * 8. Prepared reads match direct samples across seeks and camera distances.
 *    Two zero-age launches mark different cell centres. Returns own their
 *    particles, an empty domain returns none and a foreign state throws.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Samples seeded CPU spray and compares the public prepared reader and direct sampler with the same states and camera distances. Checks lifetime, ballistic positions, order, a per-emitter cap, LOD density, ownership and refusal.
 * @evidence contracts/development/testing.md#independent-expectations Authored birth windows, fixed-step times, nozzle centres, gravity and speed give ballistic expectations. Literal caps and near/far counts give budget controls. Exact prepared/direct comparisons also check seek invariance.
 * @evidence contracts/development/common.md#meaningful-documentation Seeded emission exercises ballistic motion, lifetime, count caps, distance thinning and replay. Prepared reads own their particles, empty and foreign states exercise boundaries, and extreme axis scales preserve the sampled trajectory.
 */
export function test_fluid_spray_budget(): void {
  const domain: ReturnType<typeof misted> = misted([JET]);
  const state: ReturnType<typeof AutoMovieEngineFluid.simulateFluidDomain> =
    AutoMovieEngineFluid.simulateFluidDomain(domain, 64);
  const sample: ReturnType<typeof AutoMovieEngineFluid.sampleFluidSpray> =
    AutoMovieEngineFluid.sampleFluidSpray({
      domain,
      state,
    });
  TestValidator.predicate(
    "the fixed-step sample time",
    (): boolean => Object.is(state.time, 1) && nclose(state.time, 1, 0),
  );
  TestValidator.predicate("the hand-computed ballistic position", (): boolean =>
    vclose(sample.particles[5].position, { x: 2.75, y: 2.25, z: -2.25 }),
  );
  TestValidator.predicate("the hand-computed age ratio", (): boolean =>
    nclose(sample.particles[5].ageRatio, 0.25),
  );
  TestValidator.predicate("the authored particle size", (): boolean =>
    nclose(sample.particles[5].size, 0.1),
  );
  TestValidator.predicate(
    "sampling leaves water depths unchanged",
    (): boolean =>
      state.depth.every(
        (value: number): boolean => value === 0.5 && nclose(value, 0.5, 0),
      ),
  );
  TestValidator.equals(
    "the live set is the ballistic arc the emitter declared",
    namedFacts([
      ["count", (): boolean => sample.particles.length === 8],
      [
        "ascending",
        (): boolean =>
          sample.particles.every(
            (particle: IAutoMovieFluidSprayParticle, at: number): boolean =>
              particle.index === at + 1,
          ),
      ],
      ["emitter", (): boolean => sample.particles[5].spray === "jet"],
      ["step", (): boolean => sample.step === 64],
    ]),
    {
      count: true,
      ascending: true,
      emitter: true,
      step: true,
    },
  );

  const capped: ReturnType<typeof AutoMovieEngineFluid.sampleFluidSpray> =
    AutoMovieEngineFluid.sampleFluidSpray({
      domain: misted([{ ...JET, maxParticles: 3 }]),
      state,
    });
  const thinnedDomain: ReturnType<typeof misted> = misted([JET]);
  const thinned: ReturnType<typeof AutoMovieEngineFluid.sampleFluidSpray> =
    AutoMovieEngineFluid.sampleFluidSpray({
      domain: thinnedDomain,
      state,
      cameraDistance: 25,
    });
  const thinnedAgain: ReturnType<typeof AutoMovieEngineFluid.sampleFluidSpray> =
    AutoMovieEngineFluid.sampleFluidSpray({
      domain: thinnedDomain,
      state,
      cameraDistance: 25,
    });
  TestValidator.predicate(
    "LOD positions repeat without dropping particles",
    (): boolean =>
      thinnedAgain.particles.length === thinned.particles.length &&
      thinnedAgain.particles.every(
        (particle: IAutoMovieFluidSprayParticle, at: number): boolean =>
          vclose(particle.position, thinned.particles[at].position, 0),
      ),
  );
  TestValidator.equals(
    "the engine, not the renderer, enforces the cap and the LOD",
    namedFacts([
      [
        "cap",
        (): boolean =>
          capped.particles
            .map(
              (particle: IAutoMovieFluidSprayParticle): number =>
                particle.index,
            )
            .join(",") === "6,7,8",
      ],
      [
        "lod",
        (): boolean =>
          thinned.particles
            .map(
              (particle: IAutoMovieFluidSprayParticle): number =>
                particle.index,
            )
            .join(",") === "3,6",
      ],
      [
        "negativeDistanceThinsNothing",
        (): boolean =>
          AutoMovieEngineFluid.sampleFluidSpray({
            domain,
            state,
            cameraDistance: -40,
          }).particles.length === 8,
      ],
    ]),
    {
      cap: true,
      lod: true,
      negativeDistanceThinsNothing: true,
    },
  );

  const spread: ReturnType<typeof AutoMovieEngineFluid.sampleFluidSpray> =
    AutoMovieEngineFluid.sampleFluidSpray({
      domain: misted([{ ...JET, spread: 0.75 }]),
      state,
    });
  TestValidator.predicate(
    "a spread jet still launches on the unit sphere",
    (): boolean =>
      spread.particles.length === sample.particles.length &&
      spread.particles.every(
        (particle: IAutoMovieFluidSprayParticle): boolean => {
          const age: number = particle.ageRatio;
          const dx: number = particle.position.x - 2.75;
          const dy: number = particle.position.y - 1.5 + 0.5 * 8 * age * age;
          const dz: number = particle.position.z + 2.25;
          return nclose(Math.sqrt(dx * dx + dy * dy + dz * dz), 4 * age, 1e-9);
        },
      ) &&
      spread.particles.some(
        (particle: IAutoMovieFluidSprayParticle): boolean =>
          particle.position.x !== 2.75,
      ),
  );

  const bare: ReturnType<typeof misted> = misted([]);
  const early: ReturnType<typeof AutoMovieEngineFluid.simulateFluidDomain> =
    AutoMovieEngineFluid.simulateFluidDomain(domain, 16);
  const twoEmitters: ReturnType<typeof misted> = misted([
    JET,
    { ...JET, id: "mist", column: 2, row: 2 },
  ]);
  TestValidator.equals(
    "the boundaries of the emitter budget",
    namedFacts([
      [
        "noEmitter",
        (): boolean =>
          AutoMovieEngineFluid.sampleFluidSpray({
            domain: bare,
            state: AutoMovieEngineFluid.simulateFluidDomain(bare, 64),
          }).particles.length === 0,
      ],
      [
        "beforeFirstLifetime",
        (): boolean =>
          AutoMovieEngineFluid.sampleFluidSpray({ domain, state: early })
            .particles.map(
              (particle: IAutoMovieFluidSprayParticle): number =>
                particle.index,
            )
            .join(",") === "0,1,2",
      ],
      [
        "twoEmitters",
        (): boolean =>
          AutoMovieEngineFluid.sampleFluidSpray({
            domain: twoEmitters,
            state,
          }).particles.filter(
            (particle: IAutoMovieFluidSprayParticle): boolean =>
              particle.spray === "mist",
          ).length === 8,
      ],
    ]),
    { noEmitter: true, beforeFirstLifetime: true, twoEmitters: true },
  );

  const foreign: ReturnType<typeof fluidDomain> = fluidDomain({
    id: "other-basin",
  });
  TestValidator.equals(
    "an unsamplable request is named, never answered with an empty jet",
    namedFacts([
      [
        "foreignState",
        (): boolean =>
          throwsError(
            (): ReturnType<typeof AutoMovieEngineFluid.sampleFluidSpray> =>
              AutoMovieEngineFluid.sampleFluidSpray({
                domain,
                state: AutoMovieEngineFluid.simulateFluidDomain(foreign, 0),
              }),
            ["jet-basin", "other-basin"],
          ),
      ],
      [
        // Stride 8 over the live indices 1..8 keeps exactly index 8: heavy
        // thinning still answers.
        "heavyThinning",
        (): boolean =>
          AutoMovieEngineFluid.sampleFluidSpray({
            domain,
            state,
            cameraDistance: 70,
          })
            .particles.map(
              (particle: IAutoMovieFluidSprayParticle): number =>
                particle.index,
            )
            .join(",") === "8",
      ],
    ]),
    {
      foreignState: true,
      heavyThinning: true,
    },
  );

  // An axis whose squared length overflows or underflows is still a direction:
  // compare both particle count and positions with the unit-axis sample.
  const unit: IAutoMovieFluidSprayParticle[] =
    AutoMovieEngineFluid.sampleFluidSpray({
      domain,
      state,
    }).particles;
  /**
   * Change only the positive Y-axis magnitude and sample against the original
   * valid state; the unit-axis sample is a scale-invariance twin, not a
   * random-distribution oracle.
   */
  function scaled(factor: number): IAutoMovieFluidSprayParticle[] {
    return AutoMovieEngineFluid.sampleFluidSpray({
      domain: misted([{ ...JET, direction: { x: 0, y: factor, z: 0 } }]),
      state: AutoMovieEngineFluid.simulateFluidDomain(misted([JET]), 64),
    }).particles;
  }
  const huge: IAutoMovieFluidSprayParticle[] = scaled(1e200);
  const tiny: IAutoMovieFluidSprayParticle[] = scaled(1e-200);
  TestValidator.predicate(
    "an enormous finite axis launches along its direction",
    (): boolean =>
      huge.length === unit.length &&
      huge.every(
        (particle: IAutoMovieFluidSprayParticle, at: number): boolean =>
          vclose(particle.position, unit[at]!.position),
      ),
  );
  TestValidator.predicate(
    "a tiny finite axis launches along its direction",
    (): boolean =>
      tiny.length === unit.length &&
      tiny.every(
        (particle: IAutoMovieFluidSprayParticle, at: number): boolean =>
          vclose(particle.position, unit[at]!.position),
      ),
  );

  verifyPreparedSpray();
}

/** Compare a prepared reader with direct samples across out-of-order reads. */
function verifyPreparedSpray(): void {
  const domain: IAutoMovieFluidDomain = misted([
    { ...JET, maxParticles: 3 },
    {
      ...JET,
      id: "mist",
      column: 2,
      row: 3,
      rate: 13,
      lifetime: 0.5,
      direction: { x: 2, y: -1, z: 4 },
      spread: 0.75,
      seed: 43,
      maxParticles: 2,
    },
  ]);
  const read: ReturnType<typeof AutoMovieEngineFluid.prepareFluidSpray> =
    AutoMovieEngineFluid.prepareFluidSpray(domain);
  const first: IAutoMovieFluidState =
    AutoMovieEngineFluid.simulateFluidDomain(domain, 0);
  const middle: IAutoMovieFluidState =
    AutoMovieEngineFluid.simulateFluidDomain(domain, 16);
  const late: IAutoMovieFluidState =
    AutoMovieEngineFluid.simulateFluidDomain(domain, 64);
  const launch: IAutoMovieFluidSpraySample = read(first);
  const replay: IAutoMovieFluidSpraySample = read(first);
  TestValidator.predicate(
    "zero-age launches start at the two authored centres in declaration order",
    launch.particles.length === 2 &&
      launch.particles[0]!.spray === "jet" &&
      launch.particles[1]!.spray === "mist" &&
      vclose(launch.particles[0]!.position, { x: 2.75, y: 1.5, z: -2.25 }, 0) &&
      vclose(launch.particles[1]!.position, { x: 3.25, y: 1.5, z: -1.25 }, 0) &&
      launch.particles.every(
        ({ index, ageRatio }): boolean => index === 0 && ageRatio === 0,
      ),
  );
  TestValidator.predicate(
    "repeat reads allocate their own particle lists and records",
    replay.particles !== launch.particles &&
      replay.particles[0] !== launch.particles[0] &&
      replay.particles[0]!.position !== launch.particles[0]!.position,
  );

  const seeks = [
    [late, undefined],
    [middle, -3],
    [late, 10],
    [first, 25],
    [late, undefined],
  ] as const;
  for (const [state, cameraDistance] of seeks) {
    const direct: IAutoMovieFluidSpraySample =
      AutoMovieEngineFluid.sampleFluidSpray({ domain, state, cameraDistance });
    const prepared: IAutoMovieFluidSpraySample = read(state, cameraDistance);
    TestValidator.predicate(
      `step ${state.step} at ${cameraDistance ?? 0} metres matches the one-off sample`,
      prepared.step === direct.step &&
        nclose(prepared.time, direct.time, 0) &&
        prepared.particles.length === direct.particles.length &&
        prepared.particles.every((particle, at): boolean => {
          const expected: IAutoMovieFluidSprayParticle = direct.particles[at]!;
          return (
            particle.spray === expected.spray &&
            particle.index === expected.index &&
            nclose(particle.size, expected.size, 0) &&
            nclose(particle.ageRatio, expected.ageRatio, 0) &&
            vclose(particle.position, expected.position, 0)
          );
        }),
    );
  }
  TestValidator.predicate(
    "the empty emitter list samples its same-domain state",
    AutoMovieEngineFluid.prepareFluidSpray(misted([]))(first).particles.length ===
      0,
  );
  TestValidator.predicate(
    "the reader names a foreign state domain",
    throwsError(() => read({ ...first, domain: "other-basin" }), [
      "jet-basin",
      "other-basin",
    ]),
  );
}
