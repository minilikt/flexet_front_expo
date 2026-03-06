import React from 'react';
import {
  View,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  Alert,
  useWindowDimensions,
} from 'react-native';
import { router } from 'expo-router';
import {
  ChevronLeft,
  Sun, Moon, Smartphone,
  Globe, Shield, Download, FileText,
  Info, HelpCircle, MessageCircle,
  Trash2, LogOut, Database
} from 'lucide-react-native';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { useColorScheme } from 'nativewind';
import { useAuth } from '@/context/auth';
import { Text } from '@/components/ui/text';
import { LogoVersion } from '@/components/icons';

export default function SettingsScreen() {
  const { width: screenWidth } = useWindowDimensions();
  const isTablet = screenWidth > 768;
  const { colorScheme, setColorScheme } = useColorScheme();
  const isDarkMode = colorScheme === 'dark';
  const { signOut } = useAuth();

  const themeOptions = [
    { key: 'light', label: 'Light Mode', icon: Sun },
    { key: 'dark', label: 'Dark Mode', icon: Moon },
    // { key: 'system', label: 'Follow System', icon: Smartphone },
  ];
  const [logoutDialogOpen, setLogoutDialogOpen] = React.useState(false);

  const handleLogout = async () => {
    try {
      await signOut();
    } catch (error: any) {
      Alert.alert('Error', error.message);
    }
  };

  const settingsData = [
    {
      section: 'Appearance',
      items: [
        { id: 'theme', title: 'Theme', isThemeSelector: true, icon: Sun },
      ]
    },
    {
      section: 'General',
      items: [
        { id: 2, title: 'Language', onPress: () => Alert.alert('Language', 'Language settings'), icon: Globe },
      ]
    },
    {
      section: 'Security',
      items: [
        { id: 3, title: 'Data Privacy', onPress: () => Alert.alert('Privacy', 'Data privacy settings'), icon: Shield },
        { id: 4, title: 'Export My Data', onPress: () => Alert.alert('Export', 'Export data feature'), icon: Download },
        { id: 5, title: 'Privacy Policy', onPress: () => Alert.alert('Policy', 'Privacy policy'), icon: FileText },
      ]
    },
    {
      section: 'Help & Support',
      items: [
        { id: 6, title: 'About Us', onPress: () => Alert.alert('About', 'About FlexET'), icon: Info },
        { id: 7, title: 'Help Center', onPress: () => Alert.alert('Help', 'Help center'), icon: HelpCircle },
        { id: 8, title: 'Submit Feedback', onPress: () => Alert.alert('Feedback', 'Submit feedback'), icon: MessageCircle },
      ]
    },
    {
      section: 'Danger Zone',
      items: [
        {
          id: 9,
          title: 'Storage Debugger',
          onPress: () => router.push('/debug-storage'),
          icon: Database
        },
        {
          id: 10,
          title: 'Delete Account',
          danger: true,
          onPress: () => Alert.alert('Delete Account', 'Are you sure you want to delete your account?', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Delete', style: 'destructive' }
          ]),
          icon: Trash2
        },
      ]
    }
  ];

  const SettingItem = ({ title, onPress, danger = false, Icon }: any) => (
    <TouchableOpacity
      className={`rounded-2xl p-4 mb-4 flex-row items-center border ${danger ? 'border-destructive' : 'border-border'} bg-card`}
      onPress={onPress}
    >
      {Icon && (
        <View className="w-8 h-8 rounded-xl items-center justify-center mr-3 bg-muted">
          <Icon size={16} className={danger ? 'text-destructive' : 'text-foreground'} />
        </View>
      )}
      <Text className={`text-sm font-bold flex-1 ${danger ? 'text-destructive' : 'text-foreground'}`}>
        {title}
      </Text>
    </TouchableOpacity>
  );

  const ThemeSelector = () => (
    <View className="mb-4">
      <Text className="text-sm font-bold mb-3 text-foreground">
        Choose Theme
      </Text>
      {themeOptions.map((option) => {
        const IconComponent = option.icon;
        const isSelected = colorScheme === option.key || (option.key === 'system' && !colorScheme);

        return (
          <TouchableOpacity
            key={option.key}
            className={`rounded-2xl p-4 mb-3 flex-row items-center border ${isSelected ? 'border-primary' : 'border-border'} bg-card`}
            onPress={() => setColorScheme(option.key as any)}
          >
            <View
              className={`w-8 h-8 rounded-xl items-center justify-center mr-3 ${isSelected ? 'bg-primary' : 'bg-muted'}`}
            >
              <IconComponent
                size={16}
                color={isSelected ? 'white' : isDarkMode ? '#fff' : '#000'}
              />
            </View>
            <Text
              className="text-sm font-bold flex-1 text-foreground"
            >
              {option.label}
            </Text>
            {isSelected && (
              <View
                className="w-4 h-4 rounded-full bg-primary"
              />
            )}
          </TouchableOpacity>
        );
      })}
    </View>
  );

  return (
    <View className="flex-1 bg-background">
      <StatusBar barStyle={isDarkMode ? "light-content" : "dark-content"} />

      {/* Header */}
      <View className="flex-row items-center px-6 pt-12 pb-6">
        <TouchableOpacity onPress={() => router.back()} className="mr-4">
          <ChevronLeft size={24} className="text-foreground" />
        </TouchableOpacity>
        <Text className="text-3xl font-bold flex-1 text-center mr-8 text-foreground">
          Setting
        </Text>
      </View>

      <ScrollView
        className="flex-1 px-6"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingBottom: 100,
          maxWidth: isTablet ? 600 : '100%',
          alignSelf: 'center',
          width: '100%',
        }}
      >
        {settingsData.map((section, sectionIndex) => (
          <View key={sectionIndex} className="mb-6">
            <Text
              className={`text-sm font-bold mb-4 ${section.section === 'Danger Zone' ? 'text-destructive' : 'text-foreground'}`}
            >
              {section.section}
            </Text>

            {section.items.map((item) =>
              'isThemeSelector' in item && item.isThemeSelector ? (
                <ThemeSelector key={item.id} />
              ) : 'onPress' in item ? (
                <SettingItem
                  key={item.id}
                  title={item.title}
                  onPress={item.onPress}
                  Icon={item.icon}
                />
              ) : null
            )}
            {section.section === 'Danger Zone' && (
              <SettingItem
                title="Sign Out"
                onPress={() => setLogoutDialogOpen(true)}
                Icon={LogOut}
              />
            )}

            <AlertDialog open={logoutDialogOpen} onOpenChange={setLogoutDialogOpen}>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Are you sure you want to sign out?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This action will log you out of your account.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>
                    <Text>Cancel</Text>
                  </AlertDialogCancel>
                  <AlertDialogAction onPress={handleLogout}>
                    <Text>Continue</Text>
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </View>
        ))}
      </ScrollView>

      {/* Footer */}
      <View
        className="rounded-t-3xl p-8 items-center bg-muted/30"
      >
        <View className="items-center mb-4">
          <LogoVersion />
          <Text className="text-xs text-muted-foreground">v 1.0.0</Text>
          <View className="flex-row items-center">
            <Text className="text-xs text-muted-foreground font-bold">Powered by </Text>
            <Text className="text-xs text-primary font-bold">Zendro</Text>
          </View>
        </View>
        <Text className="text-xs text-center text-muted-foreground">
          (R) All Rights Reserved. 2025
        </Text>
      </View>
    </View>
  );
}
