import { measureCtx } from '../lib/env.mjs';
const c = measureCtx(); c.font = '900 62px "Sofia Sans Extra Condensed"';
console.log([...'0123456789'].map((d) => d + ':' + c.measureText(d).width.toFixed(2)).join(' '));
