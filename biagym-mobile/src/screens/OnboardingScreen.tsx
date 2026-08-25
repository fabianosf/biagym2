import React, { useEffect, useRef } from 'react';
import { View, Text, Image, StyleSheet, Dimensions, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Screens, StorageKeys } from '@/constants';
import { storage } from '@/utils/storage';
import { Button } from '@/components/Button';

const { width } = Dimensions.get('window');

const slides = [
  {
    title: 'Treinos Personalizados',
    description: 'Receba programas e treinos exclusivos selecionados pelo seu treinador.',
    image: 'https://via.placeholder.com/400x500?text=Workout',
  },
  {
    title: 'Acompanhe Seu Progresso',
    description: 'Veja sua evolução, sequência de treinos e conquistas em tempo real.',
    image: 'https://via.placeholder.com/400x500?text=Progress',
  },
  {
    title: 'Treine Onde Quiser',
    description: 'Acesse seus treinos em casa, na academia ou onde preferir.',
    image: 'https://via.placeholder.com/400x500?text=Anywhere',
  },
];

export const OnboardingScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const [currentIndex, setCurrentIndex] = React.useState(0);
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    checkOnboarding();
  }, []);

  const checkOnboarding = async () => {
    const hasSeen = await storage.getItem(StorageKeys.HAS_SEEN_ONBOARDING);
    if (hasSeen) {
      navigation.replace(Screens.LOGIN);
    }
  };

  const handleNext = () => {
    const next = currentIndex + 1;
    scrollRef.current?.scrollTo({ x: next * width, animated: true });
    setCurrentIndex(next);
  };

  const handleGetStarted = async () => {
    await storage.setItem(StorageKeys.HAS_SEEN_ONBOARDING, 'true');
    navigation.replace(Screens.LOGIN);
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEnabled={false}
        onMomentumScrollEnd={(e) => {
          const newIndex = Math.round(e.nativeEvent.contentOffset.x / width);
          setCurrentIndex(newIndex);
        }}
      >
        {slides.map((slide, index) => (
          <View key={index} style={[styles.slide, { width }]}>
            <Image source={{ uri: slide.image }} style={styles.slideImage} resizeMode="cover" />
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
          onPress={currentIndex === slides.length - 1 ? handleGetStarted : handleNext}
          style={styles.button}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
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
    color: Colors.white,
    textAlign: 'center',
    marginBottom: 16,
  },
  slideDescription: {
    fontSize: 18,
    color: Colors.gray[200],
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
    backgroundColor: Colors.primary[600],
    width: 24,
  },
  inactiveDot: {
    backgroundColor: Colors.gray[300],
  },
  button: {
    marginTop: 16,
  },
});