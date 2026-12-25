# Hostinger Production Deployment Guide

Saveetha Amaravati University Portal ab single-server production setup ke liye ready hai — `server/index.js` automatically `client/dist` frontend aur `/api/*` backend dono serve karta hai.

## Required Environment Variables (`server/.env` or Hostinger Env Vars)

```env
NODE_ENV=production
PORT=5000
HOST=0.0.0.0
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/saveetha-amaravati-portal?retryWrites=true&w=majority
CLIENT_ORIGIN=https://sauni.in,https://www.sauni.in
TRUST_PROXY_HOPS=1
SESSION_HOURS=8
IDLE_TIMEOUT_MINUTES=30
```

> **Important:** Production mein `CLIENT_ORIGIN` HTTPS (`https://...`) hona zaroori hai — HTTP hone par server safety check startup block karega.

---

## Option A: Hostinger Node.js Web App (Recommended)

1. Project ko GitHub par push karein (confirm karein ki `.env` aur `node_modules/` push **na** hon).
2. Hostinger hPanel → **Websites → Add Website → Node.js Web App** select karein aur apni GitHub repo connect karein.
3. Settings:
   - **Node version:** `22` LTS (required: `>=20.19.0` for Mongoose 9 / MongoDB 7)
   - **Application root:** `/` (repository root)
   - **Startup / Entry file:** `server/index.js`
   - **Install command:** `npm install` (or `npm run install:all` — `postinstall` auto-installs `server` prod deps + `client` build deps including Vite even when `NODE_ENV=production`)
   - **Build command:** `npm run build`
   - **Start command:** `npm start`
   - **Environment variables:** Upar diye saare env vars daalein (`PORT` Hostinger auto-set kare to use unchanged rehne dein; named Unix sockets bhi supported hain).
4. **MongoDB Atlas → Network Access:** Apne Hostinger server ka IP (ya temporary setup ke liye `0.0.0.0/0` strong password ke saath) allowlist karein.
5. Deploy karein aur check karein:
   - `https://sauni.in/api/health` → `{"status":"ok","database":"connected"}`
   - `https://sauni.in/` → Website
   - `https://sauni.in/admin/login` → Admin login
   - `https://sauni.in/login` → Student login

---

## Option B: Hostinger VPS (Ubuntu + PM2 + Nginx + SSL)

```bash
git clone <your-repo-url> /var/www/sau-portal
cd /var/www/sau-portal
npm run install:all
npm run build
cp server/.env.example server/.env
nano server/.env   # Fill MONGODB_URI and CLIENT_ORIGIN
npm install -g pm2
pm2 start server/index.js --name sau-portal
pm2 save
pm2 startup
```

Nginx reverse proxy block (`/etc/nginx/sites-available/sau-portal`):

```nginx
server {
    server_name sauni.in www.sauni.in;
    client_max_body_size 10M;

    location / {
        proxy_pass http://127.0.0.1:5000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Then enable SSL:
```bash
sudo ln -s /etc/nginx/sites-available/sau-portal /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d sauni.in -d www.sauni.in
```

---

## Pre-Live Security Checklist
- [ ] MongoDB Atlas password rotate karein (chat mein share hua tha).
- [ ] `NODE_ENV=production` set ho (taaki `Secure` cookie + HSTS enable rahe).
- [ ] `CLIENT_ORIGIN` mein sirf apna live HTTPS domain ho (old ngrok URL hata dein).
- [ ] `TRUST_PROXY_HOPS=1` set ho behind Nginx/Hostinger proxy.
- [ ] `/api/health` → `200 ok`, DB `connected` (agar `reason` mein `atlas_unreachable_check_ip_allowlist` aaye to Atlas Network Access mein `0.0.0.0/0` allow karein).
- [ ] Agar Hostinger phir bhi `503` dikhaye to hPanel → **Node.js → Logs** check karein aur verify karein ki Startup file **`server/index.js`** aur Node version **`22`** hai.
