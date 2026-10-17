const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const checker = import("../../../scripts/check-architecture.mjs");
const base = "packages/workbench/src/";
test("feature boundaries reject cross-feature code, types, and composition backdoors", async () => {
  const { dependencyViolation: check } = await checker;
  assert.ok(
    check(
      base + "features/topology/ui/view.tsx",
      base + "features/deployment/model/data.ts",
    ),
  );
  assert.ok(check(base + "features/attribution/ui/view.tsx", base + "Shell.tsx"));
  assert.ok(
    check(
      base + "workspace/graph/GraphPanel.tsx",
      base + "features/deployment/model/data.ts",
    ),
  );
  assert.equal(
    check(base + "features/topology/ui/view.tsx", base + "workspace/contracts.ts"),
    null,
  );
  assert.ok(
    check(
      base + "workspace/extensions.ts",
      base + "features/deployment/useModule.tsx",
    ),
  );
  assert.ok(
    check(
      base + "workspace/extensions.ts",
      base + "features/deployment/model/data.ts",
    ),
  );
  assert.ok(check("packages/domain/network.mjs", "react"));
  assert.ok(check("packages/contracts/src/network.ts", base + "types.ts"));
  assert.ok(check(base + "features/deployment/state/useDeployment.ts", base + "features/deployment/ui/DeploymentInspector.tsx"));
  assert.ok(check(base + "features/deployment/model/data.ts", "react"));
  assert.ok(check(base + "task/state/storage.ts", base + "task/ui/TaskRail.tsx"));
  assert.ok(check(base + "workspace/mission/state/useMission.ts", base + "workspace/mission/ui/GraphScene.tsx"));
  assert.ok(check(base + "workspace/mission/model/types.ts", "react"));
  assert.ok(check(base + "workspace/mission/model/graph/scene.mjs", base + "platform/storage/mission-storage.mjs"));
  assert.ok(check(base + "platform/storage/mission-storage.mjs", base + "workspace/mission/state/useMission.ts"));
  assert.ok(check(base + "workspace/mission/ui/graph/GraphScene.tsx", base + "workspace/mission/ui/investigation/EventSequence.tsx"));
  assert.equal(check(base + "workspace/mission/ui/graph/GraphScene.tsx", base + "workspace/mission/ui/investigation/index.ts"),null);
  assert.ok(check('packages/domain/mission/execution/operations.mjs','packages/api-client/src/run-client.mjs'));
  assert.ok(check('packages/api-client/src/run-client.mjs','packages/domain/network/index.mjs'));
  assert.ok(check('packages/contracts/src/mission/session.ts','packages/domain/mission.mjs'));
  assert.ok(check('apps/desktop/services/credentials.cjs','apps/desktop/ipc/ai-handlers.cjs'));
});
test("feature CSS cannot escape its scope or define global animations", async () => {
  const { cssViolations: check } = await checker;
  assert.deepEqual(
    check(
      '@media(max-width:900px){[data-feature="analysis"] .card{color:red}} @keyframes attribution-pulse{from{opacity:0}to{opacity:1}}',
      "attribution",
    ),
    [],
  );
  for (const css of [
    ".card{color:red}",
    '[data-feature="analysis"] .card,body{color:red}',
    '[data-feature="analysis"] + .app-shell{color:red}',
    '[data-feature="deployment"] .card{color:red}',
    '@import "other.css";',
    "@keyframes pulse{from{opacity:0}}",
  ])
    assert.ok(check(css, "attribution").length, css);
});
test("AST checker follows aliases, re-exports, type imports and dynamic imports", async () => {
  const { checkArchitecture } = await checker;
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "honeyagent-boundary-"));
  const write = (name, text) => {
    const file = path.join(root, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
  };
  try {
    write(
      "tsconfig.json",
      JSON.stringify({
        compilerOptions: {
          moduleResolution: "Bundler",
          paths: { "@other": ["./" + base + "features/deployment/model/data.ts"] },
        },
      }),
    );
    write(
      base + "features/deployment/model/data.ts",
      "export const value=1; export type T=string;",
    );
    write(
      base + "features/topology/ui/view.ts",
      `export {value} from '@other';\nimport type {T} from '@other';\nconst load=()=>import('@other');`,
    );
    assert.equal(
      checkArchitecture(root).filter((e) =>
        e.includes("Feature implementation"),
      ).length,
      3,
    );
    write(
      base + "features/topology/ui/view.ts",
      `const name='@other'; const load=()=>import(name);`,
    );
    assert.ok(
      checkArchitecture(root).some((e) => e.includes("Computed imports")),
    );
    write(base + "LoosePanel.tsx", "export default function LoosePanel(){return null}");
    assert.ok(
      checkArchitecture(root).some((e) => e.includes("LoosePanel.tsx: Put shared code")),
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
