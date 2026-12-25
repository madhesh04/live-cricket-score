# Publishing NeoScorer on Google Play

Google changes these rules. Check each step against the Play Console as you go.

## Before the first upload
1. Run every file in `supabase/migrations` that your database does not have yet,
   including `20261225000000_delete_own_account.sql`.
2. In Supabase, Authentication, URL Configuration, allow `https://neoscorer.vercel.app/auth`.
3. Confirm you have the right to use `src/assets/break-theme.mp3` and
   `src/assets/crowd-cheering.mp3`. Renaming a file does not change who owns the sound.
4. Create a Google Play developer account.

## Make the signing key (once, on your own computer)
```bash
keytool -genkeypair -v -keystore neoscorer.jks -alias neoscorer -keyalg RSA -keysize 2048 -validity 10000
```
Keep the file and passwords somewhere safe and never commit them. Then add these
GitHub repository secrets (Settings, Secrets and variables, Actions):

| Secret | Value |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | output of `base64 -w0 neoscorer.jks` |
| `ANDROID_KEYSTORE_PASSWORD` | the keystore password |
| `ANDROID_KEY_ALIAS` | `neoscorer` |
| `ANDROID_KEY_PASSWORD` | the key password |

## Get the app file
In GitHub, Actions, "Android app", Run workflow. Download `neoscorer-android`.
The `.aab` goes to Play. The debug `.apk` can be installed on your phone to try it.

## Play Console
- Store listing: text in `listing.md`; `icon-512.png`, `feature-graphic-1024x500.png`
  and the screenshots in this folder.
- Privacy policy: `https://neoscorer.vercel.app/privacy`
- Account deletion URL: `https://neoscorer.vercel.app/account`
- Data safety: see `data-safety.md`.
- Ads: none. App access: give reviewers a test account that can sign in.
- A new personal developer account must run a closed test before public release
  (at the time of writing, 12 testers for 14 days).
