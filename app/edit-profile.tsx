import React, { useEffect, useState } from 'react';
import {
  View,
  ScrollView,
  Alert,
  TouchableOpacity,
  TextInput,
  StatusBar,
  Image,
  ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import {
  ChevronLeft,
  User,
  Lock,
  Mail,
  Edit2,
  AlertTriangle,
  Target,
} from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import { Text } from '@/components/ui/text';
import { useAuth } from '@/context/auth';
import api from '@/lib/api';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { imageService } from '@/services/imageService';
import { images } from '@/constants/images';
import { useSQLiteContext } from 'expo-sqlite';
import { localDbService } from '@/services/localDbService';
import { ImageCropper } from '@/components/ImageCropper';

type UnitType = 'cm' | 'inch' | 'kg' | 'lbm';

const GOALS = [
  { label: 'Strength', value: 'STRENGTH' },
  { label: 'Hypertrophy', value: 'HYPERTROPHY' },
  { label: 'Endurance', value: 'ENDURANCE' },
  { label: 'Maintenance', value: 'MAINTENANCE' },
  { label: 'Weight Loss', value: 'WEIGHT_LOSS' },
];

const LEVELS = [
  { label: 'Beginner', value: 'BEGINNER' },
  { label: 'Intermediate', value: 'INTERMEDIATE' },
  { label: 'Advanced', value: 'ADVANCED' },
];

export default function ProfileEditScreen() {
  const { user, refreshUser } = useAuth();
  const db = useSQLiteContext();
  const { colorScheme } = useColorScheme();
  const isDarkMode = colorScheme === 'dark';

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pickingImage, setPickingImage] = useState(false);

  const [fields, setFields] = useState({
    fullName: '',
    password: '',
    email: '',
    phone: '',
    preferredName: '',
    age: '',
    dateOfBirth: '',
    height: '',
    weight: '',
    heightUnit: 'cm' as UnitType,
    weightUnit: 'kg' as UnitType,
    trainingLevel: 'BEGINNER',
    goal: 'STRENGTH',
    preference: 'Gym',
    workoutDays: [] as string[],
    gender: 'Male',
    avatar: '',
  });

  const [cropperVisible, setCropperVisible] = useState(false);
  const [pendingImageUri, setPendingImageUri] = useState<string | null>(null);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const response = await api.get('/users/profile');
      const data = response.data.data.user;

      if (data) {
        setFields({
          fullName: data.name || '',
          password: '********',
          email: data.email || '',
          phone: data.phone || '', // Note: phone isn't in schema but keeping for UI
          preferredName: data.name || '',
          age: data.age?.toString() || '',
          dateOfBirth: data.dateOfBirth || '', // Note: dob isn't in schema
          height: data.height?.toString() || '',
          weight: data.weight?.toString() || '',
          heightUnit: 'cm',
          weightUnit: 'kg',
          trainingLevel: data.trainingLevel || 'BEGINNER',
          goal: data.goal || 'STRENGTH',
          preference: data.activityLevel || 'Gym', // Mapping activityLevel to preference
          workoutDays: data.workoutDays || [],
          gender: data.gender || 'Male',
          avatar: data.avatar || '',
        });
      }
    } catch (error: any) {
      console.error('Failed to fetch profile', error);
      // Fallback to auth user
      if (user) {
        setFields((prev) => ({
          ...prev,
          fullName: user.name || '',
          email: user.email || '',
          age: user.age?.toString() || '',
          height: user.height?.toString() || '',
          weight: user.weight?.toString() || '',
          gender: user.gender || 'Male',
          goal: (user.goal as any) || 'STRENGTH',
          trainingLevel: (user.trainingLevel as any) || 'BEGINNER',
          avatar: user.avatar || '',
        }));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (fields.gender === 'Male' && (fields.avatar === 'default_female' || !fields.avatar)) {
      setFields(f => ({ ...f, avatar: 'default_male' }));
    } else if (fields.gender === 'Female' && (fields.avatar === 'default_male' || !fields.avatar)) {
      setFields(f => ({ ...f, avatar: 'default_female' }));
    }
  }, [fields.gender]);

  const handleSave = async () => {
    if (saving) return;

    try {
      setSaving(true);
      const payload = {
        name: fields.fullName,
        age: Number(fields.age),
        gender: fields.gender,
        height: Number(fields.height),
        weight: Number(fields.weight),
        goal: fields.goal,
        trainingLevel: fields.trainingLevel,
        activityLevel: fields.preference,
        workoutDays: fields.workoutDays,
        avatar: fields.avatar,
        // These fields are in controller but maybe not required/supported yet
        // goalWeight, equipment, sleepHours, waterIntake
      };

      await api.put('/users/profile', payload);
      await refreshUser();
      Alert.alert('Success', 'Profile updated successfully!');
      router.back();
    } catch (error: any) {
      console.error('Failed to update profile', error);
      Alert.alert('Error', error.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleSelectAvatar = async (key: string) => {
    try {
      setFields((f) => ({ ...f, avatar: key }));
      if (user) {
        // Update local DB instantly
        const updatedUser = { ...user, avatar: key, localAvatar: undefined };
        await localDbService.saveUserProfile(db, updatedUser);
        await refreshUser();
      }
    } catch (error) {
      console.error('Failed to select avatar', error);
    }
  };

  const toggleDay = (day: string) => {
    setFields((prev) => ({
      ...prev,
      workoutDays: prev.workoutDays.includes(day)
        ? prev.workoutDays.filter((d) => d !== day)
        : [...prev.workoutDays, day],
    }));
  };

  const handlePickImage = async () => {
    try {
      setPickingImage(true);
      const uri = await imageService.pickImage();
      if (uri) {
        setPendingImageUri(uri);
        setCropperVisible(true);
      }
    } catch (error) {
      console.error('Failed to pick image', error);
      Alert.alert('Error', 'Failed to select image');
    } finally {
      setPickingImage(false);
    }
  };

  const handleCropComplete = async (croppedUri: string) => {
    try {
      setCropperVisible(false);
      setPickingImage(true);
      const localUri = await imageService.saveImageLocally(croppedUri);
      if (localUri && user) {
        // Update state and local DB instantly
        setFields((f) => ({ ...f, avatar: '' }));
        const updatedUser = { ...user, localAvatar: localUri, avatar: '' };
        await localDbService.saveUserProfile(db, updatedUser);
        await refreshUser();
        Alert.alert('Success', 'Profile photo updated!');
      }
    } catch (error) {
      console.error('Failed to save cropped image', error);
      Alert.alert('Error', 'Failed to save cropped photo');
    } finally {
      setPickingImage(false);
      setPendingImageUri(null);
    }
  };

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  const ThemeInput = ({
    label,
    value,
    onChangeText,
    placeholder,
    icon: Icon,
    keyboardType = 'default',
    secureTextEntry = false,
    editable = true,
    multiline = false,
  }: any) => (
    <View className="mb-8">
      <Text className="text-foreground text-base mb-2 px-1">{label}</Text>
      <View className="relative">
        {Icon && (
          <View className="absolute left-4 top-4 z-10">
            <Icon size={20} className="text-muted-foreground" />
          </View>
        )}
        <Input
          className={cn(
            "rounded-2xl h-14 bg-card border-border text-base font-medium",
            Icon && "pl-12",
            multiline && "h-auto min-h-[100px] pt-4"
          )}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={isDarkMode ? "rgba(255, 255, 255, 0.4)" : "rgba(0, 0, 0, 0.4)"}
          keyboardType={keyboardType}
          secureTextEntry={secureTextEntry}
          editable={editable}
          multiline={multiline}
          textAlignVertical={multiline ? 'top' : 'center'}
        />
      </View>
    </View>
  );

  const RadioButton = ({ selected }: { selected: boolean }) => (
    <View
      className={cn(
        "w-4 h-4 rounded-full border items-center justify-center mr-3",
        selected ? "bg-primary border-primary" : "border-primary bg-transparent"
      )}
    >
      {selected && <View className="w-1.5 h-1.5 rounded-full bg-primary-foreground" />}
    </View>
  );

  const Checkbox = ({ selected }: { selected: boolean }) => (
    <View
      className={cn(
        "w-4 h-4 rounded-sm border items-center justify-center mr-3",
        selected ? "bg-primary border-primary" : "border-primary bg-transparent"
      )}
    >
      {selected && <View className="w-2 h-2 rounded-sm bg-primary-foreground" />}
    </View>
  );

  const UnitToggle = ({
    unit1,
    unit2,
    selected,
    onSelect,
  }: {
    unit1: UnitType;
    unit2: UnitType;
    selected: UnitType;
    onSelect: (unit: UnitType) => void;
  }) => (
    <View className="flex-row items-center gap-4 mt-2 px-1">
      <TouchableOpacity onPress={() => onSelect(unit1)} className="flex-row items-center gap-2">
        <View className={cn("w-3 h-3 rounded-full border", selected === unit1 ? "bg-primary border-primary" : "border-primary bg-transparent")} />
        <Text className="text-foreground text-xs">{unit1}</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => onSelect(unit2)} className="flex-row items-center gap-2">
        <View className={cn("w-3 h-3 rounded-full border", selected === unit2 ? "bg-primary border-primary" : "border-primary bg-transparent")} />
        <Text className="text-foreground text-xs">{unit2}</Text>
      </TouchableOpacity>
    </View>
  );

  if (loading) {
    return (
      <View className="flex-1 bg-background items-center justify-center">
        <ActivityIndicator size="large" color="#0070F0" />
        <Text className="text-foreground mt-4 font-medium">Loading profile...</Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background">
      <StatusBar barStyle={isDarkMode ? "light-content" : "dark-content"} />

      {/* Header */}
      <View className="flex-row items-center px-8 pt-14 pb-6">
        <TouchableOpacity onPress={() => router.back()} className="mr-4">
          <ChevronLeft size={24} className="text-foreground" />
        </TouchableOpacity>
        <Text className="flex-1 text-center text-3xl font-extrabold text-foreground mr-10">
          Edit
        </Text>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 32,
          paddingBottom: 100,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile Picture & Selector */}
        <View className="items-center mb-8">
          <View className="relative mb-6">
            <View className="w-24 h-24 rounded-full bg-muted border-4 border-primary items-center justify-center overflow-hidden">
              {pickingImage ? (
                <ActivityIndicator color="#0070F0" />
              ) : fields.avatar && images[fields.avatar as keyof typeof images] ? (
                <Image
                  source={images[fields.avatar as keyof typeof images]}
                  style={{ width: '80%', height: '80%' }}
                  resizeMode="contain"
                />
              ) : user?.localAvatar || user?.avatar ? (
                <Image source={{ uri: user.localAvatar || user.avatar }} className="w-full h-full" />
              ) : (
                <User size={48} className="text-foreground" />
              )}
            </View>
            <TouchableOpacity
              onPress={handlePickImage}
              className="absolute -bottom-1 -right-1 w-10 h-10 rounded-full bg-primary items-center justify-center shadow-xl border-4 border-background"
            >
              <Edit2 size={18} className="text-primary-foreground" />
            </TouchableOpacity>
          </View>

          {/* Avatar Selector */}
          <Text className="text-foreground font-bold mb-4">Choose Avatar</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 12, paddingHorizontal: 4 }}
          >
            {Object.entries(images)
              .filter(([key]) => {
                if (fields.gender === 'Male') return key.startsWith('m') || key === 'default_male';
                if (fields.gender === 'Female') return key.startsWith('f') || key === 'default_female';
                return true;
              })
              .map(([key, avatarImg]) => (
                <TouchableOpacity
                  key={key}
                  onPress={() => handleSelectAvatar(key)}
                  className={cn(
                    "w-16 h-16 rounded-full items-center justify-center border-2 border-transparent bg-zinc-900/40",
                    fields.avatar === key && "border-primary bg-primary/10"
                  )}
                >
                  <Image
                    source={avatarImg}
                    style={{ width: '70%', height: '70%' }}
                    resizeMode="contain"
                  />
                </TouchableOpacity>
              ))
            }
          </ScrollView>
        </View>

        {/* Form Fields */}
        <ThemeInput
          label="Full Name"
          value={fields.fullName}
          onChangeText={(val: string) => setFields((f) => ({ ...f, fullName: val }))}
          placeholder="Abebe Kebede"
          icon={User}
        />

        <ThemeInput
          label="Email"
          value={fields.email}
          onChangeText={(val: string) => setFields((f) => ({ ...f, email: val }))}
          placeholder="email@example.com"
          icon={Mail}
          keyboardType="email-address"
          editable={false}
        />

        <View className="flex-row gap-4">
          <View className="flex-1">
            <ThemeInput
              label="Age"
              value={fields.age}
              onChangeText={(val: string) => setFields((f) => ({ ...f, age: val }))}
              placeholder="25"
              icon={User}
              keyboardType="number-pad"
            />
          </View>
          <View className="flex-1">
            <ThemeInput
              label="Gender"
              value={fields.gender}
              onChangeText={(val: string) => setFields((f) => ({ ...f, gender: val }))}
              placeholder="Male"
              icon={User}
            />
          </View>
        </View>

        {/* Height & Weight */}
        <View className="flex-row gap-4 mb-2">
          <View className="flex-1">
            <Text className="text-foreground text-base mb-2 px-1">Height</Text>
            <View className="flex-row items-center px-4 py-3.5 rounded-2xl bg-card border border-border">
              <TextInput
                className="flex-1 text-foreground text-base font-medium"
                value={fields.height}
                onChangeText={(val: string) => setFields((f) => ({ ...f, height: val }))}
                placeholder="175"
                keyboardType="number-pad"
              />
              <Text className="text-muted-foreground ml-2">cm</Text>
            </View>
          </View>
          <View className="flex-1">
            <Text className="text-foreground text-base mb-2 px-1">Weight</Text>
            <View className="flex-row items-center px-4 py-3.5 rounded-2xl bg-card border border-border">
              <TextInput
                className="flex-1 text-foreground text-base font-medium"
                value={fields.weight}
                onChangeText={(val: string) => setFields((f) => ({ ...f, weight: val }))}
                placeholder="75"
                keyboardType="number-pad"
              />
              <Text className="text-muted-foreground ml-2">kg</Text>
            </View>
          </View>
        </View>
        <View className="mb-8" />

        {/* Goal Selection */}
        <View className="mb-10">
          <Text className="text-foreground text-base font-bold mb-4 px-1">Training Goal</Text>
          <View className="flex-row flex-wrap gap-2">
            {GOALS.map((g) => (
              <TouchableOpacity
                key={g.value}
                onPress={() => setFields(f => ({ ...f, goal: g.value }))}
                className={cn(
                  "px-4 py-3 rounded-2xl border border-border bg-card",
                  fields.goal === g.value && "bg-primary border-primary"
                )}
              >
                <Text className={cn("text-sm font-semibold", fields.goal === g.value ? "text-primary-foreground" : "text-foreground")}>
                  {g.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Training Level */}
        <View className="mb-10">
          <Text className="text-foreground text-base font-bold mb-4 px-1">Training Level</Text>
          <View className="flex-row flex-wrap gap-2">
            {LEVELS.map((level) => (
              <TouchableOpacity
                key={level.value}
                onPress={() => setFields((f) => ({ ...f, trainingLevel: level.value }))}
                className={cn(
                  "px-4 py-3 rounded-2xl border border-border bg-card",
                  fields.trainingLevel === level.value && "bg-primary border-primary"
                )}
              >
                <Text className={cn("text-sm font-semibold", fields.trainingLevel === level.value ? "text-primary-foreground" : "text-foreground")}>
                  {level.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Workout Days */}
        <View className="mb-10">
          <Text className="text-foreground text-base font-bold mb-4 px-1">Workout Days</Text>
          <View className="flex-row flex-wrap gap-2">
            {days.map((day) => (
              <TouchableOpacity
                key={day}
                onPress={() => toggleDay(day)}
                className={cn(
                  "px-4 py-3 rounded-2xl border border-border bg-card",
                  fields.workoutDays.includes(day) && "bg-primary border-primary"
                )}
              >
                <Text className={cn("text-sm font-semibold", fields.workoutDays.includes(day) ? "text-primary-foreground" : "text-foreground")}>
                  {day}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Warning Message */}
        <View className="flex-row items-start px-4 py-5 rounded-2xl bg-destructive/10 border border-destructive/20 mb-10">
          <AlertTriangle size={20} className="text-destructive mr-4 mt-1" />
          <View className="flex-1">
            <Text className="text-foreground font-bold text-base mb-1">Important:</Text>
            <Text className="text-muted-foreground text-sm leading-5">
              Updating your profile will adjust your workout programs goals and recommendations. Future plans will reset.
            </Text>
          </View>
        </View>

        {/* Buttons */}
        <View className="flex-row gap-4">
          <TouchableOpacity
            onPress={() => router.back()}
            className="flex-1 h-14 rounded-2xl items-center justify-center border border-border bg-card shadow-sm"
          >
            <Text className="text-foreground font-bold text-lg">Cancel</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleSave}
            disabled={saving || loading}
            className={cn(
              "flex-1 h-14 rounded-2xl items-center justify-center bg-primary shadow-md",
              (saving || loading) && "opacity-50"
            )}
          >
            <Text className="text-primary-foreground font-extrabold text-lg">
              {saving ? 'Saving...' : 'Change'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <ImageCropper
        isVisible={cropperVisible}
        imageUri={pendingImageUri}
        onCancel={() => {
          setCropperVisible(false);
          setPendingImageUri(null);
        }}
        onCropComplete={handleCropComplete}
      />
    </View>
  );
}
