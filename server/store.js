import { DatabaseSync } from "node:sqlite";
export const stages = ["Inbox", "Investigating", "Resolved"];
export const kinds = ["Evidence", "Hypothesis", "Decision"];
const seed = [
  [
    "Evidence",
    "Checkout latency increased",
    "The checkout service reports slower responses after the latest release.",
    0,
  ],
  [
    "Evidence",
    "Queue depth is rising",
    "Pending payment confirmations increased during the same window.",
    0,
  ],
  [
    "Hypothesis",
    "Worker capacity is constrained",
    "Compare queue arrival rate with worker throughput.",
    1,
  ],
  [
    "Decision",
    "Pause the rollout",
    "Keep the current version stable while the team compares traces.",
    2,
  ],
];
export function openStore(path) {
  const db = new DatabaseSync(path);
  db.exec(
    "PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS cards(id INTEGER PRIMARY KEY,kind TEXT,title TEXT,detail TEXT,stage TEXT,version INTEGER); CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY,time INTEGER,actor TEXT,message TEXT);",
  );
  const add = db.prepare(
    "INSERT INTO cards(kind,title,detail,stage,version) VALUES(?,?,?,?,1)",
  );
  const log = db.prepare(
    "INSERT INTO events(time,actor,message) VALUES(?,?,?)",
  );
  function transaction(fn) {
    db.exec("BEGIN IMMEDIATE");
    try {
      const value = fn();
      db.exec("COMMIT");
      return value;
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }
  transaction(() => {
    if (!db.prepare("SELECT id FROM cards LIMIT 1").get()) {
      for (const [kind, title, detail, index] of seed)
        add.run(kind, title, detail, stages[index]);
      log.run(
        Date.now(),
        "System",
        "Opened the checkout incident and added four briefing cards.",
      );
    }
  });
  return {
    close: () => db.close(),
    snapshot: () => ({
      cards: db.prepare("SELECT * FROM cards ORDER BY id").all(),
      events: db
        .prepare("SELECT * FROM events ORDER BY id DESC LIMIT 80")
        .all(),
    }),
    apply(actor, command) {
      return transaction(() => {
        if (command?.type === "add") {
          const { kind, title, detail } = command;
          if (
            !kinds.includes(kind) ||
            typeof title !== "string" ||
            !title.trim() ||
            title.length > 80 ||
            typeof detail !== "string" ||
            detail.length > 280
          )
            throw Error("Enter a title and a valid card type.");
          add.run(kind, title.trim(), detail.trim(), stages[0]);
          log.run(Date.now(), actor, "Added " + title.trim() + " to Inbox.");
        } else if (command?.type === "move") {
          const { id, version, stage } = command;
          if (
            !Number.isSafeInteger(id) ||
            !Number.isSafeInteger(version) ||
            !stages.includes(stage)
          )
            throw Error("Invalid move.");
          const card = db.prepare("SELECT * FROM cards WHERE id=?").get(id);
          if (!card || card.version !== version)
            throw Error(
              "This card changed. Review its current stage and try again.",
            );
          if (card.stage === stage) return;
          db.prepare(
            "UPDATE cards SET stage=?,version=version+1 WHERE id=?",
          ).run(stage, id);
          log.run(
            Date.now(),
            actor,
            "Moved " +
              card.title +
              " from " +
              card.stage +
              " to " +
              stage +
              ".",
          );
        } else throw Error("Unknown action.");
      });
    },
  };
}
