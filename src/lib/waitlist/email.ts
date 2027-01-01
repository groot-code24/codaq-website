import "server-only";
import { site } from "@/config/site";

export interface Email {
  subject: string;
  html: string;
  text: string;
  unsubscribeUrl: string;
}

interface Content {
  heading: string;
  lines: string[];
  button?: { label: string; url: string };
  puppy?: boolean;
}

function write(subject: string, unsubscribe: string, { heading, lines, button, puppy }: Content): Email {
  const unsubscribeUrl = `${site.domain}/unsubscribe?token=${unsubscribe}`;
  const p = (text: string) => `<p style="margin:0 0 18px;font-size:17px;line-height:1.5">${text}</p>`;
  const picture = `<tr><td style="background:#3139FB;border-radius:20px 20px 0 0"><img src="${site.domain}/thank-you-puppy.png" width="560" alt="A puppy with a CODAQ collar, its paws pressed together to say thank you." style="display:block;width:100%;height:auto;border:0;border-radius:20px 20px 0 0;color:#FFFCEC"></td></tr>`;
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${heading}</title></head>
<body style="margin:0;background:#FFFCEC;color:#000354;font-family:-apple-system,'Segoe UI',Helvetica,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:28px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px"><tr><td>
<p style="margin:0 0 22px;font-size:22px;font-weight:800;letter-spacing:-0.03em;color:#3139FB">CODAQ</p></td></tr>
${puppy ? picture : ""}
<tr><td style="background:#FFFFFF;padding:32px 28px;border-radius:${puppy ? "0 0 20px 20px" : "20px"}">
<h1 style="margin:0 0 18px;font-size:32px;line-height:1.05;letter-spacing:-0.03em">${heading}</h1>
${lines.map(p).join("\n")}
${button ? `<p style="margin:28px 0 4px"><a href="${button.url}" style="display:inline-block;background:#3139FB;color:#FFFCEC;font-size:17px;font-weight:700;text-decoration:none;padding:15px 24px;border-radius:10px">${button.label}</a></p>` : ""}
</td></tr><tr><td>
<p style="margin:24px 0 0;font-size:14px;line-height:1.5">Sent by ${site.legalName}. <a href="${unsubscribeUrl}" style="color:#000354">Unsubscribe and delete my details</a></p>
</td></tr></table></td></tr></table></body></html>`;
  const text = [
    heading,
    ...lines,
    ...(button ? [`${button.label}: ${button.url}`] : []),
    `Sent by ${site.legalName}.\nUnsubscribe and delete my details: ${unsubscribeUrl}\n`,
  ].join("\n\n");
  return { subject, html, text, unsubscribeUrl };
}

/** Sent once to everyone who joins. */
export const welcomeEmail = (unsubscribe: string) =>
  write("Thanks for joining the CODAQ family", unsubscribe, {
    heading: "Thank you for joining the CODAQ family.",
    lines: [
      "Your place in the presale of the CODAQ collar is booked. This email is your confirmation, so keep it.",
      "The collar is still in development, so there is no date or price yet. When the presale opens, we will write to you. You have paid nothing, and you do not have to buy.",
      "Until then you will get our newsletter, and product offers when we have them.",
      "If this was not you, press the link at the bottom and we will delete your address.",
    ],
    button: { label: "Watch the film", url: `${site.domain}/#film` },
    puppy: true,
  });

/** Sent instead when the address is already on the list. The website shows the same message for both. */
export const alreadyJoinedEmail = (unsubscribe: string) =>
  write("You’re already in the CODAQ family", unsubscribe, {
    heading: "You’re already on the list.",
    lines: [
      "Someone, probably you, just entered this address on our waitlist. Your place in the presale is already booked, so there is nothing to do.",
      "Not getting our newsletter? Leave with the link below, then join again.",
    ],
  });
