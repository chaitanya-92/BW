# Google sign-in configuration

Email/password works without Google. Workspace entry requires authentication. Google is disabled until the backend is configured.

1. In Google Cloud Console (https://console.cloud.google.com/auth/clients), choose a project, configure OAuth consent/branding and create a **Web application** OAuth client. Add your account as a test user if the consent screen is in Testing.
2. Add exact Authorized redirect URI: http://localhost:3000/api/auth/google/callback (no trailing slash). Use the same localhost hostname in the browser. For production add the exact HTTPS frontend origin with /api/auth/google/callback.
3. Create `.env.google` in the BW root and add `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_REDIRECT_URI=http://localhost:3000/api/auth/google/callback` on separate lines. Run `chmod 600 .env.google`. The file is gitignored, only loaded in local development, and server environment variables take precedence. Never use a NEXT_PUBLIC prefix.
4. Restart `npm run dev:neon` or your usual local startup command. Check `/api/auth/google/config` for `{"googleEnabled":true}`. Visit /login. Continue with Google should be enabled.
5. Test with an unused Google email, then sign out and sign in again. Existing password accounts are deliberately not linked by email, and staff accounts cannot use Google sign-in. Use their original password login. Account linking and password reset are not implemented.

Backend uses authorization code exchange, PKCE, signed expiring state, nonce, verified ID token audience/issuer/expiry and verified email. Google subject is stored in a dedicated identity table. No Google access/refresh token is persisted. Configure production HTTPS and secure cookies; do not expose OAuth credentials or callback logs.
