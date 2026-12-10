import test from 'node:test';
import assert from 'node:assert/strict';
import { CONTENT_CATEGORIES, CONTENT_PROVIDER_ORDER, promptErrors, validateContent, contentUrl, mendImagePromptBoilerplate } from '../src/lib/match-content.js';
import { resolveChain } from '../src/lib/llm.js';
import { compositionProps } from '../video-render/contract/edit-plan.js';

const env = { AGNES_API_KEY:'e', MISTRAL_API_KEY:'b', WORKERS_AI_API_KEY:'c', CLOUDFLARE_ACCOUNT_ID:'d', SCRIPT_PROVIDER_ORDER:CONTENT_PROVIDER_ORDER };
test('content and analysis share the three-provider priority',()=>{
  const chain=resolveChain(env,console,{orderVar:'SCRIPT_PROVIDER_ORDER'});
  assert.deepEqual(chain.map(p=>p.model),['agnes-3.0-flash','ministral-8b-2512','@cf/zai-org/glm-4.7-flash']);
  assert.equal(resolveChain(env)[0].id,'AGNES');
});
const KIND_HINT = {
  'ball-duel-in-the-air': 'An aerial ball duel with the ball in the air.',
  'stadium': 'Stadium, flags and team crests.',
  'supporters': 'Supporters, fans and crowd of both sides.',
  'goalkeeper-save': 'The goalkeeper denies the shot with a flying save.',
  'free-kick': 'A direct free kick over the defensive wall.',
  'corner-kick': 'A corner kick lands in the crowded area.',
  'dribble': 'A winger dribbles past a rival defender.',
  'tackle': 'A clean tackle challenge wins the ball.',
  'celebration': 'The players celebrate the goal with raised arms.',
  'floodlights': 'The floodlights light the night stadium.',
};
function images(){return{version:1,category:'image-prompts',matchId:'alpha-beta',home:'Alpha',away:'Beta',prompts:CONTENT_CATEGORIES['image-prompts'].kinds.map((kind,i)=>({n:i+1,kind,title:kind,prompt:`Referential photorealistic illustration of Alpha and Beta football teams interacting in realistic uniforms, vertical 9:16. ${kind} ${'Natural lighting, realistic anatomy and team colours, context only. '.repeat(3)} ${KIND_HINT[kind] ?? ''}`}))};}
test('image contract requires exactly twelve ordered scenes, both teams and stadium identity',()=>{
  const data=images();assert.ok(validateContent(data,data.category,data.matchId));
  data.prompts[3].prompt=data.prompts[3].prompt.replace('flags','banners');assert.ok(promptErrors(data).some(e=>e.includes('presentación')));
  data.prompts[0].prompt=data.prompts[0].prompt.replace('Beta','Gamma');assert.ok(promptErrors(data).some(e=>e.includes('ambos equipos')));
  data.prompts.pop();assert.ok(promptErrors(data).some(e=>e.includes('12')));
});
test('repository audit validates archived four-scene banks while generation still requires twelve', () => {
  const full = images();
  const archived = { ...full, competition: 'laliga', kickoff: '2026-10-24T14:00:00Z',
    generatedAt: '2026-10-23T05:08:14Z', prompts: full.prompts.slice(0, 4) };
  const audit = { allowArchivedImagePrompts: true };
  const valid = (data, options) => validateContent(data, data.category, data.matchId, options);
  assert.equal(valid(archived, audit), true);
  assert.equal(valid(archived), false);
  assert.equal(valid({ ...archived, generatedAt: '2026-11-10T00:00:00Z' }, audit), false);
  assert.equal(valid({ ...archived, kickoff: '2026-11-10T20:00:00Z' }, audit), false);
  const supporters = { ...full.prompts[4], n: 3 };
  assert.equal(valid({ ...archived, prompts: [archived.prompts[0], archived.prompts[1], supporters, archived.prompts[3]] }, audit), true);
  assert.equal(valid({ ...archived, prompts: archived.prompts.map((row, i) => i === 0 ? { ...row, prompt: 'invalid' } : row) }, audit), false);
});

test('supporters scene requires crowd identity words',()=>{
  const data=images();
  data.prompts[4].prompt=data.prompts[4].prompt.replace(/Supporters, fans and crowd of both sides./,'').replace(/supporters/,'');
  data.prompts[4].prompt=data.prompts[4].prompt.replace(/football teams interacting/g,'players in play');
  assert.ok(promptErrors(data).every(e=>!e.includes('escena incorrecta')));
  assert.ok(promptErrors(data).some(e=>e.includes('hinchada')));
});

test('mechanical appendix restores pack-critical words on degenerate drafts',()=>{
  const kinds=CONTENT_CATEGORIES['image-prompts'].kinds;
  const rows=kinds.map((kind,i)=>({n:i+1,kind,title:kind,prompt:mendImagePromptBoilerplate(`Row ${i} scene description of the match.`,{home:'España',away:'Chequia',kind})}));
  assert.deepEqual(promptErrors({prompts:rows},{category:'image-prompts',home:'España',away:'Chequia'}),[]);
  const restored=mendImagePromptBoilerplate('A wide shot with no ratio marker.',{home:'Alpha',away:'Beta',kind:'stadium'});
  assert.ok(restored.includes('vertical 9:16')&&restored.includes('Alpha')&&restored.includes('flags')&&restored.includes('crest'));
});
test('mechanical appendix states the authoritative kits',()=>{
  const text=mendImagePromptBoilerplate('A scene.',{home:'Real Madrid CF',away:'Deportivo Alavés',kind:'ball-duel'});
  assert.ok(text.includes('Authoritative kits: Real Madrid CF wearing a white shirt with blue trim; Deportivo Alavés wearing a blue and white vertically striped shirt.'));
  const twice=mendImagePromptBoilerplate(text,{home:'Real Madrid CF',away:'Deportivo Alavés',kind:'ball-duel'});
  assert.equal(twice.match(/Authoritative kits:/g).length,1);
});
test('clip adapter preserves verified ranges and accepts legacy plan version 3', () => {
  const input={frames:270,photos:[],clips:[{src:'clip.mp4',width:720,height:1280,duration:6}],words:[{word:'Datos',start:0,end:1}],plan:{version:3,scenes:[{start:0,end:6,layers:[],clips:[{clip:0,offset:1,duration:4}]}]}};
  assert.equal(compositionProps(input).plan.scenes[0].clips[0].offset,1);
  input.plan.scenes[0].clips[0].offset=5;
  assert.throws(()=>compositionProps(input),/recorte/);
  assert.equal(contentUrl('alpha-beta','scripts',true),'/partido/alpha-beta/scripts.json');
});


test('retired motion category has no route or public contract', () => {
  assert.equal(CONTENT_CATEGORIES['motion-prompts'], undefined);
  assert.throws(() => contentUrl('alpha-beta', 'motion-prompts'), /desconocida/);
  assert.equal(validateContent({ category: 'motion-prompts' }, 'motion-prompts', 'alpha-beta'), false);
});


test('Video Prompts has no public content URL or generation category', () => {
  assert.equal(CONTENT_CATEGORIES['video-prompts'], undefined);
  assert.throws(() => contentUrl('alpha-beta', 'video-prompts'), /Categoría desconocida/);
});
