import React from "react";
import { View } from "react-native";
import { Text } from "@/components/ui/text";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface AddSetButtonProps {
  onAddSet?: () => void;
  isTablet?: boolean;
}

const AddSetButton: React.FC<AddSetButtonProps> = React.memo(
  ({ onAddSet, isTablet = false }) => {
    return (
      <Button
        onPress={onAddSet}
        className={cn(
          "relative h-14 rounded-2xl bg-primary shadow-lg shadow-black/80 elevation-10",
        )}
        accessibilityLabel="Add a new set"
        accessibilityRole="button"
      >
        <View className="flex-row items-center gap-2">
          <Text
            className="font-bold text-primary-foreground"
            style={{ fontSize: isTablet ? 25 : 23 }}
          >
            +
          </Text>
          <Text
            className="font-bold text-primary-foreground"
            style={{ fontSize: isTablet ? 17 : 15 }}
          >
            Add a set
          </Text>
        </View>
      </Button>
    );
  }
);

export default AddSetButton;
