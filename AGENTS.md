# Client engineering boundaries

- This repository owns the Electron client. Keep server implementations in AgentPlatformServer and cross-project architecture in AgentPlatformDoc.
- apps/web is the renderer development entry; coordinate shared UI changes with AgentPlatformBrowser through versioned contracts/packages.
- Separate UI, domain rules, and transport. 2D/3D share graph data and selection.
- Distinguish local demo execution from scoped server TCP collection. Never report skipped or manually supplied results as tool-verified findings, or TCP responses as vulnerability verification.
- Preserve task records on recovery. Do not delete local data to hide errors.
- Never commit secrets, user datasets, dependencies, databases or binaries.
- Use synthetic fixtures; never run real network probes or deployments in ordinary tests.
- Run npm test and npm run build. Run npm run test:desktop for desktop interaction changes on Windows.
- Do not force-push or rewrite main. Preserve user changes and use the requested feature branch.
