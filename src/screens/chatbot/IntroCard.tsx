import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import type { SvgProps } from 'react-native-svg';
import GlobeIcon from '../../assets/icons/globe-fill.svg';
import RobotIcon from '../../assets/icons/robot.svg';
import ShieldIcon from '../../assets/icons/shield-check.svg';
import { colors, radius, shadow, typography } from '../../theme/tokens';

// Figma 「05 챗봇」 맨 위 소개 카드. 시안의 「GPS 실시간 반경 검색」 칸은 두지 않는다
export default function IntroCard() {
  const { t } = useTranslation();
  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <View style={styles.avatar}>
          <RobotIcon />
        </View>
        <View style={styles.headText}>
          <Text style={styles.title}>{t('chatbot.introTitle')}</Text>
          <Text style={[typography.bodyBase, { color: colors.text.muted }]}>
            {t('chatbot.introBody')}
          </Text>
        </View>
      </View>
      <View style={styles.features}>
        <Feature icon={ShieldIcon} label={t('chatbot.featureData')} />
        <Feature icon={GlobeIcon} label={t('chatbot.featureLanguage')} />
      </View>
      <Svg style={styles.glow} pointerEvents="none">
        <Defs>
          <RadialGradient id="glow">
            <Stop offset="0.6" stopColor={GLOW} stopOpacity={0.1} />
            <Stop offset="1" stopColor={GLOW} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx="84" cy="84" r="84" fill="url(#glow)" />
      </Svg>
    </View>
  );
}

function Feature({
  icon: Icon,
  label,
}: {
  icon: React.FC<SvgProps>;
  label: string;
}) {
  return (
    <View style={styles.feature}>
      <Icon />
      <Text style={[typography.bodySubtle, { color: colors.text.muted }]}>
        {label}
      </Text>
    </View>
  );
}

const GLOW = '#2F70F2'; // Figma 값(불투명도 10%), 토큰에 없음

const styles = StyleSheet.create({
  card: {
    gap: 16,
    padding: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.surface.subtle,
    borderRadius: radius.cardLarge,
    backgroundColor: colors.surface.default,
    ...shadow.card,
  },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: 14 },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.brand.primary,
    boxShadow:
      '0px 4px 6px -1px rgba(0, 0, 0, 0.1), 0px 2px 4px -2px rgba(0, 0, 0, 0.1)',
  },
  headText: { flex: 1, gap: 6 },
  title: { ...typography.titleBase, color: colors.text.title },
  // 시안은 칸 3개를 양끝 정렬한다. 칸이 2개라 같은 간격으로 둔다
  features: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    paddingTop: 12,
    paddingBottom: 8,
    paddingHorizontal: 12,
    borderRadius: radius.cardSmall,
    backgroundColor: 'rgba(242, 243, 248, 0.6)', // surface.subtle 60%
  },
  feature: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  // 시안의 오른쪽 위 흐린 원(128, blur 20). 흐림 효과 대신 가장자리가 옅어지는 원으로 그린다
  glow: { position: 'absolute', top: -53, right: -53, width: 168, height: 168 },
});
