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
    const { signUp } = useAuth();

    const handleSignUp = async () => {
        if (!email || !password) return;
        setIsSubmitting(true);
        try {
            await signUp(email, password);
        } catch (error: any) {
            Alert.alert('Registration Failed', error.response?.data?.message || 'Could not create account');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <View className="flex-1 justify-center p-6 bg-background">
            <Stack.Screen options={{ title: 'Sign Up', headerShown: false }} />

            <View className="gap-y-4">
                <View className="gap-y-2">
                    <Text className="text-3xl font-bold tracking-tight">Create an account</Text>
                    <Text className="text-muted-foreground">
                        Enter your details below to create your account
                    </Text>
                </View>

                <View className="gap-y-4 pt-4">
                    <View className="gap-y-2">
                        <Text className="text-sm font-medium">Full Name</Text>
                        <Input
                            placeholder="John Doe"
                            value={name}
                            onChangeText={setName}
                            editable={!isSubmitting}
                        />
                    </View>

                    <View className="gap-y-2">
                        <Text className="text-sm font-medium">Email</Text>
                        <Input
                            placeholder="name@example.com"
                            value={email}
                            onChangeText={setEmail}
                            keyboardType="email-address"
                            autoCapitalize="none"
                            editable={!isSubmitting}
                        />
                    </View>

                    <View className="gap-y-2">
                        <Text className="text-sm font-medium">Password</Text>
                        <Input
                            placeholder="Create a password"
                            value={password}
                            onChangeText={setPassword}
                            secureTextEntry
                            editable={!isSubmitting}
                        />
                    </View>

                    <Button className="mt-2" onPress={handleSignUp} disabled={isSubmitting}>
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
