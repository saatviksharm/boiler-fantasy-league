// Requirement 1: add, edit, and delete players (main table: Player).
import { useEffect, useState } from "react";
import { api, loadLookups } from "./api";

const EMPTY = {
  first_name: "",
  last_name: "",
  position_code: "",
  pro_team_id: "",
  fantasy_team_id: "", // "" = free agent
  draft_rank: "",
  games_played: "",
  total_points: "",
};

export default function PlayersPage() {
  const [players, setPlayers] = useState([]);
  const [lookups, setLookups] = useState({ positions: [], proTeams: [], fantasyTeams: [] });
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null); // null = adding a new player
  const [message, setMessage] = useState("");

  async function refresh() {
    setPlayers(await api("/api/players"));
  }

  useEffect(() => {
    loadLookups().then(setLookups).catch((e) => setMessage(e.message));
    refresh().catch((e) => setMessage(e.message));
  }, []);

  function change(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function startEdit(p) {
    setEditingId(p.player_id);
    setForm({
      first_name: p.first_name,
      last_name: p.last_name,
      position_code: p.position_code,
      pro_team_id: String(p.pro_team_id),
      fantasy_team_id: p.fantasy_team_id ? String(p.fantasy_team_id) : "",
      draft_rank: p.draft_rank,
      games_played: p.games_played ?? "",
      total_points: p.total_points ?? "",
    });
    setMessage("");
  }

  function cancel() {
    setEditingId(null);
    setForm(EMPTY);
  }

  async function save(e) {
    e.preventDefault();
    try {
      if (editingId === null) {
        await api("/api/players", { method: "POST", body: JSON.stringify(form) });
        setMessage(`Added ${form.first_name} ${form.last_name}.`);
      } else {
        await api(`/api/players/${editingId}`, { method: "PUT", body: JSON.stringify(form) });
        setMessage(`Updated ${form.first_name} ${form.last_name}.`);
      }
      cancel();
      await refresh();
    } catch (err) {
      setMessage("Error: " + err.message);
    }
  }

  async function remove(p) {
    if (!window.confirm(`Delete ${p.first_name} ${p.last_name}?`)) return;
    try {
      await api(`/api/players/${p.player_id}`, { method: "DELETE" });
      setMessage(`Deleted ${p.first_name} ${p.last_name}.`);
      if (editingId === p.player_id) cancel();
      await refresh();
    } catch (err) {
      setMessage("Error: " + err.message);
    }
  }

  return (
    <div>
      <h2>{editingId === null ? "Add a player" : `Edit ${form.first_name} ${form.last_name}`}</h2>
      <form className="player-form" onSubmit={save}>
        <label>First name
          <input name="first_name" value={form.first_name} onChange={change} required />
        </label>
        <label>Last name
          <input name="last_name" value={form.last_name} onChange={change} required />
        </label>

        {/* Dropdowns filled from the database */}
        <label>Position
          <select name="position_code" value={form.position_code} onChange={change} required>
            <option value="">Choose...</option>
            {lookups.positions.map((pos) => (
              <option key={pos.position_code} value={pos.position_code}>
                {pos.position_code} - {pos.position_name}
              </option>
            ))}
          </select>
        </label>
        <label>Pro team
          <select name="pro_team_id" value={form.pro_team_id} onChange={change} required>
            <option value="">Choose...</option>
            {lookups.proTeams.map((t) => (
              <option key={t.pro_team_id} value={t.pro_team_id}>
                {t.city} {t.nickname} ({t.abbreviation})
              </option>
            ))}
          </select>
        </label>
        <label>Fantasy team
          <select name="fantasy_team_id" value={form.fantasy_team_id} onChange={change}>
            <option value="">Free agent (no team)</option>
            {lookups.fantasyTeams.map((t) => (
              <option key={t.team_id} value={t.team_id}>
                {t.team_name} ({t.owner_name})
              </option>
            ))}
          </select>
        </label>

        <label>Draft rank
          <input name="draft_rank" type="number" min="1" value={form.draft_rank} onChange={change} required />
        </label>
        <label>Games played
          <input name="games_played" type="number" min="0" max="17" value={form.games_played} onChange={change} placeholder="blank = unknown" />
        </label>
        <label>Total points
          <input name="total_points" type="number" step="0.1" value={form.total_points} onChange={change} placeholder="blank = unknown" />
        </label>

        <div className="form-buttons">
          <button type="submit">{editingId === null ? "Add player" : "Save changes"}</button>
          {editingId !== null && <button type="button" className="secondary" onClick={cancel}>Cancel</button>}
        </div>
      </form>

      {message && <p className="message">{message}</p>}

      <h2>All players ({players.length})</h2>
      <table>
        <thead>
          <tr>
            <th>Rank</th><th>Name</th><th>Pos</th><th>Pro team</th><th>Fantasy team</th>
            <th>Games</th><th>Points</th><th></th>
          </tr>
        </thead>
        <tbody>
          {players.map((p) => (
            <tr key={p.player_id} className={p.player_id === editingId ? "editing" : ""}>
              <td>{p.draft_rank}</td>
              <td>{p.first_name} {p.last_name}</td>
              <td>{p.position_code}</td>
              <td>{p.pro_team}</td>
              <td>{p.fantasy_team || <em>Free agent</em>}</td>
              <td>{p.games_played ?? "-"}</td>
              <td>{p.total_points ?? "-"}</td>
              <td className="actions">
                <button onClick={() => startEdit(p)}>Edit</button>
                <button className="danger" onClick={() => remove(p)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
