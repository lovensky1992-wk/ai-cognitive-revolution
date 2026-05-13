/* html-ppt :: runtime-compat.js
 * Standalone → runtime.js 桥接层
 *
 * 加载顺序: runtime-compat.js → (模板 effects.js) → runtime.js
 *
 * 功能:
 *   1. 容器归一化: 找到实际容器, 确保带 class="deck"
 *   2. Active 类名归一化: .active → .is-active (初始状态)
 *   3. Notes 容器注入: 为没有 .notes 的 slide 创建空 .notes
 *   4. slide-counter 冲突处理: 移除 standalone 自带的计数器（runtime.js 会管理）
 *
 * 设计原则:
 *   - 不拦截 addEventListener（内联 JS 在迁移时已被物理移除）
 *   - 只做 DOM 归一化，不引入运行时逻辑
 *   - 在 DOMContentLoaded 之前同步执行容器归一化
 *   - 在 DOMContentLoaded 之后执行 notes 注入
 */
(function () {
  'use strict';

  /* ========== 1. 容器归一化 ========== */
  /* 在 DOM 解析完成时（同步脚本阶段）找到容器并确保它有 .deck 类
   * runtime.js 用 document.querySelector('.deck') 查找容器
   */
  function normalizeContainer() {
    // 已有 .deck → 不动
    if (document.querySelector('.deck')) return;

    // 按优先级查找 standalone 使用的容器
    var selectors = ['#deck', '.presentation', '.slides-container'];
    for (var i = 0; i < selectors.length; i++) {
      var el = document.querySelector(selectors[i]);
      if (el) {
        el.classList.add('deck');
        return;
      }
    }
  }

  /* ========== 2. Active 类名归一化 ========== */
  /* standalone 的初始 HTML 中第一页带 class="... active"
   * runtime.js 期望 .is-active → 转换
   */
  function normalizeActiveClass() {
    var container = document.querySelector('.deck');
    if (!container) return;

    var slides = container.querySelectorAll('.slide');
    for (var i = 0; i < slides.length; i++) {
      var s = slides[i];
      // 跳过子元素（slide-chrome, slide-body 等）
      if (/slide-(chrome|body|foot|inner|sidebar|counter|content|number)/.test(s.className)) continue;
      if (s.classList.contains('active') && !s.classList.contains('is-active')) {
        s.classList.remove('active');
        s.classList.add('is-active');
      }
    }
  }

  /* ========== 3. Notes 容器注入 ========== */
  /* runtime.js 读 .notes / aside.notes / .speaker-notes 获取笔记内容
   * standalone 模板没有这些元素 → 注入空容器以避免 runtime.js 报 null
   */
  function injectNotes() {
    var container = document.querySelector('.deck');
    if (!container) return;

    var slides = container.querySelectorAll('.slide');
    for (var i = 0; i < slides.length; i++) {
      var s = slides[i];
      if (/slide-(chrome|body|foot|inner|sidebar|counter|content|number)/.test(s.className)) continue;
      if (!s.querySelector('.notes, aside.notes, .speaker-notes')) {
        var notes = document.createElement('div');
        notes.className = 'notes';
        s.appendChild(notes);
      }
    }
  }

  /* ========== 4. 自带 slide-counter 处理 ========== */
  /* 一些 standalone 有自己的 #slide-counter / .slide-counter
   * 不移除（保留视觉设计），但标记让 runtime.js 知道不需要再创建 .slide-number
   */
  function markExistingCounter() {
    var counter = document.querySelector('#slide-counter, .slide-counter');
    if (counter) {
      document.documentElement.setAttribute('data-has-counter', '1');
    }
  }

  /* ========== 执行 ========== */

  // 同步阶段：容器和 active 归一化（runtime.js 依赖 .deck 存在）
  // 注意：此脚本在 <body> 末尾加载，此时 DOM 已解析完成
  normalizeContainer();
  normalizeActiveClass();
  markExistingCounter();

  // DOMContentLoaded 后注入 notes（确保所有 slide 已在 DOM 中）
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectNotes);
  } else {
    injectNotes();
  }

})();
