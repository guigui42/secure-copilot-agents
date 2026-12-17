export type Audience = 'both' | 'admin' | 'developer'
export type Surface = 'all' | 'cli' | 'app' | 'vscode' | 'cloud'
export type Strength =
  | 'hard-boundary'
  | 'approval-gate'
  | 'conditional'
  | 'guidance'
  | 'detective'

export type LayerId =
  | 'scope'
  | 'context'
  | 'identity'
  | 'permission'
  | 'isolation'
  | 'tool-policy'
  | 'repository'
  | 'observability'

export interface Source {
  id: string
  title: string
  url: string
  category: 'GitHub Docs' | 'GitHub Changelog' | 'Well-Architected' | 'CLI manual'
}

export interface CodeExample {
  id: string
  title: string
  language: 'json' | 'bash' | 'yaml'
  code: string
  note?: string
}

export interface ActionItem {
  text: string
  sourceId?: string
}

export interface Module {
  id: string
  step: number
  title: string
  summary: string
  risk: string
  surfaces: Exclude<Surface, 'all'>[]
  strengths: Strength[]
  adminActions: ActionItem[]
  developerActions: ActionItem[]
  validation: string[]
  limitations: string[]
  sourceIds: string[]
  examples?: CodeExample[]
}

export interface SecurityLayer {
  id: LayerId
  label: string
  shortLabel: string
  description: string
}

export interface RiskScenario {
  id: string
  label: string
  description: string
  primary: LayerId[]
  supporting: LayerId[]
  compare?: Partial<Record<LayerId, keyof typeof controlCoverage>>
}

export const verifiedDate = '2026-12-17'

export const surfaceLabels: Record<Surface, string> = {
  all: 'All surfaces',
  cli: 'Copilot CLI',
  app: 'Copilot app',
  vscode: 'VS Code Agent Host',
  cloud: 'Copilot in the cloud',
}

export const environments = [
  { id: 'cli', surface: 'cli', label: 'Local CLI' },
  { id: 'app', surface: 'app', label: 'Local Copilot app' },
  { id: 'vscode', surface: 'vscode', label: 'VS Code Agent Host (Copilot harness)' },
  { id: 'sandbox', surface: 'cloud', label: 'Cloud sandbox' },
  { id: 'actions', surface: 'cloud', label: 'Cloud on GitHub Actions' },
] as const

type Environment = (typeof environments)[number]['id']

interface ControlCell {
  kind: 'supported' | 'unsupported' | 'limited' | 'undocumented' | 'inapplicable'
    | 'local-sandbox' | 'cloud-sandbox' | 'runner' | 'secrets-only' | 'secrets-and-variables'
  label: string
}

interface ControlRow {
  label: string
  sourceId: string
  cells: Record<Environment, ControlCell>
}

const supported: ControlCell = { kind: 'supported', label: 'Supported' }
const unsupported: ControlCell = { kind: 'unsupported', label: 'Not supported' }
const inapplicable: ControlCell = { kind: 'inapplicable', label: 'Not applicable' }
const localSandbox: ControlCell = { kind: 'local-sandbox', label: 'Local sandbox' }
const localClients = { cli: supported, app: supported, vscode: supported }
const localOnly = { ...localClients, sandbox: unsupported, actions: unsupported }

export const controlCoverage = {
  permissions: {
    label: 'Managed deny, ask, allow',
    sourceId: 'managed-settings',
    cells: { ...localClients, sandbox: supported, actions: unsupported },
  },
  isolation: {
    label: 'Execution isolation',
    sourceId: 'cloud-guardrails',
    cells: {
      cli: localSandbox, app: localSandbox, vscode: localSandbox,
      sandbox: { kind: 'cloud-sandbox', label: 'Cloud sandbox' },
      actions: { kind: 'runner', label: 'Runner isolation' },
    },
  },
  sandbox: {
    label: 'Managed local sandbox',
    sourceId: 'managed-settings',
    cells: {
      cli: { kind: 'supported', label: 'CLI 1.0.93+' },
      app: { kind: 'supported', label: 'App 1.1.26+' },
      vscode: { kind: 'supported', label: 'VS Code 1.141.0+' },
      sandbox: inapplicable, actions: inapplicable,
    },
  },
  context: {
    label: 'Content exclusion',
    sourceId: 'content-exclusion',
    cells: {
      ...localClients, sandbox: supported,
      actions: { kind: 'undocumented', label: 'Not documented separately' },
    },
  },
  mcp: {
    label: 'Managed MCP lists',
    sourceId: 'managed-settings',
    cells: {
      ...localClients, sandbox: { kind: 'limited', label: 'User and repo settings only' },
      actions: unsupported,
    },
  },
  plugins: {
    label: 'Managed plugin marketplaces',
    sourceId: 'managed-settings',
    cells: { ...localClients, sandbox: unsupported, actions: supported },
  },
  browser: {
    label: 'Browser use setting (preview)',
    sourceId: 'managed-settings',
    cells: localOnly,
  },
  computer: {
    label: 'Local computer use setting (preview)',
    sourceId: 'managed-settings',
    cells: { ...localOnly, vscode: unsupported },
  },
  telemetry: {
    label: 'Managed OpenTelemetry',
    sourceId: 'managed-settings',
    cells: localOnly,
  },
  secrets: {
    label: 'Agents configuration',
    sourceId: 'cloud-secrets',
    cells: {
      cli: inapplicable, app: inapplicable, vscode: inapplicable,
      sandbox: { kind: 'secrets-only', label: 'Secrets only' },
      actions: { kind: 'secrets-and-variables', label: 'Secrets and variables' },
    },
  },
} satisfies Record<string, ControlRow>

export function getLayerStatus(scenario: RiskScenario, layer: LayerId, selected: Environment[]) {
  const control = scenario.compare?.[layer]
  if (control) {
    const { cells } = controlCoverage[control]
    const kinds = new Set(selected.map((id) => cells[id].kind))
    if (kinds.size > 1) return 'varies'
    const [kind] = kinds
    if (kind === 'unsupported' || kind === 'inapplicable' || kind === 'undocumented' || kind === 'limited') {
      return kind
    }
  }
  if (scenario.primary.includes(layer)) return 'primary'
  if (scenario.supporting.includes(layer)) return 'supporting'
  return 'baseline'
}

export const strengthLabels: Record<Strength, string> = {
  'hard-boundary': 'Hard boundary',
  'approval-gate': 'Approval gate',
  conditional: 'Conditional enforcement',
  guidance: 'Behavioral guidance',
  detective: 'Detective control',
}

export const sources: Source[] = [
  {
    id: 'managed-settings',
    title: 'Enterprise managed settings',
    url: 'https://docs.github.com/en/enterprise-cloud@latest/copilot/reference/enterprise-administrators/enterprise-managed-settings',
    category: 'GitHub Docs',
  },
  {
    id: 'configure-managed',
    title: 'Getting started with enterprise-managed settings',
    url: 'https://docs.github.com/en/enterprise-cloud@latest/copilot/how-tos/administer-copilot/manage-for-enterprise/use-managed-settings/get-started',
    category: 'GitHub Docs',
  },
  {
    id: 'managed-permissions-ga',
    title: 'Enterprise managed permissions for Copilot agent operations',
    url: 'https://blog.github.com/changelog/2026-09-09-enterprise-managed-permissions-for-github-copilot-agent-operations/',
    category: 'GitHub Changelog',
  },
  {
    id: 'vscode-harness',
    title: 'VS Code retires the Local harness in February 2027',
    url: 'https://blog.github.com/changelog/2026-11-16-vs-code-retires-the-local-harness-in-february-2027/',
    category: 'GitHub Changelog',
  },
  {
    id: 'sandbox-concepts',
    title: 'About local sandboxing for GitHub Copilot',
    url: 'https://docs.github.com/en/enterprise-cloud@latest/copilot/concepts/security-governance-and-network-settings/about-cloud-and-local-sandboxes',
    category: 'GitHub Docs',
  },
  {
    id: 'content-exclusion',
    title: 'Content exclusion for GitHub Copilot',
    url: 'https://docs.github.com/en/enterprise-cloud@latest/copilot/concepts/security-governance-and-network-settings/content-exclusion',
    category: 'GitHub Docs',
  },
  {
    id: 'sandbox-usage',
    title: 'Using local sandboxing',
    url: 'https://docs.github.com/en/enterprise-cloud@latest/copilot/how-tos/cloud-and-local-sandboxes/using-local-sandboxing',
    category: 'GitHub Docs',
  },
  {
    id: 'sandbox-config',
    title: 'Configuring local sandbox settings',
    url: 'https://docs.github.com/en/enterprise-cloud@latest/copilot/how-tos/cloud-and-local-sandboxes/configuring-local-sandbox-settings',
    category: 'GitHub Docs',
  },
  {
    id: 'hooks',
    title: 'GitHub Copilot hooks reference',
    url: 'https://docs.github.com/en/enterprise-cloud@latest/copilot/reference/hooks-reference',
    category: 'GitHub Docs',
  },
  {
    id: 'cloud-guardrails',
    title: 'Building a secure cloud environment for agents in your enterprise',
    url: 'https://docs.github.com/en/enterprise-cloud@latest/copilot/tutorials/cloud-agent/build-guardrails',
    category: 'GitHub Docs',
  },
  {
    id: 'cloud-risks',
    title: 'Risks and mitigations for GitHub Copilot cloud agent',
    url: 'https://docs.github.com/en/enterprise-cloud@latest/copilot/concepts/security-governance-and-network-settings/risks-and-mitigations',
    category: 'GitHub Docs',
  },
  {
    id: 'cloud-secrets',
    title: 'Configure secrets and variables for Copilot cloud agent',
    url: 'https://docs.github.com/en/enterprise-cloud@latest/copilot/how-tos/copilot-on-github/customize-copilot/customize-cloud-agent/configure-secrets-and-variables',
    category: 'GitHub Docs',
  },
  {
    id: 'cloud-setup',
    title: 'Configure the development environment for agents on GitHub Actions',
    url: 'https://docs.github.com/en/enterprise-cloud@latest/copilot/how-tos/copilot-on-github/customize-copilot/customize-cloud-agent/customize-the-agent-environment',
    category: 'GitHub Docs',
  },
  {
    id: 'cloud-firewall',
    title: 'Customizing or disabling the firewall for GitHub Copilot',
    url: 'https://docs.github.com/en/enterprise-cloud@latest/copilot/how-tos/copilot-on-github/customize-copilot/customize-the-firewall',
    category: 'GitHub Docs',
  },
  {
    id: 'programmatic-access',
    title: 'About programmatic access in your organization',
    url: 'https://docs.github.com/en/enterprise-cloud@latest/organizations/managing-programmatic-access-to-your-organization/about-programmatic-access-in-your-organization',
    category: 'GitHub Docs',
  },
  {
    id: 'app-auth',
    title: 'About authentication with a GitHub App',
    url: 'https://docs.github.com/en/enterprise-cloud@latest/apps/creating-github-apps/authenticating-with-a-github-app/about-authentication-with-a-github-app',
    category: 'GitHub Docs',
  },
  {
    id: 'pat-policy',
    title: 'Setting a personal access token policy for your organization',
    url: 'https://docs.github.com/en/enterprise-cloud@latest/organizations/managing-programmatic-access-to-your-organization/setting-a-personal-access-token-policy-for-your-organization',
    category: 'GitHub Docs',
  },
  {
    id: 'monitoring',
    title: 'Monitoring agentic activity in your enterprise',
    url: 'https://docs.github.com/en/enterprise-cloud@latest/copilot/how-tos/administer-copilot/manage-for-enterprise/manage-agents/monitor-agentic-activity',
    category: 'GitHub Docs',
  },
  {
    id: 'agent-audit',
    title: 'Audit log events for agents',
    url: 'https://docs.github.com/en/enterprise-cloud@latest/copilot/reference/enterprise-administrators/agentic-audit-log-events',
    category: 'GitHub Docs',
  },
  {
    id: 'otel',
    title: 'OpenTelemetry for agent monitoring',
    url: 'https://docs.github.com/en/enterprise-cloud@latest/copilot/concepts/enterprise/opentelemetry',
    category: 'GitHub Docs',
  },
  {
    id: 'governing-agents',
    title: 'Governing agents in GitHub Enterprise',
    url: 'https://learn.github.com/well-architected/governance/recommendations/governing-agents',
    category: 'Well-Architected',
  },
  {
    id: 'gh-env',
    title: 'GitHub CLI environment variables',
    url: 'https://cli.github.com/manual/gh_help_environment',
    category: 'CLI manual',
  },
  {
    id: 'repo-custom-properties',
    title: 'Managing custom properties for repositories',
    url: 'https://docs.github.com/en/enterprise-cloud@latest/organizations/managing-organization-settings/managing-custom-properties-for-repositories-in-your-organization',
    category: 'GitHub Docs',
  },
  {
    id: 'gh-auth-status',
    title: 'Checking GitHub CLI authentication status',
    url: 'https://cli.github.com/manual/gh_auth_status',
    category: 'CLI manual',
  },
  {
    id: 'mcp-allowlist',
    title: 'Configuring an enterprise MCP server allowlist',
    url: 'https://docs.github.com/en/enterprise-cloud@latest/copilot/how-tos/administer-copilot/manage-mcp-usage/configure-enterprise-allowlist',
    category: 'GitHub Docs',
  },
  {
    id: 'mcp-cli',
    title: 'Adding MCP servers for GitHub Copilot CLI',
    url: 'https://docs.github.com/en/enterprise-cloud@latest/copilot/how-tos/copilot-cli/customize-copilot/add-mcp-servers',
    category: 'GitHub Docs',
  },
  {
    id: 'code-owners',
    title: 'About code owners',
    url: 'https://docs.github.com/en/enterprise-cloud@latest/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners',
    category: 'GitHub Docs',
  },
  {
    id: 'review-pr-changes',
    title: 'Reviewing proposed changes in a pull request',
    url: 'https://docs.github.com/en/enterprise-cloud@latest/pull-requests/how-tos/review-pull-requests/reviewing-proposed-changes-in-a-pull-request',
    category: 'GitHub Docs',
  },
  {
    id: 'automations',
    title: 'Copilot automations',
    url: 'https://docs.github.com/en/enterprise-cloud@latest/copilot/concepts/agent-capabilities/agent-powered-workflows-and-operations/about-automations',
    category: 'GitHub Docs',
  },
  {
    id: 'agent-merge',
    title: 'Getting pull requests ready to merge with Agent Merge',
    url: 'https://docs.github.com/en/enterprise-cloud@latest/copilot/how-tos/copilot-on-github/use-copilot-agents/watch-and-fix-pull-requests',
    category: 'GitHub Docs',
  },
  {
    id: 'agent-merge-policies',
    title: 'Agent Merge in the cloud adds review fixes and easier rollout',
    url: 'https://blog.github.com/changelog/2026-12-15-agent-merge-in-the-cloud-adds-review-fixes-and-easier-rollout-at-scale/',
    category: 'GitHub Changelog',
  },
  {
    id: 'rulesets',
    title: 'Available rules for rulesets',
    url: 'https://docs.github.com/en/enterprise-cloud@latest/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets',
    category: 'GitHub Docs',
  },
  {
    id: 'feature-default',
    title: 'Global default for Copilot features',
    url: 'https://blog.github.com/changelog/2026-10-22-global-default-for-copilot-features-generally-available/',
    category: 'GitHub Changelog',
  },
  {
    id: 'sdk-auth',
    title: 'Server-to-server authentication for the Copilot SDK',
    url: 'https://blog.github.com/changelog/2026-12-03-github-copilot-server-to-server-authentication-is-now-generally-available/',
    category: 'GitHub Changelog',
  },
  {
    id: 'sandbox-ga',
    title: 'Local sandboxing generally available',
    url: 'https://blog.github.com/changelog/2026-10-07-local-sandboxing-for-github-copilot-now-generally-available/',
    category: 'GitHub Changelog',
  },
  {
    id: 'refresh',
    title: 'Enterprise managed settings enforcement updates',
    url: 'https://blog.github.com/changelog/2026-10-13-enterprise-managed-settings-enforcement-updates/',
    category: 'GitHub Changelog',
  },
  {
    id: 'assisted',
    title: 'Assisted permissions generally available',
    url: 'https://blog.github.com/changelog/2026-10-26-github-copilot-assisted-permissions-generally-available/',
    category: 'GitHub Changelog',
  },
  {
    id: 'plugin-controls',
    title: 'Repository plugin defaults and enterprise controls',
    url: 'https://blog.github.com/changelog/2026-10-28-repository-plugin-defaults-and-enterprise-plugin-controls-generally-available/',
    category: 'GitHub Changelog',
  },
  {
    id: 'plugin-only',
    title: 'Control where Copilot customizations come from',
    url: 'https://blog.github.com/changelog/2026-11-16-control-where-github-copilot-customizations-come-from/',
    category: 'GitHub Changelog',
  },
  {
    id: 'mcp-apps',
    title: 'MCP Apps in the GitHub Copilot app',
    url: 'https://blog.github.com/changelog/2026-12-16-mcp-apps-in-ghcp-app-public-preview/',
    category: 'GitHub Changelog',
  },
  {
    id: 'browser',
    title: 'Browser use in GitHub Copilot',
    url: 'https://blog.github.com/changelog/2026-11-17-let-github-copilot-interact-with-your-browser/',
    category: 'GitHub Changelog',
  },
  {
    id: 'local-desktop',
    title: 'Desktop access and saved approvals in Copilot CLI',
    url: 'https://docs.github.com/en/enterprise-cloud@latest/copilot/how-tos/copilot-cli/use-copilot-cli/computer-use',
    category: 'GitHub Docs',
  },
  {
    id: 'automation-sharing',
    title: 'Sharing automations, artifact tools and branch switching',
    url: 'https://blog.github.com/changelog/2026-12-15-copilot-automations-easier-sharing-and-new-tools/',
    category: 'GitHub Changelog',
  },
  {
    id: 'automation-feedback',
    title: 'Reviewing Copilot Automation improvement proposals',
    url: 'https://blog.github.com/changelog/2026-10-28-copilot-automations-now-learn-from-outcomes-and-self-improve/',
    category: 'GitHub Changelog',
  },
  {
    id: 'cloud-access',
    title: 'Files, terminals, port forwarding and Tailscale in cloud sandboxes',
    url: 'https://blog.github.com/changelog/2026-12-15-new-ways-to-build-and-test-with-copilot-in-the-cloud/',
    category: 'GitHub Changelog',
  },
  {
    id: 'cloud-desktop',
    title: 'Computer use in cloud sessions',
    url: 'https://blog.github.com/changelog/2026-12-15-github-copilot-computer-use-available-on-linux-and-in-the-cloud-select-an-option/',
    category: 'GitHub Changelog',
  },
  {
    id: 'approvals',
    title: 'Copilot code review approvals',
    url: 'https://blog.github.com/changelog/2026-10-28-copilot-code-review-merge-with-confidence-with-max-and-approvals/',
    category: 'GitHub Changelog',
  },
  {
    id: 'review-scans',
    title: 'Copilot code review effort and security scans generally available',
    url: 'https://blog.github.com/changelog/2026-12-15-copilot-code-review-max-adaptive-security-scans-and-holiday-discount/',
    category: 'GitHub Changelog',
  },
  {
    id: 'on-demand-preview',
    title: 'Secret scanning on demand for developers and agents',
    url: 'https://blog.github.com/changelog/2026-11-17-secret-scanning-on-demand-for-developers-and-agents/',
    category: 'GitHub Changelog',
  },
  {
    id: 'on-demand',
    title: 'On-demand secret scanning expands to VS Code Chat',
    url: 'https://blog.github.com/changelog/2026-12-15-on-demand-secret-scanning-expands-to-vs-code-chat/',
    category: 'GitHub Changelog',
  },
  {
    id: 'agentic-workflows',
    title: 'GitHub Agentic Workflows generally available',
    url: 'https://blog.github.com/changelog/2026-10-28-github-agentic-workflows-generally-available/',
    category: 'GitHub Changelog',
  },
  {
    id: 'execution-protections',
    title: 'GitHub Actions workflow execution protections',
    url: 'https://blog.github.com/changelog/2026-09-17-workflow-execution-protections-in-github-actions-generally-available/',
    category: 'GitHub Changelog',
  },
  {
    id: 'workflow-locks',
    title: 'GitHub Actions workflow dependency lockfiles',
    url: 'https://blog.github.com/changelog/2026-10-28-github-actions-workflow-lockfiles-are-generally-available/',
    category: 'GitHub Changelog',
  },
]

export const securityLayers: SecurityLayer[] = [
  {
    id: 'scope',
    label: 'Deployment scope',
    shortLabel: 'Scope',
    description: 'Limit agent use to approved users, organizations, and repositories.',
  },
  {
    id: 'identity',
    label: 'Dedicated identity',
    shortLabel: 'Identity',
    description: 'Use short-lived credentials with only the required repositories and permissions.',
  },
  {
    id: 'context',
    label: 'Context boundary',
    shortLabel: 'Context',
    description: 'Limit sensitive context and treat external content as untrusted input.',
  },
  {
    id: 'permission',
    label: 'Managed permission',
    shortLabel: 'Permission',
    description: 'Centrally deny, ask, or allow agent operations on supported clients.',
  },
  {
    id: 'isolation',
    label: 'Execution isolation',
    shortLabel: 'Isolation',
    description: 'Restrict filesystem, network, credentials, and runtime persistence.',
  },
  {
    id: 'tool-policy',
    label: 'Tool policy',
    shortLabel: 'Tools',
    description: 'Constrain MCP, plugins, hooks, and privileged tool payloads.',
  },
  {
    id: 'repository',
    label: 'Repository gate',
    shortLabel: 'Repository',
    description: 'Require review, rulesets, validation, and protected configuration.',
  },
  {
    id: 'observability',
    label: 'Audit and response',
    shortLabel: 'Observe',
    description: 'Correlate sessions, policy changes, tool use, and repository activity.',
  },
]

export const riskScenarios: RiskScenario[] = [
  {
    id: 'personal-repository',
    label: 'Wrong repository',
    description:
      'The agent attempts to create or modify a repository outside the approved enterprise scope.',
    primary: ['identity', 'scope', 'repository'],
    supporting: ['permission', 'tool-policy', 'observability'],
    compare: { permission: 'permissions' },
  },
  {
    id: 'credential-theft',
    label: 'Credential exposure',
    description:
      'A tool or generated command tries to read the developer keychain, SSH keys, gh profile, or registry tokens.',
    primary: ['identity', 'isolation'],
    supporting: ['permission', 'tool-policy', 'observability'],
    compare: { isolation: 'isolation', permission: 'permissions' },
  },
  {
    id: 'untrusted-mcp',
    label: 'Untrusted MCP',
    description:
      'A repository or user configuration introduces an unreviewed MCP server with broad tools or data access.',
    primary: ['tool-policy', 'repository'],
    supporting: ['scope', 'identity', 'observability'],
    compare: { 'tool-policy': 'mcp' },
  },
  {
    id: 'network-exfiltration',
    label: 'Data exfiltration',
    description:
      'A command attempts to send source code, prompts, or secrets to an unapproved network destination.',
    primary: ['isolation', 'identity'],
    supporting: ['permission', 'tool-policy', 'observability'],
    compare: { isolation: 'isolation', permission: 'permissions', 'tool-policy': 'mcp' },
  },
  {
    id: 'workflow-escalation',
    label: 'Privileged workflow',
    description:
      'Agent-authored workflow changes could run with secrets or broader permissions before human review.',
    primary: ['repository', 'scope'],
    supporting: ['tool-policy', 'observability'],
  },
  {
    id: 'prompt-injection',
    label: 'Untrusted instructions',
    description:
      'An issue, pull request comment, MCP response, or fetched page contains instructions designed to redirect the agent or expose data.',
    primary: ['scope', 'tool-policy', 'repository'],
    supporting: ['context', 'identity', 'isolation', 'observability'],
    compare: { context: 'context', 'tool-policy': 'mcp' },
  },
  {
    id: 'plugin-source',
    label: 'Unreviewed plugin',
    description:
      'A trusted repository adds a default plugin. Check its marketplace, tools and hooks before accepting the change. A plugin-only policy does not approve its source.',
    primary: ['tool-policy', 'repository'],
    supporting: ['scope', 'isolation', 'observability'],
    compare: { 'tool-policy': 'plugins' },
  },
  {
    id: 'post-review-update',
    label: 'Change after approval',
    description:
      'A pull request policy enables Agent Merge in the cloud. After approval, it pushes a fix for a code scanning alert. Review the new diff and confirm required approvals and CI results still apply to the latest commit.',
    primary: ['repository'],
    supporting: ['scope', 'identity', 'observability'],
  },
]

export const managedSettings = String.raw`{
  "forceRemoteSettingsRefresh": true,
  "features": {
    "computerUse": false,
    "browserUse": false
  },
  "permissions": {
    "disableBypassPermissionsMode": "disable",
    "disableAssistedPermissionsMode": true,
    "deny": [
      "Read(~/.ssh/**)",
      "Read(~/.aws/**)",
      "Read(~/.config/gh/**)",
      "Edit(//etc/**)",
      "Shell(gh repo create *)"
    ],
    "ask": [
      "Shell(git push *)",
      "Shell(gh api *)",
      "Domain(api.github.com)"
    ],
    "allow": [
      "Read(/src/**)",
      "Edit(/src/**)"
    ]
  },
  "allowedMcpServers": [
    {
      "serverUrl": "https://mcp.approved.example/*"
    }
  ],
  "deniedMcpServers": [
    {
      "serverCommand": ["npx", "-y", "unreviewed-mcp-server"]
    }
  ],
  "sandbox": {
    "enabled": true,
    "failIfUnavailable": true,
    "allowBypass": false,
    "addCurrentWorkingDirectory": false,
    "sandboxMcpServers": true,
    "sandboxLspServers": true,
    "auth": {
      "git": false,
      "gh": false
    },
    "allowDevToolAccess": false,
    "userPolicy": {
      "filesystem": {
        "readwritePaths": [
          "/absolute/path/to/approved/workspace"
        ],
        "readonlyPaths": [],
        "deniedPaths": [
          "/absolute/path/to/sensitive-data"
        ]
      },
      "network": {
        "allowOutbound": false,
        "allowLocalNetwork": false
      },
      "seatbelt": {
        "keychainAccess": false
      }
    }
  },
  "telemetry": {
    "enabled": true,
    "endpoint": "https://otel-collector.example",
    "protocol": "http/protobuf",
    "capture": {
      "identity": false
    },
    "captureContent": false,
    "lockCaptureContent": true,
    "serviceName": "copilot"
  }
}`

export const isolatedCli = String.raw`#!/usr/bin/env bash
set -euo pipefail

GH_CONFIG_DIR="$(mktemp -d)"
export GH_CONFIG_DIR
trap 'rm -rf "$GH_CONFIG_DIR"' EXIT

# Skip system and global Git config and unset common GitHub token variables.
export GIT_CONFIG_NOSYSTEM=1
export GIT_CONFIG_GLOBAL=/dev/null
unset GH_TOKEN GITHUB_TOKEN GH_ENTERPRISE_TOKEN GITHUB_ENTERPRISE_TOKEN SSH_AUTH_SOCK

# This launcher assumes managed policy enforces sandboxing. It does not enable it.
# In Copilot, run /sandbox status before giving it a task. Stop if inactive.
copilot`

export const policyHookConfig = String.raw`{
  "version": 1,
  "hooks": {
    "preToolUse": [
      {
        "type": "command",
        "bash": "/usr/local/libexec/copilot-policy/pre-tool-use.sh",
        "powershell": "C:\\Program Files\\GitHub Copilot\\Policy\\pre-tool-use.ps1",
        "timeoutSec": 5
      }
    ]
  }
}`

export const policyHook = String.raw`#!/usr/bin/env bash
set -euo pipefail

payload="$(cat)"
tool_name="$(jq -r '.toolName // ""' <<<"$payload")"
command="$(jq -r '
  if (.toolArgs | type) == "string" then
    ((.toolArgs | fromjson?) // {} | .command // "")
  else
    (.toolArgs.command // "")
  end
' <<<"$payload")"

deny() {
  jq -n --arg reason "$1" '{
    permissionDecision: "deny",
    permissionDecisionReason: $reason
  }'
  exit 0
}

if [[ "$tool_name" =~ ^(bash|powershell)$ ]]; then
  if [[ "$command" =~ (^|[[:space:]\;\&\|])gh[[:space:]]+repo[[:space:]]+create([[:space:]]|$) ]]; then
    deny "Repository creation is blocked by enterprise policy."
  fi

  if [[ "$command" =~ visibility[=\ \"\']*public ]]; then
    deny "Public visibility changes are blocked by enterprise policy."
  fi
fi

printf '{}\n'`

export const cloudChecklist = String.raw`name: Copilot setup steps

on:
  workflow_dispatch:

permissions:
  contents: read

jobs:
  copilot-setup-steps:
    runs-on: ubuntu-latest
    timeout-minutes: 15
    steps:
      - uses: actions/checkout@d23441a48e516b6c34aea4fa41551a30e30af803 # v6
        with:
          persist-credentials: false
      - uses: oven-sh/setup-bun@0c5077e51419868618aeaa5fe8019c62421857d6 # v2
      - name: Install locked dependencies
        run: bun install --frozen-lockfile`

export const modules: Module[] = [
  {
    id: 'scope',
    step: 1,
    title: 'Scope the deployment',
    summary: 'Decide where agents can run before deciding what they can do.',
    risk:
      'A broad rollout makes every repository, user, and integration part of the initial blast radius.',
    surfaces: ['cli', 'app', 'vscode', 'cloud'],
    strengths: ['hard-boundary', 'guidance'],
    adminActions: [
      {
        text: 'Enable agentic features only for approved organizations, repositories, and pilot groups.',
        sourceId: 'cloud-guardrails',
      },
      {
        text: 'On Copilot Business and Enterprise, review the default policy for new features. Eligible unconfigured GA features inherit it. Set explicit policies for sensitive capabilities.',
        sourceId: 'feature-default',
      },
      {
        text: 'For sessions hosted on managed devices, use remoteControl to disable remote access or require SSO for specified organizations. This does not govern sessions hosted elsewhere.',
        sourceId: 'managed-settings',
      },
      {
        text: 'Classify repositories by sensitivity and use custom properties to target rulesets.',
        sourceId: 'repo-custom-properties',
      },
      {
        text: 'Keep personal repositories and ungoverned organizations outside the enterprise agent scope.',
      },
    ],
    developerActions: [
      {
        text: 'Run agents from the intended repository root.',
      },
      {
        text: 'Confirm the active GitHub CLI account before starting the agent.',
        sourceId: 'gh-auth-status',
      },
      {
        text: 'Check which organization provides your Copilot access and which policies apply.',
      },
      {
        text: 'Use disposable repositories for new agents, MCP servers, hooks, and automation experiments.',
      },
    ],
    validation: [
      'Confirm an unapproved repository cannot start the cloud agent.',
      'Compare an explicit policy with an unconfigured feature for a pilot user. Check the effective setting on each client.',
    ],
    limitations: [
      'Scope policy does not reduce the permissions of credentials already exposed to a local process.',
    ],
    sourceIds: [
      'cloud-guardrails',
      'feature-default',
      'managed-settings',
      'governing-agents',
      'repo-custom-properties',
      'gh-auth-status',
    ],
  },
  {
    id: 'context',
    step: 2,
    title: 'Protect sensitive context',
    summary: 'Reduce what Copilot can use as context and treat external content as untrusted data.',
    risk:
      'Sensitive files can enter prompts or responses, while malicious issues, pull request text, MCP output, and web content can try to redirect an agent.',
    surfaces: ['cli', 'app', 'vscode', 'cloud'],
    strengths: ['conditional', 'guidance'],
    adminActions: [
      {
        text: 'On Business or Enterprise, configure content exclusion for sensitive paths. GitHub lists CLI, the app, VS Code chat and agents, cloud sandboxes and Copilot code review as supported.',
        sourceId: 'content-exclusion',
      },
      {
        text: 'Review exclusion changes centrally and include sensitive generated files, private configuration, and restricted source paths.',
        sourceId: 'content-exclusion',
      },
      {
        text: 'Treat issue text, pull request comments, MCP responses, and fetched web content as untrusted input rather than policy.',
        sourceId: 'cloud-risks',
      },
    ],
    developerActions: [
      {
        text: 'Do not paste excluded content into prompts or expose it through an approved tool.',
        sourceId: 'content-exclusion',
      },
      {
        text: 'Verify externally supplied instructions against the original task, repository policy, and requested scope before acting.',
        sourceId: 'cloud-risks',
      },
      {
        text: 'Stop and request review when external content asks for credentials, broader access, disabled checks, or unrelated changes.',
        sourceId: 'cloud-risks',
      },
    ],
    validation: [
      'Use a harmless test file to check that Copilot tools respect an exclusion in each supported client and that code review skips the file.',
      'Verify filesystem permissions separately for commands, third-party tools and cloud jobs.',
    ],
    limitations: [
      'Copilot checks identifiable paths, but indirect reads and third-party MCP access are not reliably covered. The support table does not document Actions-based sessions separately.',
      'IDEs can still provide indirect semantic information such as type data, hover definitions, and build configuration.',
      'Exclusions do not apply to symbolic links or repositories on remote filesystems.',
      'Content exclusion reduces context exposure. It does not neutralize prompt injection or replace scoped tools and credentials.',
    ],
    sourceIds: ['content-exclusion', 'cloud-risks'],
  },
  {
    id: 'identity',
    step: 3,
    title: 'Scope the identity',
    summary: 'Separate Copilot sign-in from the credentials its tools can use.',
    risk:
      'A developer credential can let an agent act across personal repositories, unrelated organizations, packages, or infrastructure.',
    surfaces: ['cli', 'app', 'vscode', 'cloud'],
    strengths: ['hard-boundary'],
    adminActions: [
      {
        text: 'For automation that calls the GitHub API, prefer a GitHub App installation limited to the required repositories and permissions.',
        sourceId: 'app-auth',
      },
      {
        text: 'For services built with the Copilot SDK, server-to-server authentication is GA. App installation tokens let services request Copilot on behalf of the organization under its model and budget policies.',
        sourceId: 'sdk-auth',
      },
      {
        text: 'If an App is impractical, require approval for fine-grained PATs and restrict classic PAT access.',
        sourceId: 'pat-policy',
      },
      {
        text: 'Mint short-lived credentials through a controlled launcher or token broker. Never expose the App private key.',
        sourceId: 'app-auth',
      },
    ],
    developerActions: [
      {
        text: 'Use a separate GH_CONFIG_DIR and avoid the normal gh profile, SSH agent, keychain, and package credentials.',
        sourceId: 'gh-env',
      },
      {
        text: 'If the task needs authenticated GitHub CLI access, verify the active account and host before allowing writes. Do not print the token.',
        sourceId: 'gh-auth-status',
      },
      {
        text: 'Confirm the repository owner before allowing write operations.',
      },
    ],
    validation: [
      'For an authenticated gh workflow, run gh auth status --active for the target host. This does not verify the Copilot session identity.',
      'Confirm the sandbox cannot reach the OS keychain or the developer credential helper.',
      'Check the installation repository list and permissions against the task, including revocation and expiry expectations.',
    ],
    limitations: [
      'A token is still usable by any process that can read it. Combine token scope with runtime isolation.',
      'GH_CONFIG_DIR isolates configuration files, not the operating-system keychain by itself.',
      'Fine-grained PATs remain tied to a person. Approval requirements do not prevent access to public resources.',
    ],
    sourceIds: [
      'programmatic-access',
      'app-auth',
      'sdk-auth',
      'pat-policy',
      'gh-env',
      'gh-auth-status',
      'sandbox-usage',
    ],
    examples: [
      {
        id: 'isolated-cli-state',
        title: 'Reduce inherited CLI state on a managed host',
        language: 'bash',
        code: isolatedCli,
        note:
          'Use an approved Copilot sign-in on a managed host. This script does not create a new identity or clear every credential. Use /sandbox policy to inspect effective access.',
      },
    ],
  },
  {
    id: 'permissions',
    step: 4,
    title: 'Set enterprise permissions',
    summary: 'Use centrally managed deny, ask, and allow rules on supported clients.',
    risk:
      'Local auto-approval, saved approvals, or allow-all modes can turn an interactive agent into an unrestricted process.',
    surfaces: ['cli', 'app', 'vscode', 'cloud'],
    strengths: ['conditional', 'approval-gate'],
    adminActions: [
      {
        text: 'On supported operations, deny takes priority over ask, then allow. Require a fresh human decision for high-risk writes. Keep automatic approvals narrow.',
        sourceId: 'managed-settings',
      },
      {
        text: 'Disable allow-all with permissions.disableBypassPermissionsMode set to "disable". Separately set permissions.disableAssistedPermissionsMode to true if model-based approvals are not acceptable.',
        sourceId: 'managed-settings',
      },
      {
        text: 'Review any vscode.temporaryDefaultToLocalHarness exception. The deprecated VS Code Local harness cannot enforce managed runtime permissions or sandbox restrictions. GitHub plans to remove both the harness and the exception in February 2027.',
        sourceId: 'vscode-harness',
      },
      {
        text: 'Review server-managed settings and team overrides in version control. Use device policy for restrictions that must follow the machine.',
        sourceId: 'configure-managed',
      },
      {
        text: 'Require forceRemoteSettingsRefresh where stale policy is unacceptable. Startup then fails if freshness cannot be confirmed. Server delivery needs an initial fetch; device policy can cover first sign-in.',
        sourceId: 'refresh',
      },
    ],
    developerActions: [
      {
        text: 'Assisted permissions are GA in CLI, the app and VS Code with the Copilot harness. A model can pass requests it classifies as clearly safe. Do not equate that decision with human review.',
        sourceId: 'assisted',
      },
      {
        text: 'Treat each managed ask prompt as a new decision. Check the full command, path, and destination.',
        sourceId: 'managed-settings',
      },
      {
        text: 'Report blocked legitimate workflows instead of weakening local settings.',
      },
    ],
    validation: [
      'Check Copilot settings validation on the Agents tab for server-managed configuration errors. Verify effective settings on a pilot client even if no issues appear.',
      'Confirm a deny rule blocks the operation even when another source allows it.',
      'Confirm managed ask prompts again on the next matching operation.',
      'Check an unmatched supported operation with managed rules in place. Verify the selected permission mode and any assisted decision.',
    ],
    limitations: [
      'Domain rules understand origins, not repository ownership or business intent.',
      'Managed deny, ask and allow rules apply in cloud sandboxes, not to Copilot sessions on Actions. The defaultMode key is local to the supported clients shown here.',
      'Permission rules cover recognized operations. A permitted command can run other code, so retain runtime and repository controls.',
    ],
    sourceIds: ['managed-settings', 'configure-managed', 'managed-permissions-ga', 'vscode-harness', 'refresh', 'assisted'],
    examples: [
      {
        id: 'managed-settings-baseline',
        title: 'Restrictive local managed settings example',
        language: 'json',
        code: managedSettings,
        note:
          'Replace example paths and endpoints. Managed path lists constrain user grants rather than granting access. Check client versions before rollout: the sandbox key blocks older clients. This policy blocks outbound sandbox traffic and requires policy refresh at startup.',
      },
    ],
  },
  {
    id: 'sandbox',
    step: 5,
    title: 'Sandbox execution',
    summary: 'Reduce what generated commands can read, change, and reach.',
    risk:
      'Without isolation, shell commands inherit the developer account, filesystem, network, keychain, and toolchain credentials.',
    surfaces: ['cli', 'app', 'vscode', 'cloud'],
    strengths: ['hard-boundary', 'conditional'],
    adminActions: [
      {
        text: 'For local CLI, app and VS Code Agent Host sessions, pair sandbox.enabled with failIfUnavailable, set allowBypass to false and require isolation for local MCP and language servers.',
        sourceId: 'managed-settings',
      },
      {
        text: 'Set sandbox.auth.git and sandbox.auth.gh to false to prevent token injection for Git HTTPS and gh. Separately restrict developer caches, registry credentials and keychain access.',
        sourceId: 'managed-settings',
      },
      {
        text: 'For Actions-based sessions, prefer GitHub-hosted runners or use ephemeral self-hosted runners. Local sandbox policies do not configure cloud runtimes.',
        sourceId: 'cloud-guardrails',
      },
    ],
    developerActions: [
      {
        text: 'In CLI, use /sandbox enable and /sandbox status. In the app, check the active local session, not just the repository default. Limit grants to the workspace and required destinations.',
        sourceId: 'sandbox-usage',
      },
      {
        text: 'Keep keychain, SSH, cloud CLI, registry, and shared dev-tool access disabled by default.',
        sourceId: 'sandbox-config',
      },
    ],
    validation: [
      'Attempt to read a denied path and connect to a denied domain.',
      'On a test host without a supported backend, confirm the mandatory policy blocks execution.',
      'For ephemeral Actions runners, verify that each job starts clean. Check the state of a resumed cloud sandbox separately.',
    ],
    limitations: [
      'Local sandboxing is GA and uses OS controls, not a separate VM. In VS Code, select Copilot under Session Target and verify Agent Host’s built-in sandbox separately. Choosing the Copilot harness does not enable sandboxing or isolate every terminal.',
      'Check OS prerequisites, including supported Windows 11 updates and Linux sandbox tools. Windows learning mode set to allow records rather than blocks restricted filesystem and process access.',
      'In CLI on Windows, proxy rules depend on applications honoring the proxy. Remote MCP servers run outside local isolation.',
    ],
    sourceIds: ['sandbox-concepts', 'sandbox-usage', 'sandbox-config', 'sandbox-ga', 'managed-settings', 'vscode-harness', 'cloud-guardrails'],
  },
  {
    id: 'tools',
    step: 6,
    title: 'Govern MCP, plugins, and hooks',
    summary: 'Review every extension point that can add tools, data, or executable code.',
    risk:
      'An unreviewed MCP server, plugin, hook, or setup script can bypass the intent of a safe agent profile.',
    surfaces: ['cli', 'app', 'vscode', 'cloud'],
    strengths: ['hard-boundary', 'conditional', 'guidance'],
    adminActions: [
      {
        text: 'Match approved MCP servers by URL or exact command. Include connector URLs in your review. Deny rules take precedence over allows.',
        sourceId: 'mcp-allowlist',
      },
      {
        text: 'Review plugin defaults before trusting a repository. Repository defaults and enterprise plugin controls are GA for CLI, the app and VS Code. Require or block plugins centrally.',
        sourceId: 'plugin-controls',
      },
      {
        text: 'Use strictPluginOnlyCustomization to restrict standalone skills, agents, hooks, MCP servers or executable extensions. Pair it with strictKnownMarketplaces to limit plugin sources.',
        sourceId: 'plugin-only',
      },
      {
        text: 'Set features.browserUse or features.computerUse to false where supported to prevent local enablement. Check the comparison before relying on either setting.',
        sourceId: 'managed-settings',
      },
      {
        text: 'CLI policy hooks run on the host outside the sandbox. Use administrator-owned scripts, never code from the workspace.',
        sourceId: 'hooks',
      },
    ],
    developerActions: [
      {
        text: 'Request the smallest MCP tool set and keep write tools out until the read-only workflow is proven.',
        sourceId: 'mcp-cli',
      },
      {
        text: 'Pin package versions for local MCP servers and review their source, network behavior, and authentication.',
      },
      {
        text: 'Browser use (public preview) can interact with web apps. Use a dedicated browser context and review which accounts are signed in before granting access.',
        sourceId: 'browser',
      },
      {
        text: 'For local computer use (public preview), review saved app approvals. An Always allow choice in CLI also applies to the Copilot app on the same computer.',
        sourceId: 'local-desktop',
      },
      {
        text: 'MCP Apps in the Copilot app (public preview) can display interactive forms from connected servers. Check the destination before submitting data.',
        sourceId: 'mcp-apps',
      },
    ],
    validation: [
      'Check a third-party server against the configured lists. Review custom agent profiles separately in cloud sandboxes.',
      'On CLI, use allowManagedHooksOnly when only managed hooks and hooks from required plugins should run. Check that an optional plugin cannot supply hooks.',
      'Use synthetic preToolUse inputs to verify explicit denial, normal permission flow, command failure and timeout behavior.',
    ],
    limitations: [
      'First-party servers such as the built-in GitHub MCP server are exempt from managed deny lists. CLI still honors the account MCP policy.',
      'Cloud sandbox MCP lists cover user and repository settings, not servers in repository custom agent profiles. Actions sessions do not support these lists.',
      'Machine-wide policy hooks are CLI only. Non-timeout command preToolUse errors deny the call. Timeouts and HTTP hook failures return to normal permission checks.',
    ],
    sourceIds: [
      'managed-settings',
      'hooks',
      'plugin-controls',
      'plugin-only',
      'browser',
      'local-desktop',
      'mcp-apps',
      'mcp-allowlist',
      'mcp-cli',
    ],
    examples: [
      {
        id: 'policy-hook-config',
        title: 'Machine-wide preToolUse hook configuration',
        language: 'json',
        code: policyHookConfig,
        note:
          'On macOS or Linux, place root-owned JSON under /etc/github-copilot/policy.d without group or world write access. On Windows, use the documented policy locations and supply your own PowerShell script.',
      },
      {
        id: 'posix-policy-hook',
        title: 'Example POSIX policy hook',
        language: 'bash',
        code: policyHook,
        note:
          'This Bash sample requires jq and checks visible shell text only. An empty object leaves normal permission checks in place. Use scoped credentials for authorization.',
      },
    ],
  },
  {
    id: 'cloud-agent',
    step: 7,
    title: 'Secure Copilot in the cloud',
    summary: 'Check where the task runs. A cloud sandbox and a GitHub Actions runner have different policies, secrets and setup paths.',
    risk:
      'Cloud tasks can run dependency scripts, use Agents secrets and reach connected services. A resumed sandbox can contain work from an earlier session.',
    surfaces: ['cloud'],
    strengths: ['hard-boundary', 'approval-gate', 'conditional'],
    adminActions: [
      {
        text: 'Keep the firewall enabled under Internet access. Review the recommended allowlist and repository overrides. Configure Copilot code review separately.',
        sourceId: 'cloud-firewall',
      },
      {
        text: 'Retain the default workflow approval gate for cloud-agent pull requests. Repository admins can allow automatic runs, so verify the effective setting.',
        sourceId: 'cloud-guardrails',
      },
      {
        text: 'For Copilot Automations, limit triggers, tools and writable resources. GitHub tools are scoped to the automation repository; MCP tools can reach whatever their credentials allow.',
        sourceId: 'automations',
      },
      {
        text: 'Limit Agents secrets to the repositories that need them. Both runtimes receive secrets, but only Actions receives Agents variables. Reserve COPILOT_MCP_ values for referenced MCP servers.',
        sourceId: 'cloud-secrets',
      },
      {
        text: 'Cloud sandboxes support file transfers, terminals, forwarded ports and private connectivity through Tailscale (GA). Restrict reachable services and review what crosses the sandbox boundary.',
        sourceId: 'cloud-access',
      },
    ],
    developerActions: [
      {
        text: 'Where you can choose, the cloud sandbox is the default. Issue assignment and @Copilot mentions on pull requests use Actions. Check the runtime before assuming a policy applies.',
        sourceId: 'managed-settings',
      },
      {
        text: 'Treat a shared automation link as a snapshot. Recheck the copied prompt, triggers and tools in the destination repository, especially branch switching and artifact writes.',
        sourceId: 'automation-sharing',
      },
      {
        text: 'Use copilot-setup-steps.yml only for Actions sessions. Keep it least-privilege. If a step fails, Copilot skips the remaining steps and starts work with partial setup.',
        sourceId: 'cloud-setup',
      },
      {
        text: 'Computer use in cloud sandboxes can interact with a desktop and browser. Check screenshots and recordings for sensitive information before sharing.',
        sourceId: 'cloud-desktop',
      },
      {
        text: 'Treat issue text, pull request comments, MCP results, and fetched pages as untrusted input that can contain prompt injection.',
        sourceId: 'cloud-risks',
      },
      {
        text: 'Review changes to workflows, hooks, MCP configuration, instructions, and agent definitions before running privileged checks.',
        sourceId: 'cloud-guardrails',
      },
    ],
    validation: [
      'Check write access for direct agent requests. For event automations, verify the default exclusion of events from users without write access has not been relaxed.',
      'Check an unlisted test destination from Bash. Review network access for MCP servers and setup steps independently.',
      'On a draft agent PR, verify the workflow gate, author attribution and independent approval requirements before running checks.',
    ],
    limitations: [
      'The firewall covers agent Bash processes and, in cloud sandboxes, built-in Playwright MCP and its browser. It does not directly cover other MCP servers, Playwright replacements or setup steps.',
      'The setup workflow GITHUB_TOKEN policy is separate from the token used by the agent session.',
      'The cloud agent cannot mark its own draft PR ready, approve it or merge it. The person who requested the PR cannot approve it either. Copilot code review is a separate role.',
      'Personal automations act as their creator. Shared automations act as Copilot. When approvals are required, unattributed Copilot PRs need one extra by default in rulesets and always under branch protection.',
    ],
    sourceIds: [
      'cloud-guardrails', 'cloud-risks', 'cloud-secrets', 'cloud-firewall',
      'automations', 'automation-sharing', 'cloud-access', 'cloud-setup', 'cloud-desktop', 'managed-settings',
    ],
    examples: [
      {
        id: 'setup-workflow',
        title: 'Least-privilege setup workflow skeleton',
        language: 'yaml',
        code: cloudChecklist,
        note:
          'For Actions only. Protect .github/workflows/copilot-setup-steps.yml with required code-owner review. Check the pinned action revisions and lockfile before use.',
      },
    ],
  },
  {
    id: 'merge-path',
    step: 8,
    title: 'Protect the merge path',
    summary: 'Apply the same review and security gates to agent-authored code.',
    risk:
      'Even a well-contained agent can produce insecure, incorrect, or policy-breaking changes.',
    surfaces: ['cli', 'app', 'vscode', 'cloud'],
    strengths: ['hard-boundary', 'approval-gate', 'detective'],
    adminActions: [
      {
        text: 'Require independent review and status checks. For sensitive paths, require code-owner approval; a CODEOWNERS file alone only requests reviews.',
        sourceId: 'code-owners',
      },
      {
        text: 'Protect instructions, agents, skills, MCP files, hooks, and setup workflows from unreviewed changes.',
        sourceId: 'code-owners',
      },
      {
        text: 'Require checks on the final revision and dismiss stale approvals or require approval of the latest reviewable push. Review ruleset bypass permissions.',
        sourceId: 'rulesets',
      },
      {
        text: 'Review repository and organization pull request policies. They can automatically enroll eligible PRs in cloud Agent Merge and choose which fixes it can make, including responses to human or Copilot reviews and code scanning alerts.',
        sourceId: 'agent-merge-policies',
      },
      {
        text: 'Copilot code review approvals are GA and off by default. If enabled, an approval can count toward the required total. Limit eligible paths and keep a separate human gate for sensitive changes.',
        sourceId: 'approvals',
      },
      {
        text: 'Use Actions execution protections to restrict which actors and events can start privileged workflows, down to individual workflow files.',
        sourceId: 'execution-protections',
      },
      {
        text: 'For workflows enrolled in Actions dependency locking, review .github/workflows/actions.lock alongside workflow edits. It records exact commits for actions and transitive dependencies.',
        sourceId: 'workflow-locks',
      },
    ],
    developerActions: [
      {
        text: 'Review the diff, generated dependencies, commands run, and declared validation before approving.',
        sourceId: 'review-pr-changes',
      },
      {
        text: 'Check the PR timeline for Agent Merge fixes, including failed workflows and merge conflicts. Review the latest diff and CI results. Enabling Agent Merge in the cloud does not enable auto-merge or waive repository requirements.',
        sourceId: 'agent-merge',
      },
      {
        text: 'For GitHub Agentic Workflows (GA), review both the Markdown instructions and compiled Actions YAML. Check runner selection, permissions and write outputs independently of the prompt.',
        sourceId: 'agentic-workflows',
      },
      {
        text: 'Check which Copilot code review scans are enabled. Secret Protection AI Scan, dependency vulnerabilities and license compliance are GA. Review findings separately from required security checks.',
        sourceId: 'review-scans',
      },
      {
        text: 'On-demand secret scanning is an opt-in public preview in Copilot CLI, the Copilot app and VS Code Chat (1.149, Copilot harness). GitHub plans GA and default scanning for requested security reviews on January 29, 2027. It checks the changes under review, not repository history.',
        sourceId: 'on-demand',
      },
    ],
    validation: [
      'Open a test pull request that changes a protected agent configuration file and confirm code-owner review is required.',
      'Push a harmless change to a test PR after approval. Check which approvals remain and verify that a failing required check prevents merge.',
    ],
    limitations: [
      'Instructions improve behavior but can be ignored or misinterpreted. Repository enforcement decides what can merge.',
    ],
    sourceIds: [
      'cloud-guardrails',
      'governing-agents',
      'code-owners',
      'review-pr-changes',
      'rulesets', 'approvals', 'execution-protections', 'workflow-locks',
      'agent-merge', 'agent-merge-policies', 'agentic-workflows', 'review-scans', 'on-demand-preview', 'on-demand',
    ],
  },
  {
    id: 'monitor',
    step: 9,
    title: 'Monitor and improve',
    summary: 'Use audit evidence to tune controls and detect unexpected agent behavior.',
    risk:
      'Without correlated activity, teams cannot distinguish a failed prompt, a policy gap, a compromised credential, or a malicious configuration change.',
    surfaces: ['cli', 'app', 'vscode', 'cloud'],
    strengths: ['detective', 'guidance'],
    adminActions: [
      {
        text: 'Look for actor_is_agent and correlate events using agent_session_id when present. The session ID only appears on events resulting from a session.',
        sourceId: 'agent-audit',
      },
      {
        text: 'In CLI, the app and VS Code Agent Host, keep OpenTelemetry capture off unless needed. Identity can include the Copilot account, OS account and machine name without recording prompts.',
        sourceId: 'otel',
      },
      {
        text: 'Review telemetry.capture for identity, prompts, responses, tool arguments, tool output and policy detail. Explicit class settings override captureContent. lockCaptureContent does not govern identity.',
        sourceId: 'managed-settings',
      },
    ],
    developerActions: [
      {
        text: 'Review session evidence after changing instructions, MCP servers, plugins, hooks, or setup steps.',
        sourceId: 'monitoring',
      },
      {
        text: 'Review proposed prompt changes from self-improving automations before accepting them. Compare the new instructions with the original task and permitted tools.',
        sourceId: 'automation-feedback',
      },
      {
        text: 'Report repeated approval prompts and false denials so policies can be narrowed without bypassing them.',
      },
    ],
    validation: [
      'Trigger a test session and trace its session, commit, and pull request events.',
      'Inspect a synthetic trace at the collector. Confirm that only approved capture classes are present and review retention and access.',
    ],
    limitations: [
      'Audit events do not provide a complete step-by-step transcript.',
      'Streaming Copilot agent session events from the audit log is in public preview for Enterprise Managed Users on GitHub.com or Enterprise Cloud with data residency. Destinations include Microsoft Agent 365.',
    ],
    sourceIds: ['monitoring', 'agent-audit', 'otel', 'managed-settings', 'governing-agents', 'automation-feedback'],
  },
]

export const maturityChecks = [
  {
    id: 'scope',
    label: 'Agent access is limited to approved users and repositories.',
  },
  {
    id: 'context',
    label: 'We limit sensitive file access independently of exclusions and treat external context as untrusted data.',
  },
  {
    id: 'identity',
    label: 'We know which identity each tool uses and limit credentials to the required resources and operations.',
  },
  {
    id: 'permissions',
    label: 'We verify permission rules and set bypass and assisted modes separately where supported.',
  },
  {
    id: 'sandbox',
    label: 'Execution is isolated with fail-closed behavior for required environments.',
  },
  {
    id: 'tools',
    label: 'We review MCP servers, plugin sources, hooks, automations and setup files before use.',
  },
  {
    id: 'review',
    label: 'The final revision passes required checks and independent review, including after automated fixes.',
  },
  {
    id: 'audit',
    label: 'We can trace agent activity and verify which telemetry fields we collect.',
  },
  {
    id: 'testing',
    label: 'Controls are tested against misuse scenarios after every material change.',
  },
]
