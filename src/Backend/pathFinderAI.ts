
import { Router } from "express";

//2d Array pos
interface position
{
    y: number; // row (downwards)
    x: number; // column (rightwards)
}
//direction
interface Direction {
    y: number; // row (downwards)
    x: number; // column (rightwards)
}


interface searchResult
{
    path: position[];
    visited: position[]
}

//Agent direction
const directions: Direction[] = [
    { y: -1, x: 0 }, // Up , x fixed, Y gets decremented by 1 to move the previous row
    { y: 1, x: 0 },  // Down  x fixed, Y gets decremented by 1 to move the next  row
    { y: 0, x: -1 }, // Left
    { y: 0,  x: 1 }   // Right
];


//start point
const start: position = {y: 0, x: 0};

//identifying goal position
const goal: position = { y: 2, x: 2 };

//functions

//if  the position itself is valid or not
export function isValid(grid: number[][], pos: position): boolean
{

    if(pos.x >= 0 && grid[0].length > pos.x && pos.y >= 0 && grid.length > pos.y)
    {
        return true;
    }
    return false;
}

//Walkable - checking obstacles

export function getObstacles(grid: number[][]): position[] {
    const obstaclesPositions: position[] = [];

    for (let i = 0; i < grid.length; i++) {
        for (let j = 0; j < grid[i].length; j++) {
            if (grid[i][j] === 1) {
                obstaclesPositions.push({ y: i, x: j });
            }
        }
    }

    return obstaclesPositions;
}

//Adding the neighbors that has 0 which means available blocks/ Walkable
export function getNeighbors(grid: number[][], pos: position): position[] {

    const neighbors: position[] = [];

    for (const direction of directions) {

        //  Calculate the neighboring position using the directions    <- ->

        const neighborPositions =
            {
                y: pos.y + direction.y,
                x: pos.x + direction.x
            }
        //  Check if the neighbor is inside the grid
        const insideGrid: boolean = isValid(grid, neighborPositions);
        if(insideGrid)
        {
            // Check if the neighbor is not an obstacle
            if(grid[neighborPositions.y][neighborPositions.x] !== 1)
            {
                //   Add it to neighbors : add the positon of available:block, slot in the grid
                //that's walkable.
                neighbors.push({ y: neighborPositions.y, x: neighborPositions.x });
            }
        }

    }

    return neighbors;
}


//BFS IMPLEMENTATION USING GRAPH(Graph built as a map) : Breadth First Search Implementation using a graph; graph represented in a map:

//1.helper function to convert key to a string, used in buildGraph:
export function toString(pos: position): string
{
    return `${pos.x},${pos.y}`;
}

//2.(Graph built as a map)
export function buildGraph(grid: number[][]): Map<string, position[]>
{
    let graph = new Map<string, position[]>();
    //2.looping through the grid and converting it to a graph
    for(let i = 0; i < grid.length;i++)
    {
        for(let j = 0; j < grid[i].length; j++)
        {
            //avoid obstacles: with '1'
            if(grid[i][j] === 1)
            {
                continue;
            }
            else
            {  //getting grid element AND converting it to a string_by the helper functoion
                const posKey = toString({y: i, x: j});
                //call the getNeighbour function to add neighbors as the map value:

                let outNeighbours: position[] = getNeighbors(grid, {y: i, x: j});

                //adding key and values(list of neighbour or positions)
                graph.set(posKey, outNeighbours);
            }

        }
    }
    return graph;

}
//3.BFS-Graph Traversal

//NOTE: BFS needs three additional data structures:
// Structure	Responsibility
// queue	    Holds nodes waiting to be explored
// visited	    Prevents revisiting nodes
// parent	    Remembers where each node came from

// Array as a queue arrays provide:
// Method	Operation
// push()	Add an element to the end
// shift()	Remove an element from the beginning
// The starting position must be the first element in our search queue
//start position from which the
//BFS impleentaion code:
//The key is to keep the same sequence:
//
// 2. Remove the first position from the queue.
// 3. Check whether it has already been visited.
// 4. Check whether it is the goal.
// 5. Otherwise, add its unvisited neighbors to the queue.
// 6. Record each neighbor's parent.
// 7. Repeat until the goal is found or the queue is empty.

//3. BFS - Graph Traversal

export function bfsTravarsel(graph: Map<string, position[]>, start: position, goal: position): searchResult | null
{
    //1. Initialize the search queue with the starting position
    const searchQueue: position[] = [start];

    //2. Keep track of visited positions
    const searched = new Set<string>();

    //3. Remember where each position came from
    const parent = new Map<string, position | null>();

    //Store visited positions for the final result
    const visitedPositions: position[] = [];

    //Starting position has no parent
    parent.set(toString(start), null);

    //Mark start as discovered immediately
    searched.add(toString(start));
    visitedPositions.push(start);

    //While the queue isn't empty
    while (searchQueue.length > 0)
    {
        //4. Remove the first position from the queue (FIFO)
        const current = searchQueue.shift()!;

        const currentKey = toString(current);

        //5. Is the current position our goal?
        if (currentKey === toString(goal))
        {
            console.log("Goal found!");

            //Reconstruct the shortest path
            const path: position[] = [];

            let currentPosition: position | null = current;

            while (currentPosition !== null)
            {
                //Add current position to the path
                path.push(currentPosition);

                //Move backwards to its parent
                currentPosition =
                    parent.get(toString(currentPosition)) ?? null;
            }

            //Reverse to get Start -> Goal
            return {
                path: path.reverse(),
                visited: visitedPositions
            };
        }

        //6. Get the current position's neighbors
        const neighbors = graph.get(currentKey) ?? [];

        //7. Explore its neighbors
        for (const neighbor of neighbors)
        {
            const neighborKey = toString(neighbor);

            //Only add positions we haven't visited
            if (!searched.has(neighborKey))
            {
                //Mark as visited immediately
                searched.add(neighborKey);

                //Remember where this neighbor came from
                parent.set(neighborKey, current);

                //Add neighbor to the queue
                searchQueue.push(neighbor);

                visitedPositions.push(neighbor);
            }
        }
    }

    //No path found
    return null;
}


//2D array instead of Cartesian grid
//a 2D array:we read it like grid[y][x]: y:row, x: col
const grid: number[][] =
    [
        [0,0,0,0,0],
        [1,0,0,0,1],
        [1,0,2,0,1]
    ]

const graph = buildGraph(grid);

const result = bfsTravarsel(graph, start, goal);

console.log("BFS result:", result);

const bfsRouter = Router();

bfsRouter.get("/run", (_req, res) => {
    const g = buildGraph(grid);
    const r = bfsTravarsel(g, start, goal);
    return res.json(r);
});

export default bfsRouter;