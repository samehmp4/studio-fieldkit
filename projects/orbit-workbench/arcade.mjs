const rooms = [
  ['########','#P..*..#','#.##.#.#','#....#E#','#..*...#','########'],
  ['########','#P#...*#','#.#.##.#','#.*..#.#','###...E#','########'],
  ['########','#P..#.*#','###.#..#','#*..*#.#','#.##..E#','########']
];
const directions = {up:[0,-1],left:[-1,0],down:[0,1],right:[1,0]};
const keys = {ArrowUp:'up',w:'up',ArrowLeft:'left',a:'left',ArrowDown:'down',s:'down',ArrowRight:'right',d:'right'};
const game = document.querySelector('#game');
const board = game.querySelector('.board');
const statusLine = game.querySelector('#status');
const next = game.querySelector('#next');
let room = 0, moves = 0, player, tiles, complete;
const roomMode = game.querySelector('#room-mode');
let endlessLayout, pendingGems;
function endlessRooms() { return roomMode.value === 'endless'; }
// Carve a connected maze. Keep the board legible and grow the collection
// quota beyond its size by revealing another beacon after a pickup.
function makeRoom(index) {
  const width = Math.min(13, 7+2*Math.floor(index/3));
  const maze = Array.from({length:width}, () => Array(width).fill('#'));
  function carve(x,y) {
    maze[y][x]='.';
    const paths=Object.values(directions).slice();
    while (paths.length) {
      const [dx,dy]=paths.splice(Math.floor(Math.random()*paths.length),1)[0];
      const nx=x+2*dx, ny=y+2*dy;
      if (nx>0 && ny>0 && nx<width-1 && ny<width-1 && maze[ny][nx]==='#') {
        maze[y+dy][x+dx]='.';
        carve(nx,ny);
      }
    }
  }
  carve(1,1);
  maze[1][1]='P'; maze[width-2][width-2]='E';
  for(let n=0; n<Math.min(4,index+2); n++) placeGem(maze);
  return maze;
}
function placeGem(maze) {
  const open=[];
  maze.forEach((row,y)=>row.forEach((tile,x)=>{
    if(tile==='.' && !(player?.x===x && player?.y===y)) open.push([x,y]);
  }));
  const [x,y]=open[Math.floor(Math.random()*open.length)];
  maze[y][x]='*';
}
function readBest() {
  try { return Number(localStorage.getItem('orbit-relay-room-' + room)) || 0; }
  catch { return 0; }
}
function draw() {
  const contents = document.createDocumentFragment();
  const names = {'#':'wall','*':'gem','E':'exit'};
  tiles.forEach((row,y) => row.forEach((tile,x) => {
    const cell = document.createElement('span');
    cell.className = 'tile ' + (x === player.x && y === player.y ? 'runner' : names[tile] || '');
    cell.setAttribute('aria-hidden','true');
    contents.append(cell);
  }));
  board.replaceChildren(contents);
  const remaining = tiles.flat().filter(t => t === '*').length + pendingGems;
  const available = Object.entries(directions).filter(([, [dx,dy]])=>tiles[player.y+dy][player.x+dx] !== '#').map(([name])=>name);
  board.setAttribute('aria-label','Runner at column ' + player.x + ', row ' + player.y + '. ' + remaining + ' beacons left. Open paths ' + available.join(', ') + '.');
  game.querySelector('#level').textContent = 'Room ' + (room+1) + (endlessRooms() ? ' · Endless' : ' / ' + rooms.length);
  game.querySelector('#moves').textContent = moves + (moves === 1 ? ' move' : ' moves');
}
function start(index, retry=false) {
  room = index;
  if (endlessRooms() && !retry) endlessLayout=makeRoom(index);
  tiles = (endlessRooms() ? endlessLayout : rooms[room]).map(row => [...row]);
  pendingGems = endlessRooms() ? Math.max(0,index+2-4) : 0;
  board.style.gridTemplateColumns='repeat('+tiles[0].length+',1fr)';
  tiles.forEach((row,y) => row.forEach((tile,x) => {
    if (tile === 'P') { player = {x,y}; tiles[y][x] = '.'; }
  }));
  moves = 0;
  complete = false;
  next.hidden = true;
  game.querySelector('#restart').hidden = false;
  const best = endlessRooms() ? 0 : readBest();
  statusLine.textContent = best ? 'Your best for this room is ' + best + ' moves.' : 'Find the green beacons.';
  draw();
}
function move(name) {
  if (complete || !game.open) return;
  const [dx,dy] = directions[name];
  const x = player.x + dx, y = player.y + dy;
  const tile = tiles[y][x];
  if (tile === '#') { statusLine.textContent = 'Wall. Try another direction.'; return; }
  player = {x,y};
  moves += 1;
  if (tile === '*') {
    tiles[y][x] = '.';
    if (pendingGems>0) { placeGem(tiles); pendingGems--; }
  }
  const remaining = tiles.flat().filter(t=>t === '*').length + pendingGems;
  if (tile === 'E' && !remaining) {
    complete = true;
    const best = endlessRooms() ? 0 : readBest();
    if (!endlessRooms() && (!best || moves < best)) {
      try { localStorage.setItem('orbit-relay-room-' + room, String(moves)); } catch {}
    }
    statusLine.textContent = (!endlessRooms() && room === rooms.length-1 ? 'All rooms cleared! ' : 'Room cleared! ') + moves + ' moves.';
    next.textContent = !endlessRooms() && room === rooms.length-1 ? 'Play again ↻' : 'Next room →';
    next.hidden = false;
    game.querySelector('#restart').hidden = true;
    next.focus();
  } else if (!remaining) statusLine.textContent = 'Exit open. Reach the blue doorway.';
  else statusLine.textContent = (tile === 'E' ? 'Exit locked. ' : '') + remaining + (remaining === 1 ? ' beacon left.' : ' beacons left.');
  draw();
}
document.querySelectorAll('[data-game]').forEach(button => {
  button.hidden = false;
  button.addEventListener('click',()=>{ start(0); game.showModal(); game.querySelector('.close').focus(); });
});
roomMode.addEventListener('change',()=>start(0));
game.querySelector('.close').addEventListener('click',()=>game.close());
game.querySelector('#restart').addEventListener('click',()=>start(room,true));
next.addEventListener('click',()=>{ start(endlessRooms() ? room+1 : (room+1)%rooms.length); game.querySelector('[data-dir=right]').focus(); });
game.querySelectorAll('[data-dir]').forEach(button => button.addEventListener('click',()=>move(button.dataset.dir)));
game.addEventListener('keydown',event=>{
  if (event.target === roomMode) return;
  if (!event.altKey && !event.ctrlKey && !event.metaKey && Object.hasOwn(keys,event.key)) {
    event.preventDefault();
    move(keys[event.key]);
  }
});
game.addEventListener('click',event=>{ if(event.target === game) {
  const r = game.getBoundingClientRect();
  if(event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom) game.close();
}});


const previewRoom=document.getElementById('room-preview');
if(previewRoom){
  const names={'#':'wall','*':'gem','E':'exit'};
  for(const row of rooms[0])for(const tile of row){
    const square=document.createElement('span');square.className='tile '+(names[tile]||'');
    if(tile==='P'){
      const runner=document.createElement('span');runner.className='preview-runner tile runner';square.append(runner);
    }
    previewRoom.append(square);
  }
  previewRoom.closest('.arcade-feature').hidden=false;
}
