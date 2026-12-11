import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { Stack, router } from 'expo-router';
import { useState,useEffect } from 'react';
import { ImageBackground, StyleSheet, Text, TouchableOpacity, View ,FlatList,Alert  } from 'react-native';
import PatientCard from '../components/PatientCard';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authPost, getSession, type PatientEntry } from '../components/api';

//<Feather name="settings" size={24} color="#333" />



export default function PatientSelect(){
    const [name, setname] = useState('');
    const [loading,setloading] = useState<boolean | false> (false);
    const [patients,setpatients] = useState<(PatientEntry & {ind:number})[]>([]);
    const [nowind,setnow] = useState(-1);
        const submit = ()=>{
        setTimeout(() => router.replace('/addpatient'), 0);
    };
    useEffect(() => {
    const checkSession = async () => {
      setloading(true); // ⏳ เริ่มโหลดทันที
      try {
        const now = await AsyncStorage.getItem('patient_ind');
        setnow(Number(now));
        const data = await getSession();
        if (!data) {
          router.replace('/login');
          return;
        }
        setname(data.name);
        setpatients(data.patient.map((p, i) => ({ ...p, ind: i })));
        // 👇 ถ้าคุณมี logic เช็คว่ามีผู้ป่วยหรือไม่:
        if (data.patient.length==0) {
          
          router.replace('/no_patient');
          return;
        }

      
    } catch (error) {
      alert('⚠️ Error connecting to server');
      console.error(error);
    } finally {
      setloading(false); // ✅ ปิดโหลดทุกกรณี
    //alert('🔚 setloading(false) called');
    }
  };

    checkSession();
  }, []);
  const setind = async (ind: number | string)=>{
    try {
      await AsyncStorage.setItem(
        'patient_ind',
        String(ind)
      );
      console.log(ind);
      router.replace('/');
    } catch (error) {
      alert('❌ Error saving to');
    }
  }
  const edit = (ind: number | string)=>{
    router.push({
    pathname: '/editpatient',
    params: {
      ind: String(ind),
    },
  });
  }

  const delpnt = async (ind: number | string)=>{

    const res = await authPost('/delpatient', { index: Number(ind) });
    if (!res.ok) {
          alert('❌ update failed');
          return;
        }

    const data = await res.json();
    if(data.success){
      // keep the selected patient pointing at the same person after the list shifts
      let next = nowind;
      if (nowind > Number(ind)) next = nowind - 1;
      else if (nowind == Number(ind)) next = -1;
      setnow(next);
      await AsyncStorage.setItem('patient_ind', String(next));
      alert('คุณ'+patients[Number(ind)].patient+'ถูกลบแล้ว');
      const rest = patients.filter(p => p.ind != Number(ind)).map((p, i) => ({ ...p, ind: i }));
      setpatients(rest);
      if (rest.length == 0) router.replace('/no_patient');
    }
  }

    return (
        <>
            <Stack.Screen options={{ headerShown: false }} />
            <ImageBackground
            source={require('./assets/background.png')} 
            style={styles.background}
            resizeMode="cover"
            >
            
            <View style={styles.overlay}>
              <TouchableOpacity style={styles.floatingButton} onPress={()=>router.push('/setting')}>
                <Ionicons name="settings-outline" size={24} color="#fff" />
              </TouchableOpacity>
              <View style={{flex:1,flexDirection:"column",width:'100%',alignItems:'center',marginVertical:100}}>
                <View style={{marginVertical: 5,marginBottom: 10}}>
                    <Text style={styles.title}>Hello, {name.split(' ')[0]}</Text>
                
                </View>
                <FlatList
                  style={{ width: '100%' }}
                  data={patients}
                  keyExtractor={(item) => String(item['ind'])}
                  renderItem={({ item }) => (
                    <PatientCard
                      name={item['patient']}
                      watchId={item['clock_num']}
                      onPress={() => setind(item['ind'])}
                      onEdit={() => edit(item['ind'])}
                      onDelete={() => Alert.alert(
                        'ยืนยัน',
                        'คุณต้องลบ คุณ '+item['patient']+' หรือไม่?',
                        [
                          {
                            text: 'ไม่',
                            style: 'cancel',
                          },
                          {
                            text: 'ใช่',
                            onPress: async () => {
                              await delpnt(item['ind']);
                            },
                          },
                        ],
                        { cancelable: false }
                      )}
                    />
                  )}
                  ListEmptyComponent={<Text style={{ color: 'white' }}>ไม่มีข้อมูล</Text>}
                />

                
                <TouchableOpacity style={styles.button} onPress={submit}>
                    <View style={{justifyContent:'center',alignItems:'center'}}>
                        <MaterialIcons name="add" size={32} color="#fff" />
                    </View>
                </TouchableOpacity>
                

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
   floatingButton: {
    position: 'absolute',
    top: 40, // ระยะห่างจากด้านบน
    right: 25, // ระยะห่างจากด้านขวา
    backgroundColor: '#29A19C',
    padding: 12,
    borderRadius: 50,
    elevation: 5, // เงาสำหรับ Android
    shadowColor: '#000', // เงาสำหรับ iOS
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
  },
});