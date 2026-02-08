import { Tabs } from 'expo-router';
import { ChartBar } from 'lucide-react-native';
import React from 'react';
import { Image, View } from 'react-native';
import { icons } from '@/constants/icons';
import { useColorScheme } from 'nativewind';


export default function TabLayout() {
    const { colorScheme } = useColorScheme();
    const isDark = colorScheme === 'dark';

    function TabIcon({ focused, icon, title }: any) {
        if (focused) {
            return (
                <View>
                    <Image source={icon} tintColor="#2196F3" className="size-5" />
                </View>
            );
        }

        return (
            <View
                style={{
                    width: '100%',
                    height: '100%',
                    justifyContent: 'center',
                    alignItems: 'center',
                    marginTop: 16,
                    borderRadius: 999,
                    padding: 8,
                }}
            >
                <Image
                    source={icon}
                    tintColor={isDark ? "#A8B5DB" : "#94A3B8"}
                    style={{ width: 20, height: 20 }}
                />
            </View>
        );
    }

    return (
        <Tabs
            screenOptions={{
                tabBarShowLabel: false,
                tabBarItemStyle: {
                    width: "100%",
                    height: "100%",
                    justifyContent: "center",
                    alignItems: "center",
                },
                tabBarStyle: {
                    backgroundColor: isDark ? "#0F0D23" : "#FFFFFF",
                    borderRadius: 50,
                    marginHorizontal: 20,
                    marginBottom: 36,
                    height: 52,
                    position: "absolute",
                    overflow: "hidden",
                    borderWidth: 1,
                    borderColor: isDark ? "#0F0D23" : "#F1F5F9",
                    // Add shadow for light mode
                    shadowColor: "#000",
                    shadowOffset: {
                        width: 0,
                        height: 4,
                    },
                    shadowOpacity: isDark ? 0 : 0.1,
                    shadowRadius: 12,
                    elevation: isDark ? 0 : 8,
                },
            }}
        >
            <Tabs.Screen
                name="index"
                options={{
                    title: "index",
                    headerShown: false,
                    tabBarIcon: ({ focused }) => (
                        <TabIcon focused={focused} icon={icons.home} title="Home" />
                    ),
                }}
            />

            <Tabs.Screen
                name="activity"
                options={{
                    title: "Activity",
                    headerShown: false,
                    tabBarIcon: ({ focused }) => (
                        <TabIcon focused={focused} icon={icons.activity} title="Activity" />
                    ),
                }}
            />

            

            <Tabs.Screen
                name="analytics"
                options={{
                    title: "Analytics",
                    headerShown: false,
                    tabBarIcon: ({ focused }) => (
                        <ChartBar color={focused ? "#2196F3" : (isDark ? "#A8B5DB" : "#94A3B8")} />
                    ),
                }}
            />

            <Tabs.Screen
                name="workout"
                options={{
                    title: "Dumbell",
                    headerShown: false,
                    tabBarIcon: ({ focused }) => (
                        <TabIcon focused={focused} icon={icons.dumbell} title="Dumbbell" />
                    ),
                }}
            />

            <Tabs.Screen
                name="profile"
                options={{
                    title: "Profile",
                    headerShown: false,
                    tabBarIcon: ({ focused }) => (
                        <TabIcon focused={focused} icon={icons.profile} title="Profile" />
                    ),
                }}
            />
        </Tabs>
    );
}
