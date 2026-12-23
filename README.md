# X-Caliber Starfall

An arcade space shooter inspired by Terry A. Davis’s TempleOS game X-Caliber and the supplied SpaceWalk screenshot. This is a new browser implementation with its own artwork, sound, campaign, controls and progression.

Hold **Space** to shoot, move with **WASD**, and try to bring down the Star Eater. A dash can take out a fighter. A nova clears nearby bullets as well as ships.

## Publish on GitHub Pages

1. Extract the ZIP. Keep `index.html`, `style.css`, `src/` and `assets/` together.
2. Create an empty repository on GitHub. A public repository works with GitHub Free. The game files you upload will be public.
3. In the repository, select **Add file → Upload files** or the empty repository's **uploading an existing file** link. Drag the extracted contents into the upload window. Check that `index.html` is at the top level. Commit to the main branch.
4. Open **Settings → Pages**. Under **Build and deployment**, select **Deploy from a branch**. Select **main** and **/(root)**, then **Save**. Substitute your actual branch if it has a different name.
5. After deployment, use **Visit site** on that page. Share the Pages address with players.

No build command, account system, API key, CDN, server database or runtime dependencies are needed. All asset paths are relative, so the game works in a project subdirectory. The optional `.nojekyll` marker is included for direct static publishing.

[GitHub Pages publishing instructions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Play locally

Open the separate standalone HTML file in a browser for offline play with audio. To run the source directory with all features, start a static server from this folder. With Python 3 installed, use the command below and open [localhost](http://127.0.0.1:8000/).

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Some browsers block local audio requests if you open the multi-file project's index directly. The standalone file embeds every asset and needs no web server.

## Flight controls

| Action | Desktop | Touch |
| --- | --- | --- |
| Steer | WASD or arrow keys | Drag anywhere in the arena |
| Aim and fire | Hold Space to track the nearest ship, or hold the left mouse button to aim manually | Automatic |
| Toggle automatic fire | F | Always active |
| Dash | Shift or Q | Blue Dash button |
| Launch a nova | E targets the nearest ship. Right-click aims at the pointer. | Purple Nova button |
| Pause or resume | Esc or P | Pause icon |
| Change visuals | G | Pause, then Classic Look |
| Mute | M | Sound control |
| Choose an upgrade | Click, press 1–3, or use arrows and Enter | Tap the card |

**Nova tuning.** Pause to change Size and Fuse. Large explosions reach more targets and take longer to recharge. The fuse sets the maximum flight time. The charge detonates on contact, at the target distance or when its timer expires.

**SpaceWalk.** The first time the hull breaks, steer the ejected pilot to the green rescue pod before the 5.5-second timer runs out. The pilot has momentum. A successful rescue returns three hull points and clears enemy bullets. Lose the ship again and you can retry from the current level’s checkpoint.

## Campaign and rewards

- Twelve levels include three boss encounters. The Warden fires rings and fans. The Twins cover each other. The Star Eater alternates spirals and telegraphed barrages.
- Fly near a glowing drop to collect it. Rapid Fire, Triple Shot, Force Field, Time Warp and Homing are temporary. Repair immediately restores up to two hull points. Temporary boosts expire between levels.
- Chain kills within 3.3 seconds to raise your multiplier, up to ×5. Avoid hull damage for a 1,000-point clear bonus.
- Pick one of three upgrades after each nonfinal level. Ten upgrade types include orbiting wingmen, piercing lasers and self-repair. Recover one hull point between levels and all hull after a boss.
- Spend crystals between levels or in the main menu’s Hangar. Six permanent upgrades each have three ranks. Each of 12 achievements awards five crystals. Crystals and permanent unlocks survive retries and new runs.

**Saves stay on the device.** The game saves to browser local storage, under `xcaliber.starfall.v1`. A checkpoint restores the current level from the beginning or brings back a pending choice of upgrades. Retrying gives at least three hull points. High scores and purchases stay in that browser profile on that site. Progress does not transfer automatically between an offline copy, a private preview and GitHub Pages. Private browsing or blocked storage can prevent persistence. There are no analytics or remote score submissions.

## Develop or customize

| File | What it controls |
| --- | --- |
| `index.html`, `style.css` | Screen structure, layout, menus and touch controls |
| `src/game.js` | Level roster, equipment, achievements, simulation, enemy behavior and save data |
| `src/draw.js` | Sprites, procedural starfields, planet rendering, HUD and classic visuals |
| `src/art.js` | Title lettering, icons and shared drawing helpers |
| `src/audio.js` | Playback and mixing of recorded assets |
| `src/ui.js` | Input handling, upgrade screens and the fixed-step game loop |
| `assets/` | Title art, custom pixel font, favicon, music loop and four sound effects |

The optional tools use Node.js with no extra packages. From the repository root, run the first command to exercise campaign and save logic. The second command exports a fresh standalone copy after edits.

```sh
node tools/test.cjs
node tools/standalone.cjs ../X-Caliber-Starfall.html
```

The engine test runs the first encounter with auto-aim, checks pickups and the rescue sequence, and uses accelerated damage to check every level’s spawn and victory paths. When editing the game, also try an actual run, pause during a rescue, and reload while choosing an upgrade.

## Credits

The reference game and operating system are by Terry A. Davis. This tribute adapts the supplied visual reference. It includes no TempleOS source code, binaries or original recordings. The title illustration was generated for this game with OpenAI image generation. The music and effects were generated with OpenAI Sound, trimmed and mixed for gameplay. The game uses custom pixel lettering and programmatically drawn sprites.
