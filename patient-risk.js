let patients=[];
const positive=value=>Boolean(String(value||'').trim()&&!/^0+$/.test(String(value).trim()));
export function setRiskPatients(records){patients=records.map(item=>({...item}))}
export function riskClassificationFor(record={}){
 const id=record.patientDocId||record.patientId;
 const matched=patients.find(item=>id&&item.patientDocId===id)||patients.find(item=>positive(record.code)&&String(item.code)===String(record.code)&&!(id&&item.patientDocId&&id!==item.patientDocId));
 return matched?matched.riskClassification||'':record.riskClassification||'';
}
export function applyPatientRiskColor(element,record){
 if(!element)return;
 const classification=riskClassificationFor(record),key=String(classification).split(/[ —-]/)[0].toLowerCase();
 const color={azul:'#1767b2',verde:'#247344',amarelo:'#8a6500',laranja:'#b54c00',vermelho:'#bd2026'}[key];
 element.style.removeProperty('color');element.removeAttribute('data-risk-classification');
 if(color){element.style.setProperty('color',color,'important');element.dataset.riskClassification=classification;element.title=classification}
 else if(element.title&&/^(Azul|Verde|Amarelo|Laranja|Vermelho) —/.test(element.title))element.removeAttribute('title');
}
