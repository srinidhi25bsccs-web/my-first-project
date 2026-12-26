import React from 'react';
import { Keyboard, Platform, TouchableWithoutFeedback } from 'react-native';

/**
 * Dismisses the keyboard when tapping outside inputs on iOS/Android.
 * On web, TouchableWithoutFeedback sets `focusable` on its child and fires
 * Keyboard.dismiss on press, which steals focus from TextInputs. Render the
 * children directly on web so typing works normally.
 */
export default function DismissKeyboardView({ children }) {
  if (Platform.OS === 'web') return children;

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      {children}
    </TouchableWithoutFeedback>
  );
}
