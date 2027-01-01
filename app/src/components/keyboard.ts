import { createContext, useContext, useEffect, useRef, useState, type RefObject } from 'react';
import { Keyboard, Platform, TextInput, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance } from 'react-native';

/**
 * True inside the tab navigator. Tab screens sit above the tab bar, so their pinned footers need
 * no extra room for the phone's navigation bar; full-screen modals (add entry, loan form) do.
 */
export const InTabsContext = createContext(false);
export const useInTabs = () => useContext(InTabsContext);

/** Android draws the app under the keyboard (edge-to-edge), so we pad for it on both platforms. */
export const keyboardBehavior = Platform.OS === 'web' ? undefined : 'padding';

export function useKeyboardVisible() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const show = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', () => setVisible(true));
    const hide = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => setVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return visible;
}

/**
 * When the keyboard opens, scrolls the focused input into the visible part of a ScrollView.
 * Android doesn't do this by itself once the view shrinks for the keyboard.
 * Spread the returned props onto the ScrollView.
 */
export function useScrollToFocusedInput(scrollRef: RefObject<ScrollViewInstance | null>) {
  const offset = useRef(0);
  const height = useRef(0);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const sub = Keyboard.addListener('keyboardDidShow', () => {
      // Wait a moment so the ScrollView has shrunk to the space above the keyboard.
      clearTimeout(timer);
      timer = setTimeout(() => {
        const input = TextInput.State.currentlyFocusedInput();
        const scroll = scrollRef.current;
        const inner = scroll?.getInnerViewRef();
        if (!input || !scroll || !inner) return;
        input.measureLayout(
          inner,
          (_x, y, _w, h) => {
            const top = offset.current;
            const bottom = top + height.current;
            const margin = 24;
            if (y - margin < top) scroll.scrollTo({ y: Math.max(0, y - margin), animated: true });
            else if (y + h + margin > bottom) scroll.scrollTo({ y: y + h + margin - height.current, animated: true });
          },
          () => undefined,
        );
      }, 120);
    });
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, [scrollRef]);

  return {
    onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      offset.current = e.nativeEvent.contentOffset.y;
    },
    onLayout: (e: LayoutChangeEvent) => {
      height.current = e.nativeEvent.layout.height;
    },
    scrollEventThrottle: 32,
  };
}
