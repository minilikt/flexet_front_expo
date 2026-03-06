import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Card, CardHeader, CardContent, CardFooter } from '@/components/ui/card';
import { Svg, Path } from 'react-native-svg';
import { MoreVertical } from 'lucide-react-native';
import { cn } from '@/lib/utils';

export interface ExerciseCardData {
  id: string;
  title: string;
  day: string;
  duration: string;
  exerciseCount: string;
  tut: string;
  calories: string;
  completed?: boolean;
  image?: string;
  instructions?: string[];
  muscles?: any[];
}
interface ExerciseCardProps extends ExerciseCardData {
  onPress?: () => void;
  onMorePress?: () => void;
  className?: string;
}

export const ExerciseCard: React.FC<ExerciseCardProps> = ({
  title,
  day,
  duration,
  exerciseCount,
  tut,
  calories,
  completed = false,
  onPress,
  onMorePress,
  className,
}) => {
  return (
    <Card className={cn('border-border bg-card', className)} onTouchEnd={onPress}>
      <CardHeader className="flex-row items-center justify-between pb-2">
        <Text className="flex-1 text-lg font-semibold text-card-foreground">{title}</Text>

        <View className="flex-row items-center gap-2">
          {completed && (
            <View className="h-6 w-6 items-center justify-center">
              <Svg width={24} height={24} viewBox="0 0 20 21" fill="none">
                <Path
                  d="M10.0003 2.27197C5.40866 2.27197 1.66699 6.01364 1.66699 10.6053C1.66699 15.197 5.40866 18.9386 10.0003 18.9386C14.592 18.9386 18.3337 15.197 18.3337 10.6053C18.3337 6.01364 14.592 2.27197 10.0003 2.27197ZM13.9837 8.68864L9.25866 13.4136C9.14199 13.5303 8.98366 13.597 8.81699 13.597C8.65033 13.597 8.49199 13.5303 8.37533 13.4136L6.01699 11.0553C5.77533 10.8136 5.77533 10.4136 6.01699 10.172C6.25866 9.93031 6.65866 9.93031 6.90033 10.172L8.81699 12.0886L13.1003 7.80531C13.342 7.56364 13.742 7.56364 13.9837 7.80531C14.2253 8.04697 14.2253 8.43864 13.9837 8.68864Z"
                  fill="#0070F0"
                />
              </Svg>
            </View>
          )}

          {onMorePress && (
            <TouchableOpacity
              onPress={(e) => {
                e.stopPropagation();
                onMorePress();
              }}
              className="p-1">
              <MoreVertical size={20} className="text-muted-foreground" />
            </TouchableOpacity>
          )}
        </View>
      </CardHeader>

      <CardContent>
        <View className="flex-row justify-between">
          <View>
            <Text className="text-sm text-muted-foreground">Day</Text>
            <Text className="font-medium text-card-foreground">{day}</Text>
          </View>
          <View>
            <Text className="text-sm text-muted-foreground">Duration</Text>
            <Text className="font-medium text-card-foreground">{duration} sec</Text>
          </View>
          <View>
            <Text className="text-sm text-muted-foreground">Sets</Text>
            <Text className="font-medium text-card-foreground">{exerciseCount}</Text>
          </View>
        </View>

        <View className="mt-4 flex-row justify-between">
          <View>
            <Text className="text-sm text-muted-foreground">TUT Accuracy</Text>
            <Text className="font-medium text-primary">{tut}</Text>
          </View>
          <View>
            <Text className="text-sm text-muted-foreground">Calories</Text>
            <Text className="font-medium text-orange-500">{calories}</Text>
          </View>
        </View>
      </CardContent>

      {completed && (
        <CardFooter className="pt-2">
          <View className="flex-row items-center">
            <View className="mr-2 h-2 w-2 rounded-full bg-primary" />
            <Text className="font-medium text-primary">Completed</Text>
          </View>
        </CardFooter>
      )}
    </Card>
  );
};
