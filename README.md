# TIGER RUSH — Two-player online cooperative game

## Requirements
- Node.js 18 or newer
- Internet connection for installing packages and online deployment

## Run locally on your computer
1. Extract this ZIP.
2. Open the extracted `TIGER-RUSH-2PLAYER` folder in VS Code.
3. Open Terminal > New Terminal.
4. Run `npm install`
5. Run `npm start`
6. Open http://localhost:3000

`localhost` works only on the computer running the server. A friend on another computer cannot use your localhost link.

## Play online from different computers (recommended)
1. Create/sign in to GitHub: https://github.com
2. Create a new repository, for example `tiger-rush-2player`.
3. Upload the contents of this folder to the repository (not the ZIP itself).
4. Sign in to https://render.com and choose New > Web Service.
5. Connect the GitHub repository.
6. Use these settings:
   - Runtime: Node
   - Build Command: `npm install`
   - Start Command: `npm start`
7. Deploy. Wait until Render says the service is live.
8. Open the public `https://...onrender.com` URL.
9. Player 1 creates a room and shares the six-character room code.
10. Player 2 opens the same public URL, enters the code, and joins.
11. When both players appear, click Start mission.

## Important
- Exactly two players can join each room.
- Both players share the same rescue map and actions.
- The match lasts up to 180 seconds.
- The room code works only on the same deployed website.
- Free hosting may sleep when inactive, so the first visit can take a little while to wake up.
- For a classroom/demo, deploy and test the link before presentation day.

## Gameplay
- Player 1 is assigned Scout.
- Player 2 is assigned Rescue Guide.
- Both players can place food lures, safe barriers, and quiet calming zones.
- Guide the tiger to the rescue pen at the bottom-right without letting stress reach 100%.
