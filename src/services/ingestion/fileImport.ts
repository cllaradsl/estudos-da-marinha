import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';

export interface PickedPackage {
  uri: string;
  filename: string;
  rawText: string;
}

export async function pickExamPackage(): Promise<PickedPackage | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['application/json', 'text/plain'],
    copyToCacheDirectory: true,
    multiple: false,
  });

  if (result.canceled || !result.assets || result.assets.length === 0) {
    return null;
  }

  const asset = result.assets[0];
  if (!asset) return null;
  const rawText = await FileSystem.readAsStringAsync(asset.uri, {
    encoding: FileSystem.EncodingType.UTF8,
  });

  return {
    uri: asset.uri,
    filename: asset.name ?? 'pacote.json',
    rawText,
  };
}
