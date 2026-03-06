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
  numWeeks?: number;
  isRTL?: boolean;
}

export const ContributionGraph = ({
  data,
  className,
  title = 'Activity',
  numWeeks = 12,
  isRTL = true, // Default to true as requested
}: ContributionGraphProps) => {
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const { width: windowWidth } = useWindowDimensions();

  const { weeks, monthLabels } = useMemo(() => {
    const activeNumWeeks = numWeeks;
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
  }, [numWeeks]);

  const getIntensity = (count: number) => {
    if (count === 0) return 'bg-zinc-100 dark:bg-zinc-800/50';
    if (count < 2) return 'bg-primary/20';
    if (count < 4) return 'bg-primary/45';
    if (count < 6) return 'bg-primary/75';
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
      <View className={cn("mb-5 flex-row items-center justify-between", isRTL && "flex-row-reverse")}>
        <View className={isRTL ? "items-end" : "items-start"}>
          <Text className="text-lg font-bold text-foreground">{title}</Text>
          <Text className="text-[11px] text-muted-foreground">
            {selectedDayData
              ? `${format(new Date(selectedDayData.date), 'MMMM d, yyyy')}: ${selectedDayData.count} workouts`
              : 'Consistent progress'}
          </Text>
        </View>
      </View>

      <View className={cn("flex-row", isRTL && "flex-row-reverse")}>
        {/* Day Labels */}
        <View className={cn("justify-between py-1 mt-6", isRTL ? "ml-2" : "mr-2")} style={{ height: 7 * (SQUARE_SIZE + GAP) }}>
          {DAY_LABELS.map((label, i) => (
            <Text
              key={i}
              className="text-[9px] font-medium uppercase text-muted-foreground/60"
              style={{ height: SQUARE_SIZE, textAlign: isRTL ? 'left' : 'right' }}>
              {label}
            </Text>
          ))}
        </View>

        <View className="flex-1">
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            bounces={false}
            contentContainerStyle={isRTL ? { flexDirection: 'row-reverse' } : {}}
          >
            <View>
              {/* Month Labels */}
              <View className="mb-2 h-4 flex-row relative">
                {monthLabels.map((m, i) => (
                  <View
                    key={i}
                    className="absolute"
                    style={isRTL ? {
                      right: (weeks.length - 1 - m.weekIndex) * (SQUARE_SIZE + GAP),
                    } : {
                      left: m.weekIndex * (SQUARE_SIZE + GAP),
                    }}>
                    <Text className="text-[10px] font-semibold text-muted-foreground/80">{m.label}</Text>
                  </View>
                ))}
              </View>

              {/* Grid */}
              <View className={cn("flex-row", isRTL && "flex-row-reverse")} style={{ gap: GAP }}>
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
                            'rounded-[2.5px]',
                            isFuture ? 'bg-transparent' : getIntensity(count),
                            isSelected && 'ring-2 ring-primary ring-offset-1 ring-offset-card'
                          )}
                        />
                      );
                    })}
                  </View>
                ))}
              </View>
            </View>
          </ScrollView>
        </View>
      </View>


      {/* Legend */}
      <View className={cn("mt-4 flex-row items-center gap-2", isRTL ? "justify-start" : "justify-end")}>
        <Text className="text-[10px] text-muted-foreground/70">Less</Text>
        <View className="flex-row" style={{ gap: 2 }}>
          <View className="h-2 w-2 rounded-[1.5px] bg-zinc-100 dark:bg-zinc-800/50" />
          <View className="h-2 w-2 rounded-[1.5px] bg-primary/20" />
          <View className="h-2 w-2 rounded-[1.5px] bg-primary/45" />
          <View className="h-2 w-2 rounded-[1.5px] bg-primary/75" />
          <View className="h-2 w-2 rounded-[1.5px] bg-primary" />
        </View>
        <Text className="text-[10px] text-muted-foreground/70">More</Text>
      </View>
    </View>
  );
};
