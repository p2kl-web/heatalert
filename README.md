# HeatAlert — Heatstroke Risk Monitoring

A wrist watch (MAX30102 sensor + 0.96" OLED screen) measures a person's heart rate, body temperature and
the air temperature around them. A Random Forest model on the server scores heatstroke risk from each
reading, the result shows on the watch, and caregivers follow
everyone they look after in a mobile app: live vitals, a risk card, a map, and a push alert when someone
becomes at risk.

| | |
|---|---|
| **Role** | Built the mobile app, the API and the Flask service that runs the risk model (school team project; the Random Forest model itself was trained by a teammate) |
| **Period** | 2025 |
| **Users** | Outdoor workers, athletes, people doing outdoor activities and the elderly (wear the watch), plus their family and friends (follow them in the app) |
| **Stack** | React Native (Expo SDK 53, TypeScript) · Node.js/Express · Python/Flask · scikit-learn · MySQL · Expo Push |
| **Awards** | 🥇 Gold Medal, CSITF 2025 (Shanghai) · 🥉 Bronze Medal, Southern Innovation Award 2025 |

---

## Poster

![HeatAlert poster](readme.png)

---

## Features

- Sign up and log in as a caregiver.
- **Add, edit and remove patients.** Each patient is linked to a watch number and a receipt number, and the server checks that the watch exists.
- **Home screen:** a heatstroke-risk status card, heart rate, body temperature, ambient temperature and a map
  with the patient's name on the pin (opens in Google Maps). It refreshes every 10 seconds.
- **Push notification** when a patient changes from safe to at risk. It is sent once per change, not on every reading.
- **Settings:** name, phone, Thai/English interface, alerts on/off, log out.

---

## Architecture

```mermaid
flowchart LR
    W[Smartwatch<br/>MAX30102 + GPS] -- POST /json --> P[Flask AI service :5002<br/>Random Forest]
    P -- reading + risk --> D[(MySQL<br/>user, clock)]
    P -- risk 0 → 1 --> X[Expo Push API] --> C[Caregiver phones]
    C -- React Native app --> N[Express API :3000<br/>7 endpoints] --> D
```

- **Three small services, one per job:** the watch talks only to the AI service, the app talks only to the
  API, and both share one MySQL database.
- The model takes `[env_temp, body_temp, heart_rate]` and returns `risk` 0 or 1. The service stores the
  latest reading and the risk in the `clock` table, and keeps the last known GPS position if a reading
  arrives without coordinates.

### Data model

| Table | Key fields |
|---|---|
| `user` | name, email, password (bcrypt), phone, language, alerts on/off, patient list, Expo push token |
| `clock` | watch number, receipt number, latest reading (JSON: body temp, ambient temp, heart rate, location), `risk`, `updated_at` |

### Watch → server payload
```json
POST http://<server>:5002/json
{ "clock_num": "w123456", "recipt_num": "O2931QP",
  "temp": 37.8, "env_temp": 36.5, "heart": 120, "lat": 7.5532, "lng": 99.5583 }
```
Response: `{"risk": 0 | 1}`. `lat`/`lng` are optional.

---

## Engineering highlights

### 1. Alerts that do not spam
A watch sends readings continuously, and a naive alert would fire on every reading while the risk lasted.
The service compares the new risk with the stored one and only sends a push on the **0 → 1 transition**,
to every caregiver who has that watch and has alerts on. Each alert is written in the caregiver's chosen
language and includes the actual temperature and heart rate.

### 2. Replacing a discontinued service
The first version alerted caregivers through LINE Notify, which has since shut down. I moved alerts to
**Expo push notifications**: the app registers a push token after login, and the server sends to the
Expo Push API.

### 3. Security clean-up
Passwords were stored as plain text. They are now bcrypt hashes, and old plain-text rows are upgraded on
their next successful login. The API never returns password or push-token fields to the app.

---

## Run locally

```bash
# 1) database
mysql -u root < db/schema.sql

# 2) API
cd back-end && cp .env.example .env && npm install && npm start          # :3000

# 3) AI service (needs the model file, see below)
cd python && cp .env.example .env && pip install -r requirements.txt && python heatstroke.py   # :5002

# 4) mobile app: set the API machine's IP in front-end/app.json -> expo.extra.apiHost
cd front-end && npm install && npx expo start
```

Push notifications need an EAS project id in `front-end/app.json` → `expo.extra.eas.projectId`
(`npx eas init`) and a real device. Without one, the app still works but does not register for alerts.

### Project structure
```
front-end/        React Native (Expo Router) app
  app/            screens: login, register, patient select, home, add/edit patient, settings
  components/     API client, i18n (Thai/English), push registration, patient card
back-end/app.js   Express API: login, sign up, patients, watch data, settings, push token
python/           Flask service: receives watch data, runs the model, sends push alerts
db/schema.sql     MySQL tables
readme.png        competition poster
```

---

## Not included in this repo
- The **watch firmware** (MAX30102 sensor, OLED screen, GPS) is not in this repo. A watch only needs to send the payload above.
- The **trained Random Forest model (`.joblib`)** and the training script are not included. Put the model at
  `python/model.joblib` (or set `MODEL_PATH`). Without it, the service stops with a clear message.

## What I learned
- Alerts are only useful if people trust them. Sending one alert per state change works better than sending a stream of them.
- Splitting the AI service from the API let each part be written in the language that suited it (Python for
  the model, Node for the app API).
- External services disappear. Keeping the notification code in one place made it easy to swap LINE Notify for Expo push.
