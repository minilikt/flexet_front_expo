import React from "react";
import { View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { SearchIcon, SettingsIcon } from "lucide-react-native";
import { Button } from "@/components/ui/button";

interface CircularButtonProps {
  icon: "search" | "settings";
  onPress?: () => void;
}

export default function CircularButton({ icon, onPress }: CircularButtonProps) {
  return (
    <Button
      onPress={onPress}
      size="icon"
      variant="ghost"
      className="w-[42px] h-[42px] rounded-full p-0 overflow-hidden"
      style={{
        shadowColor: "rgba(0, 0, 0, 0.66)",
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 1,
        shadowRadius: 20.4,
        elevation: 20,
      }}
    >
      <LinearGradient
        colors={["#0070F0", "#00408A"]}
        className="w-full h-full rounded-full items-center justify-center"
      >
        <View className="w-6 h-6 items-center justify-center">
          {icon === "search" ? (
            <SearchIcon size={20} color="#ffffff" />
          ) : (
            <SettingsIcon size={20} color="#ffffff" />
          )}
        </View>
      </LinearGradient>
    </Button>
  );
}
