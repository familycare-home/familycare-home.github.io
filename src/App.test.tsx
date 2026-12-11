import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('FamilyCare foundation', () => {
  it('renders the app name', () => {
    expect(renderToStaticMarkup(<App />)).toContain('<h1>FamilyCare</h1>')
  })
})
