import {readFileSync} from 'node:fs';
import {initializeTestEnvironment,assertFails,assertSucceeds} from '@firebase/rules-unit-testing';
import {doc,setDoc,updateDoc,getDoc,getDocs,collection,query,where,serverTimestamp} from 'firebase/firestore';
const env=await initializeTestEnvironment({projectId:'demo-apflow-multi',firestore:{host:'127.0.0.1',port:8089,rules:readFileSync(new URL('../firestore.rules',import.meta.url),'utf8')}});
const db=env.authenticatedContext('physio',{email:'physio@example.test'}).firestore();
const names=['Fisio Teste','Pilates Teste','Massagem Teste'],ids=['fisio','pilates','massagem'];
await env.withSecurityRulesDisabled(async context=>{
 const db=context.firestore();
 await setDoc(doc(db,'usuarios/physio'),{role:'profissional',activated:true,professionalId:'fisio',professionalName:names[0],professionalNames:names,agendaIdsByName:Object.fromEntries(names.map((name,i)=>[name,ids[i]]))});
 await setDoc(doc(db,'acessosProfissionais/fisio'),{uid:'physio'});
 for(let index=0;index<3;index++){
  await setDoc(doc(db,'profissionais',ids[index]),{name:names[index],active:true});
  await setDoc(doc(db,'agendamentos',ids[index]),{professional:names[index],date:'2026-12-16'});
  await setDoc(doc(db,'relatorios',ids[index]),{therapist:names[index],patient:'Fictício',status:'confeccao'});
 }
 await setDoc(doc(db,'agendamentos/other'),{professional:'Não atribuído'});
 await setDoc(doc(db,'relatorios/other'),{therapist:'Não atribuído',status:'confeccao'});
});
let checks=0;async function check(name,fn){await fn();console.log('PASS',++checks,name)}
try{
 await check('read all assigned agendas in one query',()=>assertSucceeds(getDocs(query(collection(db,'agendamentos'),where('professional','in',names)))));
 await check('read all assigned reports',()=>assertSucceeds(getDocs(query(collection(db,'relatorios'),where('therapist','in',names)))));
 await check('unassigned agenda denied',()=>assertFails(getDoc(doc(db,'agendamentos/other'))));
 await check('unassigned report denied',()=>assertFails(getDoc(doc(db,'relatorios/other'))));
 await check('mixed authorized and unauthorized query denied',()=>assertFails(getDocs(query(collection(db,'agendamentos'),where('professional','in',[names[0],'Não atribuído'])))));
 await check('cannot self-assign agendas',()=>assertFails(updateDoc(doc(db,'usuarios/physio'),{professionalNames:[...names,'Não atribuído']})));
 await check('edit assigned Pilates report',()=>assertSucceeds(updateDoc(doc(db,'relatorios/pilates'),{hd:'Fictício',editedBy:'physio',updatedAt:serverTimestamp()})));
 await check('cannot edit unassigned report',()=>assertFails(updateDoc(doc(db,'relatorios/other'),{hd:'Fictício',editedBy:'physio',updatedAt:serverTimestamp()})));
 await env.withSecurityRulesDisabled(c=>updateDoc(doc(c.firestore(),'profissionais/pilates'),{active:false}));
 await check('inactive agenda denied',()=>assertFails(getDoc(doc(db,'agendamentos/pilates'))));
 await check('other assigned agendas remain available',()=>assertSucceeds(getDoc(doc(db,'agendamentos/fisio'))));
 await env.withSecurityRulesDisabled(c=>updateDoc(doc(c.firestore(),'usuarios/physio'),{professionalNames:[names[0]]}));
 await check('removed assignment denied',()=>assertFails(getDoc(doc(db,'agendamentos/massagem'))));
 await env.withSecurityRulesDisabled(c=>setDoc(doc(c.firestore(),'usuarios/physio'),{role:'profissional',activated:true,professionalId:'fisio',professionalName:names[0]}));
 await check('legacy single-agenda profiles remain compatible',()=>assertSucceeds(getDoc(doc(db,'agendamentos/fisio'))));
 console.log(checks+' multi-agenda permission checks passed');
}finally{await env.cleanup()}
