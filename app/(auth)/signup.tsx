import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { Link, Stack } from 'expo-router';
import * as React from 'react';
import { View, Alert } from 'react-native';
import { useAuth } from '@/context/auth';

export default function SignUpScreen() {
  const [name, setName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const [nameError, setNameError] = React.useState('');
  const [emailError, setEmailError] = React.useState('');
  const [passwordError, setPasswordError] = React.useState('');
  const [isEmailValidating, setIsEmailValidating] = React.useState(false);

  const { signUp, checkEmailAvailability } = useAuth();

  // Debounced email uniqueness check
  React.useEffect(() => {
    if (!email) {
      setEmailError('');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setEmailError('Please enter a valid email address');
      return;
    }

    const timer = setTimeout(async () => {
      setIsEmailValidating(true);
      const isAvailable = await checkEmailAvailability(email);
      setIsEmailValidating(false);

      if (!isAvailable) {
        setEmailError('This email is already registered');
      } else {
        setEmailError('');
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [email]);

  const validate = () => {
    let isValid = true;

    if (!name.trim()) {
      setNameError('Full name is required');
      isValid = false;
    } else {
      setNameError('');
    }

    if (!email) {
      setEmailError('Email is required');
      isValid = false;
    } else if (emailError && emailError !== 'Checking availability...') {
      isValid = false;
    }

    if (password.length < 6) {
      setPasswordError('Password must be at least 6 characters');
      isValid = false;
    } else {
      setPasswordError('');
    }

    return isValid;
  };

  const handleSignUp = async () => {
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      await signUp(name, email, password);
    } catch (error: any) {
      if (error.response?.status === 409) {
        setEmailError('This email is already registered');
      } else {
        Alert.alert(
          'Registration Failed',
          error.response?.data?.message || 'Could not create account'
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const isFormValid = name && email && password && !emailError && !passwordError && !nameError && !isEmailValidating;

  return (
    <View className="flex-1 justify-center bg-background p-6">
      <Stack.Screen options={{ title: 'Sign Up', headerShown: false }} />

      <View className="gap-y-4">
        <View className="gap-y-2">
          <Text className="text-3xl font-bold tracking-tight">Create an account</Text>
          <Text className="text-muted-foreground">
            Enter your details below to create your account
          </Text>
        </View>

        <View className="gap-y-4 pt-4">
          <View className="gap-y-1">
            <Text className="text-sm font-medium">Full Name</Text>
            <Input
              placeholder="John Doe"
              value={name}
              onChangeText={(text) => {
                setName(text);
                if (text) setNameError('');
              }}
              editable={!isSubmitting}
              className={nameError ? 'border-red-500' : ''}
            />
            {nameError ? <Text className="text-xs text-red-500 mt-1">{nameError}</Text> : null}
          </View>

          <View className="gap-y-1">
            <Text className="text-sm font-medium">Email</Text>
            <View>
              <Input
                placeholder="name@example.com"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                editable={!isSubmitting}
                className={emailError ? 'border-red-500' : ''}
              />
              {isEmailValidating && (
                <View className="absolute right-3 top-3">
                  <Text className="text-[10px] text-blue-500 font-bold uppercase tracking-widest">Checking...</Text>
                </View>
              )}
            </View>
            {emailError ? <Text className="text-xs text-red-500 mt-1">{emailError}</Text> : null}
          </View>

          <View className="gap-y-1">
            <Text className="text-sm font-medium">Password</Text>
            <Input
              placeholder="Create a password (min 6 chars)"
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (text.length >= 6) setPasswordError('');
              }}
              secureTextEntry
              editable={!isSubmitting}
              className={passwordError ? 'border-red-500' : ''}
            />
            {passwordError ? <Text className="text-xs text-red-500 mt-1">{passwordError}</Text> : null}
          </View>

          <Button
            className="mt-2"
            onPress={handleSignUp}
            disabled={isSubmitting || !isFormValid}
          >
            <Text>{isSubmitting ? 'Creating account...' : 'Sign Up'}</Text>
          </Button>

          <View className="flex-row justify-center gap-x-1">
            <Text className="text-muted-foreground">Already have an account?</Text>
            <Link href="/signin" asChild>
              <Text className="font-semibold text-primary">Sign in</Text>
            </Link>
          </View>
        </View>
      </View>
    </View>
  );
}
