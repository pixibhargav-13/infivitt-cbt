/**
 * HTTP client for the Infivitt CBT backend.
 *
 * - Bearer access token on every call; on a 401 the refresh token is exchanged once (single
 *   flight, shared by concurrent calls) and the call retried. If that fails the session is over.
 * - Errors surface as {@link ApiError} carrying the server's human-readable message.
 * - Tokens live in localStorage ("keep me signed in") or sessionStorage (this tab only).
 */

export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080").replace(/\/$/, "");

const TOKEN_KEY = "infivitt-cbt-auth";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

interface Tokens {
  accessToken: string;
  refreshToken: string;
}

let tokens: Tokens | null = null;
let loaded = false;
let onSessionExpired: (() => void) | null = null;

function storageFor(remember: boolean) {
  return remember ? window.localStorage : window.sessionStorage;
}

function loadTokens() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  const raw = window.localStorage.getItem(TOKEN_KEY) ?? window.sessionStorage.getItem(TOKEN_KEY);
  if (raw) {
    try {
      tokens = JSON.parse(raw);
    } catch {
      tokens = null;
    }
  }
}

function remembered() {
  return typeof window !== "undefined" && window.localStorage.getItem(TOKEN_KEY) !== null;
}

export const authTokens = {
  has(): boolean {
    loadTokens();
    return !!tokens;
  },
  refreshToken(): string | null {
    loadTokens();
    return tokens?.refreshToken ?? null;
  },
  set(t: Tokens | null, remember = remembered()) {
    loadTokens();
    tokens = t;
    window.localStorage.removeItem(TOKEN_KEY);
    window.sessionStorage.removeItem(TOKEN_KEY);
    if (t) storageFor(remember).setItem(TOKEN_KEY, JSON.stringify(t));
  },
  onExpired(fn: () => void) {
    onSessionExpired = fn;
  },
};

let refreshing: Promise<boolean> | null = null;

async function refreshTokens(): Promise<boolean> {
  if (!tokens?.refreshToken) return false;
  refreshing ??= (async () => {
    try {
      const res = await fetch(`${API_URL}/api/v1/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken: tokens!.refreshToken }),
      });
      if (!res.ok) return false;
      const body = await res.json();
      authTokens.set({ accessToken: body.accessToken, refreshToken: body.refreshToken });
      return true;
    } catch {
      return false;
    } finally {
      setTimeout(() => (refreshing = null), 0);
    }
  })();
  return refreshing;
}

async function errorFrom(res: Response): Promise<ApiError> {
  let message = res.status === 403 ? "You don't have access to this." : `Request failed (${res.status})`;
  try {
    const body = await res.json();
    const msgs: string[] = (body?.errors ?? []).map((e: { message?: string }) => e.message).filter(Boolean);
    if (msgs.length) message = msgs.join(" ");
  } catch {
    /* non-JSON body */
  }
  return new ApiError(res.status, message);
}

export interface RequestOptions {
  /** Return the body as text instead of JSON (CSV export). */
  text?: boolean;
  /** Keep the request alive while the page unloads (final exam autosave). */
  keepalive?: boolean;
  /** Skip auth and refresh (sign-in endpoints). */
  anonymous?: boolean;
  /** Send this multipart form instead of a JSON body (file upload). */
  form?: FormData;
  /** Return the body as a Blob (file download). */
  blob?: boolean;
}

export async function api<T = unknown>(method: string, path: string, body?: unknown, opts: RequestOptions = {}): Promise<T> {
  loadTokens();
  const send = () =>
    fetch(`${API_URL}${path}`, {
      method,
      headers: {
        Accept: opts.blob ? "*/*" : opts.text ? "text/csv" : "application/json",
        // A multipart body sets its own Content-Type (with the boundary).
        ...(body !== undefined && !opts.form ? { "Content-Type": "application/json" } : {}),
        ...(!opts.anonymous && tokens ? { Authorization: `Bearer ${tokens.accessToken}` } : {}),
      },
      body: opts.form ?? (body !== undefined ? JSON.stringify(body) : undefined),
      keepalive: opts.keepalive,
    });

  let res: Response;
  try {
    res = await send();
    if (res.status === 401 && !opts.anonymous && tokens) {
      if (await refreshTokens()) {
        res = await send();
      } else {
        authTokens.set(null);
        onSessionExpired?.();
        throw new ApiError(401, "Your session has expired. Please sign in again.");
      }
    }
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw new ApiError(0, "Can't reach the server. Check your connection and try again.");
  }
  if (!res.ok) throw await errorFrom(res);
  if (res.status === 204) return undefined as T;
  if (opts.blob) return (await res.blob()) as T;
  if (opts.text) return (await res.text()) as T;
  const txt = await res.text();
  return (txt ? JSON.parse(txt) : undefined) as T;
}

export const get = <T>(path: string, opts?: RequestOptions) => api<T>("GET", path, undefined, opts);
export const post = <T>(path: string, body?: unknown, opts?: RequestOptions) => api<T>("POST", path, body, opts);
export const put = <T>(path: string, body?: unknown, opts?: RequestOptions) => api<T>("PUT", path, body, opts);
/** Multipart upload; the form carries the file and any plain fields. */
export const upload = <T>(path: string, form: FormData) => api<T>("POST", path, undefined, { form });
/** A file behind sign-in, fetched with the access token (a plain link would not send it). */
export const download = (path: string) => api<Blob>("GET", path, undefined, { blob: true });
export const del = (path: string) => api<void>("DELETE", path);

/** Every page of a paged list endpoint. */
export async function getAll<T>(path: string): Promise<T[]> {
  const out: T[] = [];
  const sep = path.includes("?") ? "&" : "?";
  for (let page = 0; ; page++) {
    const res = await get<{ items: T[]; totalPages: number }>(`${path}${sep}page=${page}&size=1000`);
    out.push(...res.items);
    if (page + 1 >= res.totalPages) break;
  }
  return out;
}

export const errorMessage = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");
