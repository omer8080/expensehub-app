
import * as SecureStore from 'expo-secure-store';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { TOKEN_KEY } from '@/constants/constant';

const API_URL = process.env.EXPO_PUBLIC_API_URL;

class ExpenseExportService {
  async downloadExpensePDF(
    month: number,
    year: number
  ): Promise<void> {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);

    if (!token) {
      throw new Error('Please log in again.');
    }

    if (!API_URL) {
      throw new Error('API URL is not configured.');
    }

    const filename =
      `expenses_${year}_${String(month).padStart(2, '0')}.pdf`;

    const url =
      `${API_URL}/api/expenses/export/pdf?month=${month}&year=${year}`;

    const directory = FileSystem.documentDirectory;

    if (!directory) {
      throw new Error('App document storage is unavailable.');
    }

    const fileUri = `${directory}${filename}`;

    // Download PDF directly to app storage.
    const result = await FileSystem.downloadAsync(url, fileUri, {
      headers: {
        Authorization: token,
        Accept: 'application/pdf',
      },
    });

    if (result.status < 200 || result.status >= 300) {
      throw new Error(`PDF download failed: HTTP ${result.status}`);
    }

    // Check that the saved file is not empty.
    const fileInfo = await FileSystem.getInfoAsync(result.uri);

    if (!fileInfo.exists || !fileInfo.size) {
      throw new Error('The downloaded PDF is empty.');
    }

    // Open system interface to let the user save/export the PDF.
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(result.uri, {
        mimeType: 'application/pdf',
        dialogTitle: 'Save expense report',
        UTI: 'com.adobe.pdf',
      });
    } else {
      throw new Error(
        `PDF downloaded to app storage: ${filename}, but sharing is unavailable.`
      );
    }
  }
}

export default new ExpenseExportService();
