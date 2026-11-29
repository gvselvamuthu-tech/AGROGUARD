# AGROGUARD – Test Cases
Actual Output and Status stay **Pending** until you test the real prototype. Do not fill with guessed results.

| Test ID | Test Scenario | Input | Expected Output | Actual Output | Status |
|---|---|---|---|---|---|
| T01 | Animal/object intrusion (ultrasonic) | Object closer than DETECT_CM | Event saved as "Possible Intrusion", buzzer + lamp ON | _pending_ | Pending |
| T02 | IR detection | Interrupt IR sensor | Event with source `ir` | _pending_ | Pending |
| T03 | Vibration detection | Tap piezo sensor | Event with source `vibration` | _pending_ | Pending |
| T04 | Entry timestamp | Any event | UTC time stored, shown in local timezone | _pending_ | Pending |
| T05 | Buzzer activation | Intrusion | Buzzer ON for ALARM_MS then OFF | _pending_ | Pending |
| T06 | Warning lamp via relay | Intrusion | Relay switches 12V lamp ON then OFF | _pending_ | Pending |
| T07 | Rain detection | Water drops on rain sensor | "Rain Detected", start time stored | _pending_ | Pending |
| T08 | Rain duration | Remove water | Stop time stored, duration calculated | _pending_ | Pending |
| T09 | Soil moisture | Dry soil, then wet soil | Percentage changes; Dry/Moderate/Moist label | _pending_ | Pending |
| T10 | Low soil alert | Moisture below threshold | Alert created (max once per 6 h) | _pending_ | Pending |
| T11 | Weather API | Open Weather page | Temperature, humidity, wind, forecast shown | _pending_ | Pending |
| T12 | ESP32 Wi-Fi | Power ON | Serial shows POST 200/201 | _pending_ | Pending |
| T13 | Backend security | POST without/with wrong API key | 401 Unauthorized | _pending_ | Pending |
| T14 | MongoDB Atlas storage | Any sensor data | Document visible in Atlas collection | _pending_ | Pending |
| T15 | Dashboard display | Backend running | Real data shown, "Demo data" badge hidden | _pending_ | Pending |
| T16 | Device offline | Unplug ESP32 for > 2 min | Offline banner + alert | _pending_ | Pending |
