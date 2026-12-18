import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRoute } from '@react-navigation/native';
import { io, Socket } from 'socket.io-client';
import { ScreenContainer } from '../../components/ui';
import { useAppTheme } from '../../stores/themeStore';
import { useAuthStore } from '../../stores/authStore';
import client from '../../services/api/client';

export const BookingChatScreen = () => {
  const route = useRoute<any>();
  const {
    bookingId,
    recipientId,
    recipientLabel = 'Booking Partner',
    role = 'customer',
  } = route.params || {};
  const { colors } = useAppTheme(role);
  const currentUserId = useAuthStore((s) => s.user?.id);
  const accessToken = useAuthStore((s: any) => s.accessToken || s.token);

  const [messages, setMessages] = useState<any[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const fetchThread = useCallback(async () => {
    if (!bookingId) return;
    try {
      const res = await client.get('/chat/messages', {
        params: {
          bookingId,
          ...(recipientId ? { otherUserId: recipientId } : {}),
          limit: 50,
        },
      });
      setMessages(Array.isArray(res.data) ? res.data : []);
    } catch {
      // ignore offline chat fetch errors
    } finally {
      setLoading(false);
    }
  }, [bookingId, recipientId]);

  useEffect(() => {
    fetchThread();
    const apiBase = String(client.defaults.baseURL || 'http://10.0.2.2:5000/api/v1').replace(
      /\/api\/v\d+\/?$/,
      '',
    );
    let socket: Socket | null = null;
    try {
      socket = io(`${apiBase}/realtime`, {
        transports: ['websocket', 'polling'],
        auth: accessToken ? { token: accessToken } : undefined,
      });
      socket.on('connect', () => {
        if (bookingId) socket?.emit('joinBookingRoom', { bookingId });
        if (currentUserId) socket?.emit('joinUserRoom', { userId: currentUserId });
      });
      socket.on('chat.message', (msg: any) => {
        if (!msg) return;
        if (msg.bookingId && msg.bookingId !== bookingId) return;
        setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
      });
    } catch {
      // fallback safely to pull/poll
    }

    return () => {
      socket?.disconnect();
    };
  }, [fetchThread, bookingId, currentUserId, accessToken]);

  const handleSend = async () => {
    const trimmed = draft.trim();
    if (!trimmed || !bookingId) return;
    setSending(true);
    try {
      const res = await client.post('/chat/messages', {
        bookingId,
        ...(recipientId ? { recipientId } : {}),
        content: trimmed,
      });
      setMessages((prev) =>
        prev.some((m) => m.id === res.data?.id) ? prev : [...prev, res.data],
      );
      setDraft('');
    } finally {
      setSending(false);
    }
  };

  return (
    <ScreenContainer style={styles.container}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={[styles.headerCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>{recipientLabel}</Text>
          <Text style={[styles.headerSub, { color: colors.textMuted }]}>
            Booking Thread · #{String(bookingId || '').slice(0, 8)}
          </Text>
        </View>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : (
          <FlatList
            data={messages}
            keyExtractor={(item, idx) => item.id || String(idx)}
            contentContainerStyle={styles.list}
            ListEmptyComponent={
              <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                No messages yet. Share arrival updates or gate notes below.
              </Text>
            }
            renderItem={({ item }) => {
              const mine = Boolean(currentUserId && item.senderId === currentUserId);
              return (
                <View
                  style={[
                    styles.bubble,
                    mine
                      ? [styles.mineBubble, { backgroundColor: colors.primary }]
                      : [styles.otherBubble, { backgroundColor: colors.surface, borderColor: colors.border }],
                  ]}
                >
                  <Text style={{ color: mine ? colors.onPrimary : colors.text, fontSize: 13 }}>
                    {item.content}
                  </Text>
                  <Text
                    style={{
                      color: mine ? 'rgba(255,255,255,0.75)' : colors.textMuted,
                      fontSize: 10,
                      marginTop: 4,
                      textAlign: mine ? 'right' : 'left',
                    }}
                  >
                    {new Date(item.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </Text>
                </View>
              );
            }}
          />
        )}

        <View style={[styles.composer, { borderTopColor: colors.border, backgroundColor: colors.surface }]}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Write a message..."
            placeholderTextColor={colors.textMuted}
            style={[
              styles.input,
              { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border },
            ]}
          />
          <TouchableOpacity
            onPress={handleSend}
            disabled={sending || !draft.trim()}
            style={[
              styles.sendBtn,
              { backgroundColor: draft.trim() ? colors.primary : colors.borderStrong },
            ]}
          >
            <Text style={{ color: colors.onPrimary, fontWeight: '800', fontSize: 13 }}>Send</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  headerCard: { padding: 14, borderBottomWidth: 1 },
  headerTitle: { fontSize: 16, fontWeight: '800' },
  headerSub: { fontSize: 11, marginTop: 2 },
  list: { padding: 16, gap: 10 },
  emptyText: { textAlign: 'center', marginTop: 30, fontSize: 13 },
  bubble: { maxWidth: '82%', padding: 12, borderRadius: 16 },
  mineBubble: { alignSelf: 'flex-end', borderBottomRightRadius: 4 },
  otherBubble: { alignSelf: 'flex-start', borderWidth: 1, borderBottomLeftRadius: 4 },
  composer: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderTopWidth: 1 },
  input: { flex: 1, borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 9, fontSize: 14 },
  sendBtn: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 999 },
});
