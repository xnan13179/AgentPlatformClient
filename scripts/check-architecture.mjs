import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import postcss from "postcss";

const normalize = (value) => value.replaceAll("\\", "/");
const featureOf = (file) =>
  normalize(file).match(/packages\/workbench\/src\/features\/([^/]+)\//)?.[1];
const composition = new Set([
  "packages/workbench/src/Shell.tsx",
  "packages/workbench/src/workspace/mission/MissionWorkspace.tsx",
]);

export function dependencyViolation(from, to) {
  from = normalize(from);
  to = normalize(to);
  if (/^(packages|apps)\//.test(from) && to.startsWith('tests/'))
    return 'Production code must not import synthetic test fixtures';
  const owner = featureOf(from),
    target = featureOf(to);
  const missionModule = file => file.match(/workspace\/mission\/ui\/([^/]+)\//)?.[1];
  const uiOwner = missionModule(from), uiTarget = missionModule(to);
  if (uiOwner && uiTarget && uiOwner !== uiTarget && uiTarget !== 'shared' && !to.endsWith('/index.ts'))
    return "Mission UI modules must use another module's public index";
  if (from.includes('/workspace/mission/model/') &&
      (/\/workspace\/mission\/state\//.test(to) || to.includes('/platform/') || to.startsWith('packages/api-client/')))
    return "Mission projections must not depend on state, persistence or transport";
  if (from.startsWith('packages/workbench/src/platform/') &&
      (/\/workspace\//.test(to) || /\/features\//.test(to) || composition.has(to)))
    return "Platform adapters must not depend on workspace or feature implementations";
  if (from.startsWith('packages/contracts/') && /^packages\/(domain|api-client)\//.test(to))
    return "Contracts must not depend on domain or transport implementations";
  if (from.startsWith('packages/domain/') && to.startsWith('packages/api-client/'))
    return "Domain rules must not depend on transport";
  if (from.startsWith('packages/api-client/') && to.startsWith('packages/domain/'))
    return "Transport must use contracts instead of domain implementations";
  if (from.startsWith('apps/desktop/services/') &&
      (to === 'electron' || /^apps\/desktop\/(ipc|window)\//.test(to) || to === 'apps/desktop/main.cjs'))
    return "Desktop services must not depend on IPC, windows or Electron globals";
  if (from.startsWith('packages/workbench/') && to.startsWith('apps/desktop/'))
    return "Renderer must use the runtime bridge instead of desktop implementations";
  if (/packages\/workbench\/src\/workspace\/mission\/(model|state)\//.test(from) &&
      (/\/workspace\/mission\/ui\//.test(to) || to.endsWith('/mission/styles.css') || composition.has(to)))
    return "Mission state and model must not depend on presentation or composition";
  if (from.includes('/workspace/mission/model/') && /^(react|react-dom)(\/|$)/.test(to))
    return "Mission model must not depend on React";
  const featureLogic = from.match(/packages\/workbench\/src\/features\/([^/]+)\/(model|state)\//)?.[1];
  if (from.includes("/features/") && from.includes("/model/") &&
      /^(react|react-dom)(\/|$)/.test(to))
    return "Feature model must not depend on React";
  if (featureLogic && (
    to.includes(`/features/${featureLogic}/ui/`) ||
    to === `packages/workbench/src/features/${featureLogic}/styles.css`
  ))
    return "Feature state and model must not depend on their UI or styles";
  if (from.includes("packages/workbench/src/task/state/") &&
      /packages\/workbench\/src\/task\/(ui|setup|progress)\//.test(to))
    return "Task state must not depend on task presentation";
  if (target && owner !== target) {
    return "Feature implementation may only be imported by its own module";
  }
  if (
    owner &&
    composition.has(to)
  )
    return "Features must not import the application composition layer";
  if (
    /^packages\/(domain|contracts|api-client)\//.test(from) &&
    (/^packages\/workbench\//.test(to) ||
      /^apps\//.test(to) ||
      /^(react|react-dom|electron)(\/|$)/.test(to))
  )
    return "Domain, contracts and transport must not depend on UI or desktop";
  return null;
}

export function cssViolations(text, feature, file = "styles.css") {
  const scope = `[data-feature="${feature === "attribution" ? "analysis" : feature}"]`;
  const errors = [],
    root = postcss.parse(text, { from: file });
  root.walkAtRules((rule) => {
    if (!["media", "supports", "container", "keyframes"].includes(rule.name))
      errors.push(`Unsupported feature at-rule @${rule.name}`);
    if (rule.name === "keyframes" && !rule.params.startsWith(`${feature}-`))
      errors.push("Feature animation names must have a module prefix");
  });
  root.walkRules((rule) => {
    if (rule.parent.type === "atrule" && rule.parent.name === "keyframes")
      return;
    for (const selector of postcss.list.comma(rule.selector)) {
      const suffix = selector.slice(scope.length);
      if (
        !selector.startsWith(scope) ||
        !/^\s+[^+~\s]/.test(suffix) ||
        suffix.includes("[data-feature") ||
        selector.includes(":global")
      )
        errors.push(`Unscoped feature selector: ${selector}`);
    }
  });
  return errors;
}

function filesIn(dir) {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((entry) =>
      entry.isDirectory()
        ? filesIn(path.join(dir, entry.name))
        : [path.join(dir, entry.name)],
    );
}
export function checkArchitecture(root) {
  const errors = [];
  const workbenchSource = path.join(root, "packages", "workbench", "src");
  const rootEntries = new Set([
    "ErrorBoundary.tsx", "runtime.ts", "Shell.tsx", "types.ts",
  ]);
  if (fs.existsSync(workbenchSource))
    for (const entry of fs.readdirSync(workbenchSource, { withFileTypes: true }))
      if (entry.isFile() && !rootEntries.has(entry.name))
        errors.push(`packages/workbench/src/${entry.name}: Put shared code in task, platform, settings, workspace or a feature`);
  const config = ts.readConfigFile(
    path.join(root, "tsconfig.json"),
    ts.sys.readFile,
  );
  if (config.error)
    throw new Error(
      ts.flattenDiagnosticMessageText(config.error.messageText, "\n"),
    );
  const options = ts.parseJsonConfigFileContent(
    config.config,
    ts.sys,
    root,
  ).options;
  const sources = ['packages', 'apps'].flatMap(directory => {
    const absolute = path.join(root, directory);
    return fs.existsSync(absolute) ? filesIn(absolute) : [];
  });
  for (const file of sources) {
    const relative = normalize(path.relative(root, file)),
      feature = featureOf(relative);
    if (file.endsWith(".css") && feature) {
      errors.push(
        ...cssViolations(fs.readFileSync(file, "utf8"), feature, relative).map(
          (e) => `${relative}: ${e}`,
        ),
      );
    }
    if (!/\.(?:[cm]?js|tsx?)$/.test(file)) continue;
    const source = ts.createSourceFile(
      file,
      fs.readFileSync(file, "utf8"),
      ts.ScriptTarget.Latest,
      true,
    );
    function inspect(node) {
      let spec;
      if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node))
        spec = node.moduleSpecifier;
      else if (
        ts.isImportEqualsDeclaration(node) &&
        ts.isExternalModuleReference(node.moduleReference)
      )
        spec = node.moduleReference.expression;
      else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument))
        spec = node.argument.literal;
      else if (
        ts.isCallExpression(node) &&
        (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
          (ts.isIdentifier(node.expression) &&
            node.expression.text === "require"))
      ) {
        spec = node.arguments[0];
        if (!spec || !ts.isStringLiteralLike(spec))
          errors.push(
            `${relative}: Computed imports cannot be boundary-checked; use a literal import`,
          );
      }
      if (spec && ts.isStringLiteralLike(spec)) {
        const resolved = ts.resolveModuleName(
          spec.text,
          file,
          options,
          ts.sys,
        ).resolvedModule;
        let target = resolved
          ? normalize(path.relative(root, resolved.resolvedFileName))
          : spec.text;
        if (spec.text.endsWith(".css") && spec.text.startsWith("."))
          target = normalize(
            path.relative(root, path.resolve(path.dirname(file), spec.text)),
          );
        if (target.includes("node_modules/")) target = spec.text;
        if (
          !resolved &&
          !spec.text.endsWith(".css") &&
          (spec.text.startsWith(".") || spec.text.startsWith("@honeyagent/"))
        )
          errors.push(`${relative}: Unresolved local import ${spec.text}`);
        const violation = dependencyViolation(relative, target);
        if (violation) errors.push(`${relative} → ${target}: ${violation}`);
      }
      ts.forEachChild(node, inspect);
    }
    inspect(source);
  }
  return errors;
}
if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const errors = checkArchitecture(
    path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."),
  );
  if (errors.length) {
    console.error(errors.join("\n"));
    process.exitCode = 1;
  } else
    console.log(
      "Architecture boundaries passed: feature imports, UI-independent layers and scoped feature styles.",
    );
}
