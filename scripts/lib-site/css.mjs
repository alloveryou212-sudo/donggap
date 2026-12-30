// The page's own CSS: the drawn slices, and the HTML parts under them (lists, navigation, footer, text).
// One length rules both: --cap, the widest the 390-unit column may be. A slice is an SVG that wide; an HTML part is a box that wide (.doc)
// whose type is set in em on a base of 15/390 of the box (cqw), so its words and edges keep step with the drawing at every window size.
// Below 364 px the base stops at 14 px: drawn letters may shrink with a small phone, a list has to stay readable.
// On a wide screen the column follows the window's height (54vh): a slice is 844 units tall and its last thing to press sits near 700, so the whole of a first slice is in view at any height from 780 px up.
export function siteCss({ PAL, BONE, INK }) {
  const NE = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 10'%3E%3Cpath d='M1.3 8.7L8.7 1.3M3.4 1.3H8.7V6.6' fill='none' stroke='%23000' stroke-width='1.6'/%3E%3C/svg%3E")`;
  // a year's colour in the year index: the columns run 0..9, and the last digit of a year gives its stem (0,1 庚辛 · 2,3 壬癸 · 4,5 甲乙 · 6,7 丙丁 · 8,9 戊己)
  const stem = [PAL[3].bg, PAL[4].bg, PAL[0].bg, PAL[1].bg, PAL[2].bg].map((c, i) => `.yx>:nth-child(10n+${2 * i + 1}),.yx>:nth-child(10n+${2 * i + 2}){--c:${c}}`).join('');
  const P = {
    base: `html{-webkit-text-size-adjust:100%;text-size-adjust:100%}body{margin:0}[hidden]{display:none!important}
:root{--cap:560px;--ln:1.1px;--ne:${NE}}
@media (min-width:900px){:root{--cap:clamp(420px,54vh,760px)}}
.screen{position:relative;overflow:hidden}.screen svg{display:block;width:100%;max-width:var(--cap);margin:0 auto;overflow:visible;pointer-events:none}.screen svg a{pointer-events:auto}
svg text{font-kerning:none;font-variant-ligatures:none}svg a{cursor:pointer;-webkit-tap-highlight-color:transparent}svg a:focus-visible{outline:none}svg a[data-nofo]:focus-visible{outline:2px solid currentColor;outline-offset:2px}svg .fo{opacity:0;pointer-events:none;transition:opacity .12s}svg a:focus-visible .fo{opacity:1}
.vh{position:absolute!important;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap;border:0}
main,.foot{overflow:hidden}@supports (overflow:clip){main,.foot{overflow:visible;overflow-x:clip}}
.band{background:var(--b);color:var(--f)}
.doc{width:100%;max-width:var(--cap);margin:0 auto;container-type:inline-size}
.w{padding:1.6em 5.128% 2.9em;font:600 15px/1.65 "DG Gothic",system-ui,-apple-system,sans-serif;font-size:clamp(14px,3.846cqw,30px);font-kerning:none;word-break:keep-all;overflow-wrap:anywhere;line-break:strict}
.w a{color:inherit;text-underline-offset:.2em;text-decoration-thickness:var(--ln);position:relative}
.w a:focus-visible{outline:2px solid currentColor;outline-offset:3px;border-radius:2px}
.w a::before{content:"";position:absolute;left:0;right:0;top:-13px;bottom:-13px}
@supports ((mask-image:none) or (-webkit-mask-image:none)){.w a.x::after{content:"";display:inline-block;width:.58em;height:.58em;margin-left:.32em;background:currentColor;-webkit-mask:var(--ne) center/contain no-repeat;mask:var(--ne) center/contain no-repeat}}
.hj{font-family:"DG Serif",serif;font-weight:900;line-height:0}.n{font-family:"DG Digits","Arial Narrow","Roboto Condensed",sans-serif;font-weight:900;font-size:1.22em;letter-spacing:.01em;line-height:0}
.w h1{font-weight:900;font-size:1.6em;line-height:1.2;letter-spacing:-.045em;margin:0 0 .5em;text-wrap:balance}
.w h2{font-weight:900;font-size:1.267em;line-height:1.3;letter-spacing:-.03em;margin:1.9em 0 .45em;text-wrap:balance}.w h2:first-child,.w h1+h2{margin-top:0}
.w p{margin:0 0 .8em}.w .lead{font-size:1.033em}.w .small{font-size:max(.833em,12px)}
.bar{display:flex;justify-content:space-between;align-items:baseline;gap:.8em;font-size:max(.8em,12px)}.bar a{text-decoration:none}.bar b{font-weight:900;font-size:1.17em}.bar .mk{display:inline-block;width:1.1em;height:1.1em;vertical-align:-.17em;margin-right:.4em}
.cap,.kc>li>a,.kc>li>span{display:inline-block;box-sizing:border-box;min-height:2.3em;padding:.36em 1em .4em;border:var(--ln) solid;border-radius:99em;font-weight:900;font-size:.867em;line-height:1.5;text-decoration:none;white-space:nowrap}
.cap::before,.kc>li>a::before{top:-9px;bottom:-9px}
button.cap{position:relative}button.cap::before{content:"";position:absolute;left:0;right:0}.kc [aria-current],.cap.on{background:var(--f);color:var(--b);border-color:var(--f)}
details.fold{margin:1.1em 0 0}details.fold>summary{cursor:pointer;width:fit-content;font-weight:900;font-size:.9em;padding:1.1em 0}details.fold>summary:focus-visible{outline:2px solid currentColor;outline-offset:3px;border-radius:2px}
.foot{border-top:var(--ln) solid}.foot .w{padding-top:1.25em;padding-bottom:2.4em}.foot .bar{margin-bottom:1.15em}
.rn{display:flex;flex-wrap:wrap;gap:.5em;margin:0 0 .95em}
.sn{display:flex;flex-wrap:wrap;gap:0 1.15em;margin:0 0 .9em;font-weight:700;font-size:.9em;line-height:2.3}.sn a{text-decoration:none}.sn a::before{top:0;bottom:0}.sn [aria-current]{font-weight:900;text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:.32em}
.foot details.fold{margin:0 0 .9em}.foot p{margin:0 0 .35em;font-size:max(.833em,12px)}
@media (hover:hover){svg a:hover .fo{opacity:1}.w a:hover{text-decoration:underline}.kn a:hover b,.rows .nm:hover{text-decoration:underline;text-decoration-thickness:.07em;text-underline-offset:.12em}.cap:hover,.kc>li>a:hover{background:var(--f);color:var(--b);border-color:var(--f);text-decoration:none}.yh a:hover{text-decoration:underline}}
@view-transition{navigation:auto}
::view-transition{pointer-events:none}
::view-transition-old(root),::view-transition-new(root){animation-duration:.3s;animation-timing-function:cubic-bezier(.65,0,.35,1)}
html[data-dir=down]::view-transition-old(root){animation-name:dg-out-up}html[data-dir=down]::view-transition-new(root){animation-name:dg-in-up}
html[data-dir=up]::view-transition-old(root){animation-name:dg-out-down}html[data-dir=up]::view-transition-new(root){animation-name:dg-in-down}
@keyframes dg-out-up{to{transform:translateY(-100vh)}}@keyframes dg-in-up{from{transform:translateY(100vh)}}@keyframes dg-out-down{to{transform:translateY(100vh)}}@keyframes dg-in-down{from{transform:translateY(-100vh)}}
@media (prefers-reduced-motion:reduce){::view-transition-old(root),::view-transition-new(root){animation:none}#yi.on rect.cur,#yi.bad .n9{animation:none}svg .fo{transition:none}}`,
    home: `.yi-input{position:absolute;opacity:0;border:0;border-radius:0;padding:0;margin:0;font-size:16px;line-height:1;background:transparent;color:transparent;caret-color:transparent;outline:0;-webkit-appearance:none;appearance:none;-webkit-tap-highlight-color:transparent}
#yi.on rect{stroke-width:1.7}#yi.on rect.cur{stroke-width:2.6;animation:dg-blink 1.1s steps(2,jump-none) infinite}@keyframes dg-blink{50%{opacity:.25}}#go{transition:opacity .15s}#go.off{opacity:.4;pointer-events:none}
#yi .n9{transition:opacity .12s}#yi.ghost .n9{opacity:.3}#yi.bad .n9{animation:dg-shake .38s cubic-bezier(.36,.07,.19,.97)}@keyframes dg-shake{20%,60%{transform:translate(-4px,0)}40%,80%{transform:translate(4px,0)}}
#yq.out{visibility:hidden}#yn{letter-spacing:-.25px}`,
    rows: `.rows,.kn{position:relative;list-style:none;margin:1.1em 0 0;padding:0}.rows li,.kn li{position:relative}
.rows::before,.kn::before,.rows li::after,.kn li::after{content:"";position:absolute;left:-100vmax;right:-100vmax;height:0;border-top:var(--ln) solid;pointer-events:none}.rows::before,.kn::before{top:0}.rows li::after,.kn li::after{bottom:0}
.rows li{padding:.7em 0 .62em}.rows a{text-decoration:none}
.rows .k{display:block;width:fit-content;font-weight:900;font-size:max(.767em,12px);line-height:1.5}
.rows .nm{display:block;width:fit-content;max-width:100%;font-weight:900;font-size:1.667em;letter-spacing:-.04em;line-height:1.22;margin:.06em 0 .12em;text-wrap:balance}.rows .nm i{font-style:normal;display:inline-block}
.rows .mt{display:block;font-size:max(.8em,12px);line-height:2.1}.rows .mt>*{display:block;width:fit-content}
.rows .k::before{top:-9px;bottom:0}.rows .nm::before{top:-2px;bottom:-2px}.rows .mt a::before{top:1px;bottom:1px}.rows .mt span a::before{top:-4px;bottom:-7px}.rows .mt .gr a::before{top:-1px;bottom:-1px}.rows .mt .gr a+a{margin-left:.15em}`,
    kinds: `.yg{margin:0}.yg .rows{margin-top:0}.yg .rows::before{display:none}.yg+.yg{margin-top:1.2em}
.yh{position:relative;position:sticky;top:0;z-index:1;display:flex;justify-content:space-between;align-items:baseline;gap:.8em;margin:0;padding:.42em 0 .4em;font-size:.867em;font-weight:900;line-height:1.5;color:var(--yf);background:var(--yb);border-bottom:var(--ln) solid var(--f)}
.yh::before,.yh::after{content:"";position:absolute;top:0;bottom:calc(0px - var(--ln));width:100vmax;background:var(--yb);border-bottom:var(--ln) solid var(--f)}.yh::before{right:100%}.yh::after{left:100%}
.yh a{text-decoration:none}.yh .n{font-size:1.55em}.yh .hj{font-size:1.2em;margin:0 .12em 0 .3em}.yh .c{font-size:.92em}
.kn a{display:flex;justify-content:space-between;align-items:baseline;gap:1em;padding:.55em 0 .6em;text-decoration:none}.kn b{flex:none;white-space:nowrap;font-weight:900;font-size:1.467em;letter-spacing:-.04em}.kn>li>a>span{font-size:.867em;text-align:right}.kn a::before{top:0;bottom:0}
.kc{display:flex;flex-wrap:wrap;gap:.5em .42em;list-style:none;margin:.9em 0 0;padding:0}
.cats{list-style:none;margin:.5em 0 0;padding:0;display:flex;flex-wrap:wrap;gap:0 1.3em;font-size:.867em;line-height:2.3}.cats a{text-decoration:none}.cats a::before{top:-6px;bottom:-6px}`,
    yx: `.yx{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:.7em .16em;margin:.7em 0 .3em}
.yx a,.yx span{display:block;text-align:center;text-decoration:none;white-space:nowrap;font-family:"DG Digits","Arial Narrow","Roboto Condensed",sans-serif;font-weight:900;font-size:min(1.2em,4.6cqw);line-height:1.25;letter-spacing:.01em}
.yx a::after,.yx span::after{content:"";display:block;height:.24em;margin:.12em .08em 0;background:var(--c);outline:1px solid currentColor;outline-offset:-1px}
.yx a::before{top:-4px;bottom:-4px}.yx .z{opacity:.5}.yx [aria-current]{text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:.12em}${stem}
.yx+p{font-size:max(.833em,12px)}`,
    find: `.find h1{font-size:2.27em;margin:.75em 0 .25em}#fq{margin:1.1em 0 .2em}#fq label{display:block;font-weight:900;font-size:max(.8em,12px);margin-bottom:.2em}
#fi{box-sizing:border-box;display:block;width:100%;margin:0;padding:.12em 0 .18em;border:0;border-bottom:.12em solid currentColor;border-radius:0;background:transparent;color:inherit;font:800 1.6em/1.3 system-ui,-apple-system,"Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif;letter-spacing:-.03em;outline:0;-webkit-appearance:none;appearance:none}
#fi:focus-visible{border-bottom-width:.2em;margin-bottom:-.08em}#fi::placeholder{color:inherit;opacity:.38}#fi::-webkit-search-cancel-button{-webkit-appearance:none}
#fs{display:block;min-height:1.65em;margin:.5em 0 0;font-size:max(.833em,12px)}#fr:empty{display:none}
.pfl{list-style:none;margin:.8em 0 0;padding:0;border-top:var(--ln) solid}.pfl li{padding:.6em 0 .55em;border-bottom:var(--ln) solid}.pfl p{margin:0;font-size:max(.867em,12px);line-height:1.7}.pfl b{font-weight:900}.pfs{display:block;width:100%;height:clamp(16px,4.6cqw,26px);margin:.35em 0 0;overflow:visible}
.yrs{list-style:none;margin:.7em 0 0;padding:0;border-top:var(--ln) solid}.yrs li{padding:.5em 0 .46em;border-bottom:var(--ln) solid;line-height:1.75}.yrs .yr{display:inline-block;min-width:5.6em;text-decoration:none}.yrs .yr b{font-weight:900}.yrs .kd{font-size:max(.8em,12px);opacity:.78;text-decoration:none}`,
    // what to do with a ring's names (a year's page) and what only this tree shows (the first page): rows like a list of names, with a button or a field in them
    acts: `.w h3{font-weight:900;font-size:.867em;line-height:1.5;margin:1.7em 0 0}.w h3+.rows{margin-top:.5em}
button.cap{-webkit-appearance:none;appearance:none;margin:0;background:none;color:inherit;font-family:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}button.cap:focus-visible{outline:2px solid currentColor;outline-offset:3px}button.cap:active{background:var(--f);color:var(--b);border-color:var(--f)}
.acts .nm.x::after{width:.42em;height:.42em;margin-left:.2em}
#pick .cap,#npick .cap{display:block;margin:.55em 0 .25em}
.cardf{display:grid;grid-template-columns:min(46%,12em) minmax(0,1fr);gap:0 1.15em;align-items:end;margin:.95em 0 .55em}
.cardf .cv{position:relative;aspect-ratio:9/16;background:var(--cb);color:var(--cf);border-radius:.55em;overflow:hidden;outline:var(--ln) solid var(--f);box-shadow:.32em .32em 0 var(--f);cursor:pointer}
.cardf .cv canvas,.cardf .cv img{display:block;width:100%;height:100%}.cardf .cv canvas{animation:dg-card .28s cubic-bezier(.2,.7,.2,1)}@keyframes dg-card{from{opacity:0;transform:scale(.97)}}
.cardf .ca{min-width:0;padding-bottom:.1em}.cardf .t{margin:0;font-size:max(.8em,12px);line-height:1.55}.cardf .cb{margin:.2em 0 0}.cardf .cap,#pick .cardf .cap,#npick .cardf .cap{display:block;width:fit-content;max-width:100%;margin:.5em 0 0;white-space:normal}
.st{margin:.6em 0 0;font-size:max(.8em,12px);line-height:1.55}.st .again{display:block;width:fit-content;margin:.45em 0 0;font-size:1.084em}
#mates .cardf{margin-bottom:1.7em}#pick.go .nm,#pick.go .mt,#npick.go .nm,#npick.go .mt{animation:dg-pick .22s cubic-bezier(.2,.7,.2,1)}@keyframes dg-pick{from{opacity:0;transform:translateY(.35em)}}
#cmp form{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 .3em;margin:.02em 0 .1em}#cmp label{font-weight:900;font-size:1.667em;letter-spacing:-.04em;line-height:1.22}
#ci{box-sizing:content-box;width:1.86em;margin:0;padding:0 .03em;border:0;border-bottom:.07em solid currentColor;border-radius:0;background:transparent;color:inherit;font:900 2.03em/1.05 "DG Digits","Arial Narrow","Roboto Condensed",sans-serif;letter-spacing:.01em;outline:0;-webkit-appearance:none;appearance:none}
#ci::placeholder{color:inherit;opacity:.32}#ci:focus-visible{border-bottom-width:.125em;margin-bottom:-.055em}
#co{display:block}#co .cap{display:block;width:fit-content;margin:.45em 0 .3em;font-size:1.084em;line-height:1.5}
.acts details.fold{margin:.1em 0 .2em}.acts .cats{margin-top:.1em}
.w .keep{display:flex;flex-wrap:wrap;gap:.5em;margin:1.15em 0 .75em}.rows .mt .t{line-height:1.6;padding:.2em 0 .34em}
.teens{list-style:none;margin:.2em 0 0;padding:0;font-size:max(.867em,12.5px);line-height:1.5}.teens li{padding:.34em 0}.teens b{font-weight:900}
.more{width:100%;max-width:var(--cap);margin:0 auto;border-top:var(--ln) solid;container-type:inline-size}.more details.sec{margin:0;border-bottom:var(--ln) solid}.more details.sec>summary{width:auto;padding:1.15em 5.128%;font:900 15px/1.4 "DG Gothic",system-ui,-apple-system,sans-serif;font-size:clamp(14px,3.846cqw,30px)}.more details.sec>summary:focus-visible{outline-offset:-4px}
.field{margin:1.1em 0 .9em}.field svg{display:block;width:100%;height:auto}.field figcaption{margin:.55em 0 0;font-size:max(.8em,12px);line-height:1.5;opacity:.86}
.facts{position:relative;list-style:none;margin:1.1em 0 0;padding:0}.facts li{position:relative;padding:.72em 0 .7em}.facts::before,.facts li::after{content:"";position:absolute;left:-100vmax;right:-100vmax;height:0;border-top:var(--ln) solid;pointer-events:none}.facts::before{top:0}.facts li::after{bottom:0}
.kn .fr{margin:-.52em 0 1.18em;font-size:max(.8em,12px);line-height:1.75}.kn .fr i{font-style:normal}.kn .fr a{display:inline;padding:0}.kn .fr a::before{top:-6px;bottom:-6px}.kn .fr b{font-size:1em;letter-spacing:-.01em;white-space:normal}.kn .fr a.x::after{content:none}.kn .fr .e{white-space:nowrap}.kn .fr .e::after{content:"";display:inline-block;width:.58em;height:.58em;margin-left:.32em;background:currentColor;-webkit-mask:var(--ne) center/contain no-repeat;mask:var(--ne) center/contain no-repeat}
#mine .cap{display:block;width:fit-content;margin:.55em 0 0}
@media (hover:hover){button.cap:hover{background:var(--f);color:var(--b);border-color:var(--f)}}
@media (prefers-reduced-motion:reduce){#pick.go .nm,#pick.go .mt,#npick.go .nm,#npick.go .mt,.cardf .cv canvas{animation:none}}`,
    // 우리 나이테: the night block that opens the first page. The page's own colour starts under it (body), and the browser's edge above it is night (html).
    about: `.pg{list-style:none;margin:.8em 0 0;padding:0;border-top:var(--ln) solid}.pg li{padding:.5em 0 .46em;border-bottom:var(--ln) solid;line-height:1.6}.pg a{font-weight:900}.pg .tt{display:block;font-size:.867em;opacity:.86}
.pgp{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.9em .8em;margin:1.1em 0 0}.pgp figure{margin:0}.pgp img{display:block;width:100%;height:auto;border-radius:.35em}.pgp figcaption{margin:.35em 0 0;font-size:max(.8em,12px);line-height:1.4;opacity:.86}`,
    we: `html:root{background:#0B0A09}body{background:var(--b)}
.we{background:#0B0A09;color:#F2EEE4;--b:#0B0A09;--f:#F2EEE4}
.we .w{padding-top:1.05em;padding-bottom:.55em}
.we-b{display:flex;justify-content:space-between;align-items:baseline;gap:1em;margin:0 0 1.45em;font-size:max(.8em,12px)}.we-b b{font-weight:900;font-size:1.17em}.we-b a{text-decoration:none;opacity:.82}
.we h2{font-size:2.35em;line-height:1.1;letter-spacing:-.055em;margin:0 0 .28em}
.we-slot{display:grid;min-height:3.35em;margin:0}.we-slot>*{grid-area:1/1;min-width:0;align-self:start}
.we #wes{margin:0;opacity:.86}.we[data-ask="1"] #wes{visibility:hidden}
.we-ask:empty{display:none}.we .we-ask .we-in{margin:0}.we-ask #weq{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}.we-ask .we-chips{display:none}.we-ask .st{margin:.5em 0 .2em}
.we .we-pitch{margin:0 0 .45em;min-height:3.2em;opacity:.86}.we .we-pitch .pl{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.we .we-pitch a{text-underline-offset:.16em}.we .we-pitch+.we-hint{margin-top:0}.we #wes .pl{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.we #wes a{text-underline-offset:.16em}
.we-cv{position:relative;width:100%;max-width:var(--cap);margin:0 auto;aspect-ratio:390/500;overflow:hidden}
.we-cv>*{position:absolute;left:0;top:0;width:100%;height:100%;display:block}
.we-cv canvas{visibility:hidden;cursor:pointer;touch-action:pan-y;-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none;outline:0}.we-cv canvas:focus-visible{outline:2px solid #F2EEE4;outline-offset:-6px}.we.on .we-cv canvas{visibility:visible}.we.on .we-still{display:none}
.we .we-sheet .w{padding-top:.85em;padding-bottom:2.3em}
.we .we-probe{margin:.1em 0 1.05em}.we .we-hint{margin:1.1em 0 0;opacity:.72}
#weq{display:block;font-weight:900;font-size:1.267em;letter-spacing:-.03em;line-height:1.3;margin:0 0 .5em}
.we-chips{display:flex;flex-wrap:wrap;align-items:center;gap:.36em;margin:0 0 .5em}.we-chips .cap{padding-left:.82em;padding-right:.82em;min-width:44px;text-align:center}
.we-chips .cap[aria-pressed=true]{background:var(--f);color:var(--b);border-color:var(--f)}
.we-n{box-sizing:border-box;width:5.6em;min-height:2.3em;margin:0;padding:.3em .9em;border:var(--ln) dashed;border-radius:99em;background:transparent;color:inherit;font:inherit;font-size:max(16px,.867em);outline:0;-webkit-appearance:none;appearance:none}.we-n::placeholder{color:inherit;opacity:.5}.we-n:focus-visible{border-style:solid}
.we-in{display:flex;align-items:flex-end;gap:.55em;margin:0}
.we-y{box-sizing:border-box;width:2.35em;height:1.08em;margin:0;padding:0;border:0;border-bottom:2px solid;border-radius:0;background:transparent;color:inherit;caret-color:currentColor;font:900 3.1em/1.05 "DG Digits","Arial Narrow","Roboto Condensed",sans-serif;letter-spacing:.02em;outline:0;-webkit-appearance:none;appearance:none}
.we-y::placeholder{color:inherit;opacity:.26}.we-y:focus-visible{border-bottom-width:4px}
.we-u{font-weight:900;font-size:1.2em;padding-bottom:.42em;margin-right:auto}.we-in .cap{margin-bottom:.35em}
.we-ban{margin:1em 0 0;padding:.7em .95em .75em;border:var(--ln) solid;border-radius:.9em;font-size:.867em;line-height:1.55}.we-ban .keep{margin:.6em 0 .1em}
.we-wk{margin:1em 0 0;font-size:max(.8em,12px);line-height:1.6;opacity:.86}
.we-bd{margin:1em 0 0}.we .we-bdl{margin:0 0 .15em;font-size:1em;line-height:1.55;letter-spacing:-.02em}.we-bdl b{font-weight:900}.we-bdl a{font-size:max(.867em,12px);white-space:nowrap}
.we-bde{margin:.75em 0 .2em;padding:.8em .95em .85em;border:var(--ln) solid rgba(242,238,228,.5);border-radius:.9em}.we-bdr{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(7.6em,1fr));gap:.35em 1.4em}
.we-bdr label{display:flex;align-items:flex-end;justify-content:space-between;gap:.7em;min-height:48px;cursor:text}.we-bdr span{font-weight:900;padding-bottom:.42em;white-space:nowrap}
.we-bdi{box-sizing:border-box;width:2.9em;height:44px;margin:0;padding:0;border:0;border-bottom:2px solid;border-radius:0;background:transparent;color:inherit;caret-color:currentColor;font:900 1.7em/1.1 "DG Digits","Arial Narrow","Roboto Condensed",sans-serif;font-size:max(1.7em,24px);letter-spacing:.04em;text-align:right;outline:0;-webkit-appearance:none;appearance:none}.we-bdi::placeholder{color:inherit;opacity:.26}.we-bdi:focus-visible{border-bottom-width:4px}
.we .we-bdh{margin:.75em 0 0;font-size:max(.8em,12px);line-height:1.55;opacity:.82}.we-bde .st{margin:.6em 0 0}.we-list .bd{order:4;display:block;font-size:max(.867em,12px);line-height:1.5;margin:.16em 0 0}
.we-finds{list-style:none;margin:1.1em 0 0;padding:0}.we-finds li{display:flex;align-items:baseline;gap:.3em;padding:.3em 0;line-height:1.5}.we-finds li>span{margin-left:.3em}
.sw{display:inline-block;flex:none;width:.72em;height:.72em;border-radius:50%}.sw.rim{box-shadow:0 0 0 1px #F2EEE4}
.we-list{list-style:none;margin:1em 0 0;padding:0;border-top:var(--ln) solid rgba(242,238,228,.36)}
.we-list li{padding:.7em 0 .66em;border-bottom:var(--ln) solid rgba(242,238,228,.36)}
.we-list .k{display:flex;align-items:center;gap:.45em;font-weight:900;font-size:max(.8em,12px);line-height:1.5}
.we-list li{display:grid;grid-template-columns:minmax(0,1fr)}.we-list .ln{display:contents}.we-list .k{order:1}.we-list .nm{order:2;margin:.05em 0 .1em}.we-list .tie{order:3;display:block;font-weight:600;line-height:1.5;margin:0 0 .22em}.we-list .age{order:3;display:block;font-size:max(.867em,12px);line-height:1.5;margin:0 0 .16em}.we-list .mt{order:4}
.we-list .nm{font-weight:900;font-size:1.4em;letter-spacing:-.04em;line-height:1.3}
.we-list .ac{order:5;display:flex;flex-wrap:wrap;gap:.4em;margin:.5em 0 .05em}
.we-list .mt{display:block;font-size:max(.8em,12px);line-height:1.8;opacity:.92}
.we-quiz{margin:1.5em 0 0;padding:.95em 0 0;border-top:var(--ln) solid rgba(242,238,228,.36)}
.we-qh{display:flex;justify-content:space-between;align-items:baseline;gap:1em;margin:0 0 .45em;font-size:max(.8em,12px)}.we-qh b{font-weight:900}
.we-qn{margin:0 0 .6em}.we-qn .nm{display:block;font-weight:900;font-size:1.6em;letter-spacing:-.04em;line-height:1.25;text-wrap:balance}.we-qn>span{font-size:.867em}
#wqo{margin:0 0 .6em}#wqo .cap:disabled{cursor:default;opacity:1}#wqo .cap:disabled:not(.on){background:none;color:inherit;border-color:currentColor;opacity:.5}#wqo .cap.off{text-decoration:line-through;text-decoration-thickness:.09em}
.we-odd .nm a{text-decoration:none}.we-odd .we-qh a{text-decoration:none}.we-odd .keep{margin:.75em 0 .2em}
.we-quiz .st{margin:.1em 0 .1em;font-size:.933em;line-height:1.6}.we-quiz .keep{margin:.7em 0 .7em}.we-quiz .small{margin:0;opacity:.8}
#wex h3{font-weight:900;font-size:1em;margin:1.7em 0 0}.we.on #wex{display:none}
.we h2.in,.we #wes.in{animation:wein .52s cubic-bezier(.2,.7,.2,1)}@keyframes wein{from{opacity:0;transform:translateY(.2em)}}@media (prefers-reduced-motion:reduce){.we h2.in,.we #wes.in{animation:none}}
.we .we-or{margin:.85em 0 0}.we #wgm{margin:.7em 0 0;font-size:.933em;line-height:1.6}
.we-next{position:absolute;left:5.128%;bottom:max(4%,14px);z-index:2;display:none;align-items:center;box-sizing:border-box;min-height:46px;padding:.5em 1.25em .55em;border-radius:99em;background:#F2EEE4;color:#0B0A09;font:900 14px/1.4 "DG Gothic",system-ui,-apple-system,sans-serif;font-size:clamp(14px,3.846vw,17px);letter-spacing:-.02em;text-decoration:none;white-space:nowrap;box-shadow:0 6px 22px rgba(0,0,0,.55)}.we-next::after{content:"";width:.5em;height:.5em;margin:-.22em 0 0 .6em;border:solid currentColor;border-width:0 .16em .16em 0;transform:rotate(45deg)}
.we-cv>.we-next{top:auto;width:auto;height:auto}@media (max-width:700px){.we-next:not([hidden]){display:inline-flex}}.we[data-read]:not([data-read=""]) .we-next{display:none}
.we-mine{margin:1.05em 0 0;padding:1em 0 0;border-top:var(--ln) solid rgba(242,238,228,.36)}
.we-mh{margin:0 0 .7em;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:.2em .9em}.we-mh>b{font-weight:900;font-size:1.133em;letter-spacing:-.03em;line-height:1.3}.we-mh>span{font-size:max(.767em,12px);opacity:.78;white-space:nowrap}
.we .we-mr{margin:0;display:flex;justify-content:space-between;align-items:baseline;gap:.6em;font-size:max(.8em,12px);line-height:1.5}.we-mr{flex-wrap:wrap}.we-mr>b{font-weight:900}.we-mr>span{opacity:.72;white-space:nowrap}.we-mr>span.on{opacity:1;font-weight:900;margin-left:auto}
.we-mc{position:relative;margin:.3em 0 .3em;padding-top:1.5em}.we-mc svg{display:block;width:100%;height:clamp(84px,25cqw,150px);overflow:visible}
.we-mc>span{position:absolute;top:1.6em;font-size:12px;line-height:1;opacity:.55}.we-mc>.a0{left:0}.we-mc>.a1{right:0}.we-mc>i{position:absolute;top:0;left:50%;transform:translateX(-50%);font-style:normal;font-weight:900;font-size:max(.767em,12px);line-height:1.5em;white-space:nowrap;font-variant-numeric:tabular-nums}.we-mc>i.r{transform:translateX(-96%)}.we-mc>i.l{transform:translateX(-4%)}
.we .we-ml{margin:.6em 0 0;font-size:1em;line-height:1.55;font-weight:900;letter-spacing:-.02em}.we .we-ms{margin:.35em 0 0;opacity:.78}
.we-pf{margin:.95em 0 .1em;padding:.75em 0 0;border-top:var(--ln) solid rgba(242,238,228,.2)}.we-pf>b{display:block;font-weight:900;font-size:max(.8em,12px);line-height:1.5;opacity:.78}
.we .we-pl{margin:.3em 0 0;font-size:1em;line-height:1.55;letter-spacing:-.02em}.we .we-pl+.we-ps{margin-top:.4em}.we-ps{display:block;width:100%;height:clamp(24px,7.2cqw,40px);overflow:visible}.we-ps+.we-pl{margin-top:.9em}
.we .we-pn{margin:.3em 0 0;font-size:max(.8em,12px);line-height:1.5;opacity:.82}.we-pn+.we-pl{margin-top:.9em}.we .we-pa{margin:.8em 0 0;font-size:max(.8em,12px);line-height:1.5}
@media (prefers-reduced-motion:no-preference){.we-mine.in .we-ps{animation:wmin .9s .12s cubic-bezier(.2,.7,.2,1) both}}
@media (prefers-reduced-motion:no-preference){.we-mine.in .we-mc svg{animation:wmin .9s cubic-bezier(.2,.7,.2,1) both}}@keyframes wmin{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}
.we-send{margin:1.3em 0 0;padding:1.05em 0 0;border-top:var(--ln) solid rgba(242,238,228,.36)}
.we-sh{margin:0 0 .75em}.we-sh>b{display:block;font-weight:900;font-size:1.267em;letter-spacing:-.03em;line-height:1.3}.we-sh>span{display:block;margin:.28em 0 0;font-size:max(.8em,12px);line-height:1.55;opacity:.82}
.we-card{margin:0;border:var(--ln) solid rgba(242,238,228,.42);border-radius:1.05em;overflow:hidden;background:#141210}
.we-card canvas{display:block;width:100%;height:auto;aspect-ratio:1200/630}
.we .we-card p{margin:0;padding:0 1.05rem}
.we .we-card .we-ct{padding-top:.8em;font-size:1.067em;line-height:1.35;letter-spacing:-.02em}.we-ct b{font-weight:900}
.we .we-card .we-cd{padding-top:.24em;font-size:max(.8em,12px);line-height:1.5;opacity:.84}
.we .we-card .we-cu{padding-top:.36em;padding-bottom:.95em;font-size:12px;line-height:1.4;opacity:.56;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.we .we-send .we-or{margin:.85em 0 0}
.cap.go{background:var(--f);color:var(--b);border-color:var(--f)}button.cap.go:active{background:none;color:inherit;border-color:currentColor}
.we-send .cap.go{flex:1 1 100%;min-height:max(3.2em,50px);padding:.66em 1.2em .7em;font-size:1em;text-align:center;white-space:normal}
.we-how{margin:1.6em 0 0;padding:1em 0 0;border-top:var(--ln) solid rgba(242,238,228,.36)}.we-how h3{font-weight:900;font-size:1em;margin:0 0 .45em}.we-how p{margin:0 0 .6em;line-height:1.65}.we-how .small{opacity:.8}
.w .we-priv{margin:1.6em 0 0;opacity:.72}.we .st{font-weight:900}
.we{overflow:hidden}@supports (overflow:clip){.we{overflow:visible;overflow-x:clip}}
@media (min-width:561px){.we-cv{overflow:visible}.we-cv>.we-still{overflow:visible}.we-cv>canvas{left:-14.103%;width:128.205%}}
@media (min-width:1000px){.we{display:grid;grid-template-columns:var(--cap) minmax(0,calc(var(--cap)*1.5));grid-template-rows:auto 1fr;justify-content:center;column-gap:3vw;align-items:start}
.we>.we-top{grid-column:1;grid-row:1;margin:0}.we>.we-sheet{grid-column:1;grid-row:2;margin:0}.we .we-top .w{padding-top:2.6em}
.we>.we-cv{grid-column:2;grid-row:1/3;position:sticky;top:3vh;margin:3vh 0;max-width:none;aspect-ratio:1/1}.we-cv>canvas{left:0;width:100%}}`,
  };
  // a page carries the base and the parts it uses; the order below is the order the rules were written in
  return (parts = Object.keys(P)) => ['base', 'rows', 'kinds', 'yx', 'find', 'acts', 'home', 'about', 'we'].filter((k) => k === 'base' || parts.includes(k)).map((k) => P[k]).join('\n');
}
// which face an HTML element's own words are set in: 900 (pk), 700 (pb) or 600 (ps). Follows the rules above; build.mjs uses it to cut each font to the letters it needs.
export function faceOf(tag, attrs, parent) {
  const c = ` ${/\bclass="([^"]*)"/.exec(attrs)?.[1] || ''} `;
  if (/^(h1|h2|h3|b|summary|label)$/.test(tag) || / (k|nm|cap|yh|kc) /.test(c) || /\baria-current=/.test(attrs)) return 'pk';
  if (/ sn /.test(c)) return 'pb';
  return parent || 'ps';
}
