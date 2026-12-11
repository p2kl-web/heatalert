// Minimal Thai / English strings. The language comes from the user's "Thai" setting ('1' = Thai).
const strings = {
  heartRate: ['Heart Rate', 'อัตราการเต้นหัวใจ'],
  bodyTemp: ['Body temp', 'อุณหภูมิร่างกาย'],
  envTemp: ['Environment', 'อุณหภูมิแวดล้อม'],
  location: ['Location', 'ตำแหน่ง'],
  riskHigh: ['HEATSTROKE RISK', 'เสี่ยงฮีทสโตรก'],
  riskNormal: ['Normal', 'ปกติ'],
  riskUnknown: ['No data from watch yet', 'ยังไม่มีข้อมูลจากนาฬิกา'],
  updated: ['Updated', 'อัปเดต'],
  hello: ['Hello', 'สวัสดี'],
  noPatient: ["(you don't have any patient)", '(คุณยังไม่มีผู้ป่วย)'],
  settings: ['Settings', 'ตั้งค่า'],
  name: ['Name', 'ชื่อ'],
  tel: ['Phone', 'เบอร์โทร'],
  thai: ['Thai language', 'ภาษาไทย'],
  alert: ['Heatstroke notifications', 'แจ้งเตือนฮีทสโตรก'],
  save: ['Save', 'บันทึก'],
  saved: ['Saved', 'บันทึกแล้ว'],
  back: ['Back', 'กลับ'],
  logout: ['Log out', 'ออกจากระบบ'],
  serverError: ['Error connecting to server', 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้'],
} as const;

export type StringKey = keyof typeof strings;

export function t(key: StringKey, thai: boolean | string | undefined): string {
  const isThai = thai === true || thai === '1';
  return strings[key][isThai ? 1 : 0];
}
