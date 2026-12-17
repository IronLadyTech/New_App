import React, { useState } from 'react';
import { View } from 'react-native';

/**
 * Room for the tallest of several texts that take turns in one place, so the page under them does
 * not jump when they change. The others are laid out unseen, only to be measured.
 */
export default function SteadyHeight({ items, render, children, style }) {
  const [tall, setTall] = useState(0);
  return (
    <View style={[style, { minHeight: tall }]}>
      <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden style={{ position: 'absolute', top: 0, left: 0, right: 0, opacity: 0 }}>
        {items.map((item, i) => (
          <View
            key={i}
            style={{ position: i ? 'absolute' : 'relative', top: 0, left: 0, right: 0 }}
            onLayout={(e) => {
              const h = Math.ceil(e.nativeEvent.layout.height);
              setTall((t) => (h > t ? h : t));
            }}
          >
            {render(item)}
          </View>
        ))}
      </View>
      {children}
    </View>
  );
}
