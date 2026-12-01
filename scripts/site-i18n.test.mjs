import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve('vite/package.json'))('esbuild');
async function load(entry) {
  const { outputFiles } = await build({ entryPoints:[entry], bundle:true, write:false, platform:'node',format:'cjs',packages:'external',define:{'import.meta.env':'{}'} });
  const module={exports:{}};
  new Function('require','module','exports',outputFiles[0].text)(require,module,module.exports);
  return module.exports;
}
const { services } = await load('src/data/services.ts');
const { localizeService, serviceTranslations } = await load('src/data/servicesLocalized.ts');
test('every service has both translations while URLs, categories and assets stay stable', () => {
  assert.deepEqual(Object.keys(serviceTranslations).sort(), services.map(s=>s.slug).sort());
  for(const service of services) for(const language of ['en','zh-Hant']) {
    const copy=localizeService(service,language);
    for(const key of ['slug','category','image','externalUrl']) assert.equal(copy[key],service[key]);
    for(const key of ['title','summary','catchCopy']) assert.ok(copy[key].length>0,service.slug+'/'+key);
    for(const key of ['overview','availableFor','notes']) assert.ok(copy[key].length>0,service.slug+'/'+key);
    assert.notEqual(copy.title,service.title);
    assert.equal(localizeService(service,'ja'),service);
    assert.equal(copy.price,service.price===''?'':serviceTranslations[service.slug][language].price);
  }
});
test('tarot price, reply deadlines and scope are explicit in both translations',async()=>{
  const {tarotTermsLocalized:t}=await load('src/data/tarotTermsLocalized.ts');
  assert.equal(t.en.email.length,3);
  assert.equal(t['zh-Hant'].email.length,3);
  assert.match(JSON.stringify(t.en),/3,500/);
  assert.match(JSON.stringify(t['zh-Hant']),/3,500/);
  assert.match(JSON.stringify(t.en),/seven calendar days/);
  assert.match(JSON.stringify(t['zh-Hant']),/7天/);
});
test('static Japanese labels in the target UI have translation entries',async()=>{
  const ts=require('typescript');
  const {readFile}=await import('node:fs/promises');
  const {uiRows}=await load('src/data/siteUi.ts');
  const words=new Set(uiRows.map(r=>r[0]));
  const files=['src/pages/ContactPage.tsx','src/pages/ServicesPage.tsx','src/pages/ServiceDetailPage.tsx','src/components/LifeCareerPlans.tsx'];
  for(const file of files){
    const source=ts.createSourceFile(file,await readFile(file,'utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
    const scan=node=>{if(ts.isJsxText(node)&&/[ぁ-んァ-ン一-龯]/u.test(node.text)) assert.fail('Untranslated JSX text: '+file+': '+node.text.trim());if(ts.isCallExpression(node)&&node.expression.getText(source)==='t'&&ts.isStringLiteral(node.arguments[0]))assert.ok(words.has(node.arguments[0].text),'Missing UI translation: '+node.arguments[0].text);ts.forEachChild(node,scan);};scan(source);
  }
});
