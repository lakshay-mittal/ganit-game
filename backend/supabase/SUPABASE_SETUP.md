# Supabase Setup for Ganit Premier League

1. **Create a Supabase Project** at [supabase.com](https://supabase.com) (free tier works).
2. **Run the Database Schema**:
   - Open **SQL Editor** in your Supabase Dashboard.
   - Paste and run the contents of `supabase/schema.sql`.
3. **Configure Auth Providers**:
   - Go to **Authentication -> Providers**.
   - **Email**: Enabled by default (supports Email + Password and Magic Links).
   - **Google**: Enable Google, add your Google Cloud OAuth Client ID & Secret, and set the Authorized Redirect URI to `https://<your-project-ref>.supabase.co/auth/v1/callback`.
   - Under **Authentication -> URL Configuration**, add your local/production URLs (e.g. `http://localhost:8080` and your GitHub Pages URL) to **Redirect URLs**.
4. **Add Your Keys**:
   - Copy `backend/config/config.example.js` to `backend/config/config.js` (`backend/config/config.js` is git-ignored).
   - Copy your **Project URL** and **anon public key** from **Project Settings -> API** (or **Data API** / **API Keys**) and paste them into `backend/config/config.js`.
