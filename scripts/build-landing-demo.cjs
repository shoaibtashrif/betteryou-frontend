/* eslint-disable @typescript-eslint/no-require-imports -- standalone Node build script */
// Regenerate isolated decorative HTML from the checked-in Figma layers.
// Then compile utilities with Tailwind CLI 4.1.18 (see design/landing-demo/README.md).
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const React = require('react');
const {renderToStaticMarkup} = require('react-dom/server');
const base = path.resolve(__dirname, '../design/landing-demo');
const out = path.resolve(__dirname, '../public/demos/landing');
function render(name) {
  const source = fs.readFileSync(path.join(base, name+'.jsx'), 'utf8');
  const code = ts.transpileModule(source, {compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React}}).outputText;
  const output = {exports:{}};
  new Function('exports','React',code)(output.exports,React);
  return renderToStaticMarkup(React.createElement(output.exports.default));
}
const motion = JSON.parse(fs.readFileSync(path.join(base,'motion.json')));
const properties = new Set();
const animations = motion.nodes.slice(8).filter(n=>n.nodeId!=='776:30985').map(n=>{
  let css=n.codeSnippets.css.replace(/@property[^}]+}/g,m=>{properties.add(m);return '';});
  const split=css.indexOf('@keyframes');
  return `[data-node-id="${n.nodeId}"] {${css.slice(0,split)}}\n${css.slice(split)}`;
});
fs.writeFileSync(path.join(out,'motion.css'), [...properties,...animations].join('\n'));
const chat=`<div class="screen chat" data-node-id="776:30777"><div class="status">9:41 <span>▮▮▮  ▰</span></div><div class="topbar">${render('Topbar')}</div><div class="chat-header">${render('ChatHeader')}</div><div class="messages">${render('Messages')}</div><div class="composer">${render('Composer')}</div><div class="bottom-nav">${render('BottomNav')}</div></div>`;
const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>BetterYou animated product preview</title><link rel="stylesheet" href="utilities.css"><link rel="stylesheet" href="layout.css"><link rel="stylesheet" href="motion.css"></head><body><div class="phone"><div class="bezel">${chat}${['Incoming','ActiveCall','Calendar'].map(n=>'<div class="screen">'+render(n)+'</div>').join('')}<div class="island"></div></div></div><script src="player.js"></script></body></html>`;
fs.writeFileSync(path.join(out,'index.html'),html);
