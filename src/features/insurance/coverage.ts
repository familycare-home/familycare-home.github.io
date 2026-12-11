import type { PersonRecord, PolicyRecord } from '../../core/types'

export interface CoverageRow {
  personId: string
  personName: string
  policies: PolicyRecord[]
}

export function buildCoverageRows(
  people: PersonRecord[],
  policies: PolicyRecord[],
): CoverageRow[] {
  return people.map((person) => ({
    personId: person.id,
    personName: person.fullName,
    policies: policies.filter((policy) => policy.coveredIds.includes(person.id)),
  }))
}
