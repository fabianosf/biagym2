import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuthStore } from '@/store/authStore';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { Colors } from '@/constants';
import type { User } from '@/types';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

export const ProfileScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const user = useAuthStore(state => state.user);
  const logout = useAuthStore(state => state.logout);
  const updateUser = useAuthStore(state => state.updateUser);
  
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    first_name: user?.first_name || '',
    last_name: user?.last_name || '',
    phone: user?.phone || '',
    weight: user?.weight?.toString() || '',
    height: user?.height?.toString() || '',
    fitness_goal: user?.fitness_goal || '',
  });

  const handleSave = async () => {
    try {
      await updateUser({
        first_name: formData.first_name,
        last_name: formData.last_name,
        phone: formData.phone || undefined,
        weight: formData.weight ? parseFloat(formData.weight) : undefined,
        height: formData.height ? parseFloat(formData.height) : undefined,
        fitness_goal: formData.fitness_goal || undefined,
      });
      setIsEditing(false);
      Alert.alert('Sucesso', 'Perfil atualizado com sucesso!');
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível atualizar o perfil');
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Sair da Conta',
      'Tem certeza que deseja sair?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Sair',
          style: 'destructive',
          onPress: async () => {
            await logout();
            navigation.reset({
              index: 0,
              routes: [{ name: 'login' }],
            });
          },
        },
      ]
    );
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pt-BR');
  };

  if (!user) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <Text>Carregando perfil...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={[styles.container, { paddingTop: insets.top }]} showsVerticalScrollIndicator={false}>
      {/* Header with Avatar */}
      <View style={styles.header}>
        <LinearGradient 
          colors={[Colors.primary[600], Colors.primary[700]]} 
          style={styles.headerGradient}
        >
          <View style={styles.avatarContainer}>
            {user.avatar_url ? (
              <Image source={{ uri: user.avatar_url }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Text style={styles.avatarText}>
                  {user.first_name?.[0] || user.email[0].toUpperCase()}
                </Text>
              </View>
            )}
            <TouchableOpacity style={styles.editAvatarButton}>
              <Ionicons name="camera" size={20} color={Colors.white} />
            </TouchableOpacity>
          </View>
          
          <Text style={styles.userName}>{[user.first_name, user.last_name].filter(Boolean).join(' ')}</Text>
          <Text style={styles.userEmail}>{user.email}</Text>
          
          <View style={styles.statusBadge}>
            <View style={[
              styles.statusDot,
              { backgroundColor: user.status === 'active' ? Colors.green[500] : Colors.gray[400] }
            ]} />
            <Text style={styles.statusText}>
              {user.status === 'active' ? 'Conta Ativa' : 
               user.status === 'pending' ? 'Aguardando Aprovação' : 'Bloqueada'}
            </Text>
          </View>
        </LinearGradient>
      </View>

      {/* Edit Toggle */}
      {!isEditing && (
        <TouchableOpacity 
          style={styles.editButton}
          onPress={() => setIsEditing(true)}
        >
          <Ionicons name="create-outline" size={20} color={Colors.primary[600]} />
          <Text style={styles.editButtonText}>Editar Perfil</Text>
        </TouchableOpacity>
      )}

      {/* Profile Form */}
      <View style={styles.content}>
        {isEditing ? (
          <View style={styles.form}>
            <Input
              label="Nome"
              value={formData.first_name}
              onChangeText={(text) => setFormData({ ...formData, first_name: text })}
              style={styles.input}
            />
            <Input
              label="Sobrenome"
              value={formData.last_name}
              onChangeText={(text) => setFormData({ ...formData, last_name: text })}
              style={styles.input}
            />
            <Input
              label="Telefone"
              value={formData.phone}
              onChangeText={(text) => setFormData({ ...formData, phone: text })}
              keyboardType="phone-pad"
              style={styles.input}
            />
            <Input
              label="Peso (kg)"
              value={formData.weight}
              onChangeText={(text) => setFormData({ ...formData, weight: text })}
              keyboardType="numeric"
              style={styles.input}
            />
            <Input
              label="Altura (cm)"
              value={formData.height}
              onChangeText={(text) => setFormData({ ...formData, height: text })}
              keyboardType="numeric"
              style={styles.input}
            />
            <Input
              label="Objetivo Fitness"
              value={formData.fitness_goal}
              onChangeText={(text) => setFormData({ ...formData, fitness_goal: text })}
              style={styles.input}
            />
            
            <View style={styles.formButtons}>
              <Button
                title="Cancelar"
                onPress={() => setIsEditing(false)}
                variant="outline"
                style={styles.formButton}
              />
              <Button
                title="Salvar"
                onPress={handleSave}
                style={styles.formButton}
              />
            </View>
          </View>
        ) : (
          <View style={styles.info}>
            <View style={styles.infoGroup}>
              <Text style={styles.infoLabel}>Nome Completo</Text>
              <Text style={styles.infoValue}>{[user.first_name, user.last_name].filter(Boolean).join(' ')}</Text>
            </View>

            <View style={styles.infoGroup}>
              <Text style={styles.infoLabel}>E-mail</Text>
              <Text style={styles.infoValue}>{user.email}</Text>
            </View>

            {user.phone && (
              <View style={styles.infoGroup}>
                <Text style={styles.infoLabel}>Telefone</Text>
                <Text style={styles.infoValue}>{user.phone}</Text>
              </View>
            )}

            {user.birth_date && (
              <View style={styles.infoGroup}>
                <Text style={styles.infoLabel}>Data de Nascimento</Text>
                <Text style={styles.infoValue}>{formatDate(user.birth_date)}</Text>
              </View>
            )}

            {user.weight && (
              <View style={styles.infoGroup}>
                <Text style={styles.infoLabel}>Peso</Text>
                <Text style={styles.infoValue}>{user.weight} kg</Text>
              </View>
            )}

            {user.height && (
              <View style={styles.infoGroup}>
                <Text style={styles.infoLabel}>Altura</Text>
                <Text style={styles.infoValue}>{user.height} cm</Text>
              </View>
            )}

            {user.fitness_goal && (
              <View style={styles.infoGroup}>
                <Text style={styles.infoLabel}>Objetivo</Text>
                <Text style={styles.infoValue}>{user.fitness_goal}</Text>
              </View>
            )}

            <View style={styles.infoGroup}>
              <Text style={styles.infoLabel}>Membro desde</Text>
              <Text style={styles.infoValue}>{formatDate(user.created_at)}</Text>
            </View>
          </View>
        )}

        {/* Streak Info */}
        <View style={styles.streakCard}>
          <Ionicons name="flame" size={32} color={Colors.primary[500]} />
          <View style={styles.streakContent}>
            <Text style={styles.streakTitle}>Sequência Atual</Text>
            <Text style={styles.streakText}>
              {user.current_streak} {user.current_streak === 1 ? 'dia' : 'dias'} consecutivos
            </Text>
            <Text style={styles.strekSubtitle}>
              Recorde: {user.longest_streak} {user.longest_streak === 1 ? 'dia' : 'dias'}
            </Text>
          </View>
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => navigation.navigate('settings')}
          >
            <Ionicons name="settings-outline" size={24} color={Colors.gray[700]} />
            <Text style={styles.actionButtonText}>Configurações</Text>
            <Ionicons name="chevron-forward" size={24} color={Colors.gray[400]} />
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => navigation.navigate('notifications')}
          >
            <Ionicons name="notifications-outline" size={24} color={Colors.gray[700]} />
            <Text style={styles.actionButtonText}>Notificações</Text>
            <Ionicons name="chevron-forward" size={24} color={Colors.gray[400]} />
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.actionButton, styles.logoutButton]}
            onPress={handleLogout}
          >
            <Ionicons name="log-out-outline" size={24} color={Colors.primary[600]} />
            <Text style={[styles.actionButtonText, styles.logoutButtonText]}>Sair da Conta</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.gray[50],
  },
  header: {
    paddingBottom: 40,
  },
  headerGradient: {
    paddingHorizontal: 20,
    paddingTop: 40,
    paddingBottom: 40,
    alignItems: 'center',
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 16,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  avatarPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: Colors.white,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 36,
    fontWeight: '700',
    color: Colors.primary[600],
  },
  editAvatarButton: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primary[600],
    justifyContent: 'center',
    alignItems: 'center',
  },
  userName: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.white,
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: Colors.gray[200],
    marginBottom: 16,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  statusText: {
    fontSize: 12,
    color: Colors.white,
    fontWeight: '600',
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    margin: 20,
    backgroundColor: Colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.primary[200],
    gap: 8,
  },
  editButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.primary[600],
  },
  content: {
    paddingHorizontal: 20,
  },
  form: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: 20,
  },
  input: {
    marginBottom: 16,
  },
  formButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  formButton: {
    flex: 1,
  },
  info: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: 20,
  },
  infoGroup: {
    marginBottom: 20,
  },
  infoLabel: {
    fontSize: 12,
    color: Colors.gray[500],
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  infoValue: {
    fontSize: 16,
    color: Colors.gray[900],
    fontWeight: '500',
  },
  streakCard: {
    flexDirection: 'row',
    backgroundColor: Colors.primary[50],
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginVertical: 20,
  },
  streakContent: {
    flex: 1,
    marginLeft: 16,
  },
  streakTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.gray[900],
    marginBottom: 4,
  },
  streakText: {
    fontSize: 14,
    color: Colors.gray[600],
    marginBottom: 2,
  },
  strekSubtitle: {
    fontSize: 12,
    color: Colors.gray[500],
  },
  actions: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 20,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray[100],
  },
  actionButtonText: {
    flex: 1,
    fontSize: 16,
    color: Colors.gray[700],
    marginLeft: 12,
  },
  logoutButton: {
    borderBottomWidth: 0,
  },
  logoutButtonText: {
    color: Colors.primary[600],
    fontWeight: '600',
  },
});