import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useVfxStore } from '../context/VfxStoreContext';
import { useTheme } from '../theme/ThemeContext';
import { FormModal } from './FormModal';
import { colors, radii, spacing } from '../theme/colors';
import type { ChecklistTask } from '../types/vfx';

interface ItemDetailModalProps {
  visible: boolean;
  listId: string | null;
  task: ChecklistTask | null;
  onClose: () => void;
}

export const ItemDetailModal: React.FC<ItemDetailModalProps> = ({
  visible,
  listId,
  task,
  onClose,
}) => {
  const {
    toggleTaskDone,
    updateTask,
    deleteTask,
    addSubTask,
    toggleSubTaskDone,
    deleteSubTask,
    addTaskComment,
    deleteTaskComment,
  } = useVfxStore();

  const { theme } = useTheme();
  const [newSubTitle, setNewSubTitle] = useState('');
  const [newComment, setNewComment] = useState('');

  if (!listId || !task) return null;

  const handleAddSub = () => {
    if (!newSubTitle.trim()) return;
    addSubTask(listId, task.id, newSubTitle);
    setNewSubTitle('');
  };

  const handleAddComment = () => {
    if (!newComment.trim()) return;
    addTaskComment(listId, task.id, newComment);
    setNewComment('');
  };

  return (
    <FormModal visible={visible} title="Item Details" onClose={onClose}>
      {/* Done & Important Toggles */}
      <View style={styles.statusRow}>
        <Pressable
          onPress={() => toggleTaskDone(listId, task.id)}
          style={[
            styles.statusPill,
            {
              backgroundColor: task.done ? theme.success : theme.surfaceElevated,
              borderColor: task.done ? theme.success : theme.border,
              borderRadius: theme.buttonRadius,
            },
          ]}
        >
          <Ionicons
            name={task.done ? 'checkmark-circle' : 'ellipse-outline'}
            size={18}
            color={task.done ? '#FFFFFF' : theme.textPrimary}
          />
          <Text
            style={[
              styles.statusPillText,
              { color: task.done ? '#FFFFFF' : theme.textPrimary },
            ]}
          >
            {task.done ? 'Done' : 'Mark Done'}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => updateTask(listId, task.id, { important: !task.important })}
          style={[
            styles.flagPill,
            {
              backgroundColor: task.important ? theme.dangerSoft : theme.surfaceElevated,
              borderColor: task.important ? theme.danger : theme.border,
              borderRadius: theme.buttonRadius,
            },
          ]}
        >
          <Ionicons
            name={task.important ? 'flag' : 'flag-outline'}
            size={16}
            color={task.important ? theme.danger : theme.textSecondary}
          />
          <Text
            style={[
              styles.flagText,
              { color: task.important ? theme.danger : theme.textSecondary },
            ]}
          >
            {task.important ? 'Important' : 'Flag'}
          </Text>
        </Pressable>
      </View>

      {/* Title & Description */}
      <Text style={styles.label}>Title</Text>
      <TextInput
        style={styles.input}
        value={task.title}
        onChangeText={(txt) => updateTask(listId, task.id, { title: txt })}
        placeholder="Item title"
        placeholderTextColor={colors.textMuted}
      />

      <Text style={styles.label}>Description</Text>
      <TextInput
        style={[styles.input, styles.textArea]}
        multiline
        numberOfLines={3}
        value={task.description}
        onChangeText={(txt) => updateTask(listId, task.id, { description: txt })}
        placeholder="Add instructions, specs, or notes for this item..."
        placeholderTextColor={colors.textMuted}
      />

      {/* Sub-Items (Children) */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          Sub-Items / Children ({task.children.filter((c) => c.done).length}/
          {task.children.length})
        </Text>
        {task.children.map((sub) => (
          <View key={sub.id} style={styles.subRow}>
            <Pressable
              onPress={() => toggleSubTaskDone(listId, task.id, sub.id)}
              style={styles.subCheckArea}
            >
              <Ionicons
                name={sub.done ? 'checkbox' : 'square-outline'}
                size={20}
                color={sub.done ? colors.success : colors.textMuted}
              />
              <Text style={[styles.subTitle, sub.done && styles.subTitleDone]}>
                {sub.title}
              </Text>
            </Pressable>
            <Pressable onPress={() => deleteSubTask(listId, task.id, sub.id)} hitSlop={8}>
              <Ionicons name="close" size={16} color={colors.textMuted} />
            </Pressable>
          </View>
        ))}

        <View style={styles.inlineAddRow}>
          <TextInput
            style={[styles.input, { flex: 1 }]}
            placeholder="Add child / sub-item..."
            placeholderTextColor={colors.textMuted}
            value={newSubTitle}
            onChangeText={setNewSubTitle}
            onSubmitEditing={handleAddSub}
          />
          <Pressable onPress={handleAddSub} style={styles.inlineAddBtn}>
            <Ionicons name="add" size={20} color="#0B0E14" />
          </Pressable>
        </View>
      </View>

      {/* Comments */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Comments ({task.comments.length})</Text>
        {task.comments.length === 0 ? (
          <Text style={styles.emptyText}>No comments yet.</Text>
        ) : (
          task.comments.map((c) => (
            <View key={c.id} style={styles.commentCard}>
              <View style={styles.commentHeader}>
                <Text style={styles.commentAuthor}>{c.author}</Text>
                <View style={styles.commentRight}>
                  <Text style={styles.commentTime}>
                    {new Date(c.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </Text>
                  <Pressable
                    onPress={() => deleteTaskComment(listId, task.id, c.id)}
                    hitSlop={8}
                  >
                    <Ionicons name="trash-outline" size={14} color={colors.textMuted} />
                  </Pressable>
                </View>
              </View>
              <Text style={styles.commentText}>{c.text}</Text>
            </View>
          ))
        )}

        <View style={styles.inlineAddRow}>
          <TextInput
            style={[styles.input, { flex: 1 }]}
            placeholder="Write a comment..."
            placeholderTextColor={colors.textMuted}
            value={newComment}
            onChangeText={setNewComment}
            onSubmitEditing={handleAddComment}
          />
          <Pressable onPress={handleAddComment} style={styles.postBtn}>
            <Text style={styles.postBtnText}>Post</Text>
          </Pressable>
        </View>
      </View>

      {/* Delete Item */}
      <Pressable
        onPress={() => {
          deleteTask(listId, task.id);
          onClose();
        }}
        style={styles.deleteBtn}
      >
        <Ionicons name="trash-outline" size={16} color={colors.danger} />
        <Text style={styles.deleteBtnText}>Delete Item</Text>
      </Pressable>
    </FormModal>
  );
};

const styles = StyleSheet.create({
  statusRow: { flexDirection: 'row', gap: spacing.sm },
  statusPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statusPillDone: { backgroundColor: colors.success, borderColor: colors.success },
  statusPillText: { color: colors.textPrimary, fontSize: 14, fontWeight: '800' },
  flagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
  },
  flagPillActive: { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
  flagText: { color: colors.textSecondary, fontSize: 13, fontWeight: '700' },
  label: { color: colors.textSecondary, fontSize: 12, fontWeight: '600' },
  input: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    color: colors.textPrimary,
    fontSize: 14,
  },
  textArea: { minHeight: 74, textAlignVertical: 'top' },
  section: { gap: spacing.sm, marginTop: 4 },
  sectionTitle: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surfaceElevated,
    paddingHorizontal: spacing.md,
    paddingVertical: 9,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  subCheckArea: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  subTitle: { color: colors.textPrimary, fontSize: 14, flex: 1 },
  subTitleDone: { textDecorationLine: 'line-through', color: colors.textMuted },
  inlineAddRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center' },
  inlineAddBtn: {
    backgroundColor: colors.accent,
    width: 42,
    height: 42,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  postBtn: {
    backgroundColor: colors.accent,
    paddingHorizontal: 16,
    height: 42,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  postBtnText: { color: '#0B0E14', fontSize: 13, fontWeight: '800' },
  emptyText: { color: colors.textMuted, fontSize: 12, fontStyle: 'italic' },
  commentCard: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: radii.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 4,
  },
  commentHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  commentAuthor: { color: colors.accent, fontSize: 12, fontWeight: '700' },
  commentRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  commentTime: { color: colors.textMuted, fontSize: 11 },
  commentText: { color: colors.textPrimary, fontSize: 13, lineHeight: 18 },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: radii.md,
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: colors.danger,
    marginTop: 6,
  },
  deleteBtnText: { color: colors.danger, fontSize: 13, fontWeight: '700' },
});
