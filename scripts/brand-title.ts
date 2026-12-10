// The page's <title> follows the brand name: the same build value (VITE_BRAND_NAME, default "Content hub") the header and the web manifest use, so a
// deployment that names its hub shows that name in the browser tab too, and there is one value to change (CONF lens, single source).
// Read by vite.config.ts at build time; nothing here reaches the browser bundle.
import type { Plugin } from 'vite'

/** Escape text for the body of an HTML element: the brand name comes from a build argument, so it is never trusted as markup. */
export function escapeHtml(text: string): string {
  // The five characters that can end or start markup, each as its entity.
  const entities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
  return text.replace(/[&<>"']/g, (c) => entities[c] as string)
}

/** Replace the title of the built page with the brand name (escaped). A function replaces the text, so `$&` and the like in a name stay literal. */
export function setTitle(html: string, name: string): string {
  return html.replace(/<title>[^<]*<\/title>/, () => `<title>${escapeHtml(name)}</title>`)
}

/** A Vite plugin that sets the page title from the brand name when the page is built or served. */
export function brandTitle(name: string): Plugin {
  return { name: 'content-hub:brand-title', transformIndexHtml: (html) => setTitle(html, name) }
}
