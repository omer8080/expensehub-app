import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { Button, Card, Divider, Menu, Surface, Text } from 'react-native-paper';
import { BubbleChart, PieChart } from 'react-native-gifted-charts';
import * as SecureStore from 'expo-secure-store';
import { TOKEN_KEY } from '@/constants/constant';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Expense, ExpenseResponse } from '../../interfaces/expense.interface';
import { useFocusEffect } from 'expo-router';

function formatMonthYear(value: string): string {
  const [year, month] = value.split('-').map(Number);

  const date = new Date(year, month - 1, 1);

  return date.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  }).replace(' ', ', ');
}

// const categoryData = [
//   { value: 1200, text: 'Groceries', color: '#2563EB' },
//   { value: 850, text: 'Food', color: '#16A34A' },
//   { value: 700, text: 'Transport', color: '#F59E0B' },
//   { value: 500, text: 'Tickets', color: '#9333EA' },
//   { value: 400, text: 'Medical', color: '#EC4899' },
//   { value: 600, text: 'Others', color: '#64748B' },
// ];

const categoryColors: Record<string, string> = {
  GROCERIES: '#2563EB',
  FOOD: '#16A34A',
  TRANSPORT: '#F59E0B',
  TICKETS: '#9333EA',
  MEDICAL: '#EC4899',
  OTHERS: '#64748B',
};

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

type ScatterPoint = {
  x: number;
  y: number;
  r: number;
};

export default function HomeScreen() {

  const [summaryCards, setSummaryCards] = useState([]);
  const [categoryData, setCategoryData] = useState([]);
  const [expensesList, setExpensesList] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(false);

  const now = new Date();

  const [selectedMonth, setSelectedMonth] = useState(
      now.getMonth() + 1
    );
  const [selectedYear, setSelectedYear] = useState(
    now.getFullYear()
  );

  const [monthMenuVisible, setMonthMenuVisible] = useState(false);
  const [yearMenuVisible, setYearMenuVisible] = useState(false);

  const fetchMonthlyExpenseList = async () => {
    try {
      // Replace this with your existing secure token retrieval.
      const token = await SecureStore.getItemAsync(TOKEN_KEY);

      const response = await fetch(
        `${process.env.EXPO_PUBLIC_API_URL}/api/expenses/dashboard/monthly`,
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

      const cardDataList = result.data;

      setSummaryCards(cardDataList);
    } catch (error) {
      console.log(error);
    }
  };

  const fetchPieChartList = async (month:number, year:number) => {
    try {
      // Replace this with your existing secure token retrieval.
      const token = await SecureStore.getItemAsync(TOKEN_KEY);

      const response = await fetch(
        `${process.env.EXPO_PUBLIC_API_URL}/api/expenses/dashboard/by-category?month=${month}&year=${year}`,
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

      const pieChartList = result.data.categories;
      const categoryData = pieChartList.map((item) => ({
        value: item.amount,
        text:
          item.category.charAt(0) +
          item.category.slice(1).toLowerCase(),
        color: categoryColors[item.category] ?? '#64748B',
      }));

      setCategoryData(categoryData);
    } catch (error) {
      console.log(error);
    }
  };

  const fetchExpenses = async (month:number, year:number) => {
    setLoading(true);

    try {
      const token = await SecureStore.getItemAsync(TOKEN_KEY);

      if (!token) {
        throw new Error('Authentication token not found. Please log in again.');
      }

      const url =
        `${process.env.EXPO_PUBLIC_API_URL}/api/expenses?month=${month}&year=${year}`;

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          Authorization: `${token}`,
          Accept: 'application/json',
        },
      });

      const result: ExpenseResponse = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Unable to retrieve expenses.');
      }

      setExpensesList(result.data);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to retrieve expenses.';

      Alert.alert('Error', message);
    } finally {
      setLoading(false);
    }
  }
  
  const totalExpenses = categoryData.reduce(
    (sum, item) => sum + item.value,
    0
  );
  
  useFocusEffect(
    useCallback(() => {
      const currentMonth = now.getMonth() + 1;
      const currentYear = now.getFullYear();
      setSelectedMonth(currentMonth);
      setSelectedYear(currentYear);
      fetchMonthlyExpenseList();
      fetchPieChartList(currentMonth, currentYear);
      fetchExpenses(currentMonth, currentYear);
    }, [])
  );

  const scatterData: ScatterPoint[] = useMemo(
    () =>
      expensesList.map((expense) => ({
        x: Number(expense.expense_date.slice(8, 10)),
        y: Number(expense.amount),
        r: 5,
      })),
    [expensesList]
  );

  const maxValue = Math.max(
    50,
    Math.ceil(Math.max(0, ...scatterData.map((point) => point.y)) / 50) * 50
  );

  const handleSearch = () => {
    fetchPieChartList(selectedMonth, selectedYear);
    fetchExpenses(selectedMonth, selectedYear);
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: '#F8FAFC' }}
      contentContainerStyle={{ padding: 16, gap: 20 }}
    >
      <View style={{ gap: 4 }}>
        <Text
          variant="headlineMedium"
          style={{ color: '#1D4ED8' }}
        >
          Dashboard
        </Text>

        <Text variant="bodyMedium" style={{ color: '#64748B' }} testID="dashboard-welcome-message">
          Welcome to your expense dashboard
        </Text>
      </View>

      {/* Summary cards */}
      <View style={{ gap: 12 }}>
        <Text variant="titleLarge">Expense Summary</Text>

        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          {summaryCards.map((item) => (
            <Card
              key={item.month}
              mode="elevated"
              style={{
                width: '48%',
                flexGrow: 1,
                backgroundColor: '#FFFFFF',
                borderRadius: 12,
                borderLeftWidth: 4,
                borderLeftColor: "#2563EB",
              }}
            >
              <Card.Content style={{ gap: 8 }}>
                <Text
                  variant="labelMedium"
                  style={{ color: '#64748B' }}
                >
                  Total Expenses
                </Text>

                <Text
                  variant="headlineSmall"
                  style={{
                    color: "#2563EB",
                    fontWeight: 'bold',
                  }}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  RM {item.total}
                </Text>

                <Text
                  variant="bodySmall"
                  style={{ color: '#64748B' }}
                >
                  {formatMonthYear(item.month)}
                </Text>
              </Card.Content>
            </Card>
          ))}
        </View>
      </View>

      <Surface style={styles.filterCard} elevation={1}>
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
          testID='home-search-button'
        >
          Search
        </Button>
      </Surface>

      {/* Doughnut chart */}
      <Card mode="elevated" style={{ backgroundColor: '#FFFFFF' }}>
        <Card.Content style={{ gap: 8 }}>
          <Text variant="titleLarge">Expenses by Type</Text>

          <Text variant="bodySmall" style={{ color: '#64748B' }}>
            Category-wise breakdown
          </Text>

          <View style={{ alignItems: 'center', paddingVertical: 12 }}>
            <PieChart
              data={categoryData}
              donut
              radius={95}
              innerRadius={62}
              innerCircleColor="#FFFFFF"
              centerLabelComponent={() => (
                <View style={{ alignItems: 'center' }}>
                  <Text variant="bodySmall" style={{ color: '#64748B' }}>
                    Total
                  </Text>

                  <Text
                    variant="titleMedium"
                    style={{ color: '#1D4ED8', fontWeight: 'bold' }}
                  >
                    RM {totalExpenses.toLocaleString('en-MY')}
                  </Text>
                </View>
              )}
            />
          </View>

          <Divider />

          {categoryData.map((item) => (
            <View
              key={item.text}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
                paddingVertical: 6,
              }}
            >
              <View
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: 6,
                  backgroundColor: item.color,
                }}
              />

              <Text variant="bodyMedium" style={{ flex: 1 }}>
                {item.text}
              </Text>

              <Text
                variant="bodyMedium"
                style={{ color: '#64748B' }}
              >
                RM {item.value.toLocaleString('en-MY')}
              </Text>

              <Text
                variant="labelLarge"
                style={{ width: 52, textAlign: 'right' }}
              >
                {((item.value / totalExpenses) * 100).toFixed(1)}%
              </Text>
            </View>
          ))}
        </Card.Content>
      </Card>

      {/* Scatter chart */}
      <Card mode="elevated" style={{ backgroundColor: '#FFFFFF' }}>
        <Card.Content style={{ gap: 8 }}>
          <Text variant="titleLarge">Expense Distribution</Text>

          <Text variant="bodySmall" style={{ color: '#64748B' }}>
            Expense amount by day of the month
          </Text>

          {loading ? (
            <Text>Loading expenses...</Text>
          ) : scatterData.length === 0 ? (
            <Text>No expenses found for this month.</Text>
          ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator
          >
            <BubbleChart
              data={scatterData}
              scatterChart
              width={320}
              height={240}
              maxValue={maxValue}
              noOfSections={10}
              xAxisLabelTexts={[
                '1', '5', '10', '15', '20', '25', '30',
              ]}
              xAxisLabelTextStyle={{
                color: '#64748B',
                fontSize: 10,
              }}
              yAxisTextStyle={{
                color: '#64748B',
                fontSize: 10,
              }}
              xAxisLabelPrefix="Day "
              yAxisLabelPrefix="RM "
              xAxisColor="#D1D5DB"
              yAxisColor="#D1D5DB"
              rulesColor="#E5E7EB"
              showVerticalLines
              verticalLinesColor="#F3F4F6"
            />
          </ScrollView>
          )}
        </Card.Content>
      </Card>
    </ScrollView>
  );
}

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
});