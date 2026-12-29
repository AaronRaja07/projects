const test = require('node:test');
const assert = require('node:assert/strict');
const m = require('../pm-workbench/model.js');
test('RICE transparent and invalid inputs rejected', () => {
  assert.equal(m.score({reach:100,impact:2,confidence:80,effort:4}),40);
  assert.equal(m.score({reach:100,impact:2,confidence:101,effort:4}),null);
  assert.equal(m.score({reach:100,impact:2,confidence:80,effort:0}),null);
  assert.equal(m.score({reach:'',impact:2,confidence:80,effort:4}),null);
});
test('review requires evidence and all decision fields', () => {
  const s=m.seed(), o=s.opportunities[0];
  assert.ok(m.gaps(s,o).length);
  assert.throws(()=>m.approve(s,o.id), /Missing/);
  Object.assign(o,{decision:'Test a simpler setup',alternative:'Keep current flow',rationale:'Validate the reported issue',metric:'Setup completion %',target:'+5 points',owner:'Alex',reviewDate:'2027-01-15'});
  const approved=m.approve(s,o.id);
  assert.equal(m.status(approved,approved.opportunities[0]),'Approved');
  assert.equal(m.status(s,o),'Draft');
});
test('new evidence and edited inputs invalidate approval, not outcome logging', () => {
  const s=m.seed(), o=s.opportunities[0];
  Object.assign(o,{decision:'Test',alternative:'Wait',rationale:'Compare',metric:'Completion',target:'+5 pp',owner:'Alex',reviewDate:'2027-01-15'});
  let a=m.approve(s,o.id);
  const changed=m.addEvidence(a,{opportunityId:o.id,kind:'Interview',source:'New interview',text:'I preferred the original flow',direction:'challenge'});
  assert.equal(m.status(changed,changed.opportunities[0]),'Needs re-review');
  assert.match(m.artifact(changed,o.id,'brief'),/Needs re-review/);
  assert.match(m.artifact(changed,o.id,'brief'),/I preferred the original flow/);
  let edited=structuredClone(a); edited.opportunities[0].target='Different target';
  assert.equal(m.status(edited,edited.opportunities[0]),'Needs re-review');
  a=m.recordOutcome(a,o.id,{actual:'62%',learning:'Needs more data'});
  assert.equal(m.status(a,a.opportunities[0]),'Approved');
  assert.match(m.artifact(a,o.id,'prd'),/62%/);
});
test('source links stay explicit, evidence isolated by opportunity, invalid additions rejected', ()=>{
  const s=m.seed(),id=s.opportunities[0].id;
  const art=m.artifact(s,id,'prompt');
  assert.match(art,/\[E-001\]/);
  assert.doesNotMatch(art,/\[E-004\]/);
  assert.throws(()=>m.addEvidence(s,{opportunityId:'missing',kind:'Interview',source:'Known',text:'text',direction:'support'}),/Unknown/);
  assert.throws(()=>m.addEvidence(s,{opportunityId:id,kind:'Interview',source:'',text:'text',direction:'support'}),/required/);
  assert.throws(()=>m.recordOutcome(s,id,{actual:'1',learning:'x'}),/approval/);
});
test('state and IDs are safe and stable across reload',()=>{
  let s=m.seed(); const id=s.opportunities[0].id;
  s=m.addEvidence(s,{opportunityId:id,kind:'Metric',source:'Demo report',text:'A fictional observation',direction:'neutral'});
  const e=s.evidence.at(-1);
  assert.equal(e.id,'E-007');
  assert.deepEqual(m.restore(JSON.stringify(s)),s);
  assert.deepEqual(m.restore('{bad json}'),m.seed());
});
test('new opportunity is editable and cannot approve without evidence',()=>{
  const s=m.addOpportunity(m.seed(),{title:'Improve keyboard navigation',problem:'Users cannot reach settings with keyboard'});
  const o=s.opportunities.at(-1);
  assert.equal(o.id,'OP-04');
  assert.ok(m.gaps(s,o).includes('linked evidence'));
  assert.throws(()=>m.approve(s,o.id),/Missing/);
  assert.throws(()=>m.addOpportunity(s,{title:'',problem:'abc'}),/required/);
});
