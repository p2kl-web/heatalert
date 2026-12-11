import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

export type PatientEntry = { patient: string; clock_num: string; recipt_num: string };
export type User = {
  id: number;
  name: string;
  email: string;
  tel: string;
  Thai: string;   // '1' = Thai UI
  Alert: string;  // '1' = heatstroke push alerts on
  patient: PatientEntry[];
};

// Back-end address comes from app.json -> expo.extra.apiHost (no hard-coded IP in code)
export function apiUrl(path: string): string {
  const host = (Constants.expoConfig?.extra as { apiHost?: string } | undefined)?.apiHost ?? 'localhost:3000';
  return `http://${host}${path}`;
}

export function post(path: string, body: unknown): Promise<Response> {
  return fetch(apiUrl(path), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

function parsePatients(raw: unknown): PatientEntry[] {
  if (Array.isArray(raw)) return raw as PatientEntry[];
  if (!raw) return [];
  try {
    const list = JSON.parse(String(raw));
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

/** POST with the saved credentials attached (every API route except /login and /sign needs them). */
export async function authPost(path: string, body: Record<string, unknown> = {}): Promise<Response> {
  const tokenString = await AsyncStorage.getItem('userToken');
  const auth = tokenString ? JSON.parse(tokenString) : {};
  return post(path, { ...body, auth });
}

/** Log in again with the saved credentials. Returns null when there is no valid session. */
export async function getSession(): Promise<User | null> {
  const tokenString = await AsyncStorage.getItem('userToken');
  if (!tokenString) return null;
  const token = JSON.parse(tokenString);
  const res = await post('/login', { email: token.email, password: token.password });
  if (!res.ok) return null;
  const data = await res.json();
  data.patient = parsePatients(data.patient);
  return data as User;
}

export async function logout() {
  await AsyncStorage.multiRemove(['userToken', 'patient_ind']);
}
