// Posters and project links work independently of playback.
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
document.querySelectorAll('.figure video').forEach(video => {
  const link = video.parentElement;
  let active = false;
  function stop() {
    active = false;
    video.pause();
    video.classList.remove('playing');
  }
  function play() {
    if (reducedMotion.matches || active) return;
    active = true;
    if (!video.hasAttribute('src')) video.src = video.dataset.clip;
    video.muted = true;
    video.play().catch(() => { if (video.paused) stop(); });
  }
  video.addEventListener('playing', () => {
    if (active) video.classList.add('playing');
    else stop();
  });
  link.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') play(); });
  link.addEventListener('pointerleave', stop);
  link.addEventListener('focus', () => { if (link.matches(':focus-visible')) play(); });
  link.addEventListener('blur', stop);
  link.addEventListener('keydown', event => { if (event.key === 'Escape') stop(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  reducedMotion.addEventListener('change', stop);
});

// Keep the first frame visible until both parts of the original GIF are ready.
// The <picture> source also switches back to the still if reduced motion is enabled.
const humanX = document.querySelector('#humanx picture img');
async function loadHumanX() {
  if (!humanX || reducedMotion.matches) return;
  reducedMotion.removeEventListener('change', loadHumanX);
  try {
    const parts = await Promise.all([1, 2].map(async number => {
      const response = await fetch('media/humanx.gif.part' + number);
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response.blob();
    }));
    const gif = new Blob(parts, {type: 'image/gif'});
    if (gif.size !== 14081010) throw new Error('Incomplete GIF');
    const still = humanX.src;
    const animation = URL.createObjectURL(gif);
    humanX.addEventListener('error', () => {
      URL.revokeObjectURL(animation);
      humanX.src = still;
    }, {once: true});
    humanX.src = animation;
  } catch (error) {
    console.warn('Could not load HumanX animation', error);
  }
}
if (reducedMotion.matches) reducedMotion.addEventListener('change', loadHumanX);
else loadHumanX();

// Append #font-check to inspect the actual page. No diagnostics run on normal visits.
(() => {
  const checks = [
    ['思源宋体', 470, 'h1, h2', 'Qihan Zhao', 569.7],
    ['思源宋体', 470, 'h1 span[lang="zh-Hans"]', '赵启涵', 300],
    ['思源宋体', 520, 'h3, h3 a', 'Qihan Zhao', 572.7],
    ['Optima', 400, 'p, p a, nav a, .section-heading span, .references, .references *', 'MPhil HKUST', 605.8],
    ['Optima', 700, '.authors strong', 'MPhil HKUST', 605.8]
  ];
  async function inspectFonts() {
    document.getElementById('qz-type-result')?.remove();
    if (location.hash !== '#font-check') return;
    const panel = document.createElement('aside');
    panel.id = 'qz-type-result';
    panel.style.cssText = 'max-width:796px;margin:24px auto;padding:0 22px;font:15px/1.8 system-ui';
    panel.setAttribute('aria-live', 'polite');
    panel.textContent = '正在检查字体…';
    document.body.prepend(panel);
    const ctx = document.createElement('canvas').getContext('2d');
    const results = [];
    for (const [family, weight, selectors, sample, width] of checks) {
      const font = weight + ' 100px "' + family + '"';
      let message;
      try {
        const faces = await document.fonts.load(font, sample);
        const elements = Array.from(document.getElementById('qihan-research').querySelectorAll(selectors));
        const applied = elements.length > 0 && elements.every(node => {
          const style = getComputedStyle(node);
          return style.fontFamily.replace(/["']/g, '') === family && Number(style.fontWeight) === weight;
        });
        ctx.font = font;
        ctx.fontKerning = 'none';
        const matched = Math.abs(ctx.measureText(sample).width - width) < 1;
        if (!faces.some(f => f.status === 'loaded')) message = '未加载网页字体';
        else if (!applied) message = '页面样式未生效';
        else if (!matched) message = '字宽与打包字体不符';
        else message = '已加载，样式与字宽匹配';
      } catch { message = '无法验证字体加载'; }
      const line = document.createElement('div');
      const label = sample === '赵启涵' ? '赵启涵 · ' : '';
      line.textContent = label + family + ' ' + weight + ' · ' + message;
      results.push(line);
    }
    panel.replaceChildren(...results);
  }
  window.addEventListener('hashchange', inspectFonts);
  inspectFonts();
})();
