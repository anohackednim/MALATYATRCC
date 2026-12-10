import crypto from 'node:crypto';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json',
};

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

export const handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: CORS_HEADERS, body: '' };
  }
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers: CORS_HEADERS,
      body: JSON.stringify({ error: 'Method Not Allowed' }),
    };
  }

  try {
    const rawSa = process.env.FIREBASE_SERVICE_ACCOUNT;
    if (!rawSa) {
      return {
        statusCode: 500,
        headers: CORS_HEADERS,
        body: JSON.stringify({ error: 'FIREBASE_SERVICE_ACCOUNT tanımlı değil.' }),
      };
    }

    const serviceAccount = JSON.parse(rawSa);
    const { tokens = [], title, body, url = '/', tag } = JSON.parse(event.body || '{}');

    const uniqueTokens = Array.from(new Set((tokens || []).filter(Boolean)));
    if (uniqueTokens.length === 0 || !title) {
      return {
        statusCode: 200,
        headers: CORS_HEADERS,
        body: JSON.stringify({ sent: 0, skipped: true }),
      };
    }

    const accessToken = await getGoogleAccessToken(serviceAccount);
    const fcmEndpoint = `https://fcm.googleapis.com/v1/projects/${serviceAccount.project_id}/messages:send`;
    const notifTag = tag || `trcc-push-${Date.now()}`;

    let sent = 0;
    const invalidTokens = [];

    await Promise.all(
      uniqueTokens.map(async (token) => {
        try {
          const res = await fetch(fcmEndpoint, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${accessToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              message: {
                token,
                notification: {
                  title,
                  body: body || '',
                },
                webpush: {
                  headers: { Urgency: 'high' },
                  notification: {
                    title,
                    body: body || '',
                    icon: '/logo-malatya.png',
                    badge: '/logo-malatya.png',
                    tag: notifTag,
                    renotify: true,
                  },
                  fcm_options: {
                    link: url || '/',
                  },
                },
                data: {
                  title,
                  body: body || '',
                  url: url || '/',
                  tag: notifTag,
                },
              },
            }),
          });

          if (res.ok) {
            sent += 1;
          } else {
            const errJson = await res.json().catch(() => ({}));
            const errCode = errJson?.error?.details?.[0]?.errorCode || errJson?.error?.status || '';
            if (errCode === 'UNREGISTERED' || errCode === 'INVALID_ARGUMENT' || res.status === 404) {
              invalidTokens.push(token);
            }
          }
        } catch {
          // Tekil token hatasını yut, diğer cihazlara gönderime devam et
        }
      })
    );

    return {
      statusCode: 200,
      headers: CORS_HEADERS,
      body: JSON.stringify({ sent, total: uniqueTokens.length, invalidTokens }),
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers: CORS_HEADERS,
      body: JSON.stringify({ error: err.message || 'Sunucu push hatası' }),
    };
  }
};
