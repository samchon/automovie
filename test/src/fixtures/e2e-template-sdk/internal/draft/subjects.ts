import { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieRenderFilm,
  type AutoMovieRenderDrawSubjects,
  type IAutoMovieRenderFilm,
} from "@automovie/render";
import {
  AmbientLight,
  BoxGeometry,
  Color,
  DirectionalLight,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Scene,
} from "three";

const moving: IAutoMovieRenderFilm = {
  fps: 30,
  durationSeconds: 5,
  create: async () => {
    const compiler: AutoMovieCompiler = new AutoMovieCompiler();
    // Split the 3.25 radian turn so each arc follows the intended direction.
    const keys: number[] = [0, 2.5, 5];
    const clip: ReturnType<typeof compiler.motion.query.prepareClip> = compiler.motion.query.prepareClip({
      id: "traverse", name: "traverse", loop: "none", duration: 5,
      tracks: [
        {
          channel: { kind: "node", node: "actor", path: "translation" },
          interpolation: "linear",
          times: [0, 5], values: [0, 0.65, -5, 0, 0.65, 5],
        },
        {
          channel: { kind: "node", node: "actor", path: "rotation" },
          interpolation: "linear",
          times: keys,
          values: keys.flatMap((second: number): number[] => {
            const half: number = second * 0.65 / 2;
            return [0, Math.sin(half), 0, Math.cos(half)];
          }),
        },
      ],
    });
    compiler.close();
    if (!clip.success) throw new Error(JSON.stringify(clip.errors));
    const scene: Scene = new Scene();
    scene.background = new Color(0xf5f5f5);
    const camera: PerspectiveCamera = new PerspectiveCamera(42, 16 / 9, 0.03, 100);
    // Keep the entire ten-metre traverse in the fixed delivery view.
    camera.position.set(10, 2, 4);
    camera.lookAt(0, 0.65, 0);
    // The clay pass uses Lambert shading. Give the unlit side one third
    // of the face-on irradiance while beauty retains the actor's flat ink.
    const key: DirectionalLight = new DirectionalLight(0xffffff, 2 * Math.PI / 3);
    key.position.set(1, 2, 3);
    scene.add(new AmbientLight(0xffffff, Math.PI / 3), key);
    const body: BoxGeometry = new BoxGeometry(0.55, 1.3, 0.8);
    const ink: MeshBasicMaterial = new MeshBasicMaterial({ color: 0xd51e9d });
    const actor: Mesh = new Mesh(body, ink);
    actor.name = "actor";
    scene.add(actor);
    return {
      scene,
      camera,
      seek: (seconds: number): void => {
        const frame: ReturnType<typeof clip.value.read> = clip.value.read(seconds);
        if (!frame.success) throw new Error(JSON.stringify(frame.errors));
        for (const { channel, value } of frame.value) {
          if (channel.kind !== "node")
            throw new Error("Expected a node channel");
          if (channel.path === "translation") actor.position.fromArray(value);
          if (channel.path === "rotation") actor.quaternion.fromArray(value);
        }
      },
      dispose: (): void => {
        body.dispose();
        ink.dispose();
      },
    };
  },
};

/** A moving subject whose colour and authored motion identify it in decoded drafts. */
export const subjects: AutoMovieRenderDrawSubjects =
  AutoMovieRenderFilm.subjects({ moving });
