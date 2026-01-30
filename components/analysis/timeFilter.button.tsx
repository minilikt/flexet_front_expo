import React from "react";
import { Text } from "react-native";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface TimeFilterButtonProps {
  title: string;
  isActive?: boolean;
  onPress?: () => void;
  isDark?: boolean;
}

const TimeFilterButton: React.FC<TimeFilterButtonProps> = ({
  title,
  isActive = false,
  onPress,
  isDark = false,
}) => {
  return (
    <Button
      onPress={onPress}
      variant="ghost"
      size="sm"
      className={cn(
        "px-3 py-2 rounded-2xl",
        isActive
          ? "bg-blue-500 shadow-inner"
          : isDark
            ? "bg-black border border-blue-500/30"
            : "bg-white border border-blue-200"
      )}
    >
      <Text
        className={cn(
          "text-xs font-semibold",
          isActive
            ? "text-white"
            : isDark
              ? "text-white"
              : "text-gray-700"
        )}
      >
        {title}
      </Text>
    </Button>
  );
};

export default TimeFilterButton;
