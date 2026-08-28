import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Dimensions, ScrollView } from 'react-native';
import { AppImage } from '@/components/AppImage';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Screens, StorageKeys, Images } from '@/constants';
import { useThemeColors, useThemedStyles } from '@/hooks/useThemedStyles';
import type { ThemeColors } from '@/theme';
import { storage } from '@/utils/storage';
import { useAuthStore } from '@/store/authStore';
import { Button } from '@/components/Button';

const { width } = Dimensions.get('window');

const slides = [
  {
    title: 'Treinos Personalizados',
    description: 'Receba programas e treinos exclusivos selecionados pelo seu treinador.',
    image: Images.placeholder,
  },
  {
    title: 'Acompanhe Seu Progresso',
    description: 'Veja sua evolução, sequência de treinos e conquistas em tempo real.',
    image: Images.placeholder,
  },
  {
    title: 'Treine Onde Quiser',
    description: 'Acesse seus treinos em casa, na academia ou onde preferir.',
    image: Images.placeholder,
  },
];

export const OnboardingScreen = () => {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const styles = useThemedStyles(createStyles);
  const navigation = useNavigation<any>();
  const scrollRef = React.useRef<ScrollView>(null);
  const [currentIndex, setCurrentIndex] = React.useState(0);
  const refreshUser = useAuthStore(state => state.refreshUser);

  useEffect(() => {
    checkOnboarding();
  }, []);

  const checkOnboarding = async () => {
    const hasSeen = await storage.getItem(StorageKeys.HAS_SEEN_ONBOARDING);
    if (hasSeen) {
      await refreshUser();
      navigation.navigate(Screens.LOGIN);
    }
  };

  const goNext = () => {
    const next = Math.min(currentIndex + 1, slides.length - 1);
    scrollRef.current?.scrollTo({ x: next * width, animated: true });
    setCurrentIndex(next);
  };

  const handleGetStarted = async () => {
    await storage.setItem(StorageKeys.HAS_SEEN_ONBOARDING, 'true');
    await refreshUser();
    navigation.navigate(Screens.LOGIN);
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => {
          const newIndex = Math.round(e.nativeEvent.contentOffset.x / width);
          setCurrentIndex(newIndex);
        }}
      >
        {slides.map((slide, index) => (
          <View key={index} style={[styles.slide, { width }]}>
            <AppImage source={slide.image} style={styles.slideImage} resizeMode="cover" />
            <LinearGradient colors={['transparent', 'rgba(0,0,0,0.8)']} style={styles.slideGradient}>
              <View style={styles.slideContent}>
                <Text style={styles.slideTitle}>{slide.title}</Text>
                <Text style={styles.slideDescription}>{slide.description}</Text>
              </View>
            </LinearGradient>
          </View>
        ))}
      </ScrollView>

      <View style={[styles.pagination, { paddingBottom: insets.bottom + 20 }]}>
        <View style={styles.dotsContainer}>
          {slides.map((_, index) => (
            <View
              key={index}
              style={[
                styles.dot,
                index === currentIndex ? styles.activeDot : styles.inactiveDot,
              ]}
            />
          ))}
        </View>

        <Button
          title={currentIndex === slides.length - 1 ? 'Começar' : 'Próximo'}
          onPress={currentIndex === slides.length - 1 ? handleGetStarted : goNext}
          style={styles.button}
        />
      </View>
    </View>
  );
};

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.gray[50],
  },
  slide: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  slideImage: {
    width: width,
    height: '100%',
  },
  slideGradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '50%',
    justifyContent: 'flex-end',
    paddingHorizontal: 32,
    paddingBottom: 80,
  },
  slideContent: {
    alignItems: 'center',
  },
  slideTitle: {
    fontSize: 32,
    fontWeight: '700',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 16,
  },
  slideDescription: {
    fontSize: 18,
    color: 'rgba(255,255,255,0.8)',
    textAlign: 'center',
    lineHeight: 26,
  },
  pagination: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 32,
    gap: 24,
  },
  dotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  activeDot: {
    backgroundColor: colors.primary[600],
    width: 24,
  },
  inactiveDot: {
    backgroundColor: colors.gray[300],
  },
  button: {
    marginTop: 16,
  },
});