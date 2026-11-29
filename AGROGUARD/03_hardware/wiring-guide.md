# AGROGUARD – Wiring Guide (ESP32 DevKit, 30/38-pin)

> Pin labels differ between boards. **Check the printed labels on YOUR module** before connecting. Wire with power OFF.

| Part | Module pin | Connect to | Note |
|---|---|---|---|
| Ultrasonic HC-SR04 | VCC | 5V (VIN) | needs 5V |
| | TRIG | GPIO 5 | 3.3V signal is accepted |
| | ECHO | **divider** → GPIO 18 | ECHO is 5V! ECHO → 1 kΩ → GPIO18 → 2 kΩ → GND |
| | GND | GND | |
| IR obstacle sensor | VCC | 3.3V | powered at 3.3V so OUT stays ≤ 3.3V |
| | OUT | GPIO 19 | usually LOW = detected |
| | GND | GND | |
| Piezo vibration module | VCC | 3.3V | |
| | DO | GPIO 21 | HIGH = vibration (adjust the module's potentiometer) |
| | GND | GND | |
| Rain sensor module | VCC | 3.3V | |
| | AO | GPIO 34 | ADC1, input-only |
| | GND | GND | |
| Soil moisture (capacitive) | VCC | 3.3V | |
| | AOUT | GPIO 35 | ADC1, input-only |
| | GND | GND | |
| Active buzzer | + | GPIO 25 → 1 kΩ → NPN base (BC547), buzzer + to 5V, emitter GND | transistor protects the pin |
| Relay module (opto-isolated) | VCC | 5V (VIN) | |
| | IN | GPIO 26 | most boards are active-LOW |
| | GND | GND | |

## Why these pins
- GPIO 34/35 are ADC1 pins. ADC2 pins stop working when Wi-Fi is ON.
- GPIO 34/35 are input-only, so they are perfect for sensors.
- Avoid GPIO 0, 2, 12, 15 (boot pins) and 6–11 (flash).
- ESP32 GPIO is **3.3V only**. Never feed 5V into a pin.

## Warning lamp (SAFE version)
Use a **12V DC lamp** with a separate 12V adapter for the demo:
`12V adapter (+) → relay COM`, `relay NO → lamp (+)`, `lamp (−) → 12V adapter (−)`.
Do **not** use 230 V mains on a breadboard. If you ever use mains, an electrician/lab teacher must do the wiring in an enclosed box.

## Power
5V 2A regulated supply (or USB) → ESP32 VIN. Common GND for everything.
