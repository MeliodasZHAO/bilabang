// Use the public paths without counting our own page views as real visitors.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');

async function read(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(20000) });
  assert(r.ok, 'Failed to load ' + url);
  return r.json();
}

async function verifyPages(browser) {
  const mobile = { viewport: {width:390, height:844}, isMobile:true, hasTouch:true };
  const page = await browser.newPage(mobile);
  page.setDefaultTimeout(20000);
  try {
    const events = new Set();
    page.on('response', r => {
      const path = new URL(r.url()).pathname;
      if (path.startsWith('/_traffic/v1/') && path.split('/')[8]==='qa' && r.status() === 204) events.add(path.split('/')[3]);
    });
    assert((await read('https://api.bilabang.com/api/health')).ok);
    assert(Array.isArray((await read('https://bilabang.com/_discover')).trending));
    await page.goto('https://bilabang.com/?traffic_test=1', { waitUntil:'domcontentloaded' });
    await page.locator('[data-traffic=home-primary]').first().click();
    await page.locator('a[href*="stop="]').first().click();
    await page.getByText('复制位置',{exact:true}).first().waitFor();
    for (let i=0; i<20 && events.size<5; i++) await page.waitForTimeout(250);
    for (const e of ['entry','home_view','rank_click','rank_view','detail_view']) assert(events.has(e), 'Missing QA event '+e);
    console.log('Bilabang ranking, detail and QA telemetry OK');
  } finally { await page.close(); }
  const site='https://lolhub.online/';
  const [latest] = await read('https://ddragon.leagueoflegends.com/api/versions.json');
  const status = await read(site+'data/profiles/live/status.json');
  assert(Date.now()-Date.parse(status.checkedAt)<48*3600000,'Data check too old');
  assert.equal(status.version,latest,'Live patch out of date');
  for (const [width,term] of [[390,'卡莎'],[1366,'波比']]) {
    const p=await browser.newPage(width===390 ? mobile : {viewport:{width,height:844}});
    p.setDefaultTimeout(20000);
    try {
      await p.goto(site,{waitUntil:'domcontentloaded'});
      const q=p.getByRole('textbox',{name:'全局搜索'}).or(p.getByRole('searchbox',{name:'全局搜索'}));
      await q.fill(term);
      const match=p.locator('.search-result').first();
      await match.waitFor();
      const box=await p.locator('.search-panel').boundingBox();
      assert(box && box.height>50 && box.y+box.height<=846,'Search results clipped');
      if (width===390) await match.tap(); else await match.click();
      await p.getByText(/现版本国服待实测/).first().waitFor();
      console.log('LOLHub search and detail OK',width);
    } finally {await p.close();}
  }
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try { await verifyPages(browser); } finally {await browser.close();}
})().catch(e=>{console.error(e.message.split('\n')[0]);process.exitCode=1;});
