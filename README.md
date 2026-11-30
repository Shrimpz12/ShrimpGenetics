# Snakestuff: Shrimp Breeder

A browser-based shrimp breeding game with a collection, genetics, egg incubator,
marketplace, aquarium, arena, and upgrades.

## Play locally

The browser game uses only HTML, CSS, JavaScript, and the included assets. Python
3 is used only to serve the files locally; no third-party packages are needed.

On Windows, double-click `run_web_game.bat`, or run this from the project folder:

```powershell
py py\web_server.py
```

The server opens the game at <http://127.0.0.1:8080/>. To stop it, close the
server window or press `Ctrl+C`.

Game profiles are saved in your browser's local storage on that device. They
are not uploaded to a server. An optional older Python/Pygame game entry point
is available at `py\main.py`.

## Publish with GitHub Pages

1. Create a GitHub repository and upload the project files, including `index.html`,
   `app.js`, `morphs.js`, `style.css`, `assets\`, and `sound\`.
2. In the repository, open **Settings → Pages** and deploy from the `main`
   branch and root folder.
3. Open the published Pages URL. The game runs in the browser and stores each
   player's save locally in that browser.

The game does not require a build step or package installation for GitHub Pages.
The `py\` folder and `run_web_game.bat` are only needed to run it locally.

## Before uploading

Do not upload `save_data.json`: it contains local game/profile data and is not
needed for a fresh browser game. The `.gitignore` excludes it, Python cache
files, and generated ZIP archives when using Git. Browser saves are stored in
local storage instead.
