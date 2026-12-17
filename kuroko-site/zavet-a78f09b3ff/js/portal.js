// Home dashboard. The catalogue and all previews use the same in-memory roster.
add('ru', {
  hubTitle:'Игровой центр', hubSearch:'Найти персонажа', hubCodes:'Промокоды',
  hubCommunity:'Сообщество', hubLatest:'Последняя новость', hubQuestions:'Последние вопросы',
  hubEmpty:'Опубликованных вопросов пока нет.', hubActive:'Активных', hubAll:'Все вопросы',
  hubNoStats:'Нет данных для диаграммы', hubNoTier:'Тир-лист пока не загружен',
  hubAuthor:'Автор недоступен', hubLoadError:'Не удалось загрузить данные.', hubSchools:'Школы'
});
add('en', {
  hubTitle:'Game hub', hubSearch:'Find a character', hubCodes:'Promo codes',
  hubCommunity:'Community', hubLatest:'Latest news', hubQuestions:'Latest questions',
  hubEmpty:'No published questions yet.', hubActive:'Active', hubAll:'All questions',
  hubNoStats:'No chart data yet', hubNoTier:'No tier list yet',
  hubAuthor:'Author unavailable', hubLoadError:'Could not load data.', hubSchools:'Schools'
});

const Portal = (() => {
  const linkId = value => encodeURIComponent(value);
  const arrow = () => `<span class="hub-arrow">${icon('external')}</span>`;
  const title = key => `<h3>${t(key)}</h3>${arrow()}`;
  const loading = () => `<div class="hub-state" role="status">${t('loading')}</div>`;
  const heading = key => `<h2><i class="z-stripes" aria-hidden="true"></i>${t(key)}</h2>`;
  const more = (key,route) => `<a class="hub-more" href="#/${route}">${t(key)}${icon('arrow')}</a>`;

  function html() {
    return `<div class="z-content">
      <div class="z-container" id="z-features" tabindex="-1">
        <div id="home-ann"></div>
        <section class="hub-section" aria-labelledby="hub-title">
          <div class="hub-head">
            <h2 id="hub-title"><i class="z-stripes" aria-hidden="true"></i>${t('hubTitle')}</h2>
            <div class="hub-find">
              ${icon('search')}
              <input type="search" id="hub-search" autocomplete="off" aria-label="${t('hubSearch')}" placeholder="${t('hubSearch')}" aria-controls="hub-results" aria-expanded="false" role="combobox" aria-autocomplete="list">
              <div id="hub-results" role="listbox" aria-label="${t('characters')}" hidden></div>
            </div>
          </div>
          <div class="hub-grid">
            <a class="hub-tile hub-gallery" href="#/characters" aria-label="${t('characters')}">
              ${title('characters')}<div class="hub-slides"></div><div class="hub-timing"></div>
            </a>
            <a class="hub-tile hub-compare" href="#/compare">${title('compare')}<div class="hub-chart"></div></a>
            <a class="hub-tile hub-tier" href="#/tier">${title('tier')}<div class="hub-ranks"></div></a>
            <a class="hub-tile hub-codes" href="#/codes">
              ${title('hubCodes')}<div class="hub-count"></div>
              <div class="hub-ticket" aria-hidden="true"><b>Z</b><span>ZAVET</span><i></i></div>
            </a>
          </div>
        </section>
        <section class="hub-section">
          <div class="hub-head">${heading('hubCommunity')}</div>
          <div class="hub-social">
            <a class="hub-tile hub-teams" href="#/teams">
              ${title('teams')}
              <div class="z-board" aria-hidden="true">
                <svg viewBox="0 0 400 245" fill="none" stroke="currentColor" stroke-width="1.6">
                  <rect x="1" y="1" width="398" height="243"/><path d="M26 0v37a174 166 0 0 0 348 0V0M139 0v120h122V0M172 21h56M150 245a50 50 0 0 1 100 0"/>
                  <circle cx="200" cy="120" r="43"/><circle cx="200" cy="29" r="8"/>
                  <path stroke-dasharray="6 6" d="M64 137 200 201 340 108 228 66"/>
                </svg>${POS.map(p=>`<b>${p}</b>`).join('')}
              </div>
            </a>
            <a class="hub-tile hub-talk" href="#/questions">
              ${title('questions')}
              <div class="hub-bubbles" aria-hidden="true">
                <div>${icon('questions')}<i></i></div>
                <div>${icon('check')}<i></i></div>
                <span>•••</span>
              </div>
            </a>
          </div>
          <div class="hub-subhead"><h3>${t('hubLatest')}</h3>${more('news','news')}</div>
          <div id="hub-news">${loading()}</div>
          <div class="hub-subhead"><h3>${t('hubQuestions')}</h3>${more('hubAll','questions')}</div>
          <div id="hub-questions">${loading()}</div>
        </section>
      </div>
    </div>`;
  }

  function footer(settings) {
    const discord = safeLink(settings.discord || 'https://discord.gg/UKKG4gwMg');
    return `<div class="hub-footer">
      <nav>${['guides','builds','team','teams','questions','about'].map(key=>
        `<a href="#/${key}">${t(key)}</a>`).join('')}
        ${discord ? `<a href="${esc(discord)}" target="_blank" rel="noopener noreferrer">${icon('discord')} Discord ${icon('external')}</a>` : ''}
      </nav>
      <a href="#/" class="hub-wordmark"><img src="zavet-a78f09b3ff/assets/portal-type.svg" width="1000" height="262" alt="ZAVET"></a>
      <small>© ${new Date().getFullYear()} ZAVET <span>Street Rivals EU</span></small>
    </div>`;
  }

  // Keep the displayed portrait until its successor has decoded. The countdown
  // only runs while the gallery is on screen, independently of animation events.
  function gallery(tile, cards, colors, reduced) {
    const slides = tile.querySelector('.hub-slides');
    const timing = tile.querySelector('.hub-timing');
    let upcoming, index = 0, stopped = false, active = false;
    let timer, startedAt, remaining = 0;
    const interval = 5000;
    const failed = new Set();
    function prepare() {
      if (stopped || cards.length === failed.size) return;
      const c = cards[index++ % cards.length];
      if (failed.has(c)) return prepare();
      const image = new Image();
      image.alt = '';
      image.decoding = 'async';
      image.src = imgUrl(c);
      const ready = image.decode ? image.decode() : new Promise((resolve,reject)=>{
        image.onload = resolve;
        image.onerror = reject;
      });
      return ready.then(()=>{
        const layer = document.createElement('div');
        layer.className = 'hub-slide';
        const teamColor = Object.hasOwn(colors,c.team) ? colors[c.team] : '#4aa7ff';
        layer.style.setProperty('--tone', c.id.includes('kagami') ? '#ff775f' : teamColor);
        const name = c.name.split(' ').pop();
        layer.innerHTML = `<em>${esc(name)}</em>
          <div class="hub-player"><small>${c.pos ? `<b>${esc(c.pos)}</b>` : ''}${esc(c.team)}</small>
          <strong>${esc(c.name)}</strong></div>`;
        layer.prepend(image);
        return layer;
      }).catch(()=>{failed.add(c); return prepare()});
    }
    async function advance() {
      const next = await upcoming;
      if (stopped || !next) return;
      const old = slides.querySelector('.show');
      for (const el of [...slides.children]) if (el!==old) el.remove();
      if (old) {
        old.setAttribute('aria-hidden','true');
        old.classList.remove('show');
      }
      next.classList.add('show');
      slides.append(next);
      if (cards.length-failed.size < 2 || reduced.matches) return;
      timing.replaceChildren(document.createElement('i'));
      remaining = interval;
      upcoming = prepare();
      schedule();
    }
    function schedule() {
      if (!active || !remaining || timer) return;
      startedAt = performance.now();
      timer = setTimeout(()=>{
        timer = remaining = 0;
        advance();
      }, remaining);
    }
    function visible(value) {
      active = value;
      if (!active && timer) {
        clearTimeout(timer);
        timer = 0;
        remaining = Math.max(1,remaining - (performance.now()-startedAt));
      }
      if (active && !upcoming && cards.length) {
        upcoming = prepare();
        advance();
      } else schedule();
    }
    return {visible, stop(){
      stopped = true;
      clearTimeout(timer);
      timing.replaceChildren();
    }};
  }

  function chart(target, roster) {
    const keys = ['three','dunk','pass','run','blk','reb'];
    const pair = roster.filter(c=>keys.every(k=>c.attrs?.[k]!=null))
      .sort((a,b)=>Number(['taiga-kagami','tetsuya-kuroko'].includes(b.id))-Number(['taiga-kagami','tetsuya-kuroko'].includes(a.id))).slice(0,2);
    const area = target.querySelector('.hub-chart');
    if (pair.length < 2) {
      area.innerHTML = `<small>${t('hubNoStats')}</small>`;
      target.href = '#/compare';
      return;
    }
    const domain = domainOf(pair.flatMap(c=>keys.map(k=>c.attrs[k])));
    const point = (i,v) => [Math.sin(i*Math.PI/3)*v,-Math.cos(i*Math.PI/3)*v].map(v=>v.toFixed(2));
    const ring = r => keys.map((_,i)=>point(i,r)).join(' ');
    const axes = keys.map((k,i)=>`<line x1="0" y1="0" x2="${point(i,94)[0]}" y2="${point(i,94)[1]}"/>`).join('');
    const labels = ['3PT','DUNK','PASS','RUN','BLK','REB'].map((label,i)=>{
      const [x,y] = point(i,i%3 ? 121 : 108);
      return `<text x="${x}" y="${y}" text-anchor="middle" dy=".35em">${label}</text>`;
    }).join('');
    const layers = pair.map(c=>{
      const points = keys.map((k,i)=>point(i,c.attrs[k]/domain*94));
      return `<g><polygon points="${points.join(' ')}"/>${points.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3"/>`).join('')}</g>`;
    }).join('');
    target.href = '#/compare/'+pair.map(c=>linkId(c.id)).join('/');
    area.innerHTML = `<div class="hub-pair">${pair.map(c=>`<span>${pic(c)}${esc(c.name)}</span>`).join('<b>VS</b>')}</div>
      <svg viewBox="-128 -120 256 240" role="img" aria-label="${esc(keys.map(k=>ATTRS.find(a=>a.k===k).name).join(', '))}">
        ${[.2,.4,.6,.8,1].map(r=>`<polygon points="${ring(94*r)}"/>`).join('')}${axes}${layers}${labels}
      </svg>`;
  }

  function quickSearch(root, getRoster, signal) {
    const field = root.querySelector('input'), results = root.querySelector('#hub-results');
    let selected = -1;
    function select(index) {
      const items = results.querySelectorAll('a');
      if (items[selected]) items[selected].ariaSelected = 'false';
      selected = index;
      const item = items[selected];
      if (!item) return field.removeAttribute('aria-activedescendant');
      field.setAttribute('aria-activedescendant',item.id);
      item.ariaSelected = 'true';
      item.scrollIntoView({block:'nearest',behavior:'instant'});
    }
    function close() {
      select(-1);
      results.hidden = true;
      field.setAttribute('aria-expanded','false');
    }
    function draw() {
      if (document.activeElement !== field) return;
      select(-1);
      const q = field.value.trim().toLowerCase(), roster = getRoster();
      const teams = [...new Set(roster.map(c=>c.team).filter(Boolean))];
      const matches = roster.filter(c=>matchesCharacter(c,q));
      results.innerHTML = q ? matches.map(c=>
        `<a href="#/char/${linkId(c.id)}">${pic(c)}<span>${esc(c.name)}</span><small>${esc(c.pos)}</small></a>`).join('') || `<p>${t('noresults')}</p>` :
        `<p>${t('hubSchools')}</p>`+teams.map(team=>
          `<a href="#/characters" data-team="${esc(team)}">${esc(team)}<small>${roster.filter(c=>c.team===team).length}</small></a>`).join('');
      results.querySelectorAll('a').forEach((a,i)=>{
        a.id='hub-result-'+i;
        a.setAttribute('role','option');
        a.tabIndex=-1;
      });
      results.hidden = false;
      field.setAttribute('aria-expanded','true');
    }
    field.oninput = field.onfocus = draw;
    field.onclick = ()=>{if (results.hidden) draw()};
    field.onkeydown = e=>{
      const items = results.querySelectorAll('a');
      if (e.key==='Escape') {e.preventDefault(); close()}
      if (e.key==='Enter' && !results.hidden) items[Math.max(0,selected)]?.click();
      if (['ArrowUp','ArrowDown'].includes(e.key) && items.length) {
        e.preventDefault();
        if (results.hidden) draw();
        select((selected<0 ? (e.key==='ArrowDown'?0:items.length-1) :
          selected+(e.key==='ArrowDown'?1:-1)+items.length)%items.length);
      }
    };
    results.onmousedown = e=>e.preventDefault();
    results.onclick = close;
    document.addEventListener('pointerdown',e=>{if(!root.contains(e.target)) close()},{signal});
    root.onfocusout = e=>{if(e.relatedTarget && !root.contains(e.relatedTarget)) close()};
    return draw;
  }

  async function questions() {
    const {data,error} = await sb.from('questions')
      .select('id,title,created_at,profiles(username,avatar_url),answers!answers_question_id_fkey(count)')
      .eq('hidden',false).eq('answers.hidden',false)
      .order('created_at',{ascending:false}).limit(2);
    if (error) throw error;
    return data.map(q=>{
      const date = new Date(q.created_at).toLocaleString(I.lang==='ru'?'ru-RU':'en-GB',
        {day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
      return `<a class="hub-question" href="#/questions/${linkId(q.id)}">
        ${avatarEl(q.profiles)}
        <span><strong>${esc(q.title)}</strong><small>${esc(q.profiles?.username || t('hubAuthor'))} · <time datetime="${esc(q.created_at)}">${date}</time></small></span>
        <b aria-label="${t('c_answers')} ${q.answers[0].count}">${icon('questions')}${q.answers[0].count}</b>
      </a>`;
    }).join('') || `<div class="hub-state">${t('hubEmpty')}</div>`;
  }

  async function news() {
    const {data,error} = await sb.from('news')
      .select('id,title_ru,title_en,cover_url,published_at,category')
      .eq('published',true).lte('published_at',new Date().toISOString())
      .order('published_at',{ascending:false}).limit(1);
    if (error) throw error;
    const n = data[0];
    if (!n) return `<div class="hub-state">${t('newsEmpty')}</div>`;
    const name = L({ru:n.title_ru,en:n.title_en}).replace(/\*\*(.+?)\*\*/g,'$1');
    return `<a class="hub-story" href="#/news/${linkId(n.id)}">
      ${n.cover_url ? `<img src="${esc(n.cover_url)}" loading="lazy" alt="" onerror="this.remove()">` : ''}
      <div><small><b>${esc(t(n.category))}</b> ${fdate(n.published_at)}</small><strong>${esc(name)}</strong></div>${arrow()}
    </a>`;
  }

  function feed(root, signal) {
    async function fill(selector,load,optional=false) {
      const target = root.querySelector(selector);
      try {
        await withTimeout(window.sbReady);
        if (signal.aborted) return;
        initSb();
        if (!sb) throw new Error('offline');
        const result = await withTimeout(load());
        if (!signal.aborted) target.innerHTML = result;
      } catch {
        if (signal.aborted || optional) return;
        target.innerHTML = `<div class="hub-state">${t('hubLoadError')}<button type="button">${t('retry')}</button></div>`;
        target.querySelector('button').onclick = ()=>{
          target.innerHTML = loading();
          fill(selector,load);
        };
      }
    }
    fill('#hub-news', news);
    fill('#hub-questions', questions);
    fill('.hub-count',async()=>{
      const active = (await Codes.list()).filter(c=>!codeExpired(c));
      return `<span>${t('hubActive')} · ${active.length}</span>`;
    },true);
  }

  function tilt(tile, signal) {
    let frame = 0;
    tile.addEventListener('pointermove',e=>{
      if (frame || e.pointerType!=='mouse') return;
      frame = requestAnimationFrame(()=>{
        frame = 0;
        const r = tile.getBoundingClientRect();
        const x = (e.clientX-r.left)/r.width, y = (e.clientY-r.top)/r.height;
        tile.style.setProperty('--spot-x',x*100+'%');
        tile.style.setProperty('--spot-y',y*100+'%');
        tile.style.setProperty('--turn',(x-.5)*5+'deg');
        tile.style.setProperty('--pitch',(.5-y)*5+'deg');
        tile.style.setProperty('--shift',(x-.5)*14+'px');
      });
    },{signal,passive:true});
    const reset = ()=>{
      cancelAnimationFrame(frame);
      frame = 0;
      for (const key of ['turn','pitch','shift']) tile.style.removeProperty('--'+key);
    };
    tile.addEventListener('pointerleave',reset,{signal});
    signal.addEventListener('abort',reset,{once:true});
  }

  function mount(root, initial, colors, reduced, signal) {
    const tile = root.querySelector('.hub-gallery');
    let slides, roster, visible = false, loaded = false;
    const drawSearch = quickSearch(root.querySelector('.hub-find'),()=>roster,signal);
    function refresh(data) {
      roster = data.characters;
      drawSearch();
      const art = roster.filter(hasArt);
      const preferred = ['tetsuya-kuroko','taiga-kagami','ryota-kise','daiki-aomine','shintaro-midorima','seijuro-akashi'];
      const priority = c => preferred.includes(c.id) ? preferred.indexOf(c.id) : preferred.length;
      slides?.stop();
      slides = gallery(tile,art.sort((a,b)=>priority(a)-priority(b)),colors,reduced);
      slides.visible(visible && !document.hidden);
      chart(root.querySelector('.hub-compare'),art);
      const ranks = root.querySelector('.hub-ranks');
      const image = data.settings.tierImage;
      ranks.innerHTML = image
        ? `<img src="${esc(image)}" alt="" loading="lazy" decoding="async">` : '';
      const empty = ()=>{ranks.innerHTML = `<small>${t('hubNoTier')}</small>`};
      if (image) ranks.firstChild.onerror = empty;
      else empty();
    }
    function activate(el,active) {
      el.classList.toggle('in-view',active);
      if (active) el.classList.add('entered');
      if (el===tile) {
        visible = active;
        slides.visible(visible && !document.hidden);
      }
      if (active && !loaded) {
        loaded = true;
        feed(root,signal);
      }
    }
    document.getElementById('footer').addEventListener('click',e=>{
      if (e.target.closest('.hub-wordmark') && location.hash==='#/') window.scrollTo({top:0});
    },{signal});
    refresh(initial);
    const observer = window.IntersectionObserver && new IntersectionObserver(entries=>{
      for (const entry of entries) {
        if (entry.target===root) root.classList.toggle('hub-onscreen',entry.isIntersecting);
        else activate(entry.target,entry.isIntersecting);
      }
    });
    const visibility = ()=>{
      root.classList.toggle('hub-paused',document.hidden);
      slides.visible(visible && !document.hidden);
    };
    document.addEventListener('visibilitychange',visibility,{signal});
    visibility();
    observer?.observe(root);
    root.querySelectorAll('.hub-tile, #hub-news, #hub-questions').forEach(el=>{
      if (observer) {
        el.classList.add('hub-watch');
        observer.observe(el);
      } else activate(el,true);
      if (el.matches('.hub-tile') && !reduced.matches) tilt(el,signal);
    });
    reduced.addEventListener('change',()=>refresh({characters:roster,settings:D.settings}),{signal});
    signal.addEventListener('abort',()=>{
      observer?.disconnect();
      slides?.stop();
    },{once:true});
    return refresh;
  }
  return {html,footer,mount};
})();
