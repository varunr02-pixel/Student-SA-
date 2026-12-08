import { StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../theme';

const BADGE_COLORS = {
  State: { bg: COLORS.orangeSoft, text: '#c2410c', border: '#fed7aa' },
  CBSE: { bg: COLORS.skySoft, text: COLORS.skyDark, border: '#bae6fd' },
  ICSE: { bg: COLORS.emeraldSoft, text: '#047857', border: '#a7f3d0' },
};

export function BoardBadge({ board }) {
  const style = BADGE_COLORS[board] || BADGE_COLORS.CBSE;
  return (
    <View style={[styles.badge, { backgroundColor: style.bg, borderColor: style.border }]}>
      <Text style={[styles.text, { color: style.text }]}>{board}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 11,
    fontWeight: '700',
  },
});
