// Dev: the build's canvas picks a face by family name alone, so each weight is registered under a name of its own (see scripts/lib/env.mjs).
// This prints the width of one line in every face; if two weights of a family print the same width, they are being drawn with one file.
import { measureCtx } from '../lib/env.mjs';
import { css } from '../../src/core/kit.js';
const ctx = measureCtx();
for (const f of ['34px PreBlack', '34px PreBold', '34px PreSemiBold', '34px PreMedium', '34px SerifBlack', '34px N9', '34px N8']) { ctx.font = css(f); console.log(f.padEnd(18), css(f).padEnd(48), ctx.measureText('戊寅 순풍 1998').width.toFixed(2)); }
