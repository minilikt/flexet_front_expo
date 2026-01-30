import { Text } from '@/components/ui/text';
import { View } from 'react-native';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/auth';

export default function SettingsScreen() {
    const { signOut, user } = useAuth();

    return (
        <View className="flex-1 bg-background p-6">
            <View className="gap-y-6">
                <View className="gap-y-2">
                    <Text className="text-2xl font-bold">Account Settings</Text>
                    <Text className="text-muted-foreground">
                        {user ? `Logged in as ${user.email}` : 'Manage your profile, notifications, and security settings.'}
                    </Text>
                </View>

                <View className="gap-y-4">
                    <View className="p-4 bg-muted/50 rounded-xl border border-border">
                        <Text className="font-medium text-lg">Profile Details</Text>
                        <Text className="text-muted-foreground text-sm mt-1">Change your name, email, and avatar.</Text>
                    </View>

                    <View className="p-4 bg-muted/50 rounded-xl border border-border">
                        <Text className="font-medium text-lg">Notifications</Text>
                        <Text className="text-muted-foreground text-sm mt-1">Configure how you receive updates.</Text>
                    </View>

                    <Button variant="destructive" onPress={signOut}>
                        <Text>Sign Out</Text>
                    </Button>
                </View>
            </View>
        </View>
    );
}
