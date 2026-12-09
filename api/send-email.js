import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

// ── Palette (matches the Coaching Tools: white, slate, bumper blue) ──
const C = {
  page:    '#E3E8ED',
  bg:      '#FFFFFF',
  panel:   '#F2F4F6',
  band:    '#E3E8ED',
  line:    '#C9D1D9',
  slate:   '#2F3B4A',
  onSlate: '#FFFFFF',
  slateMuted: '#B9C3CF',
  text:    '#2F3B4A',
  muted:   '#56616E',
  faint:   '#8A939E',
  blue:    '#A9CDF4',
  blueDeep:'#1E4B7A',
  limRow:  '#FCE8E6',
  limTag:  '#C5221F',
  good:    '#1E7A55',
  warn:    '#9A5B00',
  bad:     '#C5221F',
};
const DISPLAY = "'Bebas Neue','Oswald','Arial Narrow',Arial,sans-serif";
const BODY    = "'Barlow','Helvetica Neue',Helvetica,Arial,sans-serif";

// Escape anything typed by a person before it goes into the email
const esc = (v) => String(v ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const repWord = (n) => (Number(n) === 1 ? '1 rep' : `${esc(n)} reps`);
const label = (txt, color = C.muted) =>
  `<div style="font-family:${BODY};font-size:10px;letter-spacing:2.5px;text-transform:uppercase;color:${color};font-weight:700;">${txt}</div>`;

// ── One exercise ──────────────────────────────────────────────────
function exerciseBlock(ex, index, total) {
  const u = esc(ex.unit);
  const weeks = Array.isArray(ex.weeks) ? ex.weeks : [];
  const std = ex.mode === 'standard';
  const cols = weeks.length;
  const SIDE = 64;
  // Fixed layout so every week column is exactly the same width
  const cellW = cols ? Math.floor((536 - SIDE) / cols) : 0;

  const cell = (content, bg, color, extra = '') =>
    `<td align="center" valign="middle" style="background:${bg};color:${color};border:1px solid ${C.line};padding:9px 2px;font-family:${DISPLAY};font-size:21px;letter-spacing:0.5px;${extra}">${content}</td>`;
  const sideCell = (top, bottom) =>
    `<td align="left" valign="middle" style="background:${C.panel};border:1px solid ${C.line};padding:6px 6px;font-family:${BODY};font-size:9.5px;letter-spacing:1px;text-transform:uppercase;font-weight:700;color:${C.muted};">${top}${bottom ? `<br/><span style="color:${C.text};">${bottom}</span>` : ''}</td>`;
  const unit = (color) => `<span style="font-size:11px;color:${color};"> ${u}</span>`;

  let grid = '';
  if (cols) {
    grid += `<colgroup><col width="${SIDE}"/>${weeks.map(() => `<col width="${cellW}"/>`).join('')}</colgroup>`;
    grid += `<tr><td style="background:${C.panel};border:1px solid ${C.line};"></td>${weeks.map((w) => `
      <td align="center" valign="middle" style="background:${C.slate};border:1px solid ${C.slate};padding:10px 2px;">
        <div style="font-family:${DISPLAY};font-size:21px;letter-spacing:1px;color:${C.onSlate};line-height:1.1;">${esc(w.label)}</div>
        <div style="font-family:${BODY};font-size:8.5px;letter-spacing:1px;text-transform:uppercase;color:${C.slateMuted};font-weight:700;white-space:nowrap;">${esc(w.tag)}</div>
        <div style="font-family:${BODY};font-size:13px;font-weight:700;color:${C.onSlate};margin-top:4px;">${esc(w.pct)}</div>
      </td>`).join('')}</tr>`;

    if (ex.showWarmups) {
      [0, 1, 2].forEach((j) => {
        const reps = weeks[0]?.warmups?.[j]?.reps;
        grid += `<tr>${sideCell(`WU ${j + 1}`, reps ? repWord(reps) : '')}${weeks.map((w) =>
          cell(`${esc(w.warmups?.[j]?.load)}${unit(C.blueDeep)}`, C.blue, C.text)).join('')}</tr>`;
      });
    }

    const maxRows = Math.max(...weeks.map((w) => (w.rows || []).length));
    for (let i = 0; i < maxRows; i++) {
      const reps = weeks.find((w) => w.rows && w.rows[i])?.rows[i]?.reps;
      grid += `<tr>${sideCell(`Set ${i + 1}`, reps ? repWord(reps) : '')}${weeks.map((w) => {
        const r = w.rows && w.rows[i];
        if (!r) return `<td style="border:1px solid ${C.line};"></td>`;
        const top = r.top || i === w.rows.length - 1;
        return top
          ? cell(`<b>${esc(r.load)}</b>${unit(C.text)}<div style="font-family:${BODY};font-size:8.5px;letter-spacing:1.2px;font-weight:700;color:${C.blueDeep};">TOP SET</div>`, C.blue, C.text)
          : cell(`${esc(r.load)}${unit(C.faint)}`, C.bg, C.text);
      }).join('')}</tr>`;
    }

    if (ex.plates && Array.isArray(ex.plates.perWeek)) {
      grid += `<tr>${sideCell('Plates', esc(ex.plates.label))}${ex.plates.perWeek.map((p) =>
        `<td align="center" valign="middle" style="background:${C.bg};border:1px solid ${C.line};padding:8px 3px;font-family:${BODY};font-size:11px;line-height:1.35;color:${C.text};">${esc(p)}</td>`).join('')}</tr>`;
    }
  }

  const notes = [];
  if (ex.plates) notes.push(`Plates are per side on a ${esc(ex.plates.bar)} bar${ex.plates.note ? ` (${esc(ex.plates.note)})` : ''}.`);
  if (ex.showWarmups) notes.push('Warm-up sets are intended for A-Series lifts only.');

  return `
  <tr><td style="padding:30px 32px 0;">
    <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background:${C.band};border-bottom:3px solid ${C.slate};"><tr>
      <td width="1" style="padding:8px 0 6px 10px;"><span style="display:inline-block;background:${C.blue};font-family:${DISPLAY};font-size:24px;line-height:1;color:${C.slate};padding:4px 8px 1px;">${String(index + 1).padStart(2, '0')}</span></td>
      <td style="padding:8px 10px 6px;font-family:${DISPLAY};font-size:30px;line-height:1.05;letter-spacing:1px;color:${C.slate};">${esc(ex.title)}</td>
    </tr></table>
    <div style="font-family:${BODY};font-size:13px;color:${C.muted};margin-top:8px;">${esc(ex.source)} &nbsp;·&nbsp; Micro plates: ${ex.micro ? 'Yes' : 'No'}</div>
  </td></tr>

  <tr><td style="padding:16px 32px 0;">
    <table width="100%" cellpadding="0" cellspacing="0" role="presentation"><tr>
      <td align="center" style="background:${C.slate};padding:18px 10px;">
        ${label('Estimated 1-rep max', C.slateMuted)}
        <div style="font-family:${DISPLAY};font-size:56px;line-height:1;letter-spacing:2px;color:${C.onSlate};margin-top:6px;">${esc(ex.e1rm)}<span style="font-size:20px;color:${C.slateMuted};margin-left:4px;">${u}</span></div>
      </td>
      ${ex.repMax ? `<td width="12"></td>
      <td align="center" style="background:${C.slate};padding:18px 10px;">
        ${label(esc(ex.repMaxLabel), C.slateMuted)}
        <div style="font-family:${DISPLAY};font-size:56px;line-height:1;letter-spacing:2px;color:${C.onSlate};margin-top:6px;">${esc(ex.repMax)}<span style="font-size:20px;color:${C.slateMuted};margin-left:4px;">${u}</span></div>
      </td>` : ''}
    </tr></table>
  </td></tr>

  ${ex.prescription || ex.stepLoading ? `
  <tr><td style="padding:14px 32px 0;font-family:${BODY};font-size:13px;color:${C.text};">
    ${ex.stepLoading ? `General step loading: ${esc(ex.stepLoading)}` : esc(ex.prescription)}
  </td></tr>` : ''}

  ${cols ? `
  <tr><td style="padding:18px 32px 0;">
    ${label(`${cols} week phase plan`)}
    <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="margin-top:8px;border-collapse:collapse;table-layout:fixed;">${grid}</table>
    ${notes.length ? `<div style="font-family:${BODY};font-size:11px;font-style:italic;color:${C.faint};margin-top:8px;">${notes.join(' ')}</div>` : ''}
  </td></tr>` : ''}

  <tr><td style="padding:26px 32px 0;"><div style="height:1px;background:${C.line};line-height:1px;font-size:0;">&nbsp;</div></td></tr>`;
}

// ── Strength ratios ───────────────────────────────────────────────
function limitingBlock(lim) {
  const statusColor = { good: C.good, warn: C.warn, bad: C.bad, none: C.faint };
  const u = esc(lim.unit);
  const pct = (v) => esc(String(v ?? '').replace(/\.0%$/, '%'));
  const th = (t, align = 'center') =>
    `<td align="${align}" style="padding:8px 4px;font-family:${BODY};font-size:9px;letter-spacing:1.5px;text-transform:uppercase;font-weight:700;color:${C.muted};border-bottom:1px solid ${C.line};">${t}</td>`;

  const groups = (lim.groups || []).map((g) => `
    <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background:${C.bg};border:1px solid ${C.line};margin-top:14px;">
      <tr><td style="padding:10px 12px;background:${C.band};border-bottom:3px solid ${C.slate};">
        <table width="100%" cellpadding="0" cellspacing="0" role="presentation"><tr>
          <td style="font-family:${DISPLAY};font-size:22px;letter-spacing:1px;color:${C.slate};">${esc(g.label)}</td>
          <td align="right">${g.limiting
            ? `<span style="background:${C.limTag};color:#FFFFFF;font-family:${BODY};font-size:10px;letter-spacing:1.5px;text-transform:uppercase;font-weight:700;padding:4px 8px;">Limiting: ${esc(g.limiting)}</span>`
            : `<span style="font-family:${BODY};font-size:11px;color:${C.good};font-weight:700;">All ratios on target</span>`}</td>
        </tr></table>
      </td></tr>
      <tr><td style="padding:0;">
        <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="border-collapse:collapse;">
          <tr>${th('Lift', 'left')}${th(`1RM ${u}`)}${th('Actual')}${th('Target')}${th('Gap')}</tr>
          ${(g.rows || []).map((r) => {
            const bg = r.limiting ? C.limRow : r.mother ? C.blue : C.bg;
            const td = (content, color) =>
              `<td align="center" valign="middle" style="background:${bg};padding:9px 4px;font-family:${DISPLAY};font-size:19px;letter-spacing:0.5px;color:${color};border-bottom:1px solid ${C.line};">${content}</td>`;
            return `<tr>
              <td valign="middle" style="background:${bg};padding:9px 10px;font-family:${BODY};font-size:13px;font-weight:700;color:${C.text};border-bottom:1px solid ${C.line};">${esc(r.label)}${r.mother ? `<div style="margin-top:2px;"><span style="background:${C.slate};color:#FFFFFF;font-size:8.5px;letter-spacing:1.2px;text-transform:uppercase;padding:1px 6px;">Mother lift</span></div>` : ''}</td>
              ${td(`${esc(r.e1rm)}${r.known ? `<div style="font-family:${BODY};font-size:9px;letter-spacing:1px;color:${C.faint};font-weight:700;">KNOWN</div>` : ''}`, C.text)}
              ${td(pct(r.actual), C.text)}
              ${td(pct(r.target), C.faint)}
              ${td(esc(r.gap), statusColor[r.status] || C.faint)}
            </tr>`;
          }).join('')}
        </table>
      </td></tr>
    </table>`).join('');

  return `
  <tr><td style="padding:30px 32px 0;">
    <div style="font-family:${DISPLAY};font-size:34px;line-height:1.05;letter-spacing:1.5px;color:${C.slate};">Strength ratios</div>
    <div style="font-family:${BODY};font-size:13px;color:${C.muted};margin-top:4px;">How each lift compares to its mother lift. The limiting lift is the one furthest below target.</div>
    ${groups}
    <div style="font-family:${BODY};font-size:11px;color:${C.muted};margin-top:10px;">
      <span style="color:${C.good};">■</span> At or above target &nbsp;&nbsp;
      <span style="color:${C.warn};">■</span> Within 5% below &nbsp;&nbsp;
      <span style="color:${C.bad};">■</span> More than 5% below
    </div>
  </td></tr>`;
}

// ── Handler ───────────────────────────────────────────────────────
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { to, data } = req.body || {};
  if (!to || !data || !/\S+@\S+\.\S+/.test(String(to))) {
    return res.status(400).json({ error: 'Missing email or data' });
  }

  const exercises = Array.isArray(data.exercises) ? data.exercises : [];
  const lim = data.limiting && Array.isArray(data.limiting.groups) && data.limiting.groups.length ? data.limiting : null;
  if (!exercises.length && !lim) {
    return res.status(400).json({ error: 'Nothing to send' });
  }

  const name = data.clientName ? esc(data.clientName) : '';
  const heading = name ? `${name},<br/>here's your training plan` : 'Your training plan';

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1.0"/>
<meta name="color-scheme" content="light"/>
<meta name="supported-color-schemes" content="light"/>
<link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Barlow:wght@400;600;700&display=swap" rel="stylesheet"/>
</head>
<body style="margin:0;padding:0;background:${C.page};">
<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background:${C.page};padding:28px 0;">
<tr><td align="center" style="padding:0 10px;">
<table width="600" cellpadding="0" cellspacing="0" role="presentation" style="max-width:600px;width:100%;background:${C.bg};">

  <tr><td style="padding:34px 32px 24px;border-bottom:3px solid ${C.slate};">
    ${label('40X0 Training', C.muted)}
    <div style="font-family:${DISPLAY};font-size:46px;line-height:0.95;letter-spacing:2px;color:${C.slate};margin-top:10px;">${heading}</div>
    <div style="font-family:${BODY};font-size:10px;letter-spacing:2px;text-transform:uppercase;font-weight:700;color:${C.faint};margin-top:12px;">
      ${exercises.length ? 'ES1RM · Target rep max · Phase plan' : ''}${exercises.length && lim ? ' · ' : ''}${lim ? 'Strength ratios' : ''}
    </div>
  </td></tr>

  ${exercises.map((ex, i) => exerciseBlock(ex, i, exercises.length)).join('')}

  ${lim ? limitingBlock(lim) : ''}

  <tr><td style="padding:34px 32px 30px;" align="center">
    <div style="font-family:${BODY};font-size:10px;letter-spacing:5px;text-transform:uppercase;font-weight:700;color:${C.faint};">40X0 Training · Move Better</div>
  </td></tr>

</table>
</td></tr>
</table>
</body>
</html>`;

  try {
    await resend.emails.send({
      from: 'aj@40x0training.com',
      to: String(to).trim(),
      subject: name ? `${String(data.clientName).replace(/[\r\n]+/g, ' ').slice(0, 60)}, your 40X0 Training plan` : 'Your 40X0 Training plan',
      html,
    });
    return res.status(200).json({ success: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to send email' });
  }
}
