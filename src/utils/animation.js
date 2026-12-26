import { LayoutAnimation, Platform, UIManager } from 'react-native';

let configured = false;

export function enableLayoutAnimation() {
  if (configured || Platform.OS !== 'android') return;
  if (UIManager && UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
  }
  configured = true;
}

/** Smoothly animates layout changes when vehicles/trips are added or removed. */
export function animateLayout() {
  enableLayoutAnimation();
  if (Platform.OS === 'web' || !LayoutAnimation?.configureNext) return;
  LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
}
