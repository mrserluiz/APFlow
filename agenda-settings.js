export function isEvaluationAgenda(profile={}){return [profile.scheduleGroup,profile.profession,profile.professionalName,profile.name].some(value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().match(/avaliac(?:ao|oes)/))}
const minute=value=>/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(String(value))?Number(value.slice(0,2))*60+Number(value.slice(3)):NaN;
const time=value=>String(Math.floor(value/60)).padStart(2,'0')+':'+String(value%60).padStart(2,'0');
export function validateAgendaConfig(config){
 if(!['columns','list'].includes(config?.view))throw Error('Escolha Colunas ou Listagem.');
 if(!Number.isInteger(config.intervalMinutes)||config.intervalMinutes<5||config.intervalMinutes>180)throw Error('Informe um intervalo entre 5 e 180 minutos.');
 if(!Array.isArray(config.periods)||!config.periods.length||config.periods.length>6)throw Error('Configure de 1 a 6 períodos de atendimento.');
 const periods=config.periods.map(period=>{const start=minute(period.start),end=minute(period.end);if(!Number.isFinite(start)||!Number.isFinite(end)||start<0||end>1439||start>end)throw Error('Confira os horários: o último deve ser igual ou posterior ao primeiro.');return {start:time(start),end:time(end)}}).sort((a,b)=>a.start.localeCompare(b.start));
 for(let index=1;index<periods.length;index++)if(periods[index].start<=periods[index-1].end)throw Error('Os períodos de atendimento não podem se sobrepor.');
 return {view:config.view,intervalMinutes:config.intervalMinutes,periods};
}
export function agendaConfiguration(profile={}){
 if(profile.agendaConfig){try{return validateAgendaConfig(profile.agendaConfig)}catch{}}
 const group=String(profile.scheduleGroup||''),periods=group.includes('Manhã')?[{start:'08:00',end:'11:20'}]:group.includes('Tarde')?[{start:'13:00',end:'18:20'}]:[{start:'08:00',end:'11:20'},{start:'13:00',end:'18:20'}];
 return {view:isEvaluationAgenda(profile)?'list':'columns',intervalMinutes:isEvaluationAgenda(profile)?20:40,periods};
}
export const isListAgenda=profile=>agendaConfiguration(profile).view==='list';
export function agendaTimes(profile={}){const config=agendaConfiguration(profile);return config.periods.flatMap(period=>{const result=[];for(let value=minute(period.start);value<=minute(period.end);value+=config.intervalMinutes)result.push(time(value));return result})}
export function agendaSlotGroups(profile={},records=[]){const times=[...new Set([...agendaTimes(profile),...records.filter(item=>!item.cancelled&&(item.patient||item.locked===true)).map(item=>item.time).filter(value=>/^\d{2}:\d{2}$/.test(String(value)))])].sort();const result={};for(const key of ['manha','tarde']){const group=times.filter(value=>key==='manha'?value<'12:00':value>='12:00');if(group.length)result[key]=group}return result}
export function agendaProfilePatch(user,person,config){
 const primary=user.professionalId===person.id||user.professionalName===person.name;
 const linked=primary||(user.professionalIds||[]).includes(person.id)||(user.professionalNames||[]).includes(person.name)||(user.agendaAssignments||[]).some(item=>item.professionalId===person.id||item.professionalName===person.name);if(!linked)return null;
 const assignments=[...(user.agendaAssignments||[])],index=assignments.findIndex(item=>item.professionalId===person.id||item.professionalName===person.name);
 const assignment={...(index>=0?assignments[index]:{}),professionalId:person.id,professionalName:person.name,scheduleGroup:person.scheduleGroup||person.profession||'',agendaColumns:Number(person.agendaColumns)||4,agendaConfig:config};if(index<0)assignments.push(assignment);else assignments[index]=assignment;
 return {agendaAssignments:assignments,...(primary?{agendaConfig:config}:{})};
}
function element(tag,text){const el=document.createElement(tag);if(text)el.textContent=text;return el}
export function openAgendaSettings(person,saveConfig){
 const config=agendaConfiguration(person),dialog=element('dialog');dialog.className='agenda-settings-dialog';dialog.setAttribute('aria-label','Configurar agenda de '+person.name);const form=element('form');
 const title=element('h2','Configurar agenda — '+person.name),note=element('p','Escolha o formato, o intervalo e os horários desta agenda. Os atendimentos existentes serão preservados.');
 const viewLabel=element('label','Formato da agenda'),view=element('select');view.name='view';for(const [value,text] of [['columns','Colunas'],['list','Listagem']]){const option=element('option',text);option.value=value;view.append(option)}view.value=config.view;viewLabel.append(view);
 const intervalLabel=element('label','Intervalo entre atendimentos (minutos)'),interval=element('input');interval.name='interval';interval.type='number';interval.min='5';interval.max='180';interval.step='1';interval.required=true;interval.value=String(config.intervalMinutes);intervalLabel.append(interval);
 const periods=element('div');periods.className='agenda-period-settings';
 function addPeriod(period={start:'08:00',end:'11:20'}){const row=element('div');row.className='agenda-period-setting';for(const [key,text] of [['start','Primeiro horário'],['end','Último horário']]){const label=element('label',text),input=element('input');input.type='time';input.name=key;input.required=true;input.value=period[key];label.append(input);row.append(label)}const remove=element('button','Remover período');remove.type='button';remove.className='secondary';remove.onclick=()=>row.remove();row.append(remove);periods.append(row)}
 config.periods.forEach(addPeriod);const add=element('button','Adicionar período');add.type='button';add.className='secondary';add.onclick=()=>{if(periods.children.length<6)addPeriod()};
 const help=element('small','O último horário indica o início do último atendimento do período. Os profissionais verão a configuração ao atualizar a página.');const error=element('p');error.setAttribute('role','alert');
 const actions=element('div');actions.className='dialog-actions';const cancel=element('button','Cancelar');cancel.type='button';cancel.className='secondary';cancel.onclick=()=>dialog.close();const save=element('button','Salvar configuração');save.type='submit';save.className='primary';actions.append(cancel,save);
 form.append(title,note,viewLabel,intervalLabel,periods,add,help,error,actions);dialog.append(form);document.body.append(dialog);dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();
 form.onsubmit=async event=>{event.preventDefault();if(save.disabled)return;error.textContent='';try{const settings=validateAgendaConfig({view:view.value,intervalMinutes:Number(interval.value),periods:[...periods.children].map(row=>({start:row.querySelector('[name=start]').value,end:row.querySelector('[name=end]').value}))});save.disabled=true;cancel.disabled=true;await saveConfig(settings);dialog.close()}catch(reason){error.textContent=reason.message||'Não foi possível salvar a configuração.'}finally{save.disabled=false;cancel.disabled=false}};
 return dialog;
}
