// Sends the authentication template through the WhatsApp Cloud API.
//
// Required secrets (set with `supabase secrets set`):
//   WHATSAPP_ACCESS_TOKEN      — permanent token for the Meta system user
//   WHATSAPP_PHONE_NUMBER_ID   — id of the business phone number
//   WHATSAPP_TEMPLATE_NAME     — optional, defaults to "phone_verification"
//   WHATSAPP_TEMPLATE_LANGUAGE — optional, defaults to "en_US"
//   WHATSAPP_API_VERSION       — optional, defaults to "v27.0"
//
// The template must be an approved Authentication template in WhatsApp
// Manager with a copy-code button. Its body receives the 6-digit code and the
// button URL component receives the same code, as Meta requires.

const DEFAULT_API_VERSION = 'v27.0'
const DEFAULT_TEMPLATE_NAME = 'phone_verification'
const DEFAULT_TEMPLATE_LANGUAGE = 'en_US'

function env(name: string): string {
  return (Deno.env.get(name) ?? '').trim()
}

export function isWhatsAppConfigured(): boolean {
  return Boolean(
    env('WHATSAPP_ACCESS_TOKEN') && env('WHATSAPP_PHONE_NUMBER_ID'),
  )
}

export async function sendWhatsAppOtp(
  phone: string,
  code: string,
): Promise<void> {
  const accessToken = env('WHATSAPP_ACCESS_TOKEN')
  const phoneNumberId = env('WHATSAPP_PHONE_NUMBER_ID')
  const templateName = env('WHATSAPP_TEMPLATE_NAME') || DEFAULT_TEMPLATE_NAME
  const language =
    env('WHATSAPP_TEMPLATE_LANGUAGE') || DEFAULT_TEMPLATE_LANGUAGE
  const apiVersion = env('WHATSAPP_API_VERSION') || DEFAULT_API_VERSION

  if (!accessToken || !phoneNumberId) {
    throw new Error('WhatsApp is not configured.')
  }

  // Cloud API expects the number without the leading "+".
  const recipient = phone.replace(/^\+/, '')

  const response = await fetch(
    `https://graph.facebook.com/${apiVersion}/${phoneNumberId}/messages`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: recipient,
        type: 'template',
        template: {
          name: templateName,
          language: { code: language },
          components: [
            {
              type: 'body',
              parameters: [{ type: 'text', text: code }],
            },
            {
              type: 'button',
              sub_type: 'url',
              index: '0',
              parameters: [{ type: 'text', text: code }],
            },
          ],
        },
      }),
    },
  )

  if (!response.ok) {
    const detail = await response.text()
    console.error('WhatsApp send failed', response.status, detail)
    throw new Error('WhatsApp rejected the message.')
  }
}
