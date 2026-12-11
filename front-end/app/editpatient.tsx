import { Stack, router } from 'expo-router';
import { useState,useEffect } from 'react';
import { ImageBackground, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import InputWithLabel from '../components/InputWithLabel';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams } from 'expo-router';
import { authPost, getSession } from '../components/api';


export default function EditPatient(){
    const [username, setUsername] = useState('');
    const [Clock_Id, setClockid] = useState('');
    const [Recipt_Id, setReciptid] = useState('');
        const {ind} = useLocalSearchParams();
    const [loading,setloading] = useState<boolean | false> (false);
    
    useEffect(() => {
      const checkSession = async () => {
        setloading(true); 
        try {
          const data = await getSession();
          if (!data) {
            router.replace('/login');
            return;
          }
          const p = data.patient[Number(ind)];
          if (!p) {
            router.replace('/patient_select');
            return;
          }
          setUsername(p.patient);
          setClockid(p.clock_num);
          setReciptid(p.recipt_num);
          
          

        } catch (error) {
          
          alert('⚠️ Error connecting to server');
          console.error(error);
        } finally {
           // ✅ ปิดโหลดทุกกรณี
           setloading(false);
        }
      };
      

          checkSession();
        }, []);
        const submit = async ()=>{
          setloading(true);
          try {
            
            const res = await authPost('/addpatient', {
                  patient:username,
                  clock_num:Clock_Id,recipt_num:Recipt_Id,index:Number(ind)
                });
                if (!res.ok) {
                  alert('❌ Save failed: ' + await res.text());
                  return;
                }

                const data = await res.json();
                if(data.success){
                  try {
                    await AsyncStorage.setItem(
                      'patient_ind',
                      String(data.ind)
                    );
                    router.replace('/');

                  } catch (error) {
                    alert('❌ Error saving token');

                  }
                }else{

                }
            }catch (error) {
                alert('⚠️ Error connecting to server');
                console.error(error);
            } finally {
              setloading(false); // ✅ ปิดโหลดทุกกรณี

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
                            <Text style={styles.title}>Edit Patient</Text>
                        </View>
                        <InputWithLabel label="Name" initialValue={username} onChangeText={setUsername} deflt={true}/>
                        <InputWithLabel label="Watch-id" initialValue={Clock_Id} onChangeText={setClockid} deflt={true}/>
                        <InputWithLabel label="Recipt-id" initialValue={Recipt_Id} onChangeText={setReciptid} deflt={true}/>

                        <TouchableOpacity style={styles.button} onPress={submit}>
                            <Text style={styles.buttonText}>Save</Text>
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
    height: 500,
    backgroundColor: 'black',
    alignItems: 'center',
    padding: 15,
    borderRadius: 10,
  },
  title: {
    fontSize: 35,
    fontWeight: 'bold',
    color: '#A3F7BF',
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