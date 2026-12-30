/*
 * demo.js - the page side of the interactive demo: drawing the map, editing it,
 * and playing back the steps recorded by search.js.
 * Plain scripts only (no modules, no fetch) so it runs by double-clicking the file.
 */
(function () {
  'use strict';

  var NAMES = { dfs: 'Depth-first search (DFS)', bfs: 'Breadth-first search (BFS)', best: 'Best-first search', astar: 'A*' };
  var LEVELS = {
    junior: { algorithms: ['bfs'], mud: false, step: false, scores: false, delay: 35 },
    highschool: { algorithms: ['bfs', 'dfs'], mud: false, step: true, scores: false, delay: 45 },
    undergraduate: { algorithms: ['astar', 'best', 'bfs', 'dfs'], mud: true, step: true, scores: true, delay: 80 }
  };
  var AGENDA_SHOWN = 6;

  var $ = function (id) { return document.getElementById(id); };
  var grid = $('grid');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var level, map, cells = [];
  var result = null;   // recorded search, or null before the first run
  var shown = 0;       // how many recorded steps are on screen
  var robotAt = null;  // robot position while it drives along the path
  var timer = null;
  var painting = false;

  function checked(name) { return document.querySelector('input[name="' + name + '"]:checked').value; }
  function same(a, b) { return a[0] === b[0] && a[1] === b[1]; }

  // ---------- drawing ----------
  function buildGrid() {
    grid.innerHTML = '';
    cells = [];
    for (var r = 0; r < map.rows; r++) {
      cells.push([]);
      for (var c = 0; c < map.cols; c++) {
        var b = document.createElement('button');
        b.type = 'button';
        b.dataset.r = r;
        b.dataset.c = c;
        b.tabIndex = r === 0 && c === 0 ? 0 : -1;
        grid.appendChild(b);
        cells[r].push(b);
      }
    }
  }

  function draw() {
    var state = {}, scores = {};
    var done = result && shown === result.steps.length;
    var mark = function (n, s) { state[n.r + ',' + n.c] = s; scores[n.r + ',' + n.c] = n; };

    if (result) {
      for (var i = 0; i < shown; i++) {
        result.steps[i].added.forEach(function (n) { mark(n, 'waiting'); });
        mark(result.steps[i].node, 'visited');
      }
      if (done) result.path.forEach(function (p) { state[p[0] + ',' + p[1]] = 'path'; });
    }
    var last = result && shown > 0 && !done ? result.steps[shown - 1].node : null;
    var robot = robotAt || map.start;

    for (var r = 0; r < map.rows; r++) {
      for (var c = 0; c < map.cols; c++) {
        var b = cells[r][c], here = [r, c], id = r + ',' + c, type = map.cells[r][c];
        var isRobot = same(here, robot), isGoal = same(here, map.goal);
        var what = isRobot ? 'robot' : isGoal ? 'home' : type === '#' ? 'wall' : type === '~' ? 'mud' : 'floor';

        b.className = 'cell' + (type === '#' ? ' wall' : type === '~' ? ' mud' : '') +
          (state[id] ? ' ' + state[id] : '') + (last && last.r === r && last.c === c ? ' current' : '') + (isRobot ? ' robot' : isGoal ? ' home' : '');
        b.setAttribute('aria-label', 'Row ' + (r + 1) + ', column ' + (c + 1) + ': ' + what + (state[id] ? ', ' + state[id] : ''));

        var html = '';
        if (isRobot) html = '<img src="assets/images/robot.svg" alt="" draggable="false">';
        else if (isGoal) html = '<img src="assets/images/home.svg" alt="" draggable="false">';
        else if (LEVELS[level].scores && scores[id]) {
          var n = scores[id];
          html = '<span class="g">' + n.g + '</span><span class="h">' + n.h + '</span><span class="f">' + n.f + '</span>';
        }
        b.innerHTML = html;
      }
    }
    drawAgenda();
  }

  function drawAgenda() {
    var algorithm = checked('algorithm');
    var agenda = result && shown > 0 ? result.steps[shown - 1].agenda : [];
    var list = $('agenda');
    list.innerHTML = '';
    agenda.slice(0, AGENDA_SHOWN).forEach(function (n) {
      var li = document.createElement('li');
      var label = 'row ' + (n.r + 1) + ', col ' + (n.c + 1);
      if (algorithm === 'astar') label += ': f = ' + n.g + ' + ' + n.h + ' = ' + n.f;
      if (algorithm === 'best') label += ': h = ' + n.h;
      li.textContent = label;
      list.appendChild(li);
    });
    $('agenda-more').textContent = agenda.length > AGENDA_SHOWN ? 'and ' + (agenda.length - AGENDA_SHOWN) + ' more waiting'
      : agenda.length === 0 ? 'Empty' : '';
  }

  // ---------- playing ----------
  function stopTimer() {
    clearTimeout(timer);
    timer = null;
    $('run').textContent = 'Find the way';
  }

  function clearSearch(message) {
    stopTimer();
    result = null;
    shown = 0;
    robotAt = null;
    $('status').textContent = message || 'Press "Find the way" to start.';
    draw();
  }

  function begin() {
    result = PathSearch.search(map, checked('algorithm'));
    shown = 0;
    robotAt = null;
  }

  function advance() {
    shown++;
    if (shown === result.steps.length) finish();
    else $('status').textContent = NAMES[checked('algorithm')] + ': ' + shown + ' cells examined so far.';
    draw();
  }

  function finish() {
    stopTimer();
    var algorithm = checked('algorithm');
    if (!result.found) {
      $('status').textContent = 'No way home. The robot examined all ' + result.examined + ' cells it could reach. Remove a wall and try again.';
    } else if (level === 'junior') {
      $('status').textContent = 'Home! The shortest way is ' + (result.path.length - 1) + ' moves. The robot checked ' + result.examined + ' squares to be sure.';
    } else {
      $('status').textContent = NAMES[algorithm] + ' found a path: ' + (result.path.length - 1) + ' moves, cost ' + result.cost + ', ' + result.examined + ' cells examined.';
    }
    addResultRow(algorithm);
    if (result.found) drive(0);
  }

  function drive(i) {
    robotAt = result.path[reduceMotion ? result.path.length - 1 : i];
    draw();
    if (!reduceMotion && i < result.path.length - 1) timer = setTimeout(function () { drive(i + 1); }, 90);
    else timer = null;
  }

  function play() {
    if (reduceMotion) shown = result.steps.length - 1;
    advance();
    if (shown < result.steps.length) timer = setTimeout(play, LEVELS[level].delay);
  }

  function searching() { return result && shown < result.steps.length; }

  $('run').addEventListener('click', function () {
    if (timer && searching()) {           // running: pause
      stopTimer();
      $('run').textContent = 'Continue';
      return;
    }
    stopTimer();
    if (!searching()) begin();
    $('run').textContent = 'Pause';
    play();
  });

  $('step').addEventListener('click', function () {
    stopTimer();
    if (!searching()) begin();
    advance();
    if (searching()) $('run').textContent = 'Continue';
  });

  // ---------- comparison table ----------
  function clearResults() {
    $('results').innerHTML = '';
    $('results-empty').hidden = false;
  }

  function addResultRow(algorithm) {
    var old = $('results').querySelector('[data-algorithm="' + algorithm + '"]');
    if (old) old.remove();
    var row = $('results').insertRow();
    row.dataset.algorithm = algorithm;
    [NAMES[algorithm], result.examined, result.found ? result.path.length - 1 : 'no path', result.found ? result.cost : 'no path']
      .forEach(function (value, i) {
        var cell = row.insertCell();
        cell.textContent = value;
        if (i) cell.className = 'num';
      });
    $('results-empty').hidden = true;
  }

  // ---------- editing the map ----------
  function mapChanged(message) {
    clearResults();
    clearSearch(message);
  }

  function paint(r, c) {
    var tool = checked('tool'), here = [r, c];
    if (same(here, map.start) || same(here, map.goal)) return;
    if (tool === 'start' || tool === 'goal') {
      map[tool] = here;
      map.cells[r][c] = '.';
    } else {
      if (map.cells[r][c] === tool) return;
      map.cells[r][c] = tool;
    }
    mapChanged('Map changed. Press "Find the way".');
  }

  function cellAt(event) {
    var el = document.elementFromPoint(event.clientX, event.clientY);
    return el && el.closest ? el.closest('#grid .cell') : null;
  }
  function paintAt(event) {
    var b = cellAt(event);
    if (b) paint(+b.dataset.r, +b.dataset.c);
  }
  grid.addEventListener('pointerdown', function (e) {
    if (e.button !== 0) return;
    painting = true;
    paintAt(e);
  });
  grid.addEventListener('pointermove', function (e) { if (painting) paintAt(e); });
  window.addEventListener('pointerup', function () { painting = false; });
  window.addEventListener('pointercancel', function () { painting = false; });

  // Keyboard: arrows move around the map, Enter or Space uses the chosen tool.
  grid.addEventListener('keydown', function (e) {
    var b = e.target.closest('.cell');
    if (!b) return;
    var r = +b.dataset.r, c = +b.dataset.c;
    var move = { ArrowUp: [-1, 0], ArrowRight: [0, 1], ArrowDown: [1, 0], ArrowLeft: [0, -1] }[e.key];
    if (move) {
      e.preventDefault();
      var next = cells[r + move[0]] && cells[r + move[0]][c + move[1]];
      if (next) { b.tabIndex = -1; next.tabIndex = 0; next.focus(); }
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      paint(r, c);
    }
  });

  $('reset').addEventListener('click', function () {
    map = PathSearch.parseMap(LEVEL_MAPS[level]);
    mapChanged();
  });
  $('clear').addEventListener('click', function () {
    map.cells = map.cells.map(function (row) { return row.map(function () { return '.'; }); });
    mapChanged('Empty floor. Draw some walls, then press "Find the way".');
  });

  // ---------- levels ----------
  function setLevel(name) {
    level = name;
    var settings = LEVELS[level];
    document.querySelectorAll('[data-level]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.level === level));
    });
    document.querySelectorAll('[data-for]').forEach(function (el) {
      el.hidden = el.dataset.for.split(' ').indexOf(level) < 0;
    });
    $('step').hidden = !settings.step;
    grid.classList.toggle('scores', settings.scores);

    $('algorithms').innerHTML = settings.algorithms.map(function (a, i) {
      return '<label><input type="radio" name="algorithm" value="' + a + '"' + (i ? '' : ' checked') + '> ' + NAMES[a] + '</label>';
    }).join('');
    document.querySelector('input[name="tool"][value="#"]').checked = true;

    map = PathSearch.parseMap(LEVEL_MAPS[level]);
    buildGrid();
    mapChanged();
  }

  $('algorithms').addEventListener('change', function () { clearSearch(); });
  document.querySelectorAll('[data-level]').forEach(function (b) {
    b.addEventListener('click', function () { location.hash = b.dataset.level; });
  });
  function levelFromHash() {
    var name = location.hash.slice(1);
    setLevel(LEVELS.hasOwnProperty(name) ? name : 'junior');
  }
  window.addEventListener('hashchange', levelFromHash);
  levelFromHash();
})();
