-- =============================================================================
-- BFS Shortest Path in a Cartesian Area (Paper Implementation)
-- PostgreSQL schema — initialized automatically by docker-compose.yml
-- Connection: postgresql://BFS:123@localhost:56112/BFS
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto; -- gen_random_uuid()

-- 0. Login: matches userForm in src/schema.ts (src/UI/index.html login form)
CREATE TABLE IF NOT EXISTS "Login" (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "StudentName"    TEXT,
    "UniversityEmail" TEXT
);

-- 1. grids: one Cartesian grid (2D area) per record
CREATE TABLE IF NOT EXISTS grids (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name       TEXT NOT NULL UNIQUE,
    rows       INTEGER NOT NULL CHECK (rows > 0),
    cols       INTEGER NOT NULL CHECK (cols > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. grid_cells: mirrors grid[y][x]
--    0 = free / walkable, 1 = obstacle, 2 = goal marker (sample grid)
CREATE TABLE IF NOT EXISTS grid_cells (
    grid_id UUID NOT NULL REFERENCES grids(id) ON DELETE CASCADE,
    y       INTEGER NOT NULL CHECK (y >= 0),
    x       INTEGER NOT NULL CHECK (x >= 0),
    value   SMALLINT NOT NULL CHECK (value IN (0, 1, 2)),
    PRIMARY KEY (grid_id, y, x)
);

-- 3. graph_nodes: walkable cells from buildGraph()
--    node_key uses the same "x,y" format as toString(pos) in pathFinderAI.ts
CREATE TABLE IF NOT EXISTS graph_nodes (
    grid_id  UUID NOT NULL REFERENCES grids(id) ON DELETE CASCADE,
    node_key TEXT NOT NULL,
    y        INTEGER NOT NULL CHECK (y >= 0),
    x        INTEGER NOT NULL CHECK (x >= 0),
    PRIMARY KEY (grid_id, node_key)
);

-- 4. graph_edges: adjacency lists from getNeighbors() (4-direction movement)
CREATE TABLE IF NOT EXISTS graph_edges (
    grid_id   UUID NOT NULL REFERENCES grids(id) ON DELETE CASCADE,
    from_key  TEXT NOT NULL,
    to_key    TEXT NOT NULL,
    direction TEXT NOT NULL CHECK (direction IN ('up', 'down', 'left', 'right')),
    PRIMARY KEY (grid_id, from_key, to_key),
    FOREIGN KEY (grid_id, from_key) REFERENCES graph_nodes(grid_id, node_key) ON DELETE CASCADE,
    FOREIGN KEY (grid_id, to_key)   REFERENCES graph_nodes(grid_id, node_key) ON DELETE CASCADE
);

-- 5. bfs_runs: each bfsTravarsel(graph, start, goal) execution
--    shortest_path_length = number of moves = path cells - 1
CREATE TABLE IF NOT EXISTS bfs_runs (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    grid_id              UUID NOT NULL REFERENCES grids(id) ON DELETE CASCADE,
    start_y              INTEGER NOT NULL CHECK (start_y >= 0),
    start_x              INTEGER NOT NULL CHECK (start_x >= 0),
    goal_y               INTEGER NOT NULL CHECK (goal_y >= 0),
    goal_x               INTEGER NOT NULL CHECK (goal_x >= 0),
    found                BOOLEAN NOT NULL DEFAULT FALSE,
    shortest_path_length INTEGER CHECK (shortest_path_length >= 0),
    created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. bfs_visited: visitation order (visitedPositions) + parent map of each run
CREATE TABLE IF NOT EXISTS bfs_visited (
    run_id      UUID NOT NULL REFERENCES bfs_runs(id) ON DELETE CASCADE,
    visit_order INTEGER NOT NULL CHECK (visit_order >= 0),
    y           INTEGER NOT NULL CHECK (y >= 0),
    x           INTEGER NOT NULL CHECK (x >= 0),
    parent_y    INTEGER,
    parent_x    INTEGER,
    PRIMARY KEY (run_id, visit_order),
    CHECK ((parent_y IS NULL AND parent_x IS NULL)
        OR (parent_y IS NOT NULL AND parent_x IS NOT NULL))
);

-- 7. bfs_path: the reconstructed shortest path (path.reverse(), start -> goal)
CREATE TABLE IF NOT EXISTS bfs_path (
    run_id     UUID NOT NULL REFERENCES bfs_runs(id) ON DELETE CASCADE,
    step_order INTEGER NOT NULL CHECK (step_order >= 0),
    y          INTEGER NOT NULL,
    x          INTEGER NOT NULL,
    PRIMARY KEY (run_id, step_order)
);

CREATE INDEX IF NOT EXISTS idx_bfs_runs_grid ON bfs_runs(grid_id);
CREATE INDEX IF NOT EXISTS idx_graph_edges_to ON graph_edges(grid_id, to_key);

-- =============================================================================
-- Seed data: exact sample grid and exact BFS output from src/pathFinderAI.ts
-- =============================================================================
INSERT INTO grids (id, name, rows, cols)
VALUES ('11111111-1111-4111-8111-111111111111', 'paper-sample-3x5', 3, 5)
ON CONFLICT (name) DO NOTHING;

-- grid[y][x]
INSERT INTO grid_cells (grid_id, y, x, value) VALUES
    ('11111111-1111-4111-8111-111111111111', 0, 0, 0),
    ('11111111-1111-4111-8111-111111111111', 0, 1, 0),
    ('11111111-1111-4111-8111-111111111111', 0, 2, 0),
    ('11111111-1111-4111-8111-111111111111', 0, 3, 0),
    ('11111111-1111-4111-8111-111111111111', 0, 4, 0),
    ('11111111-1111-4111-8111-111111111111', 1, 0, 1),
    ('11111111-1111-4111-8111-111111111111', 1, 1, 0),
    ('11111111-1111-4111-8111-111111111111', 1, 2, 0),
    ('11111111-1111-4111-8111-111111111111', 1, 3, 0),
    ('11111111-1111-4111-8111-111111111111', 1, 4, 1),
    ('11111111-1111-4111-8111-111111111111', 2, 0, 1),
    ('11111111-1111-4111-8111-111111111111', 2, 1, 0),
    ('11111111-1111-4111-8111-111111111111', 2, 2, 2),
    ('11111111-1111-4111-8111-111111111111', 2, 3, 0),
    ('11111111-1111-4111-8111-111111111111', 2, 4, 1)
ON CONFLICT DO NOTHING;

-- graph nodes (buildGraph)
INSERT INTO graph_nodes (grid_id, node_key, y, x) VALUES
    ('11111111-1111-4111-8111-111111111111', '0,0', 0, 0),
    ('11111111-1111-4111-8111-111111111111', '1,0', 0, 1),
    ('11111111-1111-4111-8111-111111111111', '2,0', 0, 2),
    ('11111111-1111-4111-8111-111111111111', '3,0', 0, 3),
    ('11111111-1111-4111-8111-111111111111', '4,0', 0, 4),
    ('11111111-1111-4111-8111-111111111111', '1,1', 1, 1),
    ('11111111-1111-4111-8111-111111111111', '2,1', 1, 2),
    ('11111111-1111-4111-8111-111111111111', '3,1', 1, 3),
    ('11111111-1111-4111-8111-111111111111', '1,2', 2, 1),
    ('11111111-1111-4111-8111-111111111111', '2,2', 2, 2),
    ('11111111-1111-4111-8111-111111111111', '3,2', 2, 3)
ON CONFLICT DO NOTHING;

-- graph edges (getNeighbors, 4 directions)
INSERT INTO graph_edges (grid_id, from_key, to_key, direction) VALUES
    ('11111111-1111-4111-8111-111111111111', '0,0', '1,0', 'right'),
    ('11111111-1111-4111-8111-111111111111', '1,0', '1,1', 'down'),
    ('11111111-1111-4111-8111-111111111111', '1,0', '0,0', 'left'),
    ('11111111-1111-4111-8111-111111111111', '1,0', '2,0', 'right'),
    ('11111111-1111-4111-8111-111111111111', '2,0', '2,1', 'down'),
    ('11111111-1111-4111-8111-111111111111', '2,0', '1,0', 'left'),
    ('11111111-1111-4111-8111-111111111111', '2,0', '3,0', 'right'),
    ('11111111-1111-4111-8111-111111111111', '3,0', '3,1', 'down'),
    ('11111111-1111-4111-8111-111111111111', '3,0', '2,0', 'left'),
    ('11111111-1111-4111-8111-111111111111', '3,0', '4,0', 'right'),
    ('11111111-1111-4111-8111-111111111111', '4,0', '3,0', 'left'),
    ('11111111-1111-4111-8111-111111111111', '1,1', '1,0', 'up'),
    ('11111111-1111-4111-8111-111111111111', '1,1', '1,2', 'down'),
    ('11111111-1111-4111-8111-111111111111', '1,1', '2,1', 'right'),
    ('11111111-1111-4111-8111-111111111111', '2,1', '2,0', 'up'),
    ('11111111-1111-4111-8111-111111111111', '2,1', '2,2', 'down'),
    ('11111111-1111-4111-8111-111111111111', '2,1', '1,1', 'left'),
    ('11111111-1111-4111-8111-111111111111', '2,1', '3,1', 'right'),
    ('11111111-1111-4111-8111-111111111111', '3,1', '3,0', 'up'),
    ('11111111-1111-4111-8111-111111111111', '3,1', '3,2', 'down'),
    ('11111111-1111-4111-8111-111111111111', '3,1', '2,1', 'left'),
    ('11111111-1111-4111-8111-111111111111', '1,2', '1,1', 'up'),
    ('11111111-1111-4111-8111-111111111111', '1,2', '2,2', 'right'),
    ('11111111-1111-4111-8111-111111111111', '2,2', '2,1', 'up'),
    ('11111111-1111-4111-8111-111111111111', '2,2', '1,2', 'left'),
    ('11111111-1111-4111-8111-111111111111', '2,2', '3,2', 'right'),
    ('11111111-1111-4111-8111-111111111111', '3,2', '3,1', 'up'),
    ('11111111-1111-4111-8111-111111111111', '3,2', '2,2', 'left')
ON CONFLICT DO NOTHING;

-- one BFS run: start (0,0) -> goal (2,2)
INSERT INTO bfs_runs (id, grid_id, start_y, start_x, goal_y, goal_x, found, shortest_path_length)
VALUES ('22222222-2222-4222-8222-222222222222', '11111111-1111-4111-8111-111111111111', 0, 0, 2, 2, TRUE, 4)
ON CONFLICT (id) DO NOTHING;

-- exact visited order + parent map from bfsTravarsel()
INSERT INTO bfs_visited (run_id, visit_order, y, x, parent_y, parent_x) VALUES
    ('22222222-2222-4222-8222-222222222222', 0, 0, 0, NULL, NULL),
    ('22222222-2222-4222-8222-222222222222', 1, 0, 1, 0, 0),
    ('22222222-2222-4222-8222-222222222222', 2, 1, 1, 0, 1),
    ('22222222-2222-4222-8222-222222222222', 3, 0, 2, 0, 1),
    ('22222222-2222-4222-8222-222222222222', 4, 2, 1, 1, 1),
    ('22222222-2222-4222-8222-222222222222', 5, 1, 2, 1, 1),
    ('22222222-2222-4222-8222-222222222222', 6, 0, 3, 0, 2),
    ('22222222-2222-4222-8222-222222222222', 7, 2, 2, 2, 1),
    ('22222222-2222-4222-8222-222222222222', 8, 1, 3, 1, 2),
    ('22222222-2222-4222-8222-222222222222', 9, 0, 4, 0, 3)
ON CONFLICT DO NOTHING;

-- exact shortest path returned by path.reverse()
INSERT INTO bfs_path (run_id, step_order, y, x) VALUES
    ('22222222-2222-4222-8222-222222222222', 0, 0, 0),
    ('22222222-2222-4222-8222-222222222222', 1, 0, 1),
    ('22222222-2222-4222-8222-222222222222', 2, 1, 1),
    ('22222222-2222-4222-8222-222222222222', 3, 2, 1),
    ('22222222-2222-4222-8222-222222222222', 4, 2, 2)
ON CONFLICT DO NOTHING;
