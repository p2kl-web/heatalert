import { Feather, Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Stack, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ImageBackground, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import MapView, { Marker, UrlTile } from 'react-native-maps';
import { authPost, getSession, type PatientEntry, type User } from '../components/api';
import { t } from '../components/i18n';
import { registerPushToken } from '../components/push';



const REFRESH_MS = 10000; // poll the latest watch reading every 10 s

type ClockData = {
  body_temp?: number;
  env_temp?: number;
  heartrate?: number;
  Location?: [number, number];
  risk?: number;
  updated_at?: string | null;
};

export default function Home() {
  const router = useRouter();
  const [user,setuser] = useState<User | null>(null);
  const [loading,setloading] = useState<boolean>(true);
  const [position,setposition] = useState<[number, number]>([7.553233107900265, 99.55832072239546]);
  const [name,setname] = useState("");
  const [heartrate,setheartrate] = useState<number | string>('-');
  const [env_temp,setenv_temp] = useState<number | string>('-');
  const [body_temp,setbody_temp] = useState<number | string>('-');
  const [risk,setrisk] = useState<number | null>(null);
  const [updated,setupdated] = useState<string | null>(null);
  const patientRef = useRef<PatientEntry | null>(null);

  const mapRef = useRef<MapView | null>(null);

  const openGooglemaps = async () => {
    await WebBrowser.openBrowserAsync(`https://www.google.com/maps/search/?api=1&query=${position[0]},${position[1]}`);
  };

  const loadClock = async () => {
    const p = patientRef.current;
    if (!p) return;
    const res = await authPost('/getclockdata', { clock_num: p.clock_num, recipt_num: p.recipt_num });
    if (!res.ok) return;
    const clock: ClockData = await res.json();
    if (Array.isArray(clock.Location)) setposition(clock.Location);
    setheartrate(clock.heartrate ?? '-');
    setbody_temp(clock.body_temp ?? '-');
    setenv_temp(clock.env_temp ?? '-');
    setrisk(clock.updated_at ? Number(clock.risk) : null);
    setupdated(clock.updated_at ?? null);
  };

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    const checkSession = async () => {
      try {
        const data = await getSession();
        if (!data) {
          router.replace('/login');
          return;
        }
        setuser(data);
        if (data.patient.length == 0) {
          router.replace('/no_patient');
          return;
        }
        const stored = await AsyncStorage.getItem('patient_ind');
        const ind = Number(stored);
        if (stored == null || !Number.isInteger(ind) || ind < 0 || ind >= data.patient.length) {
          router.replace('/patient_select');
          return;
        }
        patientRef.current = data.patient[ind];
        setname(data.patient[ind].patient);
        await loadClock();
        timer = setInterval(() => { loadClock().catch(() => {}); }, REFRESH_MS);
        registerPushToken().catch(e => console.warn('push token', e));
      } catch (error) {
        alert('⚠️ Error connecting to server');
        console.error(error);
      } finally {
        setloading(false);
      }
    };
    checkSession();
    return () => { if (timer) clearInterval(timer); };
  }, []);

  useEffect(() => {
    if (loading) return; // รอให้โหลดเสร็จก่อน
    const timeout = setTimeout(() => {
      mapRef.current?.animateToRegion({
        latitude: position[0],
        longitude: position[1],
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      }, 1000);
    }, 500);
    return () => clearTimeout(timeout);
  }, [loading, position[0], position[1]]);

  const th = user?.Thai;
  const riskText = risk == null ? t('riskUnknown', th) : risk ? t('riskHigh', th) : t('riskNormal', th);
  const riskColor = risk == null ? '#555' : risk ? '#D32F2F' : '#2E7D32';

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#29A19C" />
      </View>
    );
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

            {/* ปุ่มลอยมุมขวาบน */}
          <TouchableOpacity style={styles.floatingButton} onPress={()=>setTimeout(() => router.replace('/patient_select'), 0)}>
            <Feather name="menu" size={24} color="#fff" />
          </TouchableOpacity>
          
          {/*content */}
          <View style={{flex:1, gap:8,alignItems:'center',justifyContent: 'center',}}>
            <View style={{marginVertical: 6,marginBottom: 10}}>
              <Text style={{color:'white',fontSize:33,fontWeight:'800'}}>{name}</Text>
            </View>

            {/* heatstroke risk from the Random Forest model (python/heatstroke.py) */}
            <View style={[styles.riskcontainer,{backgroundColor:riskColor}]}>
              <Ionicons name={risk ? 'warning' : 'shield-checkmark'} size={28} color="#fff" />
              <View style={{marginLeft:10,flex:1}}>
                <Text style={{color:'#fff',fontSize:20,fontWeight:'800'}}>{riskText}</Text>
                {updated && <Text style={{color:'#fff',fontSize:12}}>{t('updated', th)} {new Date(updated).toLocaleString()}</Text>}
              </View>
            </View>

            {//Heart container
            }
            <View style={styles.heartcontainer}>
              <View style={{flex:1,flexDirection:'row',}}>
                <View style={{flex:9}}>
                  <Text style={styles.text}>{t('heartRate', th)}</Text>
                  <View style={{flex:1,justifyContent:'center'}}>
                    <Text style={{fontSize: 38,fontWeight: 'bold',color: '#A3F7BF',}}>{heartrate} bpm</Text>
                  </View>
                </View>

                <View style={{flex:4,justifyContent:'center'}}>
                  <Ionicons name="heart" size={75} color="red" />
                </View>
              </View>
            </View>

            {//temp container
            }
            <View style={{width:300,height:125}}>
              <View style={{flex:1,flexDirection:'row', justifyContent:"center",gap:8}}>
                {//body temp container
                }
                <View style={styles.tempcontainer}>
                  <View style={{flex:1}}>
                    <Text style={styles.text}>{t('bodyTemp', th)}🌡️</Text>
                    <View style={{flex:1,justifyContent:'center'}}>
                      <Text style={styles.title}>{body_temp} °C</Text>
                    </View>
                  </View>
                </View>
                {//environment temp container
                }
                <View style={styles.tempcontainer}>
                  <View style={{flex:1}}>
                    <View style={{flex:1,flexDirection:'row'}}>
                      <Text style={styles.text}>{t('envTemp', th)}</Text>
                      <Text style={styles.text}> 🖼️</Text>
                    </View>
                    <View style={{flex:3,justifyContent:'center'}}>
                      <Text style={styles.title}>{env_temp} °C</Text>
                    </View>
                  </View>
                </View>
              </View>

            </View>
            
            {//map container
            }
            <View style={styles.mapcontainer}>
              <View style={{flex:2,flexDirection:'row',justifyContent:"space-between"}}>
                  <Text style={{fontSize:20,color:'white'}}>{t('location', th)}</Text>
                  <TouchableOpacity onPress={openGooglemaps}>
                    <Feather name="external-link" size={24} color="white" />
                  </TouchableOpacity>
              </View>
              <View style={{flex:12, borderRadius: 4, overflow: 'hidden'}}>
                <MapView
                  ref={mapRef}
                  style={{flex:1 }}
                  initialRegion={{
                    latitude: 13.7563,     // กทม
                    longitude: 100.5018,
                    latitudeDelta: 0.05,
                    longitudeDelta: 0.05,
                  }}
                >
                  {/* ดึง tile map จาก OpenStreetMap */}
                  <UrlTile
                    urlTemplate="http://c.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    maximumZ={19}
                  />

                  {/* ปักหมุด */}
                  <Marker
                    coordinate={{ latitude: position[0], longitude: position[1] }}
                    title={name}
                  />
                </MapView>
              </View>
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
    fontSize: 15,
  },

  riskcontainer: {
    width:300,
    flexDirection:'row',
    alignItems:'center',
    padding: 12,
    borderRadius: 10,
  },
  heartcontainer: {
    width:300,
    height: 125,
    backgroundColor: '#27323A',
    padding: 15,
    borderRadius: 10,
  },

  tempcontainer: {
    width:145,
    height: 125,
    backgroundColor: '#27323A',
    padding: 15,
    borderRadius: 10,
  },
  mapcontainer: {
    width:300,
    height: 300,
    backgroundColor: '#27323A',
    padding: 15,
    borderRadius: 10,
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
    fontSize: 34,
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