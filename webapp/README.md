# KNIGHT – Interactive Terraform & DevSecOps Learning Platform

[![Live Demo](https://img.shields.io/badge/Live_Demo-KNIGHT_Platform-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://webapp-amber-nine.vercel.app)

**Live site:** https://webapp-amber-nine.vercel.app

A Next.js web application that teaches Terraform, Terragrunt and DevSecOps using
the KNIGHT repository's **real** infrastructure code. It lives in `webapp/` on the
`UI` branch and doesn't change anything outside this folder.

> **Everything here runs in the browser.** Terminal output, scanner results and
> pipeline runs are **simulations**, and the site labels them that way. Nothing
> deploys infrastructure or calls AWS, Azure or GitHub APIs.

## Pages

| Route | What it does |
| --- | --- |
| `/` | Dashboard: repository stats, the Terraform/Terragrunt/GitHub Actions overview, the toolchain inventory chart, cloud targets and improvement notes |
| `/terraform` | 15 Terraform commands with explanations, plus a stateful terminal simulator (init → plan → apply → state → destroy, workspaces, taint and more) |
| `/lifecycle` | The Design → Plan & Validate → Deploy lifecycle, animated, with each stage's tools |
| `/tools`, `/tools/[slug]` | 14 DevSecOps tools. Each has its own interactive demo and 10 sections: what it is, why to use it, install, commands, example, advantages, limitations, place in the workflow, GitHub Actions usage and repository status |
| `/workflows` | Workflow diagram for each tool, with failure, remediation and re-run loops plus command variations |
| `/pipeline` | End-to-end DevSecOps pipeline simulator: mandatory, optional and environment-specific stages, failure scenarios and the approval gate |
| `/compare` | Terraform vs Terragrunt using the repository's real files: architecture diagram, backend diff and a lines-of-config chart |
| `/github-actions` | The repository's two workflows plus hardened demonstration workflows (OIDC, scanners, approvals, Azure, drift detection) |
| `/repository` | File tree and viewer for the synced repository files |

Every content block carries a provenance badge:

- **Repo:** taken from the repository.
- **Docs:** from the repository's guides.
- **Demo:** a demonstration example that isn't in the repository.
- **Simulated:** generated in the browser.

## Tech stack

Next.js 16 (App Router, Turbopack), React 19, TypeScript 5.9, Tailwind CSS 4,
Framer Motion, Recharts and Lucide icons. Every page is statically prerendered.

## Run locally

Requires **Node.js 20.9 or later**.

```bash
cd webapp
npm install
npm run dev          # http://localhost:3000
```

| Script | Purpose |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint (flat config, `eslint .`) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run sync:repo` | Re-snapshot repository files into `data/generated/repo-files.ts` |

## Repository snapshot

Vercel builds with `webapp/` as the root directory, so files outside it aren't
available at build time. `scripts/sync-repo.mjs` copies the Terraform,
Terragrunt, workflow, pre-commit and script files the app displays into
`data/generated/repo-files.ts`. Before writing the snapshot, it strips any line
that looks like a credential: AWS access keys, private keys, GitHub tokens and
secret assignments.

Run `npm run sync:repo` from `webapp/` after infrastructure files change, then
commit the regenerated file.

## Project structure

```
webapp/
├── app/                 # routes (App Router)
├── components/
│   ├── layout/          # AppShell (sidebar, mobile drawer), search palette (Ctrl/Cmd+K)
│   ├── ui/              # Card, Badge, CodeBlock, CopyButton, Tabs, SourceBadge …
│   ├── terminal/        # Terraform terminal simulator + command explorer
│   ├── tools/           # tool explorer + one demo per tool (tools/demos/)
│   ├── diagrams/        # workflow diagrams
│   ├── pipeline/        # pipeline simulator
│   ├── compare/         # architecture diagram, backend diff, config chart
│   ├── gha/             # GitHub Actions explorer, OIDC flow
│   └── dashboard/       # dashboard chart
├── data/                # typed content (commands, tools, workflows, pipeline …)
│   └── generated/       # repository snapshot (generated – do not edit)
├── lib/                 # syntax highlighter, terraform simulator, search
├── hooks/               # useHash (URL-hash deep links)
└── scripts/sync-repo.mjs
```

## Deploying to Vercel

The project is ready for Vercel: `vercel.json` pins the framework and the
install and build commands. To create the project:

1. In Vercel, go to **Add New… → Project** and import `Kureti-Venkat-Nishit-Pvt/KNIGHT`.
2. Set **Root Directory** to `webapp`.
3. Leave **Framework Preset** as **Next.js**. Install and build commands come from `vercel.json` (`npm install`, `npm run build`); leave **Output Directory** at its default.
4. Leave **Node.js Version** at 20.x or later (Settings → Build and Deployment).
5. **Environment variables:** none are required. You can optionally set `NEXT_PUBLIC_REPO_URL` and `NEXT_PUBLIC_SOURCE_BRANCH` (see `.env.example`). Both are public values, not secrets.
6. Deploy. Then open **Settings → Environments → Production** (on older dashboards, **Settings → Git**) and set the **Production Branch** to `UI`.
7. Optional: to stop other branches from creating preview deployments, set **Settings → Git → Ignored Build Step** to the custom command `[ "$VERCEL_GIT_COMMIT_REF" != "UI" ]`. It exits 0, which skips the build, for every branch except `UI`.

The CLI does the same:

```bash
cd webapp
npx vercel link          # choose/create the project; root directory = webapp
npx vercel --prod
```

## Security notes

- The app needs no secrets or tokens, and none are stored or requested.
- Simulations are deterministic and run on the client. They never execute commands.
- `next.config.ts` sends `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, a strict referrer policy and a restrictive permissions policy, and disables the `X-Powered-By` header.
- The Gitleaks demo uses AWS's documented placeholder key (`AKIA…EXAMPLE`). The source assembles it at runtime so no secret-shaped literal is committed.
