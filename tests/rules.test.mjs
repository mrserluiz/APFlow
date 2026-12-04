import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {initializeTestEnvironment,assertFails,assertSucceeds} from '@firebase/rules-unit-testing';
import {doc,getDoc,getDocs,collection,query,where,setDoc,updateDoc,runTransaction,serverTimestamp,Timestamp,writeBatch} from 'firebase/firestore';
const env=await initializeTestEnvironment({projectId:'demo-apflow-invites',firestore:{host:'127.0.0.1',port:8089,rules:readFileSync(new URL('../firestore.rules',import.meta.url),'utf8')}});
const source=readFileSync(new URL('../script.js',import.meta.url),'utf8');
const body=source.slice(source.indexOf('async function redeemProfessionalInvite'),source.indexOf("\nregisterForm.addEventListener",source.indexOf('async function redeemProfessionalInvite')));
const hashText=async text=>createHash('sha256').update(text).digest('hex');
const normalizeEmail=email=>String(email||'').trim().toLowerCase();
const factory=new Function('db','hashText','normalizeEmail','runTransaction','doc','serverTimestamp',body+';return redeemProfessionalInvite;');
const make=db=>factory(db,hashText,normalizeEmail,runTransaction,doc,serverTimestamp);
const email='professional@example.test',uid='professional-1',id='alan';
const hash=await hashText('012345');
const generatorBody=source.slice(source.indexOf('function generateProfessionalAccessCode'),source.indexOf('async function redeemProfessionalInvite'));
const generate=new Function('crypto',generatorBody+';return generateProfessionalAccessCode;')({getRandomValues(bytes){bytes.set([250,251,255,0,1,2,3,4,5]);return bytes;}});
assert.equal(generate(),'012345','Generator must preserve leading zeroes and reject biased samples');
const user={uid,email};
let n=0;
async function test(name,fn){await fn();console.log('PASS',++n,name);}
async function seed(overrides={}){
 await env.clearFirestore();
 await env.withSecurityRulesDisabled(async context=>{
  const db=context.firestore();
  await setDoc(doc(db,'usuarios/admin'),{role:'admin',name:'Admin'});
  await setDoc(doc(db,'profissionais',id),{name:'Dr. Alan',active:true});
  await setDoc(doc(db,'convitesProfissionais',hash),{professionalId:id,professionalName:'Dr. Alan',status:'pendente',expiresAt:Timestamp.fromMillis(Date.now()+43200000),...overrides});
  await setDoc(doc(db,'acessosProfissionais',id),{inviteHash:hash});
  await setDoc(doc(db,'agendamentos/own'),{professional:'Dr. Alan',date:'2026-12-04',patient:'Teste'});
  await setDoc(doc(db,'agendamentos/other'),{professional:'Outra pessoa',date:'2026-12-04',patient:'Teste 2'});
  await setDoc(doc(db,'relatorios/own'),{therapist:'Dr. Alan',status:'aguardando',patient:'Teste'});
  await setDoc(doc(db,'relatorios/other'),{therapist:'Outra pessoa',status:'aguardando',patient:'Teste 2'});
 });
}
const db=env.authenticatedContext(uid,{email}).firestore();
const redeem=()=>make(db)(user,'012345','Profissional','profissional');
try{
 await seed();
 await test('valid code links existing professional ID and email',async()=>{
  const profile=await assertSucceeds(redeem());
  if(profile.professionalId!==id||profile.role!=='profissional'||!profile.activated)throw Error('Invalid profile');
 });
 await test('own appointments and reports can be read',async()=>{
  await assertSucceeds(getDocs(query(collection(db,'agendamentos'),where('professional','==','Dr. Alan'),where('date','==','2026-12-04'))));
  await assertSucceeds(getDocs(query(collection(db,'relatorios'),where('therapist','==','Dr. Alan'))));
 });
 await test('other professional data and unrestricted queries are denied',async()=>{
  await assertFails(getDoc(doc(db,'agendamentos/other')));
  await assertFails(getDoc(doc(db,'relatorios/other')));
  await assertFails(getDocs(collection(db,'agendamentos')));
  await assertFails(getDocs(collection(db,'convitesProfissionais')));
 });
 await test('cannot promote own account or change professional',async()=>{
  await assertFails(updateDoc(doc(db,'usuarios',uid),{role:'admin'}));
  await assertFails(updateDoc(doc(db,'usuarios',uid),{professionalName:'Outra pessoa'}));
 });
 await test('same code cannot be reused',()=>assert.rejects(redeem()));
 await seed();
 await test('email is chosen by the professional during signup',async()=>{
  const chosenEmail='chosen@example.test';
  const profile=await assertSucceeds(make(env.authenticatedContext('chosen',{email:chosenEmail}).firestore())({uid:'chosen',email:chosenEmail},'012345','Chosen','chosen'));
  assert.equal(profile.email,chosenEmail);
 });
 await seed({expiresAt:Timestamp.fromMillis(Date.now()-1000)});
 await test('expired code denied',()=>assertFails(redeem()));
 await seed();
 await env.withSecurityRulesDisabled(c=>setDoc(doc(c.firestore(),'acessosProfissionais',id),{inviteHash:'new-code'}));
 await test('replaced code denied',()=>assertFails(redeem()));
 await seed();
 await test('unlinked user cannot read access pointers or discover code hashes',()=>assertFails(getDoc(doc(db,'acessosProfissionais',id))));
 await test('invalid code cannot read invitation',()=>assertFails(getDoc(doc(db,'convitesProfissionais','invalid'))));
 await test('profile creation without consuming invite denied',()=>assertFails(setDoc(doc(db,'usuarios',uid),{name:'X',username:'x',email,recoveryEmail:email,role:'profissional',activated:true,professionalId:id,professionalName:'Dr. Alan',inviteHash:hash,createdAt:serverTimestamp()})));
 await test('self-created admin denied',()=>assertFails(setDoc(doc(db,'usuarios',uid),{role:'admin',username:'admin'})));
 await test('unauthenticated access denied',()=>assertFails(getDoc(doc(env.unauthenticatedContext().firestore(),'convitesProfissionais',hash))));
 await test('forged role in otherwise atomic claim denied',async()=>{
  const batch=writeBatch(db);
  batch.set(doc(db,'usuarios',uid),{name:'X',username:'x',email,recoveryEmail:email,role:'admin',activated:true,professionalId:id,professionalName:'Dr. Alan',inviteHash:hash,createdAt:serverTimestamp()});
  batch.update(doc(db,'convitesProfissionais',hash),{status:'utilizado',usedBy:uid,usedAt:serverTimestamp()});
  batch.update(doc(db,'acessosProfissionais',id),{uid});
  await assertFails(batch.commit());
 });
 await seed();
 await test('two concurrent claimants cannot both link the same ficha',async()=>{
  const otherDb=env.authenticatedContext('second',{email}).firestore();
  const results=await Promise.allSettled([redeem(),make(otherDb)({uid:'second',email},'012345','Second','second')]);
  if(results.filter(r=>r.status==='fulfilled').length!==1)throw Error('Expected exactly one winner');
 });
 await seed();
 await redeem();
 await env.withSecurityRulesDisabled(c=>updateDoc(doc(c.firestore(),'profissionais',id),{active:false}));
 await test('inactivation revokes professional access',()=>assertFails(getDoc(doc(db,'agendamentos/own'))));
 console.log(n+' integration checks passed');
}finally{await env.cleanup();}
