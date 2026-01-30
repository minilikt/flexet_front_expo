import { Text, View } from "react-native";
import { Card, CardContent } from "../ui/card";

interface MetricCardProps {
  title: string;
  value: string;
  icon: React.ReactNode;
  chart: React.ReactNode;
}

export const MetricCard: React.FC<MetricCardProps> = ({ title, value, icon, chart }) => {
  return (
    <Card className="flex-1 rounded-xl p-4 bg-card border border-border">
      <CardContent className="p-0 gap-3">
        <View className="flex-row items-center gap-2">
          <View className="p-1 rounded-lg bg-muted">
            <View className="p-1 rounded-lg bg-accent/10">
              {icon}
            </View>
          </View>
          <Text className="flex-1 text-[12px] font-semibold text-foreground">
            {title}
          </Text>
        </View>

        <Text className="text-[18px] font-semibold text-center text-foreground">
          {value}
        </Text>

        {chart && <View className="items-center">{chart}</View>}
      </CardContent>
    </Card>
  );
};