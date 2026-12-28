# Notes for coding agents

- The product spec is [docs/spec.md](docs/spec.md): what to build, for whom and why. Work items cite it; read the sections they name.
- The project is built in milestones ([docs/roadmap.md](docs/roadmap.md)). Build only what your work item asks for; later milestones come later.
- Technology: TypeScript + Vite static site, 2D canvas for the game, HTML for buttons/title/result, Web Audio API for all sound (Karplus-Strong strings, synthesized drums); no assets. Don't add another framework unless a work item says so.
- Tests run with `npm test`. Every change adds tests for what it adds.
- Keep each change small and inside the paths its work item names.
- The spec's "Not in v1" list is out of scope.
