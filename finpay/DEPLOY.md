# Deploying FinPay (free, ~10 minutes)

FinPay ships as ONE service: the Express API also serves the built React site, backed by Postgres + Redis.
`render.yaml` provisions all of it in one click.

## Steps
1. Create a GitHub repo and push the `finpay/` folder contents to its root.
   ```bash
   cd finpay
   git init && git add . && git commit -m "FinPay"
   git branch -M main
   git remote add origin https://github.com/<you>/finpay.git
   git push -u origin main
   ```
2. Go to https://dashboard.render.com → **New → Blueprint** → select your repo → **Apply**.
3. Render creates Postgres, Redis and the web service. When the build finishes you get a URL like `https://finpay-xxxx.onrender.com`.
4. In the web service **Environment** tab set:
   - `APP_URL` = your Render URL (used in email links)
   - `ADMIN_EMAIL` = the email you will register with (that account becomes ADMIN after a redeploy)
   - optional: `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` (test keys) for real checkout; empty = built-in sandbox gateway
5. Open the URL, register, add money, send a transfer. API docs live at `/api/docs`.

## Run locally
```bash
docker compose up --build      # http://localhost:3000
```

## Notes
- Free Render web services sleep after inactivity; the first request can take ~30-60 s.
- Free Render Postgres expires after a limited period; upgrade or export data if you need it long-term.
- Keep `OTP_DEMO_MODE=true` unless SMTP is configured (it shows the OTP on screen).
