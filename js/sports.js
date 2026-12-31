// The list of sports. Each file exports a maker that takes the shared frame (js/fun.js) and returns one game.
import { createPenalty } from './penalty.js';
import { createKabaddi } from './kabaddi.js';
export const SPORTS = [];
SPORTS.push(createPenalty, createKabaddi);
