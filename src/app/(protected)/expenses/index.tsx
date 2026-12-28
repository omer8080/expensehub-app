import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  ScrollView,
  ActivityIndicator,
  Alert,
  Pressable
} from 'react-native';
import {
  Provider as PaperProvider,
  Appbar,
  Card,
  Text,
  Button,
  Menu,
  Divider,
  Chip,
  Surface,
  TouchableRipple,
  IconButton,
} from 'react-native-paper';
import { useFocusEffect, useRouter } from 'expo-router';
import { Expense } from '../../../interfaces/expense.interface';
import ExpenseService from '../../../services/expenses/expense.service';
import ExpenseExportService from '../../../services/expenses/expenseExport.service';
import downloadAttachmentService from '../../../services/expenses/downloadAttachment.service';
import * as SecureStore from 'expo-secure-store';
import { TOKEN_KEY } from '@/constants/constant';

const API_URL = process.env.EXPO_PUBLIC_API_URL;

const MONTHS = [
  { label: 'January', value: 1 },
  { label: 'February', value: 2 },
  { label: 'March', value: 3 },
  { label: 'April', value: 4 },
  { label: 'May', value: 5 },
  { label: 'June', value: 6 },
  { label: 'July', value: 7 },
  { label: 'August', value: 8 },
  { label: 'September', value: 9 },
  { label: 'October', value: 10 },
  { label: 'November', value: 11 },
  { label: 'December', value: 12 },
];

const YEARS = [2024, 2025, 2026, 2027, 2028];

const formatDate = (dateString: string) => {
  const date = new Date(`${dateString}T00:00:00`);
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const formatAmount = (amount: number) =>
  `RM ${amount.toLocaleString('en-MY', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const ExpenseListingScreen = () => {
  const currentDate = new Date();
  const router = useRouter();

  const [selectedMonth, setSelectedMonth] = useState(
    currentDate.getMonth() + 1
  );
  const [selectedYear, setSelectedYear] = useState(
    currentDate.getFullYear()
  );

  const [monthMenuVisible, setMonthMenuVisible] = useState(false);
  const [yearMenuVisible, setYearMenuVisible] = useState(false);

  // Applied filters are updated only when Search is pressed.
  const [appliedMonth, setAppliedMonth] = useState(
    currentDate.getMonth() + 1
  );
  const [appliedYear, setAppliedYear] = useState(
    currentDate.getFullYear()
  );

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchExpenses = async (
    month: number,
    year: number
  ) => {
    try {
      setLoading(true);
      setError(null);

      const data = await ExpenseService.getExpenses(month, year);

      setExpenses(data);
    } catch (err) {
      setExpenses([]);

      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong while retrieving expenses.'
      );
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      // setSelectedMonth(appliedMonth);
      // setSelectedYear(appliedYear);
      setAppliedMonth(selectedMonth);
      setAppliedYear(selectedYear);
      fetchExpenses(appliedMonth, appliedYear);
      // fetchExpenses(selectedMonth, selectedYear);
    }, [appliedMonth, appliedYear])
  );

  const handleDownload = async () => {
    try {
      await ExpenseExportService.downloadExpensePDF(appliedMonth, appliedYear);
    } catch (error) {
      console.error('PDF download error:', error);
      Alert.alert(
        'Download failed',
        error instanceof Error ? error.message : 'Unable to download PDF.'
      );
    }
  };

  const filteredExpenses = useMemo(() => {
    return [...expenses].sort((a, b) =>
      b.expense_date.localeCompare(a.expense_date)
    );
  }, [expenses]);

  const totalAmount = filteredExpenses.reduce(
    (total, expense) => total + Number(expense.amount),
    0
  );

  const handleSearch = () => {
    setAppliedMonth(selectedMonth);
    setAppliedYear(selectedYear);

    fetchExpenses(selectedMonth, selectedYear);
  };

  const handleAddExpense = () => {
    router.push('/expenses/form');
  };

  const handleEditExpense = (id: string) => {
    router.push({
      pathname: '/expenses/form',
      params: {
        id: id,
      },
    });
  };

  const handleDeleteExpense = async (expenseId:string) => {
    Alert.alert(
      'Delete Expense',
      'Are you sure you want to delete this expense?',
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
              const token = await SecureStore.getItemAsync(TOKEN_KEY);

              if (!token) {
                throw new Error(
                  'Authentication token not found. Please log in again.'
                );
              }

              const response = await fetch(
                `${API_URL}/api/expenses/${expenseId}`,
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
                  result.message || 'Unable to delete expense.'
                );
              }

              fetchExpenses(appliedMonth, appliedYear);

              Alert.alert(
                'Success',
                result.message || 'Expense deleted successfully.'
              );
            } catch (error) {
              Alert.alert(
                'Delete Failed',
                error instanceof Error
                  ? error.message
                  : 'Unable to delete expense.'
              );
            }
          },
        },
      ]
    );
  }

  const renderExpense = ({ item }: {item:Expense}) => (
    <TouchableRipple
      onPress={() => handleEditExpense(item.id)}
      borderless={false}
      style={{ borderRadius: 12 }}
    >
      <Card style={styles.expenseCard} mode="elevated">
        <Card.Content>
          <View style={styles.expenseHeader}>
            <View style={styles.expenseDetails}>
              <Text variant="titleMedium" style={styles.expenseType}>
                {item.expense_type}
              </Text>

              <Text variant="bodySmall" style={styles.dateText}>
                {formatDate(item.expense_date)}
              </Text>
            </View>

            <Text variant="titleMedium" style={styles.amount}>
              {formatAmount(Number(item.amount))}
            </Text>
            <IconButton
              icon="delete-outline"
              iconColor="#DC2626"
              size={22}
              onPress={(event) => {
                event.stopPropagation();
                handleDeleteExpense(item.id);
              }}
              accessibilityLabel="Delete expense"
            />
          </View>
          
          {item.attachment?.id ? (
            <Pressable
              style={styles.attachmentRow}
              onPress={async () => {
                try {
                  await downloadAttachmentService.downloadAttachment(
                    item.attachment!.id,
                    item.id,
                    item.attachment!.filename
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
            >
              <Text style={styles.attachmentIcon}>📎</Text>

              <Text
                variant="bodySmall"
                style={[styles.attachmentText, { textDecorationLine: 'underline' }]}
                numberOfLines={1}
              >
                {item.attachment.filename}
              </Text>
            </Pressable>
          ) : null}

        </Card.Content>
      </Card>
    </TouchableRipple>
  );

  return (
    <View style={styles.container}>
      <Appbar.Header style={styles.appbar}>
        <Appbar.Content title="Expense Listing" />
      </Appbar.Header>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* Filter Section */}
        <Surface style={styles.filterCard} elevation={1}>
          <Text variant="titleMedium" style={styles.sectionTitle}>
            Filter Expenses
          </Text>

          <View style={styles.filterRow}>
            {/* Month Dropdown */}
            <View style={styles.filterField}>
              <Text variant="labelMedium" style={styles.fieldLabel}>
                Month
              </Text>

              <Menu
                visible={monthMenuVisible}
                onDismiss={() => setMonthMenuVisible(false)}
                anchor={
                  <Button
                    mode="outlined"
                    icon="calendar-month"
                    onPress={() => setMonthMenuVisible(true)}
                    contentStyle={styles.dropdownContent}
                    style={styles.dropdownButton}
                    labelStyle={styles.dropdownLabel}
                    compact
                  >
                    {MONTHS.find(
                      (month) => month.value === selectedMonth
                    )?.label}
                  </Button>
                }
                anchorPosition="bottom"
              >
                <ScrollView style={styles.menuScroll}>
                  {MONTHS.map((month) => (
                    <Menu.Item
                      key={month.value}
                      title={month.label}
                      onPress={() => {
                        setSelectedMonth(month.value);
                        setMonthMenuVisible(false);
                      }}
                      leadingIcon={
                        selectedMonth === month.value
                          ? 'check'
                          : undefined
                      }
                    />
                  ))}
                </ScrollView>
              </Menu>
            </View>

            {/* Year Dropdown */}
            <View style={styles.filterField}>
              <Text variant="labelMedium" style={styles.fieldLabel}>
                Year
              </Text>

              <Menu
                visible={yearMenuVisible}
                onDismiss={() => setYearMenuVisible(false)}
                anchor={
                  <Button
                    mode="outlined"
                    icon="calendar"
                    onPress={() => setYearMenuVisible(true)}
                    contentStyle={styles.dropdownContent}
                    style={styles.dropdownButton}
                    labelStyle={styles.dropdownLabel}
                    compact
                  >
                    {selectedYear}
                  </Button>
                }
                anchorPosition="bottom"
              >
                {YEARS.map((year) => (
                  <Menu.Item
                    key={year}
                    title={String(year)}
                    onPress={() => {
                      setSelectedYear(year);
                      setYearMenuVisible(false);
                    }}
                    leadingIcon={
                      selectedYear === year ? 'check' : undefined
                    }
                  />
                ))}
              </Menu>
            </View>
          </View>

          <Button
            mode="contained"
            icon="magnify"
            onPress={handleSearch}
            style={styles.searchButton}
            contentStyle={styles.actionButtonContent}
          >
            Search
          </Button>
        </Surface>

        {/* Summary Section */}
        <Surface style={styles.summaryCard} elevation={1}>
          <View>
            <Text variant="bodyMedium" style={styles.summaryLabel}>
              Total Expenses
            </Text>
            <Text variant="headlineSmall" style={styles.summaryAmount}>
              {formatAmount(totalAmount)}
            </Text>
          </View>

          <Chip icon="receipt" compact>
            {filteredExpenses.length} records
          </Chip>
        </Surface>

        {/* Expense List Header */}
        <View style={styles.listHeader}>
          <Text variant="titleMedium" style={styles.listTitle}>
            Expense Records
          </Text>
          <Text
            variant="bodySmall"
            style={styles.recordCount}
            onPress={handleDownload}
          >
            Download {MONTHS[appliedMonth - 1].label} {appliedYear}
          </Text>
        </View>

        {loading ? (
          <ActivityIndicator
            size="large"
            style={{ marginTop: 24 }}
          />
        ) : error ? (
          <Surface style={styles.emptyState} elevation={0}>
            <Text variant="titleMedium" style={styles.emptyTitle}>
              Unable to load expenses
            </Text>

            <Text variant="bodyMedium" style={styles.emptyText}>
              {error}
            </Text>

            <Button
              mode="contained"
              onPress={() => fetchExpenses(appliedMonth, appliedYear)}
              style={{ marginTop: 16 }}
            >
              Retry
            </Button>
          </Surface>
        ) : filteredExpenses.length > 0 ? (
          <FlatList
            data={filteredExpenses}
            renderItem={renderExpense}
            keyExtractor={(item) => item.id}
            scrollEnabled={false}
            ItemSeparatorComponent={() => (
              <View style={styles.separator} />
            )}
          />
        ) : (
          <Surface style={styles.emptyState} elevation={0}>
            <Text variant="headlineMedium">📭</Text>

            <Text variant="titleMedium" style={styles.emptyTitle}>
              No expenses found
            </Text>

            <Text variant="bodyMedium" style={styles.emptyText}>
              Try selecting another month or year.
            </Text>
          </Surface>
        )}
      </ScrollView>

      {/* Add Expense Button */}
      <View style={styles.bottomBar}>
        <Button
          mode="contained"
          icon="plus"
          onPress={handleAddExpense}
          style={styles.addButton}
          contentStyle={styles.actionButtonContent}
        >
          Add Expense
        </Button>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F6FA',
  },
  appbar: {
    backgroundColor: '#FFFFFF',
  },
  recordCount: {
    color: '#1976D2',
    textDecorationLine: 'underline',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 24,
  },
  filterCard: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    marginBottom: 16,
  },
  sectionTitle: {
    fontWeight: '600',
    marginBottom: 16,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 12,
  },
  filterField: {
    flex: 1,
  },
  fieldLabel: {
    marginBottom: 6,
    color: '#666666',
  },
  dropdownButton: {
    borderRadius: 8,
    borderColor: '#D0D5DD',
  },
  dropdownContent: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    minHeight: 44,
  },
  dropdownLabel: {
    fontSize: 13,
  },
  menuScroll: {
    maxHeight: 300,
  },
  searchButton: {
    marginTop: 16,
    borderRadius: 8,
  },
  actionButtonContent: {
    minHeight: 46,
  },
  summaryCard: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#EAF2FF',
    marginBottom: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  summaryLabel: {
    color: '#52627A',
    marginBottom: 4,
  },
  summaryAmount: {
    color: '#174EA6',
    fontWeight: '700',
  },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  listTitle: {
    fontWeight: '600',
  },
  expenseCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
  },
  expenseHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  expenseDetails: {
    flex: 1,
  },
  expenseType: {
    fontWeight: '600',
    marginBottom: 5,
  },
  dateText: {
    color: '#667085',
  },
  amount: {
    fontWeight: '700',
    color: '#202939',
  },
  attachmentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E4E7EC',
  },
  attachmentIcon: {
    marginRight: 8,
  },
  attachmentText: {
    color: '#175CD3',
    flex: 1,
  },
  separator: {
    height: 12,
  },
  emptyState: {
    alignItems: 'center',
    padding: 32,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
  },
  emptyTitle: {
    marginTop: 12,
    fontWeight: '600',
  },
  emptyText: {
    color: '#667085',
    marginTop: 6,
    textAlign: 'center',
  },
  bottomBar: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    backgroundColor: '#FFFFFF',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E4E7EC',
  },
  addButton: {
    borderRadius: 8,
  },
});

export default ExpenseListingScreen;