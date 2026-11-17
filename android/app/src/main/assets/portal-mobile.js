(() => {
  if (!['www.aho-eg.com', 'aho-eg.com'].includes(location.hostname) || window.__ahoMobileShell) return;
  window.__ahoMobileShell = true;
  const style = document.createElement('style');
  style.textContent = '[data-aho-fitted-menu]{position:fixed!important;inset-inline:auto!important;right:auto!important;margin:0!important;box-sizing:border-box;overflow-y:auto;z-index:9999!important}';
  document.head.appendChild(style);
  let frame;
  const fit = () => {
    document.querySelectorAll('[role="menu"]').forEach(menu => {
      const trigger = menu.parentElement?.querySelector('[aria-haspopup="menu"]');
      if (!trigger) return;
      const box = menu.getBoundingClientRect();
      if (!menu.hasAttribute('data-aho-fitted-menu') && box.left >= 8 && box.right <= innerWidth - 8 && box.bottom <= innerHeight - 8) return;
      const anchor = trigger.getBoundingClientRect();
      const width = Math.min(224, innerWidth - 16);
      const top = Math.min(anchor.bottom + 8, Math.max(8, innerHeight - 80));
      menu.setAttribute('data-aho-fitted-menu', '');
      menu.style.width = `${width}px`;
      menu.style.left = `${Math.max(8, Math.min(anchor.left, innerWidth - width - 8))}px`;
      menu.style.top = `${top}px`;
      menu.style.maxHeight = `${Math.max(64, innerHeight - top - 8)}px`;
    });
  };
  const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(fit); };
  new MutationObserver(schedule).observe(document.body, {childList:true, subtree:true});
  addEventListener('resize', schedule);
  addEventListener('scroll', schedule, true);
  fit();
})();