const express = require('express');
const app = express();
const http = require('http').createServer(app);
const io = require('socket.io')(http);

app.use(express.static('public'));

const players = {};
const MAP_W = 3000, MAP_H = 3000;

io.on('connection', (socket) => {
  players[socket.id] = {
    id: socket.id,
    x: Math.random() * MAP_W,
    y: Math.random() * MAP_H,
    color: `hsl(${Math.random() * 360}, 70%, 60%)`,
    bullets: []
  };
  socket.emit('init', { id: socket.id, map: { w: MAP_W, h: MAP_H } });

  socket.on('move', (data) => {
    if (players[socket.id]) {
      players[socket.id].x = data.x;
      players[socket.id].y = data.y;
    }
  });

  socket.on('shoot', (data) => {
    if (players[socket.id]) {
      players[socket.id].bullets.push({
        x: data.x, y: data.y, vx: data.vx, vy: data.vy, owner: socket.id, life: 60
      });
    }
  });

  socket.on('disconnect', () => delete players[socket.id]);
});

setInterval(() => {
  for (const id in players) {
    const p = players[id];
    p.bullets = p.bullets.filter(b => {
      b.x += b.vx; b.y += b.vy; b.life--;
      if (b.life <= 0) return false;
      for (const oid in players) {
        if (oid === b.owner) continue;
        const o = players[oid];
        if (Math.hypot(o.x - b.x, o.y - b.y) < 20) {
          o.x += b.vx * 2; o.y += b.vy * 2;
          return false;
        }
      }
      return true;
    });
  }
  io.emit('state', players);
}, 1000 / 30);

const PORT = process.env.PORT || 3000;
http.listen(PORT, () => console.log('Server running on port', PORT));
