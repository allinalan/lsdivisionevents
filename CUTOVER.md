# Moving lsdivisionevents.com to the new site

Like moving house: the new house is furnished before the post is redirected, and the old lease ends last.
**Nothing at Squarespace is cancelled until step 7.**

1. **Find out who holds the domain.** In Dante's Squarespace: Domains > lsdivisionevents.com. "Squarespace Domain" means
   it is registered there; "third-party" means it is registered elsewhere and the DNS is edited there instead.
   Its nameservers were `ns-cloud-a1` to `a4.googledomains.com` on 2026-12-22: the old Google Domains, now run by
   Squarespace Domains, so expect to edit the DNS in Squarespace.
2. **Write down every DNS record as it is now** (a screenshot will do). MX and TXT records are e-mail: leave them alone.
3. **Dante says yes to the new site** at its preview address.
4. **GitHub first:** compare the old site with `src/` once more (anything he changed on Squarespace since 2026-12-21, the meetings above all, has to be carried over). Then set `live` to true in `src/site.json`, run the tests, push. Then repo Settings > Pages > Custom domain > `lsdivisionevents.com` > Save. Verify the domain on the
   account too (Settings > Pages > Verified domains; adds one TXT record). Doing this before the DNS stops anyone else
   claiming the address.
   **Check `dates.json` before the DNS:** `docs/dates.json` must be in the pushed site and list the coming meetings. Jarvis
   (allinalan/dante-jarvis, `lib/dates.js`) reads the important dates from https://lsdivisionevents.com/dates.json after the move.
5. **Then the DNS.** Remove only the Squarespace website records (the "Squarespace Defaults" set), and add:

   | Type | Host | Value |
   |---|---|---|
   | A | @ | 185.199.108.153 |
   | A | @ | 185.199.109.153 |
   | A | @ | 185.199.110.153 |
   | A | @ | 185.199.111.153 |
   | CNAME | www | `allinalan.github.io` |
   | CNAME | shifts | `53b7a8385e06f87f.vercel-dns-016.com.` (the Shift Board, not this site; if it is refused, `cname.vercel-dns.com.`) |

6. **Check, up to 24 hours later:** the site opens at https://lsdivisionevents.com and https://www.lsdivisionevents.com,
   the footer says "D Reynolds Management INC", every old address still opens, and any e-mail at the domain still works.
   Turn on Enforce HTTPS. Then tell the "Get Dante's Twilio number texting" thread, which rechecks his campaign.
7. **Only now** cancel the Squarespace **website** plan, never the **domain**. Domain auto-renew stays on.

Way back: put the records from step 2 back. It works for as long as the website plan has not been cancelled.

GitHub's values: docs.github.com, "Managing a custom domain for your GitHub Pages site" (read 2026-12-21).
