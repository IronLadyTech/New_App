import React, { useCallback, useEffect, useRef } from 'react';
import LiquidTabBar, { useLiquidItems } from './LiquidTabBar';

const ICONS = {
  Home: { icon: 'home', outline: 'home-outline' },
  Programs: { icon: 'layers', outline: 'layers', pack: 'material' },
  Engage: { icon: 'record-voice-over', outline: 'record-voice-over', pack: 'material' },
};

export default function GuestTabBar({ state, descriptors, navigation }) {
  const iconFor = useCallback((name) => ICONS[name] || { icon: 'ellipse', outline: 'ellipse-outline' }, []);
  const items = useLiquidItems(state, descriptors, iconFor);
  const last = useRef(0);
  const found = items.findIndex((item) => item.key === state.routes[state.index]?.key);
  const activeIndex = found >= 0 ? (last.current = found) : last.current;

  // Build the other tabs in the background, one at a time: the first tap on Programs or Engage then
  // shows a page that already exists instead of building it while she waits.
  const preloaded = useRef(false);
  useEffect(() => {
    if (preloaded.current || typeof navigation.preload !== 'function') return undefined;
    preloaded.current = true;
    const timers = items
      .filter((_, i) => i !== activeIndex)
      .map((item, n) => setTimeout(() => navigation.preload(item.name), 3200 + n * 1500));
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <LiquidTabBar
      items={items}
      activeIndex={activeIndex}
      onPress={(item) => {
        const event = navigation.emit({
          type: 'tabPress',
          target: item.key,
          canPreventDefault: true,
        });
        if (event.defaultPrevented) return;
        navigation.navigate(item.name);
      }}
    />
  );
}

const PAGE_ITEMS = Object.entries(ICONS).map(([name, icons]) => ({ key: name, name, label: name, ...icons }));

/** The same bar for a guest page that lies over the tabs; a tap goes to that tab. */
export function GuestPageBar({ navigation, active }) {
  return (
    <LiquidTabBar
      items={PAGE_ITEMS}
      activeIndex={PAGE_ITEMS.findIndex((item) => item.name === active)}
      onPress={(item) => navigation.popTo('GuestTabs', { screen: item.name })}
    />
  );
}
