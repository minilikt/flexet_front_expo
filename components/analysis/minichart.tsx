import { View } from "react-native";
import { LineChart } from "react-native-chart-kit";

export const MiniChart = ({ data, color = '#2196F3', isDark }: { data: number[], color?: string; isDark: boolean }) => (
  <View className="w-10 h-4">
    <LineChart
      data={{
        labels: [],
        datasets: [{ data: data.length === 1 ? [0, ...data] : data.length === 0 ? [0, 0] : data }],
      }}
      width={40}
      height={16}
      chartConfig={{
        backgroundColor: 'transparent',
        backgroundGradientFrom: 'transparent',
        backgroundGradientTo: 'transparent',
        color: () => color,
        strokeWidth: 1,
      }}
      bezier
      withDots={false}
      withInnerLines={false}
      withOuterLines={false}
      withHorizontalLabels={false}
      withVerticalLabels={false}
    />
  </View>
);