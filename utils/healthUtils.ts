/**
 * Calculates Body Mass Index (BMI).
 * Formula: weight (kg) / [height (m)]^2
 * 
 * @param weight In kilograms (kg)
 * @param height In centimeters (cm)
 * @returns Calculated BMI rounded to 1 decimal place
 */
export const calculateBMI = (weight: number, height: number): number => {
    if (!weight || !height || height === 0) return 0;

    // Convert height from cm to meters
    const heightInMeters = height / 100;
    const bmi = weight / (heightInMeters * heightInMeters);

    return parseFloat(bmi.toFixed(1));
};

/**
 * Categorizes BMI value into standard ranges.
 * 
 * @param bmi BMI value
 * @returns Human-readable status string
 */
export const getBMIStatus = (bmi: number): string => {
    if (bmi <= 0) return 'N/A';
    if (bmi < 18.5) return 'Underweight';
    if (bmi < 25) return 'Normal';
    if (bmi < 30) return 'Overweight';
    return 'Obese';
};
