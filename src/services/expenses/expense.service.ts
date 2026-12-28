import { TOKEN_KEY } from "@/constants/constant";
import { Expense, ExpenseResponse } from "../../../interfaces/expense.interfaceterface";
import * as SecureStore from 'expo-secure-store';

const API_URL = process.env.EXPO_PUBLIC_API_URL;

class ExpenseService {
  async getExpenses(
    month: number,
    year: number
  ): Promise<Expense[]> {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);

    if (!token) {
      throw new Error('Authentication token not found. Please log in again.');
    }

    const url =
      `${API_URL}/api/expenses?month=${month}&year=${year}`;

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `${token}`,
        Accept: 'application/json',
      },
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.message || 'Failed to retrieve expenses'
      );
    }

    if (!result.success) {
      throw new Error(
        result.message || 'Unable to retrieve expenses'
      );
    }

    return (result as ExpenseResponse).data;
  }
}

export default new ExpenseService();