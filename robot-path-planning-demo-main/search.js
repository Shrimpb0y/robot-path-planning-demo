/*
 * search.js - the four Chapter 5 search algorithms on a grid map. No page code here.
 *
 * Map:   node = cell, arc = move up / right / down / left (no diagonals).
 *        Coordinates are (row, col), row 0 at the top.
 * Cost:  entering a floor cell costs 1, entering a mud cell costs MUD_COST.
 *
 * All four algorithms share one loop. They differ only in how they order the
 * agenda (the open list), exactly as in the Chapter 5 summary table.
 */
var PathSearch = (function () {
  'use strict';

  var MUD_COST = 5;
  var MOVES = [[-1, 0], [0, 1], [1, 0], [0, -1]]; // up, right, down, left

  // map = rows of characters: '.' floor, '#' wall, '~' mud, 'S' start, 'G' goal
  function parseMap(lines) {
    var map = { rows: lines.length, cols: lines[0].length, cells: [], start: null, goal: null };
    lines.forEach(function (line, r) {
      map.cells.push(line.split('').map(function (ch, c) {
        if (ch === 'S') { map.start = [r, c]; return '.'; }
        if (ch === 'G') { map.goal = [r, c]; return '.'; }
        return ch;
      }));
    });
    return map;
  }

  function costOf(map, r, c) {
    return map.cells[r][c] === '~' ? MUD_COST : 1;
  }

  // Manhattan distance. Every move costs at least 1 and there are no diagonal
  // moves, so this never overestimates: it is admissible.
  function heuristic(r, c, goal) {
    return Math.abs(r - goal[0]) + Math.abs(c - goal[1]);
  }

  // Put newly found nodes on the agenda. The front (index 0) is visited next.
  function addToAgenda(agenda, children, algorithm) {
    if (algorithm === 'dfs') return children.concat(agenda); // stack: newest first
    var next = agenda.concat(children);                      // queue: oldest first
    if (algorithm === 'best') {
      next.sort(function (a, b) { return a.h - b.h; });      // h only
    }
    if (algorithm === 'astar') {
      // f = g + h. On a tie prefer the smaller h, the node nearer the goal.
      next.sort(function (a, b) { return a.f - b.f || a.h - b.h; });
    }
    return next;
  }

  // Returns { found, path, cost, examined, steps }.
  // steps[i] = { node, added, agenda } records one visit, for the animation.
  function search(map, algorithm) {
    var key = function (r, c) { return r * map.cols + c; };
    var h0 = heuristic(map.start[0], map.start[1], map.goal);
    var agenda = [{ r: map.start[0], c: map.start[1], g: 0, h: h0, f: h0, parent: null }];
    var closed = {};
    var steps = [];

    while (agenda.length > 0) {
      var node = agenda[0];
      agenda = agenda.slice(1);
      closed[key(node.r, node.c)] = true;

      if (node.r === map.goal[0] && node.c === map.goal[1]) {
        steps.push({ node: node, added: [], agenda: agenda });
        var path = [];
        for (var n = node; n; n = n.parent) path.unshift([n.r, n.c]);
        return { found: true, path: path, cost: node.g, examined: steps.length, steps: steps };
      }

      var children = [];
      MOVES.forEach(function (move) {
        var r = node.r + move[0], c = node.c + move[1];
        if (r < 0 || c < 0 || r >= map.rows || c >= map.cols) return;
        if (map.cells[r][c] === '#' || closed[key(r, c)]) return;

        var g = node.g + costOf(map, r, c);
        var h = heuristic(r, c, map.goal);

        // Already waiting? A* keeps the cheaper route. DFS keeps the newest.
        // BFS and best-first keep the first one found.
        var waiting = agenda.filter(function (a) { return a.r === r && a.c === c; })[0];
        if (waiting) {
          var replace = algorithm === 'dfs' || (algorithm === 'astar' && g < waiting.g);
          if (!replace) return;
          agenda = agenda.filter(function (a) { return a !== waiting; });
        }
        children.push({ r: r, c: c, g: g, h: h, f: g + h, parent: node });
      });

      agenda = addToAgenda(agenda, children, algorithm);
      steps.push({ node: node, added: children, agenda: agenda });
    }
    return { found: false, path: [], cost: null, examined: steps.length, steps: steps };
  }

  return { search: search, parseMap: parseMap, costOf: costOf, heuristic: heuristic, MUD_COST: MUD_COST };
})();

if (typeof module !== 'undefined') module.exports = PathSearch;
