# Video Crown — Supabase setup

## Included
- `schema.sql`: initial tables, Row Level Security (RLS), private asset bucket, and profile-on-signup trigger.
- `client.js`: browser Supabase client initialized with the project's URL and publishable key.

## Apply the database schema
1. Open the Supabase dashboard for the Video Crown project.
2. Open **SQL Editor**.
3. Choose **New query**.
4. Open `schema.sql` from this repository and copy its complete contents.
5. Paste into the SQL Editor and press **Run**.
6. Confirm the query completes without errors.

## Security
- Only the publishable key belongs in browser code.
- Never commit a secret key or service-role key.
- Keep Row Level Security enabled.
- Credit ledger writes and AI provider calls must be implemented in trusted server-side functions, not in the browser.
