// Request form used on the service pages. Sends the same data as the home page form.
(function () {
  const HOOK = 'https://n8n-production-2b2a5.up.railway.app/webhook/473c1955-7329-484b-8791-8c4723759ab3';
  const REGIONS = {
      'Johannesburg West': ["Allen's Nek","Constantia Kloof","Discovery","Florida","Florida Park","Groblerpark","Helderkruin","Honeydew","Horison","Krugersdorp","Lindhaven","Little Falls","Maraisburg","Radiokop","Roodekrans","Roodepoort","Strubens Valley","Weltevredenpark","Wilropark"],
      'Johannesburg North': ["Blairgowrie","Bromhof","Bryanston","Cresta","Fairland","Ferndale","Fontainebleau","Fourways","Linden","Lonehill","Midrand","Northcliff","Northgate","Randburg","Randpark Ridge","Rivonia","Robin Hills","Sandton","Sundowner"],
      'Johannesburg Central': ["Auckland Park","Braamfontein","Johannesburg CBD","Melville","Parktown","Rosebank","Westdene"],
      'Johannesburg East': ["Bedfordview","Benoni","Boksburg","Edenvale","Germiston","Kempton Park","Kensington"],
      'Johannesburg South': ["Alberton","Glenvista","Lenasia","Mondeor","Soweto","Turffontein"],
      'Pretoria Central': ["Arcadia","Brooklyn","Hatfield","Pretoria CBD","Sunnyside"],
      'Pretoria East': ["Faerie Glen","Garsfontein","Lynnwood","Menlyn","Moreleta Park","Silver Lakes"],
      'Pretoria North': ["Akasia","Montana","Sinoville","Wonderboom"],
      'Pretoria West': ["Atteridgeville","Danville","Lotus Gardens","Pretoria West"],
      'Centurion': ["Centurion","Eldoraigne","Highveld","Irene","Rooihuiskraal"]
    };
  const $ = id => document.getElementById(id);
  const form = $('req-form'); if (!form) return;
  const hire = form.dataset.kind === 'hire';
  const look = {};
  Object.entries(REGIONS).forEach(([r, l]) => l.forEach(s => { look[s.toLowerCase()] = [s, r]; }));
  $('rq-suburbs').innerHTML = Object.values(REGIONS).flat().sort().map(s => '<option value="' + s.replace(/"/g, '&quot;') + '">').join('');
  const match = () => { const h = look[form.suburb.value.trim().toLowerCase()]; if (h) form.area.value = h[1]; };
  form.suburb.addEventListener('change', match); form.suburb.addEventListener('blur', match);
  const setJob = v => { if (!form.jobType) return; form.jobType.value = v; if (v === 'Emergency') form.urgency.value = 'Emergency, same day'; };
  if (form.jobType) form.jobType.addEventListener('change', () => setJob(form.jobType.value));
  document.querySelectorAll('[data-job]').forEach(a => a.addEventListener('click', () => setJob(a.dataset.job)));
  if (form.jobType && form.jobType.value === 'Emergency') setJob('Emergency');
  if (hire) {
    const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    form.startDate.min = form.endDate.min = today;
    form.startDate.addEventListener('change', () => { form.endDate.min = form.startDate.value || today; });
  }
  function addHuman(f) {
    if (f.querySelector('[data-human]')) return;
    const a = 2 + Math.floor(Math.random() * 8), b = 2 + Math.floor(Math.random() * 8);
    const d = document.createElement('div');
    d.className = 'field'; d.dataset.human = '1'; d.dataset.sum = String(a + b);
    d.innerHTML = '<label for="human-check-' + f.id + '">Quick check: what is ' + a + ' + ' + b + '?</label>' +
      '<input id="human-check-' + f.id + '" type="number" inputmode="numeric" required>';
    f.querySelector('button[type=submit]').before(d);
    syncSize(f);
  }
  function syncSize(f) {
    const box = f.querySelector('[data-size]'); if (!box) return;
    const emergency = !!(f.jobType && f.jobType.value === 'Emergency');
    box.style.display = emergency ? 'none' : '';
    const sel = box.querySelector('select'); if (sel) sel.required = !emergency;
  }
  function humanOK(f) {
    const d = f.querySelector('[data-human]');
    if (!d) return false;
    return Number(d.querySelector('input').value) === Number(d.dataset.sum);
  }
  const SIZE_EXAMPLES = {
    'Water backup': { Small: 'A pump or tank needs repair, or the tank needs cleaning.', Big: 'A borehole, or a JoJo tank with a booster pump, is needed.' },
    'Roofing': { Small: 'A leak from a few tiles or one flashing, in one spot.', Big: 'Leaks in several places, or the roof needs re-sheeting or replacing.' },
    'Electrical': { Small: 'One plug, switch or breaker is faulty, or the gate motor or electric fence has a fault.', Big: 'A whole room needs rewiring, or the DB board needs replacing.' },
    'Security': { Small: 'One camera, sensor or intercom added to an existing system.', Big: 'A new CCTV or alarm system, or a monthly armed response subscription.' },
    'Plumbing': { Small: 'One drain, one blocked sink, or one tap or cistern.', Big: 'A geyser replacement, a room re-piped, a sewer line, or a burst pipe that has damaged the ceiling or walls.' },
    'Pool': { Small: 'A one-off clean or a weekly service.', Big: 'Re-tiling, re-plastering or a full renovation.' },
    'Cleaning': { Small: 'One bathroom or one flat.', Big: 'A full house, a commercial space, or a deep clean after renovation.' }
  };
  function addSize(f) {
    if (f.dataset.kind === 'hire' || f.querySelector('[data-size]')) return;
    const ex = SIZE_EXAMPLES[f.dataset.service]; if (!ex) return;
    const d = document.createElement('div');
    d.className = 'field'; d.dataset.size = '1';
    d.innerHTML = '<label for="rq-size">How big is the job?</label>' +
      '<span class="hint" style="display:block;margin:0 0 8px;font-size:16px"><strong>Small:</strong> ' + ex.Small + '</span>' +
      '<span class="hint" style="display:block;margin:0 0 12px;font-size:16px"><strong>Big:</strong> ' + ex.Big + '</span>' +
      '<select id="rq-size" name="jobSize" required><option value="" disabled selected>Choose small or big</option><option value="Small">Small</option><option value="Big">Big</option></select>';
    f.querySelector('button[type=submit]').before(d);
    syncSize(f);
  }
  function syncSize(f) {
    const box = f.querySelector('[data-size]'); if (!box) return;
    const emergency = !!(f.jobType && f.jobType.value === 'Emergency');
    box.style.display = emergency ? 'none' : '';
    const sel = box.querySelector('select'); if (sel) sel.required = !emergency;
  }
  function sizeOf(f) {
    if (f.jobType && f.jobType.value === 'Emergency') return 'Small';
    if (f.dataset.kind === 'hire') {
      const days = (new Date(f.endDate.value) - new Date(f.startDate.value)) / 86400000 + 1;
      return days >= 28 ? 'Big' : 'Small';
    }
    const v = f.jobSize ? f.jobSize.value : '';
    return v;
  }
  addSize(form);
  if (form.jobType) form.jobType.addEventListener('change', () => syncSize(form));
  addHuman(form);
  const key = () => { const a = 'abcdefghijkmnpqrstuvwxyz23456789', r = new Uint32Array(10); crypto.getRandomValues(r); return Array.from(r, x => a[x % 32]).join(''); };
  const source = () => { const q = new URLSearchParams(location.search); return form.dataset.page + ' page, ' + (q.get('src') || q.get('utm_source') || document.referrer || 'direct'); };
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!form.checkValidity()) { form.reportValidity(); return; }
    if (!hire && form.issue.value.trim().length < 15) { alert('Please describe the job in at least 15 characters.'); form.issue.focus(); return; }
    if (!humanOK(form)) { alert('Please answer the quick check to send.'); return; }
    const turnstile = (form.querySelector('[name="cf-turnstile-response"]') || {}).value || '';
    if (!turnstile) { alert('Please complete the security check.'); return; }
    const btn = form.querySelector('button[type=submit]'), label = btn.textContent;
    btn.textContent = 'Sending...'; btn.disabled = true;
    let service = form.dataset.service;
    if (form.jobType && form.jobType.value !== 'General') service += ' - ' + form.jobType.value;
    const size = sizeOf(form); if (size) service += ' - ' + size;
    const h = look[form.suburb.value.trim().toLowerCase()];
    const suburb = (h ? h[0] : form.suburb.value.trim()) + ', ' + form.area.value;
    const issue = (hire ? form.units.value + ' x ' + form.equipment.value + ', ' + form.startDate.value + ' to ' + form.endDate.value : form.issue.value) + ' [source: ' + source() + ']';
    const urgency = hire ? 'Starts ' + form.startDate.value : form.urgency.value;
    const k = key(), t = (label, value) => ({ label, type: 'INPUT_TEXT', value }), c = (label, id, text) => ({ label, type: 'MULTIPLE_CHOICE', value: [id], options: [{ id, text }] });
    const payload = { turnstile, data: { fields: [
      t('What is your full name?', form.name.value), t('What is your contact number?', form.phone.value), t('What is your email?', form.email.value),
      t('Which suburb are you in?', suburb), c('What service are you looking for?', 'opt1', service),
      t('Briefly describe what you need help with', issue), c('How urgent is this?', 'opt2', urgency), t('Tracking key', k) ] } };
    try {
      const res = await fetch(HOOK, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (!res.ok) throw new Error('failed');
      const url = 'https://www.foundrepairs.co.za/t?' + k;
      $('rq-ok').innerHTML = '<strong>Request received.</strong> We have sent it to contractors who serve your area.<br>Follow it here (we have also emailed you this link): <a href="' + url + '">foundrepairs.co.za/t?' + k + '</a>';
      $('rq-ok').style.display = 'block'; $('rq-err').style.display = 'none'; form.reset();
    } catch (x) { $('rq-err').style.display = 'block'; $('rq-ok').style.display = 'none'; }
    btn.textContent = label; btn.disabled = false;
  });
})();
