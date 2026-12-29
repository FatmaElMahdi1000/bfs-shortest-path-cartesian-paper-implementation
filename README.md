# BFS Shortest Path in a Cartesian Area (Paper Implementation)

A TypeScript implementation of the paper **"Breadth-First Search Approach for Shortest Path Solution in Cartesian Area"**.  
This project models a 2D Cartesian grid as a graph and uses **Breadth-First Search (BFS)** to find the shortest path between a start cell and a goal cell while avoiding obstacles.

> Paper: `Breadth_First_Search_Approach_for_Shorte.pdf` (included in the course materials folder).

---

## What this project does

- Represents a Cartesian area as a **2D grid** (`grid[y][x]`).
- Converts walkable grid cells into a **graph** (`Map<string, position[]>`) where each node is connected to its valid 4-direction neighbors.
- Runs **BFS** from a start position to a goal position.
- Reconstructs the **shortest path** using a `parent` map.
- Includes a browser **visualizer** (`src/Frontend/html/visualization.html`) that animates BFS exploration and the final shortest path.
- Includes a simple frontend (index/learn/visualization pages) and an Express backend for student access.
- Includes a PostgreSQL schema (`db/schema.sql` + `src/schema.ts`) initialized with Docker Compose.

## Live Demo (GitHub Pages)

- Website: https://fatmaelmahdi1000.github.io/bfs-shortest-path-cartesian-paper-implementation/
- Learning page: https://fatmaelmahdi1000.github.io/bfs-shortest-path-cartesian-paper-implementation/src/Frontend/html/learn.html
- Visualization: https://fatmaelmahdi1000.github.io/bfs-shortest-path-cartesian-paper-implementation/src/Frontend/html/visualization.html

## Project structure

```text
BFS-Paper/
??? src/
?   ??? Backend/
?   ?   ??? pathFinderAI.ts    # BFS implementation + /api/bfs route
?   ?   ??? StudentsLogic.ts   # Student access/add logic + routes
?   ?   ??? schema.ts          # Drizzle table (studentTable)
?   ?   ??? Queue.ts           # Small scratch/notes file showing the queue concept
?   ??? Frontend/
?   ?   ??? html/              # index.html, learn.html, visualization.html
?   ?   ??? css/style.css      # Styles
?   ?   ??? ts/student.mts     # Frontend form logic (calls /api/students)
?   ??? db/client.ts           # Drizzle/Postgres client
?   ??? shared/config/env.ts   # Env loading/validation
?   ??? server.ts              # Express server (API + page routes)
??? db/schema.sql              # PostgreSQL DDL + seeded sample BFS run
??? docker-compose.yml         # postgres:17 on port 56112, loads db/schema.sql
??? drizzle.config.ts          # Drizzle Kit configuration (uses DATABASE_URL)
??? vite.config.ts             # Vite dev server + /api proxy
??? index.html                 # Root redirect (for GitHub Pages / Vite)
??? .env.example               # Example environment variables
??? README.md
```

---

## The grid (Cartesian area)

The grid is a 2D array where:
- `0` = free/walkable cell
- `1` = obstacle (blocked)
- `2` = goal marker (in the sample grid)

Coordinates use the format `{ y, x }`:
- `y` = row (moves downward)
- `x` = column (moves rightward)

Example grid used in `pathFinderAI.ts`:

```ts
const grid: number[][] = [
  [0, 0, 0, 0, 0], // y = 0
  [1, 0, 0, 0, 1], // y = 1
  [1, 0, 2, 0, 1]  // y = 2
];

const start: position = { y: 0, x: 0 };
const goal:  position = { y: 2, x: 2 };
```

### Grid visualization

```text
      x=0   x=1   x=2   x=3   x=4
    +-----+-----+-----+-----+-----+
y=0 |  S  |  .  |  .  |  .  |  .  |
    +-----+-----+-----+-----+-----+
y=1 |  #  |  .  |  .  |  .  |  #  |
    +-----+-----+-----+-----+-----+
y=2 |  #  |  .  |  G  |  .  |  #  |
    +-----+-----+-----+-----+-----+

S = start (0,0)   G = goal (2,2)   # = obstacle   . = free cell
```

---

## How the code works

### 1. Validate positions (`isValid`)
Checks that a position is inside the grid boundaries.

### 2. Find neighbors (`getNeighbors`)
From a cell, the agent can move in **4 directions** (no diagonals):

| Direction | Change |
|-----------|--------|
| Up        | `y - 1, x` |
| Down      | `y + 1, x` |
| Left      | `y, x - 1` |
| Right     | `y, x + 1` |

A neighbor is accepted only if it is **inside the grid** and **not an obstacle** (`value !== 1`).

### 3. Build a graph (`buildGraph`)
The grid is converted into a graph represented as a `Map`:

- **Key**: `"x,y"` string (e.g. `"2,1"`)
- **Value**: list of walkable neighbor positions

This makes BFS traversal straightforward: for any node, we can look up its adjacent nodes in O(1).

Example (conceptual) graph edges for the sample grid:

```mermaid
graph LR
    S["(0,0) START"] --- B["(0,1)"]
    B --- C["(0,2)"]
    C --- D["(0,3)"]
    D --- E["(0,4)"]
    B --- F["(1,1)"]
    C --- G["(1,2)"]
    D --- H["(1,3)"]
    F --- G
    G --- H
    F --- I["(2,1)"]
    G --- J["(2,2) GOAL"]
    H --- K["(2,3)"]
    I --- J
    J --- K
```

> Nodes like `(1,0)`, `(1,4)`, `(2,0)`, `(2,4)` are obstacles and are not added to the graph.

---

## BFS operation (detailed)

BFS (Breadth-First Search) explores a graph **level by level**. It visits all nodes at distance 1 from the start, then all nodes at distance 2, and so on. Because every move has the same cost (one grid step), **the first time BFS reaches the goal, it has found a shortest path**.

### Data structures used

| Structure | Role |
|-----------|------|
| `searchQueue` (array used as FIFO queue) | Holds positions waiting to be explored. `push()` enqueues, `shift()` dequeues. |
| `searched` (`Set<string>`) | Records visited/discovered positions to prevent revisiting and infinite loops. |
| `parent` (`Map<string, position \| null>`) | Stores where each position came from. This is the key to rebuilding the path. |
| `visitedPositions` (`position[]`) | Stores the visitation order (useful for displaying/animating the search). |

### Step-by-step BFS algorithm

1. **Initialize**
   - Put the `start` position in the queue.
   - Mark `start` as visited.
   - Set `parent(start) = null` (start has no predecessor).

2. **Loop while the queue is not empty**
   - **Dequeue** the first element (`shift()` = FIFO). This is the `current` position.
   - **Goal test**: if `current == goal`, stop and reconstruct the path.
   - **Expand neighbors**: look up `current`'s neighbors from the graph.
   - For each neighbor:
     - If it has **not** been visited:
       - Mark it as visited.
       - Record `parent(neighbor) = current`.
       - Enqueue it.

3. **If the queue becomes empty**
   - No path exists; return `null`.

### Why BFS guarantees the shortest path (in this grid)

- Each edge/move has equal weight (1 step).
- BFS explores nodes in increasing order of distance from the start.
- Therefore, when the goal is dequeued/discovered first, that route has the minimum number of steps.

### BFS exploration by levels (same sample grid)

```text
Level 0: (0,0)
Level 1: (0,1)
Level 2: (1,1), (0,2)
Level 3: (2,1), (1,2), (0,3)
Level 4: (2,2)=GOAL, (1,3), (0,4)  <-- goal first reached here (4 moves)

Visited order (FIFO queue, exact output of code):
(0,0), (0,1), (1,1), (0,2), (2,1), (1,2), (0,3), (2,2), (1,3), (0,4)
```

This shows why BFS finds the goal at the minimum number of moves.

---

## How the shortest path is constructed (parent map)

BFS finds the goal, but the queue only tells us *what to explore next* — it does not store the route.  
To reconstruct the route, we record a **parent** for every discovered node:

```text
when we discover neighbor N from current C  =>  parent[N] = C
```

### Example parent chain (for this grid)

Starting at `(0,0)` and moving toward `(2,2)`, the shortest path discovered by the code is:

```text
(0,0) <- (0,1) <- (1,1) <- (2,1) <- (2,2)
  ^                                   ^
start                                goal
```

So the parent map contains (conceptually):

```text
parent[(0,0)] = null
parent[(0,1)] = (0,0)
parent[(1,1)] = (0,1)
parent[(0,2)] = (0,1)
parent[(2,1)] = (1,1)
parent[(2,2)] = (2,1)   // goal reached
```

### Path reconstruction

Once the goal is found, we walk backward from `goal` to `start` using `parent`, then reverse:

```ts
const path: position[] = [];
let currentPosition: position | null = goal;

while (currentPosition !== null) {
  path.push(currentPosition);                        // add current
  currentPosition = parent.get(toString(currentPosition)) ?? null; // go to parent
}

return path.reverse(); // [start, ..., goal]
```

Result:

```text
(0,0) -> (0,1) -> (1,1) -> (2,1) -> (2,2)
```

### Shortest path on the grid

```text
      x=0   x=1   x=2   x=3   x=4
    +-----+-----+-----+-----+-----+
y=0 |  S  |  *  |  .  |  .  |  .  |
    +-----+-----+-----+-----+-----+
y=1 |  #  |  *  |  .  |  .  |  #  |
    +-----+-----+-----+-----+-----+
y=2 |  #  |  *  |  G  |  .  |  #  |
    +-----+-----+-----+-----+-----+

* = shortest path (4 moves, 5 cells)
```

---

## Run the code

### Prerequisites
- Node.js (v18+ recommended)
- npm

### Install & run

```bash
npm install
npx tsx src/Backend/pathFinderAI.ts
```

Expected output:

```text
Goal found!
BFS result: {
  path: [
    { y: 0, x: 0 },
    { y: 0, x: 1 },
    { y: 1, x: 1 },
    { y: 2, x: 1 },
    { y: 2, x: 2 }
  ],
  visited: [
    { y: 0, x: 0 }, { y: 0, x: 1 }, { y: 1, x: 1 }, { y: 0, x: 2 },
    { y: 2, x: 1 }, { y: 1, x: 2 }, { y: 0, x: 3 }, { y: 2, x: 2 },
    { y: 1, x: 3 }, { y: 0, x: 4 }
  ]
}
```

## Run the visualizer

## Run the frontend (Vite)

```bash
npm install
npm run dev
```

Open the URL shown by Vite (for example `http://localhost:3005/`).

## Run the backend (Express API)

```bash
npm install
npx tsx src/server.ts
```

Backend runs on `http://localhost:3004`.

## Run the visualizer

Open `src/Frontend/html/visualization.html` in a browser (or use the Live Demo link above):

1. Click a cell to place the **Start** (green).
2. Click another cell to place the **Goal** (red).
3. Click more cells to toggle **Obstacles** (dark).
4. Press **Run BFS Animation** to watch BFS explore (yellow) and then highlight the shortest path (blue).

---

## Notes / limitations

- Movement is **4-directional** (up/down/left/right). Diagonal movement is not included.
- The grid is unweighted, which is exactly the case where BFS gives the shortest path.
- `src/Backend/Queue.ts` is a small learning/scratch file kept to show the queue idea; the main BFS logic lives in `src/Backend/pathFinderAI.ts`.

## Reference

- Fatma Mohamed, *Breadth-First Search Approach for Shortest Path Solution in Cartesian Area* (course paper implementation).

---

## Environment & Database Setup (Docker)

### 1. Set the environment variables

Copy `.env.example` to `.env` (or create `.env`) with:

```env
APP_ENV=development
DATABASE_URL=postgresql://BFS:123@localhost:56112/BFS
```

- `APP_ENV=development` — local development mode.
- `DATABASE_URL` — connection string for the PostgreSQL container (user `BFS`, password `123`, host `localhost`, port `56112`, database `BFS`).

### 2. Start PostgreSQL with Docker

```bash
docker compose up -d
```

`docker-compose.yml` starts `postgres:17` (container name `BFS`), maps `56112:5432`, and automatically runs `db/schema.sql` on the first start via `/docker-entrypoint-initdb.d/001_schema.sql`.

### 3. What the schema contains (`db/schema.sql` / `src/schema.ts`)

| Table | Purpose |
|-------|---------|
| `"Login"` | Student login form (`userForm` in `src/schema.ts`) |
| `grids` | One Cartesian grid (`rows`, `cols`) |
| `grid_cells` | `grid[y][x]` values (`0` free, `1` obstacle, `2` goal) |
| `graph_nodes` | Walkable nodes from `buildGraph()`, keyed `"x,y"` |
| `graph_edges` | 4-direction adjacency lists from `getNeighbors()` |
| `bfs_runs` | Each `bfsTravarsel()` run (start, goal, found, shortest path length) |
| `bfs_visited` | Visitation order and parent map for each discovered node |
| `bfs_path` | Reconstructed shortest path (`start -> goal`) |

The schema also seeds the exact sample grid and BFS result shown above (11 graph nodes, 28 edges, 10 visited cells, 4-move shortest path).

### 4. Verify the database

```bash
docker exec BFS psql -U BFS -d BFS -c "\dt"
docker exec BFS psql -U BFS -d BFS -c "SELECT step_order, y, x FROM bfs_path ORDER BY step_order;"
```

Or connect from your app/drizzle client using the `DATABASE_URL` above:

```bash
npx drizzle-kit push   # optional: sync Drizzle schema.ts with the database
```
