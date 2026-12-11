import type { VaultRecord } from '../core/types'

export class RecordIndex {
  constructor(private records: VaultRecord[]) {}

  all(): VaultRecord[] {
    return [...this.records]
  }

  search(query: string): VaultRecord[] {
    const needle = query.trim().toLowerCase()
    if (!needle) return this.all()
    return this.records.filter((record) =>
      JSON.stringify(record).toLowerCase().includes(needle),
    )
  }

  people(): Extract<VaultRecord, { kind: 'person' }>[] {
    return this.records.filter((record): record is Extract<VaultRecord, { kind: 'person' }> =>
      record.kind === 'person',
    )
  }
}
