interface position
{
    y: number,
    x: number
}

let graph =new Map<string, position[]>();

let start: string = '0,0'

graph.set(start,[ { y: 0, x: 1 } ] )
graph.set('1,0',[ { y: 1, x: 1 }, { y: 0, x: 0 }, { y: 0, x: 2 } ] )
graph.set('2,0', [ { y: 1, x: 2 }, { y: 0, x: 1 }, { y: 0, x: 3 } ])

//Storing the values in the queue:
//This initializes the queue with the neighbors of the starting position,
let searchQueue: position[] = graph.get(start) ?? [];

//in BSF:
//The starting position must be the first element in the queue, not the neighbors

console.log(graph)
