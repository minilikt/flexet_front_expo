import React, { useState, useMemo } from 'react';
import { View, Dimensions, Pressable } from 'react-native';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import {
  format,
  subDays,
  eachDayOfInterval,
  isSameDay,
  startOfWeek,
  endOfWeek,
  getDay,
  addDays,
  startOfMonth,
} from 'date-fns';

const SCREEN_WIDTH = Dimensions.get('window').width;
const SQUARE_SIZE = 14;
const GAP = 4;
const CONTAINER_PADDING = 40; // Approx padding of the card/screen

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

  // Calculate how many weeks fit
  const availableWidth = SCREEN_WIDTH - CONTAINER_PADDING;
  const weekWidth = SQUARE_SIZE + GAP;
  const numWeeks = Math.floor(availableWidth / weekWidth);
  const daysToDisplay = numWeeks * 7;

  const { weeks, monthLabels } = useMemo(() => {
    const endDate = new Date();
    const startDate = subDays(endDate, daysToDisplay - 1);

    // Ensure start date aligns to start of week (Sunday) for cleaner grid if possible,
    // or just pad the first week.
    // GitHub style: Rows are days (Mon-Sun or Sun-Sat), Columns are weeks.

    const allDays = eachDayOfInterval({ start: startDate, end: endDate });
    const weeksArray: Date[][] = [];
    let currentWeek: Date[] = [];
    const months: { label: string; x: number }[] = [];

    // Pad start if needed (if startDate is not Sunday)
    // 0 = Sunday, 1 = Monday, ...
    const startDay = getDay(startDate);
    if (startDay > 0) {
      for (let i = 0; i < startDay; i++) {
        // specific logic: passing null or a "padding" marker
        // but since we want actual dates, maybe we just handle visual padding?
        // Easier: Let's actually start the *grid* logic from a date that effectively starts a week column,
        // even if it's before our "display" window, or just accept partial first week.
        // Partial first week is standard.
      }
    }

    allDays.forEach((date, index) => {
      // Check for month label (if first day of month or first visible day of month)
      if (date.getDate() === 1 || index === 0) {
        // Simplified month label logic: Just label roughly where it starts
        // We'll calculate positions based on week index
        const currentWeekIndex = weeksArray.length;
        // Avoid duplicate labels for same month if it started just before
        const label = format(date, 'MMM');
        if (months.length === 0 || months[months.length - 1].label !== label) {
          months.push({ label, x: currentWeekIndex * weekWidth });
        }
      }

      currentWeek.push(date);
      if (getDay(date) === 6 || index === allDays.length - 1) {
        // Saturday or last day
        weeksArray.push(currentWeek);
        currentWeek = [];
      }
    });

    return { weeks: weeksArray, monthLabels: months };
  }, [daysToDisplay, weekWidth, data]); // Added data dependency just in case, though logically independent

  const getIntensity = (count: number) => {
    if (count === 0) return 'bg-muted';
    if (count < 2) return 'bg-primary/30';
    if (count < 4) return 'bg-primary/50';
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

  return (
    <View className={cn('space-y-4', className)}>
      <View className="mb-4 flex-row items-center justify-between">
        <View>
          <Text className="text-lg font-bold text-foreground">{title}</Text>
          <Text className="text-xs text-muted-foreground">
            {selectedDayData
              ? `${format(new Date(selectedDayData.date), 'MMM d, yyyy')}: ${selectedDayData.count} activities`
              : `${numWeeks} weeks history`}
          </Text>
        </View>
        {/* Legend */}
        <View className="flex-row items-center gap-1">
          <View className="h-2.5 w-2.5 rounded-[2px] bg-muted" />
          <View className="h-2.5 w-2.5 rounded-[2px] bg-primary/50" />
          <View className="h-2.5 w-2.5 rounded-[2px] bg-primary" />
        </View>
      </View>

      <View>
        {/* Month Labels - Absolute or aligned? complex with flex. 
                    Let's just skip complex alignment for now and trust flex gap. 
                    Or use a separate scrollview? No, simple view.
                */}

        <View className="flex-row gap-1" style={{ gap: GAP }}>
          {weeks.map((week, weekIndex) => (
            <View key={weekIndex} className="gap-1" style={{ gap: GAP }}>
              {/* Top padding for partial start week */}
              {weekIndex === 0 &&
                week.length < 7 &&
                Array.from({ length: 7 - week.length }).map((_, i) => (
                  <View key={`pad-${i}`} style={{ width: SQUARE_SIZE, height: SQUARE_SIZE }} />
                ))}

              {week.map((date) => {
                const { dateStr, count } = getDayData(date);
                const isSelected = selectedDate === dateStr;
                return (
                  <Pressable
                    key={dateStr}
                    onPress={() => setSelectedDate(dateStr)}
                    style={{ width: SQUARE_SIZE, height: SQUARE_SIZE }}
                    className={cn(
                      'rounded-[2px]',
                      getIntensity(count),
                      isSelected && 'border-[1.5px] border-foreground'
                    )}
                  />
                );
              })}
            </View>
          ))}
        </View>
      </View>
    </View>
  );
};
