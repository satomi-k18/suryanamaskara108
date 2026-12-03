import test from 'node:test';
import assert from 'node:assert/strict';
import { makePlan, readSession, nextCount, previousCount, roundType } from '../lib/practice.ts';

test('A only stays A for all 108 rounds', () => {
 const p = makePlan('a', '', '');
 assert.equal(p.error, '');
 for (let n=1;n<=108;n++) assert.equal(roundType(n,p.rounds),'A');
});
test('B every ten rounds is announced at round 10, not after completing it', () => {
 const p=makePlan('interval','10','');
 assert.deepEqual(p.rounds,[10,20,30,40,50,60,70,80,90,100]);
 assert.equal(roundType(9,p.rounds),'A');
 assert.equal(roundType(10,p.rounds),'B');
 assert.equal(roundType(11,p.rounds),'A');
 assert.equal(roundType(108,p.rounds),'A');
});
test('custom accepts Japanese separators/full-width numbers and removes duplicates',()=>{
 assert.deepEqual(makePlan('custom','','１０、 25\n108,25').rounds,[10,25,108]);
 for(const invalid of ['0,10','109','-1','1.5','1e2','10abc','<script>']) assert.ok(makePlan('custom','',invalid).error);
});
test('interval boundaries and invalid values',()=>{
 assert.equal(makePlan('interval','1','').rounds.length,108);
 assert.deepEqual(makePlan('interval','108','').rounds,[108]);
 for(const invalid of ['', '0','109','-10','2.5','Infinity']) assert.ok(makePlan('interval',invalid,'').error);
});
test('count can undo completion and never leaves 0..108',()=>{
 let count=0;
 for(let i=0;i<120;i++) count=nextCount(count);
 assert.equal(count,108);assert.equal(previousCount(count),107);assert.equal(previousCount(0),0);
});
test('saved state rejects corrupt or out-of-range values',()=>{
 assert.equal(readSession('invalid'),null);
 for(const patch of [{count:109},{count:-1},{count:1.5},{bRounds:[0]},{bRounds:['10']},{started:'true'}]){
  assert.equal(readSession(JSON.stringify({version:1,count:9,bRounds:[10],started:true,...patch})),null);
 }
 assert.deepEqual(readSession(JSON.stringify({version:1,count:9,bRounds:[20,10,10],started:true})),{total:108,count:9,bRounds:[10,20],started:true});
});

test('deselecting all custom rounds gives A only',()=>{assert.deepEqual(makePlan('custom','',''),{rounds:[],error:''});});

test('36-round course: limits, plan and saved state',()=>{
 assert.deepEqual(makePlan('interval','10','',36).rounds,[10,20,30]);
 assert.ok(makePlan('custom','','37',36).error);
 assert.equal(nextCount(36,36),36);
 const saved={version:1,total:36,count:36,bRounds:[36],started:true};
 assert.equal(readSession(JSON.stringify(saved)).total,36);
 for(const bad of [{count:37},{bRounds:[37]},{total:50}]) assert.equal(readSession(JSON.stringify({...saved,...bad})),null);
});
