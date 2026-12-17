// Opens Google's or Apple's own sign-in popup and hands what it returns to our server, which checks it.
// Both scripts load only when that sign-in is switched on, from the providers' own addresses.

const scripts = {};
function loadScript(src) {
  scripts[src] ??= new Promise((resolve, reject) => {
    const el = document.createElement('script');
    el.src = src;
    el.async = true;
    el.onload = resolve;
    el.onerror = () => {
      delete scripts[src];
      reject(new Error('Could not load the sign-in window. Check your connection and try again.'));
    };
    document.head.appendChild(el);
  });
  return scripts[src];
}

export const loadGoogle = () => loadScript('https://accounts.google.com/gsi/client');
export const loadApple = () =>
  loadScript('https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js');

/** Opens Google's popup. Resolves with an access token, or rejects when it's closed or refused. */
export function googleAccessToken(clientId) {
  return new Promise((resolve, reject) => {
    const g = window.google?.accounts?.oauth2;
    if (!g) return reject(new Error('Google sign-in is still loading. Please try again in a moment.'));
    const client = g.initTokenClient({
      client_id: clientId,
      scope: 'openid email profile',
      callback: (r) => (r?.access_token ? resolve(r.access_token) : reject(new Error('Google sign-in was cancelled.'))),
      error_callback: (e) =>
        reject(new Error(e?.type === 'popup_closed' ? 'Google sign-in was cancelled.' : 'Google sign-in could not open. Allow pop-ups and try again.')),
    });
    client.requestAccessToken({ prompt: 'select_account' });
  });
}

/** Opens Apple's popup. Resolves with { idToken, name } (Apple only sends the name the first time). */
export async function appleSignIn({ clientId, redirectUri }) {
  const A = window.AppleID?.auth;
  if (!A) throw new Error('Apple sign-in is still loading. Please try again in a moment.');
  A.init({ clientId, scope: 'name email', redirectURI: redirectUri, usePopup: true });
  try {
    const r = await A.signIn();
    const n = r?.user?.name;
    return { idToken: r?.authorization?.id_token, name: n ? [n.firstName, n.lastName].filter(Boolean).join(' ') : undefined };
  } catch (e) {
    throw new Error(e?.error === 'popup_closed_by_user' || e?.error === 'user_cancelled_authorize' ? 'Apple sign-in was cancelled.' : 'Apple sign-in could not finish. Please try again.');
  }
}
