'use strict'

const { Resend } = require('resend')

const resend = new Resend(process.env.RESEND_API_KEY)
const FROM   = `${process.env.EMAIL_FROM_NAME || 'CASUAL'} <${process.env.EMAIL_FROM}>`

// ---- Verify email ----
async function sendVerificationEmail (to, name, token) {
  const url = `${process.env.FRONTEND_URL}/verify-email?token=${token}`

  await resend.emails.send({
    from:    FROM,
    to,
    subject: 'Verifica tu cuenta en CASUAL',
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:0 auto;background:#1a0a12;color:#fff;padding:40px;border-radius:12px">
        <h1 style="color:#ff2d6e;font-size:28px;margin:0 0 8px">CASUAL</h1>
        <p style="color:#aaa;margin:0 0 32px">Hola ${name}, activa tu cuenta</p>
        <a href="${url}" style="display:inline-block;background:#ff2d6e;color:#fff;text-decoration:none;padding:14px 32px;border-radius:8px;font-weight:600;font-size:16px">
          Verificar cuenta
        </a>
        <p style="color:#666;font-size:12px;margin-top:32px">
          Este enlace expira en 24 horas.<br>Si no creaste esta cuenta, ignora este mensaje.
        </p>
      </div>
    `
  })
}

// ---- Password reset ----
async function sendPasswordResetEmail (to, name, token) {
  const url = `${process.env.FRONTEND_URL}/reset-password?token=${token}`

  await resend.emails.send({
    from:    FROM,
    to,
    subject: 'Recupera tu contraseña - CASUAL',
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:0 auto;background:#1a0a12;color:#fff;padding:40px;border-radius:12px">
        <h1 style="color:#ff2d6e;font-size:28px;margin:0 0 8px">CASUAL</h1>
        <p style="color:#aaa;margin:0 0 16px">Hola ${name},</p>
        <p style="color:#ccc;margin:0 0 32px">Recibimos una solicitud para restablecer tu contraseña.</p>
        <a href="${url}" style="display:inline-block;background:#ff2d6e;color:#fff;text-decoration:none;padding:14px 32px;border-radius:8px;font-weight:600;font-size:16px">
          Restablecer contraseña
        </a>
        <p style="color:#666;font-size:12px;margin-top:32px">
          Este enlace expira en 1 hora.<br>Si no solicitaste esto, ignora este mensaje.
        </p>
      </div>
    `
  })
}

module.exports = { sendVerificationEmail, sendPasswordResetEmail }
