import { describe, it, expect } from 'vitest'
import { parseProgrammeJson } from './parseProgrammeJson'
import sampleFile from '../../../public/programme.sample.json'

const sample = JSON.stringify(sampleFile)

describe('parseProgrammeJson', () => {
  it('spreads workouts over the week and marks the rest as recovery', () => {
    const { programme } = parseProgrammeJson(sample, 3)
    const days = programme.phases[0].weeks[0].days
    expect(days.map((d: { title: string }) => d.title)).toEqual([
      'Push',
      'Recovery',
      'Pull',
      'Recovery',
      'Legs',
      'Recovery',
      'Recovery',
    ])
  })

  it('keeps the weekdays named in the file', () => {
    const file = structuredClone(sampleFile) as {
      programme: { phases: { weeks: { days: { day_of_week?: string }[] }[] }[] }
    }
    const days = file.programme.phases[0]!.weeks[0]!.days
    ;['Saturday', 'Tuesday', 'Thursday'].forEach((d, i) => (days[i]!.day_of_week = d))
    const week = parseProgrammeJson(JSON.stringify(file), 3).programme.phases[0].weeks[0].days
    expect(week[1].title).toBe('Pull')
    expect(week[5].title).toBe('Push')
  })

  it('rejects a day count that does not match the file', () => {
    expect(() => parseProgrammeJson(sample, 1)).toThrow('3 workouts')
  })

  it('rejects bad JSON', () => {
    expect(() => parseProgrammeJson('{', 1)).toThrow('not valid JSON')
  })
})
