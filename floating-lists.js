export function initializeFloatingLists(){
 const specs=[['appointmentAgreementResults',()=>document.querySelector('#appointmentForm [name="agreement"]')],['appointmentTreatmentResults',()=>document.querySelector('#appointmentForm [name="treatment"]')],['appointmentPatientResults',list=>list.previousElementSibling?.querySelector('input')||document.querySelector('#appointmentForm [name="patientSearch"]')],['patientAgreementDropdown',()=>document.querySelector('#patientAgreementSearch')],['patientProfessionDropdown',()=>document.querySelector('#patientProfessionSearch')],['requestPatientResults',()=>document.querySelector('#requestPatientSearch')],['requestProfessionalResults',()=>document.querySelector('#requestProfessionalSearch')]];
 for(const [id,getInput] of specs){
  const list=document.getElementById(id);if(!list)continue;list.classList.add('compact-floating-list');if(list.showPopover)list.setAttribute('popover','manual');
  let dismissed=false;
  const input=()=>getInput(list);
  const position=()=>{
   const field=input(),dialog=list.closest('dialog');if(!field||dialog&&!dialog.open||list.hidden||dismissed||!list.querySelector('button')&&!list.textContent.trim()){try{list.hidePopover?.()}catch{}return}
   const r=field.getBoundingClientRect(),vh=window.visualViewport?.height||window.innerHeight,vw=document.documentElement.clientWidth||window.innerWidth;
   if(!r.width||r.bottom<0||r.top>vh){try{list.hidePopover?.()}catch{}return}
   const below=vh-r.bottom-8,above=r.top-8,height=Math.min(190,Math.max(below,above));const up=below<120&&above>below;
   list.style.setProperty('width',Math.min(r.width,vw-16)+'px');list.style.setProperty('left',Math.max(8,Math.min(r.left,vw-r.width-8))+'px');list.style.setProperty('max-height',Math.max(60,height)+'px');list.style.setProperty('top',(up?Math.max(8,r.top-Math.min(list.scrollHeight||190,height)):r.bottom+3)+'px');
   try{if(list.showPopover&&!list.matches(':popover-open'))list.showPopover()}catch{}
  };
  new MutationObserver(()=>{if(!dismissed)position()}).observe(list,{attributes:true,attributeFilter:['hidden'],childList:true,subtree:true});
  document.addEventListener('focusin',event=>{if(event.target===input()){dismissed=false;if(list.querySelector('button'))list.hidden=false;position()}});
  document.addEventListener('input',event=>{if(event.target===input()){dismissed=false;queueMicrotask(position)}});
  document.addEventListener('click',event=>{if(event.target===input()){dismissed=false;if(list.querySelector('button'))list.hidden=false;position()}else if(!list.contains(event.target)){dismissed=true;list.hidden=true;try{list.hidePopover?.()}catch{}}});
  list.addEventListener('keydown',event=>{const buttons=[...list.querySelectorAll('button')],index=buttons.indexOf(document.activeElement);if(['ArrowDown','ArrowUp'].includes(event.key)){event.preventDefault();buttons[(index+(event.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length]?.focus()}if(event.key==='Escape'){event.preventDefault();event.stopPropagation();dismissed=true;input()?.focus();list.hidden=true;try{list.hidePopover?.()}catch{}}});
  window.addEventListener('resize',position);document.addEventListener('scroll',position,true);list.closest('dialog')?.addEventListener('close',()=>{list.hidden=true;try{list.hidePopover?.()}catch{}});position();
 }
}
export function initializeProfessionalSearch(){
 const select=document.getElementById('requestTherapist'),input=document.getElementById('requestProfessionalSearch'),list=document.getElementById('requestProfessionalResults');if(!select||!input||!list)return;
 const normalize=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const sync=()=>{input.value=select.selectedOptions[0]?.value?select.selectedOptions[0].textContent:'';input.setCustomValidity('');list.hidden=true};
 const render=()=>{const term=normalize(input.value);list.replaceChildren();for(const option of select.options){if(!option.value||option.disabled||!normalize(option.textContent+' '+option.value).includes(term))continue;const button=document.createElement('button');button.type='button';button.textContent=option.textContent;button.addEventListener('mousedown',event=>event.preventDefault());button.onclick=()=>{select.value=option.value;select.dispatchEvent(new Event('change',{bubbles:true}));input.focus();list.hidden=true;input.setAttribute('aria-expanded','false')};list.append(button)}if(!list.children.length){const p=document.createElement('p');p.textContent='Nenhum profissional encontrado.';list.append(p)}list.hidden=false;input.setAttribute('aria-expanded','true')};
 input.addEventListener('input',()=>{select.value='';input.setCustomValidity('Selecione um profissional da lista.');render()});input.addEventListener('focus',render);input.addEventListener('click',render);select.addEventListener('change',sync);
 input.addEventListener('keydown',event=>{if(event.key==='ArrowDown'){event.preventDefault();render();list.querySelector('button')?.focus()}if(event.key==='Enter'&&!list.hidden){event.preventDefault();list.querySelector('button')?.click()}if(event.key==='Escape'&&!list.hidden){event.preventDefault();event.stopPropagation();list.hidden=true}});
 select.form?.addEventListener('reset',()=>setTimeout(sync,0));new MutationObserver(sync).observe(select,{childList:true});sync();
}
