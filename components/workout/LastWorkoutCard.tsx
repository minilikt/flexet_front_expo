import { View, Text, TouchableOpacity } from 'react-native'
import React from 'react'
import { Progress } from '../ui/progress';
import { router } from 'expo-router';

export default function LastWorkoutCard({title, workoutData, cardPadding, isTablet, visible}: {title: string, workoutData: any, cardPadding: number, isTablet: boolean, visible: boolean}) {
  return (
    <View
        className="rounded-2xl bg-background shadow-lg shadow-blue-500/50 elevation-10"
        style={{ padding: cardPadding }}
        >
        <View className="items-center gap-4 mb-6">
            <Text
            className="font-semibold text-center text-foreground"
            style={{ fontSize: isTablet ? 24 : 20 }}
            >
            {title}
            </Text>
            <Text
            className="text-primary text-center"
            style={{ fontSize: 16 }}
            >
            Streak: {workoutData.lastWorkout.streak} days
            </Text>
        </View>

        <View className="gap-1 mb-6">
            <View className="flex-row justify-between items-center">
            <Text className="text-muted-foreground text-[14px]">Overall progress:</Text>
            <Text className="text-[14px] text-foreground">{workoutData.lastWorkout.progress}%</Text>
            </View>

            <View className="mt-2">
            <Progress
                value={workoutData.lastWorkout.progress}
                className="h-[10px] bg-muted"
                indicatorClassName="bg-primary"
            />
            </View>
        </View>

        <View className="gap-2 mb-6">
            <View className="flex-row justify-between items-center">
            <Text className="text-muted-foreground text-[14px]">Exercise Completed:</Text>
            <Text className="text-[14px] font-medium text-foreground">{workoutData.lastWorkout.exerciseCompleted}</Text>
            </View>

            <View className="flex-row justify-between items-center">
            <Text className="text-muted-foreground text-[14px]">Duration:</Text>
            <Text className="text-[14px] font-medium text-foreground">{workoutData.lastWorkout.duration}</Text>
            </View>

            <View className="flex-row justify-between items-center">
            <Text className="text-muted-foreground text-[14px]">Calories burned:</Text>
            <Text className="text-[14px] font-medium text-foreground">{workoutData.lastWorkout.caloriesBurned}</Text>
            </View>

            <View className="flex-row justify-between items-center">
            <Text className="text-muted-foreground text-[14px]">Weight lifted:</Text>
            <Text className="text-[14px] font-medium text-foreground">{workoutData.lastWorkout.weightLifted}</Text>
            </View>

            <View className="flex-row justify-between items-center">
            <Text className="text-muted-foreground text-[14px]">TUT accuracy</Text>
            <Text className="text-[14px] font-medium text-foreground">{workoutData.lastWorkout.tutAccuracy}</Text>
            </View>
        </View>

        {visible && (
  <TouchableOpacity
    onPress={() => { router.push('/summary') }}
    className="h-[46px] rounded-[39px] bg-primary items-center justify-center"
  >
    <Text className="text-primary-foreground text-[17px] font-bold uppercase tracking-wide">
      See full summary
    </Text>
  </TouchableOpacity>
)}
    </View>
  )
}