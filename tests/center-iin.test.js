import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { webcrypto } from 'node:crypto';
import { test } from 'node:test';
const source=readFileSync(new URL('../supabase/functions/qadam-center-parent/index.ts',import.meta.url),'utf8');
const center='1f0eff71-3632-4bf6-a57e-b2f524c13195';
const enrollment={action:'enroll',center_id:center,iin:'000000000001',guardian_name:'Тест ата-ана',guardian_phone:'+70000000001',child:{name:'Тест бала',birth_date:'2020-03-10',diagnosis:'Диагноз жоқ / Диагноза нет',home_language:'Қазақша',meaningful_words:'11-30 сөз / 11-30 слов'}};
function endpoint({unauthorized=false,duplicate=false,badPassword=false,limited=false}={}){
  let handler;const calls=[];
  const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json'}});
  const fetch=async(url,options={})=>{
    const path=new URL(url).pathname;calls.push({path,method:options.method||'GET',body:options.body?JSON.parse(options.body):null});
    if(path==='/auth/v1/user')return json({id:'staff',app_metadata:{}},unauthorized?401:200);
    if(path.endsWith('/center_staff'))return json([{user_id:'staff',role:'specialist'}]);
    if(path.endsWith('/child_iin_hash'))return json('a'.repeat(64));
    if(path.endsWith('/child_login_accounts')&&!options.method)return json(duplicate?[{child_id:'child',parent_id:'parent'}]:[]);
    if(path.endsWith('/child_login_allow'))return json(!limited);
    if(path.endsWith('/token'))return json({user:{id:'parent',app_metadata:{role:'parent',center_parent:true}}},badPassword?400:200);
    if(path==='/auth/v1/admin/users')return json({id:'parent'});
    if(path.endsWith('/children'))return json([{id:'child'}]);
    if(['child_login_accounts','center_students','center_guardians','center_specialist_students','child_login_reset'].some(table=>path.endsWith('/'+table)))return json([]);
    throw Error('Unexpected request: '+path);
  };
  runInNewContext(source,{Deno:{env:{get:key=>key==='SUPABASE_URL'?'https://test.invalid':'test-key'},serve:fn=>handler=fn},fetch,Response,Request,crypto:webcrypto,Intl,console});
  return {calls,request:body=>handler(new Request('https://test.invalid/function',{method:'POST',headers:{Authorization:'Bearer test-actor','Content-Type':'application/json'},body:JSON.stringify(body)}))};
}
test('staff can enroll a 12-digit identifier even when its checksum is wrong',async()=>{
  const api=endpoint();const response=await api.request(enrollment);assert.equal(response.status,200);assert.equal((await response.json()).parent_login,'000000000001');assert.ok(api.calls.some(call=>call.path.endsWith('/center_specialist_students')&&call.body.specialist_id==='staff'));
});
test('parents can sign in with the same non-checksummed identifier and their password',async()=>{
  const api=endpoint({duplicate:true});const response=await api.request({action:'login',iin:'000000000001',password:'test-password'});assert.equal(response.status,200);assert.equal((await response.json()).user.id,'parent');
});
test('identifier relaxation does not bypass staff authorization or uniqueness',async()=>{
  for(const [options,status] of [[{unauthorized:true},403],[{duplicate:true},409]]){const api=endpoint(options);assert.equal((await api.request(enrollment)).status,status);assert.equal(api.calls.some(call=>call.path==='/auth/v1/admin/users'),false);}
});
test('malformed identifiers stay rejected and password/rate limits remain enforced',async()=>{
  for(const iin of ['123','0000000000000','00000000000x'])assert.equal((await endpoint().request({...enrollment,iin})).status,400);
  for(const [options,status] of [[{duplicate:true,badPassword:true},401],[{duplicate:true,limited:true},429]])assert.equal((await endpoint(options).request({action:'login',iin:'000000000001',password:'wrong-password'})).status,status);
});
