import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AppLayout } from './app/AppLayout'

describe('FamilyCare foundation', () => {
  it('renders the responsive navigation', () => {
    const markup = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/home']}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="home" element={<h1>FamilyCare</h1>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    )
    expect(markup).toContain('FamilyCare')
    expect(markup).toContain('Home')
    expect(markup).toContain('Records')
    expect(markup).toContain('Insurance')
  })
})
