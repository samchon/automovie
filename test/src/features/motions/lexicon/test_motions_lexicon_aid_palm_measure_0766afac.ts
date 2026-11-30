import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import { humanAidWalkGrip } from "../../../../../packages/motions/src/lexicon/internal/humanAidWalkGrip";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

interface IPass {
  cpuMs: number;
  wrists: string;
}

async function pass(prepared: boolean, count: number): Promise<IPass> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const entry: IAutoMovieMotionHumanEntryState = motionActionContext(body, {}).entry;
  const bones: ReturnType<typeof poseBones> = poseBones(body, entry.pose);
  const free: IAutoMovieResolvedBone = bones.get("leftHand")!;
  const posture: IAutoMovieMotionHumanPosture = {
    ...entry.posture,
    limbs: {
      leftLeg: {
        point: { ...entry.feet.left.ankle, z: entry.feet.left.ankle.z + 0.03 },
        bend: bones.get("leftLowerLeg")!.worldPosition,
        rotation: entry.feet.left.rotation,
        planted: true,
      },
      rightLeg: {
        point: { ...entry.feet.right.ankle, z: entry.feet.right.ankle.z - 0.03 },
        bend: bones.get("rightLowerLeg")!.worldPosition,
        rotation: entry.feet.right.rotation,
        planted: true,
      },
    },
  };
  const needed: ReadonlySet<AutoMovieHumanoidBone> = new Set(["leftHand"]);
  const start: NodeJS.CpuUsage = process.cpuUsage();
  const read: ReturnType<typeof humanAidWalkGrip.preparePalm> =
    prepared
      ? humanAidWalkGrip.preparePalm(body, "left")
      : (base, arm) =>
          poseBones(
            body,
            resolveHumanPosture(body, {
              ...base,
              limbs: { ...base.limbs, leftArm: arm },
            }),
            undefined,
            needed,
          ).get("leftHand")!;
  const wrists: IAutoMovieResolvedBone[] = [];
  for (let index: number = 0; index < count; ++index) {
    const arm: IAutoMovieHumanLimbGoal = {
      point: { ...free.worldPosition, z: free.worldPosition.z + 0.015 + index * 0.0001 },
      bend: bones.get("leftLowerArm")!.worldPosition,
      rotation: free.worldRotation,
      planted: true,
    };
    wrists.push(read(posture, arm));
  }
  const elapsed: NodeJS.CpuUsage = process.cpuUsage(start);
  return { cpuMs: (elapsed.user + elapsed.system) / 1000, wrists: JSON.stringify(wrists.map(({worldPosition, worldRotation}) => [worldPosition, worldRotation])) };
}

/** Paired CPU measurement on the same stored posture and grip candidates. */
export async function test_motions_lexicon_aid_palm_measure_0766afac(): Promise<void> {
  await pass(false, 30);
  await pass(true, 30);
  for (const preparedFirst of [false, true, false]) {
    const first: IPass = await pass(preparedFirst, 160);
    const second: IPass = await pass(!preparedFirst, 160);
    if (first.wrists !== second.wrists) throw new Error("wrist frames differ");
    console.log(JSON.stringify({ coldMs: preparedFirst ? second.cpuMs : first.cpuMs, preparedMs: preparedFirst ? first.cpuMs : second.cpuMs, identicalWristFrames: 160 }));
  }
}
