// The list of sports. Each file exports a maker that takes the shared frame (js/fun.js) and returns one game.
import { createCricket } from './cricket.js';
import { createCarrom } from './carrom.js';
import { createBadminton } from './badminton.js';
import { createTableTennis } from './tabletennis.js';

export const SPORTS = [createCricket, createBadminton, createTableTennis, createCarrom];
