import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanPosture } from "../../posture/AutoMovieMotionHumanPosture";
import { prepareHumanFrameReader } from "./prepareHumanFrameReader";

const zero = { x: 0, y: 0, z: 0 };
const up = { x: 0, y: 1, z: 0 };
const forward = { x: 0, y: 0, z: 1 };
const left = { x: 1, y: 0, z: 0 };
const right = { x: -1, y: 0, z: 0 };
const half = Math.SQRT1_2;
const yaw = { x: 0, y: half, z: 0, w: half };
const wear: IAutoMovieRigidTransform = {
  position: { x: 0.03, y: -0.05, z: 0.08 },
  rotation: { x: 0, y: 0, z: half, w: half },
};
const plain: IAutoMovieMotionHumanProp = {
  subject: "glove",
  frame: { position: zero, rotation: yaw },
  points: {},
};
const glove: IAutoMovieMotionHumanProp = {
  ...plain,
  worn: { subject: "actor", bone: "rightHand", offset: wear },
};
const target = { type: "worn", prop: "glove" } as const;
const rotate = AutoMovieEngineQuaternion.rotateVector;
const body = humanFixtureBody("m-average");

function close(a: IAutoMovieVector3, b: IAutoMovieVector3): void {
  assert(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 1e-9);
}

function translateOn(
  resolved: IAutoMovieResolvedBone,
  local: IAutoMovieVector3,
): IAutoMovieVector3 {
  const point = rotate(resolved.worldRotation, local);
  return {
    x: resolved.worldPosition.x + point.x,
    y: resolved.worldPosition.y + point.y,
    z: resolved.worldPosition.z + point.z,
  };
}

async function acting() {
  const rig = await body;
  return motionActionContext(rig, {}, { subject: "actor", offset: 2 });
}

test("keeps the translated pocket on the displayed hand on shuffled reads", async (): Promise<void> => {
  const base = await acting();
  const neutral = base.entry.posture;
  const raised = {
    ...neutral,
    joints: {
      ...neutral.joints,
      rightUpperArm: [70, 20, 0] as const,
      rightLowerArm: [60, 0, 0] as const,
    },
  };
  function posture(t: number) {
    return t >= 0.5 ? raised : neutral;
  }
  const filmReads: number[] = [];
  const siteReads: number[] = [];
  let sites = 0;
  const context: IAutoMovieMotionHumanActionContext = {
    ...base,
    prop: () => ({
      prop: glove,
      frame(film) {
        filmReads.push(film);
        return { position: { x: film, y: 4, z: -2 }, rotation: yaw };
      },
      prepareSite(name) {
        assert.equal(name, "pocket");
        ++sites;
        return (film) => {
          siteReads.push(film);
          return {
            position: { x: film + 0.04, y: 4.02, z: -2.1 },
            rotation: { x: 0.5, y: 0.5, z: -0.5, w: 0.5 },
          };
        };
      },
    }),
  };
  const pocket = prepareHumanFrameReader(context, { ...target, site: "pocket" })(posture);
  const origin = prepareHumanFrameReader(context, target)(posture);
  const display = AutoMovieMotionHumanPosture.prepareDisplay(base.body);
  for (const second of [0.75, 0.25, 0.75]) {
    const bones = base.body.poseResolution.resolveMap(display(posture(second)));
    const hand = bones[AutoMovieEngineBoneIndex.rightHand];
    assert(hand);
    const worn = pocket.at(second);
    close(worn.position, translateOn(hand, { x: 0.01, y: 0.05, z: 0.12 }));
    close(rotate(worn.rotation, up), rotate(hand.worldRotation, forward));
    close(rotate(worn.rotation, forward), rotate(hand.worldRotation, left));
    const centre = origin.at(second);
    close(centre.position, translateOn(hand, wear.position));
    close(rotate(centre.rotation, up), rotate(hand.worldRotation, right));
  }
  assert.deepEqual(filmReads, [2.75, 2.25, 2.75]);
  assert.deepEqual(siteReads, filmReads);
  assert.equal(sites, 1);
});

test("wears the shield on the delayed captured partner rather than the actor", async (): Promise<void> => {
  const base = await acting();
  const index = AutoMovieEngineBoneIndex.leftLowerArm;
  const entry = base.body.poseResolution.resolveMap(base.entry.pose)[index];
  assert(entry);
  const seconds: number[] = [];
  const context: IAutoMovieMotionHumanActionContext = {
    ...base,
    performer(subject) {
      assert.equal(subject, "partner");
      return {
        body: base.body,
        root: () => ({ position: zero, yaw: 90 }),
        prepareBones: () => (film) => {
          seconds.push(film);
          const bones: (IAutoMovieResolvedBone | undefined)[] = [];
          bones[index] = {
            ...entry,
            worldPosition: { x: film, y: 1.5, z: -1 },
            worldRotation: yaw,
          };
          return bones;
        },
      };
    },
    prop: () => ({
      prop: {
        ...plain, subject: "shield",
        worn: { subject: "partner", bone: "leftLowerArm", offset: wear },
      },
      frame: () => plain.frame,
    }),
  };
  const shield = prepareHumanFrameReader(context, { type: "worn", prop: "shield" }, 1.25)();
  for (const [second, x] of [[0.75, 1.58], [0.25, 1.08], [0.75, 1.58]] as const) {
    const worn = shield.at(second);
    close(worn.position, { x, y: 1.45, z: -1.03 });
    close(rotate(worn.rotation, up), forward);
    close(rotate(worn.rotation, forward), left);
  }
  assert.deepEqual(seconds, [1.5, 1, 1.5]);
});

test("refuses competing film-time custody, missing wear and unnamed sites", async (): Promise<void> => {
  const base = await acting();
  const reader: IAutoMovieMotionHumanPropReader = {
    prop: glove,
    frame: () => plain.frame,
    holderAt: (film) => film === 2.5 ? { subject: "actor", side: "right" } : undefined,
    mountAt: (film) => film === 2.75 ? { prop: "rack", point: "hook" } : undefined,
  };
  const hand = base.body.poseResolution.resolveMap(base.entry.pose)[AutoMovieEngineBoneIndex.rightHand];
  assert(hand);
  const keep = prepareHumanFrameReader({ ...base, prop: () => reader }, target)();
  close(keep.at(0.25).position, translateOn(hand, wear.position));
  for (const second of [0.5, 0.75]) assert.throws(
    () => keep.at(second),
    (error) => error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "participant" && error.axis === "target.prop" && error.value === "glove",
  );
  const removed = prepareHumanFrameReader({
    ...base, prop: () => ({ ...reader, prop: plain }),
  }, target)();
  const missing = prepareHumanFrameReader({ ...base, prop: () => reader }, {
    ...target, site: "missing",
  })();
  assert.throws(() => removed.at(0.25), (error) =>
    error instanceof AutoMovieMotionHumanRefusal &&
    error.kind === "participant" && error.axis === "target.prop");
  assert.throws(() => missing.at(0.25), (error) =>
    error instanceof AutoMovieMotionHumanRefusal &&
    error.kind === "affordance" && error.axis === "target.site" && error.value === "missing");
});
