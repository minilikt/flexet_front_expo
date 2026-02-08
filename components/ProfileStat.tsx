import { View, Text } from 'react-native'
import React from 'react'

export default function ProfileStat({bmi,bmiStatus, goalWeight, currentStreak}: {bmi: number, bmiStatus: string, goalWeight: number, currentStreak: number}) {
  return (
    <View
          className="rounded-3xl p-4 mb-8 mx-2 border border-border bg-card"
        >
          <View className="flex-row items-center">
            {/* Badge */}
            <View
              className="w-20 h-20 rounded-3xl items-center justify-center mr-6 border border-border bg-card"
            >
              <Text className="text-xs text-accent-foreground">Use</Text>
              <Text className="text-lg font-bold text-primary">Card</Text>
            </View>

            {/* Stats Text */}
            <View className="flex-1">
              <Text className="text-sm font-bold mb-1 text-foreground">
                <Text className="text-primary">BMI</Text>: {bmi} ({bmiStatus})
              </Text>
              <Text className="text-sm font-bold mb-1 text-foreground">
                <Text className="text-primary">Goal</Text>: {goalWeight} kg
              </Text>
              <Text className="text-sm font-bold text-primary">
                {currentStreak} days streak
              </Text>
            </View>
          </View>
        </View>
  )
}