import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Markdown from 'react-native-markdown-display';
import { api } from '../services/api';
import { FileData, Post } from '../types';
import { useRoute } from '@react-navigation/native';
import { useNavigation } from '@react-navigation/native';
import { useAuth, useTheme } from '../context';
import { Screen, Card } from '../components/Themed';
import { PrimaryButton, ThemedInput } from '../components/Controls';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Video from 'react-native-video';
import { API_BASE_URL, AUTH_TOKEN_KEY } from '../constants';
import { downloadFile } from '../services/nativeDownload';
import { formatBytes, formatDateTime } from '../services/format';
import { PostCommentItem, PostComment } from '../components/PostCommentItem';
import { Paperclip } from 'lucide-react-native';
import { MarkdownImage } from '../components/MarkdownImage';
import { Skeleton } from '../components/Skeleton';
import { TagChip } from '../components/TagChip';
import { ScreenTransition } from '../components/ScreenTransition'
import { SkeletonBlock } from '../components/SkeletonBlock'

const PostDetailScreen = () => {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { theme } = useTheme();
  const { user } = useAuth();
  const { id } = route.params;
  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [comments, setComments] = useState<any[]>([]);
  const [files, setFiles] = useState<FileData[]>([]);
  const [commentDraft, setCommentDraft] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [videoLoading, setVideoLoading] = useState(false);
  const [videoReady, setVideoReady] = useState(false);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        content: {
          padding: theme.tokens.spacing.screen,
          paddingBottom: 24,
          paddingTop: theme.tokens.spacing.screen,
        },
        center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
        postCard: { padding: 0 },
        titleInset: {
          paddingHorizontal: theme.tokens.spacing.card,
          paddingBottom: theme.tokens.spacing.card,
          paddingTop: 10,
        },
        titleBlock: {
          paddingTop: 6,
          paddingBottom: 16,
          borderBottomWidth: theme.id === 'pixel' ? 3 : 1,
          borderBottomColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.border,
        },
        tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 12 },
        title: {
          fontSize: 34,
          fontWeight: '900',
          marginBottom: 12,
          color: theme.tokens.colors.text,
          letterSpacing: theme.id === 'pixel' ? 1 : 0,
          fontFamily: theme.id === 'pixel' ? 'monospace' : undefined,
        },
        meta: { fontSize: 13, color: theme.tokens.colors.textMuted, fontFamily: theme.id === 'pixel' ? 'monospace' : undefined },
        sectionTitle: {
          marginTop: 14,
          marginBottom: 10,
          fontSize: 16,
          fontWeight: '900',
          letterSpacing: theme.id === 'pixel' ? 1 : 0,
          color: theme.tokens.colors.text,
          fontFamily: theme.id === 'pixel' ? 'monospace' : undefined,
        },
        fileRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
        fileName: { flex: 1, color: theme.tokens.colors.text, fontWeight: '800' },
        fileMeta: { marginTop: 2, color: theme.tokens.colors.textMuted, fontSize: 12 },
        link: { color: theme.tokens.colors.accent, fontWeight: '900' },
        commentBox: { gap: 10 },
        attachmentsBlock: {
          marginTop: 18,
          paddingTop: 18,
          borderTopWidth: theme.id === 'pixel' ? 3 : 1,
          borderTopColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.border,
        },
        attachmentsTitle: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
        attachmentsTitleText: {
          color: theme.tokens.colors.text,
          fontWeight: '900',
          fontSize: 18,
          letterSpacing: theme.id === 'pixel' ? 1 : 0,
          fontFamily: theme.id === 'pixel' ? 'monospace' : undefined,
        },
        videoCard: {
          borderRadius: theme.tokens.radii.lg,
          overflow: 'hidden',
          borderWidth: theme.id === 'pixel' ? 2 : 1,
          borderColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.border,
          backgroundColor: theme.tokens.colors.background,
        },
        videoHeader: {
          paddingHorizontal: 12,
          paddingVertical: 10,
          backgroundColor: theme.tokens.colors.surface,
          borderBottomWidth: theme.id === 'pixel' ? 2 : 1,
          borderBottomColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.border,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
        },
        videoHeaderTitle: { color: theme.tokens.colors.text, fontWeight: '900' },
        videoHeaderMeta: { color: theme.tokens.colors.textMuted, fontSize: 12 },
        videoWrap: { width: '100%', aspectRatio: 16 / 9, backgroundColor: '#000' },
        videoSkeleton: { position: 'absolute', inset: 0 },
      }),
    [theme],
  );

  const markdownStyles = useMemo(
    () =>
      ({
      body: { fontSize: 16, lineHeight: 24, color: theme.tokens.colors.text },
      heading1: { fontSize: 22, fontWeight: '800', marginTop: 14, marginBottom: 8, color: theme.tokens.colors.text },
      heading2: { fontSize: 20, fontWeight: '800', marginTop: 12, marginBottom: 8, color: theme.tokens.colors.text },
      heading3: { fontSize: 18, fontWeight: '700', marginTop: 10, marginBottom: 6, color: theme.tokens.colors.text },
      paragraph: { marginTop: 0, marginBottom: 10, color: theme.tokens.colors.text },
      list_item: { marginBottom: 6 },
      bullet_list: { marginBottom: 10 },
      ordered_list: { marginBottom: 10 },
      blockquote: {
        borderLeftWidth: 3,
        borderLeftColor: theme.tokens.colors.border,
        paddingLeft: 10,
        color: theme.tokens.colors.textMuted,
      },
      code_inline: {
        backgroundColor: theme.tokens.colors.background,
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 6,
        color: theme.tokens.colors.text,
      },
      code_block: {
        backgroundColor: theme.type === 'dark' ? '#05070f' : '#0b1020',
        color: '#e5e7eb',
        padding: 12,
        borderRadius: theme.tokens.radii.lg,
      },
      fence: {
        backgroundColor: theme.type === 'dark' ? '#05070f' : '#0b1020',
        color: '#e5e7eb',
        padding: 12,
        borderRadius: theme.tokens.radii.lg,
      },
      link: { color: theme.tokens.colors.accent, fontWeight: '800' },
      hr: { backgroundColor: theme.tokens.colors.border, height: 1, marginVertical: 14 },
      table: { borderWidth: 1, borderColor: theme.tokens.colors.border, marginVertical: 10 },
      th: { padding: 8, backgroundColor: theme.tokens.colors.background, color: theme.tokens.colors.text, fontWeight: '900' },
      td: { padding: 8, borderTopWidth: 1, borderTopColor: theme.tokens.colors.border, color: theme.tokens.colors.text },
    } as any),
    [theme],
  );

  const markdownRules = useMemo(
    () => ({
      image: (node: any) => {
        const src = String(node?.attributes?.src || '')
        const alt = String(node?.attributes?.alt || '')
        if (!src) return null
        return <MarkdownImage key={node.key} uri={src} alt={alt} />
      },
      link: (node: any, children: any) => {
        const href = String(node?.attributes?.href || '')
        return (
          <Text
            key={node.key}
            style={{ color: theme.tokens.colors.accent, fontWeight: '800' }}
            onPress={() => {
              if (!href) return
              Linking.openURL(href).catch(() => {})
            }}
          >
            {children}
          </Text>
        )
      },
    }),
    [theme],
  )

  useEffect(() => {
    let active = true;
    Promise.all([api.posts.get(id), api.comments.list(id), api.posts.getFiles(id)])
      .then(([p, c, f]) => {
        if (!active) return;
        setPost(p);
        setComments(Array.isArray(c) ? c : []);
        setFiles(Array.isArray(f) ? f : []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
    return () => {
      active = false;
    };
  }, [id, navigation]);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(AUTH_TOKEN_KEY)
      .then((t) => {
        if (!active) return;
        setAuthToken(t);
      })
      .catch(() => {})
    return () => {
      active = false;
    };
  }, [user]);

  const refreshComments = async () => {
    const c: any = await api.comments.list(id);
    setComments(Array.isArray(c) ? c : []);
  };

  const submitComment = async () => {
    if (!user) {
      Alert.alert('需要登录', '登录后才能发表评论');
      navigation.navigate('Login');
      return;
    }
    const content = commentDraft.trim();
    if (!content) return;
    setSubmitting(true);
    try {
      await api.comments.create(id, content);
      setCommentDraft('');
      await refreshComments();
    } catch (e: any) {
      Alert.alert('评论失败', e?.message || '请求失败');
    } finally {
      setSubmitting(false);
    }
  };

  const normalizeToNested = (list: any[]): PostComment[] => {
    if (!Array.isArray(list)) return []
    if (list.some((c) => Array.isArray(c?.replies))) {
      return list as PostComment[]
    }

    const byId = new Map<string, PostComment>()
    for (const c of list) {
      byId.set(String(c.id), { ...c, replies: [] })
    }
    const roots: PostComment[] = []
    for (const node of byId.values()) {
      const pid = node.parent_id == null ? null : String(node.parent_id)
      if (pid && byId.has(pid) && pid !== String(node.id)) {
        ;(byId.get(pid)!.replies as PostComment[]).push(node)
      } else {
        roots.push(node)
      }
    }
    return roots
  }

  const isVideoFile = (f: FileData): boolean => {
    const name = (f.filename || '').toLowerCase();
    return Boolean(
      f.type?.startsWith('video') ||
        name.endsWith('.mp4') ||
        name.endsWith('.mov') ||
        name.endsWith('.mkv') ||
        name.endsWith('.webm'),
    );
  };

  const openFile = async (file: FileData) => {
    try {
      if (!user) {
        Alert.alert('需要登录', '登录后才能下载附件');
        navigation.navigate('Login');
        return;
      }
      await downloadFile(file)
    } catch (e: any) {
      Alert.alert('下载失败', e?.message || '请稍后重试')
    }
  };

  if (loading) {
    return (
      <Screen>
        <ScreenTransition>
          <ScrollView contentContainerStyle={styles.content}>
            <Card style={styles.postCard}>
            <View style={styles.titleInset}>
              <View style={styles.titleBlock}>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
                  <Skeleton width={70} height={22} radius={999} />
                  <Skeleton width={56} height={22} radius={999} />
                </View>
                <Skeleton width={'78%'} height={36} radius={10} style={{ marginBottom: 10 }} />
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Skeleton width={120} height={14} radius={8} />
                  <Skeleton width={10} height={10} radius={999} />
                  <Skeleton width={160} height={14} radius={8} />
                </View>
              </View>
            </View>
            <View style={{ paddingHorizontal: theme.tokens.spacing.card, paddingTop: 12 }}>
              <Skeleton width={'100%'} height={200} radius={theme.tokens.radii.lg} />
            </View>
            <View style={{ padding: theme.tokens.spacing.card, paddingTop: 14 }}>
              <View style={{ gap: 10 }}>
                <Skeleton width={'100%'} height={12} />
                <Skeleton width={'90%'} height={12} />
                <Skeleton width={'75%'} height={12} />
              </View>
            </View>
            </Card>

          <View style={{ height: 18 }} />
          <Text style={styles.sectionTitle}>评论</Text>
          <View style={{ gap: 12 }}>
            {Array.from({ length: 3 }).map((_, i) => (
              <Card key={i} style={{ gap: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
                  <Skeleton width={32} height={32} radius={999} />
                  <View style={{ flex: 1, gap: 8 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                      <Skeleton width={120} height={12} />
                      <Skeleton width={64} height={10} />
                    </View>
                    <Skeleton width={'96%'} height={12} />
                    <Skeleton width={'88%'} height={12} />
                    <Skeleton width={'72%'} height={12} />
                  </View>
                </View>
              </Card>
            ))}
          </View>
          </ScrollView>
        </ScreenTransition>
      </Screen>
    );
  }
  if (!post) {
    return (
      <Screen style={styles.center}>
        <Text style={{ color: theme.tokens.colors.textMuted }}>Post not found</Text>
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenTransition>
        <ScrollView contentContainerStyle={styles.content} contentInsetAdjustmentBehavior="automatic">
          <Card style={styles.postCard}>
          <View style={styles.titleInset}>
            <View style={styles.titleBlock}>
              <View style={styles.tagsRow}>
                {(post.tags || []).map((t: any) => (
                  <TagChip key={t.id} tag={t} />
                ))}
              </View>
              <Text style={styles.title}>{post.title}</Text>
              <Text style={styles.meta}>by {post.author_name} • {formatDateTime(post.created_at) || String(post.created_at || '')}</Text>
            </View>
          </View>

          {files.some(isVideoFile) ? (
            <View style={{ paddingHorizontal: theme.tokens.spacing.card, paddingTop: 12 }}>
              <View style={styles.videoCard}>
                <View style={styles.videoHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.videoHeaderTitle} numberOfLines={1}>
                      视频预览
                    </Text>
                    <Text style={styles.videoHeaderMeta} numberOfLines={1}>
                      {files.find(isVideoFile)!.filename}
                      {files.find(isVideoFile)!.size != null ? ` · ${formatBytes(files.find(isVideoFile)!.size as any)}` : ''}
                    </Text>
                  </View>
                </View>

                <View style={styles.videoWrap}>
                  <Video
                    source={{
                      uri: `${API_BASE_URL}/api/files/${files.find(isVideoFile)!.id}`,
                      headers: authToken ? { Authorization: `Bearer ${authToken}` } : undefined,
                    }}
                    style={{ width: '100%', height: '100%' }}
                    controls={videoReady}
                    resizeMode="contain"
                    onLoadStart={() => {
                      setVideoReady(false)
                      setVideoLoading(true)
                    }}
                    onLoad={() => {
                      setVideoLoading(false)
                      setVideoReady(true)
                    }}
                    onError={() => {
                      setVideoLoading(false)
                      setVideoReady(false)
                    }}
                  />
                  {videoLoading ? <SkeletonBlock style={styles.videoSkeleton} /> : null}
                </View>
              </View>
            </View>
          ) : null}

          <View style={{ padding: theme.tokens.spacing.card, paddingTop: 14 }}>
            <Markdown style={markdownStyles} rules={markdownRules as any}>
              {post.content}
            </Markdown>

            {files.length > 0 ? (
              <View style={styles.attachmentsBlock}>
                <View style={styles.attachmentsTitle}>
                  <Paperclip size={18} color={theme.tokens.colors.textMuted} />
                  <Text style={styles.attachmentsTitleText}>附件</Text>
                </View>

                <View style={{ gap: 12 }}>
                  {files.map((f) => (
                    <View key={f.id} style={styles.fileRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.fileName} numberOfLines={1}>
                          {f.filename}
                        </Text>
                        <Text style={styles.fileMeta}>
                          {f.type} {f.size != null ? `· ${formatBytes(f.size)}` : ''}
                        </Text>
                      </View>
                      <Pressable onPress={() => openFile(f)}>
                        <Text style={styles.link}>下载</Text>
                      </Pressable>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}
          </View>
          </Card>

          <Text style={styles.sectionTitle}>评论</Text>
          <Card style={styles.commentBox as any}>
          {user ? (
            <>
              <ThemedInput
                placeholder="写下你的评论…"
                value={commentDraft}
                onChangeText={setCommentDraft}
                editable={!submitting}
                multiline
                style={{ minHeight: 90, textAlignVertical: 'top' }}
              />
              <View style={{ height: 12 }} />
              <PrimaryButton title={submitting ? '发送中…' : '发表评论'} onPress={submitComment} disabled={submitting} />
            </>
          ) : (
            <Text style={{ color: theme.tokens.colors.textMuted }}>登录后才能发表评论</Text>
          )}

          <View style={{ height: 14 }} />
          {(comments as any[]).length === 0 ? (
            <Text style={{ color: theme.tokens.colors.textMuted }}>暂无评论</Text>
          ) : (
            <View style={{ gap: 12 }}>
              {normalizeToNested(comments as any[]).map((c) => (
                <PostCommentItem
                  key={String(c.id)}
                  comment={c}
                  currentUserId={user?.id}
                  isAdmin={user?.role === 'admin'}
                  onReply={async (parentId, content) => {
                    if (!user) {
                      Alert.alert('需要登录', '登录后才能回复');
                      navigation.navigate('Login');
                      return;
                    }
                    await api.comments.create(id, content, parentId)
                    await refreshComments()
                  }}
                />
              ))}
            </View>
          )}
          </Card>
        </ScrollView>
      </ScreenTransition>
    </Screen>
  );
};

export default PostDetailScreen;
