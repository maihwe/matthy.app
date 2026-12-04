export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export async function api(path, { method = 'GET', body, token, signal } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`/api/v1${path}`, {
      method,
      headers,
      credentials: 'omit',
      cache: 'no-store',
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError(0, 'Could not reach IHWEZA. Check your connection and try again.');
  }

  if (response.status === 204) return null;
  const result = await response.json().catch(() => null);
  if (!response.ok) {
    const message = result?.error?.details?.[0]?.issue ?? result?.error?.message;
    throw new ApiError(response.status, message ?? 'IHWEZA could not complete the request.');
  }
  if (!result || !Object.hasOwn(result, 'data')) {
    throw new ApiError(response.status, 'IHWEZA returned an unexpected response.');
  }
  return result;
}

export async function post(path, body) {
  const result = await api(path, { method: 'POST', body });
  return result.data;
}

export function createSession(pair, onExpired) {
  let tokens = pair;
  let pendingRefresh;
  let active = true;

  async function refresh() {
    pendingRefresh ??= post('/auth/token/refresh/', { refresh_token: tokens.refresh_token })
      .then((next) => { tokens = next; })
      .catch((error) => {
        if (error.status === 401 && active) {
          active = false;
          onExpired();
        }
        throw error;
      })
      .finally(() => { pendingRefresh = undefined; });
    return pendingRefresh;
  }

  async function request(path, options = {}) {
    const token = tokens.access_token;
    try {
      return await api(path, { ...options, token });
    } catch (error) {
      if (error.status !== 401 || !active || options.signal?.aborted) throw error;
      if (tokens.access_token === token) await refresh();
      return api(path, { ...options, token: tokens.access_token });
    }
  }

  return {
    user: pair.user,
    request,
    async logout() {
      await request('/auth/logout/', { method: 'POST' });
      active = false;
    },
  };
}
