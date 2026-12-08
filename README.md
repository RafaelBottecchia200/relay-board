# Relay Board

![React](https://img.shields.io/badge/React-19-234352) ![Socket.IO](https://img.shields.io/badge/Socket.IO-4-354650) ![SQLite](https://img.shields.io/badge/SQLite-persistent-41674e) ![Status](https://img.shields.io/badge/status-working_demo-386b58) ![License](https://img.shields.io/badge/license-MIT-576063)

A real-time incident room where engineers collect evidence, test hypotheses and record decisions on one shared board.

![Checkout incident with three investigation stages and a shared activity timeline](docs/incident-room.png)

## Why I built this

During an incident, the next person joining the investigation needs to know what the team observed, what it suspects and which decisions have already been made. Relay Board pairs a stage-based workflow with a chronological event log so that the current state and its history stay together.

## Try the two-tab demo

1. Open the room in two browser tabs. Each connection receives an operator alias. The presence counter shows both sessions.
2. Add an evidence card in the first tab. It appears in the second tab's inbox.
3. Drag the card into **Investigating**, or use its **Stage** selector. Both sessions show the new stage and the same activity entry.
4. Close a tab to see presence update. Restart the server and reopen the room to recover the saved cards and history.

## Architecture

| Layer                 | Responsibility                                                                                                                                       |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| React and TypeScript  | Render the board, accessible stage selectors, creation dialog and live timeline. A shared hook manages connection state and command acknowledgments. |
| Node.js and Socket.IO | Assign connection-scoped aliases, track presence and send authoritative snapshots after committed changes and on reconnect.                          |
| SQLite                | Store cards and events together in one transaction. Card versions catch stale moves. The timeline displays the latest 80 events.                     |
| Express and Vite      | Serve the compiled frontend and the socket endpoint on one origin. Development mode uses Vite middleware.                                            |

The included checkout scenario uses fictional data. The default server binds to the loopback interface and provides one shared demo room. Operator aliases identify sessions and reset when the server restarts.

## Getting started

Install Node.js 24 or later and npm. SQLite is included with Node. From the project root:

```sh
npm ci
npm run build
npm start
```

Open **http://127.0.0.1:3000** in two tabs. For development, run `npm run dev` instead of the build and start commands. The default database is `data/relay.sqlite`, created on first use. Set `PORT` or `RELAY_DB` to change the port or database location.

## Verification

Run `npm test` to check conflicting moves, event consistency, persistence after reopening the database, and rejection of invalid cards. Run `npm run build` for TypeScript checks and the production bundle.

## Screenshots and GIFs

The overview image comes from the running production build. Replace `docs/incident-room.png` to refresh it. To show collaboration in motion, record two windows side by side, save the recording as `docs/two-tab-demo.gif`, and embed it here with Markdown image syntax.

## License

[MIT](LICENSE)
