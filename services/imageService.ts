import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { Platform, Image } from 'react-native';
import * as ImageManipulator from 'expo-image-manipulator';

export const imageService = {
  async pickImage(): Promise<string | null> {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      alert('Sorry, we need camera roll permissions to make this work!');
      return null;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled) {
      return result.assets[0].uri;
    }
    return null;
  },

  async processCrop(uri: string, actions: ImageManipulator.Action[]): Promise<string | null> {
    try {
      const result = await ImageManipulator.manipulateAsync(uri, actions, {
        compress: 0.8,
        format: ImageManipulator.SaveFormat.JPEG,
      });
      return result.uri;
    } catch (error) {
      console.error('Failed to process image crop', error);
      return null;
    }
  },

  async saveAssetLocally(assetSource: any): Promise<string | null> {
    if (Platform.OS === 'web') return null;
    try {
      const asset = Image.resolveAssetSource(assetSource);
      if (!asset?.uri) return null;

      const fileName = `preset_${Date.now()}.png`;
      const destPath = `${FileSystem.documentDirectory}${fileName}`;

      // In dev mode Metro returns an http:// URL — use downloadAsync for remote URIs
      if (asset.uri.startsWith('http://') || asset.uri.startsWith('https://')) {
        const result = await FileSystem.downloadAsync(asset.uri, destPath);
        return result.uri;
      }

      await FileSystem.copyAsync({ from: asset.uri, to: destPath });
      return destPath;
    } catch (error) {
      console.error('Failed to save asset locally', error);
      return null;
    }
  },

  async saveImageLocally(uri: string): Promise<string | null> {
    if (Platform.OS === 'web') {
      return uri; // FileSystem operations not supported on web
    }
    try {
      const fileName = `profile_${Date.now()}.jpg`;
      const destPath = `${FileSystem.documentDirectory}${fileName}`;

      await FileSystem.copyAsync({
        from: uri,
        to: destPath,
      });

      return destPath;
    } catch (error) {
      console.error('Failed to save image locally', error);
      return null;
    }
  },

  async deleteLocalImage(path: string) {
    if (Platform.OS === 'web') return; // Not applicable on web
    try {
      const fileInfo = await FileSystem.getInfoAsync(path);
      if (fileInfo.exists) {
        await FileSystem.deleteAsync(path);
      }
    } catch (error) {
      console.error('Failed to delete local image', error);
    }
  },

  // GIF Caching
  getLocalGifPath(url: string): string | null {
    if (Platform.OS === 'web' || !url) return null;
    // Simple hash/sanitize for filename
    const filename =
      url.split('/').pop()?.split('?')[0] || `gif_${Math.random().toString(36).substring(7)}.gif`;
    return `${FileSystem.documentDirectory}cache_${filename}`;
  },

  async isGifCached(url: string): Promise<string | null> {
    if (Platform.OS === 'web') return null;
    const localPath = this.getLocalGifPath(url);
    if (!localPath) return null;

    try {
      const info = await FileSystem.getInfoAsync(localPath);
      return info.exists ? localPath : null;
    } catch (error) {
      return null;
    }
  },

  async cacheGif(url: string): Promise<string | null> {
    if (Platform.OS === 'web' || !url) return null;
    const localPath = this.getLocalGifPath(url);
    if (!localPath) return null;

    try {
      const info = await FileSystem.getInfoAsync(localPath);
      if (info.exists) return localPath;

      console.log(`[imageService] Caching GIF from ${url} to ${localPath}`);
      const result = await FileSystem.downloadAsync(url, localPath);
      return result.uri;
    } catch (error) {
      console.error('[imageService] Failed to cache GIF:', error);
      return null;
    }
  },
};
