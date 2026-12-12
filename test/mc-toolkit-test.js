'use strict';
const assert = require('assert');
const m = require('../main/mc-toolkit.js');

let passed = 0, failed = 0;
function ok(name, fn) {
  try { fn(); console.log('  ✓ ' + name); passed++; }
  catch (e) { console.error('  ✗ ' + name + ' — ' + e.message); failed++; }
}

console.log('MC 工具百宝箱测试');

ok('随机种子是可解析整数字符串', () => {
  for (let i = 0; i < 20; i++) {
    const s = m.randSeed();
    assert(/^-?\d+$/.test(s));
    assert(Math.abs(Number(s)) <= 0x800000000000);
  }
});

ok('随机种子具备随机性', () => {
  const set = new Set();
  for (let i = 0; i < 30; i++) set.add(m.randSeed());
  assert(set.size > 25);
});

ok('文字转种子稳定且为整数', () => {
  const a = m.seedFromText('hello');
  const b = m.seedFromText('hello');
  assert.equal(a, b);
  assert(/^-?\d+$/.test(String(a)));
  assert.notEqual(m.seedFromText('hello'), m.seedFromText('world'));
});

ok('主世界转地狱坐标', () => {
  assert.deepEqual(m.overworldToNether(100, -8), { x: 12, z: -1 });
  assert.deepEqual(m.overworldToNether(7, 7), { x: 0, z: 0 });
});

ok('地狱转主世界坐标', () => {
  assert.deepEqual(m.netherToOverworld(12, -1), { x: 96, z: -8 });
});

ok('坐标转区块', () => {
  assert.deepEqual(m.toChunk(31, -1), { cx: 1, cz: -1 });
  assert.deepEqual(m.toChunk(16, 16), { cx: 1, cz: 1 });
});

ok('坐标转区域文件名', () => {
  const r = m.toRegion(0, 0);
  assert.equal(r.file, 'r.0.0.mca');
  assert.deepEqual({ rx: r.rx, rz: r.rz }, { rx: 0, rz: 0 });
  const r2 = m.toRegion(10000, -10000);
  assert(/^r\.-?\d+\.-?\d+\.mca$/.test(r2.file));
});

ok('二维与三维距离', () => {
  assert.equal(m.distance2d(0, 0, 3, 4), 5);
  assert.equal(m.distance3d(0, 0, 0, 1, 2, 2), 3);
});

ok('时长转 tick', () => {
  assert.equal(m.ticksFromDuration(0, 0, 0, 1), 20);
  assert.equal(m.ticksFromDuration(0, 0, 1, 0), 1200);
  assert.equal(m.ticksFromDuration(1, 0, 0, 0), 1728000);
});

ok('tick 转时长与 MC 天数', () => {
  const d = m.durationFromTicks(1728000);
  assert.equal(d.days, 1);
  assert.equal(d.mcDays, 72);
  const d2 = m.durationFromTicks(3600);
  assert.equal(d2.hours, 0);
  assert.equal(d2.minutes, 3);
  assert.equal(d2.seconds, 0);
});

ok('tick 转 MC 时钟（0刻=06:00）', () => {
  assert.equal(m.ticksToMcClock(0), '06:00');
  assert.equal(m.ticksToMcClock(6000), '12:00');
  assert.equal(m.ticksToMcClock(12000), '18:00');
  assert.equal(m.ticksToMcClock(18000), '00:00');
  assert.equal(m.ticksToMcClock(24000), '06:00');
});

ok('等级转经验值分段', () => {
  assert.equal(m.levelToXp(0), 0);
  assert.equal(m.levelToXp(15), 315);
  assert.equal(m.levelToXp(16), 352);
  assert.equal(m.levelToXp(30), 1395);
  assert.equal(m.levelToXp(31), 1507);
});

ok('经验值转等级与正向互逆', () => {
  for (const lv of [0, 5, 15, 16, 27, 31, 32, 50]) {
    assert.equal(m.xpToLevel(m.levelToXp(lv)), lv);
  }
  assert.equal(m.xpToLevel(314), 14);
  assert.equal(m.xpToLevel(315), 15);
});

ok('& 转 § 颜色代码', () => {
  assert.equal(m.colorToSection('&cHello &lWorld'), '\u00a7cHello \u00a7lWorld');
  assert.equal(m.colorToSection('no color'), 'no color');
});

ok('§ 转 & 颜色代码', () => {
  assert.equal(m.sectionToColor('\u00a7aGreen'), '&agreen'.replace('green', 'Green'));
});

ok('颜色代码往返', () => {
  const s = '&6Gold &0Black &rReset';
  assert.equal(m.sectionToColor(m.colorToSection(s)), s.toLowerCase() === s ? s : s);
});

ok('解析服务器地址 IPv4 与默认端口', () => {
  assert.deepEqual(m.parseServerAddress('mc.example.com'), { ok: true, host: 'mc.example.com', port: 25565, address: 'mc.example.com:25565', ipv6: false });
  assert.deepEqual(m.parseServerAddress('1.2.3.4:25566'), { ok: true, host: '1.2.3.4', port: 25566, address: '1.2.3.4:25566', ipv6: false });
});

ok('解析服务器地址 IPv6', () => {
  const r = m.parseServerAddress('[2001:db8::1]:25565');
  assert.equal(r.ok, true);
  assert.equal(r.host, '2001:db8::1');
  assert.equal(r.ipv6, true);
  assert.equal(r.address, '[2001:db8::1]:25565');
  assert.equal(m.parseServerAddress('[::1]:25565').address, '[::1]:25565');
});

ok('解析服务器地址非法输入', () => {
  assert.equal(m.parseServerAddress('').ok, false);
  assert.equal(m.parseServerAddress('a b').ok, false);
  assert.equal(m.parseServerAddress('host:70000').ok, false);
  assert.equal(m.parseServerAddress('host:abc').ok, false);
});

ok('版本号比较', () => {
  assert.equal(m.compareVersion('1.20.1', '1.20'), 1);
  assert.equal(m.compareVersion('1.19.4', '1.20'), -1);
  assert.equal(m.compareVersion('1.20', '1.20.0'), 0);
  assert.equal(m.compareVersion('1.20.2', '1.20.10'), -1);
});

ok('Base64 编解码往返含中文', () => {
  const s = '你好 Minecraft §c红';
  assert.equal(m.base64Decode(m.base64Encode(s)), s);
});

ok('文本哈希', () => {
  assert.equal(m.hashText('abc', 'sha256'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  assert.equal(m.hashText('abc', 'md5'), '900150983cd24fb0d6963f7d28e17f72');
  assert.equal(m.hashText('abc', 'sha1'), 'a9993e364706816aba3e25717850c26c9cd0d89d');
  assert.equal(m.hashText('abc', 'bogus'), m.hashText('abc', 'sha256'));
});

ok('JVM 内存建议', () => {
  const r = m.jvmMemoryAdvice(16);
  assert.equal(r.xmx, '-Xmx8G');
  assert.equal(r.xms, '-Xms2G');
  assert(r.args.includes('-Xmx8G'));
  assert(m.jvmMemoryAdvice(2).xmxGb >= 1);
});

ok('退出码解释', () => {
  assert.equal(m.explainExitCode('0').meaning, '正常退出');
  assert.equal(m.explainExitCode(137).known, true);
  assert.equal(m.explainExitCode('99999').known, false);
});

ok('UUID 格式与随机性', () => {
  const u = m.newUuid();
  assert(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(u));
  assert.notEqual(m.newUuid(), m.newUuid());
});

ok('容量格式化与解析', () => {
  assert.equal(m.formatBytes(1048576), '1.0 MB');
  assert.equal(m.parseBytes('1 MB'), 1048576);
  assert.equal(m.parseBytes('2gb'), 2147483648);
  assert.equal(m.parseBytes('bad'), 0);
});

ok('工具清单完整', () => {
  assert(m.TOOLS.length >= 14);
  const keys = new Set(m.TOOLS.map((t) => t.key));
  assert.equal(keys.size, m.TOOLS.length);
});

console.log(`\n结果：${passed} 通过, ${failed} 失败`);
process.exit(failed ? 1 : 0);
