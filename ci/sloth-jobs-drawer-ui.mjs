import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {join} from 'node:path';
const require=createRequire(join(process.env.RUNNER_TEMP,'sloth-ui','package.json'));
const {chromium}=require('playwright');
const css=readFileSync(new URL('../style.build.css',import.meta.url),'utf8');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const width of [180,240,320,390,480,1280]){
  const p=await browser.newPage({viewport:{width,height:750}});
  await p.setContent('<style>:root{--mainFontSize:14px;--SmartThemeBodyColor:#514842;--SmartThemeBorderColor:#bbb;--SmartThemeBlurTintColor:#eee;--SmartThemeBlurStrength:0px}*{box-sizing:border-box}body{margin:0;word-break:break-all;font:14px Arial}.menu_button{display:flex;width:min-content;padding:4px}.chat{display:flex;flex-direction:column;width:100%;min-width:0}'+css+'</style><div class="chat"><div id="top_chat_sloth_mb_jobs" class="visible"><div class="sloth_mb-jobs-panel-header"><div class="sloth_mb-jobs-drawer-title"><strong>메모리북 작업</strong></div><div class="sloth_mb-jobs-summary">진행 중인 작업 없음</div></div><div class="sloth_mb-jobs-actions"></div><div class="sloth_mb-sort-bar"><button class="menu_button sloth_mb-sort-button">제목</button><button class="menu_button sloth_mb-sort-button">상태</button></div><div class="sloth_mb-jobs-rows"><div class="sloth_mb-jobs-empty">메모리북 작업 없음</div></div></div></div>');
  for(const state of ['idle','active','populated','cleared']){
   await p.evaluate(state=>{
    const d=document.querySelector('#top_chat_sloth_mb_jobs'),s=d.querySelector('.sloth_mb-jobs-summary'),r=d.querySelector('.sloth_mb-jobs-rows');
    d.classList.toggle('sloth_mb-jobs-sloth-active',state==='active');
    s.textContent=state==='active'?'응답 대기 중':state==='populated'?'진행 중인 작업 1개':'진행 중인 작업 없음';
    r.innerHTML=state==='populated'?'<div class="sloth_mb-jobs-row"><div class="sloth_mb-jobs-row-main">매우 긴 기억 수집 작업 이름</div><div class="sloth_mb-jobs-row-actions"><button class="menu_button">기억 수집 취소</button></div></div>':'<div class="sloth_mb-jobs-empty">메모리북 작업 없음</div>';
   },state);
   const d=p.locator('#top_chat_sloth_mb_jobs');
   assert.equal(await d.locator('.sloth_mb-jobs-rows').isVisible(),state==='populated');
   assert.equal(await d.locator('.sloth_mb-sort-bar').isVisible(),state==='populated');
   assert.equal(await d.locator('.sloth_mb-jobs-actions').isVisible(),false);
   const b=await d.evaluate(el=>{
    const r=el.getBoundingClientRect(),h=el.querySelector('.sloth_mb-jobs-panel-header').getBoundingClientRect();
    return {width:r.width,height:r.height,headerHeight:h.height,scroll:el.scrollWidth,client:el.clientWidth,headerDisplay:getComputedStyle(el.querySelector('.sloth_mb-jobs-panel-header')).flexDirection};
   });
   assert.equal(b.headerDisplay,'row');
   assert.ok(b.scroll<=b.client+1&&b.width<=width+1,JSON.stringify(b));
   if(state!=='populated')assert.ok(b.height<=b.headerHeight+20,JSON.stringify(b));
   console.log('JOBS_DRAWER_PASS',width,state,JSON.stringify(b));
  }
  await p.close();
 }
}finally{await browser.close();}
