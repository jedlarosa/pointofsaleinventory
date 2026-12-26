# CyberWrath POS — Mobile & Desktop Companion (`mobile-app`)

Cross-platform demo companion app by **[cyberwrath.tech](https://cyberwrath.tech)** built from `electron-capacitor-nextjs-baseplate-` (**Next.js 16 static export + React 19 + Tailwind CSS v4 + Electron + Capacitor**), connected directly to the Laravel `/api/v1/*` backend in the parent directory.

## Connecting to the Laravel API

1. Start the Laravel backend from the repository root:

```bash
php artisan serve
```

2. Configure the API URL (optional — defaults to `http://127.0.0.1:8000` on Web/Electron and `http://10.0.2.2:8000` on Android Emulator, and can also be changed live in the app's Login screen or Settings tab):

```bash
cp .env.example .env.local
# NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
```

3. Run the companion app:

```bash
npm install
npm run dev            # Web (http://localhost:3000)
npm run electron:dev   # Electron Desktop + Next.js hot reload
npm run build          # Static export to out/ for Electron & Capacitor
npm run mobile:sync    # Sync out/ to Capacitor Android/iOS projects
```

## Demo Credentials

- **Admin**: `admin` (`admin@cyberwrath.tech`) / `admin123`
- **Manager**: `manager` (`manager@cyberwrath.tech`) / `manager123`
- **Cashier**: `cashier` (`cashier@cyberwrath.tech`) / `cashier123`
- **Inventory Staff**: `inventory` (`inventory@cyberwrath.tech`) / `inventory123`
