import nodemailer from 'nodemailer';

/**
 * Send an invite email using the Creator's own SMTP credentials
 */
export async function sendInviteEmail({ to, teamName, contestName, joinUrl, smtpEmail, smtpPass }) {
  if (!smtpEmail || !smtpPass) {
    throw new Error('SMTP credentials not provided');
  }

  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    auth: {
      user: smtpEmail,
      pass: smtpPass
    }
  });

  const html = `
    <div style="font-family: 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto; padding: 32px; background: linear-gradient(135deg, #0f0c29, #302b63, #24243e); border-radius: 16px; color: #ffffff;">
      <h1 style="margin: 0 0 8px; font-size: 28px; background: linear-gradient(90deg, #7c3aed, #3b82f6); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">
        ⏱️ TimeSync
      </h1>
      <p style="color: #a5b4fc; margin: 0 0 24px; font-size: 14px;">Real-Time Contest Timer</p>

      <div style="background: rgba(255,255,255,0.08); border-radius: 12px; padding: 24px; margin-bottom: 24px;">
        <p style="margin: 0 0 12px; font-size: 16px;">Hello <strong>${teamName}</strong>,</p>
        <p style="margin: 0 0 16px; color: #c7d2fe;">
          You've been invited to participate in the contest <strong style="color: #a78bfa;">"${contestName}"</strong>.
        </p>
        <a href="${joinUrl}" style="display: inline-block; padding: 14px 32px; background: linear-gradient(135deg, #7c3aed, #3b82f6); color: #fff; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px;">
          Join Contest →
        </a>
      </div>

      <p style="color: #6b7280; font-size: 12px; margin: 0;">
        If the button doesn't work, copy this link:<br>
        <a href="${joinUrl}" style="color: #818cf8; word-break: break-all;">${joinUrl}</a>
      </p>
    </div>
  `;

  await transporter.sendMail({
    from: smtpEmail,
    to,
    subject: `You're invited to "${contestName}" — TimeSync`,
    html
  });
}
