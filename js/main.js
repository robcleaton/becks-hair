// Mobile menu toggle
const menuBtn = document.getElementById('menuBtn');
const mobileMenu = document.getElementById('mobileMenu');

if (menuBtn && mobileMenu) {
  menuBtn.addEventListener('click', () => {
    const isOpen = mobileMenu.classList.toggle('mobile-menu-open');
    menuBtn.setAttribute('aria-expanded', String(isOpen));
  });
}

// Scroll reveal
const observer = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.classList.add('visible');
      observer.unobserve(e.target);
    }
  });
}, { threshold: 0.12 });

document.querySelectorAll('.reveal').forEach(el => observer.observe(el));

// Reviews carousel — without JS the reviews can still be swiped/scrolled sideways
(() => {
  const root = document.getElementById('reviews');
  if (!root) return;

  const ROTATE_MS = 5000;
  const FADE_MS = 500; // matches the .review-track transition in input.css
  const track = root.querySelector('.review-track');
  const slides = [...track.querySelectorAll('.review-slide')];
  const dots = root.querySelector('.review-dots');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  let page = 0;
  let paused = reducedMotion.matches;
  let hovered = false;
  let inView = false;
  let timer;
  let settle;
  let fade;

  const perView = () => Number(getComputedStyle(track).getPropertyValue('--per-view')) || 1;
  const pageCount = () => Math.ceil(slides.length / perView());

  // One dot per set of reviews; the number of sets depends on screen size
  const updateDots = () => {
    const pages = pageCount();
    if (dots.children.length !== pages) {
      dots.replaceChildren(...Array.from({ length: pages }, (_, i) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'review-dot';
        dot.setAttribute('aria-label', `Show reviews ${i + 1} of ${pages}`);
        // Restart the timer so the chosen set gets its full time before rotating on
        dot.addEventListener('click', () => { goTo(i); restartTimer(); });
        return dot;
      }));
    }
    [...dots.children].forEach((dot, i) => {
      if (i === page) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    });
  };

  const goTo = (target) => {
    const pages = pageCount();
    page = (target + pages) % pages;
    updateDots();
    // Fade out, swap the reviews while hidden, then fade back in
    clearTimeout(settle);
    clearTimeout(fade);
    track.classList.add('is-fading');
    fade = setTimeout(() => {
      track.scrollTo({ left: slides[page * perView()].offsetLeft, behavior: 'instant' });
      track.classList.remove('is-fading');
    }, FADE_MS);
  };

  // Rotation waits while someone is hovering, using the keyboard or reading a full review
  const isReading = () => hovered || document.hidden
    || root.querySelector(':focus-visible')
    || root.querySelector('.review-toggle[aria-expanded="true"]');

  const restartTimer = () => {
    clearInterval(timer);
    if (!paused && inView) timer = setInterval(() => { if (!isReading()) goTo(page + 1); }, ROTATE_MS);
  };

  const stopRotation = () => {
    paused = true;
    restartTimer();
  };

  // Keep the dots right after a swipe or trackpad scroll
  const syncPage = () => {
    const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
    const first = slides.findIndex(s => s.offsetLeft >= track.scrollLeft - s.offsetWidth / 2);
    page = atEnd ? pageCount() - 1 : Math.floor(Math.max(first, 0) / perView());
    updateDots();
  };
  track.addEventListener('scroll', () => {
    clearTimeout(settle);
    settle = setTimeout(syncPage, 150);
  }, { passive: true });

  // Trim long reviews and give them a "Read full review" button
  const toggles = slides.map((slide, i) => {
    const text = slide.querySelector('.review-text');
    const btn = document.createElement('button');
    text.id = `review-${i + 1}`;
    btn.type = 'button';
    btn.className = 'review-toggle';
    btn.setAttribute('aria-controls', text.id);
    const setOpen = (open) => {
      text.classList.toggle('is-clamped', !open);
      btn.setAttribute('aria-expanded', String(open));
      btn.textContent = open ? 'Show less' : 'Read full review';
    };
    btn.addEventListener('click', () => setOpen(btn.getAttribute('aria-expanded') !== 'true'));
    text.after(btn);
    setOpen(false);
    return { text, btn, setOpen };
  });
  const measure = () => toggles.forEach(({ text, btn, setOpen }) => {
    setOpen(false);
    btn.hidden = text.scrollHeight <= text.clientHeight + 2;
  });

  // Only the reviews themselves, so a mouse left resting on a dot doesn't hold rotation
  track.addEventListener('pointerenter', e => { hovered = e.pointerType === 'mouse'; });
  track.addEventListener('pointerleave', () => { hovered = false; });
  // Someone swiping on a phone is in control, so stop rotating
  track.addEventListener('touchstart', () => stopRotation(), { passive: true });

  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    restartTimer();
  }, { threshold: 0.3 }).observe(root);

  let width = track.clientWidth;
  window.addEventListener('resize', () => {
    if (track.clientWidth === width) return;
    width = track.clientWidth;
    measure();
    syncPage();
  });

  updateDots();
  measure();
  document.fonts?.ready.then(measure);
})();

// Booking form
const bookingForm = document.getElementById('bookingForm');

if (bookingForm) {
  const submitBtn = bookingForm.querySelector('button[type="submit"]');
  const statusEl = document.getElementById('formStatus');

  const showError = () => {
    statusEl.textContent = "Sorry, your message didn't send. Please try again, or call me on 07398 714505.";
    statusEl.classList.remove('hidden');
  };

  bookingForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    if (!bookingForm.checkValidity()) {
      bookingForm.reportValidity();
      return;
    }

    statusEl.classList.add('hidden');
    submitBtn.disabled = true;
    submitBtn.setAttribute('aria-busy', 'true');

    try {
      // Sends the enquiry to Formspree, which emails it to the salon
      const response = await fetch(bookingForm.action, {
        method: 'POST',
        body: new FormData(bookingForm),
        headers: { Accept: 'application/json' },
      });

      if (!response.ok) throw new Error(`Formspree responded ${response.status}`);

      if (typeof gtag === 'function') gtag('event', 'generate_lead', { form: 'booking' });
      window.location.href = 'thank-you.html';
    } catch (err) {
      console.error(err);
      showError();
      submitBtn.disabled = false;
      submitBtn.removeAttribute('aria-busy');
    }
  });
}

// Cookie consent — Google Analytics only loads after "Accept" (see loader in <head>)
(() => {
  const KEY = 'cookieConsent';
  const read = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
  const save = (v) => { try { localStorage.setItem(KEY, v); } catch (e) {} };

  // Remove Google Analytics cookies when consent is refused or withdrawn
  const clearAnalyticsCookies = () => {
    const host = location.hostname.replace(/^www\./, '');
    document.cookie.split(';').map(c => c.split('=')[0].trim())
      .filter(name => name === '_ga' || name.startsWith('_ga_') || name === '_gid')
      .forEach(name => {
        [`; domain=.${host}`, `; domain=${location.hostname}`, ''].forEach(d => {
          document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${d}`;
        });
      });
  };

  const banner = document.createElement('div');
  banner.id = 'cookieBanner';
  banner.setAttribute('role', 'dialog');
  banner.setAttribute('aria-label', 'Cookie preferences');
  banner.className = 'hidden fixed bottom-4 left-4 right-4 md:left-auto md:max-w-md z-[60] bg-sage-900 text-sage-100 rounded-2xl shadow-2xl border border-sage-700 p-6';
  banner.innerHTML = `
    <p class="font-display text-2xl font-light text-cream">Cookies</p>
    <p class="text-sm font-light leading-relaxed mt-2">
      I'd like to use Google Analytics cookies to see how visitors use my site so I can improve it.
      They're only set if you accept, and you can change your mind any time via “Cookie settings” at the bottom of the page.
    </p>
    <div class="flex gap-3 mt-5">
      <button type="button" data-consent="accepted" class="btn-light flex-1">Accept</button>
      <button type="button" data-consent="rejected" class="btn-outline-light flex-1">Reject</button>
    </div>`;
  document.body.appendChild(banner);

  const show = () => banner.classList.remove('hidden');
  const hide = () => banner.classList.add('hidden');

  banner.addEventListener('click', (e) => {
    const choice = e.target.closest('[data-consent]')?.dataset.consent;
    if (!choice) return;
    const previous = read();
    save(choice);
    hide();
    if (choice === 'accepted') {
      window.loadAnalytics?.();
    } else {
      clearAnalyticsCookies();
      // Analytics was already running on this page — reload so it stops
      if (previous === 'accepted') location.reload();
    }
  });

  document.querySelectorAll('[data-cookie-settings]').forEach(btn =>
    btn.addEventListener('click', show));

  if (!read()) show();
})();
