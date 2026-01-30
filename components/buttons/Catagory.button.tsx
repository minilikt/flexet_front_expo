import React from "react";
import { Text, View } from "react-native";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface CategoryButtonProps {
  icon: React.ReactNode;
  label: string;
  isActive?: boolean;
  onPress?: () => void;
  className?: string;
}

const CategoryButton: React.FC<CategoryButtonProps> = ({
  icon,
  label,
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
        "flex-1 p-1 rounded-[4px] flex-row items-center gap-1",
        isActive ? "bg-primary" : "bg-background",
        className
      )}
    >
      <View className="flex-row items-center gap-1 flex-1">
        {icon}
        <Text
          className={cn(
            "flex-1 text-[9px] font-normal",
            isActive ? "text-primary-foreground" : "text-foreground"
          )}
        >
          {label}
        </Text>
      </View>
    </Button>
  );
};

export default CategoryButton;
