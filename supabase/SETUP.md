# Supabase setup and recovery

The browser app uses the Supabase project configured in `config.js`. Apply the database schema once before using login or complaints:

1. Open the Supabase project dashboard, then **SQL Editor**.
2. Run the complete contents of `supabase/schema.sql`.
3. Confirm `public.profiles` and `public.complaints` appear under **Table Editor**. The profile trigger creates each user's citizen profile during signup.
4. Confirm `complaint-images` appears under **Storage → Buckets**. If submission says “Bucket not found”, run `supabase/storage-setup.sql` in SQL Editor and retry. Make sure the project ref in `config.js` matches the Supabase project where you ran the SQL.

The login page now treats profile lookup as a separate step, so a missing table does not turn a successful login into an apparent failed login. The SQL policies can be rerun safely.

To grant admin access, first register the account, then run this in the Supabase SQL Editor with that account's email:

```sql
update public.profiles set role = 'admin' where email = 'admin@example.com';
```

Run the latest `supabase/schema.sql` first so the role-protection trigger permits trusted SQL Editor updates while blocking self-promotion from a signed-in browser session.

## Enable Gemini image analysis

Gemini requests run in a Supabase Edge Function so the Gemini key is never shipped to a browser:

```powershell
npx supabase login
npx supabase functions deploy analyze-civic-image --project-ref xnilcfsqdfqpsynlfkpm
```

Create a key in Google AI Studio and confirm that the Gemini API is enabled for its Google Cloud project. In the Supabase project `xnilcfsqdfqpsynlfkpm`, add the key named `GEMINI_API_KEY` under **Edge Functions → Secrets**, then deploy with the command above. The function calls `gemini-3.8-flash`.

After deployment, load the app over HTTP/HTTPS and sign in before analyzing a photo. Keep only the Supabase publishable key in `config.js`; never add a Gemini secret or Supabase service-role key there. “Failed to send a request to the Edge Function” means the browser could not reach the function URL; verify the deploy completed to the same project ref as `config.js`, then check browser connectivity and Supabase function logs.

To test end to end, sign in to the app, open **Report Issue**, select a photo, and click **Analyze with AI**. A successful response contains category, severity, confidence (0–100), and reason. If it fails, the report remains in manual mode and you can choose category/severity yourself. Check **Edge Functions → analyze-civic-image → Logs** for upstream API errors.

## Location on a phone

Browsers require HTTPS (or localhost) to grant GPS on most devices. If the app is opened at a local network IP over plain HTTP, “Use my current location” may be blocked even after permission is allowed. The map now opens over Butwal by default; search Butwal or another Nepal place, or tap the map to choose a point without GPS.

## Rate limits

“Too many attempts” is Supabase Auth throttling repeated login/signup requests. Wait for its cooldown to expire before retrying. If it persists after the cooldown, inspect **Authentication → Rate Limits** and the Supabase Auth logs. Do not repeatedly resubmit the form while the project is throttling requests.
