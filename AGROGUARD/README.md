# AGROGUARD – Smart Agricultural Protection & Environmental Monitoring

ESP32 sensors → Wi-Fi → Node.js/Express API → MongoDB Atlas → web dashboard.

## Folder order (follow the numbers)
```
AGROGUARD/
├── 01_frontend/      Website (open index.html with Live Server)
├── 02_backend/       Node.js + Express + MongoDB Atlas API
├── 03_hardware/      ESP32 code + wiring guide
├── 04_documentation/ Setup guide + test cases
├── .gitignore
└── README.md
```

## Quick start (3 steps)
1. **Website demo (no hardware needed):** open `01_frontend` in VS Code → right-click `index.html` → *Open with Live Server*. It shows clearly marked **demo data**.
2. **Backend + Atlas:** follow `04_documentation/SETUP-GUIDE.md` (Part A and B).
3. **Hardware:** wire using `03_hardware/wiring-guide.md`, then flash `03_hardware/agroguard_esp32/`.

When the backend runs, set `USE_SAMPLE_DATA: false` in `01_frontend/js/config.js`.

## Important notes
- Detections are shown as **"Possible Intrusion"**. Ultrasonic/IR/piezo sensors cannot identify animals (camera + AI = future version).
- Weather is **forecast data from an API**; the rain sensor is the **actual** reading.
- Soil thresholds (30 / 60 %) are demo values. Calibrate for your soil.
- No test results are included. `04_documentation/TEST-CASES.md` is **pending** until you test your real prototype.
- Never upload `.env` or `secrets.h` to GitHub.
