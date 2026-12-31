import { createContext, useContext, type ReactNode } from 'react';

const ScreenFocus = createContext(true);

export type BottomSheetScreenProps = {
  focused: boolean;
  children: ReactNode;
};

export function BottomSheetScreen({
  focused,
  children,
}: BottomSheetScreenProps) {
  const parentFocused = useContext(ScreenFocus);
  return (
    <ScreenFocus.Provider value={parentFocused && focused}>
      {children}
    </ScreenFocus.Provider>
  );
}

export function useScreenFocus() {
  return useContext(ScreenFocus);
}
