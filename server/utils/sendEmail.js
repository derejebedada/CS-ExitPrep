
import nodemailer from 'nodemailer'

// Reusable email sending function
const sendEmail = async ({ to, subject, html, text }) => {
  // Check credentials before creating the transporter
  const mailUser = process.env.MAIL_USER?.trim()
  const mailPassword = process.env.MAIL_APP_PASSWORD?.trim()

  if (!mailUser || !mailPassword) {
    throw new Error('Email configuration is missing.')
  }

  // Create transporter only when sending an email
  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,

    auth: {
      user: mailUser,
      pass: mailPassword,
    },
  })

  const result = await transporter.sendMail({
    from: `"CS ExitPrep" <${mailUser}>`,
    to,
    subject,
    text,
    html,
  })

  return result
}

export default sendEmail
