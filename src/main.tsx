import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { useRoom, type Card } from "./useRoom";
import "./style.css";
const stages = ["Inbox", "Investigating", "Resolved"];
function App() {
  const { board, members, actor, online, message, send } = useRoom();
  const [kind, setKind] = useState("Evidence"),
    [title, setTitle] = useState(""),
    [detail, setDetail] = useState(""),
    [saving, setSaving] = useState(false);
  const drag = useRef<Card | null>(null),
    dialog = useRef<HTMLDialogElement>(null);
  const move = (card: Card, stage: string) =>
    send({ type: "move", id: card.id, version: card.version, stage });
  return (
    <>
      <header>
        <b>
          <i aria-hidden="true">⇄</i> Relay Board
        </b>
        <span>
          {online ? "● Connected" : "○ Connecting"} · {actor || "Joining room"}
        </span>
      </header>
      <main>
        <div className="heading">
          <div>
            <small>INCIDENT ROOM / INC-042</small>
            <h1>Checkout latency</h1>
            <p>Coordinate the investigation from first signal to resolution.</p>
          </div>
          <button
            className="primary"
            disabled={!online}
            onClick={() => dialog.current?.showModal()}
          >
            + Add card
          </button>
        </div>
        <div className="strip">
          <b>Investigation board</b>
          <span title={members.join(", ")}>{members.length} online</span>
        </div>
        <div className="lanes">
          {stages.map((stage, index) => {
            const cards = board.cards.filter((c) => c.stage === stage);
            return (
              <section
                className={"lane lane" + index}
                key={stage}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (drag.current) void move(drag.current, stage);
                  drag.current = null;
                }}
              >
                <h2>
                  <i />
                  {stage}
                  <em>{cards.length}</em>
                </h2>
                {cards.map((card) => (
                  <article
                    key={card.id}
                    draggable={online}
                    onDragStart={(e) => {
                      drag.current = card;
                      e.dataTransfer.setData("text/plain", String(card.id));
                    }}
                    onDragEnd={() => (drag.current = null)}
                  >
                    <div className="meta">
                      <small className={card.kind}>{card.kind}</small>
                      <code>RB-{String(card.id).padStart(3, "0")}</code>
                    </div>
                    <h3>{card.title}</h3>
                    <p>{card.detail}</p>
                    <label className="move">
                      Stage
                      <select
                        aria-label={"Stage for " + card.title}
                        value={stage}
                        disabled={!online}
                        onChange={(e) => void move(card, e.target.value)}
                      >
                        {stages.map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    </label>
                  </article>
                ))}
                {!cards.length && <p className="empty">Drop a card here</p>}
              </section>
            );
          })}
        </div>
        <section className="history">
          <small>ROOM HISTORY</small>
          <h2>Activity timeline</h2>
          <ol>
            {board.events.map((event) => (
              <li key={event.id}>
                <time>{new Date(event.time).toLocaleTimeString("en-GB")}</time>
                <b>{event.actor}</b>
                <span>{event.message}</span>
              </li>
            ))}
          </ol>
        </section>
        <p role="status">{message}</p>
        <dialog ref={dialog}>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (saving) return;
              setSaving(true);
              const ok = await send({ type: "add", kind, title, detail });
              setSaving(false);
              if (ok) {
                setTitle("");
                setDetail("");
                dialog.current?.close();
              }
            }}
          >
            <small>INC-042</small>
            <h2>Add investigation card</h2>
            <label>
              Card type
              <select value={kind} onChange={(e) => setKind(e.target.value)}>
                {["Evidence", "Hypothesis", "Decision"].map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </label>
            <label>
              Title
              <input
                required
                maxLength={80}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </label>
            <label>
              Details
              <textarea
                maxLength={280}
                value={detail}
                onChange={(e) => setDetail(e.target.value)}
              />
            </label>
            <div className="actions">
              <button type="button" onClick={() => dialog.current?.close()}>
                Cancel
              </button>
              <button
                className="primary"
                disabled={!online || saving || !title.trim()}
              >
                Create card
              </button>
            </div>
            {message && <p role="alert">{message}</p>}
          </form>
        </dialog>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
