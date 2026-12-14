'use strict';

/**
 * @file 01-ascii-maze-generator.js
 * @description Procedural maze generator using the recursive backtracker
 * (depth-first search) algorithm, rendered as ASCII art. Includes a BFS
 * solver that marks the shortest path with `*` characters.
 * No external dependencies; run with `node 20-unique-codes/01-ascii-maze-generator.js`.
 */

/**
 * Create a seeded pseudo-random number generator (mulberry32) so generated
 * mazes are reproducible when a seed is supplied.
 * @param {number} seed - Unsigned 32-bit seed value.
 * @returns {() => number} Function returning floats in the range [0, 1).
 */
function mulberry32(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generate a perfect maze (exactly one path between any two cells).
 * @param {number} cols - Number of cell columns (minimum 1).
 * @param {number} rows - Number of cell rows (minimum 1).
 * @param {number} [seed=42] - Seed for reproducible generation.
 * @returns {{cols: number, rows: number, cells: Array<Array<{visited: boolean, walls: {N: boolean, S: boolean, E: boolean, W: boolean}}>>}}
 *   Maze grid where `walls[N]` etc. mean a wall exists on that side.
 */
function generateMaze(cols, rows, seed = 42) {
  if (!Number.isInteger(cols) || cols < 1 || !Number.isInteger(rows) || rows < 1) {
    throw new RangeError('cols and rows must be positive integers');
  }
  const random = mulberry32(seed);
  const cells = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => ({
      visited: false,
      walls: { N: true, S: true, E: true, W: true },
    })),
  );
  const DIRS = [
    { dx: 0, dy: -1, wall: 'N', opposite: 'S' },
    { dx: 0, dy: 1, wall: 'S', opposite: 'N' },
    { dx: 1, dy: 0, wall: 'E', opposite: 'W' },
    { dx: -1, dy: 0, wall: 'W', opposite: 'E' },
  ];
  const stack = [[0, 0]];
  cells[0][0].visited = true;
  while (stack.length > 0) {
    const [x, y] = stack[stack.length - 1];
    const neighbours = DIRS
      .map((d) => ({ ...d, nx: x + d.dx, ny: y + d.dy }))
      .filter((d) => d.nx >= 0 && d.nx < cols && d.ny >= 0 && d.ny < rows && !cells[d.ny][d.nx].visited);
    if (neighbours.length === 0) {
      stack.pop();
      continue;
    }
    const chosen = neighbours[Math.floor(random() * neighbours.length)];
    cells[y][x].walls[chosen.wall] = false;
    cells[chosen.ny][chosen.nx].walls[chosen.opposite] = false;
    cells[chosen.ny][chosen.nx].visited = true;
    stack.push([chosen.nx, chosen.ny]);
  }
  return { cols, rows, cells };
}

/**
 * Solve a generated maze from start (0,0) to exit (cols-1, rows-1) with BFS.
 * @param {ReturnType<typeof generateMaze>} maze - Maze produced by {@link generateMaze}.
 * @returns {Array<[number, number]>} Ordered list of [x, y] cells forming the path.
 */
function solveMaze(maze) {
  const { cols, rows, cells } = maze;
  const queue = [[[0, 0]]];
  const seen = new Set(['0,0']);
  while (queue.length > 0) {
    const path = queue.shift();
    const [x, y] = path[path.length - 1];
    if (x === cols - 1 && y === rows - 1) return path;
    const moves = [
      [0, -1, 'N'], [0, 1, 'S'], [1, 0, 'E'], [-1, 0, 'W'],
    ];
    for (const [dx, dy, wall] of moves) {
      const nx = x + dx;
      const ny = y + dy;
      const key = `${nx},${ny}`;
      if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) continue;
      if (cells[y][x].walls[wall] || seen.has(key)) continue;
      seen.add(key);
      queue.push([...path, [nx, ny]]);
    }
  }
  return [];
}

/**
 * Render a maze as an ASCII string using `#`, spaces, and optional path marks.
 * Entrance is a gap at the top-left; exit is a gap at the bottom-right.
 * @param {ReturnType<typeof generateMaze>} maze - Maze to render.
 * @param {Array<[number, number]>} [path=[]] - Optional solution path to mark with `*`.
 * @returns {string} Multi-line ASCII maze.
 */
function renderMaze(maze, path = []) {
  const { cols, rows, cells } = maze;
  const onPath = new Set(path.map(([x, y]) => `${x},${y}`));
  const lines = [];
  for (let y = 0; y < rows; y++) {
    let top = '';
    let mid = '';
    for (let x = 0; x < cols; x++) {
      const cell = cells[y][x];
      top += '+' + (cell.walls.N ? '---' : (x === 0 && y === 0 ? '   ' : '   '));
      const marker = onPath.has(`${x},${y}`) ? ' * ' : '   ';
      mid += (cell.walls.W ? '|' : ' ') + marker;
    }
    top += '+';
    mid += cells[y][cols - 1].walls.E ? '|' : ' ';
    if (y === 0) top = '    ' + top.slice(4); // entrance gap above start cell
    lines.push(top, mid);
  }
  let bottom = '';
  for (let x = 0; x < cols; x++) bottom += '+' + (cells[rows - 1][x].walls.S ? '---' : '   ');
  lines.push(bottom + '+');
  // Exit gap: replace last three dashes of bottom edge with spaces.
  const last = lines.length - 1;
  lines[last] = lines[last].slice(0, -4) + '   +';
  return lines.join('\n');
}

/**
 * Demo entry point printed when run directly with Node.js.
 * @returns {void}
 */
function main() {
  const maze = generateMaze(18, 9, 20261214);
  const path = solveMaze(maze);
  console.log('=== ASCII Maze (recursive backtracker) ===');
  console.log(renderMaze(maze));
  console.log('\n=== Same maze with BFS solution (*) ===');
  console.log(renderMaze(maze, path));
  console.log(`\nSolution length: ${path.length} cells (start top-left, exit bottom-right).`);
}

if (require.main === module) main();

module.exports = { mulberry32, generateMaze, solveMaze, renderMaze };
