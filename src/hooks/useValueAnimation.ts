import { useState, useEffect, useRef } from 'react';

interface UseValueAnimationOptions {
  duration?: number;
  animateOnIncrease?: boolean;
  animateOnDecrease?: boolean;
  animateOnChange?: boolean;
}

export const useValueAnimation = (
  value: number | string,
  options: UseValueAnimationOptions = {}
) => {
  const {
    duration = 600,
    animateOnIncrease = true,
    animateOnDecrease = true,
    animateOnChange = true
  } = options;

  const [animationClass, setAnimationClass] = useState<string>('');
  const previousValue = useRef<number | string>(value);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const prev = previousValue.current;
    const current = value;

    // Clear any existing timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    // Determine animation type
    let animClass = '';
    
    if (typeof prev === 'number' && typeof current === 'number') {
      if (current > prev && animateOnIncrease) {
        animClass = 'animate-count-up metric-increased';
      } else if (current < prev && animateOnDecrease) {
        animClass = 'animate-slide-down metric-decreased';
      } else if (current !== prev && animateOnChange) {
        animClass = 'animate-fade-in metric-updated';
      }
    } else if (prev !== current && animateOnChange) {
      animClass = 'animate-fade-in metric-updated';
    }

    if (animClass) {
      setAnimationClass(animClass);
      
      // Remove animation class after duration
      timeoutRef.current = setTimeout(() => {
        setAnimationClass('');
      }, duration);
    }

    // Update previous value
    previousValue.current = current;

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [value, duration, animateOnIncrease, animateOnDecrease, animateOnChange]);

  return animationClass;
};

export default useValueAnimation;