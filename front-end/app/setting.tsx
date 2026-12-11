import { Ionicons } from '@expo/vector-icons';
import { Stack, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ImageBackground, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import InputWithLabel from '../components/InputWithLabel';
import { authPost, getSession, logout, type User } from '../components/api';
import { t } from '../components/i18n';

export default function Setting() {
  const [user, setuser] = useState<User | null>(null);
  const [name, setname] = useState('');
  const [tel, settel] = useState('');
  const [thai, setthai] = useState(true);
  const [alertOn, setalertOn] = useState(true);
  const [saving, setsaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const data = await getSession();
        if (!data) {
          router.replace('/login');
          return;
        }
        setuser(data);
        setname(data.name);
        settel(data.tel);
        setthai(data.Thai === '1');
        setalertOn(data.Alert === '1');
      } catch {
        alert('⚠️ Error connecting to server');
      }
    })();
  }, []);

  const save = async () => {
    setsaving(true);
    try {
      const res = await authPost('/settings', { name, tel, Thai: thai, Alert: alertOn });
      if (!res.ok) {
        alert('❌ ' + (await res.text()));
        return;
      }
      setuser(await res.json());
      alert('✅ ' + t('saved', thai));
    } catch {
      alert('⚠️ ' + t('serverError', thai));
    } finally {
      setsaving(false);
    }
  };

  const doLogout = async () => {
    await logout();
    router.replace('/login');
  };

  if (!user) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#29A19C" />
      </View>
    );
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <ImageBackground source={require('./assets/background.png')} style={styles.background} resizeMode="cover">
        <View style={styles.overlay}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <View style={styles.container}>
            <Text style={styles.title}>{t('settings', thai)}</Text>
            <Text style={styles.email}>{user.email}</Text>

            <InputWithLabel label={t('name', thai)} initialValue={name} onChangeText={setname} />
            <InputWithLabel label={t('tel', thai)} initialValue={tel} onChangeText={settel} keyboardType="phone-pad" maxlength={10} />

            <View style={styles.row}>
              <Text style={styles.label}>{t('thai', thai)}</Text>
              <Switch value={thai} onValueChange={setthai} trackColor={{ true: '#29A19C' }} />
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>{t('alert', thai)}</Text>
              <Switch value={alertOn} onValueChange={setalertOn} trackColor={{ true: '#29A19C' }} />
            </View>

            <TouchableOpacity style={styles.button} onPress={save} disabled={saving}>
              <Text style={styles.buttonText}>{saving ? '...' : t('save', thai)}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.button, { backgroundColor: '#D32F2F' }]} onPress={doLogout}>
              <Text style={styles.buttonText}>{t('logout', thai)}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ImageBackground>
    </>
  );
}

const styles = StyleSheet.create({
  background: { flex: 1, justifyContent: 'center' },
  overlay: {
    backgroundColor: 'rgba(0,0,0,0.4)',
    padding: 20,
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    width: 300,
    backgroundColor: '#27323A',
    padding: 20,
    borderRadius: 10,
  },
  title: { fontSize: 28, fontWeight: 'bold', color: '#fff', textAlign: 'center' },
  email: { color: '#A3F7BF', textAlign: 'center', marginBottom: 10 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 6 },
  label: { color: '#fff', fontSize: 16 },
  button: {
    marginTop: 12,
    backgroundColor: '#29A19C',
    paddingVertical: 12,
    borderRadius: 8,
  },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: 'bold', textAlign: 'center' },
  backButton: {
    position: 'absolute',
    top: 40,
    left: 25,
    backgroundColor: '#29A19C',
    padding: 12,
    borderRadius: 50,
  },
});
