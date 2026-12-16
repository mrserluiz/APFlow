import assert from 'node:assert/strict';import {painRegions} from '../patient-evolution.js';
function polygon(path){const tokens=path.match(/[MLHVZ]|-?\d+(?:\.\d+)?/g);let command,x=0,y=0,points=[];for(let i=0;i<tokens.length;){if(/[MLHVZ]/.test(tokens[i]))command=tokens[i++];if(command==='Z')break;if(command==='M'||command==='L'){x=Number(tokens[i++]);y=Number(tokens[i++]);points.push([x,y]);if(command==='M')command='L'}else if(command==='H'){x=Number(tokens[i++]);points.push([x,y])}else if(command==='V'){y=Number(tokens[i++]);points.push([x,y])}else throw Error(command)}return points}
function inside(points,x,y){let result=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const [xi,yi]=points[i],[xj,yj]=points[j];if(((yi>y)!==(yj>y))&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)result=!result}return result}
function covered(id,x,y){const region=painRegions.find(r=>r[0]===id);assert.ok(region,id);assert.ok(inside(polygon(region[2]),x,y),id+' must cover '+x+','+y)}
for(let y=402;y<484;y+=2){for(let x=91;x<=143;x+=2){covered('front-perna-d',x,y);covered('front-perna-e',300-x,y);covered('back-panturrilha-d',x,y);covered('back-panturrilha-e',300-x,y)}}
for(const [x,y] of [[91,166],[90,192],[82,206]]){covered('front-braco-d',x,y);covered('front-braco-e',300-x,y)}
for(const [x,y] of [[89,211],[80,228],[71,249],[64,263]]){covered('front-antebraco-d',x,y);covered('front-antebraco-e',300-x,y)}
covered('front-ombro-d',111,103);covered('front-ombro-e',189,103);covered('front-abdome',207,214);covered('front-pelve',207,254);
console.log('Body coverage passed: full shin/calf widths at every sampled height, medial arm/forearm edges, shoulder joins and torso side edges previously left red.');
