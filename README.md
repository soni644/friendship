# TO MY MUENII ♡

Files: `index.html` (her website), `admin.html` (your private upload page), `config.js` (your settings).

## A. Connect Supabase (needed for uploads and saved notes)
1. Create a free project at https://supabase.com
2. **SQL Editor**: paste everything in `supabase-setup.sql`, press **Run**.
3. **Authentication > Users > Add user**: your email and a strong, new password (tick auto-confirm).
4. **SQL Editor**: run this with your email, which makes only you the admin:
   `insert into public.admins select id from auth.users where email = 'you@example.com';`
5. **Authentication > Sign In / Providers**: turn off new user sign-ups.
6. Copy the **Project URL** and **publishable key** into `config.js`.
   Never use the secret or service_role key. Never write your password in any file.

## B. Publish on GitHub Pages
1. Create a repository, e.g. `to-my-muenii`.
2. **Add file > Upload files**: drag in everything from this folder, including `images`.
3. **Settings > Pages > Deploy from a branch > main / (root) > Save**.
4. Send her: `https://YOUR-USERNAME.github.io/to-my-muenii/`
   Your upload page: the same link followed by `admin.html`. She doesn't need to log in to view.

## C. Add your memories
Open `admin.html`, sign in, upload photos and videos (MP4 best, up to 50 MB each), edit captions, add timeline memories, then refresh her site.
Once you upload at least one photo (or memory), it replaces the placeholders.

Without Supabase: replace `images/memory1.jpg`–`memory6.jpg`, edit `local-content.js`,
and set `MY_WHATSAPP` in `config.js` so her notes reach you.

## Good to know
- The upload page's address can be opened by anyone, but only your admin account can change anything.
- The website is public to anyone with the link: photos, memories and notes. Anyone can post a note;
  you can delete notes in the upload page.
- Free Supabase projects may pause after about a week without use. Restore it in the dashboard
  before you send the link, and check back if pictures stop loading.
- Music is off until tapped. For your own song, add it and set `MUSIC_FILE` in `config.js`.
