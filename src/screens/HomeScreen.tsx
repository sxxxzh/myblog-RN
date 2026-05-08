import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, FlatList, StyleSheet, ActivityIndicator, RefreshControl } from 'react-native';
import { api } from '../services/api';
import { Post, Tag } from '../types';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../context';
import { Card, Screen } from '../components/Themed';
import { PostCard } from '../components/PostCard';
import { excerptFromMarkdown } from '../services/markdown';
import { Skeleton } from '../components/Skeleton';
import { TagChip } from '../components/TagChip';
import { ScreenTransition } from '../components/ScreenTransition'

const HomeScreen = () => {
  const { theme } = useTheme();
  const [posts, setPosts] = useState<Post[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [activeTagId, setActiveTagId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [fetchingMore, setFetchingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<{ page: number; totalPages: number; hasNext?: boolean } | null>(null);
  const navigation = useNavigation<any>();

  const loadPosts = async (nextPage: number, mode: 'init' | 'refresh' | 'more', tagId: string | null) => {
    try {
      const res = tagId ? await api.tags.posts(tagId, nextPage, 10) : await api.posts.list(nextPage, 10);
      if (mode === 'more') {
        setPosts((prev) => prev.concat(res.data));
      } else {
        setPosts(res.data);
      }
      setPage(res.pagination?.page || nextPage);
      setPagination({
        page: res.pagination?.page || nextPage,
        totalPages: res.pagination?.totalPages || 1,
        hasNext: res.pagination?.hasNext,
      });
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
      setFetchingMore(false);
    }
  };

  useEffect(() => {
    let active = true;
    api.tags
      .list()
      .then((t) => {
        if (!active) return;
        setTags(Array.isArray(t) ? t : []);
      })
      .catch(() => {})
    loadPosts(1, 'init', null);
    return () => {
      active = false;
    };
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    loadPosts(1, 'refresh', activeTagId);
  };

  const onEndReached = () => {
    if (loading || refreshing || fetchingMore) return;
    const hasNext = typeof pagination?.hasNext === 'boolean' ? pagination.hasNext : (pagination ? pagination.page < pagination.totalPages : false);
    if (!hasNext) return;
    setFetchingMore(true);
    loadPosts(page + 1, 'more', activeTagId);
  };

  const onSelectTag = (id: string | null) => {
    setActiveTagId(id);
    setPosts([]);
    setPagination(null);
    setPage(1);
    setRefreshing(false);
    setFetchingMore(false);
    setLoading(true);
    loadPosts(1, 'init', id);
  };

  const styles = useMemo(
    () =>
      StyleSheet.create({
        tagsBar: {
          marginTop: 0,
          paddingVertical: 10,
          backgroundColor: theme.tokens.colors.card,
          borderTopWidth: theme.id === 'pixel' ? 3 : 1,
          borderTopColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.border,
          borderBottomWidth: theme.id === 'pixel' ? 3 : 1,
          borderBottomColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.border,
        },
        list: { flexGrow: 1, padding: theme.tokens.spacing.screen, paddingBottom: 24 },
        footerLoading: { paddingVertical: 16 },
      }),
    [theme],
  );

  const renderItem = ({ item, index }: { item: Post; index: number }) => (
    <PostCard
      title={item.title}
      createdAtLabel={new Date(item.created_at).toLocaleDateString()}
      authorName={item.author_name}
      tags={item.tags}
      excerpt={excerptFromMarkdown(item.content, 150)}
      onPress={() => navigation.navigate('PostDetail', { id: item.id })}
      delayMs={index * 80}
    />
  );

  const tagData = [{ id: '', name: '全部' } as any].concat(tags)

  return (
    <Screen>
      <ScreenTransition>
        <View style={styles.tagsBar}>
          <FlatList
            data={tagData}
            keyExtractor={(t) => String(t.id)}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 10, paddingHorizontal: theme.tokens.spacing.screen }}
            renderItem={({ item }) => {
              const id = item.id ? String(item.id) : null
              const active = id === activeTagId
              const activeAll = !id && !activeTagId
              return (
                <TagChip
                  tag={item}
                  active={active || activeAll}
                  showCount={!!item.id}
                  shape="button"
                  onPress={() => onSelectTag(active ? null : id)}
                />
              )
            }}
          />
        </View>
        <FlatList
          data={posts}
          renderItem={renderItem}
          keyExtractor={item => item.id}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          contentContainerStyle={styles.list}
          onEndReachedThreshold={0.4}
          onEndReached={onEndReached}
          ListEmptyComponent={() => {
            if (loading) {
              return (
                <View style={{ gap: theme.tokens.spacing.gap }}>
                  {Array.from({ length: 3 }).map((_, i) => (
                    <Card key={i}>
                      <Skeleton width={90} height={12} style={{ marginBottom: 10 }} />
                      <Skeleton width={'78%'} height={22} style={{ marginBottom: 10 }} />
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 10 }}>
                        <Skeleton width={60} height={22} radius={999} />
                        <Skeleton width={52} height={22} radius={999} />
                      </View>
                      <Skeleton width={'100%'} height={12} style={{ marginBottom: 8 }} />
                      <Skeleton width={'92%'} height={12} style={{ marginBottom: 8 }} />
                      <Skeleton width={'70%'} height={12} />
                    </Card>
                  ))}
                </View>
              )
            }
            return (
              <Card>
                <Text style={{ color: theme.tokens.colors.textMuted, textAlign: 'center' }}>暂无文章</Text>
              </Card>
            )
          }}
          ListFooterComponent={
            fetchingMore ? (
              <View style={styles.footerLoading}>
                <ActivityIndicator />
              </View>
            ) : null
          }
        />
      </ScreenTransition>
    </Screen>
  );
}

export default HomeScreen;
