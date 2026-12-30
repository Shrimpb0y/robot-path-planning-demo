# How a Robot Finds Its Way Home

An educational website about robot path planning, made for CSC4702/CCS4702 Robotic System Development at Universiti Putra Malaysia (Semester 1, 2026/2027).

**Live demo:** https://shrimpb0y.github.io/robot-path-planning-demo/

- Three videos for three audiences: junior school, high school, and undergraduates
- An interactive map that compares DFS, BFS, best-first search and A*

## Run it offline

Download the repository and open `index.html` in a browser. There is nothing to install.

## Viewing the videos

The three video pages need a browser that can play H.264 MP4. Open `index.html` in
Chrome, Edge or Firefox, or run Live Server and paste `http://127.0.0.1:5500/index.html`
into Chrome.

Do not judge the videos inside VS Code's built-in preview (Simple Browser, Live Preview
or the integrated browser). That view blocks media playback, so every page there shows
"Video not available yet". See microsoft/vscode#289795 for the limitation.

## Files

| File | Purpose |
|---|---|
| `search.js` | The four search algorithms |
| `demo.js` | Drawing, editing and playback of the map |
| `maps.js` | Starting map for each level |
| `style.css` | All styling |
| `assets/` | Images, and the videos `video1.mp4` to `video3.mp4` |
