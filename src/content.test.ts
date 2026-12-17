import { describe, expect, it } from 'vitest'
import {
  controlCoverage,
  environments,
  getLayerStatus,
  modules,
  riskScenarios,
  securityLayers,
  sources,
  type RiskScenario,
} from './content'

describe('security content', () => {
  it('keeps source references valid', () => {
    const sourceIds = new Set(sources.map((source) => source.id))

    for (const module of modules) {
      for (const sourceId of module.sourceIds) {
        expect(sourceIds.has(sourceId)).toBe(true)
      }
      for (const action of [
        ...module.adminActions,
        ...module.developerActions,
      ]) {
        if (action.sourceId) {
          expect(sourceIds.has(action.sourceId)).toBe(true)
          expect(module.sourceIds).toContain(action.sourceId)
        }
      }
    }
  })

  it('backs each comparison and scenario with complete coverage data', () => {
    const layers = new Set(securityLayers.map(({ id }) => id))
    const ids = environments.map(({ id }) => id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const { sourceId, cells } of Object.values(controlCoverage)) {
      expect(sources.some(({ id }) => id === sourceId)).toBe(true)
      for (const id of ids) expect(cells[id].label.trim()).not.toBe('')
    }
    for (const scenario of riskScenarios) {
      const relevant = [...scenario.primary, ...scenario.supporting]
      for (const layer of relevant) expect(layers.has(layer)).toBe(true)
      for (const [layer, row] of Object.entries(scenario.compare ?? {})) {
        expect(relevant).toContain(layer)
        expect(controlCoverage).toHaveProperty(row)
      }
    }
  })

  it('compares coverage rather than version labels and preserves isolation differences', () => {
    const scenario: RiskScenario = {
      id: 'sandbox-policy',
      label: 'Sandbox policy',
      description: 'Compare sandbox requirements.',
      primary: ['isolation'],
      supporting: [],
      compare: { isolation: 'sandbox' },
    }
    expect(getLayerStatus(scenario, 'isolation', ['cli', 'app', 'vscode'])).toBe('primary')
    expect(getLayerStatus(scenario, 'isolation', ['sandbox', 'actions'])).toBe('inapplicable')
    const exposure = riskScenarios.find(({ id }) => id === 'credential-theft')
    expect.assert(exposure)
    expect(getLayerStatus(exposure, 'isolation', ['sandbox', 'actions'])).toBe('varies')
  })

  it('does not promote unsupported, limited or undocumented controls to safeguards', () => {
    const scenario = riskScenarios.find(({ id }) => id === 'prompt-injection')
    expect.assert(scenario)
    expect(getLayerStatus(scenario, 'tool-policy', ['actions'])).toBe('unsupported')
    expect(getLayerStatus(scenario, 'tool-policy', ['sandbox'])).toBe('limited')
    expect(getLayerStatus(scenario, 'context', ['actions'])).toBe('undocumented')
    expect(getLayerStatus(scenario, 'tool-policy', ['sandbox', 'actions'])).toBe('varies')
  })

  it('contains parseable JSON examples', () => {
    const jsonExamples = modules.flatMap((module) =>
      (module.examples ?? []).filter((example) => example.language === 'json'),
    )

    expect(jsonExamples.length).toBeGreaterThan(0)
    for (const example of jsonExamples) {
      expect(() => JSON.parse(example.code)).not.toThrow()
    }
  })

  it('uses unique module and source identifiers', () => {
    expect(new Set(modules.map((module) => module.id)).size).toBe(modules.length)
    expect(new Set(sources.map((source) => source.id)).size).toBe(sources.length)
    expect(new Set(riskScenarios.map(({ id }) => id)).size).toBe(riskScenarios.length)
  })

  it('covers content exclusion and untrusted-input risks', () => {
    expect(modules.some((module) => module.id === 'context')).toBe(true)
    expect(
      riskScenarios.some((scenario) => scenario.id === 'prompt-injection'),
    ).toBe(true)
  })
})
