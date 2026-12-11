"""HeatAlert risk service (Flask + Random Forest).

The watch (MAX30102 heart-rate sensor + temperature sensors + GPS) POSTs its readings to /json.
The service predicts heatstroke risk, stores the reading and the risk in MySQL (table `clock`)
and sends an Expo push notification to every caregiver who has this watch in their patient list.
"""
import json
import os
import sys
from datetime import datetime

import joblib
import mysql.connector
import requests
from flask import Flask, jsonify, request

try:  # optional: read python/.env
    from dotenv import load_dotenv
    load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))
except ImportError:
    pass

MODEL_PATH = os.environ.get("MODEL_PATH", os.path.join(os.path.dirname(__file__), "model.joblib"))
EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send"

if not os.path.exists(MODEL_PATH):
    sys.exit(
        f"Model file not found: {MODEL_PATH}\n"
        "Put the trained Random Forest (.joblib, inputs: env_temp, body_temp, heart_rate) there "
        "or set MODEL_PATH in python/.env"
    )
model = joblib.load(MODEL_PATH)  # loaded once at start-up


def db():
    return mysql.connector.connect(
        host=os.environ.get("DB_HOST", "localhost"),
        user=os.environ.get("DB_USER", "root"),
        password=os.environ.get("DB_PASS", ""),
        database=os.environ.get("DB_NAME", "heatstroke_project"),
    )


def caregivers_of(cursor, clock_num, recipt_num):
    """Push tokens of users with alerts on who have this watch in their patient list."""
    cursor.execute(
        "SELECT `patient`, `push_token`, `Thai` FROM `user` "
        "WHERE `Alert` = '1' AND `push_token` IS NOT NULL AND `patient` LIKE %s",
        (f"%{clock_num}%",),
    )
    result = []
    for patients, token, thai in cursor.fetchall():
        try:
            entries = json.loads(patients or "[]")
        except ValueError:
            continue
        for p in entries:
            if p.get("clock_num") == clock_num and p.get("recipt_num") == recipt_num:
                result.append((token, p.get("patient", ""), thai == "1"))
    return result


def send_push(messages):
    if not messages:
        return
    try:
        r = requests.post(EXPO_PUSH_URL, json=messages, timeout=10)
        print(f"Expo push: {r.status_code}")
    except requests.RequestException as e:
        print(f"Expo push failed: {e}")


app = Flask(__name__)


@app.route("/json", methods=["POST"])
def receive_reading():
    data = request.get_json(silent=True) or {}
    clock_num = data.get("clock_num")
    recipt_num = data.get("recipt_num")
    try:
        env_temp = float(data["env_temp"])
        body_temp = float(data["temp"])
        heart_rate = float(data["heart"])
    except (KeyError, TypeError, ValueError):
        return jsonify(error="env_temp, temp and heart must be numbers"), 400
    if not clock_num or not recipt_num:
        return jsonify(error="clock_num and recipt_num are required"), 400

    risk = int(bool(model.predict([[env_temp, body_temp, heart_rate]])[0]))

    conn = db()
    try:
        cur = conn.cursor()
        cur.execute(
            "SELECT `data`, `risk` FROM `clock` WHERE `clock_num` = %s AND `recipt_num` = %s",
            (clock_num, recipt_num),
        )
        row = cur.fetchone()
        if row is None:
            return jsonify(error="unknown watch"), 404
        try:
            old = json.loads(row[0] or "{}")
        except ValueError:
            old = {}
        was_risk = bool(row[1])

        location = old.get("Location", [0, 0])
        if data.get("lat") is not None and data.get("lng") is not None:
            location = [float(data["lat"]), float(data["lng"])]

        reading = {"body_temp": body_temp, "env_temp": env_temp, "heartrate": heart_rate, "Location": location}
        cur.execute(
            "UPDATE `clock` SET `data` = %s, `risk` = %s, `updated_at` = %s "
            "WHERE `clock_num` = %s AND `recipt_num` = %s",
            (json.dumps(reading), risk, datetime.now(), clock_num, recipt_num),
        )
        conn.commit()

        # notify only when the state changes from safe to risk (no repeat every reading)
        if risk and not was_risk:
            messages = []
            for token, patient, thai in caregivers_of(cur, clock_num, recipt_num):
                if thai:
                    title, body = "เสี่ยงฮีทสโตรก!", f"{patient}: อุณหภูมิร่างกาย {body_temp}°C ชีพจร {heart_rate:.0f} bpm"
                else:
                    title, body = "Heatstroke risk!", f"{patient}: body temp {body_temp}°C, heart rate {heart_rate:.0f} bpm"
                messages.append({"to": token, "title": title, "body": body, "sound": "default", "priority": "high"})
            send_push(messages)
    finally:
        conn.close()

    return jsonify(risk=risk)


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 5002)))
