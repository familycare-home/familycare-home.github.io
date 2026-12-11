import type { Secrets } from '../core/crypto'

interface SessionState {
  vaultKey: CryptoKey | null
  secrets: Secrets | null
  decryptedRecords: Map<string, unknown>
}

const state: SessionState = {
  vaultKey: null,
  secrets: null,
  decryptedRecords: new Map(),
}

export function unlockSession(vaultKey: CryptoKey, secrets: Secrets): void {
  state.vaultKey = vaultKey
  state.secrets = secrets
}

export function lock(): void {
  state.vaultKey = null
  state.secrets = null
  state.decryptedRecords.clear()
}

export function isUnlocked(): boolean {
  return state.vaultKey !== null && state.secrets !== null
}

export function getVaultKey(): CryptoKey | null {
  return state.vaultKey
}

export function getSecrets(): Secrets | null {
  return state.secrets
}

export function setDecryptedRecord(id: string, record: unknown): void {
  if (!isUnlocked()) throw new Error('LOCKED')
  state.decryptedRecords.set(id, record)
}

export function getDecryptedRecord<T = unknown>(id: string): T | undefined {
  if (!isUnlocked()) return undefined
  return state.decryptedRecords.get(id) as T | undefined
}

export function clearDecryptedRecords(): void {
  state.decryptedRecords.clear()
}
