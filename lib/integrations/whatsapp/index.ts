import axios from 'axios';

const ZAPI_INSTANCE = process.env.ZAPI_INSTANCE_ID ?? '';
const ZAPI_TOKEN = process.env.ZAPI_TOKEN ?? '';
const ZAPI_BASE = `https://api.z-api.io/instances/${ZAPI_INSTANCE}/token/${ZAPI_TOKEN}`;

export async function sendWhatsApp(phone: string, message: string): Promise<boolean> {
  if (!ZAPI_INSTANCE || !ZAPI_TOKEN) {
    console.warn('[WhatsApp] Credenciais Zapi não configuradas.');
    return false;
  }

  // Normaliza número: remove não-dígitos, garante código do país
  const normalized = phone.replace(/\D/g, '');
  const withCountry = normalized.startsWith('55') ? normalized : `55${normalized}`;

  try {
    const { data } = await axios.post(
      `${ZAPI_BASE}/send-text`,
      { phone: withCountry, message },
      { headers: { 'Content-Type': 'application/json', 'Client-Token': process.env.ZAPI_CLIENT_TOKEN ?? '' } }
    );
    console.log('[WhatsApp] Enviado:', data);
    return true;
  } catch (err) {
    console.error('[WhatsApp] Erro ao enviar:', err);
    return false;
  }
}

export async function sendWhatsAppImage(phone: string, imageUrl: string, caption: string): Promise<boolean> {
  const normalized = phone.replace(/\D/g, '');
  const withCountry = normalized.startsWith('55') ? normalized : `55${normalized}`;

  try {
    await axios.post(
      `${ZAPI_BASE}/send-image`,
      { phone: withCountry, image: imageUrl, caption },
      { headers: { 'Content-Type': 'application/json', 'Client-Token': process.env.ZAPI_CLIENT_TOKEN ?? '' } }
    );
    return true;
  } catch {
    return false;
  }
}
