<template>
  <footer class="app-footer">
    <div class="content-width app-footer__inner">
      <span class="app-footer__brand">WEB<span>COMICS</span></span>
      <span class="muted">Читайте, оценивайте, обсуждайте.</span>
      <nav class="app-footer__links" aria-label="Навигация в подвале">
        <router-link :to="{ name: 'catalog' }">Каталог</router-link>
        <router-link :to="{ name: 'catalog', query: { sort: 'popular' } }">
          Популярное
        </router-link>
        <router-link :to="{ name: 'home' }">О проекте</router-link>
      </nav>
    </div>
  </footer>
</template>

<style scoped>
.app-footer {
  position: relative;
  z-index: 1;
  margin-top: 48px;
  border-top: 1px solid var(--border);
  background: color-mix(in srgb, var(--surface) 55%, transparent);
  color: var(--text-muted);
}

.app-footer__inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 22px 0;
  font-size: 0.82rem;
}

.app-footer__brand {
  color: var(--text-strong);
  font-family: var(--font-display);
  font-size: 1.4rem;
  letter-spacing: 0.04em;
}

.app-footer__brand span {
  color: var(--accent);
}

.app-footer__links {
  display: flex;
  gap: 14px;
}

.app-footer__links a {
  color: var(--text-muted);
  font-weight: 700;
  text-decoration: none;
}

.app-footer__links a:hover {
  color: var(--accent);
}

@media (max-width: 1100px) {
  .app-footer {
    margin-bottom: 84px;
  }
}
</style>
