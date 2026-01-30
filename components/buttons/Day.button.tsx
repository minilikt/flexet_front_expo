import React from "react";
import { View, Text } from "react-native";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface DayButtonProps {
  day: string;
  isActive?: boolean;
  onPress?: () => void;
  className?: string;
}

const DayButton: React.FC<DayButtonProps> = ({
  day,
  isActive = false,
  onPress,
  className,
}) => {
  return (
    <Button
      onPress={onPress}
      variant="ghost"
      size="sm"
      className={cn(
        "p-1 rounded-[9px] min-w-[22px] min-h-[22px]",
        isActive ? "bg-primary" : "bg-secondary",
        className
      )}
    >
      <View className="flex-row items-center justify-center w-full">
        <Text className={cn(
          "text-center font-bold text-[14px]",
          isActive ? "text-primary-foreground" : "text-secondary-foreground"
        )}>
          {day}
        </Text>
      </View>
    </Button>
  );
};

export default DayButton;
