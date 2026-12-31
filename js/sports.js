// The list of sports. Each file exports a maker that takes the shared frame (js/fun.js) and returns one game.
import { createCricket } from './cricket.js';
import { createCarrom } from './carrom.js';

export const SPORTS = [createCricket, createCarrom];
