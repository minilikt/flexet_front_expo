import React from 'react';
import { View } from 'react-native';
import { Input } from '@/components/ui/input';
import { SearchIcon } from 'lucide-react-native';
import { Icon } from '@/components/ui/icon';

interface SearchProps {
    value?: string;
    onChangeText?: (text: string) => void;
    placeholder?: string;
}

export function Search({ value, onChangeText, placeholder = "Search workouts..." }: SearchProps) {
    return (
        <View className="relative w-full">
            <View className="absolute left-2 top-2 bottom-2 aspect-square items-center justify-center bg-black rounded-full z-10">
                <Icon as={SearchIcon} size={20} className="text-muted-foreground" />
            </View>
            <Input
                value={value}
                onChangeText={onChangeText}
                placeholder={placeholder}
                className="pl-10 h-12 rounded-full bg-muted/50 border-input shadow-sm"
            />
        </View>
    );
}
