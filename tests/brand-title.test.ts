// The page title follows the brand name (scripts/brand-title.ts): it replaces the title, never trusts the name as markup, and leaves the rest of the page alone.
import { describe, expect, it } from 'vitest'
import { brandTitle, escapeHtml, setTitle } from '../scripts/brand-title'

// A page as the build sees it: a title, and a script tag that must survive untouched.
const PAGE = '<html><head><title>Content hub</title></head><body><script src="/x.js"></script></body></html>'

describe('the page title', () => {
  it('becomes the brand name and nothing else changes', () => {
    expect(setTitle(PAGE, 'Acme Hub')).toBe(PAGE.replace('Content hub', 'Acme Hub'))
  })

  // The name is a build argument: markup characters in it are text in the title, and `$&` is not a replacement pattern.
  it('escapes markup and keeps replacement patterns literal', () => {
    expect(escapeHtml(`<b>&"'`)).toBe('&lt;b&gt;&amp;&quot;&#39;')
    expect(setTitle(PAGE, '</title><script>x</script>')).toContain('<title>&lt;/title&gt;&lt;script&gt;x&lt;/script&gt;</title>')
    expect(setTitle(PAGE, 'A $& B')).toContain('<title>A $&amp; B</title>')
  })

  it('is a Vite plugin that transforms the page', () => {
    const plugin = brandTitle('Acme Hub')
    expect(plugin.name).toBe('content-hub:brand-title')
    const transform = plugin.transformIndexHtml as (html: string) => string
    expect(transform(PAGE)).toContain('<title>Acme Hub</title>')
  })
})
