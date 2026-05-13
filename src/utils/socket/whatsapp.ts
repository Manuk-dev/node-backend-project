import axios from 'axios';
import { WHATSAPP_CONFIG } from '../../config/environments';

type WhatsAppMessageOptions =
  | { type: 'text', to: string, text: string }
  | { type: 'template', to: string, template: { name: string, language: { code: string }, components?: any[] } };

export async function sendWhatsApp(options: WhatsAppMessageOptions) {
  if (!WHATSAPP_CONFIG.WHATSAPP_TOKEN || !WHATSAPP_CONFIG.WHATSAPP_PHONE_NUMBER_ID) {
    throw new Error('WhatsApp API credentials are not set');
  }

  const url = `https://graph.facebook.com/v23.0/${WHATSAPP_CONFIG.WHATSAPP_PHONE_NUMBER_ID}/messages`;

  let payload: any;
  if (options.type === 'text') {
    payload = {
      messaging_product: 'whatsapp',
      to: options.to,
      type: 'text',
      text: { body: options.text },
    };
  } else if (options.type === 'template') {
    payload = {
      messaging_product: 'whatsapp',
      to: options.to,
      type: 'template',
      template: options.template,
    };
  }

  const headers = {
    'Authorization': `Bearer ${WHATSAPP_CONFIG.WHATSAPP_TOKEN}`,
    'Content-Type': 'application/json',
  };

  try {
    const response = await axios.post(url, payload, { headers });
    console.log(response);
    return response.data;
  } catch (error) {
    console.error('WhatsApp API Error:', error.response.data);
    throw error;
  }
} 