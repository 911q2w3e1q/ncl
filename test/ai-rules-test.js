'use strict';

const assert = require('assert');
const { analyzeByRules } = require('../main/ai-rules');

const CASES = [
  { name: 'OOM', ctx: { errorLines: ['java.lang.OutOfMemoryError: Java heap space'], exitCode: 1 }, expectTitle: '内存不足' },
  { name: 'Java 版本不匹配', ctx: { errorLines: ['java.lang.UnsupportedClassVersionError: class file version 61.0'], exitCode: 1 }, expectTitle: 'Java 版本' },
  { name: 'Mixin 冲突', ctx: { errorLines: ['org.spongepowered.asm.mixin.throwables.MixinApplyError: Mixin apply failed'], exitCode: 1 }, expectTitle: 'Mixin' },
  { name: '缺少依赖', ctx: { errorLines: ['net.minecraft.client.Minecraft: Mod sodium requires forge 1.20.1-47.1.0'], exitCode: 1 }, expectTitle: '缺少依赖' },
  { name: 'OpenGL 失败', ctx: { errorLines: ['org.lwjgl.opengl.GLFWException: Failed to create window'], exitCode: 1 }, expectTitle: 'OpenGL' },
  { name: '内存参数过小', ctx: { errorLines: ['some error'], settings: { jvmArgs: '-Xmx1024M' }, exitCode: 1 }, expectTitle: '分配内存偏小' },
];

let pass = 0, fail = 0;
for (const c of CASES) {
  try {
    const r = analyzeByRules(c.ctx);
    const titles = r.causes.map((x) => x.title).join(' | ');
    assert.ok(r.matched, '未命中任何规则');
    assert.ok(titles.includes(c.expectTitle), `期望命中「${c.expectTitle}」，实际：${titles || '(无)'}`);
    pass++; console.log(`✓ [${c.name}] → ${titles}`);
  } catch (e) { fail++; console.log(`✗ [${c.name}] ${e.message}`); }
}

(function negative() {
  try {
    const r = analyzeByRules({ errorLines: ['some error'], settings: { jvmArgs: '-Xmx4G' }, exitCode: 1 });
    const titles = r.causes.map((x) => x.title).join(' | ');
    assert.ok(!titles.includes('分配内存偏小'), `-Xmx4G 不应报内存偏小，实际：${titles}`);
    pass++; console.log(`✓ [-Xmx4G 负样本] 未误报内存偏小 → ${titles}`);
  } catch (e) { fail++; console.log(`✗ [-Xmx4G 负样本] ${e.message}`); }
})();

(function unitConvert() {
  const r = analyzeByRules({ errorLines: ['some error'], settings: { jvmArgs: '-Xmx512M' }, exitCode: 1 });
  const titles = r.causes.map((x) => x.title).join(' | ');
  try { assert.ok(titles.includes('分配内存偏小'), `-Xmx512M 应报内存偏小，实际：${titles}`); pass++; console.log('✓ [-Xmx512M] 正确报内存偏小'); }
  catch (e) { fail++; console.log('✗ [-Xmx512M] ' + e.message); }
})();

console.log(`\n规则测试：${pass} 通过 / ${fail} 失败`);
process.exit(fail ? 1 : 0);
