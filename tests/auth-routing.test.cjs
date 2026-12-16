const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const source=fs.readFileSync(process.env.APFLOW_SOURCE||path.join(__dirname,'../script.js'),'utf8');
const routeCode=source.slice(source.indexOf('async function routeAuthenticatedUser'),source.indexOf('\nonAuthStateChanged(auth,user=>',source.indexOf('async function routeAuthenticatedUser')));
const loginStart=source.indexOf("loginForm.addEventListener('submit'");
const loginCode=source.slice(loginStart,source.indexOf('\nfunction generateProfessionalAccessCode',loginStart));
function setup(){
 let reads=0,opens=0,failOpen=false,missing=false,submitHandler;
 const user={uid:'test'},error={textContent:''},submit={textContent:'Entrar'},toggle={textContent:'👁'};
 const context=vm.createContext({
  authenticatedRoute:null,authenticatedWorkspaceUid:null,auth:{currentUser:user},loginScreen:{classList:{add(){}}},
  currentIndividualProfile:null,currentUserRole:'equipe',currentUserIsAdmin:false,
  document:{querySelector:()=>error,querySelectorAll:()=>[]},db:{},doc:()=>({}),
  getDoc:async()=>{reads++;return {exists:()=>!missing,data:()=>({role:'profissional',activated:true,professionalName:'Dr. Teste'})}},
  openIndividualAccess:async()=>{opens++;if(failOpen){failOpen=false;throw new TypeError('Simulated rendering error')}},
  revealApp:async()=>{},showLogin(){},console:{error(){}},setPersistence:async()=>{},browserLocalPersistence:'local',browserSessionPersistence:'session',firebaseMessage:()=> 'Invalid credentials',
  signInCompatible:async()=>({user}),FormData:class{get(key){return key==='remember'?true:'fictitious'}},
  loginForm:{querySelector:selector=>selector==='[type="submit"]'?submit:toggle,addEventListener:(_,handler)=>submitHandler=handler}
 });
 vm.runInContext(routeCode+';'+loginCode,context);
 return {context,user,error,submit,toggle,route:()=>context.routeAuthenticatedUser(user),failNextOpen(){failOpen=true},missingProfile(){missing=true},login:()=>submitHandler({preventDefault(){}}),get reads(){return reads},get opens(){return opens}};
}
(async()=>{
 const duplicate=setup();
 await Promise.all([duplicate.route(),duplicate.route()]);
 assert.equal(duplicate.reads,1);assert.equal(duplicate.opens,1,'Observer and submit must share one route');
 const retry=setup();retry.failNextOpen();
 assert.equal(await retry.route(),false);
 assert.match(retry.error.textContent,/login foi aceito/);assert.match(retry.error.textContent,/abrir a agenda/);
 assert.equal(retry.context.auth.currentUser.uid,'test','UI failure must preserve authentication');
 assert.equal(await retry.route(),true);assert.equal(retry.opens,2);
 const login=setup();await login.login();
 assert.equal(login.opens,1,'Login must explicitly open the workspace, even if no new auth event fires');
 assert.equal(login.toggle.textContent,'👁');assert.equal(login.submit.textContent,'Entrar');
 const missing=setup();missing.missingProfile();await missing.route();
 assert.match(missing.error.textContent,/cadastro ainda não foi vinculado/);
 console.log('Auth routing checks passed: duplicate events, render failure recovery, existing session, missing profile and submit targeting.');
})().catch(error=>{console.error(error);process.exitCode=1});
