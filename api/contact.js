// Vercel-functie achter het contactformulier op contact.html.
// Verstuurt het bericht via de eigen TransIP-mailbox (SMTP) naar
// info@goparallel.nl. Geen externe formulierdienst nodig.
//
// Instellen in Vercel (Project > Settings > Environment Variables):
//   SMTP_USER  het volledige e-mailadres van de mailbox, bv. info@goparallel.nl
//   SMTP_PASS  het wachtwoord van die mailbox
// Optioneel (standaardwaarden hieronder):
//   SMTP_HOST  smtp.transip.email
//   SMTP_PORT  465 (SSL/TLS)
//   CONTACT_TO info@goparallel.nl

const nodemailer = require("nodemailer");

const ONDERWERPEN = {
  kennismaking: "Kennismakingsgesprek",
  personal: "Parallel Personal",
  program: "Parallel Program",
  infosessie: "Infosessie en demo",
  anders: "Anders",
};

const MAX = { naam: 120, email: 200, bericht: 5000 };

function clean(value, max) {
  return String(value == null ? "" : value).trim().slice(0, max);
}

function oneLine(value) {
  return value.replace(/[\r\n]+/g, " ");
}

function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "method" });
  }

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch (e) {
      body = {};
    }
  }
  body = body || {};

  // Honeypot: echte bezoekers zien dit veld niet en laten het leeg.
  if (clean(body.website, 200)) {
    return res.status(200).json({ ok: true });
  }

  const naam = oneLine(clean(body.naam, MAX.naam));
  const email = oneLine(clean(body.email, MAX.email));
  const bericht = clean(body.bericht, MAX.bericht);
  const onderwerpKey = clean(body.onderwerp, 40);
  const onderwerp = ONDERWERPEN[onderwerpKey] || "Geen onderwerp gekozen";

  const fields = [];
  if (!naam) fields.push("naam");
  if (!isEmail(email)) fields.push("email");
  if (!bericht) fields.push("bericht");
  if (fields.length) {
    return res.status(400).json({ ok: false, error: "invalid", fields: fields });
  }

  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!user || !pass) {
    console.error("contact: SMTP_USER of SMTP_PASS ontbreekt");
    return res.status(500).json({ ok: false, error: "config" });
  }

  const port = Number(process.env.SMTP_PORT || 465);
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.transip.email",
    port: port,
    secure: port === 465,
    auth: { user: user, pass: pass },
  });

  try {
    await transporter.sendMail({
      from: { name: "GoParallel website", address: user },
      to: process.env.CONTACT_TO || "info@goparallel.nl",
      replyTo: { name: naam, address: email },
      subject: "Contactformulier: " + onderwerp + " – " + naam,
      text:
        "Nieuw bericht via het contactformulier op www.goparallel.nl\n\n" +
        "Naam: " + naam + "\n" +
        "E-mail: " + email + "\n" +
        "Onderwerp: " + onderwerp + "\n\n" +
        "Bericht:\n" + bericht + "\n",
    });
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error("contact: versturen mislukt", err && err.message);
    return res.status(502).json({ ok: false, error: "send" });
  }
};
