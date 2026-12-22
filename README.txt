DON'T LOOK BACK — UPGRADE 001

FILES
- index.html: upgraded game client (single-player plus online room UI)
- server.js: Node.js WebSocket room server
- package.json: server dependency and start command

RUN LOCALLY
1. Install Node.js.
2. Put these files in one folder.
3. Open a terminal in that folder.
4. Run: npm install
5. Run: npm start
6. Open http://localhost:3000

ONLINE CO-OP
Deploy the folder to a Node.js host that supports persistent WebSocket connections.
Set the start command to: npm start
Share the deployed URL with your friend. One player clicks CREATE ROOM and shares the six-character code; the other enters it and clicks JOIN ROOM.

NOTE
This is the first multiplayer foundation: room creation, joining, two-player presence, and live teammate position updates. The original maze/monster simulation is still running independently on each browser, so shared keys, synchronized monsters, shared level progression, and reconnect handling are next integration steps rather than finished features.
