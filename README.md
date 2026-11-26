# Chess 3D

An interactive **3D chess game** you can play in the browser — built with Next.js, React Three Fiber (Three.js) and chess.js.

![Tech](https://img.shields.io/badge/Next.js-16-black) ![Tech](https://img.shields.io/badge/Three.js-R3F-blue) ![Tech](https://img.shields.io/badge/chess.js-full%20rules-green)

## Features

- Full 3D board rendered with Three.js (React Three Fiber)
- Complete chess rules via chess.js: castling, en passant, promotion, check, checkmate & stalemate detection
- Click a piece to see legal moves (green dot = move, red ring = capture)
- Smooth animated piece movement with a little hop
- Orbit camera: drag to rotate, scroll / pinch to zoom
- Flip view button, undo, new game, move history, captured pieces & material advantage
- **Hide UI** button (or press **H**) for a clean board-only view
- Responsive — works on desktop and mobile

## Run locally

```bash
npm install
npm run dev
```

Open <http://localhost:3000>.

## Deploy

### Vercel (recommended, 1 minute)

1. Push this repository to GitHub (or use it directly if it already is).
2. Go to [vercel.com/new](https://vercel.com/new) and import the repo.
3. Click **Deploy** — no environment variables needed. Done!

### Netlify

1. Go to [app.netlify.com](https://app.netlify.com) → **Add new site** → **Import an existing project**.
2. Pick the repo. Build command `npm run build`, publish directory `.next` (Netlify auto-detects Next.js).
3. Deploy.

### GitHub Pages / static hosts

This app uses Next.js server rendering, so it needs a Node host (Vercel, Netlify, Railway, Render, Fly.io...). Static export is not used.

## Project structure

```
src/
├── app/
│   ├── layout.tsx            # root layout + metadata
│   ├── page.tsx              # loads the chess game
│   └── globals.css           # Tailwind v4 theme
├── components/
│   ├── chess/
│   │   ├── ChessGame.tsx     # game UI (status, moves, controls, hide-UI)
│   │   ├── Scene3D.tsx       # 3D scene: board, highlights, camera
│   │   └── pieces.tsx        # 3D piece models
│   └── ui/                   # button / card / dialog primitives
├── hooks/
│   └── use-chess-game.ts     # all game state & rules via chess.js
└── lib/
    └── utils.ts              # cn() helper
```

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `H` | Hide / show the interface |

## License

MIT
