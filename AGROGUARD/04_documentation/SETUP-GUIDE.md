# AGROGUARD – Setup Guide (Windows)

## Part A – MongoDB Atlas
1. Create a free account at mongodb.com/atlas → create a free **M0** cluster.
2. **Database Access** → Add user (username + password). Save the password.
3. **Network Access** → Add IP address → *Add current IP* (for development).
4. **Connect → Drivers** → copy the connection string. Put `/agroguard` before the `?` (database name).
5. Collections (`animal_entries`, `rain_logs`, `soil_data`, `weather_data`, `alerts`, `device_status`) are created automatically when data arrives.

## Part B – Backend
Install Node.js (LTS, version 18 or newer) first. In PowerShell:
```powershell
cd AGROGUARD\02_backend
npm install
Copy-Item .env.example .env
notepad .env        # fill MONGODB_URI, JWT_SECRET, ADMIN_PASSWORD, DEVICE_API_KEY, FARM_LAT, FARM_LON
npm run dev
```
You should see `MongoDB Atlas connected`. Test: open http://localhost:5000/api/health

### Test the sensor endpoints without hardware
```powershell
$h = @{ "x-api-key" = "YOUR_DEVICE_API_KEY"; "Content-Type" = "application/json" }
Invoke-RestMethod -Method Post -Uri http://localhost:5000/api/sensors/soil -Headers $h -Body '{"rawValue":2000,"moisturePercent":42}'
Invoke-RestMethod -Method Post -Uri http://localhost:5000/api/sensors/animal-entry -Headers $h -Body '{"sensorSource":"ultrasonic","distanceCm":55}'
Invoke-RestMethod -Method Post -Uri http://localhost:5000/api/sensors/rain -Headers $h -Body '{"state":"start"}'
```
Then check the documents in Atlas → Browse Collections. (Data created this way is **simulated**, not hardware data.)

## Part C – Website
1. Open `01_frontend\js\config.js` → set `USE_SAMPLE_DATA: false`.
2. Open `index.html` with VS Code *Live Server* (port 5500 – matches `CORS_ORIGIN`).
3. Login with `ADMIN_EMAIL` and `ADMIN_PASSWORD` from your `.env`.

## Part D – ESP32
1. Arduino IDE → Boards Manager → install **esp32 by Espressif**.
2. Open `03_hardware\agroguard_esp32\agroguard_esp32.ino`.
3. Copy `secrets.h.example` to `secrets.h`; fill Wi-Fi, `API_BASE` (your laptop IP, find with `ipconfig`) and `API_KEY`.
4. Select board **ESP32 Dev Module**, choose COM port, Upload, open Serial Monitor (115200).
5. Laptop and ESP32 must be on the same Wi-Fi; allow port 5000 in Windows Firewall.

## Calibration (important)
- **Soil:** read the raw value in dry air → `SOIL_DRY_RAW`; in a glass of water (only the sensing part) → `SOIL_WET_RAW`.
- **Rain:** note raw value dry and with a few water drops → set `RAIN_WET_BELOW` in between.
- **Ultrasonic:** set `DETECT_CM` for your fence/field distance.

## Deployment (later)
Backend: Render/Railway (add the same env variables, set `CORS_ORIGIN` to your site URL). Frontend: Netlify/Vercel (set `API_BASE` in `config.js`). Then use the https URL in `secrets.h`.
