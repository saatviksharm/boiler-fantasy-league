// Small helper for calling the Express API.
// package.json has "proxy": "http://localhost:5050", so "/api/..." reaches the server.
export async function api(path, options = {}) {
  const res = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

// Loads every dropdown list from the database (nothing is hard-coded).
export async function loadLookups() {
  const [positions, proTeams, fantasyTeams] = await Promise.all([
    api("/api/positions"),
    api("/api/pro-teams"),
    api("/api/fantasy-teams"),
  ]);
  return { positions, proTeams, fantasyTeams };
}
