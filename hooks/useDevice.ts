import { useWindowDimensions } from 'react-native';

export const useDevice = () => {
  const { width, height } = useWindowDimensions();
  return {
    isTablet: width >= 768,
    isLargeTablet: width >= 1024,
    width,
    height
  };
};