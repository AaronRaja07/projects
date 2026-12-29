(function(){
  'use strict';
  const M=window.RelayDesk,KEY='relay-desk-v1';
  const $=id=>document.getElementById(id);
  let state=M.seed(),storageWarning=false,selected=state.opportunities[0].id,dirty=false;
  try{state=M.restore(localStorage.getItem(KEY));selected=state.opportunities[0].id;}catch{storageWarning=true;}
  const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
  function notify(text){$('message').textContent=text;clearTimeout(notify.timer);notify.timer=setTimeout(()=>$('message').textContent='',6500);}
  function persist(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch{storageWarning=true;notify('Browser storage unavailable. Changes remain for this session only.');}}
  function op(){return state.opportunities.find(o=>o.id===selected);}
  function badge(status){return status==='Approved'?'badge approved':status==='Needs re-review'?'badge stale':'badge draft';}
  function choose(id){
    if(dirty&&!window.confirm('Discard unsaved decision edits? Save your draft first if you want to keep them.'))return;
    selected=id;dirty=false;$('evidence-form').reset();render();
  }
  function updateStats(){
    const st=state.opportunities.map(o=>M.status(state,o));
    const counts=[['Signals captured',state.evidence.length],['Opportunities',state.opportunities.length],['Needs judgment',st.filter(x=>x!=='Approved').length],['Approved',st.filter(x=>x==='Approved').length]];
    $('stats').replaceChildren(...counts.map(([title,value])=>{const n=el('div','metric');n.append(el('span','',title),el('strong','',String(value)));return n;}));
    $('opportunities').replaceChildren(...state.opportunities.map(o=>{const b=el('button','',o.title);b.type='button';b.setAttribute('aria-current',String(o.id===selected));b.append(el('span','',o.id+' · '+M.status(state,o)));b.addEventListener('click',()=>choose(o.id));return b;}));
    const ranked=state.opportunities.slice().sort((a,b)=>(M.score(b)??-1)-(M.score(a)??-1));
    $('queue').replaceChildren(...ranked.map(o=>{
      const row=el('div','queue-row'),left=el('div'),b=el('button','',o.title);b.type='button';b.addEventListener('click',()=>choose(o.id));
      const st=M.status(state,o),next=st==='Needs re-review'?'Evidence or assumptions changed':st==='Approved'?(o.outcome?'Outcome recorded':'Review '+o.reviewDate):'Complete and review the decision';
      left.append(b,el('p','',next));row.append(left,el('span','rank','RICE '+(M.score(o)??'—')));return row;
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
    const o=op(),approved=M.status(state,o)==='Approved';
    $('outcome-summary').textContent=o.outcome?'Recorded for decision version '+o.outcome.version+': '+o.outcome.actual+' · '+o.outcome.learning:approved?'Review '+o.reviewDate+' · '+o.metric+' · target '+o.target:'Approve the current snapshot before recording an outcome.';
    $('outcome-save').disabled=!approved;
    $('outcome-form').elements.actual.value=o.outcome?.actual??'';
    $('outcome-form').elements.learning.value=o.outcome?.learning??'';
  }
  function render(){
    const o=op(),status=M.status(state,o);
    updateStats();$('selected-id').textContent=o.id+' / WORKING DECISION';$('selected-title').textContent=o.title;$('selected-problem').textContent=o.problem;
    $('selected-status').textContent=status;$('selected-status').className=badge(status);
    showEvidence();syncDecisionForm();output();$('download').disabled=dirty;$('copy').disabled=dirty;
  }
  $('evidence-form').addEventListener('submit',e=>{
    e.preventDefault();
    try{state=M.addEvidence(state,{...Object.fromEntries(new FormData(e.target)),opportunityId:selected});persist();e.target.reset();
      // Do not erase unsaved decision text when capturing evidence.
      if(dirty){updateStats();showEvidence();const st=M.status(state,op());$('selected-status').textContent=st;$('selected-status').className=badge(st);$('artifact').value=M.artifact(state,selected,$('artifact-type').value);$('outcome-save').disabled=st!=='Approved';$('gaps').textContent='Evidence saved. Save your pending decision edits before review.';}else render();
      notify('Evidence captured. Any prior review now needs reconfirmation.');
    }catch(err){notify(err.message);}
  });
  $('new-opportunity').addEventListener('click',()=>{
    if(dirty&&!window.confirm('Discard unsaved decision edits?'))return;
    $('opportunity-form').reset();$('opportunity-dialog').showModal();
  });
  $('cancel-opportunity').addEventListener('click',()=>$('opportunity-dialog').close());
  $('opportunity-form').addEventListener('submit',e=>{e.preventDefault();try{state=M.addOpportunity(state,Object.fromEntries(new FormData(e.target)));selected=state.opportunities.at(-1).id;dirty=false;persist();$('opportunity-dialog').close();$('evidence-form').reset();render();notify('New opportunity created. Capture evidence and define the decision.');}catch(err){notify(err.message);}});
  const df=$('decision-form');
  df.addEventListener('input',()=>{dirty=true;$('rice').textContent=M.score(Object.fromEntries(new FormData(df)))??'—';$('gaps').textContent='Unsaved changes. Save before exporting or reviewing.';$('download').disabled=true;$('copy').disabled=true;$('outcome-save').disabled=true;});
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
  render();
})();
