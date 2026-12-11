# HeatAlert — ระบบเฝ้าระวังภาวะฮีทสโตรก

นาฬิกาวัดชีพจร/อุณหภูมิส่งข้อมูลขึ้นเซิร์ฟเวอร์ → โมเดล Random Forest ประเมินความเสี่ยงฮีทสโตรก →
ผู้ดูแลเห็นค่าล่าสุด ตำแหน่ง และสถานะความเสี่ยงในแอปมือถือ พร้อมแจ้งเตือนแบบ push
เอกสารประกอบ: `readme.png` (โปสเตอร์)

## เครื่องมือที่ใช้ (ตรงกับโปสเตอร์)
| ส่วน | เครื่องมือ | โฟลเดอร์ |
|---|---|---|
| แอปมือถือ | React Native (Expo SDK 53, expo-router, react-native-maps, expo-notifications) | `front-end/` |
| API | Node.js + Express + mysql2 + bcryptjs | `back-end/` |
| AI | Python + Flask + scikit-learn Random Forest (joblib) | `python/` |
| ฐานข้อมูล | MySQL / MariaDB | `db/schema.sql` |

## การไหลของข้อมูล
```
นาฬิกา ──POST /json──▶ python/heatstroke.py :5002 ──▶ MySQL `clock` (data, risk, updated_at)
                              │ risk เปลี่ยนจาก 0 → 1
                              └──▶ Expo push ──▶ มือถือผู้ดูแลที่เปิดแจ้งเตือน
แอปมือถือ ──▶ back-end/app.js :3000 ──▶ MySQL `user`, `clock`
```

## ฟีเจอร์ในแอป
- สมัครสมาชิก / เข้าสู่ระบบ
- เพิ่ม / แก้ไข / ลบ ผู้ป่วย (ผูกกับเลขนาฬิกา + เลขใบเสร็จ ซึ่งเซิร์ฟเวอร์ตรวจว่ามีจริง)
- หน้าหลัก: **การ์ดสถานะความเสี่ยงฮีทสโตรก**, ชีพจร, อุณหภูมิร่างกาย, อุณหภูมิแวดล้อม, แผนที่ตำแหน่ง
  (ชื่อผู้ป่วยบนหมุด, เปิดใน Google Maps) — รีเฟรชอัตโนมัติทุก 10 วินาที
- หน้าตั้งค่า: ชื่อ, เบอร์โทร, ภาษาไทย/อังกฤษ, เปิด/ปิดการแจ้งเตือน, ออกจากระบบ
- แจ้งเตือน push เมื่อผู้ป่วยเริ่มมีความเสี่ยง (ส่งครั้งเดียวต่อการเปลี่ยนสถานะ ไม่ส่งซ้ำทุกค่าที่อ่าน)

## ติดตั้งและรัน
```bash
# 1) ฐานข้อมูล
mysql -u root < db/schema.sql

# 2) API
cd back-end && cp .env.example .env && npm install && npm start

# 3) บริการ AI (ต้องมีไฟล์โมเดล ดูหัวข้อข้อจำกัด)
cd python && cp .env.example .env && pip install -r requirements.txt && python heatstroke.py

# 4) แอปมือถือ — แก้ IP ของเครื่องที่รัน API ใน front-end/app.json -> expo.extra.apiHost
cd front-end && npm install && npx expo start
```

### ข้อมูลที่นาฬิกาต้องส่ง (`POST http://<server>:5002/json`)
```json
{ "clock_num": "w123456", "recipt_num": "O2931QP",
  "temp": 37.8, "env_temp": 36.5, "heart": 120, "lat": 7.5532, "lng": 99.5583 }
```
ตอบกลับ `{"risk": 0|1}`. `lat`/`lng` ไม่บังคับ (ถ้าไม่ส่ง จะใช้ตำแหน่งล่าสุด)

### Push notification
ต้องใส่ EAS project id ใน `front-end/app.json` → `expo.extra.eas.projectId` (`npx eas init`)
และทดสอบบนเครื่องจริง ถ้าไม่มี แอปจะยังใช้งานได้แต่จะไม่ลงทะเบียนรับแจ้งเตือน

## ฐานข้อมูลเดิม
ถ้ามีฐานข้อมูลจากเวอร์ชันก่อน ให้รันคำสั่ง `ALTER TABLE` ที่อยู่ท้าย `db/schema.sql`
รหัสผ่านเดิมที่เก็บเป็นข้อความธรรมดาจะถูกแปลงเป็น bcrypt อัตโนมัติเมื่อผู้ใช้ล็อกอินครั้งแรก

## ข้อจำกัด / สิ่งที่ไม่อยู่ใน repo
- **Firmware นาฬิกา** (เซนเซอร์ MAX30102 + จอ OLED + GPS) ไม่อยู่ใน repo นี้ — นาฬิกาต้องส่งข้อมูลตามรูปแบบด้านบน
- **ไฟล์โมเดล Random Forest (`.joblib`)** ไม่อยู่ใน repo และยังไม่มีสคริปต์ train — ใส่ไฟล์ไว้ที่ `python/model.joblib`
  (หรือกำหนด `MODEL_PATH`) โมเดลต้องรับ input `[env_temp, body_temp, heart_rate]` ถ้าไม่มีไฟล์ บริการจะหยุดพร้อมข้อความแจ้ง
- แอปเก็บอีเมล/รหัสผ่านไว้ในเครื่อง (AsyncStorage) และส่งไปกับทุกคำขอ — ควรเปลี่ยนเป็น token และใช้ HTTPS ก่อนใช้งานจริง
- LINE Notify ที่เวอร์ชันเดิมใช้ปิดบริการแล้ว จึงเปลี่ยนเป็น Expo push
