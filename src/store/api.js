const BASE = `${import.meta.env.BASE_URL}api`;
export const UNAVAILABLE = "Accounts are unavailable right now.";

export async function api(method, path, body) {
  let res;
  try {
    res = await fetch(BASE + path, {
      method, credentials: "same-origin",
      headers: method === "GET" ? {} : { "Content-Type": "application/json", "X-Requested-With": "react-concepts" },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw Object.assign(new Error("Could not reach the server. Check your connection."), { status: 0 });
  }
  const json = res.headers.get("content-type")?.includes("application/json");
  if (!json) throw Object.assign(new Error(UNAVAILABLE), { status: 503 });
  const data = await res.json();
  if (!res.ok) throw Object.assign(new Error(data.error || "Request failed."), { status: res.status });
  return data;
}
