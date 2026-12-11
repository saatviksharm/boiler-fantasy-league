// Stage 3: sign a free agent and optionally drop a player.
// The server does both steps in one transaction (server/transactions.js).
import { useEffect, useState } from "react";
import { api } from "./api";

export default function AddDropPage() {
  const [teams, setTeams] = useState([]);
  const [freeAgents, setFreeAgents] = useState([]);
  const [roster, setRoster] = useState([]);
  const [teamId, setTeamId] = useState("");
  const [addId, setAddId] = useState("");
  const [dropId, setDropId] = useState("");
  const [message, setMessage] = useState("");

  async function refresh(id) {
    setFreeAgents(await api("/api/free-agents"));
    setRoster(id ? await api(`/api/fantasy-teams/${id}/players`) : []);
  }

  useEffect(() => {
    api("/api/fantasy-teams").then(setTeams).catch((e) => setMessage("Error: " + e.message));
    refresh("").catch((e) => setMessage("Error: " + e.message));
  }, []);

  function chooseTeam(e) {
    setTeamId(e.target.value);
    setDropId("");
    setMessage("");
    refresh(e.target.value).catch((err) => setMessage("Error: " + err.message));
  }

  async function submit(e) {
    e.preventDefault();
    try {
      const result = await api("/api/add-drop", {
        method: "POST",
        body: JSON.stringify({ team_id: teamId, add_player_id: addId, drop_player_id: dropId }),
      });
      setMessage(`Done. The team now has ${result.roster_size} players.`);
      setAddId("");
      setDropId("");
      await refresh(teamId);
    } catch (err) {
      // Nothing was changed: the server rolled the transaction back
      setMessage("Error: " + err.message);
    }
  }

  const label = (p) => `${p.first_name} ${p.last_name} (${p.position_code}, rank ${p.draft_rank})`;

  return (
    <div>
      <h2>Add / drop players</h2>
      <form onSubmit={submit}>
        {/* Dropdowns filled from the database */}
        <label>Fantasy team
          <select value={teamId} onChange={chooseTeam} required>
            <option value="">Choose...</option>
            {teams.map((t) => <option key={t.team_id} value={t.team_id}>{t.team_name}</option>)}
          </select>
        </label>
        <label>Add (free agents)
          <select value={addId} onChange={(e) => setAddId(e.target.value)} required>
            <option value="">Choose...</option>
            {freeAgents.map((p) => <option key={p.player_id} value={p.player_id}>{label(p)}</option>)}
          </select>
        </label>
        <label>Drop
          <select value={dropId} onChange={(e) => setDropId(e.target.value)}>
            <option value="">Nobody</option>
            {roster.map((p) => <option key={p.player_id} value={p.player_id}>{label(p)}</option>)}
          </select>
        </label>
        <div className="form-buttons">
          <button type="submit">Submit</button>
        </div>
      </form>

      {message && <p className="message">{message}</p>}

      {teamId && (
        <>
          <h2>Roster ({roster.length} of 10)</h2>
          <table>
            <thead><tr><th>Rank</th><th>Name</th><th>Pos</th><th>Points</th></tr></thead>
            <tbody>
              {roster.map((p) => (
                <tr key={p.player_id}>
                  <td>{p.draft_rank}</td>
                  <td>{p.first_name} {p.last_name}</td>
                  <td>{p.position_code}</td>
                  <td>{p.total_points ?? "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}
