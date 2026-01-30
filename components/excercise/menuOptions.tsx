import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

interface ExerciseOptionsMenuProps {
  isVisible: boolean;
  onClose: () => void;
  onRemove: () => void;
  onRename: () => void;
  isTablet?: boolean;
}

const ExerciseOptionsMenu: React.FC<ExerciseOptionsMenuProps> = React.memo(
  ({ isVisible, onClose, onRemove, onRename, isTablet = false }) => {
    if (!isVisible) return null;

    return (
      <>
        {/* Background overlay */}
        <TouchableOpacity
          className="absolute inset-0 z-10"
          onPress={onClose}
          activeOpacity={1}
        />

        {/* Dropdown menu */}
        <View
          className="absolute right-0 top-8 z-20 bg-card rounded-lg border border-border py-2 min-w-[128px] shadow-lg shadow-black/30 elevation-8"
        >
          {/* Rename option */}
          <TouchableOpacity
            onPress={() => {
              onRename();
              onClose();
            }}
            className="px-4 py-3 border-b border-border"
            activeOpacity={0.7}
          >
            <Text
              className={cn("font-medium text-foreground", isTablet ? "text-base" : "text-sm")}
            >
              Rename
            </Text>
          </TouchableOpacity>

          {/* Remove option */}
          <TouchableOpacity
            onPress={() => {
              onRemove();
              onClose();
            }}
            className="px-4 py-3"
            activeOpacity={0.7}
          >
            <Text
              className={cn("font-medium text-destructive", isTablet ? "text-base" : "text-sm")}
            >
              Remove
            </Text>
          </TouchableOpacity>
        </View>
      </>
    );
  }
);

export default ExerciseOptionsMenu;
