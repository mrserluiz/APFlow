import {painRegions} from '../patient-evolution.js';
import fs from 'node:fs';
import {initializeTestEnvironment,assertSucceeds,assertFails} from '@firebase/rules-unit-testing';
import {doc,setDoc,getDoc,getDocs,collection,query,where,updateDoc,deleteDoc,serverTimestamp} from 'firebase/firestore';
const env=await initializeTestEnvironment({projectId:'demo-apflow-evolution',firestore:{rules:fs.readFileSync(new URL('../firestore.rules',import.meta.url),'utf8'),host:'127.0.0.1',port:8089}});
const row={appointmentId:'a1',patientKey:'id:p1',patientName:'Paciente fictício',patientCode:'001',professional:'Fisio',date:'2026-12-16',text:'Evolução fictícia.',eva:0,painRegions:['joelho-e'],painNotes:'',correctionOf:'',authorUid:'u1',authorName:'Fisioterapeuta',createdAt:serverTimestamp()};
await env.withSecurityRulesDisabled(async ctx=>{const db=ctx.firestore();for(const [path,data] of Object.entries({
 'usuarios/u1':{role:'profissional',activated:true,professionalId:'f1',professionalName:'Fisio',professionalNames:['Fisio','Pilates'],agendaIdsByName:{Fisio:'f1',Pilates:'f2'}},
 'usuarios/u2':{role:'profissional',activated:true,professionalId:'f3',professionalName:'Massagem'},
 'usuarios/doctor':{role:'medico'},'usuarios/desk':{role:'atendente'},'usuarios/admin':{role:'admin'},
 'profissionais/f1':{active:true},'profissionais/f2':{active:true},'profissionais/f3':{active:true},'acessosProfissionais/f1':{uid:'u1'},'acessosProfissionais/f3':{uid:'u2'},
 'agendamentos/a1':{patient:'Paciente fictício',patientId:'p1',code:'001',professional:'Fisio',date:'2026-12-16'},
 'agendamentos/a2':{patient:'Paciente fictício',patientId:'p1',code:'001',professional:'Pilates',date:'2026-12-16'},
 'agendamentos/a3':{patient:'Outro',patientId:'p2',code:'002',professional:'Massagem',date:'2026-12-16'},
 'agendamentos/locked':{locked:true,professional:'Fisio',date:'2026-12-16'},
 'agendamentos/cancelled':{patient:'Paciente fictício',patientId:'p1',code:'001',professional:'Fisio',date:'2026-12-16',cancelled:true}
 }))await setDoc(doc(db,path),data)});
try{
 const db=env.authenticatedContext('u1').firestore(),ref=doc(db,'evolucoesPacientes/id:p1/registros/e1');
 await assertSucceeds(setDoc(ref,row));
 await assertSucceeds(getDocs(query(collection(db,'evolucoesPacientes/id:p1/registros'),where('professional','in',['Fisio','Pilates']))));
 await assertFails(getDocs(collection(db,'evolucoesPacientes/id:p1/registros')));
 await assertFails(getDoc(doc(env.authenticatedContext('u2').firestore(),ref.path)));
 await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(),ref.path)));
 await assertFails(getDoc(doc(env.authenticatedContext('desk').firestore(),ref.path)));
 await assertSucceeds(getDoc(doc(env.authenticatedContext('doctor').firestore(),ref.path)));
 const write=patch=>setDoc(doc(db,'evolucoesPacientes/id:p1/registros/bad'),{...row,...patch});
 for(const patch of [{authorUid:'u2'},{eva:11},{eva:-1},{eva:1.5},{patientKey:'id:p2'},{patientName:'Outro'},{professional:'Massagem'},{date:'2026-12-17'},{appointmentId:'a3'},{appointmentId:'locked'},{appointmentId:'cancelled'},{text:''},{painRegions:['invalid']},{createdAt:'now'},{demo:true}])await assertFails(write(patch));
 await assertFails(setDoc(doc(db,'evolucoesPacientes/id:p2/registros/spoof'),row));
 await assertFails(updateDoc(ref,{text:'Apagar anterior'}));await assertFails(deleteDoc(ref));
 await assertSucceeds(setDoc(doc(db,'evolucoesPacientes/id:p1/registros/correction'),{...row,text:'Complemento',correctionOf:'e1'}));
 await assertSucceeds(setDoc(doc(db,'evolucoesPacientes/id:p1/registros/pilates'),{...row,appointmentId:'a2',professional:'Pilates'}));
 await assertFails(setDoc(doc(db,'evolucoesPacientes/id:p1/registros/wrongCorrection'),{...row,appointmentId:'a2',professional:'Pilates',correctionOf:'e1'}));
 await assertFails(setDoc(doc(env.authenticatedContext('desk').firestore(),'evolucoesPacientes/id:p1/registros/desk'),{...row,authorUid:'desk'}));
 await assertFails(updateDoc(doc(env.authenticatedContext('admin').firestore(),ref.path),{text:'Alterar original'}));
 const ids=['cabeca','pescoco','ombro-d','ombro-e','braco-d','braco-e','antebraco-d','antebraco-e','mao-d','mao-e','torax-d','torax-e','abdome','pelve','dorsal-d','dorsal-e','lombar','gluteo-d','gluteo-e','coxa-d','coxa-e','joelho-d','joelho-e','perna-d','perna-e','panturrilha-d','panturrilha-e','pe-d','pe-e'];
 await assertSucceeds(setDoc(doc(db,'evolucoesPacientes/id:p1/registros/map'),{...row,kind:'body-map',text:'',eva:null,painRegions:ids,painDetails:JSON.stringify(Object.fromEntries(ids.map(id=>[id,'Dor localizada de demonstração.'])))}));
 await assertSucceeds(setDoc(doc(db,'evolucoesPacientes/id:p1/registros/editedMap'),{...row,kind:'body-map',text:'',eva:null,painDetails:JSON.stringify({'joelho-e':'Descrição editada'}),correctionOf:'map'}));
 for(const painDetails of [42,{},'a'.repeat(120001)])await assertFails(write({kind:'body-map',text:'',eva:null,painDetails}));
 await assertFails(write({kind:'evolution',text:'',eva:0}));await assertFails(write({kind:'unknown'}));
 await assertSucceeds(setDoc(doc(db,'evolucoesPacientes/id:p1/registros/distinctSides'),{...row,kind:'body-map',text:'',eva:null,painRegions:['front-joelho-e','back-joelho-e'],painDetails:JSON.stringify({'front-joelho-e':'Dor anterior','back-joelho-e':'Dor posterior distinta'})}));
 await assertFails(write({painRegions:['sideways-joelho-e']}));
 await assertSucceeds(setDoc(doc(db,'evolucoesPacientes/id:p1/registros/allFaces'),{...row,kind:'body-map',text:'',eva:null,painRegions:painRegions.map(r=>r[0]),painDetails:JSON.stringify(Object.fromEntries(painRegions.map(r=>[r[0],'x'.repeat(2000)])))}));
 console.log('Evolution permission checks passed, including 29 region descriptions, map-only records, editable map revisions and invalid per-region data.');
}finally{await env.cleanup()}

