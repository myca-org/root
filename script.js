document.addEventListener('DOMContentLoaded', () => {
  // Route Thread links to same-origin paths when served via the /myca proxy;
  // otherwise keep the production https://thread.myca.one links from index.html.
  if (window.location.pathname.startsWith('/myca')) {
    document.querySelectorAll('[data-thread-link]').forEach((link) => {
      const target = link.getAttribute('data-thread-link') || '/dashboard';
      link.setAttribute('href', target);
    });
  }

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const slides = Array.from(document.querySelectorAll('[data-slide]'));

  const state = slides.map((slide, idx) => ({
    slide,
    stage: slide.querySelector('.slide-stage'),
    opacity: idx === 0 ? 1 : 0,
    y: idx === 0 ? 0 : 40,
    scale: idx === 0 ? 1 : 0.94,
    blur: idx === 0 ? 0 : 6,
  }));

  let rafId = null;

  function updateTargets() {
    const vh = window.innerHeight || 1;
    let needsMore = false;

    state.forEach((item) => {
      const rect = item.slide.getBoundingClientRect();
      const slideCenter = rect.top + rect.height / 2;
      const viewCenter = vh / 2;
      const offset = Math.max(-1, Math.min(1, (slideCenter - viewCenter) / vh));
      const abs = Math.abs(offset);

      const targetOpacity = Math.max(0, 1 - abs * 1.45);
      const targetY = offset * 48;
      const targetScale = 1 - abs * 0.055;
      const targetBlur = abs * 6;

      const lerp = 0.16;
      item.opacity += (targetOpacity - item.opacity) * lerp;
      item.y += (targetY - item.y) * lerp;
      item.scale += (targetScale - item.scale) * lerp;
      item.blur += (targetBlur - item.blur) * lerp;

      if (
        Math.abs(targetOpacity - item.opacity) > 0.002 ||
        Math.abs(targetY - item.y) > 0.05 ||
        Math.abs(targetScale - item.scale) > 0.0005 ||
        Math.abs(targetBlur - item.blur) > 0.02
      ) {
        needsMore = true;
      } else {
        item.opacity = targetOpacity;
        item.y = targetY;
        item.scale = targetScale;
        item.blur = targetBlur;
      }

      if (item.stage) {
        item.stage.style.opacity = item.opacity.toFixed(3);
        item.stage.style.transform = `translate3d(0, ${item.y.toFixed(2)}px, 0) scale(${item.scale.toFixed(4)})`;
        item.stage.style.filter = item.blur > 0.1 ? `blur(${item.blur.toFixed(2)}px)` : 'none';
        item.stage.style.pointerEvents = item.opacity > 0.25 ? 'auto' : 'none';
      }
    });

    if (needsMore) {
      rafId = requestAnimationFrame(updateTargets);
    } else {
      rafId = null;
    }
  }

  function scheduleTick() {
    if (!rafId) {
      rafId = requestAnimationFrame(updateTargets);
    }
  }

  if (!prefersReduced && slides.length) {
    // Snap initial state cleanly without initial lag
    const vh = window.innerHeight || 1;
    state.forEach((item) => {
      const rect = item.slide.getBoundingClientRect();
      const offset = Math.max(-1, Math.min(1, (rect.top + rect.height / 2 - vh / 2) / vh));
      const abs = Math.abs(offset);
      item.opacity = Math.max(0, 1 - abs * 1.45);
      item.y = offset * 48;
      item.scale = 1 - abs * 0.055;
      item.blur = abs * 6;
    });
    updateTargets();

    window.addEventListener('scroll', scheduleTick, { passive: true });
    window.addEventListener('resize', scheduleTick, { passive: true });
  }

  const toast = document.getElementById('copyToast');
  let toastTimer = null;

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('is-visible');
    }, 2400);
  }

  document.querySelectorAll('[data-copy-email]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const email = btn.getAttribute('data-copy-email');
      if (!email) return;

      let copied = false;
      if (navigator.clipboard && window.isSecureContext) {
        try {
          await navigator.clipboard.writeText(email);
          copied = true;
        } catch {
          copied = false;
        }
      }

      if (!copied) {
        const input = document.createElement('input');
        input.value = email;
        input.setAttribute('readonly', '');
        input.style.position = 'absolute';
        input.style.left = '-9999px';
        document.body.appendChild(input);
        input.select();
        copied = document.execCommand('copy');
        document.body.removeChild(input);
      }

      showToast(copied ? `Copied ${email}` : email);
    });
  });
});
