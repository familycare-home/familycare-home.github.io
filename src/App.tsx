import { useEffect, useState } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from './app/AppLayout'
import { LockScreen } from './features/lock/LockScreen'
import { isUnlocked, lock } from './store/session'
import { createAutoLockTimer } from './store/autolock'
import { createSyncScheduler } from './store/syncEngine'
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

const EmptyScreen = ({ title }: { title: string }) => (
  <section className="space-y-2">
    <h1 className="text-2xl font-semibold text-primary">{title}</h1>
    <p className="text-muted">This area is ready for P1 and later tasks.</p>
  </section>
)

export function App() {
  const [unlocked, setUnlocked] = useState(isUnlocked())

  useEffect(() => {
    if (!unlocked) return
    const timer = createAutoLockTimer(() => {
      lock()
      setUnlocked(false)
    })
    const sync = createSyncScheduler(async () => undefined)
    void sync.syncNow()
    return () => {
      timer.dispose()
      sync.dispose()
    }
  }, [unlocked])

  return (
    <HashRouter>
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
        <Route element={<AppLayout onLocked={() => { lock(); setUnlocked(false) }} />}>
          <Route index element={<Navigate to="/home" replace />} />
          <Route path="/home" element={<HomeScreen />} />
          <Route path="/person/:id" element={<PersonPage />} />
          <Route path="/person/:id/edit" element={<PersonEditRoute />} />
          <Route
            path="/person/new"
            element={
              <PersonForm
                onSaved={() => { window.location.hash = '#/home' }}
                onCancelled={() => { window.location.hash = '#/home' }}
              />
            }
          />
          <Route path="/records" element={<EmptyScreen title="Records" />} />
          <Route
            path="/add"
            element={<AddScreen />}
          />
          <Route path="/more" element={<EmptyScreen title="More" />} />
          <Route path="/setup" element={<SetupScreen onUnlocked={() => setUnlocked(true)} />} />
          <Route path="/document/:path" element={<DocumentViewer />} />
          <Route path="/review" element={<ReviewInbox />} />
          <Route path="/batch" element={<BatchScreen />} />
          <Route path="/new-person" element={<NewPersonQueue />} />
          <Route path="/insurance/:id" element={<PolicyDetailScreen />} />
          <Route path="/insurance" element={<InsuranceScreen />} />
          <Route path="/health" element={<HealthScreen />} />
          <Route path="/invite" element={<InviteScreen />} />
          <Route path="/join/:box" element={<JoinScreen onUnlocked={() => setUnlocked(true)} />} />
          <Route path="/backup" element={<BackupScreen />} />
          <Route path="/ai" element={<AISettings />} />
          <Route
            path="/conflict"
            element={
              <ConflictScreen
                mine={{}}
                theirs={{}}
                onChoose={() => undefined}
              />
            }
          />
          <Route path="*" element={<Navigate to="/home" replace />} />
        </Route>
      </Routes>
      )}
    </HashRouter>
  )
}

export default App
