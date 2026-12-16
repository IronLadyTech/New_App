import React from 'react';
import { Image, View } from 'react-native';
import { normalLetters, plainText, cleanYoutubeUrl } from '../../utils/guestMedia';
import { placeItems } from '../../utils/mediaLayout';
import { youtubeIdFromUri } from '../../utils/videoSource';
import { A, Btn, Card, Row, T } from './adminUi';
import { builtInItems } from './GuestAddOnForms';

const EASY_TO_SWIPE = 10;

/** Every talk or episode in one shape: the ones staff added (newest first), then the built-in ones. */
export function placedItems(kind, rows) {
  const added = rows.map((r) => ({
    assetKey: `cms:${r.id}`,
    title: normalLetters(r.title),
    who: [r.who, r.role].map(plainText).filter(Boolean).join(', '),
    img: { uri: r.imageUrl || `https://i.ytimg.com/vi/${youtubeIdFromUri(cleanYoutubeUrl(r.url))}/hqdefault.jpg` },
    removed: r.published === false,
    row: r,
  }));
  const own = builtInItems(kind).map((x) => ({
    assetKey: x.assetKey,
    title: x.title,
    who: String(x.person || x.who || '').split(' · ').join(', '),
    img: x.img,
  }));
  return [...added, ...own];
}

/**
 * CMS → C-suite talks and Podcast: what slides on Home, what is only in "See all", and what is out
 * of the app. `onSave(layout, row, message)` saves the new choice, with the row it changes if any.
 */
export default function MediaPlacement({ noun, items, layout, canEdit, busy, onSave, onEdit, onDelete, onWarn }) {
  const { home, inside, removed } = placeItems(items, layout);
  const ids = home.map((x) => x.assetKey);
  const keep = (id) => layout.hidden.filter((h) => h !== id);

  const putOnHome = (x) => onSave({ home: [x.assetKey, ...ids], hidden: layout.hidden }, null, 'It is on Home now, in the first place.');
  const takeOff = (x) => {
    if (home.length < 2) return onWarn(`Home needs at least one ${noun}. Put another one on Home first.`);
    return onSave({ home: ids.filter((id) => id !== x.assetKey), hidden: layout.hidden }, null, 'Taken off Home. It is still in “See all”.');
  };
  const move = (i, by) => {
    const next = [...ids];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    return onSave({ home: next, hidden: layout.hidden }, null, 'Order on Home saved.');
  };
  const remove = (x) => {
    if (home.length + inside.length < 2) return onWarn(`The app needs at least one ${noun}.`);
    const left = ids.filter((id) => id !== x.assetKey);
    if (!left.length) return onWarn(`This is the only ${noun} on Home. Put another one on Home first.`);
    return onSave(
      { home: left, hidden: x.row ? layout.hidden : [...keep(x.assetKey), x.assetKey] },
      x.row ? { id: x.row.id, published: false } : null,
      'Removed from the app. You can bring it back from the list at the bottom.'
    );
  };
  const bringBack = (x) =>
    onSave({ home: ids, hidden: keep(x.assetKey) }, x.row ? { id: x.row.id, published: true } : null, 'It is back, in “See all”. Put it on Home if you want it there too.');

  const line = (x, i, buttons, faded) => (
    <Card key={x.assetKey} style={{ marginBottom: 8, padding: 10, opacity: faded ? 0.7 : 1 }}>
      <Row gap={10} style={{ alignItems: 'center', flexWrap: 'wrap' }}>
        {i === null ? null : <T size={14} weight="bold" style={{ width: 20, textAlign: 'right' }}>{i + 1}</T>}
        <Image source={x.img} style={{ width: 78, height: 44, borderRadius: 6, backgroundColor: A.line }} resizeMode="cover" />
        <View style={{ flex: 1, minWidth: 180 }}>
          <T size={14} weight="semibold" numberOfLines={2}>{x.title}</T>
          <T size={12} color={A.muted} numberOfLines={1}>{`${x.who}${x.row ? '' : '. Built into the app'}`}</T>
        </View>
        {canEdit ? <Row gap={6} style={{ alignItems: 'center', flexWrap: 'wrap' }}>{buttons}</Row> : null}
      </Row>
    </Card>
  );
  const btn = (label, onPress, disabled) => <Btn key={label} label={label} kind="ghost" small disabled={busy || disabled} onPress={onPress} />;
  const editBtn = (x) => (x.row ? btn('Edit', () => onEdit(x.row)) : null);
  const heading = (title, count, text) => (
    <View style={{ marginTop: 18, marginBottom: 8 }}>
      <T size={16} weight="bold">{`${title} (${count})`}</T>
      <T size={13} color={A.muted} style={{ marginTop: 2, lineHeight: 18 }}>{text}</T>
    </View>
  );

  return (
    <View>
      {heading(
        'On Home',
        home.length,
        home.length > EASY_TO_SWIPE
          ? `These slide on Home and Engage, in this order. ${home.length} is a lot to swipe through: about ${EASY_TO_SWIPE} or fewer is easier.`
          : 'These slide on Home and Engage, in this order.'
      )}
      {home.map((x, i) =>
        line(x, i, [
          btn('↑', () => move(i, -1), i === 0),
          btn('↓', () => move(i, 1), i === home.length - 1),
          btn('Take off Home', () => takeOff(x)),
          editBtn(x),
          btn('Remove from app', () => remove(x)),
        ])
      )}
      {heading('Only in “See all”', inside.length, inside.length ? 'Not on Home. Women find these when they press “See all”.' : `Nothing here: every ${noun} is on Home. Press “Take off Home” on the ones you want only inside.`)}
      {inside.map((x) => line(x, null, [btn('Put on Home', () => putOnHome(x)), editBtn(x), btn('Remove from app', () => remove(x))]))}
      {removed.length ? (
        <>
          {heading('Removed from the app', removed.length, 'Nobody sees these. Bring one back whenever you want.')}
          {removed.map((x) =>
            line(x, null, [btn('Bring back', () => bringBack(x)), editBtn(x), x.row ? btn('Delete for good', () => onDelete(x.row)) : null], true)
          )}
        </>
      ) : null}
    </View>
  );
}
