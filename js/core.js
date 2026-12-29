'use strict';
// Small helpers used everywhere.

const $=i=>document.getElementById(i), C=(v,a,b)=>Math.max(a,Math.min(b,v)), med=a=>[...a].sort((x,y)=>x-y)[a.length>>1];
const PH=matchMedia('(max-width:700px),(max-height:520px)'), calm=matchMedia('(prefers-reduced-motion:reduce)');
// F('English','Français') gives the text in the chosen language. In index.html, the French goes in data-fr (or data-fra for aria-label).
const F=(e,f)=>S.lang==='fr'?f:e;
