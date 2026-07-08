import { View, Text } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

const STEPS = ['pending', 'confirmed', 'processing', 'shipped', 'out_for_delivery', 'delivered'];

export default function OrderStatusTimeline({ history = [], status }) {
  const currentIdx = STEPS.indexOf(status);
  return (
    <View>
      {STEPS.map((step, i) => {
        const hist = history.find((h) => h.status === step);
        const done = i <= currentIdx;
        const isLast = i === STEPS.length - 1;
        const label = step.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
        return (
          <View key={step} className="flex-row gap-4">
            <View className="items-center" style={{ width: 24 }}>
              <View className={`w-5 h-5 rounded-full border-2 items-center justify-center ${done ? 'bg-black border-black' : 'bg-white border-gray-200'}`}>
                {done && <MaterialIcons name="check" size={11} color="#fff" />}
              </View>
              {!isLast && <View className={`w-0.5 flex-1 ${done ? 'bg-black' : 'bg-gray-200'}`} style={{ minHeight: 24 }} />}
            </View>
            <View className="flex-1 pb-5">
              <Text className={`font-semibold text-sm ${done ? 'text-gray-900' : 'text-gray-300'}`}>{label}</Text>
              {hist?.timestamp && <Text className="text-gray-400 text-xs mt-0.5">{new Date(hist.timestamp).toLocaleString('en-IN')}</Text>}
            </View>
          </View>
        );
      })}
    </View>
  );
}
