// Tests of the HTTP layer (src/api/http.ts) and the words for a failure (src/api/errors.ts): same-origin only, the CSRF header on writes, three signs that the session ended,
// the service's error body, an unreachable server, and messages for people that never leak internals.
import { describe, expect, it, vi } from 'vitest'
import { ApiError, KNOWN_PROBLEMS, SessionExpiredError, describeError } from '../src/api/errors.js'
import { createHttp } from '../src/api/http.js'

/** A fetch response with this status, body and content type (a 204 has no body). */
function reply(status: number, body: unknown, type = 'application/json', extra: Partial<ResponseInit> = {}): Response {
  return new Response(status === 204 ? null : typeof body === 'string' ? body : JSON.stringify(body), { status, headers: { 'content-type': type }, ...extra })
}

/** An HTTP client over a mocked fetch: the calls it made and a spy for the end-of-session callback. */
function client(f: (url: string, init: RequestInit) => Promise<Response> | Response) {
  const calls: Array<{ url: string; init: RequestInit }> = []
  const expired = vi.fn()
  const fetchMock = (async (url: string, init: RequestInit) => {
    calls.push({ url, init })
    return f(url, init)
  }) as unknown as typeof fetch
  return { http: createHttp({ fetch: fetchMock, onSessionExpired: expired }), calls, expired }
}

describe('the HTTP layer', () => {
  // Every request goes to the admin prefix on this origin, with no credentials of its own and the CSRF header exactly on the writes.
  it('talks only to /api/v1 on this origin, with the CSRF header on writes and not on reads', async () => {
    const { http, calls } = client(() => reply(200, { ok: true }))
    await http.get('/stats', { a: 1, b: undefined, c: '', d: null, e: 'x y' })
    await http.post('/posts', { title: 't' })
    await http.put('/budgets', {})
    await http.patch('/posts/1', {})
    await http.del('/tasks/1/links/2').catch(() => undefined)
    expect(calls.map((c) => c.url)).toEqual(['/api/v1/stats?a=1&e=x+y', '/api/v1/posts', '/api/v1/budgets', '/api/v1/posts/1', '/api/v1/tasks/1/links/2'])
    for (const { init } of calls) {
      expect(init.credentials).toBe('same-origin')
      expect(init.redirect).toBe('manual')
      const headers = init.headers as Record<string, string>
      const has = Object.keys(headers).some((h) => h.toLowerCase() === 'x-content-hub-request')
      expect(has, `${init.method}`).toBe(init.method !== 'GET')
      expect(Object.keys(headers).map((h) => h.toLowerCase())).not.toContain('authorization')
    }
  })

  // Each of the four signs of an ended session raises the same error, and the console is told only once.
  it('treats a 401, a redirect to sign-in and a sign-in page as the session ending, and says so once', async () => {
    for (const make of [
      () => reply(401, { error: 'unauthorized', message: 'x' }),
      () => ({ type: 'opaqueredirect', status: 0, ok: false, headers: new Headers() }) as unknown as Response,
      () => reply(302, '', 'text/html'),
      () => reply(200, '<!doctype html><title>Sign in</title>', 'text/html'),
    ]) {
      const { http, expired } = client(make)
      await expect(http.get('/me')).rejects.toBeInstanceOf(SessionExpiredError)
      await expect(http.get('/me')).rejects.toBeInstanceOf(SessionExpiredError)
      expect(expired).toHaveBeenCalledTimes(1)
    }
  })

  // A service that signs people in itself names where a sign-in starts in its 401; only a short same-site /auth/ path is believed.
  it('hands the console the sign-in path a 401 names, and ignores anything that is not a same-site /auth/ path', async () => {
    const hint = async (signIn: unknown) => {
      const { http, expired } = client(() => reply(401, { error: 'unauthorized', message: 'x', signIn }))
      await expect(http.get('/me')).rejects.toBeInstanceOf(SessionExpiredError)
      return expired.mock.calls[0]?.[0]
    }
    expect(await hint('/auth/login')).toBe('/auth/login')
    for (const bad of ['https://evil.example/auth/login', '//evil.example/auth/login', '/other', 'javascript:alert(1)', 42, null, undefined]) {
      expect(await hint(bad), String(bad)).toBeUndefined()
    }
    // A 401 with no JSON body at all still ends the session, with no hint.
    const { http, expired } = client(() => reply(401, 'nope', 'text/plain'))
    await expect(http.get('/me')).rejects.toBeInstanceOf(SessionExpiredError)
    expect(expired).toHaveBeenCalledWith(undefined)
  })

  // The service's code, message and per-target problems survive into the error.
  it('maps the service error body, including the targets enqueue refused', async () => {
    const { http } = client(() =>
      reply(422, { error: 'invalid', message: 'some targets were refused', problems: [{ target_id: 3, problem: 'BLUESKY does not fit' }] }),
    )
    const e = await http.post('/posts/1/enqueue', {}).catch((x: unknown) => x)
    expect(e).toBeInstanceOf(ApiError)
    expect((e as ApiError).status).toBe(422)
    expect((e as ApiError).code).toBe('invalid')
    expect((e as ApiError).problems).toEqual([{ target_id: 3, problem: 'BLUESKY does not fit' }])
  })

  // No answer is status 0; a 204 resolves to nothing.
  it('reports an unreachable server as status 0, and a 204 as nothing', async () => {
    const down = client(() => {
      throw new TypeError('Failed to fetch')
    })
    expect(await down.http.get('/me').catch((x: unknown) => x)).toMatchObject({ status: 0 })
    const none = client(() => reply(204, null))
    expect(await none.http.del('/tasks/1/links/2')).toBeUndefined()
  })

  // What a person reads is fixed text, except where the server's own wording explains something they can act on.
  it('writes messages for people, without leaking internals', () => {
    expect(describeError(new SessionExpiredError())).toContain('Sign in again')
    expect(describeError(new ApiError(0, null, 'network'))).toContain('could not be reached')
    expect(describeError(new ApiError(403, 'forbidden', 'secret detail'))).not.toContain('secret detail')
    expect(describeError(new ApiError(404, 'not_found', 'x'))).toContain('no longer exists')
    expect(describeError(new ApiError(409, 'conflict', 'target 3 already has a live instance of this post'))).toContain('already has a live instance')
    expect(describeError(new ApiError(422, 'invalid', 'secret_ref is the NAME of an environment variable'))).toContain('secret_ref')
    expect(describeError(new ApiError(503, 'unavailable', 'keto'))).toContain('temporarily unavailable')
    // The cause stays out of the sentence (the server's own wording, here a dependency's name, is not shown for a 503).
    expect(describeError(new ApiError(503, 'unavailable', 'keto'))).not.toMatch(/keto|database|VITE_/i)
    expect(describeError(new ApiError(500, 'internal', 'stack trace here'))).not.toContain('stack trace')
    expect(describeError(new Error('boom'))).not.toContain('boom')
  })

  // The service's documented codes (its error model: bad_request, unauthorized, forbidden, not_found, conflict, invalid, unavailable, internal), with the status each answers with.
  const DOCUMENTED: Array<[string, number]> = [
    ['bad_request', 400],
    ['forbidden', 403],
    ['not_found', 404],
    ['conflict', 409],
    ['invalid', 422],
    ['unavailable', 503],
    ['internal', 500],
  ]

  // FU-0279: every error the service documents reads as a plain sentence and a next step, never the raw code or the server's internals.
  it.each(DOCUMENTED)('shows a sentence and a next step for %s (%i)', (code, status) => {
    const words = describeError(new ApiError(status, code, ''))
    expect(words).toBe(`${KNOWN_PROBLEMS[code]?.sentence} ${KNOWN_PROBLEMS[code]?.next}`)
    expect(words).not.toMatch(/[a-z]+_[a-z]+/)
    expect(words).not.toMatch(/HTTP \d|undefined/)
  })

  // The two codes that name a field or a thing show the server's own words, then still say what to do.
  it('keeps the server words for conflict and invalid, with the next step', () => {
    expect(describeError(new ApiError(409, 'conflict', 'target 3 already has a live instance'))).toBe('target 3 already has a live instance Reload and check.')
    expect(describeError(new ApiError(422, 'invalid', 'secret_ref is the NAME of an environment variable'))).toContain('Check the fields.')
  })

  // A gateway answers without the service's code: the status finds the row.
  it('finds the words by status when there is no code (a gateway or a proxy)', () => {
    expect(describeError(new ApiError(413, null, ''))).toContain('too large')
    expect(describeError(new ApiError(429, null, ''))).toContain('Wait a moment')
    expect(describeError(new ApiError(502, null, ''))).toContain('Try again')
    // An unknown 4xx falls back to the server's message, and an unknown 5xx to a fixed sentence.
    expect(describeError(new ApiError(418, null, 'teapot'))).toBe('teapot')
    expect(describeError(new ApiError(599, null, 'secret'))).not.toContain('secret')
  })

  // The problem the service sent is kept on the error, with its code among the extensions, whether it sent problem+json or the older plain JSON.
  it('attaches the problem to the error', async () => {
    const problem = { type: 'about:blank', title: 'Conflict', status: 409, detail: 'x', error: 'conflict', message: 'x' }
    const a = client(() => reply(409, problem, 'application/problem+json'))
    const e1 = (await a.http.get('/x').catch((e: unknown) => e)) as ApiError
    expect(e1.problem?.status).toBe(409)
    expect(e1.problem?.extensions.error).toBe('conflict')
    const b = client(() => reply(409, { error: 'conflict', message: 'x' }, 'application/json'))
    const e2 = (await b.http.get('/x').catch((e: unknown) => e)) as ApiError
    expect(e2.problem?.type).toBe('about:blank')
    expect(e2.problem?.extensions.error).toBe('conflict')
  })
})
