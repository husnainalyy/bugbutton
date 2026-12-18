const FIRST_READ_MS = 4_000;
const LAST_READ_MS = 10_000;
const WRITE_MS = 15_000;

function withLimit(input: RequestInfo | URL, init: RequestInit | undefined, ms: number) {
  const limit = AbortSignal.timeout(ms);
  return fetch(input, { ...init, signal: init?.signal ? AbortSignal.any([init.signal, limit]) : limit });
}

/**
 * The fetch our server uses for Supabase. Without a limit, one lost connection can hold a page
 * for over a minute. A read that gets no answer is asked again once. A write is never repeated,
 * because the first one may have arrived.
 */
export async function fetchWithLimit(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const method = (init?.method ?? "GET").toUpperCase();
  if (method !== "GET" && method !== "HEAD") return withLimit(input, init, WRITE_MS);

  try {
    return await withLimit(input, init, FIRST_READ_MS);
  } catch (error) {
    if (init?.signal?.aborted || !(error instanceof Error) || error.name !== "TimeoutError") throw error;
  }

  try {
    return await withLimit(input, init, LAST_READ_MS);
  } catch (error) {
    // The Supabase client repeats a failed read up to three times, but not one that was aborted.
    if (error instanceof Error && error.name === "TimeoutError") {
      throw new DOMException("Supabase did not answer in time", "AbortError");
    }
    throw error;
  }
}
