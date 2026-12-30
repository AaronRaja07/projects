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

test('CSV bulk import is atomic, handles quoted multiline cells and skips duplicates',()=>{
  const s=m.seed(), csv='kind,source,direction,text\r\nInterview,"Demo, user",challenge,"Line one\nLine two"\r\nMetric,Demo report,neutral,Count 5';
  let r=m.importEvidence(s,'OP-01',csv);
  assert.equal(r.added,2);assert.equal(r.skipped,0);
  assert.equal(r.state.evidence.at(-2).text,'Line one\nLine two');
  let again=m.importEvidence(r.state,'OP-01',csv);
  assert.equal(again.added,0);assert.equal(again.skipped,2);assert.deepEqual(again.state,r.state);
  assert.throws(()=>m.importEvidence(s,'OP-01','kind,source,direction,text\nInterview,OK,support,fine\nBad,No,neutral,bad'),/Row 3/);
  assert.equal(s.evidence.length,6);
});
test('review history retains snapshots and outcomes; queue sees old outcome after re-review',()=>{
  let s=m.seed(),o=s.opportunities[0],id=o.id;
  Object.assign(o,{decision:'Test',alternative:'Wait',rationale:'Compare',metric:'Conversion',target:'+5 pp',owner:'PM',reviewDate:'2027-01-01'});
  s=m.approve(s,id); s=m.recordOutcome(s,id,{actual:'42%',learning:'More data needed'});
  s=m.edit(s,id,{target:'+6 pp'});s=m.approve(s,id);
  o=s.opportunities[0];assert.equal(o.history.length,2);assert.equal(o.history[0].outcome.actual,'42%');assert.equal(o.approval.version,2);assert.equal(m.currentOutcome(o),null);
  assert.match(m.dailyBrief(s,'2027-01-02'),/Review due/);
});
test('workflow packet templates distinguish research, experiment, tickets, and launch',()=>{
  const s=m.seed(),id='OP-01';
  assert.match(m.artifact(s,id,'research'),/Research synthesis/);
  assert.match(m.artifact(s,id,'experiment'),/Control/);
  assert.match(m.artifact(s,id,'ticket'),/Acceptance criteria/);
  assert.match(m.artifact(s,id,'launch'),/Rollback/);
  assert.match(m.dailyBrief(s,'2027-01-02'),/OP-01/);
  const ctx=m.aiContext(s,id,'research');
  assert.equal(ctx.evidence.length,3);assert.equal(ctx.task,'research');assert.equal(ctx.opportunity.id,id);
});
test('Jira CSV normalizes issue context without inferring sentiment',()=>{
  const s=m.seed(),csv='Issue key,Summary,Description,Status\nDEMO-22,Invite flow,"Some users skip this step",Open';
  const result=m.importJiraCsv(s,'OP-01',csv);
  assert.equal(result.added,1);assert.equal(result.state.evidence.at(-1).direction,'neutral');
  assert.match(result.state.evidence.at(-1).source,/DEMO-22/);
  assert.equal(m.importJiraCsv(result.state,'OP-01',csv).skipped,1);
});
test('handoff tasks require reviewed version, retain lineage and flag stale decisions',()=>{
  let s=m.seed(),id='OP-01',o=s.opportunities[0];
  const input={title:'Prototype checklist',owner:'Engineering',due:'2027-01-05'};
  assert.throws(()=>m.addTask(s,id,input),/approval/);
  Object.assign(o,{decision:'Test',alternative:'Wait',rationale:'Compare',metric:'Completion',target:'+5 pp',owner:'PM',reviewDate:'2027-01-10'});
  s=m.approve(s,id);s=m.addTask(s,id,input);
  assert.equal(s.tasks[0].version,1);
  s=m.updateTask(s,s.tasks[0].id,{status:'Done'});
  assert.equal(s.tasks[0].status,'Done');
  s=m.edit(s,id,{target:'+6 pp'});
  assert.equal(m.taskStatus(s,s.tasks[0]),'Needs re-review');
  assert.match(m.dailyBrief(s,'2027-01-06'),/Prototype checklist/);
  assert.throws(()=>m.updateTask(s,s.tasks[0].id,{status:'In progress'}),/re-review/);
});

test('portfolio classifies stale, due, delivery and completed work using saved state',()=>{
  let s=m.seed(),id='OP-01';
  assert.equal(m.portfolio(s,'2027-01-01').find(x=>x.id===id).lane,'Discovery');
  s=m.edit(s,id,{decision:'Test',alternative:'Wait',rationale:'Compare',metric:'Completion',target:'+5 pp',owner:'PM',reviewDate:'2027-01-10'});
  s=m.approve(s,id);
  assert.equal(m.portfolio(s,'2027-01-01')[0].lane,'Ready to deliver');
  s=m.addTask(s,id,{title:'Prototype',owner:'Engineering',due:'2027-01-05'});
  assert.equal(m.portfolio(s,'2027-01-01')[0].lane,'In delivery');
  s=m.updateTask(s,'T-001',{status:'Blocked'});
  assert.equal(m.portfolio(s,'2027-01-01')[0].lane,'Needs attention');
  assert.ok(m.actionInbox(s,'2027-01-01').some(a=>a.kind==='Blocked task'&&a.id===id));
  s=m.updateTask(s,'T-001',{status:'Done'});
  s=m.recordOutcome(s,id,{actual:'42%',learning:'More data'});
  assert.equal(m.portfolio(s,'2027-01-01')[0].lane,'Learning recorded');
  s=m.edit(s,id,{target:'+6 pp'});
  assert.equal(m.portfolio(s,'2027-01-01')[0].lane,'Needs attention');
  assert.ok(m.actionInbox(s,'2027-01-15').some(a=>a.kind==='Stale decision'));
  assert.match(m.weeklyUpdate(s,'2027-01-15'),/Needs re-review/);
});
test('inbox reports overdue incomplete tasks and outcome reviews, not completed tasks',()=>{
  let s=m.seed(),id='OP-01';
  s=m.edit(s,id,{decision:'Test',alternative:'Wait',rationale:'Compare',metric:'Completion',target:'+5 pp',owner:'PM',reviewDate:'2027-01-05'});
  s=m.approve(s,id);
  s=m.addTask(s,id,{title:'Prototype',owner:'Eng',due:'2027-01-06'});
  assert.ok(m.actionInbox(s,'2027-01-07').some(a=>a.kind==='Overdue task'));
  assert.ok(m.actionInbox(s,'2027-01-07').some(a=>a.kind==='Outcome review due'));
  s=m.updateTask(s,'T-001',{status:'Done'});
  assert.ok(!m.actionInbox(s,'2027-01-07').some(a=>a.kind==='Overdue task'));
});
test('evidence correction preserves ID and old reviewed contents',()=>{
  let s=m.seed(),id='OP-01';
  s=m.edit(s,id,{decision:'Test',alternative:'Wait',rationale:'Compare',metric:'Completion',target:'+5 pp',owner:'PM',reviewDate:'2027-01-10'});
  s=m.approve(s,id);
  const old=s.opportunities[0].approval.snapshot;
  const updated=m.editEvidence(s,'E-001',{direction:'neutral',text:'Corrected transcript'});
  assert.equal(updated.evidence[0].id,'E-001');
  assert.equal(updated.evidence[0].text,'Corrected transcript');
  assert.equal(m.status(updated,updated.opportunities[0]),'Needs re-review');
  assert.equal(updated.opportunities[0].history[0].snapshot,old);
  assert.throws(()=>m.editEvidence(s,'E-001',{direction:'invalid'}),/direction/);
});
test('portable backup validates records and rejects malformed or mismatched IDs',()=>{
  const s=m.seed(), raw=m.backup(s);
  assert.deepEqual(m.readBackup(raw),s);
  assert.throws(()=>m.readBackup('{}'),/backup/i);
  let b=JSON.parse(raw);b.state.nextEvidence=2;
  assert.throws(()=>m.readBackup(JSON.stringify(b)),/backup/i);
  b=JSON.parse(raw);b.state.evidence[0].opportunityId='OP-99';
  assert.throws(()=>m.readBackup(JSON.stringify(b)),/backup/i);
  b=JSON.parse(raw);b.state.opportunities[0].approval={version:1,snapshot:'bad'};
  assert.throws(()=>m.readBackup(JSON.stringify(b)),/backup/i);
  assert.deepEqual(m.readBackup(m.backup(m.blank())),m.blank());
  assert.equal(m.blank().evidence.length,0);
});
test('guided demo contains stale decision, delivery and learning with synthetic records',()=>{
  const s=m.demoScenario('2027-01-10');
  const lanes=m.portfolio(s,'2027-01-10').map(r=>r.lane);
  assert.ok(lanes.includes('Needs attention'));assert.ok(lanes.includes('In delivery'));assert.ok(lanes.includes('Learning recorded'));
  assert.deepEqual(m.readBackup(m.backup(s)),s);
});
test('opportunity title can be corrected and changes trigger review',()=>{
  let s=m.demoScenario('2027-01-10');
  s=m.edit(s,'OP-02',{title:'Clarify billing access'});
  const o=s.opportunities.find(o=>o.id==='OP-02');
  assert.equal(o.title,'Clarify billing access');
  assert.equal(m.status(s,o),'Needs re-review');
  assert.throws(()=>m.edit(s,'OP-02',{title:' '}),/Title/);
});
