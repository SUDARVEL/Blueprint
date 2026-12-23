import type { Level, QType } from './types';
import { courseOf } from './course';

export interface BankItem {
  id: string; type: QType; topic: string; level: Level; clos: string[]; text: string;
  options: string[]; correct: number; answer: string; difficulty: 'Easy' | 'Medium' | 'Hard';
  /** Past papers it was in. Empty = never used. */
  used: { paper: string; year: string; q: string }[]; year: string;
  state: 'Approved' | 'Draft'; quality: 'good' | 'extreme'; seen: boolean; thisYear: boolean; author: string;
}
type Mcq = [text: string, right: string, ...wrong: string[]];
type Open = [text: string, answer: string];
const A = 'Arrays & linked lists', S = 'Stacks & queues', T = 'Trees', R = 'Sorting & searching', P = 'Problem solving', G = 'Graphs';

const MCQ: [string, Level, Mcq[]][] = [
  [A, 'Remember', [
    ['Which structure gives the fastest access to the 5th item?', 'Array', 'Singly linked list', 'Doubly linked list', 'Queue'],
    ['An array stores 10 numbers. How do you reach the last one in one step?', 'Use index 9', 'Walk from the first item', 'Use index 10', 'Search for its value'],
    ['Name the part of a linked list node that points to the next node.', 'The next pointer', 'The data field', 'The index', 'The head'],
    ['Which of these is stored in one continuous block of memory?', 'Array', 'Linked list', 'Binary tree', 'Graph'],
    ['What does a linked list need that an array does not?', 'A pointer in every item', 'An index for every item', 'A fixed size', 'Sorted items'],
    ['Which operation is fastest on an array: reading item 5 or inserting at the start?', 'Reading item 5', 'Inserting at the start', 'Both take the same time', 'It depends on the values'],
    ['A list of 1,000 names needs fast access by position. Array or linked list?', 'Array', 'Singly linked list', 'Doubly linked list', 'Circular linked list'],
    ['What is stored in the head of a linked list?', 'The address of the first node', 'The number of nodes', 'The last value', 'The middle node'],
    ['How many steps to reach the 50th node of a linked list from the head?', '49 steps', '1 step', '25 steps', '100 steps'],
    ['Which is true for arrays but not for linked lists?', 'Any item is reached by its index', 'Items can be removed', 'Items can repeat', 'Items can be numbers'],
    ['What does the last node of a singly linked list point to?', 'Nothing (null)', 'The head', 'Itself', 'The node before it'],
    ['What is the index of the first item in a zero-based array?', '0', '1', '-1', 'It depends on the size'],
  ]],
  [S, 'Apply', [
    ['A stack is used to undo actions in an editor. Why does undo work this way?', 'The last action is removed first', 'The first action is removed first', 'Actions are sorted', 'Actions are picked at random'],
    ['Print jobs must come out in the order they were sent. Which structure fits?', 'Queue', 'Stack', 'Tree', 'Array sorted by size'],
    ['Which structure checks that brackets like ( [ ] ) are balanced?', 'Stack', 'Queue', 'Heap', 'Graph'],
  ]],
  [T, 'Understand', [
    ['Why is a balanced search tree faster to search than a one-sided one?', 'It has fewer levels', 'It has fewer nodes', 'Its values are smaller', 'It uses no pointers'],
    ['What does an in-order walk of a binary search tree give you?', 'The values in sorted order', 'The values in reverse order', 'The root first', 'The leaves only'],
    ['In a binary search tree, where are values smaller than the root?', 'In the left subtree', 'In the right subtree', 'Only in leaves', 'Anywhere'],
    ['What makes a node a leaf?', 'It has no children', 'It has one child', 'It is the smallest', 'It is next to the root'],
  ]],
  [G, 'Apply', [
    ['You need the fewest stops between two stations. Which search do you use?', 'Breadth-first search', 'Depth-first search', 'Binary search', 'In-order walk'],
    ['Roads have different lengths. Which method finds the shortest route?', 'Dijkstra’s algorithm', 'Breadth-first search', 'Bubble sort', 'Pre-order walk'],
    ['A web crawler must not visit the same page twice. What must it keep?', 'A set of visited pages', 'A sorted list of links', 'The longest path', 'A copy of every page'],
  ]],
  [R, 'Analyse', [
    ['A list is almost sorted. Which method does the least work?', 'Insertion sort', 'Selection sort', 'Heap sort', 'Quicksort with first pivot'],
    ['Why can binary search not be used on an unsorted list?', 'It drops half the list by comparing order', 'It needs more memory', 'It works on numbers only', 'It changes the list'],
  ]],
  [P, 'Apply', [
    ['A shop looks up prices by product code all day. Which structure is best?', 'Hash table', 'Linked list', 'Stack', 'Queue'],
    ['You must always serve the most urgent patient first. Which structure fits?', 'Priority queue', 'Stack', 'Linked list', 'Array in arrival order'],
  ]],
];
const TF: [string, Level, Open[]][] = [
  [A, 'Understand', [
    ['Reading an item by its index takes the same time for a small and a large array.', 'True'],
    ['Inserting at the front of a linked list needs every other node to move.', 'False'],
    ['A linked list can grow without copying its items to a new place.', 'True'],
    ['The items of a linked list must sit next to each other in memory.', 'False'],
    ['Removing the first item of an array means the other items must shift.', 'True'],
    ['A doubly linked list can be walked in both directions.', 'True'],
  ]],
  [S, 'Understand', [['A queue removes the newest item first.', 'False'], ['Push and pop both work on the top of a stack.', 'True']]],
  [T, 'Understand', [['Every binary tree is a binary search tree.', 'False'], ['A tree with one node has height 0.', 'True']]],
  [G, 'Understand', [['A tree is a graph without cycles.', 'True'], ['Breadth-first search uses a stack.', 'False']]],
  [R, 'Understand', [['Merge sort needs extra memory to merge.', 'True'], ['Bubble sort is faster than merge sort on large random lists.', 'False']]],
  [P, 'Understand', [['A hash table keeps its keys in sorted order.', 'False'], ['The best structure depends on which operation is used most.', 'True']]],
];
const SAQ: [string, Level, Open[]][] = [
  [T, 'Apply', [['Use a tree to store the folders of a computer. Show the root, two folders and one file in each.', 'Root with two children; each has one leaf.']]],
  [T, 'Analyse', [
    ['Compare searching for 40 in a balanced tree and in a one-sided tree of 15 nodes.', 'Balanced: at most 4 comparisons. One-sided: up to 15.'],
    ['A tree got slow after inserting sorted data. Explain why and how to repair it.', 'It became one-sided; rebalance it or insert in another order.'],
    ['Which walk would you use to copy a tree, and which to delete it? Explain.', 'Pre-order to copy, post-order to delete.'],
  ]],
  [R, 'Analyse', [
    ['Compare merge sort and quicksort for a list of 1 million records that does not fit in memory.', 'Merge sort reads in sequence, so it suits data on disk.'],
    ['Why is insertion sort often used for small parts inside a faster sort?', 'Low overhead beats fewer comparisons when the list is small.'],
    ['A list has many equal values. How does that affect a stable and an unstable sort?', 'A stable sort keeps the order of equal values.'],
    ['Compare linear and binary search for a list that changes after every search.', 'Keeping it sorted can cost more than binary search saves.'],
    ['Explain why quicksort becomes slow when the first item of a sorted list is the pivot.', 'Every split leaves one empty side, so it takes n levels.'],
    ['How many comparisons do selection and insertion sort need on a sorted list of 8 items?', 'Selection 28, insertion 7.'],
  ]],
  [A, 'Apply', [['Write the steps to insert a node after the 3rd node of a linked list.', 'Walk to node 3; new.next = node3.next; node3.next = new.'], ['Remove all copies of 5 from an array without a second array.', 'Use a write index that skips 5.']]],
  [S, 'Apply', [['Build a queue using two stacks. Show enqueue and dequeue.', 'Push to one; when the other is empty, move all over and pop.'], ['Use a stack to reverse the word TREE. Show each step.', 'Push T R E E, then pop E E R T.']]],
  [G, 'Apply', [['Draw a graph with 5 towns and list the order of a breadth-first search from town A.', 'All neighbours of A first, then their neighbours.'], ['Store a graph with 4 nodes as an adjacency list and as a matrix.', 'List of neighbours; 4 × 4 table of 0 and 1.']]],
  [P, 'Apply', [['Choose a structure for a phone contact list with search by name. Say why.', 'Balanced tree or hash table, for quick look-up.'], ['Plan the structures for a library system that lends and returns books.', 'Hash table for books, queue for reservations.']]],
];
const SUB: [string, Level, Open[]][] = [
  [R, 'Analyse', [
    ['Case: a shop sorts 10,000 orders by time. Which sorting method suits it, and what does it cost?', 'Merge sort, about n log n steps.'],
    ['Which data structure would you use to search by title, and why?', 'A hash table or balanced tree on title; look-up is quick.'],
    ['The orders arrive almost sorted. Break down how this changes the work of insertion sort.', 'Few shifts are needed, so it is close to n steps.'],
    ['Compare the memory used by merge sort and heap sort in this case.', 'Merge sort needs a second array; heap sort does not.'],
    ['Find which step of the search takes the longest and explain why.', 'The full scan, because the list is not sorted by title.'],
    ['Compare sorting once and searching often with never sorting, for this shop.', 'Sorting pays off after a few searches.'],
  ]],
  [P, 'Evaluate', [
    ['Which sort would you pick for this shop, and why?', 'Merge sort: stable and predictable.'],
    ['Judge whether a balanced tree or a hash table suits this library better.', 'Hash table for exact titles; tree if titles are listed in order.'],
    ['The team wants a linked list for all orders. Do you agree? Give two reasons.', 'No: slow look-up and no index access.'],
    ['Rate two ways to keep the list sorted while new orders arrive.', 'Insert in place versus sort once at night; depends on reads.'],
    ['Is it worth storing a second index by author? Defend your answer.', 'Yes if authors are searched often; it costs memory and updates.'],
  ]],
  [P, 'Create', [
    ['Design a faster way to find a customer’s last order.', 'A hash table from customer to the latest order.'],
    ['Design a structure that finds a book by title and by shelf.', 'Two indexes that point to the same record.'],
    ['Plan a system that always shows the 10 best-selling items.', 'A min-heap of size 10 with counts in a hash table.'],
    ['Create a scheme that lets two shops merge their order lists each night.', 'Merge two sorted lists by time.'],
    ['Propose a way to undo the last 20 changes to an order.', 'A bounded stack of changes.'],
  ]],
  [P, 'Apply', [
    ['Use a queue to serve waiting customers in this case. Show the first three steps.', 'Enqueue on arrival, dequeue when served.'],
    ['Apply a hash table to count how often each product is sold.', 'Product as key, count as value.'],
    ['Show how a priority queue would serve urgent orders first.', 'Insert with priority; remove the highest first.'],
    ['Use the given data to fill a small lookup table with five orders.', 'Five key and value pairs.'],
  ]],
  [P, 'Analyse', [
    ['Find the slowest step in this plan and explain what causes it.', 'The linear scan in every request.'],
    ['Compare two structures for this case by look-up and by insert.', 'Hash table: quick for both. Sorted array: slow insert.'],
    ['What happens to this design when the data grows 100 times?', 'Scans grow 100 times; hash look-ups stay about the same.'],
  ]],
];

/** Number questions: same skill, different values, worked out here so every answer key is right. */
function variants(): [QType, string, Level, Mcq | Open][] {
  const out: [QType, string, Level, Mcq | Open][] = [];
  const triples = [[3, 7, 9], [4, 8, 2], [6, 1, 5], [12, 15, 18], [20, 10, 30], [9, 5, 4], [2, 11, 7], [14, 6, 3], [8, 16, 24], [1, 13, 21], [17, 22, 5]];
  for (const [a, b, c] of triples) out.push(['MCQ', S, 'Apply', [`A stack holds ${a}, ${b}, ${c}. What is on top after one pop?`, String(b), String(a), String(c), 'The stack is empty']]);
  for (const [a, b, c] of triples.slice(0, 8)) out.push(['MCQ', S, 'Apply', [`${a}, ${b} and ${c} join an empty queue in this order. Which leaves second?`, String(b), String(c), String(a), 'None of them']]);
  for (const [r, l, x] of [[40, 20, 60], [50, 30, 70], [25, 10, 35], [80, 45, 90], [15, 5, 28], [33, 21, 48], [60, 32, 75], [18, 9, 27]]) {
    out.push(['SAQ', T, 'Apply', [`Insert ${r}, ${l}, ${x} into an empty BST. Draw the tree.`, `${r} is the root, ${l} on the left, ${x} on the right.`]]);
    out.push(['SAQ', T, 'Apply', [`Insert ${l}, ${r}, ${x} into an empty BST. Write its pre-order walk.`, `${l}, ${r}, ${x}`]]);
    out.push(['MCQ', T, 'Understand', [`A BST has root ${r} and children ${l} and ${x}. Where does ${l + 1} go?`, `Right of ${l}`, `Left of ${l}`, `Left of ${x}`, 'It becomes the root']]);
  }
  for (const [n, e] of [[5, 4], [6, 5], [8, 7], [10, 9], [12, 11], [15, 14], [20, 19], [25, 24]]) {
    out.push(['MCQ', G, 'Apply', [`A network joins ${n} computers without loops. How many links does it have?`, String(e), String(n), String(n + 1), String(n * 2)]]);
    out.push(['MCQ', G, 'Apply', [`Every one of ${n} towns has a direct road to every other town. How many roads are there?`, String(n * e / 2), String(n * e), String(n + e), String(n * n)]]);
  }
  return out;
}

const PAST: [string, string][] = [['ESE', '2024–25'], ['Mid-term', '2024–25'], ['ESE', '2023–24'], ['Mid-term', '2023–24'], ['Quiz', '2023–24'], ['ESE', '2022–23'], ['Mid-term', '2022–23']];
function make(type: QType, topic: string, level: Level, x: Mcq | Open, i: number, k: number): BankItem {
  // k is the place inside its own pool; the pattern keeps a spread of used, unused, seen and draft items in every pool.
  const uses = [1, 2, 0, 3, 1, 0, 0, 0, 0, 0, 1, 0][k % 12];
  const first = k < 2 ? k * 2 : (i * 3) % PAST.length;
  const used = Array.from({ length: uses }, (_, j) => { const [paper, year] = PAST[(first + j) % PAST.length]; return { paper, year, q: `Q${(i * 5 + j * 3) % 10 + 1}` }; });
  const mcq = type === 'MCQ', shift = mcq ? i % 4 : 0, opts = mcq ? (x as Mcq).slice(1) : [];
  const options = mcq ? opts.map((_, j) => opts[(j + 4 - shift) % 4]) : type === 'TF' ? ['True', 'False'] : [];
  return {
    id: `b${i}`, type, topic, level, clos: [courseOf('cs101').topicClo[topic]], text: x[0], options,
    correct: mcq ? shift : type === 'TF' ? (x[1] === 'True' ? 0 : 1) : -1, answer: x[1],
    difficulty: (['Medium', 'Easy', 'Easy', 'Medium', 'Medium', 'Medium', 'Medium', 'Easy', 'Hard', 'Medium'] as const)[k % 10],
    used, year: used[0]?.year ?? (k % 3 ? '2025–26' : '2024–25'),
    state: k % 13 === 12 ? 'Draft' : 'Approved', quality: k % 11 === 10 ? 'extreme' : 'good', seen: k % 17 === 16, thisYear: k % 19 === 18,
    author: ['Dr. Priya', 'Dr. Ravi', 'Dr. Anu'][i % 3],
  };
}
export const BANK: BankItem[] = (() => {
  const all: [QType, string, Level, Mcq | Open][] = [];
  const add = (t: QType, src: [string, Level, (Mcq | Open)[]][]) => src.forEach(([topic, level, xs]) => xs.forEach(x => all.push([t, topic, level, x])));
  add('MCQ', MCQ); add('TF', TF); add('SAQ', SAQ); add('CSAQ', SUB); all.push(...variants());
  const pool = new Map<string, number>();
  return all.map(([type, topic, level, x], i) => { const p = type + topic + level, k = pool.get(p) ?? 0; pool.set(p, k + 1); return make(type, topic, level, x, i, k); });
})();
export const bankItem = (id?: string) => BANK.find(b => b.id === id);

export interface BankFilter { which: 'all' | 'used' | 'new'; paper: string; years: string; quality: 'good' | 'any'; author: string; leaveSeen: boolean; leaveYear: boolean; search: string }
export const DEFAULT_FILTER: BankFilter = { which: 'all', paper: '', years: 'Last 3 years', quality: 'good', author: '', leaveSeen: true, leaveYear: true, search: '' };
export const YEAR_SPAN: Record<string, string[]> = { 'Last 3 years': ['2024–25', '2023–24', '2022–23'], 'Last year only': ['2024–25'], 'Not last year': ['2023–24', '2022–23'], 'Any year': [] };
export const paperName = (u: { paper: string; year: string }) => `${u.paper} ${u.year}`;
export const PAPERS = [...new Set(BANK.flatMap(b => b.used.map(paperName)))].sort().reverse();
export const usedText = (b: BankItem) => !b.used.length ? 'Never used' : `Used ${b.used.length} time${b.used.length > 1 ? 's' : ''}`;

export interface RowNeed { type: QType; topic: string; levels: Level[]; clos: string[] }
/** Items that fit a blueprint row: same type, topic, CLO and level. Items on more of the row’s CLOs come first. */
export function matches(need: RowNeed | null, f: BankFilter, exclude: Set<string> = new Set()): BankItem[] {
  const span = YEAR_SPAN[f.years] ?? [], find = f.search.trim().toLowerCase();
  return BANK.filter(b => b.state === 'Approved' && !exclude.has(b.id)
    && (!need || (b.type === need.type && b.topic === need.topic && need.levels.includes(b.level) && b.clos.some(c => need.clos.includes(c))))
    && (f.which === 'all' || (f.which === 'used') === b.used.length > 0)
    && (!f.paper || b.used.some(u => paperName(u) === f.paper))
    && (!span.length || !b.used.length || b.used.some(u => span.includes(u.year)))
    && (f.quality === 'any' || b.quality === 'good') && (!f.author || b.author === f.author)
    && !(f.leaveSeen && b.seen) && !(f.leaveYear && b.thisYear)
    && (!find || b.text.toLowerCase().includes(find)));
}
