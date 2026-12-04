export interface GoogleDriveUser {
  email: string;
}
interface GoogleTokenResponse {
  access_token?: string;
  error?: string;
  error_description?: string;
}
interface GoogleTokenClient {
  requestAccessToken(options?: { prompt?: string }): void;
}
declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient(config: {
            client_id: string;
            scope: string;
            callback: (response: GoogleTokenResponse) => void;
            error_callback?: (error: { type?: string; message?: string }) => void;
          }): GoogleTokenClient;
          revoke(token: string, callback?: () => void): void;
        };
      };
    };
  }
}
const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined) || '999374534784-dhvvr87noieosgeeg4nr8mbrj96teap1.apps.googleusercontent.com';
export const DRIVE_SCOPES = [
  'openid', 'email', 'profile',
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/drive.file',
];
let cachedAccessToken: string | null = null;

export async function googleSignIn(): Promise<{ user: GoogleDriveUser; accessToken: string }> {
  if (!GOOGLE_CLIENT_ID) throw new Error('Google Drive is not configured. Add VITE_GOOGLE_CLIENT_ID to your deployment environment.');
  const initTokenClient = window.google?.accounts?.oauth2?.initTokenClient;
  if (!initTokenClient) throw new Error('Google sign-in is still loading. Refresh the page and try again.');

  return new Promise((resolve, reject) => {
    const client = initTokenClient({
      client_id: GOOGLE_CLIENT_ID,
      scope: DRIVE_SCOPES.join(' '),
      callback: async (response) => {
        if (response.error || !response.access_token) {
          reject(new Error(response.error_description || response.error || 'Google sign-in did not return an access token.'));
          return;
        }
        cachedAccessToken = response.access_token;
        try {
          const profileResponse = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
            headers: { Authorization: 'Bearer ' + response.access_token },
          });
          if (!profileResponse.ok) throw new Error('Google connected, but the account email could not be read.');
          const profile = await profileResponse.json() as { email?: string };
          resolve({ user: { email: profile.email || 'Google account' }, accessToken: response.access_token });
        } catch (error) {
          cachedAccessToken = null;
          reject(error instanceof Error ? error : new Error('Could not read the Google account profile.'));
        }
      },
      error_callback: (error) => reject(new Error(error.message || 'Google sign-in popup could not be opened. Allow popups for this website and try again.')),
    });
    // Keep this call in the click event's synchronous call stack to avoid popup blocking.
    client.requestAccessToken({ prompt: '' });
  });
}
export function getAccessToken(): string | null {
  return cachedAccessToken;
}
export async function logoutGoogle(): Promise<void> {
  const token = cachedAccessToken;
  cachedAccessToken = null;
  if (token) window.google?.accounts?.oauth2?.revoke(token);
}
