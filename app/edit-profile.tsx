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
import { ChevronLeft, User, Lock, Mail, Edit2, AlertTriangle, Target } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import { Text } from '@/components/ui/text';
import { useAuth } from '@/context/auth';
import { useProfile } from '@/hooks/useProfile';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { imageService } from '@/services/imageService';
import { images } from '@/constants/images';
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
  const { getProfile, updateProfile, saveAvatarLocally } = useProfile();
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
    bmi: '',
  });


  const [cropperVisible, setCropperVisible] = useState(false);
  const [pendingImageUri, setPendingImageUri] = useState<string | null>(null);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const data = await getProfile(true);

      if (data) {
        setFields({
          fullName: data.name || '',
          password: '********',
          email: data.email || '',
          phone: '', // Phone not in UserProfile type but keeping UI field
          preferredName: data.preferredName || data.name || '',
          age: data.age?.toString() || '',
          dateOfBirth: '', // Not in UserProfile
          height: data.height?.toString() || '',
          weight: data.weight?.toString() || '',
          heightUnit: 'cm',
          weightUnit: 'kg',
          trainingLevel: data.trainingLevel || 'BEGINNER',
          goal: data.goal || 'STRENGTH',
          preference: data.activityLevel || 'Gym',
          workoutDays: (data.workoutDays || []).map((d: string) => d.charAt(0).toUpperCase() + d.slice(1).toLowerCase()),
          gender: data.gender || 'Male',
          avatar: data.avatar || '',
          bmi: data.bmi?.toString() || '',
        });

      }
    } catch (error: any) {
      console.error('Failed to fetch profile', error);
      // Fallback to auth user
      if (user) {
        setFields((prev) => ({
          ...prev,
          fullName: user.name || '',
          preferredName: user.preferredName || user.name || '',
          email: user.email || '',
          age: user.age?.toString() || '',
          height: user.height?.toString() || '',
          weight: user.weight?.toString() || '',
          gender: user.gender || 'Male',
          goal: (user.goal as any) || 'STRENGTH',
          trainingLevel: (user.trainingLevel as any) || 'BEGINNER',
          workoutDays: ((user as any).workoutDays || []).map((d: string) => d.charAt(0).toUpperCase() + d.slice(1).toLowerCase()),
          avatar: user.avatar || '',
          bmi: (user as any).bmi?.toString() || '',
        }));

      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const gender = fields.gender?.toLowerCase() || '';
    if (gender === 'male' || gender === 'man') {
      if (fields.avatar === 'default_female' || !fields.avatar) {
        setFields((f) => ({ ...f, avatar: 'default_male' }));
      }
    } else if (gender === 'female' || gender === 'woman') {
      if (fields.avatar === 'default_male' || !fields.avatar) {
        setFields((f) => ({ ...f, avatar: 'default_female' }));
      }
    }
  }, [fields.gender]);

  const handleSave = async () => {
    if (saving) return;

    try {
      setSaving(true);
      const payload = {
        name: fields.fullName,
        preferredName: fields.preferredName,
        age: Number(fields.age),
        gender: fields.gender,
        height: Number(fields.height),
        weight: Number(fields.weight),
        goal: fields.goal,
        trainingLevel: fields.trainingLevel,
        activityLevel: fields.preference,
        workoutDays: (fields.workoutDays || []).map((d) => d.toUpperCase()),
        avatar: fields.avatar,
        bmi: Number(fields.bmi),
      };


      await updateProfile(payload);
      await refreshUser();
      Alert.alert('Success', 'Profile updated successfully!');
      router.back();
    } catch (error: any) {
      console.error('Failed to update profile locally', error);
      Alert.alert('Error', 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleSelectAvatar = async (key: string) => {
    try {
      setFields((f) => ({ ...f, avatar: key }));

      // "Bake" the selected preset into local storage for perfect persistence
      const assetSource = images[key as keyof typeof images];
      const localUri = await imageService.saveAssetLocally(assetSource);

      if (user) {
        // Update local DB through hook
        await saveAvatarLocally(user, key, localUri || '');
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
        // Update state and local DB through hook
        setFields((f) => ({ ...f, avatar: '' }));
        await saveAvatarLocally(user, '', localUri);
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
      <Text className="mb-2 px-1 text-base text-foreground">{label}</Text>
      <View className="relative">
        {Icon && (
          <View className="absolute left-4 top-4 z-10">
            <Icon size={20} className="text-muted-foreground" />
          </View>
        )}
        <Input
          className={cn(
            'h-14 rounded-2xl border-border bg-card text-base font-medium',
            Icon && 'pl-12',
            multiline && 'h-auto min-h-[100px] pt-4'
          )}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={isDarkMode ? 'rgba(255, 255, 255, 0.4)' : 'rgba(0, 0, 0, 0.4)'}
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
        'mr-3 h-4 w-4 items-center justify-center rounded-full border',
        selected ? 'border-primary bg-primary' : 'border-primary bg-transparent'
      )}>
      {selected && <View className="h-1.5 w-1.5 rounded-full bg-primary-foreground" />}
    </View>
  );

  const Checkbox = ({ selected }: { selected: boolean }) => (
    <View
      className={cn(
        'mr-3 h-4 w-4 items-center justify-center rounded-sm border',
        selected ? 'border-primary bg-primary' : 'border-primary bg-transparent'
      )}>
      {selected && <View className="h-2 w-2 rounded-sm bg-primary-foreground" />}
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
    <View className="mt-2 flex-row items-center gap-4 px-1">
      <TouchableOpacity onPress={() => onSelect(unit1)} className="flex-row items-center gap-2">
        <View
          className={cn(
            'h-3 w-3 rounded-full border',
            selected === unit1 ? 'border-primary bg-primary' : 'border-primary bg-transparent'
          )}
        />
        <Text className="text-xs text-foreground">{unit1}</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => onSelect(unit2)} className="flex-row items-center gap-2">
        <View
          className={cn(
            'h-3 w-3 rounded-full border',
            selected === unit2 ? 'border-primary bg-primary' : 'border-primary bg-transparent'
          )}
        />
        <Text className="text-xs text-foreground">{unit2}</Text>
      </TouchableOpacity>
    </View>
  );

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator size="large" color="#0070F0" />
        <Text className="mt-4 font-medium text-foreground">Loading profile...</Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background">
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />

      {/* Header */}
      <View className="flex-row items-center px-8 pb-6 pt-14">
        <TouchableOpacity onPress={() => router.back()} className="mr-4">
          <ChevronLeft size={24} className="text-foreground" />
        </TouchableOpacity>
        <Text className="mr-10 flex-1 text-center text-3xl font-extrabold text-foreground">
          Edit
        </Text>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 32,
          paddingBottom: 100,
        }}
        showsVerticalScrollIndicator={false}>
        {/* Profile Picture & Selector */}
        <View className="mb-8 items-center">
          <View className="relative mb-6">
            <View className="h-24 w-24 items-center justify-center overflow-hidden rounded-full border-4 border-primary bg-muted">
              {pickingImage ? (
                <ActivityIndicator color="#0070F0" />
              ) : fields.avatar && images[fields.avatar as keyof typeof images] ? (
                <Image
                  source={images[fields.avatar as keyof typeof images]}
                  style={{ width: '100%', height: '100%' }}
                  resizeMode="contain"
                />
              ) : user?.localAvatar || user?.avatar ? (
                <Image source={{ uri: user.localAvatar || user.avatar }} className="size-full" />
              ) : (
                <User size={48} className="text-foreground" />
              )}
            </View>
            <TouchableOpacity
              onPress={handlePickImage}
              className="absolute -bottom-1 -right-1 h-10 w-10 items-center justify-center rounded-full border-4 border-background bg-primary shadow-xl">
              <Edit2 size={18} className="text-primary-foreground" />
            </TouchableOpacity>
          </View>

          {/* Avatar Selector */}
          <Text className="mb-4 font-bold text-foreground">Choose Avatar</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 12, paddingHorizontal: 4 }}>
            {Object.entries(images)
              .filter(([key]) => {
                const gender = fields.gender?.toLowerCase() || '';
                if (gender === 'male' || gender === 'man') {
                  return key.startsWith('m') || key === 'default_male';
                }
                if (gender === 'female' || gender === 'woman') {
                  return key.startsWith('f') || key === 'default_female';
                }
                return true;
              })
              .map(([key, avatarImg]) => (
                <TouchableOpacity
                  key={key}
                  onPress={() => handleSelectAvatar(key)}
                  className={cn(
                    'h-16 w-16 items-center justify-center rounded-full border-2 border-transparent bg-zinc-900/40',
                    fields.avatar === key && 'border-primary bg-primary/10'
                  )}>
                  <Image
                    source={avatarImg as any}
                    style={{ width: '100%', height: '100%' }}
                    resizeMode="contain"
                  />
                </TouchableOpacity>
              ))}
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
          label="Preferred Name"
          value={fields.preferredName}
          onChangeText={(val: string) => setFields((f) => ({ ...f, preferredName: val }))}
          placeholder="Abe"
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
            <Text className="mb-2 px-1 text-base text-foreground">Gender</Text>
            <View className="flex-row gap-2">
              {['Male', 'Female'].map((g) => (
                <TouchableOpacity
                  key={g}
                  onPress={() => setFields((f) => ({ ...f, gender: g }))}
                  className={cn(
                    'h-14 flex-1 items-center justify-center rounded-2xl border border-border bg-card',
                    fields.gender?.toLowerCase() === g.toLowerCase() && 'border-primary bg-primary'
                  )}>
                  <Text
                    className={cn(
                      'font-semibold',
                      fields.gender?.toLowerCase() === g.toLowerCase()
                        ? 'text-primary-foreground'
                        : 'text-foreground'
                    )}>
                    {g}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>

        {/* Height & Weight */}
        <View className="mb-2 flex-row gap-4">
          <View className="flex-1">
            <Text className="mb-2 px-1 text-base text-foreground">Height</Text>
            <View className="flex-row items-center rounded-2xl border border-border bg-card px-4 py-3.5">
              <TextInput
                className="flex-1 text-base font-medium text-foreground"
                value={fields.height}
                onChangeText={(val: string) => setFields((f) => ({ ...f, height: val }))}
                placeholder="175"
                keyboardType="number-pad"
              />
              <Text className="ml-2 text-muted-foreground">cm</Text>
            </View>
          </View>
          <View className="flex-1">
            <Text className="mb-2 px-1 text-base text-foreground">Weight</Text>
            <View className="flex-row items-center rounded-2xl border border-border bg-card px-4 py-3.5">
              <TextInput
                className="flex-1 text-base font-medium text-foreground"
                value={fields.weight}
                onChangeText={(val: string) => setFields((f) => ({ ...f, weight: val }))}
                placeholder="75"
                keyboardType="number-pad"
              />
              <Text className="ml-2 text-muted-foreground">kg</Text>
            </View>
          </View>
        </View>
        <View className="mb-8" />

        {/* Goal Selection */}
        <View className="mb-10">
          <Text className="mb-4 px-1 text-base font-bold text-foreground">Training Goal</Text>
          <View className="flex-row flex-wrap gap-2">
            {GOALS.map((g) => (
              <TouchableOpacity
                key={g.value}
                onPress={() => setFields((f) => ({ ...f, goal: g.value }))}
                className={cn(
                  'rounded-2xl border border-border bg-card px-4 py-3',
                  fields.goal === g.value && 'border-primary bg-primary'
                )}>
                <Text
                  className={cn(
                    'text-sm font-semibold',
                    fields.goal === g.value ? 'text-primary-foreground' : 'text-foreground'
                  )}>
                  {g.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Training Level */}
        <View className="mb-10">
          <Text className="mb-4 px-1 text-base font-bold text-foreground">Training Level</Text>
          <View className="flex-row flex-wrap gap-2">
            {LEVELS.map((level) => (
              <TouchableOpacity
                key={level.value}
                onPress={() => setFields((f) => ({ ...f, trainingLevel: level.value }))}
                className={cn(
                  'rounded-2xl border border-border bg-card px-4 py-3',
                  fields.trainingLevel === level.value && 'border-primary bg-primary'
                )}>
                <Text
                  className={cn(
                    'text-sm font-semibold',
                    fields.trainingLevel === level.value
                      ? 'text-primary-foreground'
                      : 'text-foreground'
                  )}>
                  {level.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Workout Days */}
        <View className="mb-10">
          <Text className="mb-4 px-1 text-base font-bold text-foreground">Workout Days</Text>
          <View className="flex-row flex-wrap gap-2">
            {days.map((day) => (
              <TouchableOpacity
                key={day}
                onPress={() => toggleDay(day)}
                className={cn(
                  'rounded-2xl border border-border bg-card px-4 py-3',
                  fields.workoutDays.includes(day) && 'border-primary bg-primary'
                )}>
                <Text
                  className={cn(
                    'text-sm font-semibold',
                    fields.workoutDays.includes(day) ? 'text-primary-foreground' : 'text-foreground'
                  )}>
                  {day}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Warning Message */}
        <View className="mb-10 flex-row items-start rounded-2xl border border-destructive/20 bg-destructive/10 px-4 py-5">
          <AlertTriangle size={20} className="mr-4 mt-1 text-destructive" />
          <View className="flex-1">
            <Text className="mb-1 text-base font-bold text-foreground">Important:</Text>
            <Text className="text-sm leading-5 text-muted-foreground">
              Updating your profile will adjust your workout programs goals and recommendations.
              Future plans will reset.
            </Text>
          </View>
        </View>

        {/* Buttons */}
        <View className="flex-row gap-4">
          <TouchableOpacity
            onPress={() => router.back()}
            className="h-14 flex-1 items-center justify-center rounded-2xl border border-border bg-card shadow-sm">
            <Text className="text-lg font-bold text-foreground">Cancel</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleSave}
            disabled={saving || loading}
            className={cn(
              'h-14 flex-1 items-center justify-center rounded-2xl bg-primary shadow-md',
              (saving || loading) && 'opacity-50'
            )}>
            <Text className="text-lg font-extrabold text-primary-foreground">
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
