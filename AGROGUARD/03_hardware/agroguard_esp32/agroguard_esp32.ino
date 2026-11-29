/*
  AGROGUARD - ESP32 firmware
  Reads: ultrasonic, IR, piezo vibration, rain, soil moisture
  Controls: buzzer + relay (warning lamp) locally, even if Wi-Fi is down
  Sends JSON to the Node.js backend (x-api-key header).
  Setup: copy secrets.h.example -> secrets.h and fill your values.
  Board: "ESP32 Dev Module" in Arduino IDE.  Pin wiring: see 03_hardware/wiring-guide.md
*/
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include "secrets.h"

// ---------- Pins (ESP32 GPIO numbers) ----------
const int PIN_TRIG = 5;      // ultrasonic TRIG (output)
const int PIN_ECHO = 18;     // ultrasonic ECHO (input) - MUST come through a voltage divider (5V -> 3.3V)
const int PIN_IR = 19;       // IR sensor OUT (digital)
const int PIN_PIEZO = 21;    // piezo module DO (digital)
const int PIN_RAIN = 34;     // rain sensor AO  (ADC1, input only)
const int PIN_SOIL = 35;     // soil sensor AO  (ADC1, input only)
const int PIN_BUZZER = 25;   // buzzer (via transistor recommended)
const int PIN_RELAY = 26;    // relay module IN

// ---------- Settings (calibrate for your hardware!) ----------
const int   DETECT_CM = 100;                 // intrusion if an object is closer than this
const bool  IR_ACTIVE_LOW = true;            // most IR modules output LOW when they see something
const bool  PIEZO_ACTIVE_HIGH = true;        // most piezo modules output HIGH on vibration
const bool  RELAY_ACTIVE_LOW = true;         // most relay modules switch ON with LOW
const unsigned long ALARM_MS = 5000;         // how long buzzer + lamp stay ON
const unsigned long EVENT_COOLDOWN_MS = 15000; // minimum gap between two intrusion events
const unsigned long HEARTBEAT_MS = 10000;    // live values to dashboard
const unsigned long SOIL_MS = 30000;         // soil reading interval
const int   RAIN_WET_BELOW = 2500;           // raw value below this = wet (AO drops when wet) - CALIBRATE
const int   RAIN_CONFIRM = 20;               // consecutive readings needed to change rain state
const int   SOIL_DRY_RAW = 3200;             // raw value in dry air  - CALIBRATE (see documentation)
const int   SOIL_WET_RAW = 1300;             // raw value in water    - CALIBRATE

bool alarmOn = false, raining = false, rainCandidate = false;
int rainCount = 0;
unsigned long alarmUntil = 0, lastEvent = 0, lastBeat = 0, lastSoil = 0, lastWifi = 0;
float lastDist = -1; bool lastIr = false, lastVib = false; int lastSoilPct = -1;

void setAlarm(bool on) {
  alarmOn = on;
  digitalWrite(PIN_BUZZER, on ? HIGH : LOW);
  digitalWrite(PIN_RELAY, (on != RELAY_ACTIVE_LOW) ? HIGH : LOW);   // handles active-low relay boards
}

float readDistanceCm() {
  digitalWrite(PIN_TRIG, LOW); delayMicroseconds(2);
  digitalWrite(PIN_TRIG, HIGH); delayMicroseconds(10);
  digitalWrite(PIN_TRIG, LOW);
  long us = pulseIn(PIN_ECHO, HIGH, 25000);          // timeout 25 ms (~4 m)
  return us == 0 ? -1 : us * 0.0343 / 2;
}

int readAvg(int pin) { long s = 0; for (int i = 0; i < 10; i++) { s += analogRead(pin); delayMicroseconds(200); } return s / 10; }
int soilPercent() { return constrain(map(readAvg(PIN_SOIL), SOIL_DRY_RAW, SOIL_WET_RAW, 0, 100), 0, 100); }

bool postJson(const char* path, const String& json) {
  if (WiFi.status() != WL_CONNECTED) return false;
  String url = String(API_BASE) + path;
  HTTPClient http; WiFiClientSecure sc; WiFiClient pc;
  if (url.startsWith("https")) { sc.setInsecure(); http.begin(sc, url); }   // setInsecure = skips certificate check (OK for a college demo; use a root CA in production)
  else http.begin(pc, url);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("x-api-key", API_KEY);
  http.setTimeout(8000);
  int code = http.POST(json);
  http.end();
  Serial.printf("POST %s -> %d\n", path, code);
  return code >= 200 && code < 300;
}

void ensureWifi() {
  if (WiFi.status() == WL_CONNECTED || millis() - lastWifi < 10000) return;
  lastWifi = millis(); Serial.println("Connecting Wi-Fi...");
  WiFi.begin(WIFI_SSID, WIFI_PASS);
}

void setup() {
  Serial.begin(115200);
  pinMode(PIN_TRIG, OUTPUT); pinMode(PIN_ECHO, INPUT); pinMode(PIN_IR, INPUT); pinMode(PIN_PIEZO, INPUT);
  pinMode(PIN_BUZZER, OUTPUT); pinMode(PIN_RELAY, OUTPUT);
  analogReadResolution(12);
  setAlarm(false);
  WiFi.mode(WIFI_STA); WiFi.begin(WIFI_SSID, WIFI_PASS);
}

void loop() {
  ensureWifi();
  unsigned long now = millis();

  // 1) Intrusion detection (works even without Wi-Fi)
  lastDist = readDistanceCm();
  lastIr = digitalRead(PIN_IR) == (IR_ACTIVE_LOW ? LOW : HIGH);
  lastVib = digitalRead(PIN_PIEZO) == (PIEZO_ACTIVE_HIGH ? HIGH : LOW);
  bool us = lastDist > 0 && lastDist < DETECT_CM;
  int hits = (int)us + (int)lastIr + (int)lastVib;
  if (hits > 0 && now - lastEvent > EVENT_COOLDOWN_MS) {
    lastEvent = now; alarmUntil = now + ALARM_MS; setAlarm(true);
    const char* src = hits > 1 ? "multiple" : us ? "ultrasonic" : lastIr ? "ir" : "vibration";
    String j = String("{\"sensorSource\":\"") + src + "\"" + (us ? String(",\"distanceCm\":") + String(lastDist, 1) : String("")) + "}";
    postJson("/sensors/animal-entry", j);
  }
  if (alarmOn && now > alarmUntil) setAlarm(false);

  // 2) Rain start / stop (server records the time and calculates duration)
  bool wet = readAvg(PIN_RAIN) < RAIN_WET_BELOW;
  if (wet == rainCandidate) { if (rainCount < 100) rainCount++; } else { rainCandidate = wet; rainCount = 1; }
  if (rainCount >= RAIN_CONFIRM && wet != raining) {
    if (postJson("/sensors/rain", wet ? "{\"state\":\"start\"}" : "{\"state\":\"stop\"}")) raining = wet;   // retries until sent
  }

  // 3) Soil moisture
  if (now - lastSoil > SOIL_MS || lastSoil == 0) {
    lastSoil = now; lastSoilPct = soilPercent();
    postJson("/sensors/soil", String("{\"rawValue\":") + readAvg(PIN_SOIL) + ",\"moisturePercent\":" + lastSoilPct + "}");
  }

  // 4) Heartbeat with live values
  if (now - lastBeat > HEARTBEAT_MS) {
    lastBeat = now;
    String j = String("{") + (lastDist > 0 ? "\"ultrasonicCm\":" + String(lastDist, 1) + "," : "") + "\"ir\":" + (lastIr ? "true" : "false") + ",\"vibration\":" + (lastVib ? "true" : "false") + ",\"raining\":" + (raining ? "true" : "false") + ",\"relay\":" + (alarmOn ? "true" : "false") + ",\"buzzer\":" + (alarmOn ? "true" : "false") + (lastSoilPct >= 0 ? ",\"soilPercent\":" + String(lastSoilPct) : "") + "}";
    postJson("/sensors/heartbeat", j);
  }
  delay(50);
}
