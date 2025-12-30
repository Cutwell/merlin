import { createContext, useContext, useState } from 'react';

const AnimationContext = createContext();

export const useAnimation = () => {
  const context = useContext(AnimationContext);
  if (!context) {
    throw new Error('useAnimation must be used within AnimationProvider');
  }
  return context;
};

export const AnimationProvider = ({ children }) => {
  const [currentAnimation, setCurrentAnimation] = useState('idle');

  const playThinking = () => {
    console.log('[AnimationContext] playThinking called, changing state to: thinking');
    setCurrentAnimation('thinking');
  };

  const playIdle = () => {
    console.log('[AnimationContext] playIdle called, changing state to: idle');
    setCurrentAnimation('idle');
  };

  const playHi = () => {
    console.log('[AnimationContext] playHi called, changing state to: hi');
    setCurrentAnimation('hi');
  };

  return (
    <AnimationContext.Provider
      value={{
        currentAnimation,
        playThinking,
        playIdle,
        playHi,
      }}
    >
      {children}
    </AnimationContext.Provider>
  );
};
