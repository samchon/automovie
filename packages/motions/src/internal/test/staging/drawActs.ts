import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type { IAutoMovieStagedMotion } from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";

import type { IPlayedActs } from "./IPlayedActs";
import { compileActs } from "./compileActs";

/** What is drawn of a staging, and what is wrong with it. */
interface IDrawnActs {
  readonly played: Required<IPlayedActs>;

  /** What is not as it was declared. Empty for a staging without a fault. */
  readonly errors: Extract<ReturnType<typeof compileActs>, { readonly success: false }>["errors"];

  /** What is told beside, although nothing declared is missed. */
  readonly warnings: NonNullable<ReturnType<typeof compileActs>["warnings"]>;
}

/** Compile acts as {@link compileActs} does and read what is drawn, also when something is wrong with it. */
export function drawActs(props: Parameters<typeof compileActs>[0]): IDrawnActs {
  const compiled = compileActs(props);
  if (compiled.value === null) assert.fail(JSON.stringify(compiled));
  const { motion, report }: { readonly motion: IAutoMovieStagedMotion; readonly report: IPlayedActs["report"] } = compiled.value;
  const player = AutoMovieKinematicsMotionPlaying.prepare({ motion });
  assert.ok(player.success);
  const pose: Required<IPlayedActs>["pose"] = (id, at, side = "right") => {
    const index: number = motion.bodies.findIndex((body) => body.id === id);
    const rig = motion.bodies[index]?.rig;
    assert.ok(rig !== undefined, `no body ${id}`);
    const reading = typeof at === "number" ? player.value.read({ second: at, side }) : at;
    const sample = reading.bodies[index];
    assert.ok(sample?.type === "present", `${id} is absent at ${reading.second}`);
    return (part) => {
      const on = rig.rig.sites?.find((site) => site.id === part)?.on;
      const link: number = part === null ? 0 : rig.links.findIndex((one) => one.id === (on?.id ?? part));
      assert.ok(link >= 0 && on?.type !== "loose", `${id} has no ${part}`);
      const [x = 0, y = 0, z = 0, qx = 0, qy = 0, qz = 0, qw = 1] = sample.frames.subarray(7 * link, 7 * link + 7);
      const frame = { position: { x, y, z }, rotation: { x: qx, y: qy, z: qz, w: qw } };
      return on === undefined ? frame : AutoMovieGeometryRigidTransform.prepareCompose(frame)(on.frame);
    };
  };
  const played: Required<IPlayedActs> = {
    motion, report, reader: player.value, pose,
    frame: (id, part, second, side) => pose(id, second, side)(part),
    second: (name) => {
      const found = motion.instants.find(({ statement }) => statement.path.join("/") === name)?.second;
      assert.ok(typeof found === "number", `${name} has no second`);
      return found;
    },
    value: (id, joint, second, axis, side = "right") => {
      const index: number = motion.bodies.findIndex((body) => body.id === id);
      const all = motion.bodies[index]?.rig.coordinates ?? [];
      const named = all.filter((coordinate) => coordinate.of === joint && (axis === undefined || coordinate.axis === axis));
      assert.equal(named.length, 1, `${id} has ${named.length} coordinates ${joint} ${axis ?? ""}`);
      const place: number = all.indexOf(named[0]!);
      const sample = player.value.read({ second, side }).bodies[index];
      assert.ok(sample?.type === "present", `${id} is absent at ${second}`);
      return sample.values[place] ?? assert.fail(joint);
    },
  };
  return { played, errors: compiled.success ? [] : compiled.errors, warnings: compiled.warnings ?? [] };
}
