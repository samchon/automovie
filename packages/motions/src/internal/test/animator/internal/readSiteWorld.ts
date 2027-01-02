import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSample,
} from "@automovie/interface";
import assert from "node:assert/strict";

/**
 * Independently reconstruct the world rigid transform of a body's root or declared site
 * from a sampled playback frame.
 */
export function readSiteWorld(
  motion: IAutoMovieStagedMotion,
  sample: IAutoMovieStagedSample,
  bodyId: string,
  siteId?: string,
): IAutoMovieRigidTransform {
  const bodyIndex: number = motion.bodies.findIndex((body) => body.id === bodyId);
  assert.ok(bodyIndex >= 0, `Missing body ${bodyId}`);
  const sampled = sample.bodies[bodyIndex];
  assert.ok(sampled?.type === "present", `Body ${bodyId} is not present at ${sample.second} s`);
  const { frames } = sampled;
  if (siteId === undefined) {
    return {
      position: { x: frames[0]!, y: frames[1]!, z: frames[2]! },
      rotation: { x: frames[3]!, y: frames[4]!, z: frames[5]!, w: frames[6]! },
    };
  }
  const rig = motion.bodies[bodyIndex]!.rig;
  const declaredSite = rig.rig.sites?.find((site) => site.id === siteId);
  assert.ok(declaredSite?.on.type === "link", `Missing link-mounted site ${bodyId}/${siteId}`);
  const linkIndex: number = rig.links.findIndex((link) => link.id === declaredSite.on.id);
  assert.ok(linkIndex >= 0, `Missing link ${declaredSite.on.id} on ${bodyId}`);
  const offset: number = 7 * linkIndex;
  const linkWorld: IAutoMovieRigidTransform = {
    position: { x: frames[offset]!, y: frames[offset + 1]!, z: frames[offset + 2]! },
    rotation: {
      x: frames[offset + 3]!,
      y: frames[offset + 4]!,
      z: frames[offset + 5]!,
      w: frames[offset + 6]!,
    },
  };
  return AutoMovieGeometryRigidTransform.prepareCompose(linkWorld)(declaredSite.on.frame);
}
