/* Readiness + courses + wallet + goddess + feedback checks — puppeteer-core + local chrome. */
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
  await page.goto(URL, {waitUntil:'load', timeout:30000});
  await page.waitForFunction('typeof ACTIVITIES!=="undefined"', {timeout:10000});
  const ev = (expr)=>page.evaluate(expr);

  check('Readiness objects present', await ev('!!(window.OPS_READINESS && window.OPS_WALLET && window.OPS_MESSAGE && window.OPS_GODDESS)'));
  check('Gamepad API detected', await ev('OPS_READINESS.gamepadAPI===true'));

  /* ---------- Play It On ---------- */
  await ev(`document.getElementById('openPlayBtn').click()`); await sleep(300);
  check('Play view opens', await ev(`document.getElementById('playView').style.display==='block'`));
  check('Five tiles render', await ev('document.querySelectorAll(".playtile").length===5'));
  const tileText = id => ev(`document.getElementById('${id}').innerText.replace(/\\s+/g,' ').trim()`);
  check('PlayStation tile = name + COMING SOON only', (await tileText('tilePlaystation'))==='🎮 PlayStation COMING SOON', await tileText('tilePlaystation'));
  check('Xbox tile = name + COMING SOON only', (await tileText('tileXbox'))==='🟢 Xbox COMING SOON', await tileText('tileXbox'));
  check('VR tile = name + COMING SOON only', (await tileText('tileVR'))==='🥽 VR Headset COMING SOON', await tileText('tileVR'));
  check('Play Together tile = name + COMING SOON only', (await tileText('tilePlayTogether'))==='🌍 Play Together COMING SOON', await tileText('tilePlayTogether'));
  check('Build a Message tile has NO Coming Soon badge', await ev(`!document.querySelector('#tileBuildMessage .soonbadge')`));
  const bodyText = await ev('document.body.innerText');
  const banned = ['agreement','PlayStation Partners','ID@Xbox','not connected','switch on','developer account','SAM','Georgia status','registration steps'];
  const foundBanned = banned.filter(b=>bodyText.toLowerCase().includes(b.toLowerCase()));
  check('No status/agreement/step language anywhere visible', foundBanned.length===0, foundBanned.join(','));

  /* ---------- WebXR detection on a no-XR device ---------- */
  await ev(`document.getElementById('vrBtn').click()`);
  await page.waitForFunction(`window.OPS_READINESS && OPS_READINESS.xrImmersiveVR===false`, {timeout:8000}).catch(()=>{});
  check('WebXR check runs; no-XR device honestly labeled', await ev(`OPS_READINESS.xrImmersiveVR===false && /can't do (immersive )?VR/.test(document.getElementById('vrStatus').textContent)`), await ev(`document.getElementById('vrStatus').textContent`));

  /* ---------- Look-around fallback drag ---------- */
  await ev(`document.getElementById('vrScene').scrollIntoView({block:'center'})`); await sleep(300);
  const before = await ev(`document.getElementById('vrWorld').style.transform`);
  const box = await (await page.$('#vrScene')).boundingBox();
  await page.mouse.move(box.x+box.width-30, box.y+80); await page.mouse.down();
  await page.mouse.move(box.x+40, box.y+80, {steps:12}); await page.mouse.up(); await sleep(200);
  const after = await ev(`document.getElementById('vrWorld').style.transform`);
  check('Look-around drag pans the scene', before!==after && /translateX\(-\d/.test(after), before+' -> '+after);

  /* ---------- Gamepad: focus nav + activation + connect ---------- */
  await ev(`goHome()`);
  check('Pad focusables found on home', await ev('padFocusables().length>5'), await ev('padFocusables().length'));
  await ev(`padSetFocus(document.getElementById('openPlayBtn')); padActivate();`); await sleep(250);
  check('Controller A-button opens Play view', await ev(`document.getElementById('playView').style.display==='block'`));
  await ev(`(function(){
    window.__fakePad = { index:0, id:'Fake Pad (XInput)', connected:true, mapping:'standard',
      buttons: Array.from({length:17},()=>({pressed:false,touched:false,value:0})),
      axes:[0,0,0,0] };
    Object.defineProperty(navigator, 'getGamepads', { value: ()=>[window.__fakePad], configurable:true });
    var ge = new Event('gamepadconnected'); Object.defineProperty(ge, 'gamepad', { value: window.__fakePad });
    window.dispatchEvent(ge);
  })()`); await sleep(300);
  check('Controller connected state shows honestly', await ev(`document.getElementById('padStatus').textContent.includes('Controller connected')`), await ev(`document.getElementById('padStatus').textContent`));
  await ev(`window.__fakePad.buttons[15].pressed = true;`); await sleep(450);
  check('D-pad moves the glowing focus ring', await ev(`!!document.querySelector('.gpfocus')`));
  await ev(`window.__fakePad.buttons[15].pressed = false;`);

  /* ---------- Courses: enroll -> tutorial lessons -> test -> unlock ---------- */
  await ev(`goHome(); document.getElementById('openCoursesBtn').click()`); await sleep(250);
  check('Courses view opens with 3 modules', await ev('document.querySelectorAll("#courseGrid .actcard").length===3'));
  check('Subject modules locked before tutorial', await ev(`(function(){ var cards=document.querySelectorAll('#courseGrid .actcard'); return cards[1].querySelector('button').disabled===true; })()`));
  await ev(`document.getElementById('enrollBtn').click()`); await sleep(150);
  check('Enroll works and persists flag', await ev(`JSON.parse(localStorage.getItem('opsjuniors.courses.v1')).enrolled===true`));
  await ev(`openCourse('tutorial')`); await sleep(200);
  check('Tutorial module has 4 lessons', await ev('document.querySelectorAll("#lessonList .lessonrow").length===4'));
  for(let li=0; li<4; li++){
    await ev(`document.querySelectorAll('#lessonList .lessonrow')[${li}].click()`); await sleep(200);
    await ev(`document.querySelector('#lessonDoneArea button').click()`); await sleep(200);
  }
  check('All tutorial lessons handed in', await ev(`Object.keys(JSON.parse(localStorage.getItem('opsjuniors.courses.v1')).lessons).filter(k=>k.startsWith('tut-')).length===4`));
  check('Test button appears after lessons', await ev(`!!document.querySelector('#moduleTestArea button')`));
  await ev(`document.querySelector('#moduleTestArea button').click()`); await sleep(250);
  check('Tutorial test = 25 questions', await ev('MODULES[0].test.length===25'));
  for(let qi=0; qi<25; qi++){
    const r = await ev(`MODULES[0].test[testRun.idx].r`);
    await ev(`document.querySelectorAll('#testBody .choice')[${r}].click()`); await sleep(60);
    if(qi<24) await ev(`(function(){ var bs=document.querySelectorAll('#testNav button'); bs[bs.length-1].click(); })()`);
    else await ev(`(function(){ var bs=document.querySelectorAll('#testNav button'); bs[bs.length-1].click(); })()`);
    await sleep(120);
  }
  check('Tutorial test passed at 100%', await ev(`(function(){ var t=JSON.parse(localStorage.getItem('opsjuniors.courses.v1')).tests.tutorial; return t && t.passed && t.best===100; })()`));
  check('All module tests are 25 questions, MC/TF only', await ev(`MODULES.every(m=>m.test.length>=25 && m.test.length<=50 && m.test.every(q=>q.c.length>=2))`));
  await page.reload({waitUntil:'load'}); await page.waitForFunction('typeof ACTIVITIES!=="undefined"');
  await ev(`document.getElementById('openCoursesBtn').click()`); await sleep(250);
  check('Progress persists across reload; Chain module unlocked', await ev(`(function(){ var cards=document.querySelectorAll('#courseGrid .actcard'); return cards[1].querySelector('button').disabled===false; })()`));

  /* ---------- Wallet: gate-only creation, encrypted vault ---------- */
  await ev(`goHome(); document.getElementById('openWalletBtn').click()`); await sleep(250);
  check('Wallet view: no wallet yet, create offered', await ev(`document.getElementById('walletBody').innerText.includes('Create My Wallet')`));
  await ev(`(function(){ var bs=[...document.querySelectorAll('#walletBody button')]; bs.find(b=>b.textContent.includes('Create My Wallet')).click(); })()`); await sleep(300);
  check('Parent gate appears before wallet creation', await ev(`document.getElementById('gateModal').style.display==='flex'`));
  const gateAns = await ev(`(function(){ var t=document.getElementById('gateQ').textContent; var m=t.match(/(\\d+)\\s*×\\s*(\\d+)/); return (+m[1])*(+m[2]); })()`);
  await ev(`document.getElementById('gateAns').value='${gateAns}'; document.getElementById('gateOkBtn').click();`); await sleep(300);
  check('Gate pass opens password setup', await ev(`!!document.getElementById('wNewPw')`));
  await page.type('#wNewPw','TestPass123'); await page.type('#wNewPw2','TestPass123');
  await ev(`document.getElementById('wCreateBtn').click()`);
  await page.waitForFunction('typeof wDerived!=="undefined" && !!wDerived', {timeout:30000}).catch(()=>{});
  check('Wallet created and derived', await ev('!!wDerived'));
  check('Segwit address is a real bc1q address', await ev(`/^bc1q[0-9a-z]{38,}$/.test(wDerived.segwit)`), await ev('wDerived && wDerived.segwit'));
  check('Legacy address is a real 1... address', await ev(`/^1[0-9A-Za-z]{25,34}$/.test(wDerived.legacy)`), await ev('wDerived && wDerived.legacy'));
  const vaultRaw = await ev(`localStorage.getItem('opsjuniors.wallet.v1')`);
  check('Vault record is encrypted form (kdf + check + data)', /PBKDF2-SHA-256/.test(vaultRaw) && /"data"/.test(vaultRaw));
  check('No address or phrase in plain text in vault record', !vaultRaw.includes(await ev('wDerived.segwit')));
  /* backup words only behind gate + password re-entry */
  await ev(`document.getElementById('wBackupBtn').click()`); await sleep(300);
  const gateAns2 = await ev(`(function(){ var t=document.getElementById('gateQ').textContent; var m=t.match(/(\\d+)\\s*×\\s*(\\d+)/); return (+m[1])*(+m[2]); })()`);
  await ev(`document.getElementById('gateAns').value='${gateAns2}'; document.getElementById('gateOkBtn').click();`); await sleep(300);
  await page.type('#wBakPw','TestPass123');
  await ev(`document.getElementById('wBakGo').click()`);
  await page.waitForFunction(`document.querySelectorAll('#wBakWords .wordgrid span').length===12`, {timeout:20000}).catch(()=>{});
  check('Backup shows exactly 12 words behind gate+password', await ev(`document.querySelectorAll('#wBakWords .wordgrid span').length===12`));
  check('All backup words are valid BIP39 words', await ev(`[...document.querySelectorAll('#wBakWords .wordgrid span')].every(s=>FSW.WORDS.includes(s.textContent.replace(/^\\d+\\. /,'')))`));
  check('Phrase absent from vault storage in plain text', await ev(`(function(){ var v=localStorage.getItem('opsjuniors.wallet.v1'); var ws=[...document.querySelectorAll('#wBakWords .wordgrid span')].map(s=>s.textContent.replace(/^\\d+\\. /,'')); return !v.includes(ws.join(' ')) && !v.includes(ws.slice(0,4).join(' ')); })()`));
  /* lock + wrong password */
  await ev(`lockWallet()`); await sleep(200);
  check('Locked wallet hides send/backup controls', await ev(`!document.getElementById('wSendBtn') && !!document.getElementById('wUnlockBtn')`));
  await page.type('#wPw','WrongPass999');
  await ev(`document.getElementById('wUnlockBtn').click()`); await sleep(2500);
  check('Wrong password does not unlock', await ev('!wDerived'));

  /* ---------- Build a Message ---------- */
  check('OP_RETURN encoding correct for HELLO', await ev(`OPS_MESSAGE.opReturnHex('HELLO')==='6a0548454c4c4f'`), await ev(`OPS_MESSAGE.opReturnHex('HELLO')`));
  await ev(`goHome(); document.getElementById('openPlayBtn').click()`); await sleep(200);
  await ev(`document.getElementById('tileBuildMessage').click()`); await sleep(250);
  check('Message view opens from live tile', await ev(`document.getElementById('messageView').style.display==='block'`));
  await page.type('#msgText','I checked the chain!');
  await sleep(200);
  check('Message hex preview updates', await ev(`document.getElementById('msgHex').textContent.startsWith('6a') && document.getElementById('msgCount').textContent.includes('20 of 80')`), await ev(`document.getElementById('msgHex').textContent`));

  /* ---------- Goddess floating head ---------- */
  await ev(`goHome(); OPS_GODDESS.popNow();`); await sleep(400);
  check('Idle pop-up appears with her question', await ev(`document.getElementById('goddessBubble').classList.contains('show') && document.getElementById('goddessBubble').textContent.includes('Do you need any help from Goddess?')`));
  await page.mouse.move(400,300); await page.mouse.down(); await page.mouse.up(); await sleep(200);
  check('Pop-up dismisses the moment activity resumes', await ev(`!document.getElementById('goddessBubble').classList.contains('show')`));
  await ev(`document.getElementById('goddessHead').click()`); await sleep(250);
  check('Tapping her head opens the help panel', await ev(`document.getElementById('goddessView').style.display==='block'`));
  await ev(`(function(){ var chips=[...document.querySelectorAll('#goddessChips .chip')]; chips[1].click(); })()`); await sleep(250);
  check('Goddess answers from the bank', await ev(`document.querySelectorAll('#goddessLog .gmsg.a').length>=1`));
  await page.type('#goddessInput','zzqqx blorp');
  await ev(`document.getElementById('goddessAskBtn').click()`); await sleep(250);
  check('Unknown question routed to Needs a Grown-up (saved on device)', await ev(`OPS_GODDESS.needs().length===1 && JSON.parse(localStorage.getItem('opsjuniors.goddess.v1')).length===1`));

  /* ---------- Feedback ---------- */
  await ev(`goHome(); document.getElementById('feedbackLink').click()`); await sleep(250);
  await page.type('#fbText','Beta note: the chain game is fun.');
  await ev(`document.getElementById('fbSaveBtn').click()`); await sleep(250);
  check('Feedback saved on device and listed', await ev(`JSON.parse(localStorage.getItem('opsjuniors.feedback.v1')).length===1 && document.getElementById('fbList').innerText.includes('chain game is fun')`));

  /* ---------- Viewports: phone / tablet / desktop / TV ---------- */
  for(const [w,h,label] of [[360,740,'Phone 360px'],[768,1024,'Tablet 768px'],[1280,800,'Desktop 1280px'],[1920,1080,'TV 1920px']]){
    await page.setViewport({width:w, height:h});
    await page.goto(URL, {waitUntil:'load'}); await sleep(500);
    const m = await ev(`({sw:document.documentElement.scrollWidth, iw:window.innerWidth})`);
    check(label+': no horizontal overflow', m.sw<=m.iw+1, JSON.stringify(m));
  }
  check('Zero JS page errors across readiness run', errors.length===0, errors.slice(0,3).join(' ;; '));

  console.log(`\n==== ${pass}/${pass+fail} readiness checks passed ====`);
  if(failures.length) console.log('FAILURES:\n- '+failures.join('\n- '));
  await browser.close();
  process.exit(fail?1:0);
})().catch(e=>{ console.log('DRIVER ERROR:', e.message); process.exit(2); });
