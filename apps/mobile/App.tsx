import { useEffect, useState } from 'react';
import { ActivityIndicator, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './lib/supabase';

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  return (
    <SafeAreaView style={styles.page}>
      <View style={styles.content}>
        <Text style={styles.brand}>MARIK <Text style={styles.red}>CONNECT</Text></Text>
        <Text style={styles.title}>Where creative talent meets opportunity.</Text>
        {loading ? <ActivityIndicator color="#e34a55" /> : (
          <Text style={styles.copy}>
            {session ? `Signed in as ${session.user.email}` : 'Mobile app foundation ready. Authentication screens are the next implementation task.'}
          </Text>
        )}
        <Text style={styles.footer}>Creating Stories That Inspire</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#0c0c0e' },
  content: { flex: 1, justifyContent: 'center', padding: 28 },
  brand: { color: '#fff', fontSize: 14, fontWeight: '900', letterSpacing: 3, marginBottom: 28 },
  red: { color: '#e34a55' },
  title: { color: '#fff', fontSize: 38, lineHeight: 44, fontWeight: '800', marginBottom: 18 },
  copy: { color: '#aaaab2', fontSize: 16, lineHeight: 25 },
  footer: { color: '#686870', fontSize: 12, marginTop: 60 },
});
