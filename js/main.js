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

// Booking form
const bookingForm = document.getElementById('bookingForm');

if (bookingForm) {
  const submitBtn = bookingForm.querySelector('button[type="submit"]');
  const statusEl = document.getElementById('formStatus');

  const showError = () => {
    statusEl.textContent = "Sorry, your message didn't send. Please try again, or call us on 07398 714505.";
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
      We'd like to use Google Analytics cookies to see how visitors use our site so we can improve it.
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
