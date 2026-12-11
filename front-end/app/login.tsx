import AsyncStorage from '@react-native-async-storage/async-storage';
import { Stack, router } from 'expo-router';
import { useState } from 'react';
import { ImageBackground, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import InputWithLabel from '../components/InputWithLabel';
import { post } from '../components/api';

export default function login(){
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [loading,setloading] = useState<boolean | false> (false);
    const submit = async ()=>{
        setloading(true); // ⏳ เริ่มโหลดก่อน
        try {
          const res = await post('/login', { email: username, password: password });

          if (!res.ok) {
            const text = await res.text(); // ถ้า server ส่ง error message มา
            alert(`❌ Login failed`);
            setloading(false);
            return;
          }

          const data = await res.json(); // สมมุติ data = { token: 'abc123' }

          // ✅ เก็บ token หรือข้อมูล user ที่จำเป็น
          try {
            await AsyncStorage.setItem(
              'userToken',
              JSON.stringify({ email: username, password: password })
            );
            //alert('✅ Token saved '+JSON.stringify({ email: username, password: password }));
          } catch (error) {
            console.error('❌ Error saving token:', error);
          }                                                                               

          // ✅ ไปหน้า home หลัง login สำเร็จ
          router.replace('/');
        } catch (error) {
          alert('⚠️ Error connecting to server');
          console.error(error);
        } finally {
          setloading(false); // หยุดโหลดเสมอ
        }
    };
    

    return (
        <>
            <Stack.Screen options={{ headerShown: false }} />
            <ImageBackground
            source={require('./assets/background.png')} 
            style={styles.background}
            resizeMode="cover"
            >
            <View style={styles.overlay}>
                <View style={styles.container}>
                    <View style={{flex:1,alignItems: 'center',width: '80%',}}>
                        <View style={{marginVertical: 5,marginBottom: 10}}>
                            <Text style={styles.title}>Login</Text>
                        </View>
                        <InputWithLabel label="Username" initialValue="" onChangeText={setUsername}/>
                        <InputWithLabel label="password" initialValue="" secure={true} onChangeText={setPassword} />
                        <TouchableOpacity style={styles.button} onPress={submit}>
                            <Text style={styles.buttonText}>Login</Text>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => router.push('/register')}>
                            <Text style={{ color: '#A3F7BF', textDecorationLine: 'underline' ,fontSize:10}}>
                                don't have an account? Sign up.
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>
                
            </View>
            </ImageBackground>
        </>
        
    );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
    justifyContent: 'center',
  },
  overlay: {
    backgroundColor: 'rgba(0,0,0,0.4)', // พื้นหลังโปร่งใสทับบนภาพ
    padding: 20,
    borderRadius: 10,
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  text: {
    color: 'white',
    fontSize: 20,
  },
  container: {
    width:300,
    height: 425,
    backgroundColor: 'black',
    alignItems: 'center',
    padding: 15,
    borderRadius: 10,
  },
  title: {
    fontSize: 35,
    fontWeight: 'bold',
    color: '#fff',
  },
  button: {
    width:'100%',
    marginVertical:10,
    backgroundColor: '#29A19C',      // สีพื้นหลังปุ่ม
    paddingVertical: 12,             // ช่องว่างบนล่าง
    paddingHorizontal: 32,           // ช่องว่างซ้ายขวา
    borderRadius: 8,                 // ขอบโค้ง
    elevation: 3,                    // เงาบน Android
    shadowColor: '#000',             // เงาบน iOS
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
  },
  buttonText: {
    color: '#fff',                   // สีตัวอักษร
    fontSize: 16,                    // ขนาดตัวอักษร
    fontWeight: 'bold',
    textAlign: 'center',
  },

});