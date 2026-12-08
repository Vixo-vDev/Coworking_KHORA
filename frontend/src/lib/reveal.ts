/** Marca los [data-reveal] al entrar en pantalla y escalona los elementos hermanos. */
export function revealOnScroll(root: ParentNode = document) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-revealed');
        observer.unobserve(entry.target);
      }
    },
    { threshold: 0.12, rootMargin: '0px 0px -6% 0px' },
  );

  const seen = new Map<Element | null, number>();
  root.querySelectorAll<HTMLElement>('[data-reveal]').forEach((node) => {
    const index = seen.get(node.parentElement) ?? 0;
    seen.set(node.parentElement, index + 1);
    node.style.setProperty('--stagger', String(Math.min(index, 6)));
    observer.observe(node);
  });

  return () => observer.disconnect();
}

/** Azar determinista para que la decoración quede igual en cada render. */
export function seeded(seed: number) {
  let state = seed % 2147483647 || 1;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}
