'use strict';
// Adds entry points to the guided "Python & ML Workshop" (workshops/python-ml.html) from:
//   - the home page (stylesheet only; the row itself is rendered by assets/adaptive-v4-live.js), and
//   - the AI / Machine Learning, Python, Data Science and Practical Math for ML course pages.
// It never changes lesson data, lesson IDs, course URLs, counts or any runner. Idempotent: earlier
// insertions (marked data-pmw) are removed first. Source of truth for page/module data:
// assets/python-ml-workshop/workshop-source.json (see scripts/generate-python-ml-workshop.cjs).
const fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..');
const V='20261222-pmw1';
const WORKSHOP='workshops/python-ml.html';

const CALLOUTS={
  'ai-ml':{title:'Guided 120-minute workshop: your first ML workflow, end to end',
    text:'Practice splitting, fitting, scoring and comparing models in one sitting, with live labs and a leak-free practice classifier. The lessons below stay your deep dive on each idea.',
    hash:'#/lesson/ml-pipeline'},
  'python':{title:'Python in a 120-minute machine learning workshop',
    text:'See values, lists, dictionaries, loops and functions used for a real data task, then continue into NumPy, pandas and a first model.',
    hash:'#/lesson/python-basics'},
  'data-science':{title:'Take NumPy, pandas and EDA into a first model',
    text:'A hands-on 120-minute workshop: vectorization, boolean masks, missing values, groupby and plots, ending with a seeded train/test split and a classifier.',
    hash:'#/lesson/pandas-basics'},
  'practical-math-ml':{title:'See loss, errors and sigmoid at work in a model',
    text:'A guided 120-minute workshop where residuals, MSE, the sigmoid and distance are computed on real data in your browser.',
    hash:'#/lesson/linear-regression'}
};

function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function strip(html){
  return html
    .replace(/\n?<link\b[^>]*data-pmw[^>]*>/g,'')
    .replace(/\n?<aside\b[^>]*data-pmw[^>]*>[\s\S]*?<\/aside>/g,'')
    .replace(/\n?<a\b[^>]*data-pmw[^>]*>[\s\S]*?<\/a>/g,'');
}
function cssTag(prefix){return `\n<link rel="stylesheet" href="${prefix}assets/python-ml-workshop/link.css?v=${V}" data-pmw="css">`;}

function patchCourse(id,spec){
  const file=path.join(root,'courses',id+'.html');
  let html=strip(fs.readFileSync(file,'utf8'));
  const m=html.match(/<section class="hero">[\s\S]*?<\/section>/);
  if(!m)throw new Error(id+': hero section not found');
  const box=`\n<aside class="pmw-link" data-pmw="callout" aria-labelledby="pmw-link-title"><h2 id="pmw-link-title">${esc(spec.title)}</h2><p>${esc(spec.text)}</p><div class="pmw-link-actions"><a class="pmw-link-main" href="../${WORKSHOP}">Open the workshop</a><a class="pmw-link-sub" href="../${WORKSHOP}${spec.hash}">Jump to the most relevant part</a><span class="pmw-link-meta">120 minutes, optional, progress saved on this device</span></div></aside>`;
  html=html.replace(m[0],m[0]+box);
  html=html.replace('</head>',cssTag('../').trimStart()+'\n</head>');
  fs.writeFileSync(file,html);
}

function patchHome(){
  const file=path.join(root,'index.html');
  let html=strip(fs.readFileSync(file,'utf8'));
  html=html.replace('</head>',cssTag('').trimStart()+'\n</head>');
  fs.writeFileSync(file,html);
}

let n=0;
for(const [id,spec] of Object.entries(CALLOUTS)){patchCourse(id,spec);n++;}
patchHome();n++;
console.log('Python & ML workshop entry points injected into '+n+' pages.');
