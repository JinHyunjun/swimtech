/**
 * SwimMate — 공통 API fetch 래퍼
 * 모든 페이지에서 반복되던 fetch + 에러 핸들링을 한 곳으로 모은다.
 *
 * 사용 예:
 *   const data = await apiFetch("/api/training-logs");
 *   await apiFetch("/api/training-logs", { method: "POST", body: JSON.stringify(payload) });
 */

/**
 * @param {string} url
 * @param {RequestInit} [options]
 * @param {{ silent?: boolean }} [swOpts]  silent=true 이면 401 시 리다이렉트 안 함
 * @returns {Promise<any>}  JSON 응답 또는 null (204 No Content)
 */
async function apiFetch(url, options = {}, swOpts = {}) {
  const defaults = {
    credentials: "include",
    headers: { "Content-Type": "application/json", ...(options.headers ?? {}) },
  };
  const res = await fetch(url, { ...defaults, ...options, headers: { ...defaults.headers, ...(options.headers ?? {}) } });

  if (res.status === 401 && !swOpts.silent) {
    window.location.href = "/login";
    return null;
  }

  if (res.status === 204) return null;

  const text = await res.text();
  let json;
  let validJson = true;
  try { json = text ? JSON.parse(text) : null; } catch { json = null; validJson = false; }

  if (!res.ok) {
    const temporary = [429, 502, 503, 504].includes(res.status);
    const msg = temporary
      ? (res.status === 429
        ? '요청 한도에 도달했습니다. 잠시 후 다시 시도해 주세요.'
        : '서버가 절전에서 시작 중이거나 일시적으로 이용할 수 없습니다. 잠시 후 다시 시도해 주세요. 입력 내용을 보관해 주세요.')
      : (json?.detail ?? json?.message ?? `오류 ${res.status}`);
    if (window.SW?.showToast) window.SW.showToast(msg, "error");
    throw Object.assign(new Error(msg), { status: res.status, body: json, retryable: temporary });
  }

  // Cold-start proxies can return an HTML loading page with HTTP 200.
  // Do not treat this as a successful save, and never retry a write automatically.
  if (!validJson) {
    const msg = '서버 응답을 확인하지 못했습니다. 입력 내용을 보관하고, 저장 여부를 확인한 뒤 다시 시도해 주세요.';
    if (window.SW?.showToast) window.SW.showToast(msg, 'error');
    throw Object.assign(new Error(msg), { status: res.status, body: null, retryable: false });
  }

  return json;
}

/* ── 전역 노출 ── */
window.apiFetch = apiFetch;
if (window.SW) window.SW.apiFetch = apiFetch;
