import crypto from 'node:crypto';

function base64UrlEncode(input) {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(input);
  return buf.toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

async function getGoogleAccessToken(serviceAccount) {
  const now = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claimSet = base64UrlEncode(
    JSON.stringify({
      iss: serviceAccount.client_email,
      scope: 'https://www.googleapis.com/auth/firebase.messaging',
      aud: 'https://oauth2.googleapis.com/token',
      iat: now,
      exp: now + 3600,
    })
  );

  const unsignedJwt = `${header}.${claimSet}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(unsignedJwt);
  signer.end();
  const signature = base64UrlEncode(signer.sign(serviceAccount.private_key));
  const assertion = `${unsignedJwt}.${signature}`;

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });

  const tokenData = await tokenRes.json();
  if (!tokenRes.ok || !tokenData.access_token) {
    throw new Error(`OAuth token alınamadı: ${JSON.stringify(tokenData)}`);
  }
  return tokenData.access_token;
}

const ALLOWED_ORIGINS = new Set([
  'https://malatyatrcc.vercel.app',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
]);

export default async function handler(req, res) {
  const origin = req.headers?.origin || '';
  if (origin && !ALLOWED_ORIGINS.has(origin)) {
    return res.status(403).json({ error: 'Forbidden origin' });
  }
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const rawSa = process.env.FIREBASE_SERVICE_ACCOUNT;
    if (!rawSa) {
      return res.status(500).json({ error: 'FIREBASE_SERVICE_ACCOUNT tanımlı değil.' });
    }

    const serviceAccount = JSON.parse(rawSa);
    const bodyObj = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const { tokens = [], title, body, url = '/', tag, type = 'normal' } = bodyObj;

    const safeTitle = typeof title === 'string' ? title.trim().slice(0, 200) : '';
    const safeBody = typeof body === 'string' ? body.trim().slice(0, 600) : '';
    const uniqueTokens = Array.from(new Set((Array.isArray(tokens) ? tokens : []).filter((t) => typeof t === 'string' && t.length > 10))).slice(0, 200);
    if (uniqueTokens.length === 0 || !safeTitle) {
      return res.status(200).json({ sent: 0, skipped: true });
    }

    const accessToken = await getGoogleAccessToken(serviceAccount);
    const fcmEndpoint = `https://fcm.googleapis.com/v1/projects/${serviceAccount.project_id}/messages:send`;
    const notifTag = tag || `trcc-push-${Date.now()}`;

    let sent = 0;
    const invalidTokens = [];

    await Promise.all(
      uniqueTokens.map(async (token) => {
        try {
          const fcmRes = await fetch(fcmEndpoint, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${accessToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              message: {
                token,
                webpush: {
                  headers: {
                    Urgency: 'high',
                    TTL: '86400',
                  },
                  fcm_options: {
                    link: url || '/',
                  },
                },
                data: {
                  title: safeTitle,
                  body: safeBody,
                  url: typeof url === 'string' && url.startsWith('/') ? url : '/',
                  tag: notifTag,
                  type: String(type || 'normal'),
                },
              },
            }),
          });

          if (fcmRes.ok) {
            sent += 1;
          } else {
            const errJson = await fcmRes.json().catch(() => ({}));
            const errCode = errJson?.error?.details?.[0]?.errorCode || errJson?.error?.status || '';
            if (errCode === 'UNREGISTERED' || errCode === 'INVALID_ARGUMENT' || fcmRes.status === 404) {
              invalidTokens.push(token);
            }
          }
        } catch {
          // Tekil token hatasını yut, diğer cihazlara devam et
        }
      })
    );

    return res.status(200).json({ sent, total: uniqueTokens.length, invalidTokens });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Sunucu push hatası' });
  }
}
