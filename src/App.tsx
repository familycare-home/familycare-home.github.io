import { useEffect, useState } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from './app/AppLayout'
import { LockScreen } from './features/lock/LockScreen'
import { isUnlocked, lock } from './store/session'
import { createAutoLockTimer } from './store/autolock'
import { PersonForm } from './features/person/PersonForm'
import { HomeScreen } from './features/home/HomeScreen'
import { PersonPage } from './features/person/PersonPage'
import { SetupScreen } from './features/setup/SetupScreen'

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
    return timer.dispose
  }, [unlocked])

  if (!unlocked) {
    return <LockScreen onUnlocked={() => setUnlocked(true)} />
  }

  return (
    <HashRouter>
      <Routes>
        <Route element={<AppLayout onLocked={() => { lock(); setUnlocked(false) }} />}>
          <Route index element={<Navigate to="/home" replace />} />
          <Route path="/home" element={<HomeScreen />} />
          <Route path="/person/:id" element={<PersonPage />} />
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
            element={
              <PersonForm
                onSaved={() => { window.location.hash = '#/home' }}
                onCancelled={() => { window.location.hash = '#/home' }}
              />
            }
          />
          <Route path="/insurance" element={<EmptyScreen title="Insurance" />} />
          <Route path="/more" element={<EmptyScreen title="More" />} />
          <Route path="/setup" element={<SetupScreen />} />
          <Route path="*" element={<Navigate to="/home" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  )
}

export default App
