import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {join} from 'node:path';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const require=createRequire(join(process.env.RUNNER_TEMP,'sloth-ui','package.json'));
const {chromium}=require('playwright');
const fixture=read('ci/sloth-workspace-layout-ui.mjs');
const host=Function('return '+fixture.match(/^const host=(.*);$/m)[1])();
const source=read('slothCollectionDialogs.js').replace(/^import .*;\n/gm,'').replaceAll('export async function ','async function ').replaceAll('export function ','function ');
const runtime=read('nexusCollectorRuntime.js');
const mount=runtime.slice(runtime.indexOf('function mountCollectionTranslation('),runtime.indexOf('async function showWorkshopPopup('));
const css=read('style.build.css');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const locale of ['ko-kr','en','de-de']){
  const dictionary=locale==='en'?{}:JSON.parse(read('locales/'+locale+'.json'));
  for(const width of [240,320,390,420,530,1280]){
   const page=await browser.newPage({viewport:{width,height:750}});
   await page.setContent('<style>'+host+css+'</style>');
   await page.evaluate(({source,mount,dictionary})=>{
     const html=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
     const translate=(fallback,key)=>dictionary[key]||fallback;
     class Popup {
       constructor(root){const dlg=document.createElement('dialog');this.dlg=dlg;dlg.className='popup sloth_mb-popup vertical_scrolling_dialogue_popup';dlg.innerHTML='<div class="popup-body"><div class="popup-content"></div><div class="popup-controls"><button class="menu_button">OK</button></div></div>';dlg.querySelector('.popup-content').append(root);document.body.append(dlg);}
       show(){this.dlg.showModal();return new Promise(resolve=>{this.resolve=resolve;});}
       complete(result){this.dlg.close();this.dlg.remove();this.resolve(result);}
     }
     const fn=Function('Popup','POPUP_TYPE','POPUP_RESULT','translate','escapeHtml','markStmbPopup',source+'\nreturn showSlothCollectionResult;')(Popup,{TEXT:1,CONFIRM:2},{AFFIRMATIVE:1},translate,html,x=>x);
     const mountTranslation=Function(mount+'\nreturn mountCollectionTranslation;')();
     window.openResult=status=>{window.resultPromise=fn(status==='failed'?{status,message:'Model request failed',elapsed:1000,canRetry:true}:{status,elapsed:12000,hiddenMessages:0,hideAfter:true,savedRanges:[[1,3]],undoId:'fixture'});};
     window.openReview=()=>{
       window.translationCalls=0;
       let showing=false;
       window.resultPromise=fn({status:'review',scenes:[{comment:'Fixture scene',content:'Original body'}],nexusChanges:[{title:'Fixture nexus',after:'Revised body'}],remainingInRange:1,remainingCount:3,remainingRanges:[[9,11]],openRanges:[[9,11]],savedRanges:[[5,8]],hiddenRanges:[[5,8]],hiddenMessages:4,hideAfter:true},
         {review:true,show:popup=>{
           const status=document.createElement('small');
           mountTranslation(popup.dlg.querySelector('.sloth_mb-collection-result'),{togglePage:async()=>{window.translationCalls++;return showing=!showing;}},status,null,()=>false,()=>{},translate,(_,v)=>v);
           window.reviewPopup=popup;
           return popup.show();
         }});
     };
   },{source,mount,dictionary});
   for(const status of ['failed','saved']){
    await page.evaluate(status=>openResult(status),status);
    const buttons=page.locator('.sloth_mb-collection-result-actions .menu_button');
    assert.equal(await buttons.count(),status==='saved'?2:1);
    const info=await buttons.evaluateAll(elements=>elements.map(e=>{
      const r=e.getBoundingClientRect(),p=e.parentElement.getBoundingClientRect(),s=e.querySelector('span'),sr=s.getBoundingClientRect(),cs=getComputedStyle(e);
      const range=document.createRange();range.selectNodeContents(s);
      return {label:s.textContent,width:r.width,height:r.height,parent:p.width,left:r.left,right:r.right,parentRight:p.right,writing:cs.writingMode,breakMode:cs.wordBreak,lines:range.getClientRects().length,textWidth:sr.width,scroll:e.scrollWidth,client:e.clientWidth};
    }));
    for(const x of info){
      assert.equal(x.writing,'horizontal-tb');
      assert.equal(x.breakMode,'keep-all');
      assert.ok(x.width>60&&x.width<=x.parent+1&&x.right<=x.parentRight+1&&x.scroll<=x.client+1,JSON.stringify(x));
      assert.ok(x.lines<= (width>=320?2:3),JSON.stringify(x));
      if(locale==='ko-kr'&&width>=320)assert.equal(x.lines,1,JSON.stringify(x));
    }
    if(status==='failed')await buttons.first().click();else await buttons.last().click();
    assert.equal(await page.evaluate(()=>resultPromise),status==='failed'?'stats':'undo');
    console.log('RESULT_BUTTONS_PASS',locale,width,status,JSON.stringify(info.map(({label,width,height,lines})=>({label,width,height,lines}))));
   }
   if(width>=320){
    await page.evaluate(()=>openReview());
    const info=page.locator('.sloth_mb-collection-review-help-toggle'),help=page.locator('#sloth_mb-collection-review-help');
    const translateAll=page.locator('[data-collection-translate-all]');
    assert.equal(await info.getAttribute('aria-expanded'),'false');
    assert.equal(await help.isVisible(),false);
    const readLayout=()=>page.evaluate(()=>{
      const head=document.querySelector('.sloth_mb-collection-review-heading'),h=head.getBoundingClientRect(),title=head.querySelector('h3'),
       info=head.querySelector('.sloth_mb-collection-review-help-toggle'),translate=head.querySelector('[data-collection-translate-all]'),
       help=document.querySelector('#sloth_mb-collection-review-help'),metrics=document.querySelector('.sloth_mb-collection-metrics');
      const box=el=>{const r=el.getBoundingClientRect();return {x:r.left-h.left,y:r.top-h.top,w:r.width,h:r.height};};
      return {title:box(title),info:box(info),translate:box(translate),help:box(help),metrics:box(metrics),
        headerHeight:h.height,headerWidth:h.width,descendant:title.contains(info),overflow:head.scrollWidth-head.clientWidth};
    });
    const closed=await readLayout();
    const metricLayout=await page.locator('.sloth_mb-collection-metrics > div').evaluateAll(cards=>cards.map(card=>{
      const strong=card.querySelector('strong'),r=card.getBoundingClientRect(),n=strong.getBoundingClientRect();
      return {bottom:r.bottom,numberBottom:n.bottom,number:strong.textContent,overflow:card.scrollWidth-card.clientWidth};
    }));
    assert.equal(metricLayout[2].number,'3');
    for(const card of metricLayout){
      assert.ok(card.overflow<=1,JSON.stringify(metricLayout));
      assert.ok(Math.abs(card.numberBottom-metricLayout[0].numberBottom)<=1,JSON.stringify(metricLayout));
    }
    const rangeRows=page.locator('.sloth_mb-collection-result .sloth_mb-mini-range-summary dd');
    assert.equal(await rangeRows.count(),2);
    assert.ok(closed.descendant);assert.ok(closed.overflow<=1,JSON.stringify(closed));
    await info.click();
    assert.equal(await info.getAttribute('aria-expanded'),'true');
    assert.equal(await help.isVisible(),true);
    const opened=await readLayout();
    for(const key of ['title','info','translate'])for(const dim of ['x','y','w','h'])assert.ok(Math.abs(closed[key][dim]-opened[key][dim])<=1,locale+' '+width+' '+key+' '+dim+' '+JSON.stringify({closed,opened}));
    assert.ok(opened.help.y>=opened.headerHeight-1&&opened.metrics.y>=opened.help.y+opened.help.h-1,JSON.stringify(opened));
    assert.ok(opened.overflow<=1);
    assert.equal(await page.evaluate(()=>translationCalls),0);
    await translateAll.click();await page.waitForFunction(()=>translationCalls===1);
    assert.equal(await info.getAttribute('aria-expanded'),'true');
    assert.equal(await help.isVisible(),true);
    await info.click();
    assert.equal(await info.getAttribute('aria-expanded'),'false');
    assert.equal(await help.isVisible(),false);
    await page.evaluate(()=>reviewPopup.complete(1));
    assert.equal(await page.evaluate(()=>resultPromise),'save');
    console.log('REVIEW_HELP_PASS',locale,width,JSON.stringify({closed,opened}));
   }
   await page.close();
  }
 }
}finally{await browser.close();}
