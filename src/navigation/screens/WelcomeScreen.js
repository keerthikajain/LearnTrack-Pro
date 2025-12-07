import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Button, Card, Text, Title } from 'react-native-paper';

// Hero image is optional - gracefully handle if missing
const heroImg = (() => {
  try {
    return require('../../../assets/images/auth-hero.png');
  } catch (error) {
    // Image not found - this is fine, we'll just not show it
    return null;
  }
})();

export default function WelcomeScreen({ navigation }) {
  // Force light mode colors for Welcome screen
  const COLORS = {
    primary: '#41C6C0',
    primaryDark: '#0E9FA1',
    background: '#FFFFFF',
    surface: '#FFFFFF',
    strong: '#000000',
    muted: '#666666',
    bg: '#F5F5F5',
  };
  
  const styles = StyleSheet.create({
    container: { flex: 1 },
    scroll: {
      flexGrow: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
    },
    hero: {
      width: 220,
      height: 160,
      resizeMode: 'contain',
      marginBottom: 16,
    },
    card: {
      width: '100%',
      maxWidth: 420,
      borderRadius: 20,
      paddingVertical: 8,
      backgroundColor: COLORS.surface,
    },
    title: { fontSize: 26, fontWeight: '700', color: COLORS.strong, marginBottom: 8, textAlign: 'center' },
    subtitle: {
      color: COLORS.muted,
      marginBottom: 24,
      textAlign: 'center',
      fontSize: 15,
      lineHeight: 22,
    },
    button: {
      borderRadius: 999,
      marginTop: 8,
      backgroundColor: COLORS.primary,
    },
    buttonContent: {
      height: 50,
    },
    footerText: {
      marginTop: 16,
      flexDirection: 'row',
      justifyContent: 'center',
      gap: 6,
    },
    link: {
      color: COLORS.primaryDark,
      fontWeight: '700',
    },
  });
  
  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: COLORS.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {heroImg ? (
          <Image source={heroImg} style={styles.hero} accessibilityLabel="Welcome illustration" />
        ) : null}

        <Card style={styles.card} accessibilityLabel="Welcome card">
          <Card.Content>
            <Title style={styles.title}>LearnTrack Pro</Title>
            <Text style={styles.subtitle}>
              Plan your courses, track assignments, and log study time all in one place.
            </Text>

            <Button
              mode="contained"
              onPress={() => navigation.navigate('Signup')}
              style={styles.button}
              contentStyle={styles.buttonContent}
              accessibilityLabel="Get started button"
            >
              Get Started
            </Button>

            <View style={styles.footerText}>
              <Text accessibilityLabel="Login question">Already have an account? </Text>
              <Text
                style={styles.link}
                onPress={() => navigation.navigate('Login')}
                accessibilityLabel="Navigate to login"
              >
                Log In
              </Text>
            </View>
          </Card.Content>
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}


