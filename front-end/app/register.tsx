import { Stack, router } from 'expo-router';
import { useState } from 'react';
import { ImageBackground, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import InputWithLabel from '../components/InputWithLabel';
import { post } from '../components/api';

export default function register(){
    const [name, setname] = useState('');
    const [email, setemail] = useState('');
    const [tel, settel] = useState('');
    const [password, setPassword] = useState('');
    const [conpassword, setconPassword] = useState('');
    const [loading,setloading] = useState<boolean | false> (false);
    const submit = async ()=>{
      if(!name||!email||!password){
        alert('Please fill in name, email and password');
        return;
      }
      if(password==conpassword){
        setloading(true);
        try {
          const res = await post('/sign', { name:name,tel:tel,email: email, password:password});
          if (!res.ok) {
            alert(`❌ Register failed: ${await res.text()}`);
            return;
          }
          alert('✅ Registered, please log in');
          router.push('/login');
        } catch (error) {
          alert('⚠️ Error connecting to server');
        } finally {
          setloading(false);
        }
      }else{
        alert('Your password is not match !');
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
                            <Text style={styles.title}>Register</Text>
                        </View>
                        <InputWithLabel label="Name-Surname" initialValue="" onChangeText={setname} styleinp={styles.input}/>
                        <InputWithLabel label="Email" initialValue="" onChangeText={setemail} styleinp={styles.input}/>
                        <InputWithLabel label="password" initialValue="" secure={true} onChangeText={setPassword} styleinp={styles.input}/>
                        <InputWithLabel label="confirm-password" initialValue="" secure={true} onChangeText={setconPassword} styleinp={styles.input}/>
                        <InputWithLabel label="tel" initialValue="" keyboardType = "phone-pad" maxlength={10} onChangeText={settel} styleinp={styles.input}/>

                        <TouchableOpacity style={styles.button} onPress={submit}>
                            <Text style={styles.buttonText}>Register</Text>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => router.push('/login')}>
                            <Text style={{ color: '#A3F7BF', textDecorationLine: 'underline' ,fontSize:10}}>
                                do you have any account? Login.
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
    height: 650,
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
  input: {
    width: '100%',
    height: 48,
    borderColor: '#ccc',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    marginBottom: 1,
    color: '#A3F7BF',
    backgroundColor: '#435055',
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