/** Enforce the actual Rollup import graph, not just hidden navigation buttons. */
export function topologyBoundary(mode) {
  return {
    name: "honeyagent-topology-boundary",
    generateBundle() {
      if (mode !== "module-check") return;
      const forbidden = [...this.getModuleIds()].filter(
        (id) =>
          /\/features\/(deployment|attribution)\//.test(
            id.replaceAll("\\", "/"),
          ) || /\/domain\/deployment\.mjs/.test(id.replaceAll("\\", "/")),
      );
      if (forbidden.length)
        this.error(
          "Topology-only build imported optional modules:\n" +
            forbidden.join("\n"),
        );
    },
  };
}
