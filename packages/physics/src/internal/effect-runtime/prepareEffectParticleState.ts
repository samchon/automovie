import {
  AutoMovieGeometryKeyframesOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  IAutoMovieCompiledEffect,
  IAutoMovieEffectRecipe,
} from "@automovie/interface";
import { AutoMoviePhysicsBallistic } from "../../services/AutoMoviePhysicsBallistic";

import type { IEffectParticleBlock } from "./IEffectParticleBlock";
import type { IEffectParticleState } from "./IEffectParticleState";
import { effectParticleBlock } from "./effectParticleBlock";
import { effectValueFromDomain } from "./effectValueFromDomain";
import { prepareEffectDomain } from "./prepareEffectDomain";

const prepareLerp = AutoMovieGeometryKeyframesOperations.prepareLerp;

/**
 * Bind a stream once, to tell whether one of its particles lives at a second,
 * and where it began. A particle that does not live answers `null`.
 */
export function prepareEffectParticleState(
  effect: IAutoMovieCompiledEffect,
): {
  read: (index: number, time: number) => IEffectParticleState | null;
  birth: (index: number) => number;
  duration: (index: number) => number;
} {
  const recipe: IAutoMovieEffectRecipe = effect.recipe;
  const ballistic: IAutoMovieEffectRecipe["motion"]["ballistic"] =
    recipe.motion.ballistic;
  const retainsStains: boolean = ballistic?.retainStains === true;
  const burst: number = recipe.emission.burst;
  const invRate: number = 1 / recipe.emission.rate;
  const seed: number = effect.seed;
  const start: number = effect.start;
  const minLife: number = recipe.particle.lifetime.min;
  const maxLife: number = recipe.particle.lifetime.max;
  const constantLife: boolean = minLife === maxLife;
  const lifetimeAt: (u: number) => number = prepareLerp(minLife, maxLife);
  const minX: number = effect.bounds.min.x;
  const maxX: number = effect.bounds.max.x;
  const constantX: boolean = minX === maxX;
  const xAt: (u: number) => number = prepareLerp(minX, maxX);
  const minY: number = effect.bounds.min.y;
  const maxY: number = effect.bounds.max.y;
  const constantY: boolean = minY === maxY;
  const yAt: (u: number) => number = prepareLerp(minY, maxY);
  const minZ: number = effect.bounds.min.z;
  const maxZ: number = effect.bounds.max.z;
  const constantZ: boolean = minZ === maxZ;
  const zAt: (u: number) => number = prepareLerp(minZ, maxZ);
  const spread = ballistic?.velocitySpread;
  const windX: number = recipe.motion.wind.x;
  const windY: number = recipe.motion.wind.y + recipe.motion.rise;
  const windZ: number = recipe.motion.wind.z;
  const turbulence: number = recipe.motion.turbulence;

  // Pre-mix per-domain seed states once per stream instead of repeating mixSeed(seed, domain) per particle.
  const lifeDomain: number = prepareEffectDomain(seed, 0x6c696665);
  const posXDomain: number = prepareEffectDomain(seed, 0x706f7358);
  const posYDomain: number = prepareEffectDomain(seed, 0x706f7359);
  const posZDomain: number = prepareEffectDomain(seed, 0x706f735a);
  const turbDomain: number = prepareEffectDomain(seed, 0x74757262);
  const speedDomain: number = prepareEffectDomain(seed, 0x73706565);
  const spreadXDomain: number = prepareEffectDomain(seed, 0x76737078);
  const spreadYDomain: number = prepareEffectDomain(seed, 0x76737079);
  const spreadZDomain: number = prepareEffectDomain(seed, 0x7673707a);

  const blocks: Map<number, IEffectParticleBlock> = new Map();
  return { read, birth, duration };

  function birth(index: number): number {
    const regular: number = index - burst;
    return regular < 0 ? start : start + (regular + 1) * invRate;
  }

  function life(index: number): number {
    return constantLife ? minLife : lifetimeAt(effectValueFromDomain(lifeDomain, index));
  }

  function height(index: number): number {
    return constantY ? minY : yAt(effectValueFromDomain(posYDomain, index));
  }

  function vertical(index: number): number {
    return spread && spread.y !== 0
      ? windY + (effectValueFromDomain(spreadYDomain, index) * 2 - 1) * spread.y
      : windY;
  }

  // Neither horizontal turbulence nor the drawn appearance affects survival.
  function duration(index: number): number {
    const lifetime: number = life(index);
    if (!ballistic || lifetime === 0) return lifetime;
    const landing = AutoMoviePhysicsBallistic.landingTime(
      height(index), vertical(index), ballistic.floor, ballistic.gravity,
    );
    if (landing >= lifetime) return lifetime;
    return retainsStains ? Infinity : landing;
  }

  function read(index: number, time: number): IEffectParticleState | null {
    const block: IEffectParticleBlock | undefined = effectParticleBlock(
      blocks,
      index,
    );
    const slot: number = block === undefined ? 0 : index - block.first;
    let spawnTime: number;
    let lifetime: number;
    const flag: number = block?.flags[slot] ?? 0;
    if (block !== undefined && flag !== 0) {
      spawnTime = block.spawns[slot]!;
      lifetime = block.lifetimes[slot]!;
    } else {
      spawnTime = birth(index);
      lifetime = life(index);
      if (block !== undefined) {
        block.spawns[slot] = spawnTime;
        block.lifetimes[slot] = lifetime;
        block.flags[slot] = 1;
      }
    }
    // The emission clock already admitted this index. Its reciprocal product
    // can round just beyond the birth tick, where its age is still zero.
    const age: number = Math.max(0, time - spawnTime);
    if (age >= lifetime && !retainsStains) return null;

    let ix: number;
    let iy: number;
    let iz: number;
    let vx: number;
    let vy: number;
    let vz: number;
    let landing: number;
    if (block !== undefined && flag === 2) {
      ix = block.posX[slot]!;
      iy = block.posY[slot]!;
      iz = block.posZ[slot]!;
      vx = block.velX[slot]!;
      vy = block.velY[slot]!;
      vz = block.velZ[slot]!;
      landing = block.landings[slot]!;
    } else {
      ix = constantX ? minX : xAt(effectValueFromDomain(posXDomain, index));
      iy = height(index);
      iz = constantZ ? minZ : zAt(effectValueFromDomain(posZDomain, index));
      if (turbulence !== 0) {
        const turbulenceAngle: number =
          effectValueFromDomain(turbDomain, index) * Math.PI * 2;
        const turbulenceSpeed: number =
          turbulence * effectValueFromDomain(speedDomain, index);
        vx = windX + AutoMovieGeometryMath.cos(turbulenceAngle) * turbulenceSpeed;
        vz = windZ + AutoMovieGeometryMath.sin(turbulenceAngle) * turbulenceSpeed;
      } else {
        vx = windX + 0;
        vz = windZ + 0;
      }
      vy = vertical(index);
      if (spread) {
        if (spread.x !== 0)
          vx += (effectValueFromDomain(spreadXDomain, index) * 2 - 1) * spread.x;
        if (spread.z !== 0)
          vz += (effectValueFromDomain(spreadZDomain, index) * 2 - 1) * spread.z;
      }
      landing = ballistic === undefined
        ? Infinity
        : AutoMoviePhysicsBallistic.landingTime(iy, vy, ballistic.floor, ballistic.gravity);
      if (block !== undefined) {
        block.posX[slot] = ix;
        block.posY[slot] = iy;
        block.posZ[slot] = iz;
        block.velX[slot] = vx;
        block.velY[slot] = vy;
        block.velZ[slot] = vz;
        block.landings[slot] = landing;
        block.flags[slot] = 2;
      }
    }
    const settled: boolean = age >= landing;
    // Retention preserves a stain formed by a live particle. An airborne
    // particle that expired before landing cannot reappear on a later seek.
    if (age >= lifetime && (landing >= lifetime || !settled)) return null;
    if (settled && !retainsStains) return null;
    return {
      age,
      lifetime,
      initial: { x: ix, y: iy, z: iz },
      velocity: { x: vx, y: vy, z: vz },
      landing,
      settled,
    };
  }
}
