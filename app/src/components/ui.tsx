import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useRef, type ComponentProps, type ReactNode } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ScrollViewInstance,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { keyboardBehavior, useInTabs, useKeyboardVisible, useScrollToFocusedInput } from './keyboard';
import { minTouch, radius, space, type, useColors } from '../lib/theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

// ---------------------------------------------------------------------------------------------
// Text: four sizes, two weights. Numbers use tabular figures so columns of amounts line up.
// ---------------------------------------------------------------------------------------------

type TextVariant = keyof typeof type;

export function T({
  variant = 'body',
  color,
  weight,
  numeric,
  style,
  children,
  numberOfLines,
  accessibilityRole,
}: {
  variant?: TextVariant;
  color?: string;
  weight?: '400' | '600';
  numeric?: boolean;
  style?: StyleProp<TextStyle>;
  children: ReactNode;
  numberOfLines?: number;
  accessibilityRole?: 'header' | 'text';
}) {
  const c = useColors();
  return (
    <Text
      numberOfLines={numberOfLines}
      accessibilityRole={accessibilityRole}
      style={[
        type[variant],
        { color: color ?? (variant === 'label' || variant === 'small' ? c.muted : c.text) },
        weight ? { fontWeight: weight } : null,
        numeric ? { fontVariant: ['tabular-nums'] } : null,
        style,
      ]}
    >
      {children}
    </Text>
  );
}

// ---------------------------------------------------------------------------------------------
// Screens
// ---------------------------------------------------------------------------------------------

export function Screen({
  title,
  children,
  right,
  subtitle,
  back,
  footer,
  fab,
  scroll = true,
}: {
  title: string;
  children: ReactNode;
  right?: ReactNode;
  subtitle?: string;
  /** Shows a back button and a smaller title (pushed screens). */
  back?: boolean;
  /** Pinned to the bottom, inside the thumb zone (main actions). */
  footer?: ReactNode;
  /** A floating add button. */
  fab?: ReactNode;
  scroll?: boolean;
}) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const inTabs = useInTabs();
  const keyboardVisible = useKeyboardVisible();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const keyboardScroll = useScrollToFocusedInput(scrollRef);
  const header = (
    <View style={styles.header}>
      {back ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          style={styles.iconButton}
          hitSlop={4}
        >
          <Ionicons name="chevron-back" size={24} color={c.text} />
        </Pressable>
      ) : null}
      <View style={{ flex: 1 }}>
        {subtitle && !back ? <T variant="label">{subtitle}</T> : null}
        <T variant={back ? 'title' : 'display'} accessibilityRole="header" numberOfLines={1}>
          {title}
        </T>
        {subtitle && back ? <T variant="label">{subtitle}</T> : null}
      </View>
      {right}
    </View>
  );

  const content = (
    <>
      {header}
      {children}
    </>
  );

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: c.background }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={keyboardBehavior}>
        {scroll ? (
          <ScrollView
            ref={scrollRef}
            {...keyboardScroll}
            contentContainerStyle={[styles.screen, fab ? { paddingBottom: 104 } : null]}
            keyboardShouldPersistTaps="handled"
          >
            {content}
          </ScrollView>
        ) : (
          <View style={[styles.screen, { flex: 1 }]}>{content}</View>
        )}
        {footer ? (
          <View
            style={[
              styles.footer,
              { backgroundColor: c.background, borderTopColor: c.border },
              // Outside the tabs the footer reaches the bottom edge: keep it above the phone's navigation bar.
              !inTabs && !keyboardVisible ? { paddingBottom: space.lg + insets.bottom } : null,
            ]}
          >
            <View style={styles.footerInner}>{footer}</View>
          </View>
        ) : null}
        {fab}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function Card({
  children,
  style,
  flush,
  tone,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** No vertical padding: for lists of rows with their own height. */
  flush?: boolean;
  tone?: 'owed' | 'hero';
}) {
  const c = useColors();
  const toneStyle =
    tone === 'owed'
      ? { backgroundColor: c.owedSoft, borderWidth: 1, borderColor: c.owedBorder }
      : tone === 'hero'
        ? { backgroundColor: c.hero }
        : { backgroundColor: c.card, shadowColor: c.shadow };
  return (
    <View style={[styles.card, !tone && styles.cardShadow, toneStyle, flush && { paddingVertical: space.xs }, style]}>
      {children}
    </View>
  );
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <View style={styles.sectionTitle}>
      <T variant="body" weight="600" accessibilityRole="header">
        {children}
      </T>
      {right}
    </View>
  );
}

export function Empty({ text, action }: { text: string; action?: ReactNode }) {
  return (
    <View style={{ alignItems: 'center', gap: space.md, paddingVertical: space.xl }}>
      <T variant="label" style={{ textAlign: 'center' }}>
        {text}
      </T>
      {action}
    </View>
  );
}

// ---------------------------------------------------------------------------------------------
// Controls (every touch target is at least 44 pt)
// ---------------------------------------------------------------------------------------------

export function Button({
  label,
  onPress,
  variant = 'primary',
  loading,
  disabled,
  icon,
  color,
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  loading?: boolean;
  disabled?: boolean;
  icon?: IconName;
  /** Background of a primary button when it carries meaning (income green, owed orange). */
  color?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const c = useColors();
  const bg =
    variant === 'primary' ? (color ?? c.primary) : variant === 'secondary' ? c.primarySoft : 'transparent';
  const fg =
    variant === 'primary'
      ? c.primaryText
      : variant === 'danger'
        ? c.danger
        : c.primaryStrong;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!(disabled || loading), busy: !!loading }}
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg, opacity: disabled ? 0.45 : pressed ? 0.8 : 1 },
        variant === 'ghost' || variant === 'danger' ? { borderWidth: 1, borderColor: c.border } : null,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={styles.row}>
          {icon ? <Ionicons name={icon} size={20} color={fg} /> : null}
          <Text style={[type.body, { color: fg, fontWeight: '600' }]}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function IconButton({
  icon,
  label,
  onPress,
  color,
  background,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  color?: string;
  background?: string;
}) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.iconButton,
        { backgroundColor: background ?? 'transparent', opacity: pressed ? 0.7 : 1 },
      ]}
    >
      <Ionicons name={icon} size={22} color={color ?? c.text} />
    </Pressable>
  );
}

export function Fab({ label, onPress, text }: { label: string; onPress: () => void; text?: string }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.fab,
        { backgroundColor: c.primary, shadowColor: c.primary, opacity: pressed ? 0.85 : 1 },
        text ? { width: 'auto', paddingHorizontal: space.xl } : null,
      ]}
    >
      <Ionicons name="add" size={26} color={c.primaryText} />
      {text ? <Text style={[type.body, { color: c.primaryText, fontWeight: '600' }]}>{text}</Text> : null}
    </Pressable>
  );
}

export function Input(props: TextInputProps & { label?: string; prefix?: string }) {
  const c = useColors();
  const { label, prefix, style, ...rest } = props;
  return (
    <View style={{ gap: space.xs }}>
      {label ? <T variant="label">{label}</T> : null}
      <View style={[styles.inputBox, { borderColor: c.borderStrong, backgroundColor: c.card }]}>
        {prefix ? <T color={c.muted}>{prefix}</T> : null}
        <TextInput
          accessibilityLabel={label ?? rest.placeholder}
          placeholderTextColor={c.faint}
          style={[styles.input, { color: c.text }, style]}
          {...rest}
        />
      </View>
    </View>
  );
}

export function Chip({
  label,
  selected,
  onPress,
  color,
  icon,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  /** A colour swatch chip (habits). */
  color?: string;
  icon?: IconName;
}) {
  const c = useColors();
  const active = color ?? c.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      accessibilityLabel={color ? `Colour ${label}` : label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        color
          ? { backgroundColor: color, borderColor: selected ? c.text : color, borderWidth: selected ? 3 : 1, width: 40 }
          : {
              backgroundColor: selected ? active : c.card,
              borderColor: selected ? active : c.borderStrong,
            },
        pressed ? { opacity: 0.8 } : null,
      ]}
    >
      {icon ? <Ionicons name={icon} size={16} color={selected ? c.background : c.text} /> : null}
      {color ? null : (
        <Text style={[type.label, { color: selected ? c.background : c.text, fontWeight: '600' }]}>{label}</Text>
      )}
    </Pressable>
  );
}

/** A row of options where one is chosen (Expense / Income, Overview / Loans ...). */
export function Segmented<V extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: V; label: string; color?: string }[];
  value: V;
  onChange: (value: V) => void;
  label: string;
}) {
  const c = useColors();
  return (
    <View accessibilityRole="tablist" accessibilityLabel={label} style={[styles.segment, { backgroundColor: c.segment }]}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            style={[
              styles.segmentItem,
              selected ? [styles.segmentSelected, { backgroundColor: c.card, shadowColor: c.shadow }] : null,
            ]}
          >
            <Text
              style={[type.label, { fontWeight: '600', color: selected ? (option.color ?? c.text) : c.muted }]}
              numberOfLines={1}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      style={[styles.row, { minHeight: 48, justifyContent: 'space-between' }]}
    >
      <T>{label}</T>
      <View style={[styles.toggleTrack, { backgroundColor: value ? c.primary : c.borderStrong }]}>
        <View style={[styles.toggleThumb, { alignSelf: value ? 'flex-end' : 'flex-start' }]} />
      </View>
    </Pressable>
  );
}

// ---------------------------------------------------------------------------------------------
// Data display
// ---------------------------------------------------------------------------------------------

export function ProgressBar({
  value,
  color,
  track,
  height = 8,
  label,
}: {
  /** 0 to 1 */
  value: number;
  color?: string;
  track?: string;
  height?: number;
  /** Read by screen readers, e.g. "Food budget, 81 percent used". */
  label?: string;
}) {
  const c = useColors();
  const pct = Math.max(0, Math.min(1, value));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(pct * 100) }}
      style={{ height, borderRadius: height / 2, backgroundColor: track ?? c.track, overflow: 'hidden' }}
    >
      <View style={{ width: `${pct * 100}%`, height, borderRadius: height / 2, backgroundColor: color ?? c.primary }} />
    </View>
  );
}

/** A soft square with an icon or a letter, the start of most rows. */
export function IconBadge({
  icon,
  letter,
  color,
  background,
  round,
}: {
  icon?: IconName;
  letter?: string;
  color: string;
  background: string;
  round?: boolean;
}) {
  return (
    <View style={[styles.badge, { backgroundColor: background, borderRadius: round ? 20 : 12 }]}>
      {icon ? (
        <Ionicons name={icon} size={20} color={color} />
      ) : (
        <Text style={[type.body, { color, fontWeight: '600' }]}>{letter}</Text>
      )}
    </View>
  );
}

/** One row of a list card: badge, title and subtitle, value on the right. */
export function ListRow({
  left,
  title,
  subtitle,
  right,
  onPress,
  last,
  accessibilityLabel,
}: {
  left?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  right?: ReactNode;
  onPress?: () => void;
  last?: boolean;
  accessibilityLabel?: string;
}) {
  const c = useColors();
  const body = (
    <>
      {left}
      <View style={{ flex: 1, minWidth: 0 }}>
        {typeof title === 'string' ? <T numberOfLines={1}>{title}</T> : title}
        {typeof subtitle === 'string' ? (
          <T variant="label" numberOfLines={2}>
            {subtitle}
          </T>
        ) : (
          subtitle
        )}
      </View>
      {right}
    </>
  );
  const style = [styles.listRow, !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border }];
  return onPress ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [style, pressed ? { opacity: 0.7 } : null]}
    >
      {body}
    </Pressable>
  ) : (
    <View style={style}>{body}</View>
  );
}

/** A label over a value: "Income / ₹65,000". Values are bigger than labels. */
export function Stat({ label, value, color, size = 'title' }: { label: string; value: string; color?: string; size?: 'title' | 'body' | 'display' }) {
  return (
    <View style={{ gap: 2 }}>
      <T variant="label">{label}</T>
      <T variant={size} weight="600" numeric color={color} numberOfLines={1}>
        {value}
      </T>
    </View>
  );
}

// ---------------------------------------------------------------------------------------------
// Bottom sheet (forms that open over a screen)
// ---------------------------------------------------------------------------------------------

export function Sheet({
  visible,
  onClose,
  title,
  children,
  footer,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardVisible();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const keyboardScroll = useScrollToFocusedInput(scrollRef);
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={keyboardBehavior}>
        <Pressable accessibilityLabel="Close" style={styles.scrim} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            { backgroundColor: c.card, maxHeight: '90%', marginTop: insets.top },
            // Keep the Save button above the phone's navigation bar (the keyboard covers it when open).
            { paddingBottom: space.xl + (keyboardVisible ? 0 : insets.bottom) },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: c.border }]} />
          <View style={[styles.row, { justifyContent: 'space-between' }]}>
            <T variant="title" accessibilityRole="header">
              {title}
            </T>
            <IconButton icon="close" label="Close" onPress={onClose} />
          </View>
          <ScrollView
            ref={scrollRef}
            {...keyboardScroll}
            contentContainerStyle={{ gap: space.lg, paddingBottom: space.lg }}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
          {footer}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export const styles = StyleSheet.create({
  screen: { padding: space.lg, paddingTop: space.xl, gap: space.lg, paddingBottom: 48, maxWidth: 720, width: '100%', alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.xs, minHeight: minTouch },
  footer: { borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: space.lg, paddingTop: space.md, paddingBottom: space.lg },
  footerInner: { maxWidth: 720, width: '100%', alignSelf: 'center', flexDirection: 'row', gap: space.sm },
  card: { borderRadius: radius.lg, padding: space.lg, gap: space.md },
  cardShadow: { shadowOpacity: 0.06, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  sectionTitle: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: -space.sm },
  button: { minHeight: 52, borderRadius: radius.md, paddingHorizontal: space.lg, alignItems: 'center', justifyContent: 'center' },
  iconButton: { width: minTouch, height: minTouch, borderRadius: minTouch / 2, alignItems: 'center', justifyContent: 'center' },
  fab: {
    position: 'absolute',
    right: space.lg,
    bottom: space.lg,
    width: 56,
    height: 56,
    borderRadius: 28,
    flexDirection: 'row',
    gap: space.sm,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.35,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  inputBox: { flexDirection: 'row', alignItems: 'center', gap: space.sm, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: space.md, minHeight: 48 },
  input: { flex: 1, fontSize: 15, paddingVertical: space.md, minWidth: 0 },
  chip: { minHeight: 40, borderRadius: radius.pill, borderWidth: 1, paddingHorizontal: space.lg, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center' },
  segment: { flexDirection: 'row', padding: space.xs, borderRadius: 12, gap: space.xs },
  segmentItem: { flex: 1, minHeight: 40, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.xs },
  segmentSelected: { shadowOpacity: 0.08, shadowRadius: 2, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  toggleTrack: { width: 48, height: 28, borderRadius: 14, padding: 3, justifyContent: 'center' },
  toggleThumb: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#FFFFFF' },
  badge: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 60, paddingVertical: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  grid2: { flexDirection: 'row', gap: space.sm },
  scrim: { flex: 1, backgroundColor: 'rgba(17,24,39,0.5)' },
  sheet: {
    maxHeight: '90%',
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: space.lg,
    paddingTop: space.sm,
    paddingBottom: space.xl,
    gap: space.md,
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
  },
  handle: { width: 40, height: 4, borderRadius: 2, alignSelf: 'center' },
});
