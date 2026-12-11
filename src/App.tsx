import { useState } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from './app/AppLayout'
import { LockScreen } from './features/lock/LockScreen'
import { isUnlocked, lock } from './store/session'

const EmptyScreen = ({ title }: { title: string }) => (
  <section className="space-y-2">
    <h1 className="text-2xl font-semibold text-primary">{title}</h1>
    <p className="text-muted">This area is ready for P1 and later tasks.</p>
  </section>
)

export function App() {
  const [unlocked, setUnlocked] = useState(isUnlocked())

  if (!unlocked) {
    return <LockScreen onUnlocked={() => setUnlocked(true)} />
  }

  return (
    <HashRouter>
      <Routes>
        <Route element={<AppLayout onLocked={() => { lock(); setUnlocked(false) }} />}>
          <Route index element={<Navigate to="/home" replace />} />
          <Route path="/home" element={<EmptyScreen title="FamilyCare" />} />
          <Route path="/records" element={<EmptyScreen title="Records" />} />
          <Route path="/add" element={<EmptyScreen title="Add record" />} />
          <Route path="/insurance" element={<EmptyScreen title="Insurance" />} />
          <Route path="/more" element={<EmptyScreen title="More" />} />
          <Route path="*" element={<Navigate to="/home" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  )
}

export default App
