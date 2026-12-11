import { useEffect, useState, type ReactNode } from 'react'
import { HashRouter, Link, Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from './app/AppLayout'
import { LockScreen } from './features/lock/LockScreen'
import { getSecrets, isUnlocked, lock } from './store/session'
import { createAutoLockTimer } from './store/autolock'
import { createSyncScheduler } from './store/syncEngine'
import { syncVault } from './store/vaultSync'
import { ConflictError, GitHubError, friendlyGitHubError } from './store/sync'
import { PersonForm } from './features/person/PersonForm'
import { HomeScreen } from './features/home/HomeScreen'
import { PersonPage } from './features/person/PersonPage'
import { PersonEditRoute } from './features/person/PersonEditRoute'
import { SetupScreen } from './features/setup/SetupScreen'
import { ConflictScreen } from './features/sync/ConflictScreen'
import { AddScreen } from './features/add/AddScreen'
import { DocumentViewer } from './features/records/DocumentViewer'
import { ReviewInbox } from './features/review/ReviewInbox'
import { InsuranceScreen } from './features/insurance/InsuranceScreen'
import { PolicyDetailScreen } from './features/insurance/PolicyDetailScreen'
import { HealthScreen } from './features/health/HealthScreen'
import { InviteScreen } from './features/family/InviteScreen'
import { JoinScreen } from './features/family/JoinScreen'
import { BackupScreen } from './features/settings/BackupScreen'
import { AISettings } from './features/settings/AISettings'
import { RecoveryScreen } from './features/recovery/RecoveryScreen'
import { BatchScreen } from './features/review/BatchScreen'
import { NewPersonQueue } from './features/review/NewPersonQueue'
import { MembersScreen } from './features/family/MembersScreen'
import { inspectConflicts, resolveVaultConflict, type SyncConflict } from './store/vaultSync'
import { PwaUpdatePrompt } from './app/PwaUpdatePrompt'

const EmptyScreen = ({ title }: { title: string }) => (
  <section className="space-y-2">
    <h1 className="text-2xl font-semibold text-primary">{title}</h1>
    <p className="text-muted">This area is ready for P1 and later tasks.</p>
  </section>
)

function MoreScreen({ canEdit }: { canEdit: boolean }) {
  return (
    <section className="space-y-3">
      <h1 className="text-2xl font-semibold">More</h1>
      <nav className="grid gap-3" aria-label="More features">
        {canEdit && <Link className="min-h-touch underline" to="/members">Family members</Link>}
        {canEdit && <Link className="min-h-touch underline" to="/invite">Invite member</Link>}
        <Link className="min-h-touch underline" to="/backup">Encrypted backup</Link>
        {canEdit && <Link className="min-h-touch underline" to="/ai">AI settings</Link>}
      </nav>
    </section>
  )
}

function EditorOnly({ canEdit, children }: { canEdit: boolean; children: ReactNode }) {
  return canEdit
    ? children
    : <section role="status" className="space-y-2"><h1 className="text-xl font-semibold">Read-only access</h1><p>This account cannot change family records.</p></section>
}

export function App() {
  const [unlocked, setUnlocked] = useState(isUnlocked())
  const [syncStatus, setSyncStatus] = useState('')
  const [conflicts, setConflicts] = useState<SyncConflict[]>([])
  const canEdit = getSecrets()?.role === 'editor'

  const syncNow = async () => {
    if (!navigator.onLine) {
      setSyncStatus('Offline. Changes are saved on this device and will sync when reconnected.')
      return
    }
    setSyncStatus('Syncing encrypted records…')
    try {
      const result = await syncVault()
      setConflicts([])
      setSyncStatus(`Synced. ${result.uploaded} change(s) sent, ${result.downloaded} record(s) received.`)
      if (window.location.hash.includes('/conflict')) window.location.hash = '#/home'
    } catch (error) {
      if (error instanceof ConflictError) {
        try {
          setConflicts(await inspectConflicts(error.paths))
          setSyncStatus('Review both versions and confirm which one to keep.')
          window.location.hash = '#/conflict'
        } catch {
          setSyncStatus('A sync conflict was detected. Local changes are preserved, but the versions could not be loaded.')
        }
      } else if (error instanceof GitHubError) {
        setSyncStatus(friendlyGitHubError(error.status))
      } else {
        setSyncStatus('Sync could not finish. Check your connection and try again.')
      }
    }
  }

  const chooseConflict = async (conflict: SyncConflict, choice: 'mine' | 'theirs') => {
    try {
      await resolveVaultConflict(conflict, choice)
      await syncNow()
    } catch (error) {
      if (error instanceof ConflictError) {
        await syncNow()
      } else {
        setSyncStatus('Could not apply that choice. The local and remote versions were left unchanged.')
      }
    }
  }

  useEffect(() => {
    if (!unlocked) return
    const timer = createAutoLockTimer(() => {
      lock()
      setConflicts([])
      setUnlocked(false)
    })
    const sync = createSyncScheduler(syncNow)
    if (navigator.onLine) void sync.syncNow()
    else void syncNow()
    return () => {
      timer.dispose()
      sync.dispose()
    }
  }, [unlocked])

  return (
    <HashRouter>
      <PwaUpdatePrompt />
      {!unlocked ? (
        <Routes>
          <Route path="/owner/setup" element={<SetupScreen onUnlocked={() => setUnlocked(true)} />} />
          <Route path="/recover" element={<RecoveryScreen onUnlocked={() => setUnlocked(true)} />} />
          <Route path="/join/:box" element={<JoinScreen onUnlocked={() => setUnlocked(true)} />} />
          <Route path="/join" element={<JoinScreen onUnlocked={() => setUnlocked(true)} />} />
          <Route path="*" element={<LockScreen onUnlocked={() => setUnlocked(true)} />} />
        </Routes>
      ) : (
      <Routes>
        <Route element={<AppLayout canEdit={canEdit} syncStatus={syncStatus} onSync={() => void syncNow()} onLocked={() => { lock(); setConflicts([]); setUnlocked(false) }} />}>
          <Route index element={<Navigate to="/home" replace />} />
          <Route path="/home" element={<HomeScreen />} />
          <Route path="/person/:id" element={<PersonPage />} />
          <Route path="/person/:id/edit" element={<EditorOnly canEdit={canEdit}><PersonEditRoute /></EditorOnly>} />
          <Route
            path="/person/new"
            element={
              <EditorOnly canEdit={canEdit}>
                <PersonForm
                  onSaved={() => { window.location.hash = '#/home' }}
                  onCancelled={() => { window.location.hash = '#/home' }}
                />
              </EditorOnly>
            }
          />
          <Route path="/records" element={<EmptyScreen title="Records" />} />
          <Route
            path="/add"
            element={<EditorOnly canEdit={canEdit}><AddScreen /></EditorOnly>}
          />
          <Route path="/more" element={<MoreScreen canEdit={canEdit} />} />
          <Route path="/setup" element={<EditorOnly canEdit={canEdit}><SetupScreen onUnlocked={() => setUnlocked(true)} /></EditorOnly>} />
          <Route path="/document/:path" element={<DocumentViewer />} />
          <Route path="/review" element={<EditorOnly canEdit={canEdit}><ReviewInbox /></EditorOnly>} />
          <Route path="/batch" element={<EditorOnly canEdit={canEdit}><BatchScreen /></EditorOnly>} />
          <Route path="/new-person" element={<EditorOnly canEdit={canEdit}><NewPersonQueue /></EditorOnly>} />
          <Route path="/insurance/:id" element={<PolicyDetailScreen />} />
          <Route path="/insurance" element={<InsuranceScreen />} />
          <Route path="/health" element={<HealthScreen />} />
          <Route path="/invite" element={<EditorOnly canEdit={canEdit}><InviteScreen /></EditorOnly>} />
          <Route path="/members" element={<EditorOnly canEdit={canEdit}><MembersScreen /></EditorOnly>} />
          <Route path="/join/:box" element={<JoinScreen onUnlocked={() => setUnlocked(true)} />} />
          <Route path="/backup" element={<BackupScreen />} />
          <Route path="/ai" element={<EditorOnly canEdit={canEdit}><AISettings /></EditorOnly>} />
          <Route
            path="/conflict"
            element={<ConflictScreen conflicts={conflicts} onChoose={chooseConflict} />}
          />
          <Route path="*" element={<Navigate to="/home" replace />} />
        </Route>
      </Routes>
      )}
    </HashRouter>
  )
}

export default App
