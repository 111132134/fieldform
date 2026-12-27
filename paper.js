'use strict';

const artwork = `<svg aria-hidden="true" viewBox="0 0 300 180" fill="none" xmlns="http://www.w3.org/2000/svg">
<defs>
 <g id="tree">
  <path d="M-25 -37Q-51 -70 -21 -110Q-23 -140 10 -140Q30 -134 28 -112Q68 -76 36 -42Q20 -27 -25 -37" fill="currentColor"/>
  <path d="M0 0L1 -126M1 -42l-21 -36m21 -4l-14 -25M1 -55l24 -37m-24 -1l13 -20M-6 -55l-1 -25m17 11l17 -8M0 -32l15 -15" stroke="#164c41" stroke-width="2.5" stroke-linecap="round"/>
 </g>
 <g id="fir" fill="currentColor">
  <path d="M0 0v-22h-21L-8 -52H-18L-5 -84H-13L0 -124L13 -84H5L18 -52H8L21 -22H2V0Z"/>
 </g>
</defs>
<circle cx="191" cy="56" r="38" fill="#f8d574"/>
<path d="M0 180Q65 76 115 99T239 87T330 64V182H0" fill="#a9d7bd"/>
<path d="M37 180Q104 101 162 111T304 73V182" fill="#69ad88"/>
<g color="#467f65">
 <use href="#fir" transform="translate(121 136) scale(.45)"/>
 <use href="#fir" transform="translate(140 134) scale(.61)"/>
 <use href="#fir" transform="translate(161 146) scale(.46)"/>
 <use href="#fir" transform="translate(235 127) scale(.61)"/>
 <use href="#fir" transform="translate(284 121) scale(.82)"/>
</g>
<path d="M-10 184Q90 108 182 142T312 119V185" fill="#357d67"/>
<path d="M44 181Q75 164 161 157Q241 147 184 138Q168 135 193 131Q143 135 192 142C228 149 66 151 16 181Z" fill="#dff1cb"/>
<use href="#tree" transform="translate(92 150) scale(.72)" color="#95c666"/>
<use href="#tree" transform="translate(211 159) scale(.92)" color="#81bb63"/>
<use href="#tree" transform="translate(260 146) scale(.57)" color="#c9db75"/>
<path d="M120 178Q174 144 234 151Q285 141 305 120V188H120" fill="#145a49"/>
<path d="M134 43q6 -3 12 3q3 -7 10 -7m-40 15q5 -3 8 1q4 -5 9 -4" stroke="#164c41" stroke-width="1.5"/>
<g stroke="#bbdb8c" stroke-width="2"><path d="M239 171l-9 -12m9 12l-2 -16m2 16l8 -15m25 4l-5 -14m6 12l8 -14m-112 33l-4 -8m5 8l2 -10"/></g>
</svg>`;

const paper = `
.sheet,.sheet * {box-sizing:border-box}
.sheet {margin:0 auto; max-width:690px; font:15px/1.5 system-ui,sans-serif; color:#173e38; background:white; box-shadow:0 6px 32px #103b3811, 0 0 0 1px #dce8e3; border-radius:14px; overflow:hidden; overflow-wrap:anywhere}
.sheet .cover {background:#d8efde; position:relative; isolation:isolate; overflow:hidden; padding:37px 40% 29px 34px; min-height:150px; display:flex; flex-direction:column; justify-content:center}
.sheet .cover svg {position:absolute; right:0; bottom:0; width:44%; z-index:-1}
.sheet h1 {font:700 29px/1.25 system-ui,sans-serif; margin:0; letter-spacing:-.6px}
.sheet p {font-size:14px; margin:10px 0 0; color:#42685b; white-space:pre-wrap}
.question {margin:0 16px; padding:20px 18px; position:relative; border-bottom:1px solid #e7efed}
.fieldName {display:flex; align-items:baseline; gap:9px; font-size:16px}
.fieldName b {font-weight:600}
.num {font:500 12px ui-monospace,Menlo,monospace; color:#65847c}
.star,.error {color:#b42e19}
.sheet .help,.sheet .condition,.sheet .error {font-size:13px; padding-top:5px; color:#5d736c}
.sheet .help {white-space:pre-wrap}
.sheet .error:empty {display:none}
.sheet .condition {font-weight:500; color:#02684c}
.sheet .error {color:#b42e19}
.controls {display:flex; flex-wrap:wrap; gap:7px; margin-top:10px}
.controls input,.controls textarea {font:inherit; background:white; color:inherit; border:1px solid #c9d7d1; border-radius:7px; padding:9px 11px; min-width:0; width:100%; min-height:42px; accent-color:#066551}
.controls textarea {resize:vertical; min-height:76px}
.controls input::placeholder,.controls textarea::placeholder {color:#84948d; -webkit-text-fill-color:#84948d}
.controls :disabled {opacity:1; -webkit-text-fill-color:inherit}
.controls .option {display:flex; align-items:center; gap:7px; max-width:100%; cursor:pointer; padding:9px 14px; border:1px solid #cedbd6; border-radius:8px; font-size:14px}
.controls .option:has(:checked) {border-color:#148164; background:#e8f7ed}
.controls .option input {flex:none; margin:0; width:16px; min-height:16px; height:16px}
.sheet .clear {font:inherit; color:#0b624d; background:transparent; border:0; cursor:pointer; padding:6px}
.invalid .controls input,.invalid .controls textarea,.invalid .option {border-color:#b42e19}
.sheetFoot {padding:24px 34px 30px}
.sheet .download {font:600 15px system-ui,sans-serif; background:#065947; color:white; padding:13px 18px; border:0; border-radius:8px; cursor:pointer}
.sheet :focus-visible {outline:3px solid #239c71; outline-offset:1px}
@media(max-width:580px){
 .sheet .cover {padding:25px 25% 28px 19px; min-height:120px}
 .sheet .cover svg {width:39%; right:-12%}
 .sheet h1 {font-size:23px}
 .sheet .cover p {font-size:13px}
 .question {margin:0 6px; padding:16px 12px}
 .controls .option {padding:9px 10px}
 .sheetFoot {padding:19px}
}
`;

function standalone(design) {
  const runtime = typeof module!=='undefined' ? require('./form.js') : Fieldform;
  const safe = JSON.stringify(runtime().verify(design)).replaceAll('<','\\u003c');
  return `<!doctype html>
<html lang="zh-CN"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; form-action 'none'; base-uri 'none'">
<title>外勤记录</title>
<style>body{background:#f0f5f2;margin:clamp(10px,4vw,50px) 10px}${paper}</style>
</head><body>
<main></main>
<noscript>请在启用 JavaScript 的浏览器里打开此表单。</noscript>
<script>
'use strict';
${runtime.toString()}
const design = ${safe};
document.title = design.title;
Fieldform().draw(document.querySelector('main'), design, ${JSON.stringify(artwork)});
</script></body></html>`;
}
if (typeof module!=='undefined') module.exports=standalone;
