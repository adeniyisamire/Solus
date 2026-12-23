const {chromium}=require('/opt/node-tools/node_modules/playwright');const fs=require('fs');
const P='/home/user/campaign/p/';
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
 const ctx=await b.newContext({viewport:{width:430,height:900},deviceScaleFactor:2.5,isMobile:true,hasTouch:true,serviceWorkers:'block',acceptDownloads:true});
 const p=await ctx.newPage();
 const css=()=>p.addStyleTag({content:'.site-header,header,[class*=toast]{display:none!important} *{animation:none!important;transition:none!important}'});
 const click=a=>p.locator(`[data-action="${a}"]`).first().click();
 const el=async(n,l)=>{await p.waitForTimeout(300);await l.first().screenshot({path:P+n+'.png'})};
 const go=async r=>{await p.goto('about:blank');await p.goto('http://localhost:8099/#/'+r);await p.waitForTimeout(1500);await css()};
 await go('console');
 await click('load-demo-synthetic');await p.waitForTimeout(800);await el('a_ui',p.locator('#sec-media'));
 await click('analyze-media');await p.waitForSelector('#media-result .verdict',{timeout:180000});await p.waitForTimeout(800);
 await el('a_verdict',p.locator('#media-result .verdict'));
 const sig=p.locator('#media-result .panel, #media-result .card').filter({hasText:'Supporting signal checks'});console.log('sig',await sig.count());await el('a_sig',sig.last());
 await click('load-sample-logs');await p.waitForSelector('[data-action="confirm-alert"], #security-result .verdict');await p.waitForTimeout(700);
 await el('c_verdict',p.locator('#security-result .verdict'));
 console.log(await p.evaluate(()=>{const x=[...document.querySelectorAll('#security-result button')].slice(0,3).map(b=>b.dataset.action+'|'+b.closest('div[class]').parentElement.className);return x}));
 for(let i=0;i<2;i++){const h=p.locator('#security-result button',{hasText:'Explain this alert'}).nth(i).locator('xpath=ancestor::*[contains(@class,"alert") or contains(@class,"panel")][1]');await el('c_alert'+(i+1),h)}
 await p.locator('#security-result button',{hasText:'Confirm by human'}).first().click();await p.waitForTimeout(500);
 await el('c_conf',p.locator('#security-result button',{hasText:'Explain this alert'}).first().locator('xpath=ancestor::*[contains(@class,"alert") or contains(@class,"panel")][1]'));
 for(const [n,q] of [['d_score','Give me one'],['d_who','Who is'],['d_real','Is this video']]){await p.locator(`.chip[data-q^="${q}"]`).click();await p.waitForTimeout(400);await el(n,p.locator('.panel').filter({hasText:'Ask about the recorded evidence'}))}
 await go('verify');await p.setInputFiles('#create-file','/tmp/o/sample-invoice.txt');await p.waitForTimeout(400);await click('create-card');await p.waitForTimeout(1000);
 await el('b_create',p.locator('.card').filter({hasText:'Create a Trust Card'}));
 const [d]=await Promise.all([p.waitForEvent('download'),click('download-card')]);await d.saveAs('/tmp/card.json');
 for(const [n,dir] of [['b_ok','o'],['b_bad','n']]){await p.setInputFiles('#verify-card-file','/tmp/card.json');await p.waitForTimeout(200);await p.setInputFiles('#verify-media-file',`/tmp/${dir}/sample-invoice.txt`);await p.waitForTimeout(200);await click('verify-card');await p.waitForTimeout(900);await el(n,p.locator('#verify-result'));console.log(n,(await p.locator('#verify-result').innerText()).slice(0,90))}
 await b.close();
})();
