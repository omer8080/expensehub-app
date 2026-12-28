
import * as SecureStore from 'expo-secure-store';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { TOKEN_KEY } from '@/constants/constant';

const API_URL = process.env.EXPO_PUBLIC_API_URL;

class DownloadAttachmentService {
  async downloadAttachment(
    attachmentId: string,
    expenseId: string,
    filename: string
  ): Promise<void> {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);

    if (!token) {
      throw new Error('Please log in again.');
    }

    if (!API_URL) {
      throw new Error('API URL is not configured.');
    }

    const directory = FileSystem.documentDirectory;

    if (!directory) {
      throw new Error('App document storage is unavailable.');
    }

    const safeFilename = filename.replace(/[\\/]/g, '_');
    const fileUri = `${directory}${safeFilename}`;

    const url =
      `${API_URL}/api/attachments/${encodeURIComponent(attachmentId)}` +
      `/expenses/${encodeURIComponent(expenseId)}/download`;

    const result = await FileSystem.downloadAsync(url, fileUri, {
      headers: {
        Authorization: token,
        Accept: '*/*',
      },
    });

    if (result.status < 200 || result.status >= 300) {
      throw new Error(`Attachment download failed: HTTP ${result.status}`);
    }

    const info = await FileSystem.getInfoAsync(result.uri);

    if (!info.exists || !info.size) {
      throw new Error('The downloaded attachment is empty.');
    }

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(result.uri, {
        dialogTitle: 'Save or open attachment',
        mimeType: 'application/octet-stream',
      });
    } else {
      throw new Error(
        `Attachment saved in app storage: ${safeFilename}`
      );
    }
  }
}

export default new DownloadAttachmentService();
