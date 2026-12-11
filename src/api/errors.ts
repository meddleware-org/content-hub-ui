// The per-target problems an enqueue can return, and the plain words for every error the service documents (RFC 9457 problem details, D178).
import { matchProblem, type KnownProblem, type Problem } from '@meddleware/web-utils'
import type { TargetProblem } from './types.js'

/** What the API (or the network) said went wrong. */
export class ApiError extends Error {
  /** HTTP status, or 0 when no answer arrived. */
  readonly status: number
  /** The service's stable code (`invalid`, `conflict`, …) when it sent one. */
  readonly code: string | null
  // The targets the server refused and why (empty unless the request was an enqueue).
  readonly problems: TargetProblem[]
  /** The RFC 9457 problem the service answered with (its `error` code is among the extensions), or null when no answer arrived. */
  readonly problem: Problem | null

  /** Build the error; `problems` is empty unless the answer listed some, and `problem` is null unless a response was read. */
  constructor(status: number, code: string | null, message: string, problems: TargetProblem[] = [], problem: Problem | null = null) {
    // The message is the server's own text (or a fixed phrase); `describeError` decides what a person reads.
    super(message)
    // A stable name, so a log line or a test can recognise it.
    this.name = 'ApiError'
    // The HTTP status (0 when no answer arrived).
    this.status = status
    // The service's stable code, if any.
    this.code = code
    // Kept for the form to show next to each target.
    this.problems = problems
    // Kept so the words for a person come from the shared table, not from the status alone.
    this.problem = problem
  }
}

/** The session ended: the API answered 401, or the access gateway redirected or returned its sign-in page. */
export class SessionExpiredError extends ApiError {
  constructor() {
    // A 401 with the stable `unauthorized` code and a fixed message.
    super(401, 'unauthorized', 'Your session has expired.')
    // So `instanceof` and the name both identify it.
    this.name = 'SessionExpiredError'
  }
}

/**
 * Every error the service documents (its `error` code, see the admin API's error model), in the words a person reads: what happened, then what to do (the copy standard).
 * Keyed by the code; a status key covers what a gateway or proxy answers without one. A `conflict` or `invalid` sentence is replaced by the server's own text when it sent one,
 * because that text names the field or the thing in the way.
 */
const BY_CODE = {
  bad_request: { sentence: 'The request was not understood.', next: 'Reload the page; if it persists, report it.' },
  unauthorized: { sentence: 'Your session has expired.', next: 'Sign in again; unsaved drafts are kept on this device.' },
  forbidden: { sentence: 'The server refused this request: you may not have the admin role, or the page is out of date.', next: 'Reload the page.' },
  not_found: { sentence: 'That item no longer exists. It may have been removed.', next: 'Reload the list.' },
  conflict: { sentence: 'That conflicts with the current state.', next: 'Reload and check.' },
  invalid: { sentence: 'The server refused a value.', next: 'Check the fields.' },
  unavailable: { sentence: 'The service is temporarily unavailable.', next: 'Try again in a moment; nothing was changed.' },
  internal: { sentence: 'The server had an internal problem.', next: 'Try again; if it persists, report it.' },
} satisfies Record<string, KnownProblem>

/** The table `describeError` reads: the codes above, and the statuses a gateway or proxy answers without a code (the same words for the same case). */
export const KNOWN_PROBLEMS: Readonly<Record<string, KnownProblem>> = {
  ...BY_CODE,
  '400': BY_CODE.bad_request,
  '401': BY_CODE.unauthorized,
  '403': BY_CODE.forbidden,
  '404': BY_CODE.not_found,
  '409': BY_CODE.conflict,
  '422': BY_CODE.invalid,
  '500': BY_CODE.internal,
  '503': BY_CODE.unavailable,
  '413': { sentence: 'That is too large to send.', next: 'Send less at a time.' },
  '429': { sentence: 'Too many requests at once.', next: 'Wait a moment and try again.' },
  '502': { sentence: 'The server could not be reached through the gateway.', next: 'Try again in a moment.' },
  '504': { sentence: 'The server took too long to answer.', next: 'Try again in a moment.' },
}

/** The codes whose own server text replaces the table's sentence: it says which value or which thing, which a fixed sentence cannot. */
const SERVER_WORDS = new Set(['conflict', 'invalid'])

/**
 * A message for a person: what happened, then what to do. The words come from {@link KNOWN_PROBLEMS} by the service's code (else the status); the server's own text is shown only for the
 * two codes in `SERVER_WORDS`, so no internals leak into the page.
 */
export function describeError(e: unknown): string {
  // The session ended: say how to continue and that drafts are safe.
  if (e instanceof SessionExpiredError) return 'Your session has expired. Sign in again; unsaved drafts are kept on this device.'
  // Anything that is not an API error is a fault in the console itself.
  if (!(e instanceof ApiError)) return 'Something went wrong in the console. Reload the page and try again.'
  // No answer at all: the network or the server.
  if (e.status === 0) return 'The server could not be reached. Check your connection and try again.'
  // The problem the service sent; an error built without one (a test, an older caller) is read from its status and code.
  const problem: Problem = e.problem ?? { type: 'about:blank', title: '', status: e.status, extensions: e.code ? { error: e.code } : {} }
  const row = matchProblem(problem, KNOWN_PROBLEMS)
  // A status the table does not know: the server's message for a 4xx, a fixed sentence for anything else.
  if (!row) return e.status >= 500 ? 'The server had an internal problem. Try again; if it persists, report it.' : e.message || `Unexpected answer (${e.status}).`
  // The server's own words for the two codes that name a field or a thing, else the table's sentence.
  const sentence = SERVER_WORDS.has(String(e.code)) && e.message ? e.message : row.sentence
  return row.next ? `${sentence} ${row.next}` : sentence
}
