import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve('vite/package.json'))('esbuild');

test('20 learner registrations preserve Student IDs across Google/email login and return both lesson balances', async () => {
  const output = await build({entryPoints:['api/student-profile.ts'],bundle:true,write:false,platform:'node',format:'cjs',packages:'external'});
  const module={exports:{}};
  new Function('require','module','exports',output.outputFiles[0].text)(require,module,module.exports);
  const handler=module.exports.default;
  const originalFetch=globalThis.fetch;
  const keys=['VITE_SUPABASE_URL','VITE_SUPABASE_ANON_KEY','SUPABASE_SERVICE_ROLE_KEY'];
  const original=Object.fromEntries(keys.map(key=>[key,process.env[key]]));
  const records=[];
  let learner=0,provider='google';
  const json=body=>new Response(JSON.stringify(body),{status:200,headers:{'content-type':'application/json'}});
  try {
    process.env.VITE_SUPABASE_URL='https://registration.example.invalid';
    process.env.VITE_SUPABASE_ANON_KEY='test-anon';
    process.env.SUPABASE_SERVICE_ROLE_KEY='test-service';
    globalThis.fetch=async(input,options={})=>{
      const url=new URL(String(input));
      if(url.pathname==='/auth/v1/user') return json({id:`auth-${learner}`,email:`learner${learner}@example.com`,app_metadata:{provider},user_metadata:{name:'Learner'}});
      if(url.pathname==='/rest/v1/students') {
        const method=options.method||'GET';
        const matches=row=>['id','auth_user_id','student_id','email'].every(key=>!url.searchParams.has(key)||row[key]===url.searchParams.get(key).slice(3));
        if(method==='GET') return json(records.filter(matches));
        const body=JSON.parse(options.body);
        if(method==='POST') { const row={...body,id:`record-${learner}`,created_at:new Date().toISOString()};records.push(row);return json(row); }
        if(method==='PATCH') {const row=records.find(matches);Object.assign(row,body);return json(row);}
      }
      if(url.pathname==='/rest/v1/lesson_packages') return json(['japanese','english'].map(kind=>({lesson_kind:kind,lesson_menu_id:kind+'-50',package_label:kind,currency:kind==='japanese'?'USD':'JPY',unit_price:28,purchased_lessons:kind==='japanese'?15:8,remaining_lessons:kind==='japanese'?15:8,purchased_at:new Date().toISOString()})));
      if(url.pathname==='/rest/v1/bookings') return json([]);
      throw Error('Unexpected registration test route');
    };
    const call=async()=>{
      let code,body;
      await handler({method:'POST',headers:{authorization:'Bearer test-token'},body:{}},{setHeader(){},status(value){code=value;return{json(value){body=value;}};}});
      assert.equal(code,200);
      return body.profile;
    };
    for(learner=0;learner<20;learner++) {
      provider=learner%2?'google':'email';
      const first=await call();
      provider=provider==='google'?'email':'google';
      const second=await call();
      assert.equal(first.studentId,second.studentId);
      assert.equal(second.sync.purchasedLessons,23);
      assert.equal(second.sync.remainingLessons,23);
      assert.equal(second.sync.balanceMatches,true);
      assert.deepEqual(second.lessonCredits.map(x=>x.lessonKind),['japanese','english']);
    }
    assert.equal(records.length,20);
    assert.equal(new Set(records.map(x=>x.student_id)).size,20);
  } finally {
    globalThis.fetch=originalFetch;
    for(const key of keys) { if(original[key]===undefined)delete process.env[key];else process.env[key]=original[key]; }
  }
});
