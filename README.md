# Wiz Auto Shop website

Website for Wiz Auto Shop, 62 Bester Street, Sonheuwel Central, Mbombela.

- **Website:** `/` (`index.html`)
- **Staff admin page:** `/admin` (`admin/index.html`). This is where online bookings show up.

```
index.html           the public website
admin/index.html     staff bookings page (yoursite/admin)
config.js            one setting: the booking system URL
assets/img/          photos
backend/Code.gs      the booking system (runs in Google Apps Script)
robots.txt           keeps /admin out of Google
```

## How bookings work

The booking form has two buttons:

- **Book on WhatsApp** opens WhatsApp with the customer's details filled in. This works straight away.
- **Book online** sends the booking to a Google Sheet on the shop's Gmail. Staff see it at `/admin`, and the shop gets an email for each booking.

Why a Google Sheet instead of storing bookings in this repo? GitHub hosts the website, but anything in a public site's code can be read by anyone, so the site can't safely hold a key that writes to GitHub. The Google Sheet takes bookings from anyone, but only staff with the admin key can read them. It's also free and easy to check from a phone.

Until step 2 is done, "Book online" runs in **demo mode**: bookings are only saved in the browser that made them.

---

## 1. Put the site online (GitHub Pages, free)

1. In this repo on GitHub, go to **Settings > Pages**.
2. Under "Build and deployment", set Source to **Deploy from a branch**, Branch to **main**, folder **/ (root)**, then click **Save**.
3. After a minute the site is live at `https://<your-username>.github.io/<repo-name>/`, and the admin page is at `.../admin`.

**Custom domain (e.g. wizautoshop.co.za):** in **Settings > Pages > Custom domain**, enter the domain. Then, at your domain provider, add the DNS records GitHub shows you. Tick **Enforce HTTPS** once it's available. The admin page is then at `wizautoshop.co.za/admin`.

## 2. Connect the booking system (about 10 minutes)

Do this on a computer, signed in to **wizautoshop@gmail.com**.

1. **Create the sheet.** Go to sheets.google.com, create a blank spreadsheet and name it **Wiz Bookings**. Open **Extensions > Apps Script**, replace the sample code with everything in `backend/Code.gs`, and click **Save**.
2. **Set the staff password.** Click **Project Settings** (the gear), then under **Script properties** click **Add script property**. Name it `ADMIN_KEY` and enter a long password only staff will know. Click **Save script properties**.
3. **Test it.** In **Editor**, pick `setupTest` from the function dropdown and click **Run**. When Google asks for permission, choose the Wiz account, then **Advanced > Go to project (unsafe) > Allow**. It says "unsafe" only because Google hasn't reviewed your own script. You should get a "booking system connected" email.
4. **Publish it.** Click **Deploy > New deployment**, then the gear, then **Web app**. Set Execute as: **Me** and Who has access: **Anyone**. Click **Deploy** and copy the **Web app URL** (it ends in `/exec`).
5. **Paste the URL into `config.js`.** On GitHub, open `config.js`, click the pencil icon, and paste the URL between the quotes:
   ```js
   bookingApiUrl: 'https://script.google.com/macros/s/XXXX/exec'
   ```
   Then click **Commit changes**. The site updates within a minute.

Make one test booking on the live site, then check that it shows up at `/admin`.

## Using the admin page

- Go to `yoursite/admin` (or use the small **Staff login** link in the footer) and enter the admin key.
- New bookings appear under **New**. Tap **WhatsApp** (it opens with a reply already written) or **Call**, then set the status to **Confirmed**, **Done** or **Cancelled**.
- The list refreshes every minute while the page is open. On the shop phone, open it in Chrome and choose **Add to Home screen** so it works like an app.
- Every booking is also a row in the Google Sheet, so you can export or edit bookings there.

## Changing things later

- **Photos:** replace the files in `assets/img/` and keep the same names.
- **Staff password:** change `ADMIN_KEY` in Apps Script > Project Settings. Everyone gets logged out.
- **Booking emails:** to turn them off, set `NOTIFY_EMAIL = ''` in `Code.gs`.
- **After editing `Code.gs`:** go to **Deploy > Manage deployments > Edit**, then set Version to **New version**. This keeps the same URL.
