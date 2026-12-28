import React, { useState, useCallback } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  Platform,
  Alert,
} from 'react-native';
import {
  Text,
  TextInput,
  Button,
  Menu,
  Surface,
  Divider,
  IconButton,
  ActivityIndicator,
  HelperText,
} from 'react-native-paper';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as DocumentPicker from 'expo-document-picker';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { TOKEN_KEY } from '@/constants/constant';
import downloadAttachmentService from '../../../services/expenses/downloadAttachment.service';
import { File } from 'expo-file-system';
import { fetch } from 'expo/fetch';

const API_URL = process.env.EXPO_PUBLIC_API_URL;

const EXPENSE_TYPES = [
  'GROCERIES',
  'FOOD',
  'TRANSPORT',
  'TICKETS',
  'MEDICAL',
  'OTHERS',
];

type Attachment = {
  uri: string;
  name: string;
  mimeType?: string;
  size?: number;
} | null;

type ExpenseFormData = {
  date: Date;
  showDatePicker: boolean;
  amount: string;
  notes: string;
  type: string;
  showTypes: boolean;
  attachment: Attachment;
  saving: boolean;
};

const initialForm = (): ExpenseFormData => ({
  date: new Date(),
  showDatePicker: false,
  amount: '',
  notes: '',
  type: '',
  showTypes: false,
  attachment: null,
  saving: false,
});

export default function ExpenseFormScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();

  const isEditing = Boolean(id);

  const [form, setForm] = useState<ExpenseFormData>(initialForm);
  const [typeMenuVisible, setTypeMenuVisible] = useState(false);
  const [existingExpense, setExistingExpense] = useState<any>(null);
  const [loadingExpense, setLoadingExpense] = useState(false);
  const [loadError, setLoadError] = useState('');


  const fetchExpense = async (expenseId: string) => {
    setLoadingExpense(true);
    setLoadError('');

    try {
      // Replace this with your existing secure token retrieval.
      const token = await SecureStore.getItemAsync(TOKEN_KEY);

      const response = await fetch(
        `${process.env.EXPO_PUBLIC_API_URL}/api/expenses/${expenseId}`,
        {
          method: 'GET',
          headers: {
            Authorization: `${token}`,
            Accept: 'application/json',
          },
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || 'Failed to retrieve expense'
        );
      }

      const expense = result.data;

      setExistingExpense(expense);

      // Parse YYYY-MM-DD as a local date.
      const [year, month, day] = expense.expense_date
        .split('-')
        .map(Number);

      updateForm({
        date: new Date(year, month - 1, day),
        type: expense.expense_type,
        amount: String(expense.amount ?? ''),
        notes: expense.notes ?? '',
        attachment: null,
      });
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : 'Failed to retrieve expense'
      );
    } finally {
      setLoadingExpense(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      if (id) {
        fetchExpense(id);
      } else {
        setForm(initialForm());
      }

      setTypeMenuVisible(false);
    }, [id])
  );

  function updateForm(values: Partial<ExpenseFormData>) {
    setForm((prev) => ({
      ...prev,
      ...values,
    }));
  }

  function formatDate(value: Date) {
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, '0');
    const day = String(value.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  async function handleAttachment() {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (result.canceled || !result.assets?.length) {
        return;
      }

      const selectedFile = result.assets[0];

      updateForm({
        attachment: {
          uri: selectedFile.uri,
          name: selectedFile.name,
          mimeType:
            selectedFile.mimeType ?? 'application/octet-stream',
          size: selectedFile.size,
        },
      });
    } catch (error) {
      console.error('Attachment selection error:', error);
      Alert.alert('Error', 'Unable to select the attachment.');
    }
  }

  const handleSave = async () => {
    // 1. Validate expense type
    if (!form.type) {
      Alert.alert('Required', 'Please select an expense type.');
      return;
    }

    // 2. Validate amount
    if (!form.amount.trim()) {
      Alert.alert('Required', 'Please enter the amount.');
      return;
    }

    const parsedAmount = Number(form.amount);

    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      Alert.alert(
        'Invalid amount',
        'Please enter a valid amount greater than zero.'
      );
      return;
    }

    updateForm({ saving: true });

    try {
      // 3. Get authentication token
      const token = await SecureStore.getItemAsync(TOKEN_KEY);

      if (!token) {
        throw new Error('Authentication token not found. Please log in again.');
      }

      // 4. Prepare expense data
      const expense = {
        expense_type: form.type,
        expense_date: formatDate(form.date),
        amount: form.amount.trim(),
        notes: form.notes.trim(),
      };

      // Create a multipart request.
      const formData = new FormData();

      formData.append('expense', JSON.stringify(expense));

      // Only upload a file when the user selected a new attachment.
      if (form.attachment?.uri) {
        const attachment = form.attachment;

        // Use Expo's File class instead of { uri, name, type }.
        const file = new File(attachment.uri);

        formData.append('attachment', file, attachment.name);
      }

      // 7. Determine POST or PUT based on expense ID
      const isUpdate = Boolean(id);

      const url = isUpdate
        ? `${API_URL}/api/expenses/${id}`
        : `${API_URL}/api/expenses`;

      const response = await fetch(url, {
        method: isUpdate ? 'PUT' : 'POST',
        headers: {
          Authorization: `${token}`,
          Accept: 'application/json',
        },
        body: formData,
      });

      // 8. Parse API response
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || 'Unable to save the expense.'
        );
      }

      // 9. Display success message
      Alert.alert(
        'Success',
        result.message ||
          (isUpdate
            ? 'Expense updated successfully.'
            : 'Expense created successfully.'),
        [
          {
            text: 'OK',
            onPress: () => router.back(),
          },
        ]
      );
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Unable to save the expense.';

      Alert.alert('Error', message);
    } finally {
      // 10. Reset loading state
      updateForm({ saving: false });
    }
  }

  async function handleDeleteAttachment(attachmentId: string, expenseId: string) {
    Alert.alert(
      'Delete Attachment',
      'Are you sure you want to delete this attachment?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const token =
                await SecureStore.getItemAsync(TOKEN_KEY);

              if (!token) {
                throw new Error(
                  'Authentication token not found. Please log in again.'
                ); 
              }

              const response = await fetch(
                `${API_URL}/api/attachments/${attachmentId}`,
                {
                  method: 'DELETE',
                  headers: {
                    Authorization: `${token}`,
                    Accept: 'application/json',
                  },
                }
              );

              const result = await response.json();

              if (!response.ok || !result.success) {
                throw new Error(
                  result.message || 'Unable to delete attachment.'
                );
              }

              // Hide the deleted attachment from the UI.
              fetchExpense(expenseId);

              Alert.alert(
                'Success',
                result.message || 'Attachment deleted successfully.'
              );
            } catch (error) {
              Alert.alert(
                'Delete Failed',
                error instanceof Error
                  ? error.message
                  : 'Unable to delete attachment.'
              );
            }
          },
        },
      ]
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <Surface style={styles.header} elevation={1}>
        <IconButton
          icon="arrow-left"
          onPress={() => router.replace('/(protected)/expenses')}
          accessibilityLabel="Go back"
        />

        <View style={styles.headerText}>
          <Text variant="titleLarge" style={styles.title}>
            {isEditing ? 'Edit Expense' : 'Add Expense'}
          </Text>

          <Text variant="bodySmall" style={styles.subtitle}>
            {isEditing
              ? 'Update your expense details below'
              : 'Enter your expense details below'}
          </Text>
        </View>
      </Surface>
      {loadingExpense && (
        <ActivityIndicator
          animating
          style={styles.loader}
        />
      )}

      {!!loadError && (
        <HelperText type="error">
          {loadError}
        </HelperText>
      )}
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {(!isEditing || (!loadingExpense && !loadError)) && (
          <Surface style={styles.formCard} elevation={1}>
            {/* Date */}
            <Text variant="labelLarge" style={styles.label}>
              Date *
            </Text>

            <Button
              mode="outlined"
              icon="calendar"
              contentStyle={styles.fieldButtonContent}
              style={styles.fieldButton}
              onPress={() => updateForm({ showDatePicker: true })}
            >
              {formatDate(form.date)}
            </Button>

            {form.showDatePicker && (
              <View style={styles.datePickerContainer}>
                <DateTimePicker
                  value={form.date}
                  mode="date"
                  maximumDate={new Date()}
                  display={
                    Platform.OS === 'ios' ? 'spinner' : 'default'
                  }
                  onChange={(event, selectedDate) => {
                    if (Platform.OS === 'android') {
                      updateForm({
                        showDatePicker: false,
                        ...(event.type === 'set' && selectedDate
                          ? { date: selectedDate }
                          : {}),
                      });
                    } else if (selectedDate) {
                      updateForm({ date: selectedDate });
                    }
                  }}
                />

                {Platform.OS === 'ios' && (
                  <Button
                    mode="text"
                    onPress={() =>
                      updateForm({ showDatePicker: false })
                    }
                  >
                    Done
                  </Button>
                )}
              </View>
            )}

            <Divider style={styles.divider} />

            {/* Expense Type */}
            <Text variant="labelLarge" style={styles.label}>
              Expense Type *
            </Text>

            <Menu
              visible={typeMenuVisible}
              onDismiss={() => setTypeMenuVisible(false)}
              anchor={
                <Button
                  mode="outlined"
                  icon="chevron-down"
                  contentStyle={styles.dropdownContent}
                  style={styles.fieldButton}
                  onPress={() => setTypeMenuVisible(true)}
                >
                  {form.type || 'Select expense type'}
                </Button>
              }
              anchorPosition="bottom"
            >
              {EXPENSE_TYPES.map((item) => (
                <Menu.Item
                  key={item}
                  title={item}
                  leadingIcon={
                    form.type === item ? 'check' : undefined
                  }
                  onPress={() => {
                    updateForm({ type: item });
                    setTypeMenuVisible(false);
                  }}
                />
              ))}
            </Menu>

            <Divider style={styles.divider} />

            {/* Amount */}
            <Text variant="labelLarge" style={styles.label}>
              Amount (RM) *
            </Text>

            <TextInput
              mode="outlined"
              placeholder="Enter amount"
              value={form.amount}
              onChangeText={(value) => {
                if (/^\d*\.?\d{0,2}$/.test(value)) {
                  updateForm({ amount: value });
                }
              }}
              keyboardType="decimal-pad"
              left={<TextInput.Affix text="RM " />}
              style={styles.input}
            />

            <Divider style={styles.divider} />

            {/* Notes */}
            <Text variant="labelLarge" style={styles.label}>
              Notes
            </Text>

            <TextInput
              mode="outlined"
              placeholder="Enter notes (optional)"
              value={form.notes}
              onChangeText={(value) => updateForm({ notes: value })}
              multiline
              numberOfLines={4}
              maxLength={1000}
              style={[styles.input, styles.notesInput]}
            />

            <HelperText type="info">
              Optional, up to 1000 characters.
            </HelperText>

            <Divider style={styles.divider} />

            {/* Attachment */}
            <Text variant="labelLarge" style={styles.label}>
              Attachment (Optional)
            </Text>

            <Button
              mode="outlined"
              icon="paperclip"
              onPress={handleAttachment}
              style={styles.attachmentButton}
            >
              Choose File
            </Button>

            {isEditing && existingExpense?.attachment && (
              <View style={styles.attachmentRow}>
                <IconButton icon="file-document-outline" size={22} />

                <Button
                  mode="text"
                  icon="download"
                  compact
                  onPress={async () => {
                    try {
                      await downloadAttachmentService.downloadAttachment(
                        existingExpense.attachment!.id,
                        existingExpense.id,
                        existingExpense.attachment!.filename
                      );
                    } catch (error) {
                      Alert.alert(
                        'Download failed',
                        error instanceof Error
                          ? error.message
                          : 'Unable to download attachment.'
                      );
                    }
                  }}
                  style={styles.downloadButton}
                  contentStyle={styles.downloadContent}
                >
                  Download {existingExpense.attachment.filename}
                </Button>
                <IconButton
                  icon="delete-outline"
                  iconColor="#DC2626"
                  size={22}
                  onPress={() =>
                    handleDeleteAttachment(existingExpense.attachment.id, existingExpense.id)
                  }
                  accessibilityLabel="Delete attachment"
                />
              </View>
            )}

            {/* Newly selected attachment */}
            {form.attachment && (
              <View style={styles.attachmentRow}>
                <IconButton
                  icon="file-check-outline"
                  size={22}
                  iconColor="#15803D"
                />

                <View style={styles.attachmentNameContainer}>
                  <Text
                    variant="bodyMedium"
                    numberOfLines={2}
                    style={styles.fileName}
                  >
                    {form.attachment.name}
                  </Text>
                </View>

                <IconButton
                  icon="close-circle-outline"
                  iconColor="#DC2626"
                  onPress={() => updateForm({ attachment: null })}
                  accessibilityLabel="Remove attachment"
                />
              </View>
            )}

            <Divider style={styles.divider} />

            {/* Save */}
            <Button
              mode="contained"
              icon={isEditing ? 'content-save-edit' : 'content-save'}
              onPress={handleSave}
              disabled={form.saving}
              style={styles.saveButton}
              contentStyle={styles.actionButton}
            >
              {form.saving
                ? 'Saving...'
                : isEditing
                  ? 'Update Expense'
                  : 'Save Expense'}
            </Button>

            {form.saving && (
              <ActivityIndicator
                animating
                style={styles.loader}
              />
            )}

            <Button
              mode="text"
              onPress={() => router.back()}
              disabled={form.saving}
              style={styles.cancelButton}
            >
              Cancel
            </Button>
          </Surface>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F6FA',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 8,
    backgroundColor: '#FFFFFF',
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontWeight: '700',
    color: '#172033',
  },
  subtitle: {
    color: '#667085',
    marginTop: 2,
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  formCard: {
    padding: 18,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
  },
  label: {
    marginBottom: 8,
    marginTop: 4,
    color: '#344054',
    fontWeight: '600',
  },
  fieldButton: {
    borderRadius: 8,
    borderColor: '#D0D5DD',
  },
  fieldButtonContent: {
    minHeight: 42,
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
  },
  dropdownContent: {
    minHeight: 42,
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
  },
  datePickerContainer: {
    marginTop: 8,
    alignItems: 'center',
  },
  divider: {
    marginVertical: 18,
    backgroundColor: '#EAECF0',
  },
  input: {
    backgroundColor: '#FFFFFF',
  },
  notesInput: {
    minHeight: 110,
  },
  attachmentButton: {
    alignSelf: 'flex-start',
    borderRadius: 8,
    borderColor: '#D0D5DD',
  },
  attachmentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    paddingVertical: 6,
    paddingHorizontal: 4,
    borderRadius: 8,
    backgroundColor: '#F8FAFC',
  },
  attachmentNameContainer: {
    flex: 1,
  },
  fileName: {
    color: '#344054',
  },
  downloadButton: {
    flex: 1,
  },
  downloadContent: {
    justifyContent: 'flex-start',
  },
  saveButton: {
    marginTop: 20,
    borderRadius: 8,
  },
  actionButton: {
    minHeight: 46,
  },
  loader: {
    marginTop: 12,
  },
  cancelButton: {
    marginTop: 8,
  },
});