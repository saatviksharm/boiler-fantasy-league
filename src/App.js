import { useState } from "react";
import "./App.css";
import PlayersPage from "./PlayersPage";
import ReportPage from "./ReportPage";
import AddDropPage from "./AddDropPage";

function App() {
  const [tab, setTab] = useState("players");

  return (
    <div className="app">
      <header>
        <h1>Boiler Fantasy League</h1>
        <nav>
          <button className={tab === "players" ? "active" : ""} onClick={() => setTab("players")}>
            Manage players
          </button>
          <button className={tab === "report" ? "active" : ""} onClick={() => setTab("report")}>
            Player report
          </button>
          <button className={tab === "adddrop" ? "active" : ""} onClick={() => setTab("adddrop")}>
            Add / drop
          </button>
        </nav>
      </header>
      <main>
        {tab === "players" && <PlayersPage />}
        {tab === "report" && <ReportPage />}
        {tab === "adddrop" && <AddDropPage />}
      </main>
    </div>
  );
}

export default App;
