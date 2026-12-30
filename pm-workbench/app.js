(function(){
  'use strict';
  const M=window.RelayDesk,KEY='relay-desk-v1';
  const $=id=>document.getElementById(id);
  let state=M.demoScenario(),storageWarning=false,selected=state.opportunities[0].id,dirty=false,importPreview=null,aiEnabled=false,aiPending=false,aiGeneration=0,editingEvidence=null,view="overview";
  try{const raw=localStorage.getItem(KEY);if(raw!==null)state=M.restore(raw);selected=state.opportunities[0].id;}catch{storageWarning=true;}
  const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
  function notify(text){$('message').textContent=text;clearTimeout(notify.timer);notify.timer=setTimeout(()=>$('message').textContent='',6500);}
  function persist(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch{storageWarning=true;notify('Browser storage unavailable. Changes remain for this session only.');}}
  function op(){return state.opportunities.find(o=>o.id===selected);}
  function badge(status){return status==='Approved'?'badge approved':status==='Needs re-review'?'badge stale':'badge draft';}
  function showView(name,section){
    view=name;$('overview-view').hidden=name!=='overview';$('workbench-view').hidden=name!=='workbench';
    $('view-overview').setAttribute('aria-pressed',String(name==='overview'));$('view-workbench').setAttribute('aria-pressed',String(name==='workbench'));
    document.querySelector('.headline h1').textContent=name==='overview'?'Product overview':'Decision workbench';
    document.querySelector('.headline p').textContent=name==='overview'?'See what needs a decision, what is moving, and what you learned.':'Turn signals into a reviewed decision and a clear next action.';
    if(section)requestAnimationFrame(()=>$(section)?.scrollIntoView({block:'start'}));else window.scrollTo(0,0);
  }
  function choose(id,section){
    if(dirty&&!window.confirm('Discard unsaved decision edits? Save your draft first if you want to keep them.'))return;
    selected=id;dirty=false;$('evidence-form').reset();$('task-form').reset();$('csv-text').value='';$('evidence-filter').value='';render();showView('workbench',section);
  }
  function updateStats(){
    const st=state.opportunities.map(o=>M.status(state,o));
    const board=M.portfolio(state);const counts=[['Signals captured',state.evidence.length],['Opportunities',state.opportunities.length],['Needs attention',board.filter(x=>x.lane==='Needs attention').length],['Approved',st.filter(x=>x==='Approved').length]];
    $('stats').replaceChildren(...counts.map(([title,value])=>{const n=el('div','metric');n.append(el('span','',title),el('strong','',String(value)));return n;}));
    $('opportunities').replaceChildren(...state.opportunities.map(o=>{const b=el('button','',o.title);b.type='button';b.setAttribute('aria-current',String(o.id===selected));b.append(el('span','',o.id+' · '+M.status(state,o)));b.addEventListener('click',()=>choose(o.id));return b;}));
    renderPortfolio();const ranked=M.queue(state);
    $('queue').replaceChildren(...ranked.map(o=>{
      const row=el('div','queue-row'),left=el('div'),b=el('button','',o.title);b.type='button';b.addEventListener('click',()=>choose(o.id));
      left.append(b,el('p','',o.action));row.append(left,el('span','rank','RICE '+(o.score??'—')));return row;
    }));
  }
  function syncDecisionForm(){
    const o=op(),form=$('decision-form');
    for(const field of form.querySelectorAll('[name]'))field.value=o[field.name]??'';
    $('rice').textContent=M.score(o)??'—';
    const missing=M.gaps(state,o);
    $('gaps').textContent=(storageWarning?'Storage unavailable. ':'')+(missing.length?'Review checklist: '+missing.join(', ')+'.':'Review inputs complete. Verify evidence and tradeoffs before approving.');
    $('approve').disabled=false;
  }
  function showEvidence(){
    const o=op(),all=M.evidenceFor(state,o),filter=$('evidence-filter').value,items=all.filter(e=>!filter||e.direction===filter);
    $('evidence-count').textContent=all.length+' sources';$('evidence-breakdown').replaceChildren(...['support','challenge','neutral'].map(d=>el('span','signal-chip '+d,all.filter(e=>e.direction===d).length+' '+({support:'support',challenge:'challenge',neutral:'context'}[d]))));
    $('evidence-list').replaceChildren(...items.map(e=>{const card=el('article','evidence '+e.direction),meta=el('div','meta');
      meta.append(el('strong','',e.id+' · '+e.kind),el('span','',e.direction==='support'?'Supports':e.direction==='challenge'?'Challenges':'Neutral'));
      const edit=el('button','quiet','Correct');edit.type='button';edit.disabled=dirty;edit.setAttribute('aria-label','Correct evidence '+e.id);edit.addEventListener('click',()=>openEvidenceEdit(e));
      card.append(meta,el('p','',e.text),el('span','meta',e.source),edit);return card;}));
    if(!items.length)$('evidence-list').append(el('p','muted',all.length?'No signals match the filter.':'No evidence yet. Capture your first observation.'));
  }
  function renderPacket(){
    const markdown=M.artifact(state,selected,$('artifact-type').value),root=$('packet-preview');
    $('artifact').value=markdown;
    const status=M.status(state,op());$('packet-status').textContent=status;$('packet-status').className=badge(status);
    root.replaceChildren();
    for(const line of markdown.split('\n')){
      if(!line)continue;
      // Render plain text in semantic elements, never interpret source text as HTML.
      if(line.startsWith('# '))root.append(el('h3','',line.slice(2)));
      else if(line.startsWith('## '))root.append(el('h4','',line.slice(3)));
      else if(line.startsWith('- '))root.append(el('p','packet-bullet',line.slice(2)));
      else root.append(el('p','',line));
    }
  }
  $('raw-packet').addEventListener('change',()=>{$('artifact').hidden=!$('raw-packet').checked;$('packet-preview').hidden=$('raw-packet').checked;});
  function output(){
    renderPacket();
    const o=op(),approved=M.status(state,o)==='Approved',outcome=M.currentOutcome(o);
    $('outcome-summary').textContent=outcome?'Recorded for decision version '+o.outcome.version+': '+o.outcome.actual+' · '+o.outcome.learning:approved?'Review '+o.reviewDate+' · '+o.metric+' · target '+o.target:'Approve the current snapshot before recording an outcome.';
    $('outcome-save').disabled=!approved;
    $('outcome-form').elements.actual.value=outcome?.actual??'';
    $('outcome-form').elements.learning.value=outcome?.learning??'';
  }
  function render(){
    const o=op(),status=M.status(state,o);
    updateStats();$('selected-id').textContent=o.id+' / WORKING DECISION';$('selected-title').textContent=o.title;$('selected-problem').textContent=o.problem;
    $('selected-status').textContent=status;$('selected-status').className=badge(status);
    showEvidence();syncDecisionForm();output();showHistory();showTasks();resetAI();invalidateImport();syncDirty();nextStep();
  }
  $('evidence-form').addEventListener('submit',e=>{
    e.preventDefault();
    try{state=M.addEvidence(state,{...Object.fromEntries(new FormData(e.target)),opportunityId:selected});persist();e.target.reset();
      // Do not erase unsaved decision text when capturing evidence.
      if(dirty){updateStats();showEvidence();const st=M.status(state,op());$('selected-status').textContent=st;$('selected-status').className=badge(st);renderPacket();$('outcome-save').disabled=true;$('gaps').textContent='Evidence saved. Save your pending decision edits before review.';}else render();
      resetAI();showTasks();invalidateImport();nextStep();notify('Evidence captured. Any prior review now needs reconfirmation.');
    }catch(err){notify(err.message);}
  });
  $('new-opportunity').addEventListener('click',()=>{
    if(dirty&&!window.confirm('Discard unsaved decision edits?'))return;
    $('opportunity-form').reset();$('opportunity-dialog').showModal();
  });
  $('cancel-opportunity').addEventListener('click',()=>$('opportunity-dialog').close());
  $('opportunity-form').addEventListener('submit',e=>{e.preventDefault();try{state=M.addOpportunity(state,Object.fromEntries(new FormData(e.target)));selected=state.opportunities.at(-1).id;dirty=false;persist();$('opportunity-dialog').close();$('evidence-form').reset();render();showView('workbench','capture');notify('New opportunity created. Capture evidence and define the decision.');}catch(err){notify(err.message);}});
  const df=$('decision-form');
  df.addEventListener('input',()=>{dirty=true;syncDirty();resetAI();showTasks();showEvidence();$('rice').textContent=M.score(Object.fromEntries(new FormData(df)))??'—';$('gaps').textContent='Unsaved changes. Save before exporting or reviewing.';$('download').disabled=true;$('copy').disabled=true;$('outcome-save').disabled=true;});
  function syncDirty(){
    $('unsaved-note').hidden=!dirty;
    for(const id of ['download','copy','daily-download','weekly-download','backup-download','backup-file'])$(id).disabled=dirty;
  }
  function nextStep(){
    const o=op(),st=M.status(state,o);
    const [title,detail,target]=st==='Needs re-review'?['Re-review this decision','Evidence or assumptions changed since approval.','decision']:st==='Draft'?['Complete the decision','Capture evidence, resolve missing inputs and approve.','decision']:!M.currentOutcome(o)?['Move into delivery','Create reviewed tasks or record the outcome when due.','delivery']:['Learning recorded','Review the measured result and decide what to do next.','learn'];
    const btn=el('button','button secondary','Open next step');btn.type='button';btn.addEventListener('click',()=>$(target).scrollIntoView({block:'start'}));
    const content=el('div');content.append(el('strong','',title),el('p','',detail));$('current-step').replaceChildren(content,btn);
  }
  function save(approve){
    if(!df.reportValidity())return;
    try{
      const entries=Object.fromEntries(new FormData(df));
      for(const k of ['reach','impact','confidence','effort'])entries[k]=Number(entries[k]);
      const edited=M.edit(state,selected,entries);
      state=edited;dirty=false;persist();render();$('download').disabled=false;$('copy').disabled=false;
      if(approve){
        const gaps=M.gaps(state,op());if(gaps.length){notify('Draft saved; missing: '+gaps.join(', '));return;}
        if(!window.confirm('Approve this exact decision and its linked evidence? Changes will require re-review.'))return;
        state=M.approve(state,selected);persist();render();notify('Decision snapshot approved. Handoff is ready.');
      }else notify('Decision draft saved.');
    }catch(err){notify(err.message);}
  }
  df.addEventListener('submit',e=>{e.preventDefault();save(false);});
  $('approve').addEventListener('click',()=>save(true));
  $('artifact-type').addEventListener('change',renderPacket);
  $('copy').addEventListener('click',async()=>{if(dirty)return;try{await navigator.clipboard.writeText($('artifact').value);notify('Copied packet.');}catch{$('raw-packet').checked=true;$('artifact').hidden=false;$('packet-preview').hidden=true;$('artifact').focus();$('artifact').select();notify('Select and copy the highlighted text.');}});
  $('download').addEventListener('click',()=>{if(dirty)return;const url=URL.createObjectURL(new Blob([$('artifact').value],{type:'text/markdown;charset=utf-8'}));const a=el('a');a.href=url;a.download=selected+'-'+$('artifact-type').value+'.md';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);notify('Markdown packet downloaded.');});
  $('outcome-form').addEventListener('submit',e=>{e.preventDefault();if(dirty)return;try{state=M.recordOutcome(state,selected,Object.fromEntries(new FormData(e.target)));persist();render();notify('Outcome and learning recorded.');}catch(err){notify(err.message);}});
  $('reset').addEventListener('click',()=>{if(!window.confirm('Reset the local demo and remove your locally saved edits?'))return;replaceWorkspace(M.seed(),'Discovery demo reset.');});
  function downloadText(content,name,type='text/markdown;charset=utf-8'){
    const url=URL.createObjectURL(new Blob([content],{type}));const a=el('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  $('daily-download').addEventListener('click',()=>{if(dirty)return;downloadText(M.dailyBrief(state),'daily-product-brief.md');notify('Daily brief downloaded (saved state).');});
  function invalidateImport(){importPreview=null;$('csv-preview').hidden=true;$('csv-apply').disabled=true;}
  $('csv-text').addEventListener('input',invalidateImport);$('csv-format').addEventListener('change',invalidateImport);
  function importSelected(csv){return $('csv-format').value==='jira'?M.importJiraCsv(state,selected,csv):M.importEvidence(state,selected,csv);}
  $('csv-example').addEventListener('click',()=>{$('csv-format').value='normalized';$('csv-text').value='kind,source,direction,text\nSupport,Fictional ticket 25,support,"Navigation is unclear"\nInterview,Fictional interview D,challenge,"I prefer to explore before inviting others"';invalidateImport();});
  $('csv-check').addEventListener('click',()=>{
    try{const csv=$('csv-text').value,r=importSelected(csv);importPreview={csv,id:selected,format:$('csv-format').value};
      $('csv-preview').hidden=false;$('csv-preview').textContent='Preview for '+op().title+': '+r.added+' new, '+r.skipped+' exact duplicates skipped. '+r.state.evidence.slice(state.evidence.length).map(e=>e.source+' ('+e.direction+'): '+e.text).join(' | ');
      $('csv-apply').disabled=r.added===0;
    }catch(e){invalidateImport();notify(e.message);}
  });
  $('csv-apply').addEventListener('click',()=>{
    if(!importPreview||importPreview.id!==selected||importPreview.csv!==$('csv-text').value||importPreview.format!==$('csv-format').value)return;
    if(dirty){notify('Save decision edits before importing.');return;}
    try{const r=importSelected(importPreview.csv);state=r.state;persist();$('csv-text').value='';render();notify('Imported '+r.added+' evidence rows.');}catch(e){notify(e.message);}
  });
  function showTasks(){
    const o=op(),approved=M.status(state,o)==='Approved';
    $('task-add').disabled=!approved||dirty;
    const tasks=M.tasksFor(state,selected);
    $('tasks').replaceChildren(...tasks.map(t=>{
      const card=el('article','evidence'),st=M.taskStatus(state,t);
      card.append(el('strong','',t.id+' · '+t.title),el('p','meta',t.owner+' · due '+t.due+' · decision v'+t.version),el('span',badge(st==='Needs re-review'?st:approved?'Approved':'Draft'),st));
      if(st==='Needs re-review'){
        const b=el('button','button secondary','Review against current version');b.type='button';b.disabled=!approved||dirty;
        b.addEventListener('click',()=>{if(!window.confirm('Confirm this task against the new approved version? Its old version reference will be retained.'))return;try{state=M.updateTask(state,t.id,{rebind:true});persist();showTasks();updateStats();notify('Task linked to current reviewed version.');}catch(e){notify(e.message);}});const actions=el('div','actions');actions.append(b);card.append(actions);
      }else{
        const label=el('label','','Update status'),sel=el('select');sel.disabled=dirty;
        for(const choice of ['Ready','In progress','Blocked','Done']){const option=el('option','',choice);option.value=choice;sel.append(option);}
        sel.value=t.status;sel.addEventListener('change',()=>{try{state=M.updateTask(state,t.id,{status:sel.value});persist();showTasks();updateStats();notify('Task status saved.');}catch(e){notify(e.message);}});label.append(sel);card.append(label);
      }
      return card;
    }));
    if(!tasks.length)$('tasks').append(el('p','muted',approved?'No delivery tasks yet.':'Approve the current decision to create delivery tasks.'));
  }
  $('task-form').addEventListener('submit',e=>{e.preventDefault();if(dirty)return;try{state=M.addTask(state,selected,Object.fromEntries(new FormData(e.target)));persist();e.target.reset();showTasks();updateStats();notify('Reviewed delivery task created.');}catch(e){notify(e.message);}});
  function showHistory(){
    const o=op(),versions=M.historyFor(o).length?M.historyFor(o):(o.approval?[{...o.approval,outcome:o.outcome}]:[]);
    $('history-list').replaceChildren(...versions.slice().reverse().map(v=>{
      const card=el('details','evidence'),label=el('summary','', 'Reviewed version '+v.version+(o.approval?.version===v.version?' · latest':''));
      let snapshot;try{snapshot=JSON.parse(v.snapshot)}catch{snapshot=null}
      card.append(label,el('p','',snapshot?.decision?.decision||'No decision text'),el('p','',v.outcome?'Outcome: '+v.outcome.actual+' · '+v.outcome.learning:'Outcome not recorded'),el('pre','snapshot',JSON.stringify(snapshot,null,2)));return card;
    }));
    if(!versions.length)$('history-list').append(el('p','muted','No reviewed versions yet.'));
  }
  function resetAI(){
    aiGeneration++;aiPending=false;$('ai-consent').checked=false;$('ai-output').replaceChildren();
    try{$('ai-context').value=JSON.stringify(M.aiContext(state,selected,$('ai-task').value),null,2);}
    catch{$('ai-context').value='No usable context.';}
    setAIButton();
  }
  function setAIButton(){$('ai-run').disabled=!aiEnabled||!$('ai-consent').checked||dirty||aiPending||!M.evidenceFor(state,op()).length;}
  $('ai-task').addEventListener('change',resetAI);$('ai-consent').addEventListener('change',setAIButton);
  $('ai-run').addEventListener('click',async()=>{
    if(!aiEnabled||dirty||!$('ai-consent').checked||aiPending)return;
    const context=M.aiContext(state,selected,$('ai-task').value),generation=++aiGeneration;
    $('ai-consent').checked=false;aiPending=true;setAIButton();$('ai-output').replaceChildren(el('p','muted','Generating draft…'));
    try{
      const response=await fetch('/api/relay/draft',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({consent:true,context})});
      const result=await response.json();
      if(generation!==aiGeneration)return;
      if(!response.ok||result.status!=='draft')throw new Error(result.error||'AI draft unavailable');
      const d=result.draft,root=$('ai-output');root.replaceChildren(el('h3','','Suggested draft · human review required'),el('p','',d.summary));
      for(const f of d.findings)root.append(el('p','finding',f.text+' ['+f.evidence_ids.join(', ')+']'));
      for(const [name,items] of [['Open questions',d.questions],['Proposed next steps',d.next_steps]]){const heading=el('h4','',name),list=el('ul');for(const item of items)list.append(el('li','',item));root.append(heading,list);}
      const b=el('button','button secondary','Download AI draft');b.type='button';b.addEventListener('click',()=>downloadText(['# Suggested AI draft','Not approved; verify claims against evidence.',d.summary,...d.findings.map(f=>'- '+f.text+' ['+f.evidence_ids.join(', ')+']'),'## Questions',...d.questions,'## Proposed next steps',...d.next_steps].join('\n'),context.opportunity.id+'-ai-draft.md'));root.append(b);
    }catch(e){if(generation===aiGeneration)$('ai-output').replaceChildren(el('p','notice',e.message));}
    finally{if(generation===aiGeneration){aiPending=false;setAIButton();}}
  });
  function renderPortfolio(){
    const inbox=M.actionInbox(state),rows=M.portfolio(state),q=$('portfolio-search').value.trim().toLowerCase(),filter=$('portfolio-filter').value;
    $('inbox-count').textContent=inbox.length+' actions';
    $('action-inbox').replaceChildren(...inbox.slice(0,8).map(a=>{
      const row=el('button','inbox-row');row.type='button';row.append(el('span','inbox-kind',a.kind),el('strong','',a.title),el('small','',a.detail));row.addEventListener('click',()=>choose(a.id,a.section));return row;
    }));
    if(!inbox.length)$('action-inbox').append(el('p','empty-state','No urgent reviews or blockers. New decisions are in Discovery.'));
    if(inbox.length>8)$('action-inbox').append(el('p','muted small',(inbox.length-8)+' more actions included in your stakeholder update.'));
    const lanes=['Needs attention','Discovery','Ready to deliver','In delivery','Learning recorded'];
    const matches=rows.filter(r=>(!filter||r.lane===filter)&&(!q||[r.title,r.owner,r.problem,r.id].join(' ').toLowerCase().includes(q)));
    $('portfolio-board').replaceChildren(...lanes.filter(l=>!filter||filter===l).map(l=>{
      const column=el('section','lane'),heading=el('h3','',l),items=matches.filter(r=>r.lane===l);
      heading.append(el('span','lane-count',String(items.length)));column.append(heading);
      for(const r of items){
        const card=el('button','portfolio-card');card.type='button';card.append(el('small','card-meta',r.id+' · '+r.status),el('strong','',r.title),el('span','card-owner',r.owner),el('span','card-meta',r.evidence+' signals · RICE '+(r.score??'—')));
        if(r.total)card.append(el('span','card-meta',r.done+'/'+r.total+' tasks complete'));
        if(r.reviewDate)card.append(el('span','card-meta','Review '+r.reviewDate));
        card.addEventListener('click',()=>choose(r.id));column.append(card);
      }
      if(!items.length)column.append(el('p','empty-lane','No opportunities'));
      return column;
    }));
  }
  function replaceWorkspace(next,message){
    state=next;selected=state.opportunities[0].id;dirty=false;$('evidence-form').reset();$('task-form').reset();$('csv-text').value='';$('portfolio-search').value='';$('portfolio-filter').value='';$('evidence-filter').value='';persist();render();showView('overview');notify(message);
  }
  function confirmReplace(next,message){
    if(!window.confirm('Replace this local workspace? Export a backup first if you need to keep your current saved records. Unsaved edits will be discarded.'))return;
    replaceWorkspace(next,message);
  }
  $('guided-demo').addEventListener('click',()=>confirmReplace(M.demoScenario(),'Presentation demo loaded. All data is fictional.'));
  $('blank-workspace').addEventListener('click',()=>confirmReplace(M.blank(),'Clean workspace created.'));
  $('portfolio-search').addEventListener('input',renderPortfolio);
  $('portfolio-filter').addEventListener('change',renderPortfolio);
  $('portfolio-new').addEventListener('click',()=>$('new-opportunity').click());
  $('quick-capture').addEventListener('click',()=>showView('workbench','capture'));
  $('view-overview').addEventListener('click',()=>showView('overview'));
  $('view-workbench').addEventListener('click',()=>showView('workbench'));
  $('weekly-download').addEventListener('click',()=>{if(!dirty){downloadText(M.weeklyUpdate(state),'stakeholder-update.md');notify('Stakeholder update downloaded. Review before sharing.');}});
  $('backup-download').addEventListener('click',()=>{if(!dirty){downloadText(M.backup(state),'relay-desk-backup.json','application/json');notify('Workspace backup downloaded. Keep it private.');}});
  $('backup-file').addEventListener('change',async e=>{
    const file=e.target.files[0];e.target.value='';if(!file||dirty)return;
    try{if(file.size>5_000_000)throw new Error('Backup exceeds 5 MB');const next=M.readBackup(await file.text());if(dirty){notify('Save decision edits before restoring.');return;}confirmReplace(next,'Validated workspace restored.');}catch(err){notify(err.message);}
  });
  $('evidence-filter').addEventListener('change',showEvidence);
  function openEvidenceEdit(e){
    if(dirty)return;editingEvidence=e.id;const f=$('edit-evidence-form');
    for(const k of ['kind','source','text','direction'])f.elements[k].value=e[k];
    $('evidence-dialog').showModal();
  }
  $('cancel-evidence-edit').addEventListener('click',()=>$('evidence-dialog').close());
  $('edit-evidence-form').addEventListener('submit',e=>{
    e.preventDefault();if(dirty||!editingEvidence)return;
    try{state=M.editEvidence(state,editingEvidence,Object.fromEntries(new FormData(e.target)));persist();$('evidence-dialog').close();render();notify('Evidence corrected; any changed review must be reconfirmed.');}catch(err){notify(err.message);}
  });
  window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});
  render();
  fetch('/api/relay/status',{headers:{Accept:'application/json'}}).then(r=>r.ok?r.json():null).then(r=>{
    aiEnabled=r?.enabled===true;
    $('ai-status').textContent=aiEnabled?'OpenAI provider enabled locally. Review each payload before sending.':'AI drafting disabled. The local templates and portable prompt work without an API key.';
    setAIButton();
  }).catch(()=>{$('ai-status').textContent='AI adapter unavailable in the static demo. Local templates remain available.';});
})();
