import { useRef } from 'react';
import { View, TextInput, StyleSheet } from 'react-native';

export default function OTPInput({ length = 6, value = '', onChange }) {
  const inputs = Array(length).fill(null).map(() => useRef(null));
  const handleChange = (text, index) => {
    const digit = text.replace(/\D/g, '').slice(-1);
    const arr = value.split('');
    arr[index] = digit;
    const joined = arr.join('').slice(0, length);
    onChange(joined);
    if (digit && index < length - 1) inputs[index + 1]?.current?.focus();
  };
  const handleKey = (e, index) => {
    if (e.nativeEvent.key === 'Backspace' && !value[index] && index > 0) inputs[index - 1]?.current?.focus();
  };
  return (
    <View style={styles.row}>
      {Array(length).fill(null).map((_, i) => (
        <TextInput key={i} ref={inputs[i]} value={value[i] || ''} onChangeText={(t) => handleChange(t, i)} onKeyPress={(e) => handleKey(e, i)} keyboardType="number-pad" maxLength={1} style={[styles.box, value[i] ? styles.filled : styles.empty]} textAlign="center" />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10, justifyContent: 'center' },
  box: { width: 48, height: 56, borderRadius: 12, fontSize: 22, fontWeight: '700', color: '#111827' },
  empty: { backgroundColor: '#F3F4F6', borderWidth: 1.5, borderColor: '#E5E7EB' },
  filled: { backgroundColor: '#F3F4F6', borderWidth: 1.5, borderColor: '#000' },
});
