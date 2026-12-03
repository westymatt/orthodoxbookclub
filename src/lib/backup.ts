// Export and restore everything this site keeps in the browser, so a reader can
// move their progress and notes to another device. There is no server.

const PREFIX = 'early-fathers:'
const FORMAT = 'early-fathers-backup'

export interface Backup {
  format: typeof FORMAT
  version: 1
  created: string
  data: Record<string, unknown>
}

export function createBackup(storage: Storage = localStorage): Backup {
  const data: Record<string, unknown> = {}
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i)
    if (!key?.startsWith(PREFIX)) continue
    try {
      data[key] = JSON.parse(storage.getItem(key) ?? 'null')
    } catch {
      /* skip unreadable entries */
    }
  }
  return { format: FORMAT, version: 1, created: new Date().toISOString(), data }
}

/** Validate a parsed backup file; returns an error message, or null if it can be restored. */
export function checkBackup(value: unknown): string | null {
  const b = value as Partial<Backup> | null
  if (!b || b.format !== FORMAT) return 'This file is not a backup from this site.'
  if (b.version !== 1 || !b.data || typeof b.data !== 'object') return 'This backup is from an unsupported version.'
  if (Object.keys(b.data).some((k) => !k.startsWith(PREFIX))) return 'This backup contains unexpected data.'
  return null
}

/** Remove everything this site has stored. */
export function clearData(storage: Storage = localStorage) {
  const existing: string[] = []
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i)
    if (key?.startsWith(PREFIX)) existing.push(key)
  }
  existing.forEach((k) => storage.removeItem(k))
}

/** Replace this site's stored data with the backup's. */
export function restoreBackup(backup: Backup, storage: Storage = localStorage) {
  clearData(storage)
  for (const [k, v] of Object.entries(backup.data)) storage.setItem(k, JSON.stringify(v))
}
