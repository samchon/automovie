import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieProductionCheck } from "@automovie/interface";
import {
  AutoMovieRenderInspectionCamera,
  type IAutoMovieRenderFilm,
} from "@automovie/render";
import {
  BoxGeometry,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Scene,
} from "three";

const film: IAutoMovieRenderFilm = {
  fps: 24,
  durationSeconds: 1.5,
  width: 400,
  height: 400,
  create: async () => {
    const compiler: AutoMovieCompiler = new AutoMovieCompiler();
    const clip: ReturnType<typeof compiler.motion.query.prepareClip> = compiler.motion.query.prepareClip(
      {
        id: "obstruction",
        name: "obstruction",
        loop: "none",
        duration: 1.5,
        tracks: [
          {
            channel: {
              kind: "pointer",
              pointer: "/nodes/hoop.post/visible",
              valueType: "scalar",
            },
            interpolation: "step",
            times: [0, 1],
            values: [1, 0],
          },
        ],
      },
    );
    compiler.close();
    if (!clip.success) throw new Error(JSON.stringify(clip.errors));
    const scene: Scene = new Scene();
    const camera: PerspectiveCamera = new PerspectiveCamera(90, 1, 0.1, 100);
    const box: BoxGeometry = new BoxGeometry(1, 1, 1);
    const material: MeshBasicMaterial = new MeshBasicMaterial();
    const performer: Mesh = new Mesh(box, material);
    const post: Mesh = new Mesh(box, material);
    performer.name = "actor.hero";
    performer.position.z = -5;
    post.name = "hoop.post";
    post.position.z = -3;
    scene.add(performer, post);
    return {
      scene,
      camera,
      seek: (filmTime: number): void => {
        const frame: ReturnType<typeof clip.value.read> = clip.value.read(
          filmTime,
        );
        if (!frame.success) throw new Error(JSON.stringify(frame.errors));
        post.visible = frame.value[0]!.value[0] === 1;
      },
      inspectionCamera: () => ({
        targets: [{ path: performer.name, target: performer }],
      }),
      dispose: (): void => {
        box.dispose();
        material.dispose();
      },
    };
  },
};

/** Camera acceptance targets loaded by the installed check command. */
const cameraPrecheckTargets: readonly IAutoMovieProductionCheck[] = [
  {
    id: "court",
    checks: [
      {
        kind: "validate",
        id: "camera",
        title: "Keep the player visible",
        scope: "Wide shot",
        inputs: [],
        validate: () =>
          AutoMovieRenderInspectionCamera.precheckFilm("wide", film),
      },
    ],
    required: { staging: ["camera"] },
  },
];

export default cameraPrecheckTargets;
