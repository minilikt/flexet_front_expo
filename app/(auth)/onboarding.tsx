import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import { Stack } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import * as React from 'react';
import {
    ActivityIndicator,
    Pressable,
    SafeAreaView,
    ScrollView,
    StatusBar,
    TextInput,
    View,
} from 'react-native';
import Svg, { Defs, Path, RadialGradient, Stop, Text as SvgText } from 'react-native-svg';
import { Input } from '@/components/ui/input';
import { WheelPicker } from '@/components/WheelPicker';
import api from '@/lib/api';
import { useAuth } from '@/context/auth';
import { useRouter } from 'expo-router';

interface OnboardingData {
    preferredName: string;
    age: number;
    gender: 'man' | 'woman' | '';
    goal: 'lose-weight' | 'keep-fit' | 'get-stronger' | 'gain-muscle' | '';
    heightUnit: 'cm' | 'feet';
    height: number;
    weightUnit: 'kg' | 'lb';
    weight: number;
    goalWeight: number;
    waterIntake: number;
    trainingLevel:
    | 'introductory'
    | 'beginner'
    | 'intermediate'
    | 'medium'
    | 'advanced'
    | '';
    preferences:
    | 'gym-based'
    | 'home-workouts'
    | 'outdoor-activities'
    | 'mixed'
    | 'not-decided'
    | '';
    workoutDays: string[];
    sleepHours: number;
}

const TOTAL_STEPS = 13;

export default function OnboardingScreen() {
    const [currentStep, setCurrentStep] = React.useState(0);
    const [data, setData] = React.useState<OnboardingData>({
        preferredName: '',
        age: 25,
        gender: '',
        goal: '',
        heightUnit: 'cm',
        height: 170,
        weightUnit: 'kg',
        weight: 70,
        goalWeight: 65,
        waterIntake: 0,
        trainingLevel: '',
        preferences: '',
        workoutDays: [],
        sleepHours: 7,
    });

    console.log('[DEBUG] Onboarding Rendering - Step:', currentStep, 'Data:', data);
    const [loading, setLoading] = React.useState(false);
    const [loadingProgress, setLoadingProgress] = React.useState(0);

    const updateData = React.useCallback((updates: Partial<OnboardingData>) => {
        console.log('[DEBUG] updateData called with:', updates);
        setData((prev) => {
            const newData = { ...prev, ...updates };
            console.log('[DEBUG] New state will be:', newData);
            return newData;
        });
    }, []);

    const nextStep = React.useCallback(async () => {
        console.log('[DEBUG] nextStep called - current:', currentStep, 'Data:', data);

        // Helper to map UI values to Backend Enums
        const getMappedGoal = (g: string) => {
            if (g === 'lose-weight') return 'WEIGHT_LOSS';
            if (g === 'keep-fit') return 'MAINTENANCE';
            if (g === 'get-stronger') return 'STRENGTH';
            if (g === 'gain-muscle') return 'HYPERTROPHY';
            return 'MAINTENANCE';
        };

        const getMappedLevel = (l: string) => {
            if (l === 'introductory') return 'BEGINNER';
            if (l === 'medium') return 'INTERMEDIATE';
            return l.toUpperCase() || 'BEGINNER';
        };

        if (currentStep === 11) {
            // Summary transition
            setLoading(true);
            setLoadingProgress(0);

            // Simulate loading progress for profile update
            const interval = setInterval(() => {
                setLoadingProgress((prev) => (prev < 30 ? prev + 5 : prev));
            }, 50);

            const payload = {
                name: data.preferredName,
                age: data.age,
                gender: data.gender === 'man' ? 'male' : 'female',
                height: data.heightUnit === 'feet' ? data.height * 30.48 : data.height,
                weight: data.weightUnit === 'lb' ? data.weight * 0.453592 : data.weight,
                goalWeight: data.weightUnit === 'lb' ? data.goalWeight * 0.453592 : data.goalWeight,
                goal: getMappedGoal(data.goal),
                trainingLevel: getMappedLevel(data.trainingLevel),
                workoutDays: data.workoutDays,
                sleepHours: data.sleepHours,
                waterIntake: data.waterIntake
            };

            try {
                await api.put('/users/profile', payload);
            } catch (error) {
                console.error('Failed to update profile:', error);
            } finally {
                clearInterval(interval);
                setLoading(false);
                setCurrentStep(12);
            }
        } else if (currentStep === 12) {
            // TRIGGER REAL GENERATION HERE
            setLoading(true);
            setLoadingProgress(0);

            // Payload for /workout/generate
            const generationPayload = {
                goal: getMappedGoal(data.goal),
                days_per_week: data.workoutDays.filter(d => d !== "I'm not sure").length || 3,
                weeks: 4,
                available_equipment: data.preferences === 'home-workouts' ? ["Dumbbells"] : ["Weights", "Bench", "Dumbbells"],
                progressionModel: "LINEAR"
            };

            // Animate progress to 100% slowly to show the user the "work" being done
            const progressInterval = setInterval(() => {
                setLoadingProgress((prev) => {
                    if (prev >= 98) {
                        clearInterval(progressInterval);
                        return 98;
                    }
                    // Slower as it gets near the end
                    const increment = prev > 80 ? 1 : 2;
                    return prev + increment;
                });
            }, 80);

            try {
                console.log('[DEBUG] Generating workout with payload:', generationPayload);
                await api.post('/workout/generate', generationPayload);

                // Final jump to 100 after API success
                clearInterval(progressInterval);
                setLoadingProgress(100);

                // Small delay to let user see 100%
                setTimeout(() => {
                    setLoading(false);
                    setCurrentStep(13);
                }, 800);

            } catch (error) {
                console.error('Failed to generate workout:', error);
                // Even on error, we might want to let them through to see something, 
                // but let's just stop loading for now.
                setLoading(false);
                setCurrentStep(13);
            }
        } else if (currentStep === 13) {
            // Final step - log data
            console.log('Onboarding Finished');
            setCurrentStep(14);
        } else if (currentStep < TOTAL_STEPS) {
            setCurrentStep((prev) => prev + 1);
        }
    }, [currentStep, data]);

    const prevStep = React.useCallback(() => {
        if (currentStep > 0 && !loading) {
            setCurrentStep((prev) => prev - 1);
        }
    }, [currentStep, loading]);

    const skip = React.useCallback(() => {
        nextStep();
    }, [nextStep]);

    const getStepNumber = () => {
        if (currentStep === 0) return 1;
        if (currentStep === 1) return 1;
        if (currentStep >= 12) return 8;
        return Math.min(currentStep + 1, 8);
    };

    const renderStep = () => {
        if (loading) {
            return <LoadingStep progress={loadingProgress} />;
        }

        switch (currentStep) {
            case 0:
                return (
                    <PreferredNameStep
                        value={data.preferredName}
                        onChange={(value) => updateData({ preferredName: value })}
                        onNext={nextStep}
                    />
                );
            case 1:
                return (
                    <AgeStep value={data.age} onChange={(value) => updateData({ age: value })} onNext={nextStep} />
                );
            case 2:
                return (
                    <GenderStep
                        value={data.gender}
                        onChange={(value) => updateData({ gender: value })}
                        onNext={nextStep}
                    />
                );
            case 3:
                return (
                    <GoalStep value={data.goal} onChange={(value) => updateData({ goal: value })} onNext={nextStep} />
                );
            case 4:
                return (
                    <HeightStep
                        value={data.height}
                        unit={data.heightUnit}
                        onChangeValue={(value) => updateData({ height: value })}
                        onChangeUnit={(unit) => updateData({ heightUnit: unit })}
                        onNext={nextStep}
                    />
                );
            case 5:
                return (
                    <WeightStep
                        value={data.weight}
                        unit={data.weightUnit}
                        onChangeValue={(value) => updateData({ weight: value })}
                        onChangeUnit={(unit) => updateData({ weightUnit: unit })}
                        onNext={nextStep}
                    />
                );
            case 6:
                return (
                    <GoalWeightStep
                        value={data.goalWeight}
                        unit={data.weightUnit}
                        onChangeValue={(value) => updateData({ goalWeight: value })}
                        onChangeUnit={(unit) => updateData({ weightUnit: unit })}
                        onNext={nextStep}
                    />
                );
            case 7:
                return (
                    <WaterIntakeStep
                        value={data.waterIntake}
                        onChange={(value) => updateData({ waterIntake: Number(value) })}
                        onNext={nextStep}
                    />
                );
            case 8:
                return (
                    <TrainingLevelStep
                        value={data.trainingLevel}
                        onChange={(value) => updateData({ trainingLevel: value })}
                        onNext={nextStep}
                    />
                );
            case 9:
                return (
                    <PreferencesStep
                        value={data.preferences}
                        onChange={(value) => updateData({ preferences: value })}
                        onNext={nextStep}
                    />
                );
            case 10:
                return (
                    <WorkoutDaysStep
                        value={data.workoutDays}
                        onChange={(value) => updateData({ workoutDays: value })}
                        onNext={nextStep}
                    />
                );
            case 11:
                return (
                    <SleepStep
                        value={data.sleepHours}
                        onChange={(value) => updateData({ sleepHours: value })}
                        onNext={nextStep}
                    />
                );
            case 12:
                return <SummaryStep data={data} onNext={nextStep} />;
            case 13:
                return <FinalStep />;
            default:
                return null;
        }
    };

    return (
        <>
            <Stack.Screen options={{ headerShown: false }} />
            <StatusBar barStyle="light-content" />
            <SafeAreaView className="flex-1 bg-black">
                <View className="flex-1">
                    {!loading && currentStep < 12 && currentStep !== 13 && (
                        <View className="flex-row items-center justify-between px-4 pt-4">
                            <Pressable onPress={prevStep} className="h-6 w-6 items-center justify-center">
                                {currentStep > 0 && (
                                    <Icon as={ChevronLeft} size={24} className="text-[#B4B4B4]" />
                                )}
                            </Pressable>
                            <Text className="font-poppins text-[15px] font-medium text-white">
                                Step {getStepNumber()} of 8
                            </Text>
                            <Pressable onPress={skip}>
                                <Text className="font-opensans text-[15px] text-[#404B52]">Skip</Text>
                            </Pressable>
                        </View>
                    )}
                    <View className="flex-1">{renderStep()}</View>
                </View>
            </SafeAreaView>
        </>
    );
}

// Step Components
function PreferredNameStep({
    value,
    onChange,
    onNext,
}: {
    value: string;
    onChange: (value: string) => void;
    onNext: () => void;
}) {
    return (
        <View className="flex-1 items-center px-8 pt-10">
            <Text className="mb-16 text-center font-roboto text-[28px] font-bold leading-8 text-white">
                Preferred Name
            </Text>
            <View className="w-full">
                <TextInput
                    value={value}
                    onChangeText={onChange}
                    placeholder="Abe"
                    placeholderTextColor="#666"
                    className="border-b-[3px] border-white/60 pb-2 text-center font-roboto text-[20px] text-white"
                />
            </View>
            <View className="absolute bottom-10 w-full px-8">
                <Pressable
                    onPress={onNext}
                    className="h-[65px] w-full items-center justify-center rounded-[30px] bg-[#0070F0]">
                    <Text className="font-robotomono text-[20px] font-bold text-black">Continue</Text>
                </Pressable>
                <Pressable className="mt-4 h-[65px] w-full items-center justify-center rounded-[30px] bg-white">
                    <Text className="font-robotomono text-[20px] font-bold text-black">Skip</Text>
                </Pressable>
            </View>
        </View>
    );
}

function AgeStep({
    value,
    onChange,
    onNext,
}: {
    value: number;
    onChange: (value: number) => void;
    onNext: () => void;
}) {
    return (
        <View className="flex-1 items-center px-8 pt-10">
            <Text className="mb-16 text-center font-roboto text-[28px] font-bold leading-8 text-white">
                Age
            </Text>
            <View className="my-10 w-full">
                <WheelPicker
                    value={value}
                    min={10}
                    max={100}
                    onChange={onChange}
                />
            </View>
            <View className="absolute bottom-10 w-full px-8">
                <Pressable
                    onPress={onNext}
                    className="h-[65px] w-full items-center justify-center rounded-[30px] bg-[#0070F0]">
                    <Text className="font-robotomono text-[20px] font-bold text-black">Continue</Text>
                </Pressable>
                <Pressable className="mt-4 h-[65px] w-full items-center justify-center rounded-[30px] bg-white">
                    <Text className="font-robotomono text-[20px] font-bold text-black">Skip</Text>
                </Pressable>
            </View>
        </View>
    );
}

function GenderStep({
    value,
    onChange,
    onNext,
}: {
    value: string;
    onChange: (value: 'man' | 'woman') => void;
    onNext: () => void;
}) {
    const handleSelect = (gender: 'man' | 'woman') => {
        onChange(gender);
        setTimeout(onNext, 300);
    };

    return (
        <View className="flex-1 px-6 pt-20">
            <Text className="mb-16 text-center font-poppins text-[26px] font-semibold leading-[31px] text-white">
                Choose gender
            </Text>
            <View className="gap-4">
                <Pressable
                    onPress={() => handleSelect('man')}
                    className={cn(
                        'h-[85px] flex-row items-center gap-6 rounded-[18px] px-7',
                        value === 'man'
                            ? 'border-2 border-white bg-white/25'
                            : 'bg-white/25'
                    )}>
                    <View className="h-[30px] w-[30px] items-center justify-center rounded-full bg-white/30">
                        <Text className="text-[20px]">👨</Text>
                    </View>
                    <Text className="font-poppins text-[15px] font-medium text-[#B4B4B4]">Man</Text>
                </Pressable>
                <Pressable
                    onPress={() => handleSelect('woman')}
                    className={cn(
                        'h-[85px] flex-row items-center gap-6 rounded-[18px] px-7',
                        value === 'woman'
                            ? 'border-2 border-white bg-white/25'
                            : 'bg-white/25'
                    )}>
                    <View className="h-[30px] w-[30px] items-center justify-center rounded-full bg-white/30">
                        <Text className="text-[20px]">👩</Text>
                    </View>
                    <Text className="font-poppins text-[15px] font-medium text-[#B4B4B4]">Woman</Text>
                </Pressable>
            </View>
        </View>
    );
}

function GoalStep({
    value,
    onChange,
    onNext,
}: {
    value: string;
    onChange: (value: OnboardingData['goal']) => void;
    onNext: () => void;
}) {
    const handleSelect = (goal: OnboardingData['goal']) => {
        onChange(goal);
        setTimeout(onNext, 300);
    };

    const goals = [
        { id: 'lose-weight' as const, label: 'Lose weight', emoji: '⚖️' },
        { id: 'keep-fit' as const, label: 'Keep fit', emoji: '🍀' },
        { id: 'get-stronger' as const, label: 'Get stronger', emoji: '💪' },
        { id: 'gain-muscle' as const, label: 'Gain muscle mass', emoji: '💪' },
    ];

    return (
        <View className="flex-1 px-6 pt-20">
            <Text className="mb-16 text-center font-poppins text-[26px] font-semibold leading-[31px] text-white">
                Choose main goal
            </Text>
            <View className="gap-4">
                {goals.map((goal) => (
                    <Pressable
                        key={goal.id}
                        onPress={() => handleSelect(goal.id)}
                        className={cn(
                            'h-[85px] flex-row items-center gap-4 rounded-[18px] px-4',
                            value === goal.id
                                ? 'border-2 border-white bg-white/25'
                                : 'bg-transparent'
                        )}>
                        <View className="h-[54px] w-[54px] items-center justify-center rounded-lg bg-white/34">
                            <Text className="text-[25px]">{goal.emoji}</Text>
                        </View>
                        <Text className="font-poppins text-[15px] font-medium text-white">{goal.label}</Text>
                    </Pressable>
                ))}
            </View>
        </View>
    );
}

function HeightStep({
    value,
    unit,
    onChangeValue,
    onChangeUnit,
    onNext,
}: {
    value: number;
    unit: 'cm' | 'feet';
    onChangeValue: (value: number) => void;
    onChangeUnit: (unit: 'cm' | 'feet') => void;
    onNext: () => void;
}) {
    return (
        <View className="flex-1 items-center px-8 pt-10">
            <Text className="mb-10 text-center font-poppins text-[26px] font-semibold text-white">
                Select height
            </Text>
            <View className="mb-8 flex-row overflow-hidden rounded-[19px] bg-[#F1F4F8]">
                <Pressable
                    onPress={() => onChangeUnit('feet')}
                    className={cn(
                        'items-center justify-center px-6 py-2',
                        unit === 'feet' ? 'bg-transparent' : 'bg-transparent'
                    )}>
                    <Text
                        className={cn(
                            'font-opensans text-[13px]',
                            unit === 'feet' ? 'text-white' : 'text-white'
                        )}>
                        Feet
                    </Text>
                </Pressable>
                <Pressable
                    onPress={() => onChangeUnit('cm')}
                    className={cn(
                        'items-center justify-center rounded-[13px] px-5 py-2',
                        unit === 'cm' ? 'bg-white shadow-sm' : 'bg-transparent'
                    )}>
                    <Text
                        className={cn(
                            'font-poppins text-[12px] font-extrabold',
                            unit === 'cm' ? 'text-black' : 'text-white'
                        )}>
                        Centimetre
                    </Text>
                </Pressable>
            </View>
            <View className="my-10 w-full">
                <WheelPicker
                    value={value}
                    min={unit === 'cm' ? 100 : 3}
                    max={unit === 'cm' ? 250 : 8}
                    onChange={onChangeValue}
                    unit={unit}
                />
            </View>
            <View className="absolute bottom-10 w-full px-8">
                <Pressable
                    onPress={onNext}
                    className="h-[65px] w-full items-center justify-center rounded-[30px] bg-[#0070F0]">
                    <Text className="font-robotomono text-[20px] font-bold text-black">Continue</Text>
                </Pressable>
            </View>
        </View>
    );
}

function WeightStep({
    value,
    unit,
    onChangeValue,
    onChangeUnit,
    onNext,
}: {
    value: number;
    unit: 'kg' | 'lb';
    onChangeValue: (value: number) => void;
    onChangeUnit: (unit: 'kg' | 'lb') => void;
    onNext: () => void;
}) {
    return (
        <View className="flex-1 items-center px-8 pt-10">
            <Text className="mb-10 text-center font-poppins text-[26px] font-semibold text-white">
                Select weight
            </Text>
            <View className="mb-8 flex-row overflow-hidden rounded-[19px] bg-[#F1F4F8]">
                <Pressable
                    onPress={() => onChangeUnit('lb')}
                    className="items-center justify-center px-6 py-2">
                    <Text className="font-opensans text-[13px] text-white">Pound</Text>
                </Pressable>
                <Pressable
                    onPress={() => onChangeUnit('kg')}
                    className={cn(
                        'items-center justify-center rounded-[13px] px-5 py-2',
                        unit === 'kg' ? 'bg-white shadow-sm' : 'bg-transparent'
                    )}>
                    <Text
                        className={cn(
                            'font-poppins text-[12px] font-extrabold',
                            unit === 'kg' ? 'text-black' : 'text-white'
                        )}>
                        Kilogram
                    </Text>
                </Pressable>
            </View>
            <View className="my-10 w-full">
                <WheelPicker
                    value={value}
                    min={unit === 'kg' ? 30 : 60}
                    max={unit === 'kg' ? 200 : 450}
                    onChange={onChangeValue}
                    unit={unit}
                />
            </View>
            <View className="absolute bottom-10 w-full px-8">
                <Pressable
                    onPress={onNext}
                    className="h-[65px] w-full items-center justify-center rounded-[30px] bg-[#0070F0]">
                    <Text className="font-robotomono text-[20px] font-bold text-black">Continue</Text>
                </Pressable>
            </View>
        </View>
    );
}

function GoalWeightStep({
    value,
    unit,
    onChangeValue,
    onChangeUnit,
    onNext,
}: {
    value: number;
    unit: 'kg' | 'lb';
    onChangeValue: (value: number) => void;
    onChangeUnit: (unit: 'kg' | 'lb') => void;
    onNext: () => void;
}) {
    return (
        <View className="flex-1 items-center px-8 pt-20">
            <Text className="mb-10 text-center font-poppins text-[26px] font-semibold text-white">
                Select goal weight
            </Text>
            <View className="mb-8 flex-row overflow-hidden rounded-[19px] bg-[#F1F4F8]">
                <Pressable
                    onPress={() => onChangeUnit('lb')}
                    className="items-center justify-center px-6 py-2">
                    <Text className="font-opensans text-[13px] text-white">Pound</Text>
                </Pressable>
                <Pressable
                    onPress={() => onChangeUnit('kg')}
                    className={cn(
                        'items-center justify-center rounded-[13px] px-5 py-2',
                        unit === 'kg' ? 'bg-white shadow-sm' : 'bg-transparent'
                    )}>
                    <Text
                        className={cn(
                            'font-poppins text-[12px] font-extrabold',
                            unit === 'kg' ? 'text-black' : 'text-white'
                        )}>
                        Kilogram
                    </Text>
                </Pressable>
            </View>
            <View className="my-10 w-full">
                <WheelPicker
                    value={value}
                    min={unit === 'kg' ? 30 : 60}
                    max={unit === 'kg' ? 200 : 450}
                    onChange={onChangeValue}
                    unit={unit}
                />
            </View>
            <View className="absolute bottom-10 w-full px-8">
                <Pressable
                    onPress={onNext}
                    className="h-[65px] w-full items-center justify-center rounded-[30px] bg-[#0070F0]">
                    <Text className="font-robotomono text-[20px] font-bold text-black">Continue</Text>
                </Pressable>
            </View>
        </View>
    );
}

function WaterIntakeStep({
    value,
    onChange,
    onNext,
}: {
    value: number;
    onChange: (value: string) => void;
    onNext: () => void;
}) {
    return (
        <View className="flex-1 items-center px-8 pt-20">
            <Text className="mb-16 text-center font-poppins text-[26px] font-semibold leading-[31px] text-white">
                How much water do you drink daily?
            </Text>
            <View className="w-full flex-row items-center border-b-[3px] border-white/60 pb-2">
                <Input
                    value={value === 0 ? '' : value.toString()}
                    onChangeText={onChange}
                    keyboardType="numeric"
                    placeholder="8"
                    placeholderTextColor="#666"
                    className="flex-1 text-center font-roboto text-[32px] font-bold text-white bg-black"
                />
                <Text className="ml-2 font-poppins text-[18px] text-white/60">glasses</Text>
            </View>
            <View className="absolute bottom-10 w-full px-8">
                <Pressable
                    onPress={onNext}
                    className="h-[65px] w-full items-center justify-center rounded-[30px] bg-[#0070F0]">
                    <Text className="font-robotomono text-[20px] font-bold text-black">Continue</Text>
                </Pressable>
            </View>
        </View>
    );
}

function TrainingLevelStep({
    value,
    onChange,
    onNext,
}: {
    value: string;
    onChange: (value: OnboardingData['trainingLevel']) => void;
    onNext: () => void;
}) {
    const handleSelect = (level: OnboardingData['trainingLevel']) => {
        onChange(level);
        setTimeout(onNext, 300);
    };

    const options = [
        { id: 'introductory' as const, label: 'Introductory', subtitle: 'Has no experience' },
        { id: 'beginner' as const, label: 'Beginner', subtitle: 'I want to start training' },
        { id: 'intermediate' as const, label: 'Intermediate', subtitle: 'I train 1-2 times a week' },
        { id: 'medium' as const, label: 'Medium', subtitle: 'I train 3-5 times a week' },
        { id: 'advanced' as const, label: 'Advanced', subtitle: 'I train more than 5 times a week' },
    ];

    return (
        <ScrollView className="flex-1 px-6 pt-20">
            <Text className="mb-16 text-center font-poppins text-[26px] font-semibold leading-[31px] text-white">
                Choose training level
            </Text>
            <View className="gap-4 pb-32">
                {options.map((option) => (
                    <Pressable
                        key={option.id}
                        onPress={() => handleSelect(option.id)}
                        className={cn(
                            'h-[92px] justify-center rounded-[22px] px-6',
                            value === option.id
                                ? 'border-2 border-white bg-white/25'
                                : 'bg-transparent'
                        )}>
                        <Text
                            className={cn(
                                'font-poppins text-[15px] text-white',
                                value === option.id ? 'font-semibold' : 'font-medium'
                            )}>
                            {option.label}
                        </Text>
                        <Text className="mt-1 font-opensans text-[13px] text-[#C3DBE9]">{option.subtitle}</Text>
                    </Pressable>
                ))}
            </View>
        </ScrollView>
    );
}

function PreferencesStep({
    value,
    onChange,
    onNext,
}: {
    value: string;
    onChange: (value: OnboardingData['preferences']) => void;
    onNext: () => void;
}) {
    const handleSelect = (pref: OnboardingData['preferences']) => {
        onChange(pref);
        setTimeout(onNext, 300);
    };

    const options = [
        { id: 'gym-based' as const, label: 'Gym-based', subtitle: 'I want to start training' },
        { id: 'home-workouts' as const, label: 'Home workouts', subtitle: 'I train 1-2 times a week' },
        { id: 'outdoor-activities' as const, label: 'Outdoor activities', subtitle: 'I train 3-5 times a week' },
        { id: 'mixed' as const, label: 'Mixed', subtitle: 'I train 3-5 times a week' },
        { id: 'not-decided' as const, label: "I haven't decided om my gym yet", subtitle: 'I train 3-5 times a week' },
    ];

    return (
        <ScrollView className="flex-1 px-6 pt-20">
            <Text className="mb-16 text-center font-poppins text-[26px] font-semibold leading-[31px] text-white">
                Preferences
            </Text>
            <View className="gap-4 pb-32">
                {options.map((option) => (
                    <Pressable
                        key={option.id}
                        onPress={() => handleSelect(option.id)}
                        className={cn(
                            'h-[92px] justify-center rounded-[22px] px-6',
                            value === option.id
                                ? 'border-2 border-white bg-white/25'
                                : 'bg-transparent'
                        )}>
                        <Text
                            className={cn(
                                'font-poppins text-[15px] text-white',
                                value === option.id ? 'font-semibold' : 'font-medium'
                            )}>
                            {option.label}
                        </Text>
                        <Text className="mt-1 font-opensans text-[13px] text-[#C3DBE9]">{option.subtitle}</Text>
                    </Pressable>
                ))}
            </View>
        </ScrollView>
    );
}

function WorkoutDaysStep({
    value,
    onChange,
    onNext,
}: {
    value: string[];
    onChange: (value: string[]) => void;
    onNext: () => void;
}) {
    const toggleDay = (day: string) => {
        if (value.includes(day)) {
            onChange(value.filter((d) => d !== day));
        } else {
            onChange([...value, day]);
        }
    };

    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', "I'm not sure"];

    return (
        <View className="flex-1 px-6 pt-16">
            <Text className="mb-14 text-center font-poppins text-[28px] font-bold leading-[34px] text-white">
                Choose days for a{"\n"}work out
            </Text>
            <ScrollView className="flex-1">
                <View className="gap-6 pb-40">
                    {days.map((day) => (
                        <Pressable
                            key={day}
                            onPress={() => toggleDay(day)}
                            className="flex-row items-center gap-4 px-2">
                            <View
                                className={cn(
                                    'h-6 w-6 items-center justify-center rounded-full border-2',
                                    value.includes(day)
                                        ? 'border-[#0070F0] bg-[#0070F0]'
                                        : 'border-white/40 bg-transparent'
                                )}>
                                {value.includes(day) && (
                                    <View className="h-2.5 w-2.5 rounded-full bg-white" />
                                )}
                            </View>
                            <Text
                                className={cn(
                                    'font-poppins text-[18px]',
                                    value.includes(day) ? 'font-semibold text-white' : 'font-medium text-white/80'
                                )}>
                                {day}
                            </Text>
                        </Pressable>
                    ))}
                </View>
            </ScrollView>
            <View className="absolute bottom-6 px-8 w-[80%]">
                <Pressable
                    onPress={onNext}
                    className="h-[65px] w-full items-center justify-center rounded-[30px] bg-[#0070F0]">
                    <Text className="font-robotomono text-[20px] font-bold text-black">Continue</Text>
                </Pressable>
            </View>
        </View>
    );
}

function SleepStep({
    value,
    onChange,
    onNext,
}: {
    value: number;
    onChange: (value: number) => void;
    onNext: () => void;
}) {
    return (
        <View className="flex-1 items-center px-8 pt-20">
            <Text className="mb-16 text-center font-roboto text-[28px] font-bold leading-8 text-white">
                How much sleep do you get?
            </Text>
            <View className="w-full flex-row items-center border-b-[3px] border-white/60 pb-2">
                <Input
                    value={value === 0 ? '' : value.toString()}
                    onChangeText={(val) => onChange(Number(val))}
                    keyboardType="numeric"
                    placeholder="8"
                    placeholderTextColor="#666"
                    className="flex-1 text-center font-roboto text-[32px] bg-transparent font-bold text-white"
                />
                <Text className="ml-2 font-poppins text-[18px] text-white/60">hr</Text>
            </View>
            <View className="absolute bottom-10 w-full px-8">
                <Pressable
                    onPress={onNext}
                    className="h-[65px] w-full items-center justify-center rounded-[30px] bg-[#0070F0]">
                    <Text className="font-robotomono text-[20px] font-bold text-black">Continue</Text>
                </Pressable>
            </View>
        </View>
    );
}

function LoadingStep({ progress }: { progress: number }) {
    return (
        <View className="flex items-center justify-center px-8">
            <Text className="mt-10 text-center font-poppins text-[26px] font-semibold leading-[31px] text-white">
                We create your training plan
            </Text>
            <View className="my-10 items-center">
                <Svg width={353} height={353} viewBox="0 0 353 353">
                    <Defs>
                        <RadialGradient id="grad" cx="50%" cy="50%" r="50%">
                            <Stop offset="0%" stopColor="#2196F3" stopOpacity="1" />
                            <Stop offset="100%" stopColor="#000000" stopOpacity="1" />
                        </RadialGradient>
                    </Defs>
                    <Path
                        d="M 176.5 50 A 126.5 126.5 0 1 1 176.5 303"
                        stroke="url(#grad)"
                        strokeWidth="30"
                        fill="none"
                    />
                    <SvgText
                        x="176.5"
                        y="190"
                        fontSize="50"
                        fontWeight="bold"
                        fill="white"
                        textAnchor="middle">
                        {progress}%
                    </SvgText>
                </Svg>
            </View>
            <Text className="text-center font-opensans text-[15px] leading-[21px] text-white">
                We create a workout according to demographic profile, activity level and interests
            </Text>
        </View>
    );
}

function SummaryStep({ data, onNext }: { data: OnboardingData; onNext: () => void }) {
    console.log('[DEBUG] SummaryStep rendering with data:', data);
    const calculateBMI = () => {
        const heightInMeters = data.heightUnit === 'cm' ? data.height / 100 : data.height * 0.3048;
        const weightInKg = data.weightUnit === 'kg' ? data.weight : data.weight * 0.453592;
        const bmi = weightInKg / (heightInMeters * heightInMeters);
        return bmi.toFixed(1);
    };

    const getBMIStatus = () => {
        const bmi = parseFloat(calculateBMI());
        if (bmi < 18.5) return 'Underweight';
        if (bmi < 25) return 'Normal';
        if (bmi < 30) return 'Overweight';
        return 'Obese';
    };

    return (
        <View className="flex-1 px-8 pt-10">
            <Text className="mb-16 text-center font-poppins text-[26px] font-semibold leading-[31px] text-white">
                Summary of your body metrics
            </Text>
            {data.preferredName ? (
                <Text className="mb-8 text-center font-poppins text-[20px] font-medium text-[#0070F0]">
                    Hey {data.preferredName}!
                </Text>
            ) : null}
            <ScrollView className="flex-1">
                <View className="gap-8 pb-32">
                    <View className="h-[92px] justify-center rounded-[22px] border-2 border-white bg-white/25 px-6">
                        <Text className="font-opensans text-[12px] text-[#C3DBE9]">Your BMI</Text>
                        <View className="mt-1 flex-row items-center justify-between">
                            <Text className="font-poppins text-[15px] font-medium text-white">
                                {calculateBMI()} BMI
                            </Text>
                            <Text className="font-poppins text-[15px] font-medium text-white">
                                {getBMIStatus()}
                            </Text>
                        </View>
                    </View>

                    <View className="flex-row gap-4">
                        <View className="h-[60px] flex-1 justify-center rounded-[15px] border-[1.6px] border-white bg-white/25 px-5">
                            <Text className="font-opensans text-[12px] text-[#C3DBE9]">Age</Text>
                            <Text className="font-poppins text-[15px] font-medium text-white">{data.age} yrs</Text>
                        </View>
                        <View className="h-[60px] flex-1 justify-center rounded-[15px] border-[1.6px] border-white bg-white/25 px-5">
                            <Text className="font-opensans text-[12px] text-[#C3DBE9]">Height</Text>
                            <Text className="font-poppins text-[15px] font-medium text-white">{data.height} {data.heightUnit}</Text>
                        </View>
                    </View>

                    <View className="flex-row gap-4">
                        <View className="h-[60px] flex-1 justify-center rounded-[15px] border-[1.6px] border-white bg-white/25 px-5">
                            <Text className="font-opensans text-[12px] text-[#C3DBE9]">Current Weight</Text>
                            <Text className="font-poppins text-[15px] font-medium text-white">{data.weight} {data.weightUnit}</Text>
                        </View>
                        <View className="h-[60px] flex-1 justify-center rounded-[15px] border-[1.6px] border-white bg-white/25 px-5">
                            <Text className="font-opensans text-[12px] text-[#C3DBE9]">Weight Goal</Text>
                            <Text className="font-poppins text-[15px] font-medium text-white">{data.goalWeight} {data.weightUnit}</Text>
                        </View>
                    </View>

                    <View className="h-[60px] justify-center rounded-[15px] border-[1.6px] border-white bg-white/25 px-5">
                        <View className="flex-row items-center justify-between">
                            <Text className="font-opensans text-[12px] text-[#C3DBE9]">Metabolism speed</Text>
                            <Text className="font-poppins text-[15px] font-medium text-white">
                                1858 Cal/Day
                            </Text>
                        </View>
                    </View>
                </View>
            </ScrollView>
            <View className="absolute bottom-10 w-[80%] px-8">
                <Pressable
                    onPress={onNext}
                    className="h-[65px] w-full items-center justify-center rounded-[30px] bg-[#0070F0]">
                    <Text className="font-robotomono text-[20px] font-bold text-black">Continue</Text>
                </Pressable>
            </View>
        </View>
    );
}

// Final Step Component with Logical Submission
function FinalStep() {
    const { user } = useAuth();
    const router = useRouter(); // Import useRouter from expo-router

    const finishOnboarding = async () => {
        // Navigate to tabs
        router.replace('/(tabs)');
    };

    return (
        <View className="flex-1 items-center justify-center px-8">
            <Text className="mb-20 text-center font-poppins text-[26px] font-semibold leading-[31px] text-white">
                We create your training plan
            </Text>
            <View className="my-20 h-[163px] w-[163px] items-center justify-center rounded-full bg-[#0070F0]/20">
                <Text className="text-[60px]">✓</Text>
            </View>
            <View className="absolute bottom-10 w-full px-8">
                <Pressable
                    onPress={finishOnboarding}
                    className="h-[65px] w-full items-center justify-center rounded-[30px] bg-[#0070F0]">
                    <Text className="font-robotomono text-[20px] font-bold text-black">Start Training</Text>
                </Pressable>
            </View>
        </View>
    );
}
