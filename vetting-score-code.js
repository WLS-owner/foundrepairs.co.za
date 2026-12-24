// n8n Code node: "Score contractor" (Mode: Run Once for All Items)
// Reads the vetting form from the "Vetting webhook" node and the Google rating
// from the "Google lookup" node (if that node ran). Outputs one decision.
// Small-business leniency: new and small teams get base points; fast response counts more.
const hook = $('Vetting webhook').first();
const b = hook.json.body || {};
const bin = hook.binary || {};
let g = {};
try { g = $('Google lookup').first().json || {}; } catch (e) { g = {}; }

const has = v => String(v ?? '').trim().length > 0;
const service = String(b.service || '');
const services = service.split(',').map(x => x.trim()).filter(Boolean);
const needsPirb = services.includes('Plumbing');
const needsPsira = services.includes('Security');
const needsElec = services.includes('Electrical');
const tradeService = needsPirb || needsPsira || needsElec;

let score = 0;
const notes = [];

// 1. Identity: ID or registration certificate. Missing = never auto-approved.
let capAtReview = false;
if (bin.registrationDoc) score += 20; else { capAtReview = true; notes.push('No ID or registration document'); }
if (has(b.registration)) score += 5;

// 2. Trade registration (plumbing, electrical and security): not verified, uploading is enough.
// No registration only loses these points.
if (tradeService) {
  if (b.hasTradeRegistration === 'Yes') {
    score += 10;
    if (bin.tradeDoc) score += 10; else notes.push('Registration not uploaded');
  } else {
    const missing = [needsPirb && 'PIRB', needsElec && 'electrical', needsPsira && 'PSIRA'].filter(Boolean);
    notes.push('No ' + missing.join(' or ') + ' registration');
  }
} else {
  score += 20;
}

// 3. Experience
score += ({ '0': 3, '1': 6, '3': 10, '5': 15 })[String(b.yearsTrading)] ?? 0;

// 4. Google reputation (optional)
const rating = Number(g.totalScore ?? g.rating ?? 0);
const reviews = Number(g.reviewsCount ?? g.reviews ?? 0);
if (rating >= 4.5 && reviews >= 10) score += 20;
else if (rating >= 4.0 && reviews >= 5) score += 12;
else if (rating > 0 && rating < 3.5) { score -= 15; notes.push('Google rating below 3.5'); }
else if (!has(b.googleName)) notes.push('Not on Google');
else notes.push('Google name given: ' + b.googleName);

// 5. Jobs completed in the last 12 months
score += ({ '0': 3, '10': 8, '50': 12, '200': 15 })[String(b.jobsCompleted)] ?? 0;

// 6. Contact: phone required, WhatsApp is a bonus
if (has(b.phone)) score += 5; else notes.push('No phone number');
if (has(b.whatsapp)) score += 5;

// 8. How they work
if (b.writtenQuotes === 'Yes') score += 5;
score += ({ '0': 0, '3': 3, '6': 5, '12': 8 })[String(b.guarantee)] ?? 0;
score += ({ 'Within 2 hours': 10, 'Same day': 6, 'Next day': 2 })[b.responseTime] ?? 0;
if (b.insurance === 'Yes') score += 3;

// 7. Lead cost as a share of their average job (shared lead price for their niche).
// Under 5%: they will pay comfortably. Under 10%: fine. 10% or more: likely to churn.
// Shared lead prices. Defaults below; if a "Get prices" node runs before this one,
// the Prices tab overrides them.
const SHARED_PRICE = { 'Water backup': 240, 'Roofing': 200, 'Security': 150, 'Electrical': 150, 'Plumbing': 100, 'Pool': 100, 'Cleaning': 80, 'Portable Toilet Hire': 250 };
try { $('Get prices').all().forEach(i => { if (i.json.Service) SHARED_PRICE[String(i.json.Service).trim()] = Number(i.json.Shared); }); } catch (e) {}
const leadPrice = Math.max(...services.map(x => SHARED_PRICE[x] ?? 150), 0) || 150;
const avg = Number(b.avgJobValue || 0);
let leadShare = '';
if (avg > 0) {
  const share = leadPrice / avg;
  leadShare = Math.round(share * 1000) / 10;
  if (share < 0.05) score += 15;
  else if (share < 0.10) score += 10;
  else if (share < 0.15) { score += 5; notes.push('Lead costs ' + leadShare + '% of their average job'); }
  else notes.push('Lead costs ' + leadShare + '% of their average job');
} else notes.push('No average job value');

// Decision: Approved 70+, Review 50-69, Declined under 50.
// No ID or registration document never auto-approves.
let decision = score >= 70 ? 'Approved' : score >= 50 ? 'Review' : 'Declined';
if (capAtReview && decision === 'Approved') decision = 'Review';

return [{ json: {
  applicationId: b.applicationId || '',
  email: String(b.email || '').trim().toLowerCase(),
  businessName: b.businessName,
  service,
  wantJobs: b.wantJobs || '',
  avgJobValue: avg || '',
  phone: b.phone || '',
  whatsapp: b.whatsapp || '',
  jobsCompleted: b.jobsCompleted || '',
  leadSharePercent: leadShare,
  googleRating: rating || '',
  googleReviews: reviews || '',
  score,
  decision,
  notes: notes.join('; '),
} }];
