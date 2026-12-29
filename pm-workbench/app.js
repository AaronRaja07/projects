(function(){
  'use strict';
  const M=window.RelayDesk,KEY='relay-desk-v1';
  const $=id=>document.getElementById(id);
  let state=M.seed(),storageWarning=false,selected=state.opportunities[0].id,dirty=false,importPreview=null,aiEnabled=false,aiPending=false,aiGeneration=0;
  try{state=M.restore(localStorage.getItem(KEY));selected=state.opportunities[0].id;}catch{storageWarning=true;}
  const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
  function notify(text){$('message').textContent=text;clearTimeout(notify.timer);notify.timer=setTimeout(()=>$('message').textContent='',6500);}
  function persist(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch{storageWarning=true;notify('Browser storage unavailable. Changes remain for this session only.');}}
  function op(){return state.opportunities.find(o=>o.id===selected);}
  function badge(status){return status==='Approved'?'badge approved':status==='Needs re-review'?'badge stale':'badge draft';}
  function choose(id){
    if(dirty&&!window.confirm('Discard unsaved decision edits? Save your draft first if you want to keep them.'))return;
    selected=id;dirty=false;$('evidence-form').reset();$('task-form').reset();$('csv-text').value='';render();
  }
  function updateStats(){
    const st=state.opportunities.map(o=>M.status(state,o));
    const counts=[['Signals captured',state.evidence.length],['Opportunities',state.opportunities.length],['Needs judgment',st.filter(x=>x!=='Approved').length],['Approved',st.filter(x=>x==='Approved').length]];
    $('stats').replaceChildren(...counts.map(([title,value])=>{const n=el('div','metric');n.append(el('span','',title),el('strong','',String(value)));return n;}));
    $('opportunities').replaceChildren(...state.opportunities.map(o=>{const b=el('button','',o.title);b.type='button';b.setAttribute('aria-current',String(o.id===selected));b.append(el('span','',o.id+' · '+M.status(state,o)));b.addEventListener('click',()=>choose(o.id));return b;}));
    const ranked=M.queue(state);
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
    const o=op(),items=M.evidenceFor(state,o);
    $('evidence-count').textContent=items.length+' sources';
    $('evidence-list').replaceChildren(...items.map(e=>{const card=el('article','evidence '+e.direction),meta=el('div','meta');
      meta.append(el('strong','',e.id+' · '+e.kind),el('span','',e.direction==='support'?'Supports':e.direction==='challenge'?'Challenges':'Neutral'));
      card.append(meta,el('p','',e.text),el('span','meta',e.source));return card;}));
  }
  function output(){
    $('artifact').value=M.artifact(state,selected,$('artifact-type').value);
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
    showEvidence();syncDecisionForm();output();showHistory();showTasks();resetAI();invalidateImport();$('download').disabled=dirty;$('copy').disabled=dirty;
  }
  $('evidence-form').addEventListener('submit',e=>{
    e.preventDefault();
    try{state=M.addEvidence(state,{...Object.fromEntries(new FormData(e.target)),opportunityId:selected});persist();e.target.reset();
      // Do not erase unsaved decision text when capturing evidence.
      if(dirty){updateStats();showEvidence();const st=M.status(state,op());$('selected-status').textContent=st;$('selected-status').className=badge(st);$('artifact').value=M.artifact(state,selected,$('artifact-type').value);$('outcome-save').disabled=st!=='Approved';$('gaps').textContent='Evidence saved. Save your pending decision edits before review.';}else render();
      resetAI();showTasks();invalidateImport();notify('Evidence captured. Any prior review now needs reconfirmation.');
    }catch(err){notify(err.message);}
  });
  $('new-opportunity').addEventListener('click',()=>{
    if(dirty&&!window.confirm('Discard unsaved decision edits?'))return;
    $('opportunity-form').reset();$('opportunity-dialog').showModal();
  });
  $('cancel-opportunity').addEventListener('click',()=>$('opportunity-dialog').close());
  $('opportunity-form').addEventListener('submit',e=>{e.preventDefault();try{state=M.addOpportunity(state,Object.fromEntries(new FormData(e.target)));selected=state.opportunities.at(-1).id;dirty=false;persist();$('opportunity-dialog').close();$('evidence-form').reset();render();notify('New opportunity created. Capture evidence and define the decision.');}catch(err){notify(err.message);}});
  const df=$('decision-form');
  df.addEventListener('input',()=>{dirty=true;resetAI();showTasks();$('rice').textContent=M.score(Object.fromEntries(new FormData(df)))??'—';$('gaps').textContent='Unsaved changes. Save before exporting or reviewing.';$('download').disabled=true;$('copy').disabled=true;$('outcome-save').disabled=true;});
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
  $('artifact-type').addEventListener('change',()=>{$('artifact').value=M.artifact(state,selected,$('artifact-type').value);});
  $('copy').addEventListener('click',async()=>{if(dirty)return;try{await navigator.clipboard.writeText($('artifact').value);notify('Copied packet.');}catch{$('artifact').focus();$('artifact').select();notify('Select and copy the highlighted text.');}});
  $('download').addEventListener('click',()=>{if(dirty)return;const url=URL.createObjectURL(new Blob([$('artifact').value],{type:'text/markdown;charset=utf-8'}));const a=el('a');a.href=url;a.download=selected+'-'+$('artifact-type').value+'.md';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);notify('Markdown packet downloaded.');});
  $('outcome-form').addEventListener('submit',e=>{e.preventDefault();if(dirty)return;try{state=M.recordOutcome(state,selected,Object.fromEntries(new FormData(e.target)));persist();render();notify('Outcome and learning recorded.');}catch(err){notify(err.message);}});
  $('reset').addEventListener('click',()=>{if(!window.confirm('Reset the local demo and remove your locally saved edits?'))return;state=M.seed();selected=state.opportunities[0].id;dirty=false;persist();render();$('download').disabled=false;$('copy').disabled=false;notify('Demo reset.');});
  function downloadText(content,name,type='text/markdown;charset=utf-8'){
    const url=URL.createObjectURL(new Blob([content],{type}));const a=el('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  $('daily-download').addEventListener('click',()=>{downloadText(M.dailyBrief(state),'daily-product-brief.md');notify('Daily brief downloaded (saved state).');});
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
        b.addEventListener('click',()=>{if(!window.confirm('Confirm this task against the new approved version? Its old version reference will be retained.'))return;try{state=M.updateTask(state,t.id,{rebind:true});persist();showTasks();notify('Task linked to current reviewed version.');}catch(e){notify(e.message);}});const actions=el('div','actions');actions.append(b);card.append(actions);
      }else{
        const label=el('label','','Update status'),sel=el('select');sel.disabled=dirty;
        for(const choice of ['Ready','In progress','Blocked','Done']){const option=el('option','',choice);option.value=choice;sel.append(option);}
        sel.value=t.status;sel.addEventListener('change',()=>{try{state=M.updateTask(state,t.id,{status:sel.value});persist();showTasks();notify('Task status saved.');}catch(e){notify(e.message);}});label.append(sel);card.append(label);
      }
      return card;
    }));
    if(!tasks.length)$('tasks').append(el('p','muted',approved?'No delivery tasks yet.':'Approve the current decision to create delivery tasks.'));
  }
  $('task-form').addEventListener('submit',e=>{e.preventDefault();if(dirty)return;try{state=M.addTask(state,selected,Object.fromEntries(new FormData(e.target)));persist();e.target.reset();showTasks();notify('Reviewed delivery task created.');}catch(e){notify(e.message);}});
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
  render();
  fetch('/api/relay/status',{headers:{Accept:'application/json'}}).then(r=>r.ok?r.json():null).then(r=>{
    aiEnabled=r?.enabled===true;
    $('ai-status').textContent=aiEnabled?'OpenAI provider enabled locally. Review each payload before sending.':'AI drafting disabled. The local templates and portable prompt work without an API key.';
    setAIButton();
  }).catch(()=>{$('ai-status').textContent='AI adapter unavailable in the static demo. Local templates remain available.';});
})();
