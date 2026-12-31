// The list of sports. Each file exports a maker that takes the shared frame (js/fun.js) and returns one game.
import { createCricket } from './cricket.js';
import { createCarrom } from './carrom.js';
import { createBadminton } from './badminton.js';
import { createTableTennis } from './tabletennis.js';
import { createPenalty } from './penalty.js';
import { createKabaddi } from './kabaddi.js';
import { createShuttle } from './shuttle.js';

export const SPORTS = [createCricket, createShuttle, createBadminton, createPenalty, createKabaddi, createTableTennis, createCarrom];
