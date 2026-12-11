import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';



type InputWithLabelProps = {
  label: string;
  initialValue?: string;   // รับค่าเริ่มต้นได้ (optional)
  onChangeText?: (text: string) => void; // callback เวลาค่าเปลี่ยน
  secure ?: boolean;
    keyboardType?: 
    | 'default'
    | 'email-address'
    | 'numeric'
    | 'phone-pad'
    | 'number-pad'
    | 'decimal-pad'
    | 'visible-password'
    | 'ascii-capable'
    | 'numbers-and-punctuation'
    | 'url'; 
  maxlength?: number;
  styleinp?: object;
  deflt?:boolean,
};

export default function InputWithLabel({
  label,
  initialValue = '',
  onChangeText,
  secure = false,
  keyboardType = "default",
  maxlength = undefined,
  styleinp = styles.input,
  deflt = false
}: InputWithLabelProps) {
  const [text, setText] = useState(initialValue);
  

  const handleChange = (value: string) => {
    setText(value);
    if (onChangeText) {
      onChangeText(value);
    }
  };
  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={styleinp}
        placeholder={`กรอก ${label}`}
        value={deflt? initialValue:text}
        onChangeText={handleChange}
        secureTextEntry={secure}
        keyboardType={keyboardType}
        maxLength={maxlength}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginVertical: 5,
  },
  label: {
    marginBottom: 6,
    fontSize: 16,
    fontWeight: '600',
    color: '#A3F7BF',
  },
  input: {
    width: '100%',
    height: 48,
    borderColor: '#ccc',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    marginBottom: 16,
    color: '#A3F7BF',
    backgroundColor: '#435055',
  },
});
