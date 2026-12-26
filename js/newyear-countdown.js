/* ============================================================================
 *  NB频道 · 节日倒计时（元旦 → 春节）
 *  2026-12-20 创建 / 2026-12-26 改成两段
 *
 *  放在首页数据条下面，自动插入，不用改页面结构。
 *
 *  阶段：
 *    · 2027-01-01 前          → 「距 2027 元旦还有 …」
 *    · 元旦当天（1/1）         → 「🎉 2027 元旦快乐！」
 *    · 1/2 ~ 2/5（除夕前）     → 「🧨 距 2027 春节还有 …」
 *    · 春节当天 ~ 正月十五      → 「🧨 2027 春节快乐！」
 *    · 正月十六起              → 自动隐藏
 *
 *  春节日期 = 2027-02-06（正月初一），与 themes.css 的春节主题窗口一致。
 *  样式走站点变量（--brand / --ink / --line / --card），深色自动跟随。
 * ========================================================================== */
(function () {
  'use strict';

  var YEAR = 2027;

  // 北京时间
  var NY      = new Date(YEAR + '-01-01T00:00:00+08:00').getTime();  // 元旦
  var NY_END  = NY + 24 * 3600 * 1000;                              // 元旦当天结束
  var SPRING  = new Date(YEAR + '-02-06T00:00:00+08:00').getTime();  // 春节（正月初一）
  var SPRING_END = new Date(YEAR + '-02-21T00:00:00+08:00').getTime(); // 正月十六 0 点

  var now = Date.now();
  if (now >= SPRING_END) return;         // 过完正月十五就不显示

  /* ---------- 样式 ---------- */
  var css = ''
    + '.nycd{display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;'
    + 'margin:0 auto 18px;padding:9px 18px;max-width:1080px;border-radius:14px;'
    + 'background:linear-gradient(135deg,rgba(59,130,246,.10),rgba(139,92,246,.10));'
    + 'border:1px solid var(--line);color:var(--ink);font-size:.92rem;line-height:1.5;'
    + 'box-shadow:0 6px 18px -12px rgba(59,130,246,.5)}'
    + '.nycd .nycd-label{font-weight:700;letter-spacing:.5px;white-space:nowrap}'
    + '.nycd .nycd-label b{color:var(--brand);font-weight:800}'
    + '.nycd .nycd-nums{display:flex;align-items:baseline;gap:6px;font-variant-numeric:tabular-nums}'
    + '.nycd .nycd-cell{font-family:ui-monospace,Consolas,monospace;font-size:1.05rem;'
    + 'font-weight:800;color:var(--brand)}'
    + '.nycd .nycd-unit{font-size:.78rem;color:var(--ink-soft);margin-right:4px}'
    + '.nycd .nycd-sep{color:var(--ink-faint);font-weight:700}'
    + '.nycd .nycd-done{font-weight:800;color:var(--brand);font-size:1rem}'
    + '@media(max-width:640px){'
    + '.nycd{padding:8px 12px;font-size:.82rem;gap:6px}'
    + '.nycd .nycd-cell{font-size:.95rem}'
    + '}';
  var st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  /* ---------- 结构 ---------- */
  var bar = document.createElement('div');
  bar.className = 'nycd';
  bar.id = 'newYearCountdown';
  bar.innerHTML =
    '<span class="nycd-label"></span>'
    + '<span class="nycd-nums" id="nycdNums">'
    +   '<span class="nycd-cell" id="nycdD">--</span><span class="nycd-unit">天</span>'
    +   '<span class="nycd-cell" id="nycdH">--</span><span class="nycd-unit">时</span>'
    +   '<span class="nycd-cell" id="nycdM">--</span><span class="nycd-unit">分</span>'
    +   '<span class="nycd-cell" id="nycdS">--</span><span class="nycd-unit">秒</span>'
    + '</span>';

  /* 插到首页数据条下面（公告栏在页面中部，太靠下）。
     .hero / .stat-bar 是别的脚本后来生成的，所以要等；
     等不到（比如别的页面没有这两个块）才退到公告栏后面。 */
  function placeCountdown(allowFallback){
    if (bar.parentNode) return true;
    /* 首页用 .stat-bar（老版），Beta 用 .stats —— 两个都认 */
    var statBar = document.querySelector('.stat-bar') || document.querySelector('.stats');
    var hero = document.querySelector('.hero');
    if (statBar && statBar.parentNode) {
      statBar.parentNode.insertBefore(bar, statBar.nextSibling);
      return true;
    }
    if (hero && hero.parentNode) {
      hero.parentNode.insertBefore(bar, hero.nextSibling);
      return true;
    }
    if (allowFallback) {
      var anchor = document.getElementById('announcementBar');
      if (anchor && anchor.parentNode) {
        anchor.parentNode.insertBefore(bar, anchor.nextSibling);
        return true;
      }
    }
    return false;
  }
  if (!placeCountdown(false)) {
    var tries = 0;
    var timer = setInterval(function(){
      if (placeCountdown(false)) { clearInterval(timer); return; }
      if (++tries >= 20) { clearInterval(timer); placeCountdown(true); }
    }, 150);
    window.addEventListener('load', function(){
      if (!placeCountdown(false)) placeCountdown(true);
    });
  }

  /* ---------- 走秒 ---------- */
  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  function tick() {
    var now = Date.now();
    var label = bar.querySelector('.nycd-label');
    var nums  = document.getElementById('nycdNums');

    /* 过完正月十五：整条撤掉 */
    if (now >= SPRING_END && bar.parentNode) {
      bar.parentNode.removeChild(bar);
      return;
    }

    /* 阶段一：距元旦 */
    var target = null, prefix = '', done = '', showNums = false;
    if (now < NY) {
      target = NY; prefix = '🎆 距 <b>' + YEAR + '</b> 元旦还有';
    } else if (now < NY_END) {
      done = '🎉 ' + YEAR + ' 新年快乐！';
    } else if (now < SPRING) {
      target = SPRING; prefix = '🧨 距 <b>' + YEAR + '</b> 春节还有';
    } else {
      done = '🧨 ' + YEAR + ' 春节快乐！';
    }

    if (!target) {
      if (label) label.style.display = 'none';
      if (nums) nums.innerHTML = '<span class="nycd-done">' + done + '</span>';
      return;
    }

    if (label) { label.style.display = ''; label.innerHTML = prefix; }
    var left = target - now;
    var sec = Math.floor(left / 1000);
    var d = Math.floor(sec / 86400); sec %= 86400;
    var h = Math.floor(sec / 3600);  sec %= 3600;
    var m = Math.floor(sec / 60);
    var s2 = sec % 60;

    function set(id, v) { var el = document.getElementById(id); if (el) el.textContent = pad(v); }
    if (nums && !document.getElementById('nycdD')) {
      /* 刚从「节日当天」切回倒计时：重建数字结构 */
      nums.innerHTML =
        '<span class="nycd-cell" id="nycdD">--</span><span class="nycd-unit">天</span>' +
        '<span class="nycd-cell" id="nycdH">--</span><span class="nycd-unit">时</span>' +
        '<span class="nycd-cell" id="nycdM">--</span><span class="nycd-unit">分</span>' +
        '<span class="nycd-cell" id="nycdS">--</span><span class="nycd-unit">秒</span>';
    }
    set('nycdD', d); set('nycdH', h); set('nycdM', m); set('nycdS', s2);
  }

  tick();
  setInterval(tick, 1000);
})();
