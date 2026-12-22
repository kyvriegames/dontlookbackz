const http = require('http');
const fs = require('fs');
const path = require('path');
const WebSocket = require('ws');

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const rooms = new Map();
const clients = new Map();
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function makeCode() {
  let code;
  do { code = Array.from({length: 6}, () => alphabet[Math.floor(Math.random()*alphabet.length)]).join(''); }
  while (rooms.has(code));
  return code;
}
function send(ws, data) { if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(data)); }
function roomSnapshot(room) {
  const players = [...room.players].map(([id, p]) => ({id, name:p.name, x:p.x, z:p.z, yaw:p.yaw, level:p.level}));
  for (const [id] of room.players) {
    const ws = [...clients.entries()].find(([, c]) => c.id === id)?.[0];
    if (ws) send(ws, {type:'players', self:id, players});
  }
}
function leave(ws) {
  const client = clients.get(ws);
  if (!client) return;
  clients.delete(ws);
  const room = rooms.get(client.room);
  if (!room) return;
  room.players.delete(client.id);
  if (!room.players.size) rooms.delete(client.room);
  else roomSnapshot(room);
}

const server = http.createServer((req, res) => {
  let pathname = decodeURIComponent((req.url || '/').split('?')[0]);
  if (pathname === '/') pathname = '/index.html';
  const file = path.resolve(ROOT, '.' + pathname);
  if (!file.startsWith(ROOT + path.sep)) { res.writeHead(403); return res.end('Forbidden'); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    const ext = path.extname(file);
    const type = ext === '.html' ? 'text/html; charset=utf-8' : ext === '.js' ? 'text/javascript; charset=utf-8' : 'application/octet-stream';
    res.writeHead(200, {'Content-Type':type, 'Cache-Control':'no-store'});
    res.end(data);
  });
});
const wss = new WebSocket.Server({server, maxPayload: 2048});
wss.on('connection', ws => {
  ws.on('message', raw => {
    let msg; try { msg = JSON.parse(raw.toString()); } catch { return; }
    if (msg.type === 'join') {
      if (clients.has(ws)) return;
      const mode = msg.mode === 'create' ? 'create' : 'join';
      const code = mode === 'create' ? makeCode() : String(msg.code || '').toUpperCase();
      let room = rooms.get(code);
      if (!room && mode === 'join') return send(ws, {type:'error', message:'That room was not found. Check the code.'});
      if (!room) { room = {players:new Map()}; rooms.set(code, room); }
      if (room.players.size >= 2) return send(ws, {type:'error', message:'That room is full (2 players maximum).'});
      const id = Math.random().toString(36).slice(2, 11);
      const player = {id, name:String(msg.name || 'Player').slice(0,16), x:2, z:2, yaw:0, level:1};
      room.players.set(id, player); clients.set(ws, {id, room:code});
      send(ws, {type:'joined', code, id}); roomSnapshot(room);
      return;
    }
    if (msg.type === 'state') {
      const client = clients.get(ws); if (!client) return;
      const room = rooms.get(client.room); if (!room) return;
      const player = room.players.get(client.id); if (!player) return;
      player.x = Number.isFinite(msg.x) ? Math.max(-100, Math.min(100, msg.x)) : player.x;
      player.z = Number.isFinite(msg.z) ? Math.max(-100, Math.min(100, msg.z)) : player.z;
      player.yaw = Number.isFinite(msg.yaw) ? msg.yaw : player.yaw;
      player.level = Number.isFinite(msg.level) ? Math.max(1, Math.min(15, msg.level)) : player.level;
      roomSnapshot(room);
      return;
    }
  });
  ws.on('close', () => leave(ws));
  ws.on('error', () => leave(ws));
});
server.listen(PORT, () => console.log(`Don't Look Back server running on port ${PORT}`));
