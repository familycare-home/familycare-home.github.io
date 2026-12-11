export const SCHEMA_VERSION = 1

export type Stored = Record<string, unknown> & { schemaVersion?: number }
export type Steps = Record<number, (record: Stored) => Stored>
export const STEPS: Steps = {}

export class NewerDataError extends Error {
  found: number
  constructor(found: number) {
    super('APP_OUT_OF_DATE')
    this.found = found
  }
}

export function migrate(record: Stored, target = SCHEMA_VERSION, steps: Steps = STEPS): Stored {
  let version = record.schemaVersion ?? 1
  if (version > target) throw new NewerDataError(version)
  let out: Stored = structuredClone(record)
  while (version < target) {
    const step = steps[version]
    if (!step) throw new Error(`NO_MIGRATION_FROM_${version}`)
    out = step(out)
    version += 1
  }
  return { ...out, schemaVersion: version }
}
