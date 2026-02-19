import React, { useState, useMemo } from 'react';
import { View, Pressable, ScrollView, useWindowDimensions } from 'react-native';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import { format, subDays, eachDayOfInterval, endOfWeek } from 'date-fns';

const SQUARE_SIZE = 12;
const GAP = 3;

interface ContributionGraphProps {
  data: { date: string; count: number }[];
  className?: string;
  title?: string;
}

export const ContributionGraph = ({
  data,
  className,
  title = 'Activity',
}: ContributionGraphProps) => {
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const { width: windowWidth } = useWindowDimensions();

  // Dynamic calculation based on available width
  // Subtracting padding (40 for card p-5, 40 for labels/margins/parents)
  const containerPadding = 80;
  const availableWidth = windowWidth - containerPadding;
  const weekWidth = SQUARE_SIZE + GAP;
  const dynamicNumWeeks = Math.floor(availableWidth / weekWidth);

  const { weeks, monthLabels } = useMemo(() => {
    // Show either dynamic amount or at least 12 weeks with scrolling
    const activeNumWeeks = Math.max(dynamicNumWeeks, 12);
    const endDate = new Date();
    // Move to end of current week (Saturday)
    const gridEnd = endOfWeek(endDate);
    const gridStart = subDays(gridEnd, activeNumWeeks * 7 - 1);

    const allDays = eachDayOfInterval({ start: gridStart, end: gridEnd });
    const weeksArray: Date[][] = [];
    let currentWeek: Date[] = [];
    const months: { label: string; weekIndex: number }[] = [];

    allDays.forEach((date, index) => {
      // Month labels (if first of month or first day in display)
      if (date.getDate() === 1 || index === 0) {
        const label = format(date, 'MMM');
        const weekIndex = Math.floor(index / 7);
        if (months.length === 0 || months[months.length - 1].label !== label) {
          months.push({ label, weekIndex });
        }
      }

      currentWeek.push(date);
      if (currentWeek.length === 7) {
        weeksArray.push(currentWeek);
        currentWeek = [];
      }
    });

    return { weeks: weeksArray, monthLabels: months };
  }, [dynamicNumWeeks]);

  const getIntensity = (count: number) => {
    if (count === 0) return 'bg-zinc-100 dark:bg-zinc-800';
    if (count < 2) return 'bg-primary/20';
    if (count < 4) return 'bg-primary/40';
    if (count < 6) return 'bg-primary/70';
    return 'bg-primary';
  };

  const getDayData = (date: Date) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    const count = data.find((d) => d.date === dateStr)?.count || 0;
    return { dateStr, count };
  };

  const selectedDayData = useMemo(() => {
    if (!selectedDate) return null;
    const count = data.find((d) => d.date === selectedDate)?.count || 0;
    return { date: selectedDate, count };
  }, [selectedDate, data]);

  const DAY_LABELS = ['', 'Mon', '', 'Wed', '', 'Fri', ''];

  return (
    <View className={cn('rounded-3xl border border-border bg-card p-5', className)}>
      <View className="mb-6 flex-row items-center justify-between">
        <View>
          <Text className="text-lg font-bold text-foreground">{title}</Text>
          <Text className="text-xs text-muted-foreground">
            {selectedDayData
              ? `${format(new Date(selectedDayData.date), 'MMMM d, yyyy')}: ${selectedDayData.count} workouts`
              : 'Daily consistency'}
          </Text>
        </View>
      </View>

      <View className="flex-row">
        {/* Day Labels */}
        <View className="mr-2 justify-between py-1" style={{ height: 7 * (SQUARE_SIZE + GAP) }}>
          {DAY_LABELS.map((label, i) => (
            <Text
              key={i}
              className="text-[10px] uppercase text-muted-foreground"
              style={{ height: SQUARE_SIZE }}>
              {label}
            </Text>
          ))}
        </View>

        <View className="flex-1">
          {/* Month Labels */}
          <View className="mb-2 h-4 flex-row">
            {monthLabels.map((m, i) => (
              <View
                key={i}
                style={{
                  position: 'absolute',
                  left: m.weekIndex * (SQUARE_SIZE + GAP),
                }}>
                <Text className="text-[10px] font-medium text-muted-foreground">{m.label}</Text>
              </View>
            ))}
          </View>

          {/* Grid */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} bounces={false}>
            <View className="flex-row" style={{ gap: GAP }}>
              {weeks.map((week, weekIndex) => (
                <View key={weekIndex} style={{ gap: GAP }}>
                  {week.map((date) => {
                    const { dateStr, count } = getDayData(date);
                    const isSelected = selectedDate === dateStr;
                    const isFuture = date > new Date();

                    return (
                      <Pressable
                        key={dateStr}
                        onPress={() => setSelectedDate(dateStr)}
                        disabled={isFuture}
                        style={{
                          width: SQUARE_SIZE,
                          height: SQUARE_SIZE,
                        }}
                        className={cn(
                          'rounded-[3px]',
                          isFuture ? 'bg-transparent' : getIntensity(count),
                          isSelected && 'ring-2 ring-primary ring-offset-1 ring-offset-card'
                        )}
                      />
                    );
                  })}
                </View>
              ))}
            </View>
          </ScrollView>
        </View>
      </View>

      {/* Legend */}
      <View className="mt-4 flex-row items-center justify-end gap-2">
        <Text className="text-[10px] text-muted-foreground">Less</Text>
        <View className="flex-row" style={{ gap: 2 }}>
          <View className="h-2 w-2 rounded-[1px] bg-zinc-100 dark:bg-zinc-800" />
          <View className="h-2 w-2 rounded-[1px] bg-primary/20" />
          <View className="h-2 w-2 rounded-[1px] bg-primary/40" />
          <View className="h-2 w-2 rounded-[1px] bg-primary/70" />
          <View className="h-2 w-2 rounded-[1px] bg-primary" />
        </View>
        <Text className="text-[10px] text-muted-foreground">More</Text>
      </View>
    </View>
  );
};
