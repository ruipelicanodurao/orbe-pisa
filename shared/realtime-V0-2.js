import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
const db = createClient('https://swrbofbmhcbkfljtfnio.supabase.co','sb_publishable_QNkOQUseQHafZoc7ra_Iuw_-lB9xcT3');
const operator='9a690c31-28bb-4b02-b753-08aff6307d1b', table='orbe_pisa_state';
const status=document.getElementById('status');
const info=text=>{if(status)status.textContent=text;else if(!connected)console.warn(text)};
let connected=false, ready=false, allowed=false, seen=-1, pending=Promise.resolve();
bus.onmessage=null;
function receive(row){if(!row||row.revision<=seen)return;const v=row.state;if(!v||![v.m,v.d,v.y].every(Number.isInteger)||v.m<0||v.m>4||v.d<0||v.d>2||v.y<0||v.y>2||typeof v.r!=='boolean'||typeof v.f!=='boolean'||!(v.g===null||Number.isInteger(v.g)&&v.g>=350&&v.g<=600)||v.r&&v.g===null)return;seen=row.revision;s={m:v.m,d:v.d,y:v.y,g:v.g,r:v.r,f:v.f};ready=true;}
async function refresh(){const {data,error}=await db.from(table).select('state,revision').eq('id',1).single();if(error){info('Estado indisponível: verifica a configuração do Supabase.');return}receive(data);if(panel)info(allowed?'Operador ligado.':'Inicia sessão para controlar.');}
send=a=>{if(!panel)return;if(!allowed||!ready||!connected){info('É necessário iniciar sessão e aguardar a ligação.');return}pending=pending.then(async()=>{if(!allowed||!connected)return;act(a);const next={...s};const {data,error}=await db.from(table).update({state:next}).eq('id',1).select('state,revision').single();if(error){seen=-1;await refresh();info('Não foi possível enviar o comando.');return}receive(data);}).catch(()=>info('Erro ao comunicar com o Supabase.'));};
if(panel){const form=document.getElementById('login');db.auth.onAuthStateChange((_event,session)=>{allowed=session?.user.id===operator;info(allowed?(connected&&ready?'Operador ligado.':'A ligar…'):'Inicia sessão com a conta de operador.');});form.addEventListener('submit',async e=>{e.preventDefault();const password=form.elements.password.value;form.elements.password.value='';const {error}=await db.auth.signInWithPassword({email:form.elements.email.value,password});if(error)info('Não foi possível iniciar sessão.');});document.getElementById('logout').onclick=async()=>{const {error}=await db.auth.signOut();if(error)info('Não foi possível terminar sessão.');};}
db.channel('orbe-pisa-state').on('postgres_changes',{event:'UPDATE',schema:'public',table,filter:'id=eq.1'},p=>receive(p.new)).subscribe(state=>{connected=state==='SUBSCRIBED';if(connected)void refresh();else info('Ligação Realtime indisponível.');});
void refresh();
