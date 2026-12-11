import { Feather, FontAwesome } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

type PatientCardProps = {
  name: string;
  watchId: string;
  onPress?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
};

export default function PatientCard({ name, watchId, onPress, onEdit, onDelete }: PatientCardProps) {
  return (
    <TouchableOpacity style={styles.card} onPress={onPress}>
      <View style={styles.leftSection}>
        <FontAwesome name="user" size={30} color="#29A19C" style={styles.icon} />
        <View style={styles.info}>
          <Text style={styles.name}>{name}</Text>
          <Text style={styles.watchId}>WatchID: {watchId}</Text>
        </View>
      </View>
      <View style={styles.buttonGroup}>
        <TouchableOpacity onPress={onEdit} style={styles.iconButton}>
          <Feather name="edit" size={20} color="#4CAF50" />
        </TouchableOpacity>
        <TouchableOpacity onPress={onDelete} style={styles.iconButton}>
          <Feather name="trash-2" size={20} color="#F44336" />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}
const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: '#435055',
    padding: 16,
    height:100,
    borderRadius: 10,
    marginVertical: 8,
    marginHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 3,
  },
  leftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  icon: {
    marginRight: 12,
  },
  info: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#A3F7BF',
  },
  watchId: {
    fontSize: 14,
    color: '#fff',
    marginTop: 4,
  },
  buttonGroup: {
    flexDirection: 'row',
  },
  iconButton: {
    paddingHorizontal: 8,
  },
});

