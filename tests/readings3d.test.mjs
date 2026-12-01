import test from 'node:test';
import assert from 'node:assert/strict';
import {applyReadings,kanaText,setReadingText} from '../readings3d.js';

test('くるまの設定と坂の用語は、文脈に合うひらがなになる',()=>{
 for(const [source,expected] of [
  ['高速での曲がりやすさ','こうそくでのまがりやすさ'],
  ['上り坂で加速','のぼりざかでかそく'],
  ['平らな直線で曲がる半径は約80m','たいらなちょくせんでまがるはんけいはやく80m'],
  ['峠道の高低差','とうげみちのこうていさ'],
  ['駐車場まで自動で走る','ちゅうしゃじょうまでじどうではしる']
 ])assert.equal(kanaText(source),expected);
});

test('静的な案内と更新される案内はふりがなを付けず、入力欄はそのままにする',()=>{
 const element={closest:()=>null,textContent:''};
 setReadingText(element,'坂を上る');
 assert.equal(element.textContent,'さかをのぼる');
 const staticLabel={parentElement:element,nodeValue:'右の道を下る'};
 const inputLabel={parentElement:{closest:()=>true},nodeValue:'山道の作品'};
 const texts=[staticLabel,inputLabel];
 const doc={createTreeWalker:()=>({nextNode(){this.currentNode=texts.shift();return this.currentNode;}})};
 applyReadings({ownerDocument:doc});
 assert.equal(staticLabel.nodeValue,'みぎのみちをくだる');
 assert.equal(inputLabel.nodeValue,'山道の作品');
});
