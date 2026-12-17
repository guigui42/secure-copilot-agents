import {
  BookLockedIcon,
  EyeIcon,
  KeyIcon,
  LockIcon,
  RepoLockedIcon,
  ShieldLockIcon,
  StackCheckIcon,
  WorkflowIcon,
} from '@primer/octicons-react'
import {
  environments,
  getLayerStatus,
  riskScenarios,
  securityLayers,
  type LayerId,
  type Surface,
} from '../content'

interface AgentAccessPathProps {
  surface: Surface
  scenarioId: string
  onScenarioChange: (scenarioId: string) => void
}

const icons = {
  scope: ShieldLockIcon,
  context: BookLockedIcon,
  identity: KeyIcon,
  permission: LockIcon,
  isolation: StackCheckIcon,
  'tool-policy': WorkflowIcon,
  repository: RepoLockedIcon,
  observability: EyeIcon,
} satisfies Record<LayerId, typeof ShieldLockIcon>

export function AgentAccessPath({
  surface,
  scenarioId,
  onScenarioChange,
}: AgentAccessPathProps) {
  const scenario =
    riskScenarios.find((candidate) => candidate.id === scenarioId) ??
    riskScenarios[0]
  const selected = environments
    .filter((environment) => surface === 'all' || environment.surface === surface)
    .map(({ id }) => id)
  const layers = securityLayers.map((layer) => ({
    ...layer,
    status: getLayerStatus(scenario, layer.id, selected),
  }))
  const visibleStatuses = new Set(layers.map(({ status }) => status))

  return (
    <section className="access-path" aria-labelledby="access-path-title">
      <div className="section-heading">
        <div>
          <h2 id="access-path-title">Which controls address the risk?</h2>
        </div>
        <p>
          Select a scenario to see the main safeguards and supporting checks.
          “Varies” means support or the isolation mechanism differs across the selected environments.
        </p>
      </div>

      <div className="scenario-tabs" aria-label="Risk scenario">
        {riskScenarios.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={scenario.id === item.id}
            onClick={() => onScenarioChange(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="scenario-summary" role="status">
        <ShieldLockIcon />
        <p>{scenario.description}</p>
      </div>

      <ol className="pathway">
        {layers.map((layer) => {
          const Icon = icons[layer.id]
          const { status } = layer
          const statusLabel = {
            primary: 'Primary',
            supporting: 'Supporting',
            varies: 'Varies',
            unsupported: 'Not supported',
            inapplicable: 'Not applicable',
            undocumented: 'Not documented',
            limited: 'Limited',
            baseline: 'Baseline',
          }[status]

          return (
            <li key={layer.id} className={`pathway__item pathway__item--${status}`}>
              <div className="pathway__icon" aria-hidden="true">
                <Icon />
              </div>
              <div>
                <span>{statusLabel}</span>
                <strong>{layer.shortLabel}</strong>
                <p>{layer.description}</p>
              </div>
            </li>
          )
        })}
      </ol>

      <div className="path-legend" aria-label="Path status legend">
        {visibleStatuses.has('primary') && (
          <span><i className="legend-dot legend-dot--primary" />Primary control</span>
        )}
        {visibleStatuses.has('supporting') && (
          <span><i className="legend-dot legend-dot--supporting" />Supporting control</span>
        )}
        {visibleStatuses.has('varies') && (
          <a href="#comparison"><i className="legend-dot legend-dot--varies" />Compare environments</a>
        )}
      </div>
    </section>
  )
}
