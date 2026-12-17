/* Headless checks for OPS JUNIORS' Activity Game — puppeteer-core + local chrome. */
const puppeteer = require('/home/hatch/workspace/tools/shots/node_modules/puppeteer-core');
const CHROME = '/home/hatch/workspace/tools/browsers/chrome/linux-158.0.8127.88/chrome-linux64/chrome';
const URL = 'file:///home/hatch/workspace/ops-juniors-activity-game/index.html';
const sleep = ms => new Promise(r=>setTimeout(r,ms));
let pass=0, fail=0; const failures=[];
function check(name, cond, extra=''){ if(cond){pass++; console.log('PASS |', name, extra);} else {fail++; failures.push(name+' '+extra); console.log('FAIL |', name, extra);} }

(async()=>{
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new',
    args:['--no-sandbox','--disable-gpu','--window-size=1280,800'] });
  const page = await browser.newPage();
  const errors=[];
  page.on('pageerror', e=>errors.push('pageerror: '+e.message));
  page.on('console', m=>{ if(m.type()==='error') errors.push('console: '+m.text()); });
  await page.goto(URL, {waitUntil:'load', timeout:30000});
  await page.waitForFunction('typeof ACTIVITIES!=="undefined"', {timeout:10000});
  const ev = (expr)=>page.evaluate(expr);

  check('Page loads; ACTIVITIES registry = 10', await ev('ACTIVITIES.length===10'), 'count='+await ev('ACTIVITIES.length'));
  check('Home grid renders 10 activity cards', await ev('document.querySelectorAll(".actcard").length===10'));
  check('Cast images load', await ev('[...document.querySelectorAll(".hero .cast img")].every(i=>i.complete&&i.naturalWidth>0)'));

  const openAct = async id => { await ev(`openActivity(ACTIVITIES.find(x=>x.id==='${id}'))`); await sleep(250); };
  const won = id => page.waitForFunction(`!!state.done['${id}']`, {timeout:15000}).then(()=>true).catch(()=>false);

  /* ---------- YOUNG BAND ---------- */
  await openAct('build-chain');
  for(let n=1;n<=5;n++){ await ev(`document.querySelector('.block.pick[data-n="${n}"]').click()`); await sleep(100); }
  check('YOUNG build-chain completes', await won('build-chain'), 'stars='+await ev("state.done['build-chain']"));

  await openAct('keeper-walk');
  for(let n=1;n<=6;n++){ await ev(`document.getElementById('kwStone${n}').click()`); await sleep(100); }
  check('YOUNG keeper-walk completes', await won('keeper-walk'));

  const spotSolver = `[...document.querySelectorAll('#scBot .block')].find((b,j)=>{var t=[...document.querySelectorAll('#scTop .block')][j].textContent.replace('TRUE','').trim(); return b.querySelector('span').textContent!==t;}).click()`;
  await openAct('spot-change');
  for(let r=0;r<2;r++){ await ev(spotSolver); await sleep(1600); }
  check('YOUNG spot-change completes (2 rounds)', await won('spot-change'));

  const sorter = async id => {
    await openAct(id);
    for(let k=0;k<12;k++){
      if(await ev(`!!state.done['${id}']`)) break;
      if(!(await ev(`!!document.getElementById('sbA')`))){ await sleep(400); continue; }
      await ev(`document.getElementById('sbA').click()`); await sleep(250);
      if(((await ev(`(document.getElementById('sbFb')||{}).className||''`))||'').includes('bad')) await ev(`document.getElementById('sbB').click()`);
      await sleep(1100);
    }
    return won(id);
  };
  check('YOUNG keys-coins completes', await sorter('keys-coins'));
  check('YOUNG needs-sort completes', await sorter('needs-sort'));

  await openAct('iso-builder');
  for(const val of ['Lauren','Milo','10 Coins']){
    await ev(`(function(){var c=[...document.querySelectorAll('.chip')].find(x=>x.textContent==='${val}'&&!x.disabled); if(c)c.click();})()`); await sleep(150);
  }
  await page.waitForFunction(`!!document.getElementById('isoWinBtn')`, {timeout:8000});
  await ev(`document.getElementById('isoWinBtn').click()`);
  check('YOUNG iso-builder completes (3 pockets + journey)', await won('iso-builder'));

  await openAct('token-designer');
  await ev(`document.getElementById('tkName').value='TestStar'; document.getElementById('tkMake').click();`);
  await page.waitForFunction(`!!document.getElementById('tkDone')`, {timeout:5000});
  check('Token record card renders', await ev(`!!document.querySelector('.tokencard')`));
  await ev(`document.getElementById('tkDone').click()`);
  check('YOUNG token-designer completes', await won('token-designer'));

  const dealSolver = async id => {
    for(let k=0;k<8;k++){
      if(await ev(`!!state.done['${id}']`)) break;
      if(!(await ev(`!!document.getElementById('ddA')`))){ await sleep(500); continue; }
      await ev(`document.getElementById('ddA').click()`); await sleep(250);
      if(((await ev(`(document.getElementById('ddFb')||{}).className||''`))||'').includes('bad')) await ev(`document.getElementById('ddB').click()`);
      await sleep(1600);
    }
    return won(id);
  };
  await openAct('deal-detective');
  check('YOUNG deal-detective completes', await dealSolver('deal-detective'));

  await openAct('plant-coin');
  await ev(`document.querySelectorAll('#pcBank .coin').forEach(c=>c.click())`);
  for(let r=0;r<3;r++){ await ev(`document.getElementById('pcSun').click()`); await sleep(250); }
  check('YOUNG plant-coin completes (3 seasons)', await won('plant-coin'));

  await openAct('champion-choices');
  for(let k=0;k<8;k++){
    if(await ev(`!!state.done['champion-choices']`)) break;
    if(!(await ev(`!!document.querySelector('#ccChoices .choice')`))){ await sleep(500); continue; }
    await ev(`document.querySelectorAll('#ccChoices .choice')[0].click()`); await sleep(250);
    if(((await ev(`(document.getElementById('ccFb')||{}).className||''`))||'').includes('bad')) await ev(`document.querySelectorAll('#ccChoices .choice')[1].click()`);
    await sleep(1900);
  }
  check('YOUNG champion-choices completes (5 stories)', await won('champion-choices'));

  check('All 10 activities done (young run)', await ev('Object.keys(state.done).length===10'), 'done='+await ev('Object.keys(state.done).length'));
  check('Star total accumulated (>=20)', (await ev('state.stars'))>=20, 'stars='+await ev('state.stars'));
  check('Certificate button enabled', await ev(`!document.getElementById('openCertBtn').disabled`));
  await ev(`document.getElementById('openCertBtn').click()`);
  check('Certificate view opens', await ev(`document.getElementById('certView').style.display==='block'`));
  await page.type('#certNameIn','Test Junior');
  check('Certificate name updates live', await ev(`document.getElementById('certName').textContent==='Test Junior'`));

  /* ---------- OLD BAND (fresh page) ---------- */
  await page.goto(URL, {waitUntil:'load'});
  await page.waitForFunction('typeof ACTIVITIES!=="undefined"', {timeout:10000});
  await ev(`setBand('old')`);
  await openAct('build-chain');
  for(let n=1;n<=5;n++){ await ev(`document.querySelector('.block.pick[data-n="${n}"]').click()`); await sleep(100); }
  check('OLD build-chain (shuffled) completes', await won('build-chain'));

  await openAct('keeper-walk');
  for(let n=1;n<=4;n++){ await ev(`document.getElementById('kwStone${n}').click()`); await sleep(120); }
  let fakeChoice=false;
  try{ await page.waitForFunction(`!!document.querySelector('#kwChoice .choice')`, {timeout:6000}); fakeChoice=true; }catch(e){}
  check('OLD keeper-walk fake link triggers catch-choice', fakeChoice);
  await ev(`document.querySelectorAll('#kwChoice .choice')[1].click()`); await sleep(200);
  for(let n=5;n<=6;n++){ await ev(`document.getElementById('kwStone${n}').click()`); await sleep(120); }
  check('OLD keeper-walk completes with fake caught', await won('keeper-walk'));

  await openAct('iso-builder');
  for(const val of ['Lauren','Milo','10 Coins (BTC)','PEACH-2026-001']){
    await ev(`(function(){var c=[...document.querySelectorAll('.chip')].find(x=>x.textContent==='${val}'&&!x.disabled); if(c)c.click();})()`); await sleep(150);
  }
  await page.waitForFunction(`!!document.getElementById('isoWinBtn')`, {timeout:8000});
  await ev(`document.getElementById('isoWinBtn').click()`);
  check('OLD iso-builder completes (4 pockets incl. End-to-End ID)', await won('iso-builder'));

  await openAct('spot-change');
  for(let r=0;r<3;r++){ await ev(spotSolver); await sleep(1600); }
  check('OLD spot-change completes (3 rounds)', await won('spot-change'));

  await openAct('deal-detective');
  check('OLD deal-detective completes (per-item math)', await dealSolver('deal-detective'));

  /* ---------- LAYOUT ---------- */
  await page.setViewport({width:360, height:740});
  await page.goto(URL, {waitUntil:'load'}); await sleep(700);
  let m = await ev(`({sw:document.documentElement.scrollWidth, iw:window.innerWidth})`);
  check('Phone 360px: no horizontal overflow', m.sw<=m.iw+1, JSON.stringify(m));
  await page.setViewport({width:1280, height:800});
  await page.goto(URL, {waitUntil:'load'}); await sleep(700);
  m = await ev(`({sw:document.documentElement.scrollWidth, iw:window.innerWidth})`);
  check('Desktop 1280px: no horizontal overflow', m.sw<=m.iw+1, JSON.stringify(m));
  check('All images load at desktop', await ev(`[...document.querySelectorAll('img')].every(i=>i.complete&&i.naturalWidth>0)`));
  check('Family links to both book apps present', await ev(`[...document.querySelectorAll('.famlinks a')].length===2`));
  check('Zero JS errors across full run', errors.length===0, errors.slice(0,3).join(' ;; '));

  console.log(`\n==== ${pass}/${pass+fail} checks passed ====`);
  if(failures.length) console.log('FAILURES:\n- '+failures.join('\n- '));
  await browser.close();
  process.exit(fail?1:0);
})().catch(e=>{ console.log('DRIVER ERROR:', e.message); process.exit(2); });
