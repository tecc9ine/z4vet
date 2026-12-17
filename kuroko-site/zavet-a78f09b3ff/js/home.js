// Home route. Uses the same dictionaries, settings, routes and roster as the catalogue.
add('ru', {
  zoneIntro: 'Сравнивай персонажей, собирай команду и играй сильнее в Street Rivals EU.',
  zoneCharacters: 'Перейти к персонажам', zoneCompare: 'Открыть сравнение',
  zoneDown: 'Изучить возможности', zoneLinks: 'Ссылки проекта',
});
add('en', {
  zoneIntro: 'Character guides, head-to-head comparisons and team finder for Street Rivals EU players.',
  zoneCharacters: 'Explore characters', zoneCompare: 'Open comparison',
  zoneDown: 'Explore features', zoneLinks: 'Project links',
});

const Home = (() => {
  const arrow = () => icon('arrow');
  const slash = '<i class="z-stripes" aria-hidden="true"></i>';

  function hero(s) {
    const links = [
      ['telegram', s.telegram, 'Telegram'],
      ['discord', s.discord || 'https://discord.gg/UKKG4gwMg', 'Discord'],
      ['apple', s.appstore, 'App Store']
    ].filter(([, url]) => safeLink(url));
    return `<div class="z-story">
      <section class="z-scene" aria-label="ZAVET">
        <div class="z-camera" aria-hidden="true">
          <img class="z-arena" src="zavet-a78f09b3ff/assets/images/arena.webp" fetchpriority="high" width="1672" height="941" alt="">
          <div class="z-light"></div>
        </div>
        <div class="z-dust" aria-hidden="true">${Array.from({length:42},(_,i) =>
          `<i style="left:${i < 20 ? (i*37+2)%99 : 52+(i*17)%44}%;top:${(i*23+19)%93}%;animation-delay:-${i*.37}s"></i>`).join('')}</div>
        <div class="z-vignette" aria-hidden="true"></div>
        <div class="z-stage" aria-hidden="true">
          <div class="z-pool"></div>
          <div class="z-flight">
            <div class="z-ball">
              <img src="zavet-a78f09b3ff/assets/images/basketball.webp" width="840" height="840" alt="">
              <canvas></canvas>
            </div>
          </div>
        </div>
        <div class="z-copy">
          <div class="z-game">${slash}${esc(L(s.homeTitle) || 'Kuroko’s Basketball: Street Rivals EU')}</div>
          <h1 aria-label="KB:SR EU">
            <svg viewBox="0 0 520 107" aria-hidden="true"><text x="0" y="104" textLength="502" lengthAdjust="spacingAndGlyphs" transform="matrix(1 0 -.14 1 15 0)">KB:SR EU</text></svg>
            <small>by <b>z4vet</b></small>
          </h1>
          <p>${esc(L(s.homeIntro) || t('zoneIntro'))}</p>
          <div class="z-actions">
            <a class="z-primary" href="#/characters">${t('zoneCharacters')}${arrow()}</a>
            <a href="#/compare">${icon('compare')}${t('zoneCompare')}</a>
          </div>
        </div>
        <div class="z-controls">
          <div class="z-links" role="group" aria-label="${t('zoneLinks')}">${links.map(([key,url,label]) =>
            `<a href="${esc(safeLink(url))}" aria-label="${label}" title="${label}" target="_blank" rel="noopener noreferrer">${icon(key)}</a>`).join('')}</div>
          <button class="z-down" type="button" aria-controls="z-features">
            <svg viewBox="0 0 20 30" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="1" y="1" width="18" height="28" rx="9"/><path d="M10 7v6"/></svg>
            ${t('zoneDown')}
          </button>
        </div>
        <div class="z-rush" aria-hidden="true"></div>
      </section>
    </div>`;
  }

  let dispose, updateContent;
  function unmount() {
    dispose?.();
    dispose = updateContent = null;
    document.body.classList.remove('z-home', 'z-scrolled');
  }

  function mount(app,data,colors) {
    document.body.classList.add('z-home');
    let currentHero = hero(data.settings);
    app.innerHTML = currentHero + Portal.html();
    loadAnnouncements();
    const story = $('.z-story'), scene = $('.z-scene');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const events = new AbortController();
    const options = {signal:events.signal};
    const moveBall = ZoneBall.mount(scene.querySelector('canvas'), reduced, events.signal);
    let frame = 0, lead = 0, distance = 1, enabled, previous;
    const update = () => {
      frame = 0;
      document.body.classList.toggle('z-scrolled',scrollY > 32);
      const p = enabled ? Math.min(1,Math.max(0,(scrollY-lead)/distance)) : 0;
      if (previous === p) return;
      previous = p;
      const ease = p*p*(3-2*p);
      moveBall?.(ease);
      scene.style.setProperty('--travel',ease.toFixed(4));
      scene.style.setProperty('--rush',Math.sin(p*Math.PI).toFixed(3));
      scene.classList.toggle('z-away', p === 1);
      scene.querySelector('.z-controls').inert = ease >= .17;
      scene.querySelector('.z-copy').inert = ease >= .54;
    };
    const request = () => { if (!frame) frame = requestAnimationFrame(update) };
    const resize = () => {
      distance = Math.max(1, story.offsetHeight - scene.offsetHeight);
      lead = Math.max(0, scene.offsetHeight - innerHeight);
      request();
    };
    const configure = () => {
      enabled = !reduced.matches;
      story.classList.toggle('z-still',!enabled);
      resize();
    };
    $('.z-down').onclick = () => {
      const target = $('#z-features');
      target.focus({preventScroll:true});
      target.scrollIntoView({behavior:enabled?'smooth':'instant'});
    };
    addEventListener('scroll',request,{...options,passive:true});
    addEventListener('resize',resize,options);
    reduced.addEventListener('change',configure,options);
    configure();
    const refreshPortal = Portal.mount($('#z-features'),data,colors,reduced,events.signal);
    updateContent = (next,colors) => {
      const nextHero = hero(next.settings);
      if (currentHero !== nextHero) {
        const template = document.createElement('template');
        template.innerHTML = nextHero;
        for (const selector of ['.z-game','.z-copy p','.z-links']) {
          scene.querySelector(selector).innerHTML = template.content.querySelector(selector).innerHTML;
        }
        currentHero = nextHero;
      }
      refreshPortal(next);
      loadAnnouncements();
      resize();
    };
    dispose = () => {
      events.abort();
      cancelAnimationFrame(frame);
    };
  }
  return {mount,unmount,refresh:(data,colors)=>updateContent?.(data,colors)};
})();
