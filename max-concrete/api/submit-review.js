// /review handler — Max Concrete. Same behaviour as montara-forge/app/api/submit-review/route.ts.
//
// Reviews go into GoHighLevel, on the customer's own contact, via the GHL API
// (NOT the lead webhook — a webhook can't attach a note to an existing contact):
//   1. upsert by phone, so a past customer's review lands on the record that
//      already exists for them rather than on a duplicate
//   2. the review itself as a NOTE on that contact
//   3. tags added through the tags endpoint, NOT the upsert — upsert replaces
//      the tag list, which would strip the lead tags already on the contact
// Filter by `website-review` in a Smart List to see every review.
//
// Env (Vercel → Production): GHL_API_TOKEN (Private Integration token for Max's
// sub-account, scopes contacts.write + contacts.readonly) and GHL_LOCATION_ID.
//
//   200 { ok: true }                    → stored
//   400 { ok: false, error }            → invalid input
//   502 { ok: false, error:'not_stored'} → valid, but NOT in GHL (env unset or GHL
//                                         failed). The page says so — never a fake thank-you.

const REVIEW_TAG = 'website-review';
/** Added only when the reviewer ticks the box. Nothing is published either way. */
const SHARE_TAG = 'review-ok-to-share';

const GHL_BASE = 'https://services.leadconnectorhq.com';
const GHL_VERSION = '2021-07-28';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }
  const body = req.body && typeof req.body === 'object' ? req.body : null;
  if (!body) return res.status(400).json({ ok: false, error: 'Invalid body' });

  // Honeypot: bots fill every field. Pretend success, do nothing.
  if (clean(body.website, 200)) {
    console.warn('submit-review: honeypot field was filled — treated as spam, NOT stored');
    return res.status(200).json({ ok: true });
  }

  const v = validate(body);
  if (!v.ok) return res.status(400).json({ ok: false, error: v.error });

  try {
    if (await pushToGhl(v.data)) return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('submit-review: GHL PUSH FAILED — REVIEW NOT STORED:', {
      error: err instanceof Error ? err.message : String(err),
      review: v.data,
    });
  }
  // The visitor is told it did not save, so they can retry or call instead of
  // believing a review exists that nobody will ever read.
  return res.status(502).json({ ok: false, error: 'not_stored' });
}

function validate(b) {
  const rating = Number(b.rating);
  const review = cleanText(b.review, 4000);
  const firstName = clean(b.firstName, 60);
  const lastName = clean(b.lastName, 60);
  const phone = toE164(clean(b.phone, 30));
  const emailRaw = clean(b.email, 120).toLowerCase();
  const email = emailRaw && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailRaw) ? emailRaw : undefined;

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return { ok: false, error: 'Pick a star rating' };
  if (review.length < 3) return { ok: false, error: 'Review text is required' };
  if (!firstName) return { ok: false, error: 'First name is required' };
  if (!lastName) return { ok: false, error: 'Last name is required' };
  if (!phone) return { ok: false, error: 'A valid US phone number is required' };

  return { ok: true, data: { rating, review, firstName, lastName, phone, email, okToShare: b.okToShare === true } };
}

function buildNote(r) {
  return [
    `WEBSITE REVIEW — ${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)} (${r.rating}/5)`,
    '',
    r.review,
    '',
    `From:       ${r.firstName} ${r.lastName}`,
    `OK to share on the website: ${r.okToShare ? 'Yes' : 'No'}`,
    `Submitted:  ${new Date().toLocaleString('en-US', { timeZone: 'America/New_York' })} ET`,
  ].join('\n');
}

async function ghl(path, token, body) {
  const res = await fetch(`${GHL_BASE}${path}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      Version: GHL_VERSION,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { /* non-JSON error body */ }
  if (!res.ok) throw new Error(`GHL ${path} → ${res.status}: ${text.slice(0, 500)}`);
  return json;
}

/** @returns whether the review text reached the CRM. The review IS the note, so a contact without its note counts as not stored. */
async function pushToGhl(r) {
  const token = (process.env.GHL_API_TOKEN || '').trim();
  const locationId = (process.env.GHL_LOCATION_ID || '').trim();
  if (!token || !locationId) {
    console.error('submit-review: GHL_API_TOKEN / GHL_LOCATION_ID not set — review NOT stored:', JSON.stringify(r));
    return false;
  }

  // No `source` and no `tags` here: both would overwrite what an existing
  // customer's contact already carries.
  const upsert = await ghl('/contacts/upsert', token, {
    locationId,
    firstName: r.firstName,
    lastName: r.lastName,
    name: `${r.firstName} ${r.lastName}`,
    phone: r.phone,
    ...(r.email ? { email: r.email } : {}),
  });

  const contact = upsert && upsert.contact ? upsert.contact : null;
  const isNew = upsert && upsert.new;
  if (!contact || !contact.id) {
    console.error('submit-review: upsert succeeded but no contact id in response', JSON.stringify(upsert));
    return false;
  }

  await ghl(`/contacts/${contact.id}/notes`, token, { body: buildNote(r) });

  // Best-effort: the note already holds everything; the tags are for filtering.
  try {
    await ghl(`/contacts/${contact.id}/tags`, token, {
      tags: [REVIEW_TAG, `review-${r.rating}-star`, ...(r.okToShare ? [SHARE_TAG] : [])],
    });
  } catch (err) {
    console.error('submit-review: review note saved but tags failed:', err);
  }
  console.log(`submit-review: stored on contact ${contact.id} (${isNew ? 'new contact' : 'existing contact'}), ${r.rating} stars`);
  return true;
}

// Strip control characters, collapse whitespace, cap length.
function clean(v, max = 120) {
  if (typeof v !== 'string') return '';
  return v.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}

/** Like clean(), but keeps line breaks — a review can have paragraphs. */
function cleanText(v, max) {
  if (typeof v !== 'string') return '';
  return v
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, max);
}

function toE164(input) {
  let d = String(input).replace(/\D/g, '');
  if (d.length === 11 && d[0] === '1') d = d.slice(1);
  return /^[2-9]\d{2}[2-9]\d{6}$/.test(d) ? '+1' + d : null;
}
