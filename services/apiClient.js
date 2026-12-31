/**
 * Unified API Client for Vardhman School Uniforms
 *
 * Uses same-origin `/api/v1` (proxied to Railway via Next.js rewrites()) in the browser
 * so httpOnly auth cookies, CSRF protection, and SSE work seamlessly across Vercel + Railway.
 */

const USE_MOCK_DATA =
  typeof process !== "undefined" &&
  process.env.NEXT_PUBLIC_USE_MOCK_DATA !== "false";

const PUBLIC_API_BASE_URL =
  (typeof process !== "undefined" && process.env.NEXT_PUBLIC_API_BASE_URL) ||
  "/api/v1";

const SERVER_BACKEND_ORIGIN =
  (typeof process !== "undefined" && process.env.BACKEND_API_URL) ||
  "https://vardhmanbackend-production.up.railway.app";

const CSRF_STORAGE_KEY = "vardhman-csrf-token";
const NO_REFRESH_PATHS = new Set([
  "auth/customer/login",
  "auth/login",
  "auth/register",
  "auth/google",
  "auth/refresh",
  "auth/logout",
]);

let inMemoryCsrfToken = "";
let refreshPromise = null;
let sessionExpiredHandler = null;

export function isMockMode() {
  return USE_MOCK_DATA;
}

export function getApiBaseUrl() {
  if (typeof window === "undefined") {
    return `${SERVER_BACKEND_ORIGIN.replace(/\/+$/, "")}/api/v1`;
  }
  return PUBLIC_API_BASE_URL.replace(/\/+$/, "");
}

export function setSessionExpiredHandler(handler) {
  sessionExpiredHandler = handler;
}

export function setCsrfToken(token) {
  inMemoryCsrfToken = typeof token === "string" ? token : "";
  if (typeof window !== "undefined") {
    try {
      if (inMemoryCsrfToken) sessionStorage.setItem(CSRF_STORAGE_KEY, inMemoryCsrfToken);
      else sessionStorage.removeItem(CSRF_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }
}

export function getCsrfToken() {
  if (inMemoryCsrfToken) return inMemoryCsrfToken;
  if (typeof window === "undefined") return "";
  try {
    const match = document.cookie.match(/(?:^|;\s*)vsu_csrf=([^;]+)/);
    if (match) return decodeURIComponent(match[1]);
    return sessionStorage.getItem(CSRF_STORAGE_KEY) || "";
  } catch {
    return "";
  }
}

export function createIdempotencyKey(prefix = "web-ord") {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createErrorResponse(
  message,
  status = 500,
  code = "API_ERROR",
  details = null
) {
  return {
    success: false,
    data: null,
    totalCount: null,
    error: {
      message: message || "An unexpected error occurred",
      status,
      code,
      details,
    },
  };
}

export function createSuccessResponse(data, totalCount = null) {
  return {
    success: true,
    data,
    totalCount,
    error: null,
  };
}

async function refreshSessionOnce() {
  if (typeof window === "undefined") return false;
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const headers = {
          "Content-Type": "application/json",
          "x-client-type": "web",
        };
        const csrf = getCsrfToken();
        if (csrf) headers["X-CSRF-Token"] = csrf;
        const res = await fetch(`${getApiBaseUrl()}/auth/refresh`, {
          method: "POST",
          credentials: "include",
          headers,
          body: JSON.stringify({}),
        });
        if (!res.ok) {
          setCsrfToken("");
          return false;
        }
        const data = await res.json().catch(() => null);
        if (data?.csrfToken) setCsrfToken(data.csrfToken);
        return true;
      } catch {
        return false;
      } finally {
        refreshPromise = null;
      }
    })();
  }
  return refreshPromise;
}

export async function apiRequest(endpoint, options = {}) {
  const { _retried = false, ...fetchOptions } = options;
  const cleanEndpoint = String(endpoint || "").replace(/^\/+/, "");
  const pathKey = cleanEndpoint.split("?")[0];
  const method = String(fetchOptions.method || "GET").toUpperCase();
  const url = `${getApiBaseUrl()}/${cleanEndpoint}`;

  const headers = {
    Accept: "application/json",
    "x-client-type": "web",
    ...(fetchOptions.body !== undefined ? { "Content-Type": "application/json" } : {}),
    ...fetchOptions.headers,
  };

  if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
    const csrf = getCsrfToken();
    if (csrf && !headers["X-CSRF-Token"]) {
      headers["X-CSRF-Token"] = csrf;
    }
  }

  try {
    const response = await fetch(url, {
      ...fetchOptions,
      method,
      headers,
      credentials: "include",
    });

    if (response.status === 401 && !_retried && !NO_REFRESH_PATHS.has(pathKey)) {
      const refreshed = await refreshSessionOnce();
      if (refreshed) {
        return apiRequest(endpoint, { ...fetchOptions, _retried: true });
      }
      if (sessionExpiredHandler) sessionExpiredHandler();
    }

    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({}));
      return createErrorResponse(
        errorBody.message || errorBody.error || `Request failed with status ${response.status}`,
        response.status,
        errorBody.code || `HTTP_${response.status}`,
        errorBody.details || null
      );
    }

    if (response.status === 204) {
      return createSuccessResponse(null);
    }

    const text = await response.text();
    let data = null;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = text;
      }
    }

    if (data && typeof data === "object" && data.csrfToken) {
      setCsrfToken(data.csrfToken);
    }

    const totalHeader = response.headers.get("x-total-count");
    const totalCount =
      totalHeader !== null && totalHeader !== ""
        ? Number.parseInt(totalHeader, 10)
        : null;

    return createSuccessResponse(data, Number.isNaN(totalCount) ? null : totalCount);
  } catch (err) {
    return createErrorResponse(
      "Unable to reach the server. Please check your connection and try again.",
      0,
      "NETWORK_ERROR",
      err?.message || null
    );
  }
}

export const apiClient = {
  get: (endpoint, options) => apiRequest(endpoint, { method: "GET", ...options }),
  post: (endpoint, body, options) =>
    apiRequest(endpoint, {
      method: "POST",
      body: body !== undefined ? JSON.stringify(body) : undefined,
      ...options,
    }),
  put: (endpoint, body, options) =>
    apiRequest(endpoint, {
      method: "PUT",
      body: body !== undefined ? JSON.stringify(body) : undefined,
      ...options,
    }),
  patch: (endpoint, body, options) =>
    apiRequest(endpoint, {
      method: "PATCH",
      body: body !== undefined ? JSON.stringify(body) : undefined,
      ...options,
    }),
  delete: (endpoint, options) =>
    apiRequest(endpoint, { method: "DELETE", ...options }),
};
