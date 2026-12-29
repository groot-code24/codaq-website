import "server-only";
import { site } from "@/config/site";

export interface Email {
  subject: string;
  html: string;
  text: string;
  unsubscribeUrl: string;
}

function layout(heading: string, lines: string[], button: { label: string; url: string } | null, unsubscribeUrl: string) {
  const p = (text: string) => `<p style="margin:0 0 18px;font-size:17px;line-height:1.5">${text}</p>`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${heading}</title></head>
<body style="margin:0;background:#FFFCEC;color:#000354;font-family:-apple-system,'Segoe UI',Helvetica,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 20px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px"><tr><td>
<p style="margin:0 0 36px;font-size:22px;font-weight:800;letter-spacing:-0.03em;color:#3139FB">CODAQ</p>
<h1 style="margin:0 0 18px;font-size:32px;line-height:1.05;letter-spacing:-0.03em">${heading}</h1>
${lines.map(p).join("\n")}
${button ? `<p style="margin:28px 0 32px"><a href="${button.url}" style="display:inline-block;background:#3139FB;color:#FFFCEC;font-size:17px;font-weight:700;text-decoration:none;padding:15px 24px;border-radius:10px">${button.label}</a></p>` : ""}
<p style="margin:36px 0 0;font-size:14px;line-height:1.5">Sent by ${site.legalName}. <a href="${unsubscribeUrl}" style="color:#000354">Unsubscribe and delete my details</a></p>
</td></tr></table></td></tr></table></body></html>`;
}

export function confirmationEmail(token: string, unsubscribe: string): Email {
  const url = `${site.domain}/confirm?token=${token}`;
  const unsubscribeUrl = `${site.domain}/unsubscribe?token=${unsubscribe}`;
  const lines = [
    "Thank you for wanting to help us learn to listen. Press the button, then confirm on the page that opens.",
    "The link works once, for 48 hours. If you did not ask for this, you can ignore this email.",
  ];
  return {
    subject: "Confirm your place on the CODAQ waitlist",
    html: layout("One press and you’re on the list.", lines, { label: "Confirm my place", url }, unsubscribeUrl),
    text: `One press and you're on the list.\n\n${lines[0]}\n\nConfirm my place: ${url}\n\n${lines[1]}\n\nSent by ${site.legalName}.\nUnsubscribe and delete my details: ${unsubscribeUrl}\n`,
    unsubscribeUrl,
  };
}

/** Sent instead when the address is already confirmed. The website shows the same message for both. */
export function alreadyConfirmedEmail(unsubscribe: string): Email {
  const unsubscribeUrl = `${site.domain}/unsubscribe?token=${unsubscribe}`;
  const lines = [
    "Someone, probably you, just entered this address on our waitlist. It is already confirmed, so there is nothing to do.",
    "We’ll write when there is something to try.",
  ];
  return {
    subject: "You’re already on the CODAQ waitlist",
    html: layout("You’re already on the list.", lines, null, unsubscribeUrl),
    text: `You're already on the list.\n\n${lines.join("\n\n")}\n\nSent by ${site.legalName}.\nUnsubscribe and delete my details: ${unsubscribeUrl}\n`,
    unsubscribeUrl,
  };
}
