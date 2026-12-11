import { MaterialIcons } from '@expo/vector-icons';
import { Stack, router } from 'expo-router';
import { useState,useEffect } from 'react';
import { ImageBackground, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { getSession, type User } from '../components/api';
import { t } from '../components/i18n';


export default function NoPatient(){
    const [user,setuser] = useState<User | null>(null);
    useEffect(() => {
      const checkSession = async () => {
        try {
          const data = await getSession();
          if (!data) {
            router.replace('/login');
            return;
          }
          setuser(data);
          if (data.patient.length != 0) {
            router.replace('/');
          }
        } catch (error) {
          alert('⚠️ Error connecting to server');
          console.error(error);
        }
      };
      checkSession();
    }, []);

    return (
        <>
            <Stack.Screen options={{ headerShown: false }} />
            <ImageBackground
            source={require('./assets/background.png')} 
            style={styles.background}
            resizeMode="cover"
            >
            <View style={styles.overlay}>
                        <View style={{marginVertical: 5,marginBottom: 10}}>
                            <Text style={styles.title}>{t('hello', user?.Thai)}, {user ? user.name.split(' ')[0] : ''}</Text>
                            <Text style={styles.text}>{t('noPatient', user?.Thai)}</Text>
                        
                        </View>
                        <TouchableOpacity style={styles.button} onPress={()=> router.replace('/addpatient') }>
                            <View style={{justifyContent:'center',alignItems:'center'}}>
                                <MaterialIcons name="add" size={32} color="#fff" />
                            </View>
                        </TouchableOpacity>
                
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
    color: '#A3F7BF',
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
    textAlign:'center',
    fontWeight: 'bold',
    color: '#fff',
  },
  button: {
    width:'80%',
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