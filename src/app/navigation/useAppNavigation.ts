import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from './types';

/** Navegação tipada para as rotas do stack raiz, acessível a partir das tabs. */
export function useAppNavigation(): NativeStackNavigationProp<RootStackParamList> {
  return useNavigation<NativeStackNavigationProp<RootStackParamList>>();
}
