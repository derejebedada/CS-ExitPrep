const sendEmail = async ({ to, subject, html, text }) => {
  const apiKey = process.env.BREVO_API_KEY?.trim()
  const senderEmail = process.env.MAIL_USER?.trim()

  // Check required configuration
  if (!apiKey || !senderEmail) {
    throw new Error('Brevo email configuration is missing.')
  }

  // Convert recipients into Brevo's required format
  const recipients = (Array.isArray(to) ? to : [to])
    .flatMap((recipient) => {
      if (typeof recipient === 'string') {
        return recipient.split(',').map((email) => ({
          email: email.trim(),
        }))
      }

      if (recipient && typeof recipient === 'object') {
        const email = recipient.email || recipient.address

        if (email) {
          return [{
            email,
            ...(recipient.name ? { name: recipient.name } : {}),
          }]
        }
      }

      return []
    })
    .filter((recipient) => recipient.email)

  if (recipients.length === 0) {
    throw new Error('A valid email recipient is required.')
  }

  // Prepare Brevo transactional email
  const emailData = {
    sender: {
      name: 'CS ExitPrep',
      email: senderEmail,
    },
    to: recipients,
    subject,
    ...(html ? { htmlContent: html } : {}),
    ...(text ? { textContent: text } : {}),
  }

  if (!html && !text) {
    throw new Error('Email content is required.')
  }

  // Send email through Brevo HTTPS API
  const response = await fetch(
    'https://api.brevo.com/v3/smtp/email',
    {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'api-key': apiKey,
        'content-type': 'application/json',
      },
      body: JSON.stringify(emailData),
    }
  )

  const responseText = await response.text()

  let result

  try {
    result = responseText ? JSON.parse(responseText) : {}
  } catch {
    result = { message: responseText }
  }

  if (!response.ok) {
    console.error('Brevo email API error:', response.status, result)

    throw new Error(
      `Email delivery failed (${response.status}): ${
        result.message || 'Brevo API request failed.'
      }`
    )
  }

  console.log('Email accepted by Brevo:', result.messageId)

  return result
}

export default sendEmail