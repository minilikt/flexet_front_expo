import { Text } from '@/components/ui/text';
import { View } from 'react-native';

export default function HomeScreen() {
    return (
        <View className="flex-1 items-center justify-center bg-background p-6">
            <View className="items-center gap-y-2">
                <Text className="text-4xl font-bold text-center">Home</Text>
                <Text className="text-muted-foreground text-center">
                    Welcome to your personal dashboard. Here you can track your progress and manage your activities.
                </Text>
            </View>
        </View>
    );
}
