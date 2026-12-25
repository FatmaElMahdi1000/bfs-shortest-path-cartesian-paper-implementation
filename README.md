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
- Includes a browser **visualizer** (`visual.html`) that animates BFS exploration and the final shortest path.

## Project structure

```text
BFS-Paper/
├── pathFinderAI.ts   # Main implementation: grid helpers, graph building, BFS, path reconstruction
├── Queue.ts          # Small scratch/notes file showing the queue concept
├── visual.html       # Interactive browser visualizer (click to place start/goal/obstacles)
├── package.json      # Dev dependencies (TypeScript, tsx)
└── README.md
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
    A["(0,0)"] --- B["(1,0)"]
    B --- C["(2,0)"]
    C --- D["(3,0)"]
    D --- E["(4,0)"]
    B --- F["(1,1)"]
    C --- G["(2,1)"]
    D --- H["(3,1)"]
    F --- G
    G --- H
    F --- I["(1,2)"]
    G --- J["(2,2) GOAL"]
    H --- K["(3,2)"]
    I --- J
    J --- K
```

> Nodes like `(0,1)`, `(4,1)`, `(0,2)`, `(4,2)` are obstacles and are not added to the graph.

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
Level 1: (1,0)
Level 2: (2,0)
Level 3: (3,0), (1,1)
Level 4: (4,0), (2,1), (1,2)
Level 5: (3,1), (2,2)=GOAL  <-- stop here (first time goal is reached)

Visited order (FIFO queue): (0,0),(1,0),(2,0),(3,0),(1,1),(4,0),(2,1),(1,2),(3,1),(2,2)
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

Starting at `(0,0)` and moving toward `(2,2)`, one shortest path discovered by BFS is:

```text
(0,0) <- (1,0) <- (2,0) <- (2,1) <- (2,2)
  ^                                   ^
start                                goal
```

So the parent map contains (conceptually):

```text
parent[(0,0)] = null
parent[(1,0)] = (0,0)
parent[(2,0)] = (1,0)
parent[(2,1)] = (2,0)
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
(0,0) -> (1,0) -> (2,0) -> (2,1) -> (2,2)
```

### Shortest path on the grid

```text
      x=0   x=1   x=2   x=3   x=4
    +-----+-----+-----+-----+-----+
y=0 |  S  |  *  |  *  |  .  |  .  |
    +-----+-----+-----+-----+-----+
y=1 |  #  |  .  |  *  |  .  |  #  |
    +-----+-----+-----+-----+-----+
y=2 |  #  |  .  |  G  |  .  |  #  |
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
npx tsx pathFinderAI.ts
```

Expected output (shape):

```text
Goal found!
BFS result: {
  path: [
    { y: 0, x: 0 },
    { y: 0, x: 1 },
    { y: 0, x: 2 },
    { y: 1, x: 2 },
    { y: 2, x: 2 }
  ],
  visited: [ ... ]
}
```

## Run the visualizer

Open `visual.html` in a browser:

1. Click a cell to place the **Start** (green).
2. Click another cell to place the **Goal** (red).
3. Click more cells to toggle **Obstacles** (dark).
4. Press **Run BFS Animation** to watch BFS explore (yellow) and then highlight the shortest path (blue).

---

## Notes / limitations

- Movement is **4-directional** (up/down/left/right). Diagonal movement is not included.
- The grid is unweighted, which is exactly the case where BFS gives the shortest path.
- `Queue.ts` is a small learning/scratch file kept to show the queue idea; the main BFS logic lives in `pathFinderAI.ts`.

## Reference

- Fatma Mohamed, *Breadth-First Search Approach for Shortest Path Solution in Cartesian Area* (course paper implementation).
