// Emails each verified quote request to Julio through his Zoho mailbox.
// Reply goes straight to the client. Netlify's own notice carries an unsubscribe link that clients would see when quoted.
// Needs ZOHO_PASSWORD (an application-specific password) in the Netlify environment variables. Never put it in this repository, which is public.
import nodemailer from 'nodemailer';

const BOX = 'julio@plinthiastudio.com';
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const line = s => String(s ?? '').replace(/\s+/g, ' ').trim();

export function quoteEmail(data) {
  const name = line(data.name), company = line(data.company), email = line(data.email), link = line(data.link);
  const message = String(data.message ?? '').trim();
  const rows = [['Name', name], ['Company', company], ['Email', email], ['Drawings', link]].filter(r => r[1]);
  return {
    from: { name: 'plinthia', address: BOX },
    to: BOX,
    replyTo: /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(email) ? { name, address: email } : undefined,
    subject: `Quote request: ${company || name}`,
    text: `${message}\n\n${rows.map(r => r.join(': ')).join('\n')}\n`,
    html: `<div style="font:16px/1.5 Arial,sans-serif;color:#16211d;max-width:600px"><p style="margin:0 0 20px;white-space:pre-line">${esc(message)}</p>`
      + `<table cellpadding="0" cellspacing="0" style="font:15px/1.5 Arial,sans-serif;color:#16211d;border-top:1px solid #ccd3cd">`
      + rows.map(([k, v]) => `<tr><td style="padding:6px 24px 0 0;color:#4f5d57;vertical-align:top">${k}</td><td style="padding:6px 0 0">${esc(v)}</td></tr>`).join('')
      + '</table></div>',
  };
}

export default {
  async formSubmitted(event) {
    const pass = process.env.ZOHO_PASSWORD;
    if (!pass) return console.log('ZOHO_PASSWORD is not set, so no email was sent. The request is in Netlify Forms.');
    const smtp = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtppro.zoho.com', port: Number(process.env.SMTP_PORT || 465), secure: true, auth: { user: BOX, pass },
    });
    await smtp.sendMail(quoteEmail(event.data));
    console.log('Quote email sent.');
  },
};
