import type { IPlaygroundComposition, ISceneChainNames } from "@automovie/gallery";
import { MotionInventory, PlaygroundChain } from "@automovie/gallery/compute";

/** Read the action names the scene's displayed program prints. */
export namespace SceneChainNames {
  /** Resolve the laws the performed chains and their mutual parts call. */
  export function read(composition: IPlaygroundComposition): ISceneChainNames {
    const rows: ISceneChainNames["rows"] = Object.create(null);
    function add(name: string): void {
      const source: MotionInventory.ISource | undefined =
        MotionInventory.templates.get(name)?.source;
      if (source !== undefined) rows[name] = source;
    }
    function visit(action: IPlaygroundComposition.IAction): void {
      add(action.name);
      action.over?.forEach(visit);
    }
    for (const performer of composition.performers)
      performer.actions.forEach(visit);

    const mutuals = composition.mutuals.map((mutual) => {
      if (MotionInventory.mutual(mutual.name) === undefined) return null;
      const prepared = PlaygroundChain.parts(mutual, composition.objects ?? []);
      if (!prepared.success) return null;
      const parts = prepared.value;
      for (const { act } of parts) add(act.name);
      return parts.map(({ subject, id, role, act }) => ({
        subject,
        id,
        role,
        act: { name: act.name, params: mutual.params },
      }));
    });
    return { rows: { ...rows }, mutuals };
  }
}
