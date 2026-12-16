const {JSDOM}=require('jsdom'),fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(require('node:path').join(__dirname,'../script.js'),'utf8'),dom=new JSDOM('<body><div class="user-area"><strong>Teste</strong></div></body>');
const profile={role:'profissional',activated:true,professionalId:'pfH7MGmMNMiQbd52XtNM',professionalName:'Dr.Teste'},uid='demo-evolution';let services,writes=0;const storage=new Map();
const ctx=vm.createContext({document:dom.window.document,console,Date,JSON,crypto:require('node:crypto').webcrypto,auth:{currentUser:{uid}},currentIndividualProfile:profile,individualDemoSession:null,currentUserIsAdmin:false,adminFunctionsEnabled:false,normalizedRole:()=>ctx.role||'profissional',individualProfessionalNames:p=>p.professionalNames||[p.professionalName],localStorage:{setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k)||null},dateKey:d=>d.toISOString().slice(0,10),confirm:()=>true,showToast:()=>{},openPatientEvolution:async(a,s)=>{services=s},addDoc:()=>{writes++;throw Error('Production writes forbidden')},collection:()=>{writes++;throw Error('Production query forbidden')}});
vm.runInContext(source.slice(source.indexOf('function isIndividualDemoProfile'),source.indexOf('function findIndividualDemoReport')),ctx);
vm.runInContext(source.slice(source.indexOf('function canOpenPatientEvolution'),source.indexOf('function normalizedRole')),ctx);
(async()=>{
 const session=ctx.createIndividualDemoSession({uid},profile,'2026-12-16');ctx.individualDemoSession=session;const a=session.appointments.find(a=>a.patient);
 assert.equal(ctx.canOpenPatientEvolution(a),true);assert.equal(ctx.canOpenPatientEvolution({...a,professional:'Another agenda'}),false);ctx.role='atendente';assert.equal(ctx.canOpenPatientEvolution(a),false);ctx.role='profissional';
 await ctx.showPatientEvolution(a);assert.equal(services.demo,true);const data={appointmentId:a.id,patientKey:'id:'+a.patientId,patientName:a.patient,patientCode:a.code,professional:a.professional,date:a.date,text:'Evolução de demonstração',eva:3,painRegions:[],painNotes:'',correctionOf:''};
 const saved=await services.save(data);assert.equal(saved.demo,true);assert.equal((await services.load(data.patientKey)).length,1);assert.equal(writes,0);
 assert.equal(ctx.createIndividualDemoSession({uid},profile,'2026-12-16').evolutions.length,1,'Reopen preserves demo evolutions');
 session.clear();assert.equal(session.evolutions.length,0);assert.equal(session.appointments.length,0);session.reset();assert.equal(session.evolutions.length,0);assert.equal(writes,0);
 ctx.auth.currentUser=null;await assert.rejects(services.save(data));assert.equal(writes,0);
 console.log('Evolution integration passed: professional scope, demo local save/reload/clear/reset, stale session and zero production calls.');
})().catch(error=>{console.error(error);process.exitCode=1});
