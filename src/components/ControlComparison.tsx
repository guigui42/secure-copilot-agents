import { useEffect, useRef } from 'react'
import { LinkExternalIcon } from '@primer/octicons-react'
import { controlCoverage, environments, type Source, type Surface } from '../content'

interface ControlComparisonProps {
  surface: Surface
  sourceMap: ReadonlyMap<string, Source>
}

export function ControlComparison({ surface, sourceMap }: ControlComparisonProps) {
  const viewport = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = viewport.current
    if (!container) return
    const selected = container.querySelector<HTMLElement>('th[data-selected]')
    const corner = container.querySelector('th')
    container.scrollLeft = selected && corner ? selected.offsetLeft - corner.clientWidth : 0
  }, [surface])

  return (
    <section className="comparison" id="comparison" aria-labelledby="comparison-title">
      <div className="section-heading">
        <h2 id="comparison-title">Compare controls by environment</h2>
        <p>
          Choose a surface above to highlight its columns. Check where the task
          runs, not just where you started it. Support for a setting does not
          mean it is enabled, or that the underlying feature needs that setting.
        </p>
      </div>
      <div
        className="comparison-scroll"
        ref={viewport}
        tabIndex={0}
        role="region"
        aria-label="Control comparison, scroll horizontally for more environments"
      >
        <table aria-labelledby="comparison-title">
          <thead>
            <tr>
              <th scope="col">Control and source</th>
              {environments.map(({ id, label, surface: client }) => (
                <th key={id} scope="col" data-selected={client === surface || undefined}>
                  {label}
                  {client === surface && <span>Selected</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Object.values(controlCoverage).map(({ label, sourceId, cells }) => (
              <tr key={label}>
                <th scope="row">
                  <a href={sourceMap.get(sourceId)?.url} target="_blank" rel="noopener noreferrer">
                    {label} <LinkExternalIcon size={14} />
                  </a>
                </th>
                {environments.map(({ id, surface: client }) => (
                  <td key={id} data-selected={client === surface || undefined}>{cells[id].label}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
