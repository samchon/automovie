import type { IFlowState } from "./IFlowState";

/** Give back everything a state of forward flow holds on the GPU. */
export function disposeFlowState(state: IFlowState): void {
  for (const { bodies, vertices } of state.targets) {
    bodies.dispose();
    vertices.dispose();
  }
  state.flow.dispose();
  for (const material of state.places.values()) material.dispose();
  state.places.clear();
  state.topologies.clear();
  state.pair.single.dispose();
  state.pair.double.dispose();
  state.table?.dispose();
  state.table = undefined;
  state.tableData = undefined;
  state.read = undefined;
}
