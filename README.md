# Sunline Courier • Multiplayer

Choose Multiplayer on the title screen. Pick a nickname and create a lobby, then copy the seven-character code. Friends open the same game, choose Multiplayer, enter the code and tap Join lobby. The host selects Start ride. Friends can also join during a ride. Open Pause → Lobby & invite to see scores, copy the code or leave.

Each gold beacon awards a point to the first rider who arrives on foot or in a vehicle. The next beacon appears for everyone. Players see one another and share the score and targets. Local traffic, combat, pickups and damage are independent. There is no PvP. Pausing does not stop other riders. Multiplayer never overwrites your solo campaign.

A code admits up to four players. Anyone with the code can join. The room closes when the host leaves, after 90 seconds without a host heartbeat, or after four hours. Use a nickname rather than personal information. The game sends nickname, position, movement, health and equipment to the game server for the session.

## Run locally

With Node.js 22.13 or newer installed, run `node local.mjs` from this directory. Open http://localhost:4173 or use your computer's LAN address on phones on the same Wi-Fi. The local database is in memory. No npm install is required. Run `node test.mjs` to check room operations and scoring. Opening game/index.html directly supports solo play only.

Game files are under game/. The hosted version uses the server handler in worker/server.mjs, the DB binding, and the ordered SQLite migrations in drizzle/. Run node build.mjs to package the game assets into the Worker.

## Complete source export — Pacific District

This is the source from the latest saved hosted version (v12), commit
`12cfc5f1c33ece0c1b70ac3743013545994d9634`. The original hosted game
was not changed by this export. The hosting manifest retains the database
binding name but does not contain the original site's project identifier.

### Local installation (Windows, macOS, Linux)

1. Extract the ZIP into a folder and install Node.js 22.13 or newer.
2. Open a terminal in the extracted directory (the one containing package.json).
3. Run `npm run dev` or `node local.mjs`.
4. Open http://localhost:4173 in a browser. Keep the terminal running.

No npm installation, external asset download, or private API key is needed.
If port 4173 is already in use, run `node local.mjs --port 8080` instead.
Stop the server with Ctrl+C.

### Local multiplayer

For friends on the same Wi-Fi, run `node local.mjs --host 0.0.0.0`, then
have each device open `http://YOUR-COMPUTER-LAN-IP:4173` (allow that port
on the private network if your firewall asks). Create a lobby on one device,
share the displayed code, and join from the other device. For players on
different networks, deploy the backend and frontend together to a suitable
public HTTPS host; a static-only hosting service will not run the lobby API.
Local lobbies disappear when you stop the local server. Solo saves are kept
in browser storage for the current origin.

### Project structure

- `game/index.html` — game entry point
- `game/css/` — HUD, responsive controls, weapon wheel, and lobby styling
- `game/js/` — game systems, procedural models/textures, audio, physics,
  NPCs, combat, missions, vehicles, saves, and multiplayer client
- `game/vendor/` — bundled Three.js and cannon-es 0.20.0 with license notices
- `game/sunline.svg`, `game/manifest.webmanifest` — icon and browser metadata
- `worker/server.mjs` — hosted server and lobby API
- `drizzle/0000_lobbies.sql` — database schema
- `database.mjs`, `local.mjs` — local SQLite adapter and HTTP server
- `build.mjs`, `package.json`, `test.mjs` — build, launch, and test scripts
- `.openai/hosting.json` — sanitized hosting configuration (DB binding)
- `.gitignore` — ignores build output, dependencies, secrets, and local databases

Run `npm test` to test lobby creation, joining, capacity, start permissions,
synchronization, scoring, and disconnects. Run `npm run build` to regenerate
`dist/server/index.js`. The archive excludes generated dist files, Git history,
live player/lobby data, and credentials. All required game libraries are
bundled locally; runtime graphics and WebAudio sound are generated in code.
