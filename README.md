# Secure GitHub Copilot agents

An interactive enterprise learning path for reducing the blast radius of
GitHub Copilot coding agents.

[Open the live site](https://guigui42.github.io/secure-copilot-agents/)

## What it covers

- Scoped GitHub App identities, Copilot SDK service authentication and
  fine-grained PAT policies.
- Managed and assisted permissions, policy refresh and local sandboxing.
- Content exclusions and untrusted-context or prompt-injection boundaries.
- MCP servers, connectors, plugin sources, hooks and browser access.
- Cloud firewalls, Agents secrets, automation triggers and Actions setup.
- Rulesets, Agent Merge, code review approvals, security scans and audit evidence.

The [control comparison](https://guigui42.github.io/secure-copilot-agents/#comparison)
keeps local CLI, the Copilot app, VS Code Agent Host, cloud sandboxes and GitHub
Actions side by side. The VS Code column covers the Copilot harness, not the
[deprecated Local harness](https://blog.github.com/changelog/2026-11-16-vs-code-retires-the-local-harness-in-february-2027/).
Choosing Cloud highlights both cloud environments. “Varies” means support or
the isolation mechanism differs across the selected environments. See
[managed settings by client](https://docs.github.com/en/enterprise-cloud@latest/copilot/reference/enterprise-administrators/enterprise-managed-settings#client-support-by-key).

The guide distinguishes hard security boundaries from approval gates,
conditional enforcement, behavioral guidance, and detective controls. Preview
and experimental features are labeled explicitly.

## Local development

Prerequisite: [Bun](https://bun.sh/) 1.3.11 or later.

```bash
bun install --frozen-lockfile
bun run dev
```

The Vite development server uses the GitHub Pages base path:

```text
http://localhost:5173/secure-copilot-agents/
```

## Validation

```bash
bun run lint
bun run test
bun run build
bunx playwright install chromium
bun run test:e2e
```

`bun run check` runs the complete local validation sequence.

## Content methodology

- Exact product behavior and availability come from current public GitHub Docs
  and the GitHub Changelog.
- GitHub Well-Architected guidance informs the layered enterprise model.
- Examples use neutral placeholders and contain no real organization, customer,
  repository, credential, or internal link.
- Controls are classified by strength so the site does not present hooks,
  instructions, domain filters, or telemetry as substitutes for authorization.
- The source index and verification date are visible in the application.

## Project structure

```text
src/content.ts             Source-backed modules, examples, and control data
src/components/            Interactive learning components
src/App.tsx                Page composition and audience/surface filtering
public/                    Crawl metadata, icons, and social sharing previews
e2e/site.spec.ts           Responsive and accessibility browser checks
.github/workflows/         CI and GitHub Pages deployment
```

## Deployment

Pushes to `main` build the static site with Bun and Vite, upload the `dist`
artifact, and deploy it through the protected `github-pages` environment.
GitHub Actions are pinned to commit SHAs and Dependabot proposes controlled
updates.

## Contributing

When a GitHub feature changes:

1. Update the applicable module, comparison rows and scenarios in `src/content.ts`.
2. Synchronize `verifiedDate`, `dateModified` in `index.html` and `lastmod` in `public/sitemap.xml`.
3. Add or replace the public source.
4. Run `bun run check`.

Do not add customer names, internal GitHub links, private roadmap information,
or credentials.

## License

[MIT](LICENSE)
