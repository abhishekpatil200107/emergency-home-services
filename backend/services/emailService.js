import nodemailer from "nodemailer";

let transporter = null;

const getTransporter = () => {
  if (transporter) return transporter;

  const gmailUser = process.env.GMAIL_USER || process.env.SMTP_USER;
  const gmailPass = process.env.GMAIL_APP_PASSWORD || process.env.SMTP_PASS;

  if (gmailUser && gmailPass) {
    if (process.env.SMTP_HOST) {
      transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT) || 587,
        secure: Number(process.env.SMTP_PORT) === 465,
        auth: {
          user: gmailUser,
          pass: gmailPass,
        },
      });
    } else {
      transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
          user: gmailUser,
          pass: gmailPass,
        },
      });
    }
  }

  return transporter;
};

/**
 * Send an invitation email to a newly added emergency technician
 * @param {Object} params
 * @param {string} params.name
 * @param {string} params.email
 * @param {string[]} params.skills
 * @param {string} params.inviteLink
 */
export const sendTechnicianInvitationEmail = async ({
  name,
  email,
  skills = [],
  inviteLink,
}) => {
  const mailer = getTransporter();
  const fromAddress =
    process.env.EMAIL_FROM ||
    process.env.GMAIL_USER ||
    '"ResQ Dispatch Operations" <no-reply@resqdispatch.com>';

  const formattedSkills = skills
    .map((s) => s.replace("_", " ").toUpperCase())
    .join(" • ");

  const htmlContent = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>ResQ Dispatch - Field Specialist Invitation</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 24px; color: #0f172a; }
          .container { max-width: 580px; margin: 0 auto; background: #ffffff; border-radius: 20px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 10px 25px -5px rgba(15, 23, 42, 0.08); }
          .header { background: linear-gradient(135deg, #1d4ed8 0%, #4338ca 50%, #6d28d9 100%); padding: 32px 28px; text-align: left; color: #ffffff; }
          .badge { display: inline-block; padding: 4px 12px; background: rgba(255, 255, 255, 0.2); border: 1px solid rgba(255, 255, 255, 0.35); border-radius: 9999px; font-size: 11px; font-weight: 800; letter-spacing: 0.05em; text-transform: uppercase; margin-bottom: 12px; }
          .title { margin: 0; font-size: 24px; font-weight: 900; letter-spacing: -0.02em; }
          .subtitle { margin: 6px 0 0; font-size: 13px; opacity: 0.9; }
          .content { padding: 32px 28px; }
          .greeting { font-size: 16px; font-weight: 700; margin-bottom: 12px; color: #0f172a; }
          .paragraph { font-size: 14px; line-height: 1.6; color: #475569; margin: 0 0 20px; }
          .trade-box { background: #f1f5f9; border-left: 4px solid #2563eb; padding: 14px 18px; border-radius: 8px; margin: 20px 0; }
          .trade-label { font-size: 11px; font-weight: 800; text-transform: uppercase; color: #64748b; letter-spacing: 0.05em; margin-bottom: 4px; }
          .trade-val { font-size: 14px; font-weight: 800; color: #1e293b; }
          .cta-wrap { text-align: center; margin: 32px 0 24px; }
          .cta-btn { display: inline-block; padding: 14px 32px; background: linear-gradient(135deg, #2563eb, #4f46e5); color: #ffffff !important; text-decoration: none; font-weight: 800; font-size: 14px; border-radius: 14px; letter-spacing: 0.02em; box-shadow: 0 8px 20px -4px rgba(37, 99, 235, 0.4); text-transform: uppercase; }
          .expiry-note { font-size: 12px; color: #94a3b8; text-align: center; margin-top: 10px; }
          .link-box { word-break: break-all; background: #f8fafc; border: 1px dashed #cbd5e1; padding: 12px; border-radius: 8px; font-size: 11px; color: #64748b; margin-top: 24px; }
          .footer { background: #f8fafc; border-top: 1px solid #f1f5f9; padding: 20px 28px; font-size: 12px; color: #94a3b8; text-align: center; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <span class="badge">Field Specialist Onboarding</span>
            <h1 class="title">Welcome to ResQ Dispatch</h1>
            <p class="subtitle">Autonomous Emergency Home Services Auto-Dispatch Operations</p>
          </div>
          <div class="content">
            <div class="greeting">Hello ${name},</div>
            <p class="paragraph">
              You have been enrolled as an emergency field technician by the Platform Administrator on the <strong>ResQ Dispatch</strong> autonomous emergency dispatch platform.
            </p>

            <div class="trade-box">
              <div class="trade-label">Assigned Emergency Trade Skills</div>
              <div class="trade-val">${formattedSkills || "Emergency Home Specialist"}</div>
            </div>

            <p class="paragraph">
              To activate your field account and start receiving high-priority emergency dispatches nearby, please verify your email and set your account password using the secure button below:
            </p>

            <div class="cta-wrap">
              <a href="${inviteLink}" class="cta-btn" target="_blank">Set Password & Activate Console</a>
              <div class="expiry-note">This secure invitation link expires in 48 hours.</div>
            </div>

            <div class="link-box">
              If the button does not work, copy and paste this URL into your browser:<br/>
              <a href="${inviteLink}" style="color: #2563eb;">${inviteLink}</a>
            </div>
          </div>
          <div class="footer">
            ResQ Dispatch Systems • 24/7 Priority Emergency Infrastructure<br/>
            If you did not expect this invitation, please contact your system administrator.
          </div>
        </div>
      </body>
    </html>
  `;

  if (!mailer) {
    console.log("\n=======================================================");
    console.log(" 📬 [DEV EMAIL DISPATCH SIMULATOR]");
    console.log(` TO: ${email} (${name})`);
    console.log(` SUBJECT: ResQ Dispatch - Field Specialist Invitation`);
    console.log(` ASSIGNED SKILLS: ${formattedSkills}`);
    console.log(` INVITATION LINK: ${inviteLink}`);
    console.log(" (Configure GMAIL_USER and GMAIL_APP_PASSWORD in backend/.env for real Gmail delivery)");
    console.log("=======================================================\n");

    return {
      sent: false,
      simulated: true,
      inviteLink,
      message: "Invitation generated. Live link printed to server logs for dev testing.",
    };
  }

  try {
    const info = await mailer.sendMail({
      from: fromAddress,
      to: email,
      subject: "Urgent: ResQ Dispatch - Field Specialist Invitation & Account Setup",
      html: htmlContent,
      text: `Hello ${name},\n\nYou have been invited to join ResQ Dispatch as a certified field specialist (${formattedSkills}).\n\nPlease activate your account and set your password here:\n${inviteLink}\n\nThis link expires in 48 hours.`,
    });

    console.log(`[Email] Invitation email sent to ${email}. MessageId: ${info.messageId}`);
    return {
      sent: true,
      messageId: info.messageId,
      inviteLink,
    };
  } catch (error) {
    console.error("[Email Error] Failed to send Gmail invitation:", error.message);
    return {
      sent: false,
      error: error.message,
      inviteLink,
      message: `Failed to deliver via Gmail (${error.message}). Invitation link generated for manual dispatch.`,
    };
  }
};
