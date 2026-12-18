import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import Svg, {
  Defs,
  LinearGradient,
  Stop,
  Rect,
  Ellipse,
  Path,
  G,
} from 'react-native-svg';
import { useAppTheme } from '../../stores/themeStore';

export type MobileLogoVariant = 'emblem' | 'app-icon' | 'compact' | 'full';
export type MobileLogoTone = 'auto' | 'light' | 'dark';

interface EcivreSLogoProps {
  variant?: MobileLogoVariant;
  tone?: MobileLogoTone;
  size?: number;
  subtitle?: string;
  showTagline?: boolean;
  style?: ViewStyle;
}

export const EcivreSEmblemSvg: React.FC<{
  size?: number;
  appIcon?: boolean;
  tone?: 'auto' | 'dark' | 'light';
}> = ({ size = 48, appIcon = false, tone = 'auto' }) => {
  const { isDark: themeIsDark } = useAppTheme();
  const isDark = appIcon ? true : tone === 'dark' || (tone === 'auto' && themeIsDark);

  return (
    <Svg width={size} height={size} viewBox="0 0 120 120" fill="none">
      <Defs>
        <LinearGradient id="mobSquircle" x1="0" y1="0" x2="120" y2="120" gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor="#252B2C" />
          <Stop offset="55%" stopColor="#171C1D" />
          <Stop offset="100%" stopColor="#0E1213" />
        </LinearGradient>
        <LinearGradient id="mobInkWing" x1="18" y1="22" x2="96" y2="104" gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor="#363D3E" />
          <Stop offset="50%" stopColor="#222829" />
          <Stop offset="100%" stopColor="#111516" />
        </LinearGradient>
        <LinearGradient id="mobCreamWing" x1="28" y1="18" x2="84" y2="54" gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor="#FDF9F0" />
          <Stop offset="55%" stopColor="#E7CEAA" />
          <Stop offset="100%" stopColor="#A68253" />
        </LinearGradient>
        <LinearGradient id="mobBrass" x1="14" y1="88" x2="104" y2="26" gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor="#85633A" />
          <Stop offset="30%" stopColor="#D8B88C" />
          <Stop offset="55%" stopColor="#FFF2DA" />
          <Stop offset="80%" stopColor="#C7A77B" />
          <Stop offset="100%" stopColor="#7D5E36" />
        </LinearGradient>
      </Defs>

      {appIcon && (
        <Rect
          x="2"
          y="2"
          width="116"
          height="116"
          rx="28"
          fill="url(#mobSquircle)"
          stroke="#A1845C"
          strokeOpacity="0.45"
          strokeWidth="2"
        />
      )}

      <G transform={appIcon ? 'translate(4 4) scale(0.93)' : undefined}>
        <Ellipse
          cx="59"
          cy="62"
          rx="45"
          ry="19"
          transform="rotate(-26 59 62)"
          stroke="url(#mobBrass)"
          strokeWidth="3"
          opacity="0.88"
        />

        <Ellipse cx="60" cy="64" rx="23" ry="19" fill="#171C1D" />

        <Path
          d="M 27 54 C 31 32, 54 19, 85 18 C 78 27, 74 31, 61 36 C 48 41, 41 48, 37 58 Z"
          fill={isDark ? 'url(#mobCreamWing)' : 'url(#mobInkWing)'}
        />

        <Path
          d="M 28 73 C 33 88, 45 96, 56 105 C 53 97, 57 93, 66 94 C 81 94, 93 83, 98 69 C 87 77, 76 80, 62 79 C 47 78, 38 73, 35 67 Z"
          fill={isDark ? '#1E2526' : 'url(#mobInkWing)'}
          stroke={isDark ? '#A1845C' : undefined}
          strokeWidth={isDark ? '0.9' : undefined}
        />

        <Path
          d="M 17 70 C 27 51, 52 40, 89 31 C 78 39, 68 45, 51 52 C 37 58, 28 65, 22 75 Z"
          fill="url(#mobBrass)"
        />

        {/* Shopping Bag */}
        <Path
          d="M 48.5 58 C 48.5 52.2, 56.5 52.2, 56.5 58"
          stroke="#F8F7F4"
          strokeWidth="2.3"
          strokeLinecap="round"
        />
        <Path
          d="M 44.5 58 H 60.5 L 62.2 76.8 C 62.3 78.1, 61.3 79.2, 60 79.2 H 45 C 43.7 79.2, 42.7 78.1, 42.8 76.8 Z"
          fill="#F8F7F4"
        />

        {/* Home Silhouette & Window */}
        <Path
          d="M 60.5 60.5 L 72.5 50.5 L 84.5 60.5 L 82.6 62.5 L 72.5 54.1 L 62.4 62.5 Z"
          fill="#F8F7F4"
        />
        <Rect x="78.5" y="52.4" width="2.8" height="5" rx="0.5" fill="#F8F7F4" />
        <Path
          d="M 64.5 61.2 L 72.5 54.5 L 80.5 61.2 V 75.5 C 80.5 76.4, 79.8 77.1, 78.9 77.1 H 66.1 C 65.2 77.1, 64.5 76.4, 64.5 75.5 Z"
          fill="#EAE4D9"
        />
        <Rect x="69.1" y="64" width="2.6" height="2.6" rx="0.4" fill="#171C1D" />
        <Rect x="73.1" y="64" width="2.6" height="2.6" rx="0.4" fill="#171C1D" />
        <Rect x="69.1" y="67.8" width="2.6" height="2.6" rx="0.4" fill="#171C1D" />
        <Rect x="73.1" y="67.8" width="2.6" height="2.6" rx="0.4" fill="#171C1D" />

        <G transform="rotate(-26 59 62)">
          <Path
            d="M 104 62 A 45 19 0 0 1 14 62"
            stroke="url(#mobBrass)"
            strokeWidth="3"
            strokeLinecap="butt"
          />
          <Path
            d="M 41 79.4 A 45 19 0 0 1 19.2 70.1"
            stroke="#FFFBF2"
            strokeWidth="1.4"
            strokeLinecap="round"
            opacity="0.95"
          />
        </G>

        <Path
          d="M 92 10 L 94 15.8 L 99.8 17.8 L 94 19.8 L 92 25.6 L 90 19.8 L 84.2 17.8 L 90 15.8 Z"
          fill="url(#mobBrass)"
        />
        {isDark && (
          <Path
            d="M 93 80 L 94.4 84 L 98.4 85.4 L 94.4 86.8 L 93 90.8 L 91.6 86.8 L 87.6 85.4 L 91.6 84 Z"
            fill="url(#mobBrass)"
            opacity="0.95"
          />
        )}
      </G>
    </Svg>
  );
};

export const EcivreSLogo: React.FC<EcivreSLogoProps> = ({
  variant = 'compact',
  tone = 'auto',
  size = 44,
  subtitle = 'DISCOVER · CONNECT · TRADE',
  showTagline = true,
  style,
}) => {
  const { surfaces, brand, isDark: themeIsDark } = useAppTheme();
  const isDark = tone === 'dark' || (tone === 'light' ? false : themeIsDark);
  const titleColor = isDark ? '#F1F0EA' : surfaces.textPrimary;

  if (variant === 'emblem' || variant === 'app-icon') {
    return (
      <View style={style}>
        <EcivreSEmblemSvg size={size} tone={tone} appIcon={variant === 'app-icon'} />
      </View>
    );
  }

  if (variant === 'full') {
    return (
      <View style={[styles.fullContainer, style]}>
        <EcivreSEmblemSvg size={size} appIcon />
        <View style={styles.wordmarkWrap}>
          <Svg width={156} height={38} viewBox="0 0 185 52" fill="none">
            <Defs>
              <LinearGradient id="mobArc" x1="65" y1="8" x2="155" y2="20" gradientUnits="userSpaceOnUse">
                <Stop offset="0%" stopColor="#8C6B40" />
                <Stop offset="50%" stopColor="#F2D7B0" />
                <Stop offset="100%" stopColor="#A1845C" />
              </LinearGradient>
            </Defs>
            <Path
              d="M 70 15 C 90 1, 134 1, 148 18"
              stroke="url(#mobArc)"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <Path
              d="M 67 6 L 68.5 10.6 L 73.1 12.1 L 68.5 13.6 L 67 18.2 L 65.5 13.6 L 60.9 12.1 L 65.5 10.6 Z"
              fill={isDark ? '#E7CCA4' : '#A1845C'}
            />
          </Svg>
          <Text style={[styles.fullTitle, { color: titleColor }]}>EcivreS</Text>
          {showTagline && (
            <Text style={[styles.fullTagline, { color: brand.antiqueBrass }]}>{subtitle}</Text>
          )}
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.compactRow, style]}>
      <EcivreSEmblemSvg size={size} appIcon />
      <View style={styles.compactTextCol}>
        <Text style={[styles.compactTitle, { color: titleColor }]}>EcivreS</Text>
        {showTagline && (
          <Text style={[styles.compactSub, { color: brand.antiqueBrass }]}>{subtitle}</Text>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  fullContainer: {
    alignItems: 'center',
  },
  wordmarkWrap: {
    alignItems: 'center',
    marginTop: 8,
  },
  fullTitle: {
    fontSize: 32,
    fontWeight: '800',
    fontFamily: 'serif',
    letterSpacing: -0.6,
    marginTop: -22,
  },
  fullTagline: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 2.2,
    marginTop: 4,
  },
  compactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  compactTextCol: {
    flexDirection: 'column',
  },
  compactTitle: {
    fontSize: 19,
    fontWeight: '800',
    fontFamily: 'serif',
    letterSpacing: -0.4,
  },
  compactSub: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.4,
    marginTop: 1,
  },
});
