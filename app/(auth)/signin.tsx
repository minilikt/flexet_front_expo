import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { Link, Stack } from 'expo-router';
import * as React from 'react';
import { View } from 'react-native';

export default function SignInScreen() {
    const [email, setEmail] = React.useState('');
    const [password, setPassword] = React.useState('');

    return (
        <View className="flex-1 justify-center p-6 bg-background">
            <Stack.Screen options={{ title: 'Sign In', headerShown: false }} />

            <View className="gap-y-4">
                <View className="gap-y-2">
                    <Text className="text-3xl font-bold tracking-tight">Welcome back</Text>
                    <Text className="text-muted-foreground">
                        Enter your email and password to sign in to your account
                    </Text>
                </View>

                <View className="gap-y-4 pt-4">
                    <View className="gap-y-2">
                        <Text className="text-sm font-medium">Email</Text>
                        <Input
                            placeholder="name@example.com"
                            value={email}
                            onChangeText={setEmail}
                            keyboardType="email-address"
                            autoCapitalize="none"
                        />
                    </View>

                    <View className="gap-y-2">
                        <Text className="text-sm font-medium">Password</Text>
                        <Input
                            placeholder="Enter your password"
                            value={password}
                            onChangeText={setPassword}
                            secureTextEntry
                        />
                    </View>

                    <Button className="mt-2">
                        <Text>Sign In</Text>
                    </Button>

                    <View className="flex-row justify-center gap-x-1">
                        <Text className="text-muted-foreground">Don't have an account?</Text>
                        <Link href="/signup" asChild>
                            <Text className="font-semibold text-primary">Sign up</Text>
                        </Link>
                    </View>
                </View>
            </View>
        </View>
    );
}
