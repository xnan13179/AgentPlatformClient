import network from "../../../../domain/network/index.mjs";

/** Keep an online topology task's observed assets ahead of its older local demo snapshot. */
export function deploymentSourceSnapshot(savedSnapshot, binding) {
  if (!binding?.run ||
      (binding.run.plan?.executor === "demo" && !binding.run.topology?.batches?.length))
    return savedSnapshot;
  return network.infer(binding.run.topology?.raw ?? {
    version: 1,
    assets: [],
    label: "等待服务端资产观测",
  });
}
