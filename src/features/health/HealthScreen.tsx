import { useState } from 'react'
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

export function HealthScreen() {
  const [values, setValues] = useState([{ date: '2026-12-11', value: 6.1 }])
  const [value, setValue] = useState('')
  return (
    <section className="space-y-5">
      <h1 className="text-2xl font-semibold">Health</h1>
      <div className="rounded-xl border border-border bg-surface p-4">
        <h2 className="mb-3 font-semibold">HbA1c trend</h2>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={values}>
              <XAxis dataKey="date" /><YAxis /><Tooltip />
              <Line type="monotone" dataKey="value" stroke="#174c4c" />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-3 flex gap-2">
          <input aria-label="Lab value" type="number" value={value} onChange={(event) => setValue(event.target.value)} className="min-h-touch rounded-lg border px-3" />
          <button type="button" onClick={() => { if (value) setValues((current) => [...current, { date: new Date().toISOString().slice(0, 10), value: Number(value) }]); setValue('') }} className="min-h-touch rounded-lg bg-primary px-4 text-white">Add confirmed value</button>
        </div>
      </div>
    </section>
  )
}
