import {readFileSync} from 'node:fs';
import {initializeTestEnvironment,assertFails,assertSucceeds} from '@firebase/rules-unit-testing';
import {doc,setDoc,updateDoc,getDoc,getDocs,collection,query,where,serverTimestamp,Timestamp} from 'firebase/firestore';
const env=await initializeTestEnvironment({projectId:'demo-apflow-reports',firestore:{host:'127.0.0.1',port:8089,rules:readFileSync(new URL('../firestore.rules',import.meta.url),'utf8')}});
const db=env.authenticatedContext('physio',{email:'physio@example.test'}).firestore();
const stamp=Timestamp.fromMillis(1700000000000);
await env.withSecurityRulesDisabled(async context=>{
 const db=context.firestore();
 await setDoc(doc(db,'usuarios/physio'),{role:'profissional',activated:true,professionalName:'Dra. Teste',professionalId:'teste'});
 await setDoc(doc(db,'profissionais/teste'),{name:'Dra. Teste',active:true});
 await setDoc(doc(db,'acessosProfissionais/teste'),{uid:'physio'});
 await setDoc(doc(db,'relatorios/own'),{patient:'Fictício',therapist:'Dra. Teste',status:'entregue',hd:'Anterior',deliveredAt:stamp,deliveredBy:'reception',finalizedAt:stamp});
 await setDoc(doc(db,'relatorios/other'),{patient:'Fictício 2',therapist:'Outra',status:'entregue'});
 await setDoc(doc(db,'relatorios/waiting'),{therapist:'Dra. Teste',status:'aguardando'});
 await setDoc(doc(db,'agendamentos/own'),{professional:'Dra. Teste',date:'2026-12-11'});
 await setDoc(doc(db,'agendamentos/other'),{professional:'Outra',date:'2026-12-11'});
});
let count=0;
async function check(name,action){await action();console.log('PASS',++count,name)}
const correction={hd:'Corrigido',updatedAt:serverTimestamp(),editedBy:'physio',correctedAt:serverTimestamp(),correctedBy:'physio',correctionCount:1,status:'entregue'};
try{
 await check('own agenda query works without date index',()=>assertSucceeds(getDocs(query(collection(db,'agendamentos'),where('professional','==','Dra. Teste')))));
 await check('other agenda stays private',()=>assertFails(getDoc(doc(db,'agendamentos/other'))));
 await check('delivered report clinical correction allowed',()=>assertSucceeds(updateDoc(doc(db,'relatorios/own'),correction)));
 await check('original delivery and finalized date preserved',async()=>{
  const report=(await getDoc(doc(db,'relatorios/own'))).data();
  if(report.status!=='entregue'||report.deliveredBy!=='reception'||!report.deliveredAt.isEqual(stamp)||!report.finalizedAt.isEqual(stamp))throw Error('Delivery lost');
 });
 await check('cannot edit another professional report',()=>assertFails(updateDoc(doc(db,'relatorios/other'),correction)));
 await check('cannot change patient',()=>assertFails(updateDoc(doc(db,'relatorios/own'),{...correction,correctionCount:2,patient:'Outro'})));
 await check('cannot change therapist',()=>assertFails(updateDoc(doc(db,'relatorios/own'),{...correction,correctionCount:2,therapist:'Outra'})));
 await check('cannot erase delivered state',()=>assertFails(updateDoc(doc(db,'relatorios/own'),{...correction,correctionCount:2,status:'confeccao'})));
 await check('cannot alter original delivery date',()=>assertFails(updateDoc(doc(db,'relatorios/own'),{...correction,correctionCount:2,deliveredAt:serverTimestamp()})));
 await check('cannot alter original finalization',()=>assertFails(updateDoc(doc(db,'relatorios/own'),{...correction,correctionCount:2,finalizedAt:serverTimestamp()})));
 await check('correction needs next revision number',()=>assertFails(updateDoc(doc(db,'relatorios/own'),correction)));
 await check('can start own pending report',()=>assertSucceeds(updateDoc(doc(db,'relatorios/waiting'),{status:'confeccao',startedAt:serverTimestamp(),startedBy:'physio',updatedAt:serverTimestamp()})));
 await check('can finalize own report',()=>assertSucceeds(updateDoc(doc(db,'relatorios/waiting'),{status:'pronto',hd:'Teste',editedBy:'physio',updatedAt:serverTimestamp(),finalizedAt:serverTimestamp()})));
 await env.withSecurityRulesDisabled(c=>updateDoc(doc(c.firestore(),'profissionais/teste'),{active:false}));
 await check('inactivated account cannot correct',()=>assertFails(updateDoc(doc(db,'relatorios/own'),{...correction,correctionCount:2})));
 console.log(count+' report permission checks passed');
}finally{await env.cleanup()}
