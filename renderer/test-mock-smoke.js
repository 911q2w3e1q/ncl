

'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');
const DIR = __dirname;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml' };
const srv = http.createServer((req, res) => {
  const rel = req.url === '/' ? 'index.html' : req.url.split('?')[0];
  let p = path.normalize(path.join(DIR, rel));
  if (!fs.existsSync(p)) {
    const alt = path.normalize(path.join(path.dirname(DIR), rel));
    if (fs.existsSync(alt)) p = alt;
  }
  if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end('nf'); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
  res.end(fs.readFileSync(p));
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failures = 0;
function check(name, cond) { console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}`); if (!cond) failures++; }
(async () => {
  await new Promise((r) => srv.listen(38180, '127.0.0.1', r));
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/chromium', headless: 'new', args: ['--no-sandbox', '--disable-gpu', '--window-size=1280,800'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });

  
  await page.goto('http://127.0.0.1:38180/index.html?modal=update', { waitUntil: 'networkidle0' });
  await sleep(1200);
  await page.screenshot({ path: '/tmp/smoke/m1-update-modal.png' });
  check('更新弹窗可见', await page.$eval('#modal-update', (el) => !el.hidden));

  
  await page.goto('http://127.0.0.1:38180/index.html?modal=version', { waitUntil: 'networkidle0' });
  await sleep(900);
  await page.$eval('.mtab[data-tab="fabric"]', (el) => el.click());
  await sleep(700);
  const rowCount = await page.$$eval('.ver-row', (rows) => rows.length);
  await page.screenshot({ path: '/tmp/smoke/m2-fabric-tab.png' });
  check('Fabric tab 行数 > 0', rowCount > 0);
  console.log('     Fabric tab 行数:', rowCount);

  
  await page.evaluate(() => { window.prompt = () => '47.1.3'; });
  for (const [tab, ver] of [['forge', '47.1.3'], ['neoforge', '21.4.100'], ['quilt', '0.29.3']]) {
    await page.$eval(`.mtab[data-tab="${tab}"]`, (el) => el.click());
    await sleep(600);
    const rows = await page.$$eval('.ver-row', (rows) => rows.length);
    const withVer = await page.$$eval('.ver-row', (rows, v) => rows.filter((r) => r.textContent.includes(v)).length, ver);
    const selectBtns = await page.$$eval('.ver-row .btn', (btns) => btns.filter((b) => /^选择$/.test(b.textContent.trim())).length);
    check(`${tab} tab 行数 > 0`, rows > 0);
    check(`${tab} tab 展示版本号 ${ver}`, withVer > 0);
    check(`${tab} tab 有「选择」按钮`, selectBtns > 0);
    console.log(`     ${tab}: ${rows} 行，含版本号 ${withVer} 行，选择按钮 ${selectBtns} 个`);
    if (tab === 'forge') await page.screenshot({ path: '/tmp/smoke/m2b-forge-tab.png' });
  }
  
  await page.$eval('.mtab[data-tab="forge"]', (el) => el.click());
  await sleep(400);
  await page.$$eval('.ver-row .btn', (btns) => { const b = btns.find((x) => x.textContent.trim() === '选择'); if (b) b.click(); });
  await sleep(1200);
  const forgeInstalled = await page.$$eval('.ver-row', (rows) => rows.filter((r) => /已装 Forge/.test(r.textContent)).length);
  check('Forge 选择版本安装后出现「已装 Forge」', forgeInstalled > 0);

  await page.goto('http://127.0.0.1:38180/index.html', { waitUntil: 'networkidle0' });
  await sleep(700);
  await page.evaluate(() => document.querySelector('.nav-item[data-page="download"]').click());
  await sleep(400);
  check('操作前在下载页', await page.$eval('#page-download', (e) => e.classList.contains('active')));
  const pickerReady = await page.evaluate(() => typeof openLoaderPicker === 'function' && !!document.getElementById('dl-loader-install'));
  check('加载器弹窗有「安装此版本」按钮', pickerReady);
  await page.evaluate(() => openLoaderPicker('1.21.4'));
  await sleep(900);
  check('加载器弹窗可见', await page.$eval('#modal-loader', (el) => !el.hidden));
  const rowBtns = await page.$$eval('#dl-loader-list .ver-row .btn', (bs) => bs.map((b) => b.textContent.trim()));
  check('加载器版本行按钮为「选择」', rowBtns.length > 0 && rowBtns.every((x) => /选择/.test(x)) && !rowBtns.some((x) => /^安装$/.test(x)));
  check('未选版本时「安装此版本」禁用', await page.$eval('#dl-loader-install', (b) => b.disabled) === true);
  await page.$$eval('#dl-loader-list .ver-row .btn', (bs) => bs[0].click());
  await sleep(300);
  const selState = await page.evaluate(() => ({
    selectedRows: document.querySelectorAll('#dl-loader-list .ver-row.dl-selected').length,
    btnText: document.querySelector('#dl-loader-list .ver-row .btn').textContent.trim(),
    installDisabled: document.getElementById('dl-loader-install').disabled,
    hint: document.getElementById('dl-loader-hint').textContent,
  }));
  check('点「选择」后行高亮且只选中一行', selState.selectedRows === 1);
  check('点「选择」后按钮变「已选择」', selState.btnText === '已选择');
  check('选中后「安装此版本」可用', selState.installDisabled === false);
  check('选中后提示显示将安装的版本', /已选择/.test(selState.hint));
  await page.screenshot({ path: '/tmp/smoke/m2c-loader-picker.png' });

  await page.evaluate(() => { window.__SLOW_INSTALL__ = true; });
  await page.$eval('#dl-loader-install', (b) => b.click());
  await sleep(400);
  const afterClick = await page.evaluate(() => ({
    modalHidden: document.getElementById('modal-loader').hidden,
    gameActive: document.getElementById('page-game').classList.contains('active'),
    downloadActive: document.getElementById('page-download').classList.contains('active'),
    installProgressHidden: document.getElementById('install-progress').hidden,
    launchProgressHidden: document.getElementById('launch-progress').hidden,
    launchText: document.getElementById('btn-launch-text').textContent,
  }));
  check('点「安装此版本」后弹窗关闭', afterClick.modalHidden === true);
  check('自动切回首页（进度条所在页）', afterClick.gameActive === true && afterClick.downloadActive === false);
  check('首页版本卡片进度条可见', afterClick.installProgressHidden === false);
  check('首页启动按钮上方进度条可见', afterClick.launchProgressHidden === false);
  check('启动按钮显示「下载中…」', /下载中/.test(afterClick.launchText));

  await page.evaluate(() => onProgress({ stage: 'downloading', percent: 42, message: '正在下载 Fabric 0.16.10', speed: 1024 * 512 }));
  await sleep(200);
  const progState = await page.evaluate(() => ({
    ipWidth: document.getElementById('ip-fill').style.width,
    lpWidth: document.getElementById('lp-fill').style.width,
    ipText: document.getElementById('ip-text').textContent,
    lpText: document.getElementById('lp-text').textContent,
    cancelVisible: !document.getElementById('btn-install-cancel').hidden,
  }));
  check('版本卡片进度条百分比更新(42%)', progState.ipWidth === '42%');
  check('启动按钮进度条百分比更新(42%)', progState.lpWidth === '42%');
  check('进度条显示下载速度', /MB|KB|B\/s/.test(progState.lpText));
  check('取消按钮可见', progState.cancelVisible === true);
  await page.screenshot({ path: '/tmp/smoke/m2d-loader-progress.png' });

  await sleep(2300);
  const doneState = await page.evaluate(() => ({
    launchText: document.getElementById('btn-launch-text').textContent,
    installDisabled: document.getElementById('dl-loader-install').disabled,
    installBtnText: document.getElementById('dl-loader-install').textContent,
  }));
  check('安装完成后启动按钮恢复「开始游戏」', /开始游戏/.test(doneState.launchText));
  check('安装完成后「安装此版本」按钮复位', /安装此版本/.test(doneState.installBtnText));

  await page.goto('http://127.0.0.1:38180/index.html?page=settings&scat=launcher', { waitUntil: 'networkidle0' });
  await sleep(900);
  check('迁移旧数据按钮可见', await page.$eval('#sp-btn-migrate-root', (el) => !el.hidden));
  await page.screenshot({ path: '/tmp/smoke/m3-settings-launcher.png' });

  
  await page.$eval('#sp-btn-pick-bg', (el) => el.click());
  await sleep(600);
  const bgOn = await page.evaluate(() => ({
    hidden: document.getElementById('bg-layer').hidden,
    img: document.getElementById('bg-layer').style.backgroundImage,
    hasClass: document.body.classList.contains('has-bg'),
    name: document.getElementById('sp-bg-name').textContent,
    resetVisible: !document.getElementById('sp-btn-reset-bg').hidden,
  }));
  check('背景层显示且带 backgroundImage', !bgOn.hidden && /^url\(/.test(bgOn.img));
  check('body.has-bg 类已加', bgOn.hasClass);
  check('背景名展示 mock-像素晚霞.svg', bgOn.name === 'mock-像素晚霞.svg');
  check('恢复默认按钮可见', bgOn.resetVisible);
  await page.screenshot({ path: '/tmp/smoke/m3b-background.png' });
  await page.$eval('#sp-btn-reset-bg', (el) => el.click());
  await sleep(400);
  const bgOff = await page.evaluate(() => ({
    hidden: document.getElementById('bg-layer').hidden,
    hasClass: document.body.classList.contains('has-bg'),
    resetVisible: !document.getElementById('sp-btn-reset-bg').hidden,
  }));
  check('恢复默认后背景层隐藏', bgOff.hidden && !bgOff.hasClass && !bgOff.resetVisible);

  
  const accentBefore = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--accent').trim());
  await page.$eval('.set-swatch[data-accent="cyan"]', (el) => el.click());
  await sleep(300);
  const accentAfter = await page.evaluate(() => ({
    accent: getComputedStyle(document.documentElement).getPropertyValue('--accent').trim(),
    topbarBg: getComputedStyle(document.getElementById('topbar')).backgroundImage,
  }));
  check('强调色切换生效（pink → cyan）', accentBefore === '#ec4899' && accentAfter.accent === '#06b6d4');
  check('顶部导航栏使用主题色渐变', /linear-gradient/.test(accentAfter.topbarBg) && accentAfter.topbarBg.includes('rgb(6, 182, 212)'));
  await page.screenshot({ path: '/tmp/smoke/m3c-accent-cyan.png' });

  
  await page.goto('http://127.0.0.1:38180/index.html', { waitUntil: 'networkidle0' });
  await sleep(900);
  await page.$eval('#log-details', (el) => { el.open = true; });
  await sleep(200);
  check('日志区有「分析报错」按钮', await page.$eval('#btn-ai-analyze', (el) => !!el));
  await page.$eval('#btn-ai-analyze', (el) => el.click());
  await sleep(1500);
  const aiPanel = await page.evaluate(() => ({
    visible: !document.getElementById('modal-ai').hidden,
    summary: document.getElementById('ai-summary').textContent,
    causes: document.querySelectorAll('#ai-causes .ai-cause').length,
    solutions: document.querySelectorAll('#ai-solutions .ai-solution').length,
    fixBtns: document.querySelectorAll('#ai-solutions .ai-fix-btn').length,
    confidence: document.getElementById('ai-confidence').textContent,
  }));
  check('AI 分析弹窗可见', aiPanel.visible);
  check('AI 给出核心原因摘要', aiPanel.summary.length > 5);
  check('AI 原因列表已渲染', aiPanel.causes >= 1);
  check('AI 解决方案已渲染', aiPanel.solutions >= 1);
  check('每条方案带「帮我解决」按钮', aiPanel.fixBtns >= 1);
  await page.screenshot({ path: '/tmp/smoke/m3d-ai-panel.png' });

  
  await page.$eval('#ai-solutions .ai-fix-btn', (el) => el.click());
  await sleep(1200);
  const aiApplied = await page.evaluate(() => ({
    toast: document.body.innerText.includes('已应用') || document.body.innerText.includes('重启'),
  }));
  check('「帮我解决」触发自动处理', aiApplied.toast);

  
  await page.goto('http://127.0.0.1:38180/index.html?page=wiki&wikiv=1.20.1&wikidetail=1', { waitUntil: 'networkidle0' });
  await sleep(1200);
  const docLen = await page.$eval('#wd-notes .wiki-doc', (el) => el.textContent.length).catch(() => -1);
  await page.screenshot({ path: '/tmp/smoke/m4-wiki-notes.png' });
  check('wiki-doc 正文渲染', docLen > 0);
  console.log('     wiki-doc 正文字符数:', docLen);

  await page.goto('http://127.0.0.1:38180/index.html?page=settings', { waitUntil: 'networkidle0' });
  await sleep(900);
  check('设置页有「下载选择」入口', await page.$eval('.set-rail-item[data-scat="download"]', (el) => !!el));
  await page.$eval('.set-rail-item[data-scat="download"]', (el) => el.click());
  await sleep(900);
  const dlInfo = await page.evaluate(() => ({
    paneActive: document.querySelector('.set-pane[data-spane="download"]').classList.contains('active'),
    fieldCount: document.querySelectorAll('#dl-console .dl-field').length,
    expertHidden: document.querySelectorAll('#dl-console .dl-field.dl-expert').length > 0
      && [...document.querySelectorAll('#dl-console .dl-field.dl-expert')].every((e) => e.classList.contains('dl-hidden')),
    rangeCount: document.querySelectorAll('#dl-console input[type="range"]').length,
    toggleCount: document.querySelectorAll('#dl-console input[type="checkbox"][data-dl]').length,
    selectCount: document.querySelectorAll('#dl-console select[data-dl]').length,
    textCount: document.querySelectorAll('#dl-console input[type="text"][data-dl]').length,
  }));
  await page.screenshot({ path: '/tmp/smoke/m5-download-console.png' });
  check('下载选择 pane 激活', dlInfo.paneActive);
  check('下载参数渲染 60 项', dlInfo.fieldCount === 60);
  check('高级项默认折叠', dlInfo.expertHidden);
  check('四类控件齐全(滑杆/开关/下拉/文本)', dlInfo.rangeCount > 0 && dlInfo.toggleCount > 0 && dlInfo.selectCount > 0 && dlInfo.textCount > 0);
  console.log(`     控件分布: range=${dlInfo.rangeCount} toggle=${dlInfo.toggleCount} select=${dlInfo.selectCount} text=${dlInfo.textCount}`);

  await page.$eval('#dl-show-advanced', (el) => { el.checked = true; el.dispatchEvent(new Event('change', { bubbles: true })); });
  await sleep(300);
  const expertShown = await page.$$eval('#dl-console .dl-field.dl-expert', (els) => els.every((e) => !e.classList.contains('dl-hidden')));
  check('勾选显示高级后展开', expertShown);

  await page.$eval('#dl-console input[data-dl="maxConcurrent"]', (el) => { el.value = 16; el.dispatchEvent(new Event('input', { bubbles: true })); });
  await sleep(200);
  const dirtyText = await page.$eval('#dl-console-status', (el) => el.textContent);
  check('修改参数提示未保存', /未保存/.test(dirtyText));
  await page.screenshot({ path: '/tmp/smoke/m5b-download-dirty.png' });
  await page.$eval('#dl-btn-save-bottom', (el) => el.click());
  await sleep(500);
  const savedText = await page.$eval('#dl-console-status', (el) => el.textContent);
  check('保存后提示已生效', /已保存/.test(savedText));

  await page.evaluate(() => { window.confirm = () => true; });
  await page.$eval('#dl-btn-reset', (el) => el.click());
  await sleep(500);
  const resetVal = await page.$eval('#dl-console input[data-dl="maxConcurrent"]', (el) => el.value);
  const resetText = await page.$eval('#dl-console-status', (el) => el.textContent);
  check('恢复默认后数值回到 8', resetVal === '8');
  check('恢复默认提示可见', /默认/.test(resetText));

  await page.$eval('.set-rail-item[data-scat="about"]', (el) => el.click());
  await sleep(400);
  const legal = await page.evaluate(() => ({
    chapterCount: document.querySelectorAll('.legal-box h3').length,
    tocCount: document.querySelectorAll('.legal-toc a').length,
    textLen: document.querySelector('.legal-box').textContent.length,
    hasDisclaimer: document.querySelector('.legal-box').textContent.includes('免责声明'),
    hasPrivacy: document.querySelector('.legal-box').textContent.includes('隐私与数据'),
    mitLicense: document.querySelector('.legal-box').textContent.includes('Permission is hereby granted, free of charge'),
    separateNotice: document.querySelector('.legal-box').textContent.includes('DISTRIBUTION-NOTICE.md')
      || document.querySelector('.legal-box').textContent.includes('NCL 分发版保护与衍生约束声明'),
    noCustomLicense: !document.querySelector('.legal-box').textContent.includes('NCL Source-Available'),
    noShareAlikeCoercion: !/必须以本协议.*向后续接收者开放|必须以.*相同方式.*开放/.test(document.querySelector('.legal-box').textContent)
      && document.querySelector('.legal-box').textContent.includes('不要求'),
    namingRule: document.querySelector('.legal-box').textContent.includes('可以任意命名')
      && document.querySelector('.legal-box').textContent.includes('不强制衍生版在名称中保留原项目名称'),
    distProtected: document.querySelector('.legal-box').textContent.includes('不允许查看其内部代码或加以改动')
      && document.querySelector('.legal-box').textContent.includes('内置凭证')
      && document.querySelector('.legal-box').textContent.includes('逆向'),
    antiSaas: document.querySelector('.legal-box').textContent.includes('网络服务中的约束'),
    antiSplit: document.querySelector('.legal-box').textContent.includes('禁止拆分与模块化规避'),
    indirectExtract: document.querySelector('.legal-box').textContent.includes('内存转储')
      && document.querySelector('.legal-box').textContent.includes('网络抓包'),
    breachRemedy: document.querySelector('.legal-box').textContent.includes('违约后果与救济'),
    goodFaith: document.querySelector('.legal-box').textContent.includes('诚信解释与反规避总则')
      && document.querySelector('.legal-box').textContent.includes('看似符合某条款字面'),
    antiAbuse: document.querySelector('.legal-box').textContent.includes('禁止恶意滥用与破坏性行为')
      && document.querySelector('.legal-box').textContent.includes('危害网络安全'),
    supplyChain: document.querySelector('.legal-box').textContent.includes('供应链与生态安全')
      && document.querySelector('.legal-box').textContent.includes('投毒'),
    tenQa: document.querySelector('.legal-box').textContent.includes('常见的十种质疑')
      && document.querySelector('.legal-box').textContent.includes('开发者本人也无权将其开源'),
    lawChapter: document.querySelector('.legal-box').textContent.includes('适用法律与合规'),
    lawCyber: document.querySelector('.legal-box').textContent.includes('第二十九条')
      && document.querySelector('.legal-box').textContent.includes('2026 年 1 月 1 日'),
    lawCriminal: document.querySelector('.legal-box').textContent.includes('第二百八十五条')
      && document.querySelector('.legal-box').textContent.includes('第二百八十六条'),
    lawCopyrightLimit: /第五十条第（五）项/.test(document.querySelector('.legal-box').textContent)
      && document.querySelector('.legal-box').textContent.includes('不禁止'),
    lawTrademarkCareful: document.querySelector('.legal-box').textContent.includes('反不正当竞争法')
      && document.querySelector('.legal-box').textContent.includes('若相关标识尚未注册'),
    mitLead: document.querySelector('.legal-lead') && document.querySelector('.legal-lead').textContent.includes('本条款严格遵循MIT协议开源'),
    scrollable: document.querySelector('.legal-box').scrollHeight > document.querySelector('.legal-box').clientHeight,
  }));
  await page.screenshot({ path: '/tmp/smoke/m6-legal.png' });
  check('法律条款 11 章齐全', legal.chapterCount === 11);
  check('目录 11 项', legal.tocCount === 11);
  check('条款正文详尽(>2000字)', legal.textLen > 2000);
  check('含免责声明与隐私章节', legal.hasDisclaimer && legal.hasPrivacy);
  check('源码采用标准 MIT 许可证', legal.mitLicense);
  check('引用独立分发保护声明', legal.separateNotice);
  check('无自定义协议取代 MIT', legal.noCustomLicense);
  check('不强制相同方式开源', legal.noShareAlikeCoercion);
  check('衍生版可自由命名（MIT 合规）', legal.namingRule);
  check('分发版禁看禁改+凭证受保护', legal.distProtected);
  check('网络服务受商标/滥用约束', legal.antiSaas);
  check('拆分模块化不能规避', legal.antiSplit);
  check('间接提取凭证也禁止', legal.indirectExtract);
  check('违约终止与救济条款', legal.breachRemedy);
  check('诚信解释与反规避总则', legal.goodFaith);
  check('禁止恶意滥用与破坏性行为', legal.antiAbuse);
  check('供应链安全条款', legal.supplyChain);
  check('十问十答回怼质疑', legal.tenQa);
  check('新增适用法律与合规章节', legal.lawChapter);
  check('网络安全法用现行第29条(2026施行)', legal.lawCyber);
  check('刑法285/286条准确引用', legal.lawCriminal);
  check('著作权反向工程限缩不打架', legal.lawCopyrightLimit);
  check('商标未注册的谨慎表述', legal.lawTrademarkCareful);
  check('开头声明严格遵循 MIT', legal.mitLead);
  check('长文本可滚动', legal.scrollable);
  console.log(`     法律条款 ${legal.chapterCount} 章，正文 ${legal.textLen} 字`);

  await browser.close();
  srv.close();
  console.log(failures === 0 ? '=== 全部通过 ===' : `=== ${failures} 项失败 ===`);
  process.exit(failures === 0 ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
