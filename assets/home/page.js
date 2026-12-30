/* Page coordinates only. The small viewport stays fixed as Safari's bars fold.
   A leg accelerates for 28% of its run, then carries that speed past the edge.
   Its inverse lands with zero speed relative to the seat. */
(function () {
  'use strict';
  const clamp = x => Math.min(1, Math.max(0, x));
  function glide(u) {
    const x = clamp(u);
    return (x < .28 ? x * x / .56 : x - .14) / .86;
  }

  function itinerary(slots, width, height) {
    const seats = slots.map(({left, width:w, top, bottom}, i) => {
      // From the pivot to the leftmost ear, foot, hand or plate, in SVG units.
      const scale = w / [232, 193.6, 193.6, 220, 193.6, 222][i];
      const reach = width - left - w / 2 + scale * [110, 88, 105, 106, 71, 111][i] + 3;
      // At landscape widths the centered column ends before the viewport.
      const edge = Math.min(reach, 200);
      return {top, bottom, edge, reach, arrival:0, departure:Infinity,
        into:edge * 1.45, out:edge * 1.61,
        rise:Math.min(.22 * edge, scale * [0, 53, 70, 42, 32, 0][i])};
    });
    const [wake, eat, lift, moon, score, peek] = seats;
    // Leave the full opening in place for the first part of the swipe.
    // When the feet clear the top first there is no need to race to the side.
    wake.departure = .12 * height;
    wake.out = (wake.bottom + 3 - wake.departure) / 1.16;
    wake.edge = .35 * wake.out;
    eat.arrival = wake.departure + wake.out + eat.into;
    eat.departure = Math.max(eat.arrival + 24, eat.top);
    lift.arrival = Math.max(eat.departure + eat.out + lift.into, lift.bottom - .94 * height);
    moon.arrival = Math.max(lift.arrival + 64 + lift.out + moon.into, moon.bottom - height + 8);
    lift.departure = moon.arrival - moon.into - lift.out;
    score.arrival = Math.max(moon.arrival + 64 + moon.out + score.into, score.top - .35 * height);
    moon.departure = score.arrival - score.into - moon.out;
    score.departure = Math.max(score.arrival + 64, score.top - 86);
    // Wait for the crown to clear the top or right. The whole peek
    // comes to rest in the paper margin, including the curve under its paws.
    peek.into = 110;
    peek.arrival = Math.min(score.departure + score.out, score.top + 1.12 * slots[4].width) + peek.into;
    return seats;
  }

  function position(seat, i, y) {
    if (i === 5) {
      const t = clamp((seat.arrival - y) / seat.into);
      const u = t*t*(3-2*t);
      return [0, 11*u, 1-u];
    }
    const inwards = y < seat.arrival;
    const q = glide(inwards ? (seat.arrival - y) / seat.into : (y - seat.departure) / seat.out);
    if (!i) return [seat.edge * q, -.16 * seat.out * q * (.8 + .2 * q), q < 1 ? 1 : 0];
    // Ease away the last sliver at the edge. A wide gutter needs a
    // longer dissolve because the outside of the arc is still on paper.
    const t = clamp((1-q) / (seat.edge < seat.reach ? .68 : .34));
    return [seat.edge * q, -(inwards ? seat.rise : .05 * seat.edge) * q * (2 - q), t*t*(3-2*t)];
  }

  const root = document.documentElement;
  const find = s => document.querySelector(s);
  const wide = matchMedia('(min-width:760px)');
  const tall = matchMedia('(min-height:540px)');
  const still = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active), print');
  const theme = find('meta[name="theme-color"]');
  const paper = '#FAF8F5';
  let stopPhone, loading, failed = false;

  function tint(colour) {
    if (theme) theme.content = colour;
    root.style.backgroundColor = colour === paper ? '' : colour;
  }

  function reset() {
    root.classList.remove('motion');
    window.paceDrawn = false;
    clearTimeout(window.paceTimer);
    stopPhone?.();
    stopPhone = null;
    try {
      window.Pace?.stop?.();
    } finally {
      if (window.Pace) delete window.Pace.stop;
      document.querySelectorAll('.rider,.night-sky,.pace-live,.pace-meter').forEach(e => e.remove());
      tint(paper);
    }
  }
  window.paceOff = function () {
    failed = true;
    reset();
  };

  function phone(enabled) {
    const story = find('.story'), meter = find('.stage-size'), night = find('.moon');
    const slots = ['.dawn .picture','.breakfast .picture','.lift .picture','.moon .picture','.mount','.home-peek'].map(find);
    if (!story || !meter || !night || slots.some(s => !s?.querySelector('img'))) return;
    const actors = slots.map(s => s.querySelector('img'));
    let seats, height, limit, animate, raf = 0, observer, dead = false, lastTint = paper;
    let from, until, parked = false;
    function paint() {
      raf = 0;
      if (dead || !seats) return;
      const y = Math.max(0, window.scrollY);
      if (animate) {
        parked = y >= seats[5].arrival;
        seats.forEach((seat, i) => {
          const [x, dy, alpha] = position(seat, i, y);
          // Compare numbers, not CSSOM strings normalized by the browser.
          if (seat.x !== x || seat.dy !== dy) {
            actors[i].style.transform = 'translate3d(' + x + 'px,' + dy + 'px,0)';
            seat.x = x;
            seat.dy = dy;
          }
          if (seat.alpha !== alpha) actors[i].style.opacity = seat.alpha = alpha;
        });
      }
    }
    // Two changes of browser chrome per crossing, separate from frame writes.
    // Keep the body paper so the gradient and both neighbouring pages stay intact.
    function bars() {
      const y = window.scrollY + height / 2;
      const colour = y >= from && y < until ? '#1A1A1E' : paper;
      if (colour !== lastTint) tint(lastTint = colour);
    }
    function scroll() {
      bars();
      if (animate && !raf && (!parked || window.scrollY < seats[5].arrival)) raf = requestAnimationFrame(paint);
    }
    function measure() {
      if (dead) return;
      const scrollTop = window.scrollY;
      const rect = el => {
        const {left, width, top, bottom} = el.getBoundingClientRect();
        return {left, width, top:top + scrollTop, bottom:bottom + scrollTop};
      };
      height = meter.offsetHeight;
      limit = Math.max(0, root.scrollHeight - height);
      const dusk = rect(night), boxes = slots.map(rect);
      from = dusk.top + 35;
      until = dusk.bottom - 43;
      animate = enabled && height > 0 && boxes.every(b => b.width > 0);
      seats = itinerary(boxes, rect(story).width, height);
      if (!animate) actors.forEach(a => { a.style.transform = ''; a.style.opacity = ''; });
      cancelAnimationFrame(raf);
      bars();
      paint();
    }
    stopPhone = () => {
      dead = true;
      cancelAnimationFrame(raf);
      observer?.disconnect();
      removeEventListener('scroll', scroll);
      removeEventListener('resize', measure);
      removeEventListener('pageshow', measure);
      actors.forEach(a => { a.style.transform = ''; a.style.opacity = ''; });
      delete window.__pace;
    };
    measure();
    addEventListener('scroll', scroll, {passive:true});
    addEventListener('pageshow', measure);
    if (window.ResizeObserver) {
      observer = new ResizeObserver(measure);
      [story, meter, ...slots].forEach(el => observer.observe(el));
    } else addEventListener('resize', measure);
    document.fonts?.ready.then(measure);
    function state() {
      const y = window.scrollY;
      const owner = seats.findIndex((s,i) => position(s,i,y)[2] > 0 && s.bottom > y && s.top < y+height);
      return {version:'C', y, progress:y/Math.max(1, limit), settled:!raf, loop:!!raf, owner,
        beats:seats.map(s => [s.arrival, s.departure])};
    }
    function seekY(y) {
      window.scrollTo(0, Math.min(limit, Math.max(0, y)));
      cancelAnimationFrame(raf);
      bars();
      paint();
      return state();
    }
    window.__pace = {state, seekY, seek:p => seekY(clamp(p) * limit)};
    window.paceDrawn = true;
  }

  // One optional wide file. A failed request leaves the original stills in place.
  function start() {
    reset();
    if (failed || !getComputedStyle(root).getPropertyValue('--canvas')) return;
    const enabled = !still.matches && root.clientWidth >= 340 && root.clientHeight >= 540 &&
      parseFloat(getComputedStyle(root).fontSize) <= 22;
    if (!wide.matches) return phone(enabled);
    if (!enabled || !find('.typed')?.content.querySelector('img') || !find('.breakfast .phone')) return;
    if (!find('.story') || !find('.stage-size') || !find('.mount') ||
        !find('.lift .reading-window') || !find('.moon .reading-window')) return;
    if (!window.Pace?.wide) {
      if (loading) return;
      loading = true;
      const script = document.createElement('script');
      script.src = '/assets/home/wide.js';
      script.onerror = window.paceOff;
      script.onload = () => { if (wide.matches) start(); };
      document.head.appendChild(script);
      return;
    }
    window.paceTimer = setTimeout(window.paceOff, 1200);
    root.classList.add('motion');
    window.Pace.wide(reset);
  }
  addEventListener('error', window.paceOff);
  addEventListener('unhandledrejection', window.paceOff);
  addEventListener('beforeprint', reset);
  addEventListener('afterprint', start);
  wide.addEventListener('change', start);
  tall.addEventListener('change', start);
  still.addEventListener('change', start);
  start();
})();
